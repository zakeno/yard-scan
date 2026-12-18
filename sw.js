// Keeps the app and its scanner libraries available when the phone has no signal.
const C = 'yard-scan-v1';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', './index.html'])).catch(() => {}));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'script.google.com' || u.hostname.endsWith('googleusercontent.com')) return;
  const put = x => { try { const cp = x.clone(); caches.open(C).then(c => c.put(r, cp)); } catch (e) {} return x; };
  if (u.origin === location.origin) {
    // our own files: always try the network first so updates arrive
    e.respondWith(fetch(r).then(put).catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
  } else {
    // libraries: cached after first use
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(put)));
  }
});
