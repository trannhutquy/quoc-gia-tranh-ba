import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type WebSocket from "ws";
import {
  applyAcceptedProposal,
  canApplyProposal,
  ChatMessage,
  ClientMessage,
  createInitialWorld,
  DiplomaticProposal,
  evaluateProposalForBot,
  generateBotDiplomaticProposals,
  generateBotTurnOrders,
  NationSetup,
  NationTurnOrders,
  NewDiplomaticProposal,
  parseAndValidateSaveFile,
  PublicRoomMeta,
  resolveWorldTurn,
  RoomPlayerSeat,
  serializeWorldSave,
  ServerMessage,
  unlockEndlessWorld,
  WorldSaveFile,
  WorldState,
} from "@quoc-gia/shared";

interface InternalSeat extends RoomPlayerSeat {
  reconnectToken: string;
  socket: WebSocket | null;
  submittedOrders: NationTurnOrders | null;
}

interface RoomRecord {
  roomCode: string;
  status: "lobby" | "playing" | "finished";
  hostNationId: string;
  turnDeadlineEpochMs: number | null;
  world: WorldState;
  seats: Map<string, InternalSeat>;
  chatLog: ChatMessage[];
}

interface PersistedRoomDisk {
  roomCode: string;
  status: "lobby" | "playing" | "finished";
  hostNationId: string;
  seats: Omit<InternalSeat, "socket" | "submittedOrders">[];
  chatLog: ChatMessage[];
  saveFile: WorldSaveFile;
}

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_ALPHABET[crypto.randomInt(0, ROOM_ALPHABET.length)];
  }
  return code;
}

function projectWorldForViewer(world: WorldState, viewerNationId: string): WorldState {
  const copy = structuredClone(world);
  const viewer = copy.nations[viewerNationId];
  const probed = new Set(viewer?.security.probedTargets ?? []);

  for (const [id, nation] of Object.entries(copy.nations)) {
    if (id === viewerNationId) continue;
    nation.events.hand = [];
    if (!probed.has(id)) {
      nation.security.coupRisk = Math.round(nation.security.coupRisk / 20) * 20;
    }
  }
  copy.pendingProposals = copy.pendingProposals.filter(
    (p) => p.fromNationId === viewerNationId || p.toNationId === viewerNationId
  );
  return copy;
}

export class RoomManager {
  private rooms = new Map<string, RoomRecord>();
  private socketContext = new Map<
    WebSocket,
    { roomCode: string; nationId: string }
  >();

  constructor(private readonly snapshotDir: string) {
    fs.mkdirSync(this.snapshotDir, { recursive: true });
    this.loadSnapshotsFromDisk();
  }

  public getRoomCount(): number {
    return this.rooms.size;
  }

