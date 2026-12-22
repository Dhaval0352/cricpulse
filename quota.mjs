// Single-process admission control. Count attempts, even when upstream times out.
export function quota(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS ai_calls(at INTEGER,kind TEXT);
 CREATE TABLE IF NOT EXISTS ai_lines(event TEXT PRIMARY KEY,line TEXT)`);
  return (kind, now = Date.now()) => {
    db.prepare("DELETE FROM ai_calls WHERE at<=?").run(now - 86400000);
    const rows = db.prepare("SELECT * FROM ai_calls").all();
    const recent = rows.filter((r) => r.at > now - 60000);
    const own = rows.filter((r) => r.kind === kind);
    if (rows.length >= 450 || recent.length >= 12) return false;
    if (
      kind === "comment" &&
      (own.length >= 50 || recent.filter((r) => r.kind === kind).length >= 5)
    )
      return false;
    if (kind === "summary" && own.length >= 30) return false;
    if (kind === "ask" && own.length >= 100) return false;
    db.prepare("INSERT INTO ai_calls VALUES(?,?)").run(now, kind);
    return true;
  };
}
export function commentator(db, ai) {
  const pending = new Map();
  return async (event) => {
    const key = String(event);
    const hit = db.prepare("SELECT line FROM ai_lines WHERE event=?").get(key);
    if (hit) return hit.line;
    if (pending.has(key)) return pending.get(key);
    const task = ai(
      "Write one short cricket commentary line for the supplied event only. W is wicket, Wd wide, Nb no-ball, numbers are runs off the bat. No names, match totals, field positions or invented shot details.",
      { event },
      "comment",
    )
      .then((line) => {
        if (line)
          db.prepare("INSERT OR REPLACE INTO ai_lines VALUES(?,?)").run(
            key,
            line,
          );
        return line;
      })
      .finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
  };
}
