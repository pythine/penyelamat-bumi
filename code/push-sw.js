/* Service worker KHUSUS notifikasi. Taruh satu folder dengan index.html. Tidak mengganggu sw.js. */
self.addEventListener('install', () => self.skipWaiting());
const BASE = new URL('./', self.location.href).href;
const windows = async () => (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(BASE));

self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json() } catch {}
  const ios = /iP(hone|ad|od)|Macintosh/.test(self.navigator.userAgent); // Safari wajib selalu menampilkan
  if (!ios && d.type !== 'test' && (await windows()).some(c => c.visibilityState === 'visible')) return; // web sedang dilihat: cukup notifikasi di dalam web
  await self.registration.showNotification(d.title || 'Notifikasi baru', {
    body: d.body || '', icon: d.icon || BASE + 'icon-192.png', badge: BASE + 'icon-192.png',
    tag: (d.type || 'x') + ':' + (d.from || ''), renotify: true, vibrate: [80, 40, 80],
    data: { type: d.type || '', from: d.from || '' }
  });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  e.waitUntil((async () => {
    const [w] = await windows();
    if (w) { w.postMessage({ type: 'PUSH_OPEN', data: d }); return w.focus() }
    return self.clients.openWindow(BASE + 'index.html?buka=' + encodeURIComponent((d.type || '') + ':' + (d.from || '')));
  })());
});
