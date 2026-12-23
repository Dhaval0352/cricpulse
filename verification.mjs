import { randomInt, createHmac } from "node:crypto";
export function verification(db, env, send = fetch, clock = Date.now) {
  const enabled = !!(env.BREVO_API_KEY && env.EMAIL_FROM);
  db.exec(`CREATE TABLE IF NOT EXISTS email_checks(uid INTEGER PRIMARY KEY,verified INTEGER DEFAULT 0,digest TEXT,expires INTEGER,tries INTEGER,sent INTEGER);
 CREATE TABLE IF NOT EXISTS mail_budget(day TEXT PRIMARY KEY,n INTEGER);`);
  const read = db.prepare("SELECT * FROM email_checks WHERE uid=?");
  function status(id) {
    return {
      emailVerified: !!read.get(id)?.verified,
      verificationAvailable: enabled,
    };
  }
  async function issue({ id, email }) {
    if (!enabled) return 503;
    const now = clock(),
      day = new Date(now).toISOString().slice(0, 10);
    const row = read.get(id);
    if (row?.verified) return 409;
    if (row && now - row.sent < 60000) return 429;
    if (
      !db
        .prepare(
          "INSERT INTO mail_budget VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1 WHERE n<250",
        )
        .run(day).changes
    )
      return 429;
    const code = String(randomInt(100000, 1000000));
    const digest = sign(id, now, code);
    db.prepare(
      "INSERT OR REPLACE INTO email_checks(uid,digest,expires,tries,sent) VALUES(?,?,?,5,?)",
    ).run(id, digest, now + 600000, now);
    try {
      const response = await send("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": env.BREVO_API_KEY,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          sender: { name: "CricPulse", email: env.EMAIL_FROM },
          to: [{ email }],
          subject: "Verify your CricPulse email",
          textContent:
            "Your CricPulse verification code is " +
            code +
            ". It expires in 10 minutes. Never share this code. If you did not request it, ignore this email.",
        }),
      });
      if (response.status === 201) return 200;
    } catch {}
    db.prepare(
      "UPDATE email_checks SET digest=NULL WHERE uid=? AND digest=?",
    ).run(id, digest);
    return 503;
  }
  function sign(id, sent, code) {
    return createHmac("sha256", env.BREVO_API_KEY)
      .update(JSON.stringify([id, sent, code]))
      .digest("hex");
  }
  function confirm(id, code) {
    const row = read.get(id);
    if (
      !enabled ||
      !row?.digest ||
      row.expires <= clock() ||
      !row.tries ||
      typeof code !== "string" ||
      !/^\d{6}$/.test(code)
    )
      return false;
    if (row.digest !== sign(id, row.sent, code)) {
      db.prepare("UPDATE email_checks SET tries=tries-1 WHERE uid=?").run(id);
      return false;
    }
    db.prepare(
      "UPDATE email_checks SET verified=1,digest=NULL WHERE uid=?",
    ).run(id);
    return true;
  }
  return { status, issue, confirm };
}
