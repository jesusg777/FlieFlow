import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { serve } from "@hono/node-server";
import { scanRouter } from "./routes/scan";
import { statsRouter } from "./routes/stats";
import { favoritesRouter } from "./routes/favorites";
import { wsHandler } from "./ws";
import { db } from "./db";

const app = new Hono();

app.use("*", cors({ origin: "http://localhost:5173" }));
app.use("*", logger());

app.route("/api/scan", scanRouter);
app.route("/api/stats", statsRouter);
app.route("/api/favorites", favoritesRouter);

app.get("/health", (c) => c.json({ status: "ok", version: "0.1.0" }));

const PORT = Number(process.env.PORT) || 3001;

const server = serve({ fetch: app.fetch, port: PORT }, () => {
  console.log(`\n🪐 FileFlow backend running on http://localhost:${PORT}\n`);
});

wsHandler(server);
