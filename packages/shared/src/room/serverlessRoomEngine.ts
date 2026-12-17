import {
  evaluateProposalForBot,
  generateBotDiplomaticProposals,
  generateBotTurnOrders,
} from "../ai/botController.js";
import { createInitialWorld } from "../engine/createWorld.js";
import {
  applyAcceptedProposal,
  canApplyProposal,
  resolveWorldTurn,
  unlockEndlessWorld,
} from "../engine/resolveWorldTurn.js";
import {
  parseAndValidateSaveFile,
  serializeWorldSave,
} from "../schema/saveValidator.js";
import {
  ChatMessage,
  ClientMessage,
  DiplomaticProposal,
  NationTurnOrders,
  PublicRoomMeta,
  RoomPlayerSeat,
  ServerMessage,
  WorldState,
} from "../schema/types.js";

export interface ServerlessRoomSeat extends RoomPlayerSeat {
  reconnectToken: string;
  lastSeenEpochMs: number;
  submittedOrders: NationTurnOrders | null;
  inbox: ServerMessage[];
}

export interface PersistedOnlineRoom {
  roomCode: string;
  version: number;
  status: "lobby" | "playing" | "finished";
  hostNationId: string;
  turnDeadlineEpochMs: number | null;
  world: WorldState;
  seats: Record<string, ServerlessRoomSeat>;
  chatLog: ChatMessage[];
}

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateServerlessRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return code;
}

function makeToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tok_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
}

