import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { WebSocketServer } from "ws";
import {
  applyServerlessRoomMessage,
  ClientMessageSchema,
  createServerlessRoom,
  generateServerlessRoomCode,
  PersistedOnlineRoom,
  pollServerlessRoom,
  restoreServerlessRoom,
} from "@quoc-gia/shared";
import { RoomManager } from "./roomManager.js";

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

export interface CreateGameServerOptions {
  port: number;
  snapshotDir: string;
  staticDir?: string;
  tickIntervalMs?: number;
}

export async function createGameServer(options: CreateGameServerOptions): Promise<{
  port: number;
  roomManager: RoomManager;
  close: () => Promise<void>;
}> {
  const roomManager = new RoomManager(options.snapshotDir);
  const httpRooms = new Map<string, PersistedOnlineRoom>();

  const httpServer = http.createServer((req, res) => {
    const fullUrl = new URL(req.url ?? "/", "http://localhost");
    const urlPath = fullUrl.pathname;

    if (urlPath === "/api/room" && req.method === "GET") {
      const code = (fullUrl.searchParams.get("roomCode") ?? "").trim().toUpperCase();
      const token = (fullUrl.searchParams.get("token") ?? "").trim();
      const sinceVersion = Number(fullUrl.searchParams.get("sinceVersion") ?? "0");
      const current = httpRooms.get(code);
      if (!current) {
        res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
        res.end(
          JSON.stringify({
            ok: false,
            messages: [{ type: "error", messageVi: `Không tìm thấy phòng "${code}".` }],
          })
        );
        return;
      }
      const polled = pollServerlessRoom(current, token, sinceVersion);
      if (polled.mutated) httpRooms.set(code, polled.room);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: true,
          unchanged: polled.unchanged,
          version: polled.version,
          messages: polled.messages,
        })
      );
      return;
    }

    if (urlPath === "/api/room" && req.method === "POST") {
      let rawBody = "";
      req.on("data", (chunk) => {
        rawBody += chunk;
      });
      req.on("end", () => {
        try {
          const body = JSON.parse(rawBody || "{}") as {
            roomCode?: string;
            reconnectToken?: string;
            message?: unknown;
          };
          const parsedMsg = ClientMessageSchema.safeParse(body.message);
          if (!parsedMsg.success) {
            res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
            res.end(
              JSON.stringify({
                ok: false,
                messages: [{ type: "error", messageVi: "Dữ liệu lệnh không hợp lệ." }],
              })
            );
            return;
          }
          const msg = parsedMsg.data;
          if (msg.type === "create_room") {
            let code = generateServerlessRoomCode();
            while (httpRooms.has(code)) code = generateServerlessRoomCode();
            const created = createServerlessRoom(msg, code);
            httpRooms.set(code, created.room);
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
            res.end(
              JSON.stringify({
                ok: true,
                roomCode: code,
                reconnectToken: created.hostToken,
                version: created.room.version,
                messages: created.responses,
              })
            );
            return;
          }
          if (msg.type === "restore_room_from_save") {
            let code = generateServerlessRoomCode();
            while (httpRooms.has(code)) code = generateServerlessRoomCode();
            const restored = restoreServerlessRoom(msg, code);
            if (!restored.ok) {
              res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
              res.end(
                JSON.stringify({
                  ok: false,
                  messages: [{ type: "error", messageVi: restored.errorVi }],
                })
              );
              return;
            }
            httpRooms.set(code, restored.room);
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
            res.end(
              JSON.stringify({
                ok: true,
                roomCode: code,
                reconnectToken: restored.hostToken,
                version: restored.room.version,
                messages: restored.responses,
              })
            );
            return;
          }
          const targetCode = (
            msg.type === "join_room" ? msg.roomCode : body.roomCode ?? ""
          )
            .trim()
            .toUpperCase();
          const current = httpRooms.get(targetCode);
          if (!current) {
            res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
            res.end(
              JSON.stringify({
                ok: false,
                messages: [{ type: "error", messageVi: `Không tìm thấy phòng "${targetCode}".` }],
              })
            );
            return;
          }
          const applied = applyServerlessRoomMessage(current, msg, body.reconnectToken);
          if (applied.mutated) httpRooms.set(targetCode, applied.room);
          res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
          res.end(
            JSON.stringify({
              ok: true,
              roomCode: targetCode,
              reconnectToken: applied.assignedToken ?? body.reconnectToken,
              version: applied.room.version,
              messages: applied.responses,
            })
          );
        } catch {
          res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ ok: false }));
        }
      });
      return;
    }

    if (urlPath === "/api/health") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: true,
          service: "quoc-gia-tranh-ba-server",
          rooms: roomManager.getRoomCount(),
        })
      );
      return;
    }

    if (options.staticDir && fs.existsSync(options.staticDir)) {
      const resolvedRoot = path.resolve(options.staticDir);
      const safeRelative = path
        .normalize(urlPath === "/" ? "index.html" : urlPath)
        .replace(/^(\.\.(\/|\\|$))+/, "")
        .replace(/^[/\\]+/, "");
      let candidate = path.resolve(resolvedRoot, safeRelative);
      if (
        !candidate.startsWith(resolvedRoot) ||
        !fs.existsSync(candidate) ||
        fs.statSync(candidate).isDirectory()
      ) {
        candidate = path.join(resolvedRoot, "index.html");
      }
      if (fs.existsSync(candidate)) {
        const ext = path.extname(candidate).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
        });
        fs.createReadStream(candidate).pipe(res);
        return;
      }
    }

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "Not Found" }));
  });

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws) => {
    ws.on("message", (raw) => {
      try {
        const jsonObj = JSON.parse(raw.toString());
        const validated = ClientMessageSchema.safeParse(jsonObj);
        if (!validated.success) {
          ws.send(
            JSON.stringify({
              type: "error",
              messageVi: "Dữ liệu lệnh gửi lên không hợp lệ.",
            })
          );
          return;
        }
        roomManager.handleMessage(ws, validated.data);
      } catch {
        ws.send(
          JSON.stringify({
            type: "error",
            messageVi: "Gói tin không hợp lệ.",
          })
        );
      }
    });

    ws.on("close", () => {
      roomManager.handleDisconnect(ws);
    });
  });

  const timer = setInterval(() => {
    roomManager.tickTimers();
  }, options.tickIntervalMs ?? 500);

  const boundPort = await new Promise<number>((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(options.port, "0.0.0.0", () => {
      const addr = httpServer.address();
      if (addr && typeof addr === "object") {
        resolve(addr.port);
      } else {
        resolve(options.port);
      }
    });
  });

  const close = async (): Promise<void> => {
    clearInterval(timer);
    for (const client of wss.clients) {
      client.terminate();
    }
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  };

  return { port: boundPort, roomManager, close };
}
