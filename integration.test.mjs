import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import WebSocket from "ws";
import { history } from "./history.mjs";
import { bowl, points } from "./engine.mjs";
async function fixture(t, provider = "", age = 0) {
  const dir = mkdtempSync(join(tmpdir(), "cric-"));
  const DB = join(dir, "demo.db");
  const password = randomUUID();
  const db = new DatabaseSync(DB);
  const log = history(db);
  let b = null;
  for (let i = 0; i < 240; i++) {
    b = bowl(b, 1);
    b.time -= age;
    log.append(b);
  }
  db.close();
  const child = spawn(process.execPath, ["server.mjs"], {
    env: {
      ...process.env,
      IP: "127.0.0.1",
      PORT: "0",
      DB,
      ADMIN_EMAIL: "admin@example.org",
      ADMIN_PASSWORD: password,
      AI_KEY: provider ? "test-key" : "",
      AI_URL: provider,
      AI_MODEL: "stub",
    },
  });
  t.after(async () => {
    if (child.exitCode === null && child.kill()) await once(child, "exit");
    rmSync(dir, { recursive: true, force: true });
  });
  const port = Number(
    (await once(child.stdout, "data"))[0].toString().trim().split(" ").at(-1),
  );
  const url = "http://127.0.0.1:" + port;
  async function req(path, data, token = "", status = 200) {
    const r = await fetch(url + "/api/" + path, {
      method: data ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(data),
    });
    assert.equal(r.status, status, path);
    return r.json();
  }
  const fan = async (name) =>
    (await req("auth/signup", { name, email: name + "@example.org", password }))
      .token;
  const admin = (
    await req("auth/login", { email: "admin@example.org", password })
  ).token;
  return { req, fan, admin, url };
}
const p = "matches/demo/";
test(
  "admin drives two overs, predictions settle once, REST and WS agree across pages",
  { timeout: 15000 },
  async (t) => {
    const { req, fan, admin, url } = await fixture(t);
    const users = await Promise.all(["one", "two", "three"].map(fan));
    const buckets = ["0-5", "6-10", "11+"];
    const initial = await req("matches");
    assert.equal(initial.recent[0].seq, 240);
    const advance = () => req(p + "simulate", {}, admin);
    let b = await advance();
    const over = b.over + 1;
    await Promise.all(
      users.map((token, i) =>
        req(
          p + "predictions",
          { innings: b.innings, over, bucket: buckets[i] },
          token,
        ),
      ),
    );
    for (let i = 0; i < 60 && !(b.over === over && (b.complete || b.end)); i++)
      b = await advance();
    assert.equal(b.over, over);
    assert.ok(b.complete || b.end);
    const result = (await req(p + "leaderboard")).leaderboard;
    assert.equal(result.length, 3);
    for (const [i, name] of ["one", "two", "three"].entries())
      assert.equal(
        result.find((x) => x.name === name).points,
        points(buckets[i], b.overRuns),
      );
    await advance();
    assert.deepEqual((await req(p + "leaderboard")).leaderboard, result);
    const rest = (await req(p + "balls?since=5")).balls;
    assert.ok(rest.length > 240);
    const ws = new WebSocket(
      url.replace("http", "ws") + "/ws?matchId=demo&since=5",
    );
    t.after(() => ws.terminate());
    const got = [];
    await new Promise((resolve, reject) => {
      ws.on("error", reject);
      ws.on("message", (m) => {
        const x = JSON.parse(m);
        if (x.type === "ball") got.push(x);
        if (got.length === rest.length) resolve();
      });
    });
    assert.deepEqual(got.slice(0, rest.length), rest);
    assert.deepEqual(
      rest.map((x) => x.seq),
      rest.map((_, i) => i + 6),
    );
  },
);
test(
  "stub AI contract: commentary stored, moderation enforced, invented answer refused, 429 cooldown",
  { timeout: 15000 },
  async (t) => {
    let calls = 0;
    const provider = createServer(async (r, s) => {
      calls++;
      let raw = "";
      for await (const chunk of r) raw += chunk;
      const { messages } = JSON.parse(raw);
      const input = JSON.parse(messages[1].content);
      if (input === "limit") {
        s.writeHead(429);
        s.end();
        return;
      }
      const content =
        typeof input === "object"
          ? input.options?.[0] || "012"
          : input === "reject"
            ? "BLOCK"
            : input === "invent"
              ? "234 runs"
              : input === "tell me the score"
                ? "score"
                : "SAFE";
      s.end(JSON.stringify({ choices: [{ message: { content } }] }));
    });
    provider.listen(0, "127.0.0.1");
    await once(provider, "listening");
    t.after(() => provider.close());
    const { req, fan, admin } = await fixture(
      t,
      "http://127.0.0.1:" + provider.address().port,
    );
    const token = await fan("guest");
    const b = await req(p + "simulate", {}, admin);
    await req(p + "chat", { text: "hello" }, token);
    await req(p + "chat", { text: "reject" }, token, 422);
    assert.match(
      (await req(p + "ask", { question: "invent" }, token)).answer,
      /can’t/,
    );
    assert.match(
      (await req(p + "ask", { question: "tell me the score" }, token)).answer,
      /after/,
    );
    const reply = await req(p + "ask", { question: "How many sixes have been hit?" }, token);
    assert.equal(reply.answer, b.event === 6 ? "1 six" : "0 sixes");
    const line = (await req(p + "balls?since=" + (b.seq - 1))).balls[0]
      .commentary;
    assert.ok(line.endsWith(" · " + b.runs + "/" + b.wickets));
    assert.equal(
      (await req(p + "chat?preview=1", { text: "test preview" }, token))
        .allowed,
      true,
    );
    assert.equal(
      (await req("matches")).chat.some((m) => m.text === "test preview"),
      false,
    );
    await req(p + "chat", { text: "limit" }, token, 503);
    const before = calls;
    await req(p + "chat", { text: "more" }, token, 503);
    assert.equal(calls, before);
    assert.match(
      (await req(p + "ask", { question: "Score" }, token)).answer,
      /after/,
    );
  },
);
test("personal pick history, distinguishes live and settled picks and stays private", async (t) => {
  const { req, fan, admin } = await fixture(t);
  const a = await fan("ada"),
    other = await fan("bob");
  const path = p + "predictions/me";
  await req(path, undefined, "", 401);
  let b = await req(p + "simulate", {}, admin);
  const choice = { innings: b.innings, over: 2, bucket: "6-10" };
  await req(p + "predictions", choice, a);
  const saved = await req(path, undefined, a);
  assert.equal(saved.picks[0].bucket, "6-10");
  assert.equal(saved.picks[0].score, null);
  assert.equal((await req(path, undefined, other)).picks.length, 0);
  while (b.over === 1) b = await req(p + "simulate", {}, admin);
  await req(p + "predictions", choice, other, 409);
  assert.equal((await req(path, undefined, a)).picks[0].score, null);
  while (!b.complete && !b.end) b = await req(p + "simulate", {}, admin);
  const settled = await req(path, undefined, a);
  assert.equal(settled.picks[0].actual, b.overRuns);
  assert.equal(settled.total, points(choice.bucket, b.overRuns));
});

