// ChessWall Service Worker – startet auch offline, holt Updates sobald online
const C = 'chesswall-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add('./')).catch(() => { })); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url), same = u.origin === location.origin;
  // App selbst und Neuigkeiten: zuerst Netz (immer aktuell), offline aus dem Speicher
  if (r.mode === 'navigate' || (same && (/\/(index\.html)?$/.test(u.pathname) || u.pathname.endsWith('news.json')))) {
    const key = r.mode === 'navigate' || !u.pathname.endsWith('news.json') ? './' : 'news.json';
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(key, cp)); } return res; })
      .catch(() => caches.match(key).then(x => x || Response.error())));
    return;
  }
  // Engine, Schrift: unveränderliche Dateien – einmal laden, dann aus dem Speicher
  if (/(^|\.)(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(x => x || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })));
  }
});
