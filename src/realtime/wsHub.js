const { WebSocketServer } = require("ws");

let wss = null;
const clientsByUser = new Map(); // userId (string) -> Set<WebSocket>

function initWebSocket(server) {
  wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (ws, req) => {
    try {
      const url = new URL(req.url || "/", "http://localhost");
      const userId = url.searchParams.get("userId");
      if (userId) {
        attachUser(ws, userId);
      }
    } catch {
      // ignore malformed URL
    }

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === "auth" && msg.userId) {
          attachUser(ws, String(msg.userId));
        } else if (msg?.type === "ping") {
          ws.send(JSON.stringify({ type: "pong", ts: Date.now() }));
        }
      } catch {
        // ignore non-JSON frames
      }
    });

    ws.on("close", () => {
      detachSocket(ws);
    });
  });

  return wss;
}

function attachUser(ws, userId) {
  const key = String(userId);
  if (ws._userId && ws._userId !== key) {
    detachSocket(ws);
  }
  ws._userId = key;
  if (!clientsByUser.has(key)) {
    clientsByUser.set(key, new Set());
  }
  clientsByUser.get(key).add(ws);
}

function detachSocket(ws) {
  if (!ws._userId) return;
  const set = clientsByUser.get(ws._userId);
  if (set) {
    set.delete(ws);
    if (set.size === 0) {
      clientsByUser.delete(ws._userId);
    }
  }
  ws._userId = null;
}

function broadcast(type, payload = {}) {
  if (!wss) return;
  const data = JSON.stringify({ type, payload, ts: Date.now() });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(data);
    }
  }
}

function sendToUsers(userIds, type, payload = {}) {
  if (!wss) return;
  const data = JSON.stringify({ type, payload, ts: Date.now() });
  const sent = new Set();
  for (const uid of userIds) {
    const set = clientsByUser.get(String(uid));
    if (!set) continue;
    for (const client of set) {
      if (client.readyState === 1 && !sent.has(client)) {
        sent.add(client);
        client.send(data);
      }
    }
  }
}

module.exports = {
  initWebSocket,
  broadcast,
  sendToUsers,
};
