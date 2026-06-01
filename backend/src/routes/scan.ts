import { Hono } from "hono";
import { existsSync, statSync } from "fs";
import { scanDirectory } from "../scanner";
import { db } from "../db";
import { getWsClients } from "../ws";

export const scanRouter = new Hono();

// POST /api/scan  — body: { path: string }
scanRouter.post("/", async (c) => {
  const { path: dirPath } = await c.req.json<{ path: string }>();

  if (!dirPath) return c.json({ error: "path required" }, 400);
  if (!existsSync(dirPath)) return c.json({ error: "Path does not exist" }, 404);

  let stat;
  try {
    stat = statSync(dirPath);
  } catch {
    return c.json({ error: "Cannot access path" }, 403);
  }
  if (!stat.isDirectory()) return c.json({ error: "Path is not a directory" }, 400);

  // Broadcast scan start to all WS clients
  broadcastWs({ type: "scan_start", path: dirPath });

  try {
    const result = await scanDirectory(dirPath, (progress) => {
      broadcastWs(progress);
    });

    // Persist scan to DB
    db.run(
      `INSERT INTO scans (path, scanned_at, total_size, total_files, total_dirs, snapshot)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        dirPath,
        Date.now(),
        result.stats.totalSize,
        result.stats.totalFiles,
        result.tree.dirCount ?? 0,
        JSON.stringify({ stats: result.stats, duplicates: result.duplicates }),
      ]
    );

    broadcastWs({ type: "scan_done", path: dirPath, stats: result.stats });

    return c.json(result);
  } catch (err: any) {
    broadcastWs({ type: "scan_error", error: err.message });
    return c.json({ error: err.message }, 500);
  }
});

// GET /api/scan/history
scanRouter.get("/history", (c) => {
  const rows = db
    .query("SELECT id, path, scanned_at, total_size, total_files, total_dirs FROM scans ORDER BY scanned_at DESC LIMIT 20")
    .all();
  return c.json(rows);
});

// GET /api/scan/drives  (Windows drive letters)
scanRouter.get("/drives", (c) => {
  const drives: string[] = [];
  if (process.platform === "win32") {
    for (let i = 65; i <= 90; i++) {
      const drive = String.fromCharCode(i) + ":\\";
      try {
        statSync(drive);
        drives.push(drive);
      } catch { }
    }
  } else {
    drives.push("/");
  }
  return c.json({ drives });
});

function broadcastWs(data: object) {
  const msg = JSON.stringify(data);
  for (const ws of getWsClients()) {
    try {
      ws.send(msg);
    } catch { }
  }
}

// GET /api/open?path=... — abre en Explorador de Windows
scanRouter.get("/open", async (c) => {
  const filePath = c.req.query("path");
  if (!filePath) return c.json({ error: "path required" }, 400);
  try {
    const { spawn } = await import("child_process");
    if (process.platform === "win32") {
      spawn("explorer", [filePath], { detached: true, shell: true });
    } else if (process.platform === "darwin") {
      spawn("open", [filePath], { detached: true });
    } else {
      spawn("xdg-open", [filePath], { detached: true });
    }
    return c.json({ ok: true });
  } catch (e: any) {
    return c.json({ error: e.message }, 500);
  }
});