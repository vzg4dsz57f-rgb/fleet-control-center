/* Keeps the app's own files on the device, so it opens at once; a newer copy is fetched in the background for the next opening. Data requests never pass through here. */
var CACHE = 'fcc-v21', FILES = ['./', 'leaflet/leaflet.js', 'leaflet/leaflet.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, {cache: 'reload'}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('fcc-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate' && !/\/(index\.html)?$/.test(u.pathname)) return;   /* only the app itself opens from the kept copy */
  var key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      var net = fetch(e.request.mode === 'navigate' ? new Request('./', {cache: 'no-cache'}) : e.request).then(function (r) { if (r.ok) c.put(key, r.clone()); return r; });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net;
    });
  }));
});
/* a notification on the phone, sent by the checker; every one is shown, and a tap opens the alerts */
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'برنامج السواقين', { body: d.body || '', tag: d.tag || 'fcc', icon: 'icon-192.png', lang: 'ar', dir: 'rtl' }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    var c = l.filter(function (x) { return x.url.indexOf(self.registration.scope) === 0; })[0];
    if (!c) return self.clients.openWindow('./#alerts');
    c.postMessage('alerts'); return c.focus();
  }));
});
