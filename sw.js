// 앱 파일을 한 벌로 받아 두고 그것으로 연다. 노트는 여기에 담기지 않는다
const V = 'outliner-5fb581b470', FILES = ['./', 'index.html', 'app.js', 'io.js', 'bible.js', 'fonts.css', 'pwa.js', 'drive.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('outliner-') && x !== V && x !== 'outliner-fonts').map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const u = new URL(e.request.url);
  if (u.origin === location.origin && /\/font-[\w-]+\.woff2$/.test(u.pathname)) return e.respondWith(caches.open('outliner-fonts').then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.status === 200) c.put(e.request, r.clone()); return r; }))); // 글꼴은 쓸 때 한 번만 받는다
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (u.pathname.endsWith('/privacy.html')) return;
  e.respondWith(caches.open(V).then(async c => await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
