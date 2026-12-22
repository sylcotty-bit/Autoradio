// Service worker de l'Autoradio : garde l'application en mémoire pour l'ouvrir vite,
// mais ne touche jamais aux flux radio, aux podcasts ni aux API (toujours en direct).
const CACHE = "autoradio-v1";
const FICHIERS = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FICHIERS.map(f => c.add(f).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(noms => Promise.all(noms.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || r.headers.has("range")) return;
  if (new URL(r.url).origin !== self.location.origin) return; // radios, podcasts, API : en direct
  e.respondWith((async () => {
    try {
      const rep = await fetch(r);
      if (rep && rep.ok) {
        const copie = rep.clone();
        caches.open(CACHE).then(c => c.put(r, copie));
      }
      return rep;
    } catch (err) {
      const m = await caches.match(r);
      if (m) return m;
      if (r.mode === "navigate") {
        const accueil = await caches.match("index.html");
        if (accueil) return accueil;
      }
      return Response.error();
    }
  })());
});