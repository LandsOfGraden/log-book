/* Lets the installed app and the live site open with no connection.
   Online, the page always comes from the site, so nobody is kept on an old version. Behind it, a complete copy of that version is saved:
   the page is only replaced once every file it lists has been saved too, so an offline copy never mixes two versions.
   This file must stay beside index.html, and is checked for changes by the browser itself. */

var KEPT = 'logbook', FONTS = 'logbook-fonts', WAIT = 4000;

/* The files of this site that a page loads, as full addresses. */
function filesOf(html) {
  var out = {}, find = /(?:src|href)="((?:js|css|icons)\/[^"]+|manifest\.webmanifest[^"]*)"/g, m;
  while ((m = find.exec(html))) out[new URL(m[1].replace(/&amp;/g, '&'), self.registration.scope).href] = true;
  return Object.keys(out);
}
function versionOf(html) { var m = /js\/main\.js\?v=([\d.]+)/.exec(html); return m ? m[1] : ''; }
function home() { return self.registration.scope; }

/* Saves a page with everything it needs. Does nothing if any file is missing or belongs to another version. */
var saving = null;
function keep(html) {
  if (saving || !versionOf(html)) return saving || Promise.resolve();
  saving = caches.open(KEPT).then(function (box) {
    return box.match(home()).then(function (r) { return r ? r.text() : ''; }).then(function (old) {
      if (old === html) return;
      var files = filesOf(html), got = [];
      return Promise.all(files.map(function (url) {
        return fetch(url, { cache: 'no-cache' }).then(function (r) {
          if (!r.ok) throw new Error(url);
          /* Each file is read straight away: unread ones would hold up the rest. */
          return r.blob().then(function (b) {
            got.push([url, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || b.type } })]);
            return /\/js\/data\/updates\.js/.test(url) ? b.text() : null;
          }).then(function (t) { if (t !== null && t.indexOf("version: '" + versionOf(html) + "'") < 0) throw new Error('mixed'); });
        });
      })).then(function () {
        return Promise.all(got.map(function (x) { return box.put(x[0], x[1]); }));
      }).then(function () {
        return box.put(home(), new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
      }).then(function () { return box.keys(); }).then(function (all) {
        return Promise.all(all.map(function (q) { return q.url === home() || files.indexOf(q.url) >= 0 ? null : box.delete(q); }));
      });
    });
  }).catch(function () {}).then(function () { saving = null; });
  return saving;
}

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(fetch(home(), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text().then(keep) : null; }).catch(function () {}));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (e) {
  var q = e.request, url = new URL(q.url);
  if (q.method !== 'GET') return;
  /* The page itself: from the site if it answers in time, otherwise the saved copy. */
  if (q.mode === 'navigate') {
    if (url.origin + url.pathname !== home() && url.pathname !== new URL('index.html', home()).pathname) return;
    var site = fetch(q).then(function (r) {
      if (r.ok) { var copy = r.clone(); e.waitUntil(copy.text().then(keep)); }
      return r;
    });
    e.respondWith(caches.open(KEPT).then(function (box) { return box.match(home()); }).then(function (saved) {
      if (!saved) return site;
      return Promise.race([site, new Promise(function (ok) { setTimeout(function () { ok(saved); }, WAIT); })]).catch(function () { return saved; });
    }));
    e.waitUntil(site.catch(function () {}));
    return;
  }
  /* Fonts never change, so a saved one is used first. */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(function (box) {
      return box.match(q.url).then(function (r) { return r || fetch(q).then(function (n) { if (n.ok || n.type === 'opaque') box.put(q.url, n.clone()); return n; }); });
    }));
    return;
  }
  /* The app's own files: a file of the saved version, otherwise the site. Everything else, such as live sessions, is left alone. */
  if (url.href.indexOf(home()) === 0) e.respondWith(caches.open(KEPT).then(function (box) { return box.match(q.url); }).then(function (r) { return r || fetch(q); }));
});
