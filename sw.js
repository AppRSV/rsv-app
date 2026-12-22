// Guarda la "cáscara" de la app para que abra rápido y se instale como app.
// Siempre intenta traer la versión nueva primero; los datos van directo a Supabase.
const CACHE = 'rsv-v3.13';
const SHELL = ['./', 'index.html', 'rsv.js?v=3.13', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
const FOTOS = 'rsv-fotos';
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FOTOS).map(k => caches.delete(k))))); self.clients.claim(); });
// Fotos (Supabase Storage): una vez vistas quedan guardadas en el teléfono y no se vuelven a descargar.
async function fotoCache(req) {
  const c = await caches.open(FOTOS); const hit = await c.match(req, { ignoreVary: true }); if (hit) return hit;
  const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) { c.put(req, r.clone()).then(async () => { const ks = await c.keys(); for (let i = 0; i < ks.length - 400; i++) await c.delete(ks[i]); }).catch(() => {}); }
  return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'GET' && /\/storage\/v1\/object\/public\//.test(u.pathname)) { e.respondWith(fotoCache(e.request).catch(() => fetch(e.request))); return; }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
// Notificaciones de despachos: llegan aunque la app esté cerrada o la pantalla apagada.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'App RSV', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Nuevo requerimiento de la central', {
    body: d.body || '', tag: d.tag || 'rsv', renotify: true, requireInteraction: true,
    vibrate: d.urgente ? [700, 200, 700, 200, 700, 200, 1200] : [500, 150, 500, 150, 900],
    icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => {
    for (const c of L) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
  }));
});
