import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGameServer } from "./server.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");
const port = Number(process.env.PORT ?? 4500);
const snapshotDir =
  process.env.ROOM_SNAPSHOT_DIR ?? path.join(repoRoot, "data", "rooms");
const defaultStaticDir = path.join(repoRoot, "apps", "web", "dist");
const staticDir = fs.existsSync(defaultStaticDir) ? defaultStaticDir : undefined;

createGameServer({
  port,
  snapshotDir,
  staticDir,
}).then((srv) => {
  console.log(
    `[Quốc Gia Tranh Bá] Server đang chạy tại http://localhost:${srv.port} (WS: ws://localhost:${srv.port}/ws)`
  );
});
