const version = "pulse-shell-__BUILD__";
const urls = [
  "/",
  "/style.css?v=__BUILD__",
  "/app.js?v=__BUILD__",
  "/pulse.svg",
  "/inter.woff2",
  "/sport.woff2",
  "/manifest.webmanifest",
  "/app-192.png",
  "/app-512.png",
  "/in.svg",
  "/au.svg",
  "/stadium.webp",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(urls))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("pulse-shell-") && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    url.origin !== location.origin ||
    (!urls.includes(url.pathname + url.search) && url.pathname !== "/")
  )
    return;
  // Only static assets above can fall back. Never cache auth, chat or API responses.
  async function load() {
    let response;
    try {
      response = await fetch(e.request);
      if (response.status < 500) return response;
    } catch {}
    const cache = await caches.open(version);
    return (
      (await cache.match(url.pathname === "/" ? "/" : e.request)) ||
      response ||
      Response.error()
    );
  }
  e.respondWith(load());
});
