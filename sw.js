/* Keeps the app's own files on the device, so it opens at once; a newer copy is fetched in the background for the next opening. Data requests never pass through here. */
var CACHE = 'fcc-v2', FILES = ['./', 'leaflet/leaflet.js', 'leaflet/leaflet.css', 'fonts/Almarai-400.woff2', 'fonts/Almarai-800.woff2', 'fonts/Cairo-900.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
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
