import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("cached app survives a stall or 503 and never intercepts API requests", async () => {
  const origin = "https://example.org";
  let handler, calls = 0;
  const cached = new Response("shell");
  runInNewContext(readFileSync("sw.js", "utf8"), {
    self: { addEventListener(type, fn) { if (type === "fetch") handler = fn; } },
    location: { origin }, URL, Response, AbortController,
    caches: { match: async () => cached },
    setTimeout: (fn) => setTimeout(fn, 1), clearTimeout,
    fetch: async (_, { signal }) => {
      if (++calls === 1) return new Response("", { status: 503 });
      return new Promise((_, reject) => signal.addEventListener("abort", reject));
    },
  });
  function load(path) {
    let result;
    handler({ request: new Request(origin + path), respondWith(p) { result = p; } });
    return result;
  }
  assert.equal(load("/api/auth/me"), undefined);
  assert.equal(await load("/"), cached);
  assert.equal(await load("/"), cached);
  assert.equal(await load("/app.js?v=__BUILD__"), cached);
  assert.equal(calls, 2);
});
