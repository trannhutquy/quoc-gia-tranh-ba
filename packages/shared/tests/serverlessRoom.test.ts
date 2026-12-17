import { describe, expect, it } from "vitest";
import {
  applyServerlessRoomMessage,
  createServerlessRoom,
  pollServerlessRoom,
  restoreServerlessRoom,
} from "../src/index.js";

describe("Serverless Redis Room Engine (Vercel Functions Multiplayer)", () => {
  it("runs an 8-nation room lifecycle: create, join, live trade proposal + inbox delivery, simultaneous turn, guest secret redaction, and JSON restore", () => {
    const t0 = 1_700_000_000_000;
    const created = createServerlessRoom(
      {
        type: "create_room",
        displayName: "Chủ Phòng",
        nationCount: 8,
        maxTurns: 16,
        turnTimerSeconds: 120,
      },
      "VN8899",
      t0
    );

    let room = created.room;
    const hostToken = created.hostToken;
    const hostId = room.hostNationId;

    // Guest joins
    const joined = applyServerlessRoomMessage(
      room,
      {
        type: "join_room",
        roomCode: "VN8899",
        displayName: "Khách B",
      },
      undefined,
      t0 + 100
    );
    room = joined.room;
    const guestJoinMsg = joined.responses.find((m) => m.type === "joined_room");
    expect(guestJoinMsg?.type).toBe("joined_room");
    if (!guestJoinMsg || guestJoinMsg.type !== "joined_room") throw new Error("missing join");
    const guestToken = guestJoinMsg.reconnectToken;
    const guestId = guestJoinMsg.assignedNationId;

    // Host starts match
    const started = applyServerlessRoomMessage(
      room,
      { type: "start_match" },
      hostToken,
      t0 + 200
    );
    room = started.room;
    expect(room.status).toBe("playing");

    // Host proposes bilateral trade deal to Guest -> Guest receives proposal_notification on next poll
    const proposed = applyServerlessRoomMessage(
      room,
      {
        type: "send_proposal",
        proposal: {
          type: "tradeDeal",
          fromNationId: hostId,
          toNationId: guestId,
          deal: {
            exporterId: hostId,
            importerId: guestId,
            commodity: "food",
            quantityPerTurn: 5,
            unitPrice: 1.2,
            durationTurns: 4,
          },
        },
      },
      hostToken,
      t0 + 300
    );
    room = proposed.room;

    const guestPoll = pollServerlessRoom(room, guestToken, 0, t0 + 400);
    room = guestPoll.room;
    const propNotif = guestPoll.messages.find(
      (m) =>
        m.type === "proposal_notification" &&
        m.proposal.fromNationId === hostId
    );
    expect(propNotif?.type).toBe("proposal_notification");
    if (!propNotif || propNotif.type !== "proposal_notification") {
      throw new Error("missing proposal_notification");
    }

    // Guest accepts proposal
    const accepted = applyServerlessRoomMessage(
      room,
      {
        type: "respond_proposal",
        proposalId: propNotif.proposal.id,
        accepted: true,
      },
      guestToken,
      t0 + 500
    );
    room = accepted.room;

    // Guest exports save -> rival dilemma hands must be redacted
    const guestExport = applyServerlessRoomMessage(
      room,
      { type: "export_room_save" },
      guestToken,
      t0 + 600
    );
    const guestSaveMsg = guestExport.responses.find(
      (m) => m.type === "room_save_exported"
    );
    expect(guestSaveMsg?.type).toBe("room_save_exported");
    if (guestSaveMsg?.type === "room_save_exported") {
      const parsed = JSON.parse(guestSaveMsg.json);
      expect(parsed.world.nations[hostId].events.hand).toHaveLength(0);
    }

    // Both submit ready -> advances to Turn 2
    room = applyServerlessRoomMessage(
      room,
      { type: "submit_orders", orders: { nationId: hostId }, ready: true },
      hostToken,
      t0 + 700
    ).room;
    room = applyServerlessRoomMessage(
      room,
      { type: "submit_orders", orders: { nationId: guestId }, ready: true },
      guestToken,
      t0 + 800
    ).room;
    expect(room.world.calendar.turn).toBe(2);
    expect(room.world.tradeDeals.length).toBeGreaterThanOrEqual(1);

    // Host exports full unredacted room save & restores into a new room
    const hostExport = applyServerlessRoomMessage(
      room,
      { type: "export_room_save" },
      hostToken,
      t0 + 900
    );
    const hostSaveMsg = hostExport.responses.find(
      (m) => m.type === "room_save_exported"
    );
    if (!hostSaveMsg || hostSaveMsg.type !== "room_save_exported") {
      throw new Error("missing host export");
    }

    const restored = restoreServerlessRoom(
      {
        type: "restore_room_from_save",
        displayName: "Chủ Phòng Mới",
        rawSaveJson: hostSaveMsg.json,
      },
      "RS2026",
      t0 + 1000
    );
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.room.world.calendar.turn).toBe(2);
    }
  });

  it("lazily resolves expired turn countdown timers on poll and activates AI caretaker after 2 missed turns", () => {
    const t0 = 1_700_000_000_000;
    const created = createServerlessRoom(
      {
        type: "create_room",
        displayName: "Host",
        nationCount: 6,
        maxTurns: 16,
        turnTimerSeconds: 60,
      },
      "TM1234",
      t0
    );
    let room = created.room;
    const hostToken = created.hostToken;
    const hostId = room.hostNationId;

    const joined = applyServerlessRoomMessage(
      room,
      { type: "join_room", roomCode: "TM1234", displayName: "AFK Guest" },
      undefined,
      t0 + 100
    );
    room = joined.room;
    const gj = joined.responses.find((m) => m.type === "joined_room");
    if (!gj || gj.type !== "joined_room") throw new Error("missing join");

    room = applyServerlessRoomMessage(
      room,
      { type: "start_match" },
      hostToken,
      t0 + 200
    ).room;

    // Host readies Turn 1, AFK Guest does nothing; poll after +65s advances to Turn 2
    room = applyServerlessRoomMessage(
      room,
      { type: "submit_orders", orders: { nationId: hostId }, ready: true },
      hostToken,
      t0 + 500
    ).room;
    const poll1 = pollServerlessRoom(room, hostToken, 0, t0 + 65_000);
    room = poll1.room;
    expect(room.world.calendar.turn).toBe(2);

    // Host readies Turn 2, poll after another +65s advances to Turn 3 and marks AFK Guest as AI caretaker
    room = applyServerlessRoomMessage(
      room,
      { type: "submit_orders", orders: { nationId: hostId }, ready: true },
      hostToken,
      t0 + 66_000
    ).room;
    const poll2 = pollServerlessRoom(room, hostToken, 0, t0 + 135_000);
    room = poll2.room;
    expect(room.world.calendar.turn).toBe(3);
    expect(room.seats[gj.assignedNationId].isAiCaretaker).toBe(true);
  });
});
