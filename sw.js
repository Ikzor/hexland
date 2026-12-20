// Hexland werkt ook zonder internet. Eerst het netwerk (dan heb je altijd de nieuwste versie),
// en alleen als dat niet lukt de bewaarde kopie.
const CACHE = 'hexland';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './favicon-32.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())),
      ),
  );
});

// Meldingen (v0.59.0): de server stuurt een lege push als je aan de beurt bent in een online spel.
self.addEventListener('push', (e) => {
  const nl = (self.navigator?.language || 'nl').toLowerCase().startsWith('nl');
  e.waitUntil(
    self.registration.showNotification('Hexland', {
      body: nl ? 'Je bent aan de beurt in een online spel.' : "It's your turn in an online game.",
      icon: 'icon-192.png',
      badge: 'favicon-32.png',
      tag: 'hexland-turn',
      renotify: true,
    }),
  );
});

// Tik op de melding: het spel openen (of naar voren halen) met de lijst Online.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).origin === location.origin);
      if (open) {
        open.postMessage({ hexland: 'online' });
        return open.focus();
      }
      return self.clients.openWindow('./?online=1');
    }),
  );
});
