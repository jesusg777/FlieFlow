import { Hono } from "hono";
import { db } from "../db";

export const statsRouter = new Hono();

statsRouter.get("/history", (c) => {
  const rows = db
    .query(
      "SELECT id, path, scanned_at, total_size, total_files, total_dirs FROM scans ORDER BY scanned_at DESC LIMIT 50"
    )
    .all();
  return c.json(rows);
});

statsRouter.delete("/:id", (c) => {
  const id = c.req.param("id");
  db.run("DELETE FROM scans WHERE id = ?", [id]);
  return c.json({ deleted: true });
});
