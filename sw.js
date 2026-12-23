// Keeps the app and its scanner library available when the phone has no signal.
const C = 'yard-scan-v2';
const LIB = 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
const cors = u => fetch(u, { mode: 'cors', credentials: 'omit' });
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => Promise.all([
    c.addAll(['./', './index.html']).catch(() => {}),
    cors(LIB).then(r => r.ok ? c.put(LIB, r) : null).catch(() => {})      // works offline from the first visit
  ])));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.indexOf('yard-scan-') === 0 && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
  if (u.hostname === 'script.google.com' || u.hostname.endsWith('googleusercontent.com')) return;
  // only complete, successful downloads are kept: one bad reply must never be stored for later
  const put = x => { try { if (x.ok && x.status === 200) { const cp = x.clone(); caches.open(C).then(c => c.put(r.url, cp)).catch(() => {}); } } catch (e) {} return x; };
  if (u.origin === location.origin) {
    // our own files: always try the network first so updates arrive
    e.respondWith(fetch(r).then(put).catch(() => caches.match(r.url, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
  } else {
    // libraries: cached after first use
    e.respondWith(caches.match(r.url).then(m => m || cors(r.url).then(put).catch(() => fetch(r))));
  }
});