test("Profile changes are scoped to the signed-in fan and logout revokes access", async (t) => {
  const { req, fan } = await fixture(t);
  const a = await fan("First"),
    b = await fan("Second");
  await req("profile", { team: "Unknown", name: "Fan" }, a, 400);
  await req("profile", { name: " Dhaval ", team: "India", role: "admin" }, a);
  const { user } = await req("auth/me", undefined, a);
  assert.equal(user.name, "Dhaval");
  assert.equal(user.team, "India");
  assert.equal(user.role, "fan");
  assert.equal((await req("auth/me", undefined, b)).user.name, "Second");
  await req("auth/logout", {}, a);
  await req("auth/me", undefined, a, 401);
});

test("browser sessions stay in cookies while API clients keep bearer tokens", async (t) => {
  const { url, req, fan } = await fixture(t);
  const credentials = {
    name: "New fan",
    email: "newfan@example.org",
    password: randomUUID(),
  };
  const r = await fetch(url + "/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Pulse": "app" },
    body: JSON.stringify(credentials),
  });
  const data = await r.json();
  assert.equal(r.status, 200);
  assert.ok(!("token" in data));
  const cookie = r.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  const head = { Cookie: cookie.split(";")[0], "X-Pulse": "app" };
  const me = () => fetch(url + "/api/auth/me", { headers: head });
  assert.equal((await me()).status, 200);
  await fetch(url + "/api/auth/logout", { method: "POST", headers: head });
  assert.equal((await me()).status, 401);
  const token = await fan("bearer");
  assert.equal((await req("auth/me", undefined, token)).user.role, "fan");
});
test("chat history returns only public message fields", async (t) => {
  const { req, fan } = await fixture(t);
  const token = await fan("chatfan");
  const sent = await req(p + "chat", { text: "Nice over" }, token);
  const row = (await req("matches")).chat.at(-1);
  assert.ok(!("uid" in row));
  assert.equal(sent.id, row.id);
});
test("malformed login fields are rejected without a server error", async (t) => {
  const { req } = await fixture(t);
  await req("auth/login", { email: "invalid", password: 123 }, undefined, 400);
});

test("private feedback: guest submission, admin-only inbox, status and throttling", async (t) => {
  const { req, fan, admin, url } = await fixture(t);
  const token = await fan("visitor");
  const data = {
    name: "Guest",
    category: "Account help",
    message: "Private feedback text",
    email: "private@example.org",
  };
  const path = "admin/feedback";
  await req(path, undefined, "", 401);
  await req(path, undefined, token, 403);
  await req("feedback", { ...data, email: "bad" }, "", 400);
  await req("feedback", { ...data, message: "  " }, "", 400);
  assert.deepEqual(await req("feedback", data, "", 201), { ok: true });
  await req("feedback", { ...data, email: "" }, token, 201);
  await req("feedback", data, "", 429);
  const list = await req(path, undefined, admin);
  assert.equal(list.items.length, 2);
  assert.equal(list.items[1].message, data.message);
  assert.equal(
    JSON.stringify(await req("matches")).includes(data.email),
    false,
  );
  const update = path + "/" + list.items[1].id;
  await req(update, { resolved: true }, token, 403);
  await req(update, { resolved: true }, admin);
  assert.equal((await req(path, undefined, admin)).items[1].resolved, 1);
  const r = await fetch(url + "/api/" + path, {
    headers: { Authorization: "Bearer " + admin },
  });
  assert.equal(r.headers.get("cache-control"), "no-store");
});

test("restart after downtime advances once without replaying invented balls", async (t) => {
  const { req } = await fixture(t, "", 19000);
  const snapshot = await req("matches");
  assert.equal(snapshot.recent[0].seq, 241);
  assert.equal(snapshot.recent[1].seq, 240);
  assert.deepEqual(await req("health"), { status: "ok" });
});