export function projectWorldForSeat(
  world: WorldState,
  viewerNationId: string
): WorldState {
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

function filterChatForSeat(
  room: PersistedOnlineRoom,
  viewerNationId: string
): ChatMessage[] {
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

function buildPublicMeta(
  room: PersistedOnlineRoom,
  nowMs: number
): PublicRoomMeta {
  const seats: RoomPlayerSeat[] = Object.values(room.seats).map((s) => ({
    nationId: s.nationId,
    displayName: s.displayName,
    connected: nowMs - s.lastSeenEpochMs < 20_000,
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

export function buildRoomStateForSeat(
  room: PersistedOnlineRoom,
  viewerNationId: string,
  nowMs: number
): Extract<ServerMessage, { type: "room_state" }> {
  return {
    type: "room_state",
    meta: buildPublicMeta(room, nowMs),
    world: projectWorldForSeat(room.world, viewerNationId),
    chatLog: filterChatForSeat(room, viewerNationId),
  };
}

function pushSeatInbox(seat: ServerlessRoomSeat, msg: ServerMessage): void {
  seat.inbox.push(msg);
  if (seat.inbox.length > 25) {
    seat.inbox = seat.inbox.slice(-25);
  }
}

function emitBotProposals(room: PersistedOnlineRoom): void {
  for (const n of Object.values(room.world.nations)) {
    const seat = room.seats[n.id];
    const isAi = n.isBot || seat?.isAiCaretaker;
    if (!isAi || n.collapsed) continue;

    const proposals = generateBotDiplomaticProposals(room.world, n.id);
    for (const prop of proposals) {
      const targetSeat = room.seats[prop.toNationId];
      const targetIsHuman =
        targetSeat &&
        !targetSeat.isAiCaretaker &&
        !room.world.nations[prop.toNationId].isBot;
      if (targetIsHuman) {
        room.world.pendingProposals.push(prop);
        pushSeatInbox(targetSeat, {
          type: "proposal_notification",
          proposal: prop,
        });
      } else {
        const dec = evaluateProposalForBot(room.world, prop.toNationId, prop);
        if (dec.accepted) {
          room.world = applyAcceptedProposal(room.world, prop);
        }
      }
    }
  }
}

function armTimer(room: PersistedOnlineRoom, nowMs: number): void {
  const sec = room.world.settings.turnTimerSeconds;
  room.turnDeadlineEpochMs = sec > 0 ? nowMs + sec * 1000 : null;
}

function resolveTurnInPlace(
  room: PersistedOnlineRoom,
  triggeredByTimeout: boolean,
  nowMs: number
): void {
  const allOrders: Record<string, NationTurnOrders> = {};

  for (const [nid, nation] of Object.entries(room.world.nations)) {
    const seat = room.seats[nid];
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
  for (const seat of Object.values(room.seats)) {
    seat.isReady = false;
    seat.submittedOrders = null;
  }

  if (room.world.calendar.isFinished) {
    room.status = "finished";
    room.turnDeadlineEpochMs = null;
  } else {
    armTimer(room, nowMs);
    emitBotProposals(room);
  }
  room.version += 1;
}

function findSeatByToken(
  room: PersistedOnlineRoom,
  token?: string
): ServerlessRoomSeat | undefined {
  if (!token) return undefined;
  return Object.values(room.seats).find((s) => s.reconnectToken === token);
}

export function createServerlessRoom(
  msg: Extract<ClientMessage, { type: "create_room" }>,
  roomCode: string,
  nowMs = Date.now()
): {
  room: PersistedOnlineRoom;
  hostToken: string;
  responses: ServerMessage[];
} {
  const world = createInitialWorld({
    seed: Math.floor(10000 + Math.random() * 900000),
    nationCount: msg.nationCount,
    maxTurns: msg.maxTurns,
    turnTimerSeconds: msg.turnTimerSeconds,
    humanNationIds: [],
  });

  const firstId = Object.keys(world.nations)[0];
  world.nations[firstId].isBot = false;
  const hostToken = makeToken();

  const room: PersistedOnlineRoom = {
    roomCode,
    version: 1,
    status: "lobby",
    hostNationId: firstId,
    turnDeadlineEpochMs: null,
    world,
    seats: {
      [firstId]: {
        nationId: firstId,
        displayName: msg.displayName.trim() || "Chủ Phòng",
        connected: true,
        isHost: true,
        isReady: false,
        isAiCaretaker: false,
        missedTurnsStreak: 0,
        reconnectToken: hostToken,
        lastSeenEpochMs: nowMs,
        submittedOrders: null,
        inbox: [],
      },
    },
    chatLog: [
      {
        id: makeToken(),
        channel: "system",
        senderNationId: "system",
        senderName: "Hệ thống",
        text: `Phòng ${roomCode} đã mở cho tối đa ${msg.nationCount} quốc gia.`,
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };

  return {
    room,
    hostToken,
    responses: [
      {
        type: "joined_room",
        roomCode,
        assignedNationId: firstId,
        reconnectToken: hostToken,
        isHost: true,
      },
      buildRoomStateForSeat(room, firstId, nowMs),
    ],
  };
}

export function restoreServerlessRoom(
  msg: Extract<ClientMessage, { type: "restore_room_from_save" }>,
  roomCode: string,
  nowMs = Date.now()
):
  | {
      ok: true;
      room: PersistedOnlineRoom;
      hostToken: string;
      responses: ServerMessage[];
    }
  | { ok: false; errorVi: string } {
  const validated = parseAndValidateSaveFile(msg.rawSaveJson);
  if (!validated.ok) {
    return { ok: false, errorVi: validated.errorVi };
  }

  const world = structuredClone(validated.save.world);
  if (msg.turnTimerSeconds !== undefined) {
    world.settings.turnTimerSeconds = msg.turnTimerSeconds;
  }
  for (const n of Object.values(world.nations)) {
    n.isBot = true;
  }

  const hostNationId = world.nations[validated.save.focusNationId]
    ? validated.save.focusNationId
    : Object.keys(world.nations)[0];
  world.nations[hostNationId].isBot = false;

  const hostToken = makeToken();
  const room: PersistedOnlineRoom = {
    roomCode,
    version: 1,
    status: "lobby",
    hostNationId,
    turnDeadlineEpochMs: null,
    world,
    seats: {
      [hostNationId]: {
        nationId: hostNationId,
        displayName: msg.displayName.trim() || "Chủ Phòng",
        connected: true,
        isHost: true,
        isReady: false,
        isAiCaretaker: false,
        missedTurnsStreak: 0,
        reconnectToken: hostToken,
        lastSeenEpochMs: nowMs,
        submittedOrders: null,
        inbox: [],
      },
    },
    chatLog: [
      {
        id: makeToken(),
        channel: "system",
        senderNationId: "system",
        senderName: "Hệ thống",
        text: `Đã khôi phục thế giới tại Năm ${world.calendar.year}, Quý ${world.calendar.quarter}.`,
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };

  return {
    ok: true,
    room,
    hostToken,
    responses: [
      {
        type: "joined_room",
        roomCode,
        assignedNationId: hostNationId,
        reconnectToken: hostToken,
        isHost: true,
      },
      buildRoomStateForSeat(room, hostNationId, nowMs),
    ],
  };
}

export function applyServerlessRoomMessage(
  inputRoom: PersistedOnlineRoom,
  msg: ClientMessage,
  callerToken?: string,
  nowMs = Date.now()
): {
  room: PersistedOnlineRoom;
  responses: ServerMessage[];
  assignedToken?: string;
  mutated: boolean;
} {
  const room = structuredClone(inputRoom);

  // Lazy timeout check before processing action
  if (
    room.status === "playing" &&
    room.turnDeadlineEpochMs !== null &&
    nowMs >= room.turnDeadlineEpochMs
  ) {
    resolveTurnInPlace(room, true, nowMs);
  }

  if (msg.type === "join_room") {
    const existing = findSeatByToken(room, msg.reconnectToken ?? callerToken);
    if (existing) {
      existing.lastSeenEpochMs = nowMs;
      existing.connected = true;
      existing.isAiCaretaker = false;
      existing.missedTurnsStreak = 0;
      if (msg.displayName.trim()) {
        existing.displayName = msg.displayName.trim();
      }
      room.world.nations[existing.nationId].isBot = Boolean(
        room.world.nations[existing.nationId].collapsed
      );
      room.version += 1;
      const drained = [...existing.inbox];
      existing.inbox = [];
      return {
        room,
        assignedToken: existing.reconnectToken,
        mutated: true,
        responses: [
          {
            type: "joined_room",
            roomCode: room.roomCode,
            assignedNationId: existing.nationId,
            reconnectToken: existing.reconnectToken,
            isHost: existing.isHost,
          },
          ...drained,
          buildRoomStateForSeat(room, existing.nationId, nowMs),
        ],
      };
    }

    const allIds = Object.keys(room.world.nations);
    const preferred =
      msg.preferredNationId &&
      !room.seats[msg.preferredNationId] &&
      room.world.nations[msg.preferredNationId] &&
      !room.world.nations[msg.preferredNationId].collapsed
        ? msg.preferredNationId
        : undefined;
    const freeId =
      preferred ??
      allIds.find((nid) => !room.seats[nid] && !room.world.nations[nid].collapsed);

    if (!freeId) {
      return {
        room,
        mutated: false,
        responses: [
          {
            type: "error",
            messageVi: "Phòng chơi đã đủ toàn bộ ghế quốc gia.",
          },
        ],
      };
    }

    const token = makeToken();
    room.world.nations[freeId].isBot = false;
    room.seats[freeId] = {
      nationId: freeId,
      displayName: msg.displayName.trim() || "Nguyên Thủ",
      connected: true,
      isHost: false,
      isReady: false,
      isAiCaretaker: false,
      missedTurnsStreak: 0,
      reconnectToken: token,
      lastSeenEpochMs: nowMs,
      submittedOrders: null,
      inbox: [],
    };
    room.version += 1;

    return {
      room,
      assignedToken: token,
      mutated: true,
      responses: [
        {
          type: "joined_room",
          roomCode: room.roomCode,
          assignedNationId: freeId,
          reconnectToken: token,
          isHost: false,
        },
        buildRoomStateForSeat(room, freeId, nowMs),
      ],
    };
  }

  const callerSeat = findSeatByToken(room, callerToken);
  if (!callerSeat) {
    return {
      room,
      mutated: false,
      responses: [
        {
          type: "error",
          messageVi: "Phiên kết nối phòng không hợp lệ. Vui lòng vào lại phòng.",
        },
      ],
    };
  }
  callerSeat.lastSeenEpochMs = nowMs;

  if (msg.type === "select_seat") {
    if (
      room.status !== "lobby" ||
      !room.world.nations[msg.nationId] ||
      room.seats[msg.nationId]
    ) {
      return {
        room,
        mutated: false,
        responses: [
          {
            type: "error",
            messageVi: "Quốc gia này đã có người chọn hoặc không hợp lệ.",
          },
        ],
      };
    }
    const oldId = callerSeat.nationId;
    delete room.seats[oldId];
    room.world.nations[oldId].isBot = true;

    callerSeat.nationId = msg.nationId;
    room.seats[msg.nationId] = callerSeat;
    room.world.nations[msg.nationId].isBot = false;
    if (callerSeat.isHost) {
      room.hostNationId = msg.nationId;
    }
    room.version += 1;
    return {
      room,
      mutated: true,
      responses: [
        {
          type: "joined_room",
          roomCode: room.roomCode,
          assignedNationId: msg.nationId,
          reconnectToken: callerSeat.reconnectToken,
          isHost: callerSeat.isHost,
        },
        buildRoomStateForSeat(room, msg.nationId, nowMs),
      ],
    };
  }

  if (msg.type === "customize_nation") {
    if (room.status !== "lobby" || callerSeat.nationId !== msg.nationId) {
      return { room, mutated: false, responses: [] };
    }
    const n = room.world.nations[msg.nationId];
    const patch = msg.setupPatch;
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
    room.version += 1;
    return {
      room,
      mutated: true,
      responses: [buildRoomStateForSeat(room, callerSeat.nationId, nowMs)],
    };
  }

  if (msg.type === "start_match") {
    if (room.status !== "lobby" || room.hostNationId !== callerSeat.nationId) {
      return {
        room,
        mutated: false,
        responses: [
          {
            type: "error",
            messageVi: "Chỉ Chủ phòng mới có quyền bắt đầu ván chơi.",
          },
        ],
      };
    }
    for (const nid of Object.keys(room.world.nations)) {
      room.world.nations[nid].isBot =
        !room.seats[nid] || Boolean(room.world.nations[nid].collapsed);
    }
    room.status = "playing";
    armTimer(room, nowMs);
    emitBotProposals(room);
    room.version += 1;
    const drained = [...callerSeat.inbox];
    callerSeat.inbox = [];
    return {
      room,
      mutated: true,
      responses: [...drained, buildRoomStateForSeat(room, callerSeat.nationId, nowMs)],
    };
  }

  if (msg.type === "submit_orders") {
    if (room.status !== "playing") {
      return { room, mutated: false, responses: [] };
    }
    callerSeat.submittedOrders = {
      ...msg.orders,
      nationId: callerSeat.nationId,
    };
    callerSeat.isReady = msg.ready;
    callerSeat.isAiCaretaker = false;
    callerSeat.missedTurnsStreak = 0;

    const activeHumans = Object.values(room.seats).filter(
      (s) => !s.isAiCaretaker && !room.world.nations[s.nationId]?.collapsed
    );
    if (activeHumans.length > 0 && activeHumans.every((s) => s.isReady)) {
      resolveTurnInPlace(room, false, nowMs);
    } else {
      room.version += 1;
    }

    const drained = [...callerSeat.inbox];
    callerSeat.inbox = [];
    return {
      room,
      mutated: true,
      responses: [...drained, buildRoomStateForSeat(room, callerSeat.nationId, nowMs)],
    };
  }

  if (msg.type === "send_proposal") {
    if (room.status !== "playing") {
      return { room, mutated: false, responses: [] };
    }
    const raw = msg.proposal;
    if (raw.type === "tradeDeal") {
      const validParties =
        (raw.deal.exporterId === callerSeat.nationId &&
          raw.deal.importerId === raw.toNationId) ||
        (raw.deal.importerId === callerSeat.nationId &&
          raw.deal.exporterId === raw.toNationId);
      if (!validParties) {
        return {
          room,
          mutated: false,
          responses: [
            {
              type: "error",
              messageVi: "Hợp đồng thương mại chỉ được ký trực tiếp giữa hai quốc gia đàm phán.",
            },
          ],
        };
      }
    }

    const proposal: DiplomaticProposal = {
      ...raw,
      id: `prop_${makeToken().slice(0, 8)}`,
      fromNationId: callerSeat.nationId,
    };
    const targetNation = room.world.nations[proposal.toNationId];
    if (!targetNation || proposal.toNationId === callerSeat.nationId) {
      return { room, mutated: false, responses: [] };
    }

    const targetSeat = room.seats[proposal.toNationId];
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
      }
      room.version += 1;
      return {
        room,
        mutated: true,
        responses: [
          {
            type: "proposal_resolved",
            proposalId: proposal.id,
            accepted: decision.accepted,
            messageVi: decision.reasonVi,
          },
          buildRoomStateForSeat(room, callerSeat.nationId, nowMs),
        ],
      };
    }

    room.world.pendingProposals.push(proposal);
    pushSeatInbox(targetSeat, {
      type: "proposal_notification",
      proposal,
    });
    room.version += 1;
    return {
      room,
      mutated: true,
      responses: [buildRoomStateForSeat(room, callerSeat.nationId, nowMs)],
    };
  }

  if (msg.type === "respond_proposal") {
    const prop = room.world.pendingProposals.find((p) => p.id === msg.proposalId);
    if (!prop || prop.toNationId !== callerSeat.nationId) {
      return { room, mutated: false, responses: [] };
    }

    const responderName =
      room.world.nations[callerSeat.nationId]?.setup.name ?? callerSeat.nationId;
    let finalAccepted = msg.accepted;
    let msgVi = `${responderName} đã từ chối đề nghị ngoại giao.`;

    if (msg.accepted) {
      const check = canApplyProposal(room.world, prop);
      if (check.ok) {
        room.world = applyAcceptedProposal(room.world, prop);
        msgVi = `${responderName} đã chấp thuận và ký kết đề nghị ngoại giao!`;
      } else {
        finalAccepted = false;
        room.world.pendingProposals = room.world.pendingProposals.filter(
          (p) => p.id !== msg.proposalId
        );
        msgVi = check.reasonVi ?? "Không đủ điều kiện hiệu lực để ký kết thỏa thuận.";
      }
    } else {
      room.world.pendingProposals = room.world.pendingProposals.filter(
        (p) => p.id !== msg.proposalId
      );
    }

    const resolvedEvent: ServerMessage = {
      type: "proposal_resolved",
      proposalId: msg.proposalId,
      accepted: finalAccepted,
      messageVi: msgVi,
    };

    const senderSeat = room.seats[prop.fromNationId];
    if (senderSeat) {
      pushSeatInbox(senderSeat, resolvedEvent);
    }
    room.version += 1;

    return {
      room,
      mutated: true,
      responses: [
        resolvedEvent,
        buildRoomStateForSeat(room, callerSeat.nationId, nowMs),
      ],
    };
  }

  if (msg.type === "send_chat") {
    const trimmed = msg.text.trim().slice(0, 400);
    if (!trimmed) return { room, mutated: false, responses: [] };

    if (msg.channel === "bloc") {
      const bloc = room.world.blocs.find((b) => b.id === msg.targetId);
      if (!bloc || !bloc.memberIds.includes(callerSeat.nationId)) {
        return { room, mutated: false, responses: [] };
      }
    }

    const chatMsg: ChatMessage = {
      id: makeToken(),
      channel: msg.channel,
      senderNationId: callerSeat.nationId,
      senderName:
        room.world.nations[callerSeat.nationId]?.setup.name ?? callerSeat.nationId,
      targetId: msg.targetId,
      text: trimmed,
      timestamp: new Date(nowMs).toISOString(),
    };
    room.chatLog.push(chatMsg);
    room.chatLog = room.chatLog.slice(-120);
    room.version += 1;

    return {
      room,
      mutated: true,
      responses: [buildRoomStateForSeat(room, callerSeat.nationId, nowMs)],
    };
  }

  if (msg.type === "export_room_save") {
    const isHost = room.hostNationId === callerSeat.nationId;
    const exportedWorld = isHost
      ? room.world
      : projectWorldForSeat(room.world, callerSeat.nationId);
    const save = serializeWorldSave({
      world: exportedWorld,
      mode: isHost ? "multiplayer-room" : "single",
      focusNationId: callerSeat.nationId,
      label: isHost
        ? `PHÒNG ${room.roomCode} - Năm ${room.world.calendar.year}, Quý ${room.world.calendar.quarter}`
        : `BẢN LƯU CÁ NHÂN (${room.roomCode}) - Năm ${room.world.calendar.year}, Quý ${room.world.calendar.quarter}`,
    });
    const filename = `phong-${room.roomCode.toLowerCase()}-nam-${room.world.calendar.year}-quy-${room.world.calendar.quarter}.json`;
    return {
      room,
      mutated: false,
      responses: [
        {
          type: "room_save_exported",
          json: JSON.stringify(save, null, 2),
          filename,
        },
      ],
    };
  }

  if (msg.type === "enable_endless") {
    if (room.hostNationId !== callerSeat.nationId) {
      return { room, mutated: false, responses: [] };
    }
    room.world = unlockEndlessWorld(room.world);
    room.status = "playing";
    armTimer(room, nowMs);
    emitBotProposals(room);
    room.version += 1;
    return {
      room,
      mutated: true,
      responses: [buildRoomStateForSeat(room, callerSeat.nationId, nowMs)],
    };
  }

  return { room, mutated: false, responses: [] };
}

export function pollServerlessRoom(
  inputRoom: PersistedOnlineRoom,
  callerToken: string,
  sinceVersion: number,
  nowMs = Date.now()
): {
  room: PersistedOnlineRoom;
  unchanged: boolean;
  version: number;
  messages: ServerMessage[];
  mutated: boolean;
} {
  const room = structuredClone(inputRoom);
  let mutated = false;

  if (
    room.status === "playing" &&
    room.turnDeadlineEpochMs !== null &&
    nowMs >= room.turnDeadlineEpochMs
  ) {
    resolveTurnInPlace(room, true, nowMs);
    mutated = true;
  }

  const seat = findSeatByToken(room, callerToken);
  if (!seat) {
    return {
      room,
      unchanged: false,
      version: room.version,
      mutated,
      messages: [
        {
          type: "error",
          messageVi: "Không tìm thấy phiên người chơi trong phòng.",
        },
      ],
    };
  }

  if (nowMs - seat.lastSeenEpochMs >= 8_000) {
    seat.lastSeenEpochMs = nowMs;
    mutated = true;
  }

  const hasInbox = seat.inbox.length > 0;
  if (!hasInbox && room.version <= sinceVersion) {
    return {
      room,
      unchanged: true,
      version: room.version,
      messages: [],
      mutated,
    };
  }

  const drained = [...seat.inbox];
  if (hasInbox) {
    seat.inbox = [];
    mutated = true;
  }

  return {
    room,
    unchanged: false,
    version: room.version,
    mutated,
    messages: [...drained, buildRoomStateForSeat(room, seat.nationId, nowMs)],
  };
}