  private loadSnapshotsFromDisk(): void {
    if (!fs.existsSync(this.snapshotDir)) return;
    for (const file of fs.readdirSync(this.snapshotDir)) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = fs.readFileSync(path.join(this.snapshotDir, file), "utf8");
        const parsed = JSON.parse(raw) as PersistedRoomDisk;
        const validated = parseAndValidateSaveFile(JSON.stringify(parsed.saveFile));
        if (!validated.ok) continue;

        const seats = new Map<string, InternalSeat>();
        for (const s of parsed.seats) {
          seats.set(s.nationId, {
            ...s,
            connected: false,
            isReady: false,
            socket: null,
            submittedOrders: null,
          });
        }
        const timerSec = validated.save.world.settings.turnTimerSeconds;
        this.rooms.set(parsed.roomCode, {
          roomCode: parsed.roomCode,
          status: parsed.status,
          hostNationId: parsed.hostNationId,
          turnDeadlineEpochMs:
            parsed.status === "playing" && timerSec > 0
              ? Date.now() + timerSec * 1000
              : null,
          world: validated.save.world,
          seats,
          chatLog: parsed.chatLog ?? [],
        });
      } catch {
        // Ignore corrupt partial disk snapshot
      }
    }
  }

  private saveRoomSnapshot(room: RoomRecord): void {
    try {
      const seatsArr = Array.from(room.seats.values()).map(
        ({ socket: _s, submittedOrders: _o, ...rest }) => rest
      );
      const diskPayload: PersistedRoomDisk = {
        roomCode: room.roomCode,
        status: room.status,
        hostNationId: room.hostNationId,
        seats: seatsArr,
        chatLog: room.chatLog.slice(-100),
        saveFile: serializeWorldSave({
          world: room.world,
          mode: "multiplayer-room",
          focusNationId: room.hostNationId,
        }),
      };
      const tmpPath = path.join(this.snapshotDir, `${room.roomCode}.tmp`);
      const finalPath = path.join(this.snapshotDir, `${room.roomCode}.json`);
      fs.writeFileSync(tmpPath, JSON.stringify(diskPayload, null, 2), "utf8");
      fs.renameSync(tmpPath, finalPath);
    } catch {
      // Non-fatal if snapshot directory was cleaned up during teardown
    }
  }

  private sendTo(ws: WebSocket | null, msg: ServerMessage): void {
    if (!ws || ws.readyState !== 1) return;
    ws.send(JSON.stringify(msg));
  }

  private buildPublicMeta(room: RoomRecord): PublicRoomMeta {
    const seats: RoomPlayerSeat[] = Array.from(room.seats.values()).map((s) => ({
      nationId: s.nationId,
      displayName: s.displayName,
      connected: s.connected,
      isHost: s.isHost,
      isReady: s.isReady,
      isAiCaretaker: s.isAiCaretaker,
      missedTurnsStreak: s.missedTurnsStreak,
    }));
    return {
      roomCode: room.roomCode,
      status: room.status,
      hostNationId: room.hostNationId,
      turnDeadlineEpochMs: room.turnDeadlineEpochMs,
      seats,
    };
  }

  private filterChatForViewer(room: RoomRecord, viewerNationId: string): ChatMessage[] {
    const viewerBlocs = new Set(
      room.world.blocs
        .filter((b) => b.memberIds.includes(viewerNationId))
        .map((b) => b.id)
    );
    return room.chatLog.filter((c) => {
      if (c.channel === "global" || c.channel === "system") return true;
      if (c.channel === "direct") {
        return c.senderNationId === viewerNationId || c.targetId === viewerNationId;
      }
      if (c.channel === "bloc") {
        return c.targetId !== undefined && viewerBlocs.has(c.targetId);
      }
      return false;
    });
  }

  private broadcastRoomState(room: RoomRecord): void {
    const meta = this.buildPublicMeta(room);
    for (const seat of room.seats.values()) {
      if (!seat.socket) continue;
      this.sendTo(seat.socket, {
        type: "room_state",
        meta,
        world: projectWorldForViewer(room.world, seat.nationId),
        chatLog: this.filterChatForViewer(room, seat.nationId),
      });
    }
  }

  private allocateUniqueCode(): string {
    let code = randomRoomCode();
    while (this.rooms.has(code)) {
      code = randomRoomCode();
    }
    return code;
  }

  public handleDisconnect(ws: WebSocket): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    this.socketContext.delete(ws);
    const room = this.rooms.get(ctx.roomCode);
    if (!room) return;
    const seat = room.seats.get(ctx.nationId);
    if (seat && seat.socket === ws) {
      seat.connected = false;
      seat.socket = null;
      this.broadcastRoomState(room);
    }
  }

  public handleMessage(ws: WebSocket, msg: ClientMessage): void {
    switch (msg.type) {
      case "create_room":
        this.onCreateRoom(ws, msg);
        break;
      case "restore_room_from_save":
        this.onRestoreRoomFromSave(ws, msg);
        break;
      case "join_room":
        this.onJoinRoom(ws, msg);
        break;
      case "select_seat":
        this.onSelectSeat(ws, msg.nationId);
        break;
      case "customize_nation":
        this.onCustomizeNation(ws, msg.nationId, msg.setupPatch);
        break;
      case "start_match":
        this.onStartMatch(ws);
        break;
      case "submit_orders":
        this.onSubmitOrders(ws, msg.orders, msg.ready);
        break;
      case "send_proposal":
        this.onSendProposal(ws, msg.proposal);
        break;
      case "respond_proposal":
        this.onRespondProposal(ws, msg.proposalId, msg.accepted);
        break;
      case "send_chat":
        this.onSendChat(ws, msg.channel, msg.targetId, msg.text);
        break;
      case "export_room_save":
        this.onExportRoomSave(ws);
        break;
      case "enable_endless":
        this.onEnableEndless(ws);
        break;
    }
  }

  private onCreateRoom(
    ws: WebSocket,
    msg: Extract<ClientMessage, { type: "create_room" }>
  ): void {
    const roomCode = this.allocateUniqueCode();
    const world = createInitialWorld({
      seed: crypto.randomInt(10000, 999999),
      nationCount: msg.nationCount,
      maxTurns: msg.maxTurns,
      turnTimerSeconds: msg.turnTimerSeconds,
      humanNationIds: [],
    });

    const firstNationId = Object.keys(world.nations)[0];
    world.nations[firstNationId].isBot = false;
    const reconnectToken = crypto.randomUUID();

    const seats = new Map<string, InternalSeat>();
    seats.set(firstNationId, {
      nationId: firstNationId,
      displayName: msg.displayName.trim() || "Chủ Phòng",
      connected: true,
      isHost: true,
      isReady: false,
      isAiCaretaker: false,
      missedTurnsStreak: 0,
      reconnectToken,
      socket: ws,
      submittedOrders: null,
    });

    const room: RoomRecord = {
      roomCode,
      status: "lobby",
      hostNationId: firstNationId,
      turnDeadlineEpochMs: null,
      world,
      seats,
      chatLog: [
        {
          id: crypto.randomUUID(),
          channel: "system",
          senderNationId: "system",
          senderName: "Hệ thống",
          text: `Phòng ${roomCode} đã mở cho tối đa ${msg.nationCount} quốc gia.`,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    this.rooms.set(roomCode, room);
    this.socketContext.set(ws, { roomCode, nationId: firstNationId });
    this.saveRoomSnapshot(room);

    this.sendTo(ws, {
      type: "joined_room",
      roomCode,
      assignedNationId: firstNationId,
      reconnectToken,
      isHost: true,
    });
    this.broadcastRoomState(room);
  }

  private onRestoreRoomFromSave(
    ws: WebSocket,
    msg: Extract<ClientMessage, { type: "restore_room_from_save" }>
  ): void {
    const validated = parseAndValidateSaveFile(msg.rawSaveJson);
    if (!validated.ok) {
      this.sendTo(ws, { type: "error", messageVi: validated.errorVi });
      return;
    }

    const roomCode = this.allocateUniqueCode();
    const world = structuredClone(validated.save.world);
    if (msg.turnTimerSeconds !== undefined) {
      world.settings.turnTimerSeconds = msg.turnTimerSeconds;
    }

    // All nations default to AI until humans claim them in the restored lobby!
    for (const n of Object.values(world.nations)) {
      n.isBot = true;
    }

    const hostNationId = world.nations[validated.save.focusNationId]
      ? validated.save.focusNationId
      : Object.keys(world.nations)[0];
    world.nations[hostNationId].isBot = false;

    const reconnectToken = crypto.randomUUID();
    const seats = new Map<string, InternalSeat>();
    seats.set(hostNationId, {
      nationId: hostNationId,
      displayName: msg.displayName.trim() || "Chủ Phòng",
      connected: true,
      isHost: true,
      isReady: false,
      isAiCaretaker: false,
      missedTurnsStreak: 0,
      reconnectToken,
      socket: ws,
      submittedOrders: null,
    });

    const room: RoomRecord = {
      roomCode,
      status: "lobby",
      hostNationId,
      turnDeadlineEpochMs: null,
      world,
      seats,
      chatLog: [
        {
          id: crypto.randomUUID(),
          channel: "system",
          senderNationId: "system",
          senderName: "Hệ thống",
          text: `Đã khôi phục thế giới tại Năm ${world.calendar.year}, Quý ${world.calendar.quarter}. Mời người chơi chọn quốc gia!`,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    this.rooms.set(roomCode, room);
    this.socketContext.set(ws, { roomCode, nationId: hostNationId });
    this.saveRoomSnapshot(room);

    this.sendTo(ws, {
      type: "joined_room",
      roomCode,
      assignedNationId: hostNationId,
      reconnectToken,
      isHost: true,
    });
    this.broadcastRoomState(room);
  }

  private onJoinRoom(
    ws: WebSocket,
    msg: Extract<ClientMessage, { type: "join_room" }>
  ): void {
    const code = msg.roomCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      this.sendTo(ws, {
        type: "error",
        messageVi: `Không tìm thấy phòng chơi với mã "${code}".`,
      });
      return;
    }

    // 1. Reconnect via token
    if (msg.reconnectToken) {
      const existing = Array.from(room.seats.values()).find(
        (s) => s.reconnectToken === msg.reconnectToken
      );
      if (existing) {
        existing.socket = ws;
        existing.connected = true;
        existing.isAiCaretaker = false;
        existing.missedTurnsStreak = 0;
        if (msg.displayName.trim()) {
          existing.displayName = msg.displayName.trim();
        }
        room.world.nations[existing.nationId].isBot = Boolean(
          room.world.nations[existing.nationId].collapsed
        );
        this.socketContext.set(ws, { roomCode: code, nationId: existing.nationId });
        this.sendTo(ws, {
          type: "joined_room",
          roomCode: code,
          assignedNationId: existing.nationId,
          reconnectToken: existing.reconnectToken,
          isHost: existing.isHost,
        });
        this.broadcastRoomState(room);
        return;
      }
    }

    // 2. New player joining lobby (or hot-joining an active non-collapsed AI nation)
    const allNationIds = Object.keys(room.world.nations);
    const preferred =
      msg.preferredNationId &&
      !room.seats.has(msg.preferredNationId) &&
      room.world.nations[msg.preferredNationId] &&
      !room.world.nations[msg.preferredNationId].collapsed
        ? msg.preferredNationId
        : undefined;
    const freeNationId =
      preferred ??
      allNationIds.find(
        (nid) => !room.seats.has(nid) && !room.world.nations[nid].collapsed
      );

    if (!freeNationId) {
      this.sendTo(ws, {
        type: "error",
        messageVi: "Phòng chơi đã đủ toàn bộ ghế quốc gia.",
      });
      return;
    }

    const reconnectToken = crypto.randomUUID();
    room.world.nations[freeNationId].isBot = false;
    room.seats.set(freeNationId, {
      nationId: freeNationId,
      displayName: msg.displayName.trim() || "Nguyên Thủ",
      connected: true,
      isHost: false,
      isReady: false,
      isAiCaretaker: false,
      missedTurnsStreak: 0,
      reconnectToken,
      socket: ws,
      submittedOrders: null,
    });

    this.socketContext.set(ws, { roomCode: code, nationId: freeNationId });
    this.saveRoomSnapshot(room);

    this.sendTo(ws, {
      type: "joined_room",
      roomCode: code,
      assignedNationId: freeNationId,
      reconnectToken,
      isHost: false,
    });
    this.broadcastRoomState(room);
  }

  private onSelectSeat(ws: WebSocket, targetNationId: string): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room || room.status !== "lobby") return;
    if (!room.world.nations[targetNationId] || room.seats.has(targetNationId)) {
      this.sendTo(ws, {
        type: "error",
        messageVi: "Quốc gia này đã có người chọn hoặc không hợp lệ.",
      });
      return;
    }

    const oldSeat = room.seats.get(ctx.nationId);
    if (!oldSeat) return;

    room.seats.delete(ctx.nationId);
    room.world.nations[ctx.nationId].isBot = true;

    oldSeat.nationId = targetNationId;
    room.seats.set(targetNationId, oldSeat);
    room.world.nations[targetNationId].isBot = false;
    if (oldSeat.isHost) {
      room.hostNationId = targetNationId;
    }
    this.socketContext.set(ws, { roomCode: room.roomCode, nationId: targetNationId });

    this.sendTo(ws, {
      type: "joined_room",
      roomCode: room.roomCode,
      assignedNationId: targetNationId,
      reconnectToken: oldSeat.reconnectToken,
      isHost: oldSeat.isHost,
    });
    this.saveRoomSnapshot(room);
    this.broadcastRoomState(room);
  }

  private onCustomizeNation(
    ws: WebSocket,
    nationId: string,
    patch: Partial<NationSetup>
  ): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room || room.status !== "lobby") return;
    if (ctx.nationId !== nationId) return;

    const n = room.world.nations[nationId];
    if (!n) return;
    n.setup = {
      ...n.setup,
      ...(patch.name ? { name: patch.name.trim().slice(0, 48) } : {}),
      ...(patch.capital ? { capital: patch.capital.trim().slice(0, 36) } : {}),
      ...(patch.flag ? { flag: patch.flag } : {}),
      ...(patch.regime ? { regime: patch.regime } : {}),
      ...(patch.stateStructure ? { stateStructure: patch.stateStructure } : {}),
      ...(patch.victoryGoal ? { victoryGoal: patch.victoryGoal } : {}),
      ...(patch.color ? { color: patch.color } : {}),
    };
    this.saveRoomSnapshot(room);
    this.broadcastRoomState(room);
  }

  private onStartMatch(ws: WebSocket): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room || room.status !== "lobby") return;
    if (room.hostNationId !== ctx.nationId) {
      this.sendTo(ws, {
        type: "error",
        messageVi: "Chỉ Chủ phòng mới có quyền bắt đầu ván chơi.",
      });
      return;
    }

    for (const id of Object.keys(room.world.nations)) {
      const hasHumanSeat = room.seats.has(id);
      room.world.nations[id].isBot =
        !hasHumanSeat || Boolean(room.world.nations[id].collapsed);
    }

    room.status = "playing";
    this.armTurnTimer(room);
    this.emitBotProposalsForTurn(room);
    this.saveRoomSnapshot(room);
    this.broadcastRoomState(room);
  }

  private armTurnTimer(room: RoomRecord): void {
    const sec = room.world.settings.turnTimerSeconds;
    room.turnDeadlineEpochMs = sec > 0 ? Date.now() + sec * 1000 : null;
  }

  private emitBotProposalsForTurn(room: RoomRecord): void {
    for (const n of Object.values(room.world.nations)) {
      const seat = room.seats.get(n.id);
      const isAi = n.isBot || seat?.isAiCaretaker;
      if (!isAi || n.collapsed) continue;

      const proposals = generateBotDiplomaticProposals(room.world, n.id);
      for (const prop of proposals) {
        const targetSeat = room.seats.get(prop.toNationId);
        const targetIsHuman =
          targetSeat && !targetSeat.isAiCaretaker && !room.world.nations[prop.toNationId].isBot;
        if (targetIsHuman) {
          room.world.pendingProposals.push(prop);
          this.sendTo(targetSeat.socket, {
            type: "proposal_notification",
            proposal: prop,
          });
        } else {
          const evalRes = evaluateProposalForBot(room.world, prop.toNationId, prop);
          if (evalRes.accepted) {
            room.world = applyAcceptedProposal(room.world, prop);
          }
        }
      }
    }
  }

  private onSubmitOrders(
    ws: WebSocket,
    orders: NationTurnOrders,
    ready: boolean
  ): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room || room.status !== "playing") return;
    const seat = room.seats.get(ctx.nationId);
    if (!seat) return;

    seat.submittedOrders = { ...orders, nationId: ctx.nationId };
    seat.isReady = ready;
    seat.isAiCaretaker = false;
    seat.missedTurnsStreak = 0;

    if (this.areAllActiveHumansReady(room)) {
      this.resolveRoomTurn(room, false);
    } else {
      this.broadcastRoomState(room);
    }
  }

  private areAllActiveHumansReady(room: RoomRecord): boolean {
    const activeHumans = Array.from(room.seats.values()).filter(
      (s) => !s.isAiCaretaker && !room.world.nations[s.nationId]?.collapsed
    );
    if (activeHumans.length === 0) return false;
    return activeHumans.every((s) => s.isReady);
  }

  public tickTimers(): void {
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (
        room.status === "playing" &&
        room.turnDeadlineEpochMs !== null &&
        now >= room.turnDeadlineEpochMs
      ) {
        this.resolveRoomTurn(room, true);
      }
    }
  }

  private resolveRoomTurn(room: RoomRecord, triggeredByTimeout: boolean): void {
    const allOrders: Record<string, NationTurnOrders> = {};

    for (const [nid, nation] of Object.entries(room.world.nations)) {
      const seat = room.seats.get(nid);
      if (seat && !seat.isAiCaretaker && !nation.collapsed) {
        if (triggeredByTimeout && !seat.isReady) {
          seat.missedTurnsStreak += 1;
          if (seat.missedTurnsStreak >= 2) {
            seat.isAiCaretaker = true;
          }
        }
        allOrders[nid] = seat.submittedOrders ?? { nationId: nid };
      } else {
        allOrders[nid] = generateBotTurnOrders(room.world, nid);
      }
    }

    room.world = resolveWorldTurn(room.world, allOrders);

    for (const seat of room.seats.values()) {
      seat.isReady = false;
      seat.submittedOrders = null;
    }

    if (room.world.calendar.isFinished) {
      room.status = "finished";
      room.turnDeadlineEpochMs = null;
    } else {
      this.armTurnTimer(room);
      this.emitBotProposalsForTurn(room);
    }

    this.saveRoomSnapshot(room);
    this.broadcastRoomState(room);
  }

  private onSendProposal(
    ws: WebSocket,
    rawProposal: NewDiplomaticProposal
  ): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room || room.status !== "playing") return;

    if (rawProposal.type === "tradeDeal") {
      const validParties =
        (rawProposal.deal.exporterId === ctx.nationId &&
          rawProposal.deal.importerId === rawProposal.toNationId) ||
        (rawProposal.deal.importerId === ctx.nationId &&
          rawProposal.deal.exporterId === rawProposal.toNationId);
      if (!validParties) {
        this.sendTo(ws, {
          type: "error",
          messageVi: "Hợp đồng thương mại chỉ được ký trực tiếp giữa hai quốc gia đàm phán.",
        });
        return;
      }
    }

    const proposal: DiplomaticProposal = {
      ...rawProposal,
      id: `prop_${crypto.randomUUID().slice(0, 8)}`,
      fromNationId: ctx.nationId,
    };

    const targetNation = room.world.nations[proposal.toNationId];
    if (!targetNation || proposal.toNationId === ctx.nationId) return;

    const targetSeat = room.seats.get(proposal.toNationId);
    const targetIsHuman =
      targetSeat && !targetSeat.isAiCaretaker && !targetNation.isBot;

    if (!targetIsHuman) {
      const decision = evaluateProposalForBot(
        room.world,
        proposal.toNationId,
        proposal
      );
      if (decision.accepted) {
        room.world = applyAcceptedProposal(room.world, proposal);
        this.saveRoomSnapshot(room);
      }
      this.sendTo(ws, {
        type: "proposal_resolved",
        proposalId: proposal.id,
        accepted: decision.accepted,
        messageVi: decision.reasonVi,
      });
      this.broadcastRoomState(room);
      return;
    }

    room.world.pendingProposals.push(proposal);
    this.sendTo(targetSeat.socket, {
      type: "proposal_notification",
      proposal,
    });
    this.broadcastRoomState(room);
  }

  private onRespondProposal(
    ws: WebSocket,
    proposalId: string,
    accepted: boolean
  ): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room || room.status !== "playing") return;

    const prop = room.world.pendingProposals.find((p) => p.id === proposalId);
    if (!prop || prop.toNationId !== ctx.nationId) return;

    const responderName = room.world.nations[ctx.nationId]?.setup.name ?? ctx.nationId;
    let finalAccepted = accepted;
    let msgVi = `${responderName} đã từ chối đề nghị ngoại giao.`;

    if (accepted) {
      const check = canApplyProposal(room.world, prop);
      if (check.ok) {
        room.world = applyAcceptedProposal(room.world, prop);
        msgVi = `${responderName} đã chấp thuận và ký kết đề nghị ngoại giao!`;
      } else {
        finalAccepted = false;
        room.world.pendingProposals = room.world.pendingProposals.filter(
          (p) => p.id !== proposalId
        );
        msgVi = check.reasonVi ?? "Không đủ điều kiện hiệu lực để ký kết thỏa thuận.";
      }
    } else {
      room.world.pendingProposals = room.world.pendingProposals.filter(
        (p) => p.id !== proposalId
      );
    }

    const senderSeat = room.seats.get(prop.fromNationId);
    if (senderSeat) {
      this.sendTo(senderSeat.socket, {
        type: "proposal_resolved",
        proposalId,
        accepted: finalAccepted,
        messageVi: msgVi,
      });
    }
    this.sendTo(ws, {
      type: "proposal_resolved",
      proposalId,
      accepted: finalAccepted,
      messageVi: msgVi,
    });

    this.saveRoomSnapshot(room);
    this.broadcastRoomState(room);
  }

  private onSendChat(
    ws: WebSocket,
    channel: "global" | "bloc" | "direct",
    targetId: string | undefined,
    text: string
  ): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room) return;
    const trimmed = text.trim().slice(0, 400);
    if (!trimmed) return;

    if (channel === "bloc") {
      const bloc = room.world.blocs.find((b) => b.id === targetId);
      if (!bloc || !bloc.memberIds.includes(ctx.nationId)) return;
    }

    const senderNation = room.world.nations[ctx.nationId];
    const chatMsg: ChatMessage = {
      id: crypto.randomUUID(),
      channel,
      senderNationId: ctx.nationId,
      senderName: senderNation?.setup.name ?? ctx.nationId,
      targetId,
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    room.chatLog.push(chatMsg);
    room.chatLog = room.chatLog.slice(-120);

    for (const seat of room.seats.values()) {
      const visible = this.filterChatForViewer(room, seat.nationId).some(
        (c) => c.id === chatMsg.id
      );
      if (visible) {
        this.sendTo(seat.socket, { type: "chat_message", message: chatMsg });
      }
    }
  }

  private onExportRoomSave(ws: WebSocket): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room) return;

    const isHost = room.hostNationId === ctx.nationId;
    const exportedWorld = isHost
      ? room.world
      : projectWorldForViewer(room.world, ctx.nationId);

    const save = serializeWorldSave({
      world: exportedWorld,
      mode: isHost ? "multiplayer-room" : "single",
      focusNationId: ctx.nationId,
      label: isHost
        ? `PHÒNG ${room.roomCode} - Năm ${room.world.calendar.year}, Quý ${room.world.calendar.quarter}`
        : `BẢN LƯU CÁ NHÂN (${room.roomCode}) - Năm ${room.world.calendar.year}, Quý ${room.world.calendar.quarter}`,
    });
    const filename = `phong-${room.roomCode.toLowerCase()}-nam-${room.world.calendar.year}-quy-${room.world.calendar.quarter}.json`;
    this.sendTo(ws, {
      type: "room_save_exported",
      json: JSON.stringify(save, null, 2),
      filename,
    });
  }

  private onEnableEndless(ws: WebSocket): void {
    const ctx = this.socketContext.get(ws);
    if (!ctx) return;
    const room = this.rooms.get(ctx.roomCode);
    if (!room || room.hostNationId !== ctx.nationId) return;

    room.world = unlockEndlessWorld(room.world);
    room.status = "playing";
    this.armTurnTimer(room);
    this.emitBotProposalsForTurn(room);
    this.saveRoomSnapshot(room);
    this.broadcastRoomState(room);
  }
}
