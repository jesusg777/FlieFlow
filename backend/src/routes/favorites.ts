import { Hono } from "hono";
import { db } from "../db";

export const favoritesRouter = new Hono();

favoritesRouter.get("/", (c) => {
  const rows = db.query("SELECT * FROM favorites ORDER BY added_at DESC").all();
  return c.json(rows);
});

favoritesRouter.post("/", async (c) => {
  const { path, label } = await c.req.json<{ path: string; label?: string }>();
  if (!path) return c.json({ error: "path required" }, 400);
  db.run(
    "INSERT OR REPLACE INTO favorites (path, label, added_at) VALUES (?, ?, ?)",
    [path, label || path.split(/[\\/]/).pop(), Date.now()]
  );
  return c.json({ ok: true });
});

favoritesRouter.delete("/:id", (c) => {
  const id = c.req.param("id");
  db.run("DELETE FROM favorites WHERE id = ?", [id]);
  return c.json({ deleted: true });
});
