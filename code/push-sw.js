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
    data: { type: d.type || '', from: d.from || '', me: d.me || '', ticket: d.ticket || '', api: d.api || '', title: d.title || '' },
    /* type 'text' = kotak ketik langsung (bila HP mendukung); kalau tidak, jadi tombol yang membuka chat */
    actions: d.ticket ? [{ action: 'balas', type: 'text', title: 'Balas', placeholder: 'Tulis balasan…' }] : []
  });
})()));

async function openChat(d, type) {
  const [w] = await windows();
  if (w) { w.postMessage({ type: 'PUSH_OPEN', data: { type, from: d.from } }); return w.focus() }
  return self.clients.openWindow(BASE + 'index.html?buka=' + encodeURIComponent((type || '') + ':' + (d.from || '')));
}
async function sendReply(d, text) {
  let ok = false, why = '';
  try {
    const r = await fetch(d.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reply: { me: d.me, peer: d.from, ticket: d.ticket, text } }) });
    ok = r.ok; if (!ok) why = (await r.json().catch(() => ({}))).error || String(r.status);
  } catch { why = 'tidak ada internet' }
  /* ganti notifikasi lama dengan hasilnya */
  return self.registration.showNotification(ok ? d.title : 'Balasan gagal terkirim', {
    body: ok ? 'Kamu: ' + text : why + ' · ketuk untuk membuka chat', badge: BASE + 'icon-192.png', icon: BASE + 'icon-192.png',
    tag: 'dm:' + d.from, silent: true, data: { type: 'dm', from: d.from }
  });
}
self.addEventListener('notificationclick', e => {
  const d = e.notification.data || {}, text = String(e.reply || '').trim();
  e.notification.close();
  if (e.action === 'balas' && text) return e.waitUntil(sendReply(d, text));
  e.waitUntil(openChat(d, e.action === 'balas' ? 'balas' : d.type));
});