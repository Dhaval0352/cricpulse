import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { verification } from "./verification.mjs";
test("email ownership, cooldown, attempt limits, expiry, replay and provider failures", async () => {
  const db = new DatabaseSync(":memory:"),
    user = { id: 1, email: "fan@example.org" };
  let now = 100000,
    code;
  const env = { BREVO_API_KEY: "fake", EMAIL_FROM: "app@example.org" };
  const mail = verification(
    db,
    env,
    async (_, r) => {
      const body = JSON.parse(r.body);
      assert.equal(body.to[0].email, user.email);
      code = body.textContent.match(/\d{6}/)[0];
      return { status: 201 };
    },
    () => now,
  );
  assert.equal(await verification(db, {}).issue(user), 503);
  assert.equal(await mail.issue(user), 200);
  assert.equal(await mail.issue(user), 429);
  assert.equal(mail.confirm(2, code), false);
  for (let i = 0; i < 5; i++) assert.equal(mail.confirm(1, "000000"), false);
  assert.equal(mail.confirm(1, code), false);
  now += 61000;
  await mail.issue(user);
  now += 600001;
  assert.equal(mail.confirm(1, code), false);
  await mail.issue(user);
  assert.equal(mail.confirm(1, code), true);
  assert.equal(mail.confirm(1, code), false);
  assert.equal(verification(db, env).status(1).emailVerified, true);
  assert.equal(
    await verification(db, env, async () => ({ status: 403 })).issue({
      ...user,
      id: 3,
    }),
    503,
  );
  assert.equal(
    db.prepare("select digest from email_checks where uid=3").get().digest,
    null,
  );
  db.close();
});
