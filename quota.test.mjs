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
