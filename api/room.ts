import { Redis } from "@upstash/redis";
import { metric } from "@vercel/functions";
import {
  applyServerlessRoomMessage,
  ClientMessageSchema,
  createServerlessRoom,
  generateServerlessRoomCode,
  PersistedOnlineRoom,
  pollServerlessRoom,
  restoreServerlessRoom,
} from "@quoc-gia/shared";

const ROOM_TTL_SECONDS = 172_800; // 48 hours
const MAX_CAS_RETRIES = 5;

const CAS_LUA_SCRIPT = `
local cur = redis.call("GET", KEYS[1])
if not cur then
  return 0
end
local decoded = cjson.decode(cur)
if tonumber(decoded.version) ~= tonumber(ARGV[1]) then
  return 0
end
redis.call("SET", KEYS[1], ARGV[2], "EX", tonumber(ARGV[3]))
return 1
`;

let _redis: Redis | null = null;
const memoryFallback = new Map<string, PersistedOnlineRoom>();

function getRedisClient(): Redis | null {
  if (_redis) return _redis;
  const url =
    process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    return null;
  }
  _redis = new Redis({ url, token });
  return _redis;
}

function roomKey(code: string): string {
  return `qgtb:room:${code.trim().toUpperCase()}`;
}

async function readRoom(code: string): Promise<PersistedOnlineRoom | null> {
  const normalized = code.trim().toUpperCase();
  const redis = getRedisClient();
  if (!redis) {
    const found = memoryFallback.get(normalized);
    return found ? structuredClone(found) : null;
  }
  const raw = await redis.get<PersistedOnlineRoom | string>(roomKey(normalized));
  if (!raw) return null;
  if (typeof raw === "string") {
    return JSON.parse(raw) as PersistedOnlineRoom;
  }
  return raw;
}

async function createRoomNx(room: PersistedOnlineRoom): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis) {
    if (memoryFallback.has(room.roomCode)) return false;
    memoryFallback.set(room.roomCode, structuredClone(room));
    return true;
  }
  const res = await redis.set(roomKey(room.roomCode), JSON.stringify(room), {
    nx: true,
    ex: ROOM_TTL_SECONDS,
  });
  return res === "OK";
}

async function casWriteRoom(
  expectedVersion: number,
  nextRoom: PersistedOnlineRoom
): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis) {
    const curr = memoryFallback.get(nextRoom.roomCode);
    if (!curr || curr.version !== expectedVersion) return false;
    memoryFallback.set(nextRoom.roomCode, structuredClone(nextRoom));
    return true;
  }
  const updated = await redis.eval(
    CAS_LUA_SCRIPT,
    [roomKey(nextRoom.roomCode)],
    [String(expectedVersion), JSON.stringify(nextRoom), String(ROOM_TTL_SECONDS)]
  );
  return Number(updated) === 1;
}

