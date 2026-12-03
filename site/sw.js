// Offline support. Page files: network first. Data files: cached copy at once, refreshed in the background.
const C = 'rules-v3';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'search.js', 'taxonomy.js', 'websearch.js', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; });
  if (u.pathname.includes('/data/') && !u.pathname.endsWith('meta.json')) {
    e.respondWith(caches.match(e.request).then(hit => hit || net));
    e.waitUntil(net.catch(() => {}));
  } else {
    e.respondWith(net.catch(() => caches.match(e.request)));
  }
});
