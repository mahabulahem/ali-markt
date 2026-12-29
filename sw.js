// يستقبل الملفات من قائمة المشاركة في أندرويد فقط. لا يخزّن صفحات البرنامج ولا يغيّر أي طلب آخر.
const BOX = 'sandook-share';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), here = new URL('share', self.registration.scope);
  if (e.request.method !== 'POST' || u.origin !== here.origin || u.pathname !== here.pathname) return;
  e.respondWith((async () => {
    try {
      const f = (await e.request.formData()).getAll('files').filter(x => x instanceof File && x.size && x.size <= 40 * 1048576).slice(0, 20), c = await caches.open(BOX);
      for (const x of f) await c.put(new URL(`shared/${crypto.randomUUID()}`, self.registration.scope), new Response(x, { headers: { 'content-type': x.type || 'application/octet-stream', 'x-name': encodeURIComponent(x.name || ''), 'x-at': String(Date.now()) } }));
    } catch (err) { console.error(err); }
    return Response.redirect(new URL('./?shared', self.registration.scope), 303);
  })());
});
