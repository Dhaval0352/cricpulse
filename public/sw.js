const cacheName = "pulse-shell-1";
const shell = [
  "/",
  "/style.css",
  "/app.js",
  "/manifest.webmanifest",
  "/pulse.svg",
];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(shell))),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !shell.includes(u.pathname)) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(u.pathname)));
});
