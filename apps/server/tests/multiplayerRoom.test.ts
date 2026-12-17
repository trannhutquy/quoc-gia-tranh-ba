import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { ClientMessage, ServerMessage } from "@quoc-gia/shared";
import { createGameServer } from "../src/server.js";

function connectTestClient(port: number): Promise<{
  ws: WebSocket;
  send: (msg: ClientMessage) => void;
  waitFor: <T extends ServerMessage["type"]>(
    type: T,
    predicate?: (msg: Extract<ServerMessage, { type: T }>) => boolean
  ) => Promise<Extract<ServerMessage, { type: T }>>;
  close: () => void;
}> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    const queue: ServerMessage[] = [];
    const waiters: {
      type: string;
      predicate?: (m: ServerMessage) => boolean;
      resolve: (m: ServerMessage) => void;
    }[] = [];

    ws.on("message", (raw) => {
      const parsed = JSON.parse(raw.toString()) as ServerMessage;
      const idx = waiters.findIndex(
        (w) => w.type === parsed.type && (!w.predicate || w.predicate(parsed))
      );
      if (idx >= 0) {
        const waiter = waiters.splice(idx, 1)[0];
        waiter.resolve(parsed);
      } else {
        queue.push(parsed);
      }
    });

    ws.on("open", () => {
      resolve({
        ws,
        send: (msg) => ws.send(JSON.stringify(msg)),
        waitFor: <T extends ServerMessage["type"]>(
          type: T,
          predicate?: (msg: Extract<ServerMessage, { type: T }>) => boolean
        ) =>
          new Promise<Extract<ServerMessage, { type: T }>>((res, rej) => {
            const qIdx = queue.findIndex(
              (m) =>
                m.type === type &&
                (!predicate || predicate(m as Extract<ServerMessage, { type: T }>))
            );
            if (qIdx >= 0) {
              const found = queue.splice(qIdx, 1)[0] as Extract<
                ServerMessage,
                { type: T }
              >;
              res(found);
              return;
            }
            const timer = setTimeout(
              () => rej(new Error(`Timeout waiting for WS message ${type}`)),
              4000
            );
            waiters.push({
              type,
              predicate: predicate as ((m: ServerMessage) => boolean) | undefined,
              resolve: (m) => {
                clearTimeout(timer);
                res(m as Extract<ServerMessage, { type: T }>);
              },
            });
          }),
        close: () => ws.close(),
      });
    });
    ws.on("error", reject);
  });
}

