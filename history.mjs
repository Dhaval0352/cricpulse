import { bowl } from "./engine.mjs";

// Old databases have full JSON snapshots in every row. Keep those rows readable.
// New rows start a block with a snapshot, then record only the event and time.
// Replay of a single ball needs at most 99 preceding deliveries.
export function history(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS balls(seq INTEGER PRIMARY KEY,data TEXT);
 CREATE TABLE IF NOT EXISTS phrases(id INTEGER PRIMARY KEY, line TEXT UNIQUE);`);
  if (
    !db
      .prepare("PRAGMA table_info(balls)")
      .all()
      .some((x) => x.name === "phrase")
  ) {
    db.exec("ALTER TABLE balls ADD COLUMN phrase INTEGER");
  }
  const insert = db.prepare("INSERT INTO balls(seq,data) VALUES(?,?)");
  const remember = db.prepare("INSERT OR IGNORE INTO phrases(line) VALUES(?)");
  const link = db.prepare(
    "UPDATE balls SET phrase=(SELECT id FROM phrases WHERE line=?) WHERE seq=?",
  );
  const rows = db.prepare(
    "SELECT seq,data,line FROM balls LEFT JOIN phrases ON phrase=phrases.id WHERE seq>=? AND seq<=? ORDER BY seq",
  );
  function page(after, limit = 100) {
    const start = after - (after % 100) + 1;
    let current = null;
    const out = [];
    for (const { seq, data, line } of rows.iterate(
      start,
      Math.min(after + limit, Number.MAX_SAFE_INTEGER),
    )) {
      const record = JSON.parse(data);
      if (Array.isArray(record)) {
        if (!current || current.seq + 1 !== seq)
          throw Error("Missing replay checkpoint");
        current = bowl(current, record[0]);
        current.time = record[1];
      } else current = record;
      if (line) current.commentary = line;
      if (seq > after) out.push(current);
    }
    return out;
  }
  return {
    append(b) {
      insert.run(
        b.seq,
        JSON.stringify(b.seq % 100 === 1 ? b : [b.event, b.time]),
      );
    },
    annotate(seq, line) {
      remember.run(line);
      link.run(line, seq);
    },
    latest() {
      const { seq } = db.prepare("SELECT max(seq) seq FROM balls").get();
      return seq ? page(seq - 1, 1)[0] : null;
    },
    page,
  };
}
