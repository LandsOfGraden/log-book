/* Hexagons, shared by the GM's map (js/gm-map.js) and the players' (js/map-view.js).
   A hexagon is {q, r}: r is its row and q its place along the row, in the usual slanted ("axial") way, so distances are simple sums.
   Its uid is made from those two numbers. On screen, column c of a row is q + floor(r / 2). */

var HEX_LIMIT = 60, HEX_W = Math.sqrt(3);

function hexUid(h) { return 'h' + h.q + '_' + h.r; }
function hexFrom(uid) { var m = /^h(-?\d+)_(-?\d+)$/.exec(uid); return m ? { q: Number(m[1]), r: Number(m[2]) } : null; }
function hexSame(a, b) { return !!a && !!b && a.q === b.q && a.r === b.r; }
function hexDist(a, b) { var q = a.q - b.q, r = a.r - b.r; return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2; }
function hexRound(q, r) {
  var s = -q - r, a = Math.round(q), b = Math.round(r), c = Math.round(s), da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - s);
  if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c;
  return { q: a + 0, r: b + 0 };
}
function hexNear(h) { return [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(function (d) { return { q: h.q + d[0], r: h.r + d[1] }; }); }
function hexCol(h) { return h.q + Math.floor(h.r / 2); }
/* The straight way from a to b, both included. */
function hexLine(a, b) {
  var n = hexDist(a, b), out = [];
  for (var i = 0; i <= n; i++) { var t = n ? i / n : 0; out.push(hexRound(a.q + (b.q - a.q) * t + 1e-6, a.r + (b.r - a.r) * t + 2e-6)); }
  return out;
}
/* The way from a to b that does not go through the hexagons in blocked. Straight when it can be. */
function hexPath(a, b, blocked) {
  var line = hexLine(a, b), wall = {}, best = {}, from = {}, open = [a], reach = hexDist(a, b) + 14, now, i;
  blocked.forEach(function (h) { if (!hexSame(h, a) && !hexSame(h, b)) wall[hexUid(h)] = true; });
  if (!line.some(function (h) { return wall[hexUid(h)]; })) return line;
  best[hexUid(a)] = 0;
  function score(h) { return best[hexUid(h)] + hexDist(h, b); }
  while (open.length) {
    for (i = 0, now = 0; i < open.length; i++) if (score(open[i]) < score(open[now])) now = i;
    now = open.splice(now, 1)[0];
    if (hexSame(now, b)) { for (line = [now]; from[hexUid(now)];) { now = from[hexUid(now)]; line.unshift(now); } return line; }
    hexNear(now).forEach(function (h) {
      var id = hexUid(h), cost = best[hexUid(now)] + 1;
      if (wall[id] || cost + hexDist(h, b) > reach || (id in best && best[id] <= cost)) return;
      best[id] = cost;
      from[id] = now;
      open.push(h);
    });
  }
  return line;
}
/* The closest hexagon to h that ok() accepts. */
function hexClosest(h, ok) {
  for (var n = 0; n < 40; n++) for (var q = -n; q <= n; q++) for (var r = Math.max(-n, -q - n); r <= Math.min(n, -q + n); r++) {
    var o = { q: h.q + q, r: h.r + r };
    if (hexDist(h, o) === n && ok(o)) return o;
  }
  return h;
}
/* m: the map, for how far its hexagons are. */
function hexFar(n, m) { return n + (n === 1 ? ' hexagon' : ' hexagons') + ', about ' + n * m.km + ' ' + m.unit; }
function biomeOf(id) { return BIOMES.find(function (b) { return b.id === id; }) || null; }
function biomeName(id) { var b = biomeOf(id); return b ? b.name : 'Open land'; }

/* ---- drawing ---- */
function hexEl(tag, attrs, parent) {
  var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
  if (parent) parent.appendChild(n);
  return n;
}
function hexShape(size) { return [0, 1, 2, 3, 4, 5].map(function (i) { var a = Math.PI / 180 * (60 * i - 90); return (size * Math.cos(a)).toFixed(2) + ',' + (size * Math.sin(a)).toFixed(2); }).join(' '); }
/* Which rows and columns to draw: everything in list, some room around it, and enough to fill the box. */
function hexBounds(list, size, wide, high, room) {
  var b = { c0: 0, c1: 0, r0: 0, r1: 0 }, more;
  list.forEach(function (h, i) {
    var c = hexCol(h);
    b = i ? { c0: Math.min(b.c0, c), c1: Math.max(b.c1, c), r0: Math.min(b.r0, h.r), r1: Math.max(b.r1, h.r) } : { c0: c, c1: c, r0: h.r, r1: h.r };
  });
  b.c0 -= room; b.c1 += room; b.r0 -= room; b.r1 += room;
  more = Math.ceil(wide / (HEX_W * size)) - (b.c1 - b.c0);
  if (more > 0) { b.c0 -= Math.floor(more / 2); b.c1 += Math.ceil(more / 2); }
  more = Math.ceil(high / (1.5 * size)) - (b.r1 - b.r0);
  if (more > 0) { b.r0 -= Math.floor(more / 2); b.r1 += Math.ceil(more / 2); }
  return b;
}
/* An empty map drawing with its layers, and at(h) for where a hexagon's middle is. */
function hexSheet(b, size) {
  var w = HEX_W * size, svg = hexEl('svg', { width: Math.ceil((b.c1 - b.c0 + 1.5) * w), height: Math.ceil((b.r1 - b.r0) * 1.5 * size + 2 * size) + 14 });
  var m = { svg: svg, size: size, box: b, shape: hexShape(size), land: hexEl('g', { 'class': 'hx-land' }, svg), roads: hexEl('g', { 'class': 'hx-roads' }, svg), spots: hexEl('g', { 'class': 'hx-spots' }, svg), cells: {} };
  m.at = function (h) { return { x: (hexCol(h) - b.c0 + 0.5 + (h.r & 1) / 2) * w, y: (h.r - b.r0) * 1.5 * size + size }; };
  /* The hexagon at a point of the drawing. */
  m.under = function (x, y) { var r = (y - size) / (1.5 * size) + b.r0, q = (x / w - 0.5 + b.c0) - r / 2; return hexRound(q, r); };
  m.move = function (n, h) { var p = m.at(h); n.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')'); };
  return m;
}
/* A label that can be read on a color. */
function hexInk(color) { var n = parseInt(color.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 115 ? '#14212B' : '#FFFFFF'; }
/* Fills the hexagon drawn in g with its art, or with its plain color while it has none. */
function hexCover(m, g, b) {
  var face = g.querySelector('polygon'), was = g.querySelector('.hx-art'), art = b && TILE_ART.indexOf(b.id) >= 0;
  if (was) was.remove();
  face.style.fill = art ? 'transparent' : b ? b.color : '';
  if (art) g.insertBefore(hexEl('image', { href: 'tiles/' + b.id + '.png?v=' + UPDATES[0].version, x: -m.size * HEX_W / 2, y: -m.size, width: m.size * HEX_W, height: m.size * 2, preserveAspectRatio: 'none', 'class': 'hx-art' }), face);
  return art;
}
function hexLand(m, h, biome) {
  var id = hexUid(h), g = m.cells[id], b = biomeOf(biome);
  if (!g) { g = m.cells[id] = hexEl('g', { 'class': 'hx', 'data-hex': id }, m.land); m.move(g, h); }
  while (g.firstChild) g.firstChild.remove();
  hexEl('polygon', { points: m.shape }, g);
  if (!hexCover(m, g, b) && b && m.size >= HEX_NAMED) hexEl('text', { y: m.size * 0.12, 'text-anchor': 'middle', 'font-size': (m.size * 0.36).toFixed(1), fill: hexInk(b.color), 'class': 'hx-name' }, g).textContent = b.short || b.name;
  return g;
}
function hexGrid(m, biomeAt) {
  for (var r = m.box.r0; r <= m.box.r1; r++) for (var c = m.box.c0; c <= m.box.c1; c++) { var h = { q: c - Math.floor(r / 2), r: r }; hexLand(m, h, biomeAt(h)); }
}
var HEX_NAMED = 20; /* how big a hexagon must be before its name is written on it */
/* Marks the hexagons along each path and joins them with a dashed line. */
function hexRoads(m, paths) {
  while (m.roads.firstChild) m.roads.firstChild.remove();
  paths.forEach(function (path) { path.slice(1, -1).forEach(function (h) { m.move(hexEl('polygon', { points: m.shape, 'class': 'hx-way' }, m.roads), h); }); });
  paths.forEach(function (path) {
    var points = path.map(function (h) { var p = m.at(h); return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
    hexEl('polyline', { points: points, 'class': 'hx-road edge' }, m.roads);
    hexEl('polyline', { points: points, 'class': 'hx-road' }, m.roads);
  });
}
/* A location: {q, r, name, biome, hub}. */
function hexSpot(m, s) {
  var g = hexEl('g', { 'class': 'hx-spot' + (s.hub ? ' hub' : '') + (s.secret ? ' secret' : '') + (s.locked ? ' locked' : ''), 'data-hex': hexUid(s) }, m.spots), b = biomeOf(s.biome), k = m.size / 24, name = s.name.length > 22 ? s.name.slice(0, 20).trim() + '\u2026' : s.name;
  hexEl('polygon', { points: m.shape }, g);
  hexCover(m, g, b);
  hexEl('path', { d: s.hub ? 'M-9 8V-1L0-9L9-1V8z' : 'M0-8L7 0L0 8L-7 0z', 'class': 'hx-pin', transform: 'scale(' + k + ')' }, g);
  if (s.locked) hexEl('path', { d: 'M-5-1H5V7H-5zM-3-1V-4a3 3 0 0 1 6 0V-1', 'class': 'hx-lock', transform: 'translate(' + -m.size * 0.5 + ' ' + -m.size * 0.36 + ') scale(' + k + ')' }, g);
  hexEl('text', { y: m.size + 9, 'text-anchor': 'middle' }, g).textContent = name;
  m.move(g, s);
  return g;
}
/* The party's pin: a flag in the top of its hexagon, with room around it to take hold of. */
function hexParty(m, h) {
  var g = hexEl('g', { 'class': 'hx-party' }, m.spots), k = m.size / 24;
  hexEl('circle', { cx: 6 * k, cy: -17 * k, r: Math.max(17, 15 * k), 'class': 'hx-hold' }, g);
  hexEl('path', { d: 'M0-2V-31L20-23L0-15', transform: 'scale(' + k + ')' }, g);
  m.move(g, h);
  return g;
}
/* Puts a new drawing in its box, keeping the same land in view. was: the drawing it replaces. list: what to put in the middle of a first drawing. */
function hexShow(host, m, was, list) {
  var wide = host.clientWidth, high = host.clientHeight, mid, a, b, k;
  if (was) {
    mid = was.mid || { x: host.scrollLeft + was.wide / 2, y: host.scrollTop + was.high / 2 }; /* the middle as it was, before any turn of the screen */
    k = was.under(mid.x, mid.y);
    a = was.at(k);
    b = m.at(k);
    k = m.size / was.size;
  }
  m.wide = wide;
  m.high = high;
  host.innerHTML = '';
  host.appendChild(m.svg);
  if (was) { host.scrollLeft = b.x + (mid.x - a.x) * k - wide / 2; host.scrollTop = b.y + (mid.y - a.y) * k - high / 2; return; }
  if (!list.length) list = [{ q: 0, r: 0 }];
  a = list.map(m.at);
  function middle(k) { var v = a.map(function (p) { return p[k]; }); return (Math.min.apply(null, v) + Math.max.apply(null, v)) / 2; }
  host.scrollLeft = middle('x') - wide / 2;
  host.scrollTop = middle('y') - high / 2;
}
/* The biggest size, up to most, at which everything in list fits its box. */
function hexFit(list, wide, high, most) {
  var b = hexBounds(list, 1, 0, 0, 0);
  return Math.max(HEX_SMALL, Math.min(most, wide / ((b.c1 - b.c0 + 2.5) * HEX_W), high / ((b.r1 - b.r0) * 1.5 + 6)));
}

/* ---- zooming ---- */
var HEX_SMALL = 11, HEX_BIG = 60, HEX_STEP = 1.3;
var hexPinching = false; /* two fingers are on a map, so one of them must not drag or paint */
function hexSize(n) { return Math.max(HEX_SMALL, Math.min(HEX_BIG, n)); }
/* Two fingers zoom and move the map in host, and so does a trackpad pinch or Ctrl and the wheel.
   now(): the drawing showing. zoom(size): draws it again at that size. start(): called as two fingers land, and may return false to refuse. */
function hexZooms(host, now, zoom, start) {
  var p = null;
  function spot(e) {
    var a = e.touches[0], b = e.touches[1], box = host.getBoundingClientRect();
    return { x: (a.clientX + b.clientX) / 2 - box.left - host.clientLeft, y: (a.clientY + b.clientY) / 2 - box.top - host.clientTop, far: Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) };
  }
  host.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 2 || !now() || (start && start() === false)) return;
    var s = spot(e);
    p = { m: now(), far: s.far, x: s.x + host.scrollLeft, y: s.y + host.scrollTop, k: 1, dx: 0, dy: 0 };
    hexPinching = true;
    p.m.svg.style.transformOrigin = p.x + 'px ' + p.y + 'px';
  }, { passive: true });
  /* While the fingers move the drawing is only stretched; it is drawn again when they lift. */
  host.addEventListener('touchmove', function (e) {
    if (!p || e.touches.length < 2) return;
    if (e.cancelable) e.preventDefault();
    var s = spot(e);
    p.k = hexSize(p.m.size * s.far / p.far) / p.m.size;
    p.dx = s.x + host.scrollLeft - p.x;
    p.dy = s.y + host.scrollTop - p.y;
    p.m.svg.style.transform = 'translate(' + p.dx + 'px,' + p.dy + 'px) scale(' + p.k + ')';
  }, { passive: false });
  function end(e) {
    var q = p;
    if (!e.touches.length) setTimeout(function () { hexPinching = false; }, 0);
    if (!q || e.touches.length > 1) return;
    p = null;
    q.m.svg.style.transform = '';
    if (now() !== q.m) return;
    q.m.mid = { x: q.x + (host.scrollLeft + host.clientWidth / 2 - q.dx - q.x) / q.k, y: q.y + (host.scrollTop + host.clientHeight / 2 - q.dy - q.y) / q.k };
    zoom(q.m.size * q.k);
  }
  host.addEventListener('touchend', end);
  host.addEventListener('touchcancel', end);
  host.addEventListener('wheel', function (e) {
    if (!e.ctrlKey || !now()) return;
    e.preventDefault();
    zoom(hexSize(now().size * Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) * 0.008)));
  }, { passive: false });
}