export async function GET(request: Request): Promise<Response> {
  const startedAt = performance.now();
  try {
    const url = new URL(request.url);
    const code = (url.searchParams.get("roomCode") ?? "").trim().toUpperCase();
    const token = (url.searchParams.get("token") ?? "").trim();
    const sinceVersion = Number(url.searchParams.get("sinceVersion") ?? "0");

    if (!code || !token) {
      return Response.json(
        {
          ok: false,
          messages: [{ type: "error", messageVi: "Thiếu mã phòng hoặc khóa phiên." }],
        },
        { status: 400 }
      );
    }

    for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
      const current = await readRoom(code);
      if (!current) {
        return Response.json(
          {
            ok: false,
            messages: [
              {
                type: "error",
                messageVi: `Không tìm thấy phòng chơi "${code}" hoặc phòng đã hết hạn.`,
              },
            ],
          },
          { status: 404 }
        );
      }

      const polled = pollServerlessRoom(current, token, sinceVersion);
      if (polled.mutated) {
        const saved = await casWriteRoom(current.version, polled.room);
        if (!saved) continue;
      }

      metric("room.poll", 1, {
        outcome: polled.unchanged ? "unchanged" : "updated",
      });

      return Response.json({
        ok: true,
        unchanged: polled.unchanged,
        version: polled.version,
        messages: polled.messages,
      });
    }

    return Response.json({ ok: true, unchanged: true, version: sinceVersion, messages: [] });
  } catch (error) {
    console.error("[api/room GET] Failed to poll room:", error);
    metric("room.poll", 1, { outcome: "error" });
    return Response.json(
      {
        ok: false,
        messages: [{ type: "error", messageVi: "Lỗi kết nối kho dữ liệu phòng chơi." }],
      },
      { status: 500 }
    );
  } finally {
    metric("room.poll_duration_ms", performance.now() - startedAt);
  }
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let actionTag = "unknown";
  try {
    const body = (await request.json()) as {
      roomCode?: string;
      reconnectToken?: string;
      message?: unknown;
    };

    const parsedMsg = ClientMessageSchema.safeParse(body?.message);
    if (!parsedMsg.success) {
      metric("room.action", 1, { action: "invalid", outcome: "rejected" });
      return Response.json(
        {
          ok: false,
          messages: [
            { type: "error", messageVi: "Dữ liệu lệnh gửi lên không hợp lệ." },
          ],
        },
        { status: 400 }
      );
    }

    const msg = parsedMsg.data;
    actionTag = msg.type;

    if (msg.type === "create_room") {
      for (let i = 0; i < 6; i++) {
        const code = generateServerlessRoomCode();
        const created = createServerlessRoom(msg, code);
        if (await createRoomNx(created.room)) {
          metric("room.action", 1, { action: msg.type, outcome: "success" });
          return Response.json({
            ok: true,
            roomCode: code,
            reconnectToken: created.hostToken,
            version: created.room.version,
            messages: created.responses,
          });
        }
      }
      throw new Error("Could not allocate unique room code");
    }

    if (msg.type === "restore_room_from_save") {
      for (let i = 0; i < 6; i++) {
        const code = generateServerlessRoomCode();
        const restored = restoreServerlessRoom(msg, code);
        if (!restored.ok) {
          metric("room.action", 1, { action: msg.type, outcome: "rejected" });
          return Response.json(
            {
              ok: false,
              messages: [{ type: "error", messageVi: restored.errorVi }],
            },
            { status: 400 }
          );
        }
        if (await createRoomNx(restored.room)) {
          metric("room.action", 1, { action: msg.type, outcome: "success" });
          return Response.json({
            ok: true,
            roomCode: code,
            reconnectToken: restored.hostToken,
            version: restored.room.version,
            messages: restored.responses,
          });
        }
      }
      throw new Error("Could not allocate unique room code on restore");
    }

    const targetCode = (
      msg.type === "join_room" ? msg.roomCode : body.roomCode ?? ""
    )
      .trim()
      .toUpperCase();

    if (!targetCode) {
      return Response.json(
        {
          ok: false,
          messages: [{ type: "error", messageVi: "Thiếu mã phòng chơi." }],
        },
        { status: 400 }
      );
    }

    for (let attempt = 0; attempt < MAX_CAS_RETRIES; attempt++) {
      const current = await readRoom(targetCode);
      if (!current) {
        metric("room.action", 1, { action: msg.type, outcome: "not_found" });
        return Response.json(
          {
            ok: false,
            messages: [
              {
                type: "error",
                messageVi: `Không tìm thấy phòng chơi với mã "${targetCode}".`,
              },
            ],
          },
          { status: 404 }
        );
      }

      const applied = applyServerlessRoomMessage(
        current,
        msg,
        body.reconnectToken
      );

      if (applied.mutated) {
        const saved = await casWriteRoom(current.version, applied.room);
        if (!saved) continue;
      }

      metric("room.action", 1, { action: msg.type, outcome: "success" });
      return Response.json({
        ok: true,
        roomCode: targetCode,
        reconnectToken: applied.assignedToken ?? body.reconnectToken,
        version: applied.room.version,
        messages: applied.responses,
      });
    }

    return Response.json(
      {
        ok: false,
        messages: [
          {
            type: "error",
            messageVi: "Phòng đang xử lý đồng thời nhiều lệnh, vui lòng thử lại.",
          },
        ],
      },
      { status: 409 }
    );
  } catch (error) {
    console.error(`[api/room POST ${actionTag}] Error:`, error);
    metric("room.action", 1, { action: actionTag, outcome: "error" });
    return Response.json(
      {
        ok: false,
        messages: [
          { type: "error", messageVi: "Lỗi máy chủ khi xử lý lệnh phòng chơi." },
        ],
      },
      { status: 500 }
    );
  } finally {
    metric("room.action_duration_ms", performance.now() - startedAt, {
      action: actionTag,
    });
  }
}
