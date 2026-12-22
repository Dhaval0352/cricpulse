import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { quota, commentator } from "./quota.mjs";
test("persistent rolling budget and recovery", () => {
  const db = new DatabaseSync(":memory:"),
    take = quota(db);
  for (let i = 0; i < 450; i++)
    assert.equal(take("chat", Math.floor(i / 12) * 61000), true);
  assert.equal(take("chat", 3000000), false);
  assert.equal(quota(db)("chat", 86400001), true);
  db.close();
});
test("commentary cannot exhaust interactive minute or day", () => {
  const db = new DatabaseSync(":memory:"),
    take = quota(db);
  for (let i = 0; i < 5; i++) assert.ok(take("comment", 0));
  assert.equal(take("comment", 1), false);
  for (let i = 0; i < 7; i++) assert.ok(take("chat", 1));
  assert.equal(take("ask", 2), false);
  for (let i = 1; i <= 45; i++) assert.ok(take("comment", i * 61000));
  assert.equal(take("comment", 46 * 61000), false);
  assert.ok(take("ask", 46 * 61000));
  db.close();
});
test("duplicate deliveries share work and reuse stored lines", async () => {
  const db = new DatabaseSync(":memory:");
  quota(db);
  let calls = 0;
  const mock = async () => {
    calls++;
    return "Six!";
  };
  const generate = commentator(db, mock);
  assert.deepEqual(await Promise.all([generate(6), generate(6)]), [
    "Six!",
    "Six!",
  ]);
  assert.equal(await commentator(db, mock)(6), "Six!");
  assert.equal(calls, 1);
  db.close();
});
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("closing and reopening a disk database retains usage", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "pulse-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "test.db");
  let db = new DatabaseSync(path);
  const take = quota(db);
  for (let i = 0; i < 12; i++) assert.ok(take("chat", 0));
  db.close();
  db = new DatabaseSync(path);
  assert.equal(quota(db)("chat", 100), false);
  db.close();
});

import { recap, bowl } from "./engine.mjs";
test("recap accepts only three distinct recorded facts and caps the model budget", () => {
  const balls = [];
  for (let i = 0; i < 10; i++) balls.push(bowl(balls.at(-1), "W"));
  assert.equal(recap(balls.slice(0, 9)), null);
  const result = recap(balls, "430");
  assert.equal(result.ai, true);
  assert.equal(result.lines.length, 3);
  assert.equal(result.score, "0/10");
  for (const bad of ["000", "555", "invented", null])
    assert.equal(recap(balls, bad).ai, false);
  const db = new DatabaseSync(":memory:"),
    admit = quota(db);
  for (let i = 0; i < 30; i++) assert.ok(admit("summary", i * 61000));
  assert.equal(admit("summary", 31 * 61000), false);
  db.close();
});

test("the simulator can draw a no-ball and it does not advance legal balls", (t) => {
  t.mock.method(Math, "random", () => 0.9999);
  const b = bowl(null);
  assert.equal(b.event, "Nb");
  assert.equal(b.legal, 0);
  assert.equal(b.runs, 1);
});
test("unsupported commentary details never enter the cache", async () => {
  const db = new DatabaseSync(":memory:");
  quota(db);
  assert.equal(await commentator(db, async () => "Clean bowled!")("W"), null);
  assert.equal(await commentator(db, async () => "Out!")("W"), "Out!");
  db.close();
});