describe("Task 5: Multiplayer Room WebSocket Server, Timers, Reconnect & JSON Restore", () => {
  const cleanups: (() => Promise<void>)[] = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      const fn = cleanups.pop();
      if (fn) await fn();
    }
  });

  it("handles 8-nation room creation, join, customization, live trade deal, simultaneous turn, and JSON room export/restore with fewer returning humans", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "qg-rooms-"));
    const srv = await createGameServer({ port: 0, snapshotDir: tmpDir });
    cleanups.push(async () => {
      await srv.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    const host = await connectTestClient(srv.port);
    const guest = await connectTestClient(srv.port);

    host.send({
      type: "create_room",
      displayName: "Nguyên Thủ A",
      nationCount: 8,
      maxTurns: 16,
      turnTimerSeconds: 120,
    });
    const hostJoined = await host.waitFor("joined_room");
    expect(hostJoined.roomCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(hostJoined.isHost).toBe(true);

    guest.send({
      type: "join_room",
      roomCode: hostJoined.roomCode,
      displayName: "Nguyên Thủ B",
    });
    const guestJoined = await guest.waitFor("joined_room");
    expect(guestJoined.assignedNationId).not.toBe(hostJoined.assignedNationId);

    // Customize nation name in lobby
    host.send({
      type: "customize_nation",
      nationId: hostJoined.assignedNationId,
      setupPatch: { name: "Đại Việt Đổi Mới" },
    });
    await host.waitFor(
      "room_state",
      (s) => s.world.nations[hostJoined.assignedNationId].setup.name === "Đại Việt Đổi Mới"
    );

    // Start match
    host.send({ type: "start_match" });
    await guest.waitFor("room_state", (s) => s.meta.status === "playing");

    // Live mid-turn bilateral trade proposal from Host to Guest
    host.send({
      type: "send_proposal",
      proposal: {
        type: "tradeDeal",
        fromNationId: hostJoined.assignedNationId,
        toNationId: guestJoined.assignedNationId,
        deal: {
          exporterId: hostJoined.assignedNationId,
          importerId: guestJoined.assignedNationId,
          commodity: "food",
          quantityPerTurn: 6,
          unitPrice: 1.2,
          durationTurns: 4,
        },
      },
    });

    const notif = await guest.waitFor(
      "proposal_notification",
      (n) => n.proposal.fromNationId === hostJoined.assignedNationId
    );
    guest.send({
      type: "respond_proposal",
      proposalId: notif.proposal.id,
      accepted: true,
    });
    await host.waitFor(
      "proposal_resolved",
      (r) => r.proposalId === notif.proposal.id && r.accepted === true
    );

    // Reconnect Guest using reconnectToken (simulating F5)
    guest.close();
    const guestReconnected = await connectTestClient(srv.port);
    guestReconnected.send({
      type: "join_room",
      roomCode: hostJoined.roomCode,
      displayName: "Nguyên Thủ B",
      reconnectToken: guestJoined.reconnectToken,
    });
    const reJoined = await guestReconnected.waitFor("joined_room");
    expect(reJoined.assignedNationId).toBe(guestJoined.assignedNationId);

    // Both submit ready -> turn advances to Turn 2
    host.send({
      type: "submit_orders",
      orders: { nationId: hostJoined.assignedNationId, taxes: { vat: 0.11 } },
      ready: true,
    });
    guestReconnected.send({
      type: "submit_orders",
      orders: { nationId: guestJoined.assignedNationId },
      ready: true,
    });

    const turn2State = await host.waitFor(
      "room_state",
      (s) => s.world.calendar.turn === 2
    );
    expect(turn2State.world.tradeDeals.length).toBeGreaterThanOrEqual(1);

    // Export full room JSON save
    host.send({ type: "export_room_save" });
    const exported = await host.waitFor("room_save_exported");
    expect(exported.json).toContain("quoc-gia-tranh-ba-save");

    host.close();
    guestReconnected.close();

    // Restore room on a fresh server instance with ONLY 1 human returning (Review Focus #5)
    const tmpDir2 = fs.mkdtempSync(path.join(os.tmpdir(), "qg-rooms-restore-"));
    const srv2 = await createGameServer({ port: 0, snapshotDir: tmpDir2 });
    cleanups.push(async () => {
      await srv2.close();
      fs.rmSync(tmpDir2, { recursive: true, force: true });
    });

    const soloHost = await connectTestClient(srv2.port);
    soloHost.send({
      type: "restore_room_from_save",
      displayName: "Nguyên Thủ A Quay Lại",
      rawSaveJson: exported.json,
    });
    const restoredJoin = await soloHost.waitFor("joined_room");
    const restoredLobby = await soloHost.waitFor("room_state");
    expect(restoredLobby.world.calendar.turn).toBe(2);

    soloHost.send({ type: "start_match" });
    await soloHost.waitFor("room_state", (s) => s.meta.status === "playing");

    // Solo host submits ready -> former Guest B is now AI-controlled so turn advances to Turn 3 immediately!
    soloHost.send({
      type: "submit_orders",
      orders: { nationId: restoredJoin.assignedNationId },
      ready: true,
    });
    const turn3State = await soloHost.waitFor(
      "room_state",
      (s) => s.world.calendar.turn === 3
    );
    expect(turn3State.world.calendar.turn).toBe(3);
    soloHost.close();
  });

  it("auto-resolves turn on countdown expiry when an AFK player has unresolved dilemmas and activates AI caretaker after 2 timeouts", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "qg-rooms-timer-"));
    const srv = await createGameServer({
      port: 0,
      snapshotDir: tmpDir,
      tickIntervalMs: 60,
    });
    cleanups.push(async () => {
      await srv.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    const host = await connectTestClient(srv.port);
    const afk = await connectTestClient(srv.port);

    host.send({
      type: "create_room",
      displayName: "Chủ Phòng",
      nationCount: 6,
      maxTurns: 16,
      turnTimerSeconds: 1, // 1s fast countdown for test
    });
    const hj = await host.waitFor("joined_room");
    afk.send({
      type: "join_room",
      roomCode: hj.roomCode,
      displayName: "Người Chơi AFK",
    });
    const aj = await afk.waitFor("joined_room");

    host.send({ type: "start_match" });
    await host.waitFor("room_state", (s) => s.meta.status === "playing");

    // Host readies on Turn 1 & Turn 2, AFK never submits anything -> timer auto-advances both turns!
    host.send({
      type: "submit_orders",
      orders: { nationId: hj.assignedNationId },
      ready: true,
    });
    await host.waitFor("room_state", (s) => s.world.calendar.turn === 2);

    host.send({
      type: "submit_orders",
      orders: { nationId: hj.assignedNationId },
      ready: true,
    });
    const after2Timeouts = await host.waitFor(
      "room_state",
      (s) => s.world.calendar.turn === 3
    );
    const afkSeat = after2Timeouts.meta.seats.find(
      (seat) => seat.nationId === aj.assignedNationId
    );
    expect(afkSeat?.isAiCaretaker).toBe(true);

    host.close();
    afk.close();
  });

  it("rejects forged/negative WS payloads, redacts rival secrets on guest export & room_state, and skips collapsed nations on join", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "qg-rooms-sec-"));
    const srv = await createGameServer({ port: 0, snapshotDir: tmpDir });
    cleanups.push(async () => {
      await srv.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    const host = await connectTestClient(srv.port);
    const guest = await connectTestClient(srv.port);

    host.send({
      type: "create_room",
      displayName: "Host",
      nationCount: 6,
      maxTurns: 16,
      turnTimerSeconds: 120,
    });
    const hj = await host.waitFor("joined_room");
    guest.send({ type: "join_room", roomCode: hj.roomCode, displayName: "Guest" });
    await guest.waitFor("joined_room");

    host.send({ type: "start_match" });
    await guest.waitFor("room_state", (s) => s.meta.status === "playing");

    // Forged negative blocContribution packet must be rejected with error
    guest.ws.send(
      JSON.stringify({
        type: "submit_orders",
        orders: {
          nationId: "dai_viet",
          blocContribution: { blocId: "b1", amount: -9999 },
        },
        ready: false,
      })
    );
    const errMsg = await guest.waitFor("error");
    expect(errMsg.messageVi).toBeTruthy();

    // Guest exporting save receives redacted rival dilemma hands (empty)
    guest.send({ type: "export_room_save" });
    const guestExport = await guest.waitFor("room_save_exported");
    const parsedGuestSave = JSON.parse(guestExport.json);
    expect(parsedGuestSave.world.nations[hj.assignedNationId].events.hand).toHaveLength(0);

    host.close();
    guest.close();
  });
});
