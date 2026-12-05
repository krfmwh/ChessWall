// ChessWall Service Worker – startet auch offline, holt Updates sobald online
// v2: Die App selbst wird beim Öffnen immer frisch vom Server geholt (an Browser- und GitHub-Zwischenspeicher vorbei),
// damit nach einem Update nicht wieder die alte Version startet.
const C = 'chesswall-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add('./')).catch(() => { })); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
const fresh = u => { const x = new URL(u); x.searchParams.set('sw', Date.now()); return fetch(x.href, { cache: 'no-store', credentials: 'same-origin' }); };
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url), same = u.origin === location.origin;
  // App selbst und Neuigkeiten: zuerst Netz (immer aktuell), offline aus dem Speicher
  if (r.mode === 'navigate' || (same && (/\/(index\.html)?$/.test(u.pathname) || u.pathname.endsWith('news.json')))) {
    const key = r.mode === 'navigate' || !u.pathname.endsWith('news.json') ? './' : 'news.json';
    e.respondWith(fresh(u.origin + u.pathname).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(key, cp)); return res; } return caches.match(key).then(x => x || res); })
      .catch(() => caches.match(key).then(x => x || Response.error())));
    return;
  }
  // Engine, Schrift, Modelle: unveränderliche Dateien – einmal laden, dann aus dem Speicher
  if (/(^|\.)(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then(x => x || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })));
  }
});
