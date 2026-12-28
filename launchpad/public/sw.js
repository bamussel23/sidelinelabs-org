const version = "sll-public-v1";
const paths = [
  "/",
  "/app.js",
  "/schema.mjs",
  "/style.css",
  "/registry.json",
  "/status.json",
  "/manifest.webmanifest",
  "/180.png",
  "/192.png",
  "/512.png",
  ...["outfit", "dm-sans", "jetbrains-mono"].map((n) => "/" + n + ".woff2"),
];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(version).then((c) => c.addAll(paths))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("sll-public-") && key !== version)
          await caches.delete(key);
      await clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (
    r.method !== "GET" ||
    u.origin !== location.origin ||
    u.search ||
    !paths.includes(u.pathname)
  )
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(version);
      try {
        const response = await fetch(r);
        if (response.ok && !response.redirected) {
          await cache.put(r, response.clone());
          return response;
        }
        return (await cache.match(r)) || response;
      } catch {
        return (await cache.match(r)) || Response.error();
      }
    })(),
  );
});
