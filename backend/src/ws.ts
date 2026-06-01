import { WebSocketServer, WebSocket } from "ws";

const clients = new Set<WebSocket>();

export function getWsClients() {
  return clients;
}

export function wsHandler(server: any) {
  const wss = new WebSocketServer({ server });

  wss.on("connection", (ws) => {
    clients.add(ws);
    ws.send(JSON.stringify({ type: "connected", message: "FileFlow WS ready" }));

    ws.on("close", () => clients.delete(ws));
    ws.on("error", () => clients.delete(ws));
  });

  console.log("🔌 WebSocket server ready");
}
