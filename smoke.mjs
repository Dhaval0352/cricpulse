// Read-only release check. Use only against your own deployment.
import WebSocket from "ws";
import assert from "node:assert/strict";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3000");
const count = Number(process.argv[3] || 1);
assert.ok([1, 50].includes(count), "Use 1 or 50 clients");
async function get(path) {
  const r = await fetch(new URL("/api/" + path, origin), {
    signal: AbortSignal.timeout(15000),
  });
  assert.ok(r.ok, path + " failed with " + r.status);
  return r.json();
}
assert.deepEqual(await get("health"), { status: "ok" });
const m = await get("matches");
const seq = m.recent[0].seq;
const clients = new Set();
function receive(after, n) {
  return new Promise((resolve, reject) => {
    const url = new URL("/ws?matchId=demo&since=" + after, origin);
    url.protocol = origin.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(url);
    clients.add(socket);
    const messages = [];
    const timeout = setTimeout(() => {
      reject(Error("Timed out waiting for deliveries"));
      socket.terminate();
    }, 20000);
    socket.on("error", reject);
    socket.on("close", () => {
      clearTimeout(timeout);
      clients.delete(socket);
      if (messages.length < n)
        reject(Error("Disconnected before replay completed"));
    });
    socket.on("message", (raw) => {
      try {
        const b = JSON.parse(raw);
        if (b.type !== "ball" || messages.length >= n) return;
        assert.equal(b.seq, after + messages.length + 1);
        messages.push({ seq: b.seq, received: Date.now(), sent: b.time });
        if (messages.length === n) {
          clearTimeout(timeout);
          resolve(messages);
          socket.close();
        }
      } catch (error) {
        reject(error);
      }
    });
  });
}
try {
  const groups = await Promise.all(
    Array.from({ length: count }, () => receive(seq, 4)),
  );
  const latencies = groups.flatMap((g) =>
    g.slice(1).map((x) => x.received - x.sent),
  );
  const delay = Math.max(...latencies);
  console.log({
    clients: count,
    firstSeq: seq + 1,
    lastSeq: seq + 4,
    maxObservedMs: delay,
    aiConfigured: m.ai,
  });
  const replay = await receive(seq, 4);
  const rest = await get("matches/demo/balls?since=" + seq);
  assert.deepEqual(
    rest.balls.slice(0, 4).map((b) => b.seq),
    replay.map((b) => b.seq),
  );
  assert.ok(
    Math.min(...latencies) >= 0 && delay < 1000,
    "Observed delay outside 0–999 ms. Check clocks and network.",
  );
  console.log("Health, ordered delivery and replay passed.");
} finally {
  for (const c of clients) c.terminate();
}
