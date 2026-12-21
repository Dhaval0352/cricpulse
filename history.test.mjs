import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import assert from "node:assert/strict";
import { history } from "./history.mjs";
import { bowl } from "./engine.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("migrate old rows, replay across checkpoints and innings, reopen on disk", (t) => {
  const path = mkdtempSync(join(tmpdir(), "cric-history-"));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const file = join(path, "test.db");
  let db = new DatabaseSync(file);
  db.exec("CREATE TABLE balls(seq INTEGER PRIMARY KEY,data TEXT)");
  const expected = [];
  for (let i = 0; i < 36; i++) {
    const b = bowl(expected.at(-1), 1);
    b.commentary = "Single";
    db.prepare("INSERT INTO balls VALUES(?,?)").run(b.seq, JSON.stringify(b));
    expected.push(b);
  }
  const store = history(db);
  for (let i = 36; i < 403; i++) {
    const b = bowl(expected.at(-1), ["W", 6, "Wd", "Nb", 1, 0, 2, 4][i % 8]);
    store.append(b);
    if (i % 3 === 0) {
      b.commentary = "Event " + b.event;
      store.annotate(b.seq, b.commentary);
    }
    expected.push(b);
  }
  db.close();
  db = new DatabaseSync(file);
  const log = history(db);
  for (const n of [0, 1, 35, 36, 99, 100, 101, 150, 205, 300, 380, 403])
    assert.deepEqual(log.page(n), expected.slice(n, n + 100));
  assert.deepEqual(log.latest(), expected.at(-1));
  db.close();
});
