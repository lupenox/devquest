// The previous DevQuest site registered a caching service worker at /sw.js.
// XenoCode does not use one, so this worker clears old caches and unregisters
// itself so returning visitors get the new game instead of a stale shell.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: "window" });
      clients.forEach((c) => c.navigate(c.url));
    })()
  );
});
