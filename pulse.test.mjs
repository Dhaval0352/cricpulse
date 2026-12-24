import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import WebSocket from "ws";
import { bowl, points, extraAnswer } from "./engine.mjs";
test("extras, boundaries, legal overs and scoring", () => {
  let b = bowl(null, "Wd");
  b = bowl(b, "Nb");
  assert.equal(b.legal, 0);
  for (const r of [6, 4, 0, 1, 0, "W"]) b = bowl(b, r);
  assert.deepEqual(
    [b.overs, b.rate, b.overRuns, b.wickets],
    ["1.0", "13.00", 13, 1],
  );
  assert.equal(bowl(b, 1).overRuns, 1);
  assert.equal(points("11+", 19), 10);
  assert.deepEqual(
    [5, 6, 11].map((r) => points("0-5", r)),
    [10, 3, 0],
  );
});
test("API and live fan-out", { timeout: 15000 }, async (t) => {
  const child = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, DB: ":memory:", PORT: "0", AI_KEY: "" },
  });
  t.after(() => child.kill());
  const port = (await once(child.stdout, "data"))[0]
    .toString()
    .trim()
    .split(" ")
    .at(-1);
  const url = "http://127.0.0.1:" + port;
  let token = "";
  async function req(path, body, status = 200) {
    const r = await fetch(
      url + "/api/" + path,
      body
        ? {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + token,
            },
            body: JSON.stringify(body),
          }
        : {},
    );
    assert.equal(r.status, status, path);
    return r.json();
  }
  assert.deepEqual(await req("health"), { status: "ok" });
  const u = {
    email: "test@example.org",
    password: "testing123",
    name: "Test",
    role: "admin",
  };
  const data = await req("auth/signup", u);
  assert.equal(data.user.role, "fan");
  token = (await req("auth/login", u)).token;
  const p = "matches/demo/";
  await req(p + "simulate", {}, 403);
  assert.equal(
    (await req(p + "predictions", { innings: 1, over: 2, bucket: "0-5" }))
      .innings,
    1,
  );
  await req(p + "predictions", { innings: 1, over: 2, bucket: "0-5" }, 409);
  await req(p + "predictions", { innings: 1, over: 1, bucket: "0-5" }, 409);
  await req(p + "chat", { text: "idiot" }, 422);
  for (let i = 0; i < 4; i++) await req(p + "chat", { text: "good" });
  await req(p + "chat", { text: "good" }, 429);
  assert.match(
    (await req(p + "ask", { question: "Who is the top scorer?" })).answer,
    /runs/,
  );
  assert.match((await req(p + "ask", { question: "weather" })).answer, /can’t/);
  const seq = (await req("matches")).recent[0].seq;
  const open = (n) =>
    new WebSocket(url.replace("http", "ws") + "/ws?matchId=demo&since=" + n);
  const clients = Array.from({ length: 50 }, () => open(seq));
  t.after(() => clients.forEach((c) => c.terminate()));
  for (let i = 1; i <= 3; i++) {
    const times = await Promise.all(
      clients.map(async (c) => {
        const b = JSON.parse((await once(c, "message"))[0]);
        assert.equal(b.seq, seq + i);
        return Date.now() - b.time;
      }),
    );
    console.log("worst ms", Math.max(...times));
    assert.ok(Math.max(...times) < 1000);
  }
  const c = open(seq),
    got = [];
  await new Promise((resolve) =>
    c.on("message", (m) => {
      got.push(JSON.parse(m).seq);
      if (got.length === 3) resolve();
    }),
  );
  c.close();
  assert.deepEqual(got, [seq + 1, seq + 2, seq + 3]);
  assert.equal((await req(p + "balls?since=" + seq)).balls[0].seq, seq + 1);
  await req("auth/logout", {});
  await req(p + "chat", { text: "test" }, 401);
});
test("16.1 means over 17 is running, 18 is open, and a wide also locks its over", async () => {
  const { targetFor } = await import("./engine.mjs");
  let b = null;
  for (let i = 0; i < 96; i++) b = bowl(b, 0);
  assert.equal(targetFor(b).over, 17);
  assert.equal(targetFor(bowl(b, "Wd")).over, 18);
  b = bowl(b, 1);
  assert.equal(b.overs, "16.1");
  assert.equal(targetFor(b).over, 18);
  while (b.legal < 115) b = bowl(b, 0);
  assert.equal(targetFor(b), null);
  while (!b.end) b = bowl(b, 0);
  assert.deepEqual(targetFor(b), { innings: 2, over: 1 });
});

test("innings totals distinguish boundaries, extras and scoped questions", () => {
  const balls = [];
  for (const event of [6, "Wd", 4, "Nb", 6, 4, "W"])
    balls.push(bowl(balls.at(-1) ?? null, event));
  for (const [question, expected] of [
    ["How many sixes have been hit?", "2 sixes"],
    ["Kitne chauke lage hain?", "2 fours"],
    ["Total boundaries", "4 boundaries"],
    ["Extras", "2 extras"],
    ["How many balls are left?", "115 balls left"],
    ["How many sixes in the last over?", undefined],
    ["How many sixes did Roy hit?", undefined],
  ]) assert.equal(extraAnswer(question, balls), expected);
});
