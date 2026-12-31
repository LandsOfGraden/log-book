/* The map on the GM's Plans page, one at a time (LIB.map.now, see js/gm-maps.js). Every location sits in a hexagon, and the routes between them fill in a path of hexagons that measures the distance.
   Any other hexagon can have a biome, notes, events and an encounter (LIB.hexes). LIB.map.party is where the party is: a location's uid or a hexagon's.
   Where a function takes a map's id, leaving it out means the map on screen.
   The drawing itself is in js/hex.js, and what players see in js/map-view.js. */

var HEX_APART = 3;
var mapNow = null, mapSize = 24, mapTool = ''; /* mapTool: '' to select, a biome to paint, or 'none' to clear the biome */

/* ---- checking what was saved ---- */
function normHex(d) {
  var h = { q: gmInt(d.q, -HEX_LIMIT, HEX_LIMIT, null), r: gmInt(d.r, -HEX_LIMIT, HEX_LIMIT, null) };
  if (h.q === null || h.r === null) return null;
  h.map = gmText(d.map, 40) || 'main';
  return { uid: landUid(h, h.map), map: h.map, q: h.q, r: h.r, biome: biomeOf(d.biome) ? d.biome : '', text: gmText(d.text, 2000), scene: gmText(d.scene, 40),
           events: normList(d.events, 20, function (e) { return { uid: libUid(e), text: gmText(e.text, 300) }; }) };
}
function hexUsed(x) { return !!(x.biome || x.text || x.scene || x.events.length); }
function normMap(d) { d = d && typeof d === 'object' ? d : {}; return { now: gmText(d.now, 40), party: gmText(d.party, 90) }; }
/* A hexagon's uid in LIB.hexes also says which map it is on, except on the first one. */
function landUid(h, map) { return hexUid(h) + (map === 'main' ? '' : '.' + map); }
function landFrom(uid) { var m = /^(h-?\d+_-?\d+)(?:\.([\w-]+))?$/.exec(uid), h = m && hexFrom(m[1]); if (h) h.map = m[2] || 'main'; return h; }

/* ---- where things are ---- */
function mapPlaces(id) { id = id || LIB.map.now; return worldOf('place').filter(function (p) { return p.map === id; }); }
function mapLand(id) { id = id || LIB.map.now; return LIB.hexes.filter(function (h) { return h.map === id; }); }
/* What a path has to go around. */
function mapBlocks(id) { return mapPlaces(id).concat(mapLand(id).filter(function (h) { return h.biome && biomeOf(h.biome).wall; })); }
function placeAt(h, but, id) { return mapPlaces(id).find(function (p) { return p !== but && hexSame(p, h); }) || null; }
function hexRecord(h, id) { return libFind('hexes', landUid(h, id || LIB.map.now)); }
function hexHeld(h, id) { var x = hexRecord(h, id); if (!x) { x = normHex({ q: h.q, r: h.r, map: id || LIB.map.now }); if (x && LIB.hexes.length < LIB_MAX.hexes) LIB.hexes.push(x); } return x; }
function hexInside(h) { return Math.abs(h.q) <= HEX_LIMIT && Math.abs(h.r) <= HEX_LIMIT; }
/* Gives every location on a map a hexagon of its own. Those from the older map keep roughly where they were. */
function mapSettle(id) {
  var done = [], all = mapPlaces(id);
  function free(h) { return hexInside(h) && !done.some(function (o) { return hexSame(o, h); }) && !all.some(function (o) { return hexSame(o, h); }); }
  function put(p, h) { p.q = h.q; p.r = h.r; p.x = p.y = null; }
  all.forEach(function (p) {
    if (p.q === null || p.r === null) return;
    if (done.some(function (o) { return hexSame(o, p); })) put(p, hexClosest(p, free));
    done.push(p);
  });
  all.forEach(function (p) {
    var near, r;
    if (p.q !== null && p.r !== null) return;
    if (p.x !== null && p.y !== null) { r = Math.round((p.y - 50) / 9); put(p, hexClosest({ q: Math.round((p.x - 50) / 9) - Math.floor(r / 2), r: r }, free)); }
    else {
      near = routesOf(p).map(function (x) { return x.place; }).find(function (o) { return o.q !== null && o.map === p.map; }) || done[0] || { q: 0, r: 0 };
      put(p, hexClosest(near, function (h) { return free(h) && done.every(function (o) { return hexDist(o, h) >= HEX_APART; }); }));
    }
    done.push(p);
  });
}
/* Each route once, with the hexagons it goes through: {a, b, link, path}. open: only those a player may see. */
function mapRoutes(open, id) {
  var out = [], all = mapPlaces(id).filter(function (p) { return !open || !p.secret; }), blocks;
  mapSettle(id);
  blocks = mapBlocks(id);
  all.forEach(function (a) {
    a.links.forEach(function (l) {
      var b = all.find(function (p) { return p.uid === l.to; });
      if (b && b !== a && !out.some(function (r) { return r.a === b && r.b === a; })) out.push({ a: a, b: b, link: l, path: hexPath(a, b, blocks) });
    });
  });
  return out;
}
function mapFar(a, b) { if (a.map !== b.map) return 'on ' + mapName(mapOf(b.map)); var r = mapRoutes(false, a.map).find(function (r) { return (r.a === a && r.b === b) || (r.a === b && r.b === a); }); return r ? hexFar(r.path.length - 1, mapOf(a.map)) : ''; }
/* A route's own words, then its length. */
function routeText(from, r) { return [r.link.text, mapFar(from, r.place)].filter(Boolean).join(' \u00B7 '); }

/* ---- the party ---- */
function partyWhere() {
  var on = LIB.map.party, t = LIB.tales.find(function (x) { return x.state === 'running'; }), p = placeOf(on) || (landFrom(on) ? null : t && (placeOf(t.at) || placeOf(t.place)));
  if (p && p.q === null) mapSettle(p.map);
  return p ? { q: p.q, r: p.r, map: p.map } : landFrom(on);
}
/* The party's hexagon if they are on this map. */
function partyHex(id) { var w = partyWhere(); return w && w.map === (id || LIB.map.now) ? w : null; }
/* to: a location's uid or a hexagon's. A story being played follows when it is a location, and so does the map on screen. */
function partyTo(to) {
  LIB.map.party = to;
  if (placeOf(to)) LIB.tales.forEach(function (t) { if (t.state === 'running') t.at = to; });
  var w = partyWhere();
  if (w && w.map !== LIB.map.now) { LIB.map.now = w.map; mapNow = null; }
  libSave();
  renderMap();
}

/* ---- drawing ---- */
function hexBiome(h) { var p = placeAt(h), x = hexRecord(h); return p ? p.biome : x ? x.biome : ''; }
/* In the mobile layout the page only shows a small picture of the map, and the map itself fills the screen (openMap). */
var mapFull = ''; /* the page it was opened from, while it fills the screen */
function mapSmall() { return !deskOn && !mapFull; }
function renderMap() {
  var small = mapSmall(), host = $('worldMap'), places = mapPlaces(), routes = mapRoutes(), size, land = mapLand(), list = places.concat(land.filter(hexUsed)), party = partyHex(), was = mapNow, m, road = {}, known = {};
  land.concat(places).forEach(function (x) { known[hexUid(x)] = x; });
  routes.forEach(function (r) { r.path.forEach(function (h) { list.push(h); road[hexUid(h)] = true; }); });
  host.inert = small;
  $('mapPanel').classList.toggle('small', small);
  size = small ? hexFit(places.concat(party || []), host.clientWidth, host.clientHeight, 24) : mapSize;
  m = hexSheet(hexBounds(list, size, host.clientWidth, host.clientHeight, small ? 1 : mapFull ? 4 : 2), size);
  m.small = small;
  m.shown = host.clientWidth > 0;
  hexGrid(m, function (h) { var x = known[hexUid(h)]; return x ? x.biome : ''; });
  land.forEach(function (x) { if (m.cells[hexUid(x)] && (x.text || x.scene || x.events.length)) hexNoted(m, x); });
  Object.keys(m.cells).forEach(function (id) {
    var x = known[id], g = m.cells[id];
    if (!road[id] && !(x && x.uid.indexOf(id) === 0 && hexUsed(x))) return;
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', biomeName(x ? x.biome : '') + (road[id] ? ', on a route' : ''));
  });
  hexRoads(m, routes.map(function (r) { return r.path; }));
  /* From the bottom row up, so a name is never behind the location below it. */
  places.slice().sort(function (a, b) { return b.r - a.r; }).forEach(function (p) { mapPin(m, p); });
  if (party) partyPin(m, party);
  hexShow(host, m, was && was.shown && !small && !was.small ? was : null, places);
  mapNow = m;
  host.classList.toggle('painting', !!mapTool);
  $('mapKm').value = mapHere().km;
  $('mapUnit').value = mapHere().unit;
  renderTrail();
  $('mapLess').disabled = mapSize <= HEX_SMALL;
  $('mapMore').disabled = mapSize >= HEX_BIG;
  renderMapTools();
}
/* A dot on a hexagon with notes, events or an encounter. */
function hexNoted(m, x) { hexEl('circle', { cx: m.size * 0.5, cy: -m.size * 0.42, r: Math.max(3, m.size / 6), 'class': 'hx-dot' + (x.scene ? ' fight' : '') }, m.cells[hexUid(x)]); }
function mapPin(m, p) {
  var g = hexSpot(m, { q: p.q, r: p.r, name: nameOf(p) + (p.inside ? ' \u203A' : ''), biome: p.biome, hub: p.type === 'hub', secret: p.secret, locked: p.locked }), from = null, moved = false, near = null;
  g.style.setProperty('--tone', 'var(--' + worldTone(p) + ')');
  g.setAttribute('tabindex', '0');
  g.setAttribute('role', 'button');
  g.setAttribute('aria-label', nameOf(p) + (p.locked ? '. Locked in place.' : '. Use the arrow keys to move it.'));
  /* Moves it to a free hexagon. The paths follow, and one that has never had a route reaches for the nearest location. */
  function go(h) {
    var paths;
    if (hexSame(h, p) || !hexInside(h) || placeAt(h, p)) return;
    p.q = h.q;
    p.r = h.r;
    near = p.tied || routesOf(p).length ? null : mapPlaces().filter(function (o) { return o !== p; }).sort(function (a, b) { return hexDist(a, p) - hexDist(b, p); })[0] || null;
    m.move(g, p);
    g.setAttribute('data-hex', hexUid(p));
    paths = mapRoutes().map(function (r) { return r.path; });
    if (near) paths.push(hexPath(near, p, mapBlocks()));
    hexRoads(m, paths);
  }
  function settle() { if (near) { p.links.push({ to: near.uid, text: '' }); p.tied = true; near = null; } libSave(); renderMap(); }
  g.addEventListener('pointerdown', function (e) { if (mapTool || p.locked || e.button) return; from = { x: e.clientX, y: e.clientY }; moved = false; try { g.setPointerCapture(e.pointerId); } catch (err) {} });
  g.addEventListener('pointermove', function (e) {
    var box;
    if (hexPinching) from = null;
    if (!from || (!moved && Math.abs(e.clientX - from.x) < 6 && Math.abs(e.clientY - from.y) < 6)) return;
    moved = mapDrag = true;
    g.classList.add('moving');
    box = m.svg.getBoundingClientRect();
    go(m.under(e.clientX - box.left, e.clientY - box.top));
  });
  function drop() { var did = from && moved; from = null; mapDrag = false; g.classList.remove('moving'); if (did) { mapMoved = Date.now(); settle(); } }
  g.addEventListener('pointerup', drop);
  g.addEventListener('pointercancel', drop);
  g.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], again;
    if (!d || p.locked) return;
    e.preventDefault();
    go({ q: p.q + d[0], r: p.r + d[1] });
    settle();
    again = mapNow.svg.querySelector('.hx-spot[data-hex="' + hexUid(p) + '"]');
    if (again) again.focus({ preventScroll: true });
  });
}
/* Drags the party from place to place, or to anywhere on the way. */
function partyPin(m, at) {
  var g = hexParty(m, at), from = null, to = at, box;
  g.setAttribute('tabindex', '0');
  g.setAttribute('role', 'button');
  g.setAttribute('aria-label', 'The party. Use the arrow keys to move it.');
  function put(h) { var p = placeAt(h); partyTo(p ? p.uid : landUid(h, LIB.map.now)); }
  g.addEventListener('pointerdown', function (e) { if (mapTool || e.button) return; from = { x: e.clientX, y: e.clientY }; to = at; try { g.setPointerCapture(e.pointerId); } catch (err) {} });
  g.addEventListener('pointermove', function (e) {
    var h, p;
    if (hexPinching) from = null;
    if (!from || (!from.moved && Math.abs(e.clientX - from.x) < 6 && Math.abs(e.clientY - from.y) < 6)) return;
    from.moved = mapDrag = true;
    g.classList.add('moving');
    box = m.svg.getBoundingClientRect();
    /* The flag is held above the middle of its hexagon. */
    h = m.under(e.clientX - box.left - 6 * m.size / 24, e.clientY - box.top + 17 * m.size / 24);
    if (!hexInside(h) || hexSame(h, to)) return;
    to = h;
    m.move(g, h);
    p = placeAt(h);
    $('mapHint').textContent = (p ? nameOf(p) : biomeName(hexBiome(h))) + (hexSame(h, at) ? ', where the party is now.' : ': ' + hexFar(hexDist(at, h), mapHere()) + ' from where they were.');
  });
  g.addEventListener('pointerup', function () { var did = from && from.moved; from = null; mapDrag = false; if (!did) return; mapMoved = Date.now(); if (hexSame(to, at)) renderMap(); else put(to); });
  g.addEventListener('pointercancel', function () { var did = from && from.moved; from = null; mapDrag = false; if (did) renderMap(); });
  g.addEventListener('click', function (e) { e.stopPropagation(); if (Date.now() - mapMoved > 300) openHex(at); });
  g.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], h;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openHex(at); }
    if (!d) return;
    e.preventDefault();
    h = { q: at.q + d[0], r: at.r + d[1] };
    if (!hexInside(h)) return;
    put(h);
    mapNow.svg.querySelector('.hx-party').focus({ preventScroll: true });
  });
}
var mapMoved = 0; /* when a location was last dropped, so the click that follows does not open it */
var mapDrag = false; /* a location or the flag is being dragged */

/* ---- tapping and painting ---- */
function openHex(h) {
  var p = placeAt(h), x = p ? null : hexHeld(h);
  if (p) openWorld(p.uid); else if (x) openPeek('hexes', x.uid, !hexUsed(x));
}
function hexOfEvent(t) { var g = t && t.closest && t.closest('[data-hex]'); return g ? hexFrom(g.getAttribute('data-hex')) : null; }
function paintHex(h) {
  var x = placeAt(h) || hexHeld(h), b = mapTool === 'none' ? '' : mapTool;
  if (!x || x.biome === b) return;
  mapStroke.push([h, x.biome]);
  landHex(h, b);
}
var mapStroke = []; /* what this stroke of paint covered */
function landHex(h, b) {
  var p = placeAt(h), x = p || hexHeld(h);
  x.biome = b;
  if (mapNow.cells[hexUid(h)]) { hexLand(mapNow, h, b); if (!p && (x.text || x.scene || x.events.length)) hexNoted(mapNow, x); }
  if (p) { var spot = mapNow.svg.querySelector('.hx-spot[data-hex="' + hexUid(h) + '"]'); if (spot) hexCover(mapNow, spot, biomeOf(b)); }
}
(function () {
  var host = $('worldMap'), last = null, began = 0;
  /* Solid rock may have closed or opened a way. */
  function lift() { last = null; libSave(); hexRoads(mapNow, mapRoutes().map(function (r) { return r.path; })); }
  host.addEventListener('click', function (e) { var h = hexOfEvent(e.target); if (h && !mapTool && !mapSmall() && Date.now() - mapMoved > 300) openHex(h); });
  host.addEventListener('keydown', function (e) {
    var h = hexOfEvent(e.target);
    if (!h || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    if (mapTool) { paintHex(h); libSave(); } else openHex(h);
  });
  host.addEventListener('pointerdown', function (e) { var h = mapTool && !e.button ? hexOfEvent(e.target) : null; if (!h || !e.isPrimary) return; last = h; began = Date.now(); mapStroke = []; paintHex(h); e.preventDefault(); });
  host.addEventListener('pointermove', function (e) {
    var h = last && !hexPinching && hexOfEvent(document.elementFromPoint(e.clientX, e.clientY));
    if (!h || hexSame(h, last)) return;
    hexLine(last, h).forEach(paintHex);
    last = h;
  });
  ['pointerup', 'pointercancel'].forEach(function (t) { window.addEventListener(t, function () { if (last) lift(); }); });
  hexZooms(host, function () { return mapNow; }, mapZoom, function () {
    if (mapDrag) return false;
    /* The first of two fingers may have left a dab of paint. */
    if (last && Date.now() - began < 300) mapStroke.reverse().forEach(function (s) { landHex(s[0], s[1]); });
    if (last) lift();
  });
})();
function renderMapTools() {
  var host = $('mapPaint'), places = mapPlaces(), here = mapHere(), showing = GM.mapOn && GM.mapUid === here.uid, seen = places.filter(function (p) { return !p.secret; }).length, share = $('mapShare');
  host.innerHTML = '';
  function tiles(deep) { return [[null, deep ? 'Underground' : 'Outdoors']].concat(BIOMES.filter(function (b) { return !!b.deep === deep; }).map(function (b) { return [b.id, b.name, b.color]; })); }
  /* A map measured in metres or feet is likely to be a cave. */
  [['', 'Select'], ['none', 'Clear']].concat(tiles(here.unit === 'm' || here.unit === 'ft'), tiles(here.unit === 'km' || here.unit === 'mi')).forEach(function (t) {
    if (t[0] === null) { host.appendChild(el('span', 'paint-head', t[1])); return; }
    var b = gmBtn(t[1], 'chip' + (t[2] ? ' biome' : ''), function () { mapTool = t[0]; $('worldMap').classList.toggle('painting', !!mapTool); renderMapTools(); var again = host.querySelector('[aria-pressed="true"]'); if (again) again.focus({ preventScroll: true }); });
    if (t[2]) b.style.setProperty('--land', t[2]);
    b.setAttribute('aria-pressed', String(mapTool === t[0]));
    host.appendChild(b);
  });
  $('mapHint').textContent = mapTool ? (mapTool === 'none' ? 'Clearing.' : 'Painting ' + biomeName(mapTool) + '.') + ' Tap or drag across hexagons. Choose Select when you are finished.' + (mapFull ? ' Two fingers move the map.' : '') : !places.length ? 'Nothing here yet. Tap a hexagon and choose Make this a location, or paint the land first.' : 'Drag a location and it snaps into a hexagon, with its paths following. Drag the flag to move the party. Tap any hexagon to open it.';
  share.innerHTML = '';
  if (places.length && !partyHex()) share.appendChild(libRow(gmBtn(partyWhere() ? 'Bring the party to this map' : 'Put the party on the map', 'btn ghost', function () { partyTo((places.find(function (p) { return p.type === 'hub'; }) || places[0]).uid); })));
  if (SES.role !== 'gm') { share.appendChild(el('p', 'hint', 'Start a session on your Main page to show this map to your players.')); return; }
  share.appendChild(el('p', 'hint', (GM.mapOn && !showing ? 'Players are looking at ' + mapName(mapOf(GM.mapUid)) + '. Here they would see' : showing ? 'Players can see' : 'Players would see') + ' the land, distances, and ' + seen + ' of ' + places.length + ' locations by name. To hide one, open it, tap Edit and tick Hidden from players.'));
  share.appendChild(libRow(gmBtn(showing ? 'Hide the map from players' : 'Show this map to players', showing ? 'btn ghost' : 'btn', function () { GM.mapOn = showing ? '' : newUid(); GM.mapUid = showing ? '' : here.uid; gmChanged(); renderMapTools(); })));
}
function mapZoom(n) { mapSize = hexSize(n); renderMap(); }
$('mapLess').addEventListener('click', function () { mapZoom(mapSize / HEX_STEP); });
$('mapMore').addEventListener('click', function () { mapZoom(mapSize * HEX_STEP); });
$('mapKm').addEventListener('input', function () { var n = gmInt(this.value.trim(), 1, 1000, null); if (n) { mapHere().km = n; libSave(); } });
$('mapKm').addEventListener('change', function () { this.value = mapHere().km; renderPlay(); });
MAP_UNITS.forEach(function (u) { var o = el('option', null, u[1]); o.value = u[0]; $('mapUnit').appendChild(o); });
$('mapUnit').addEventListener('change', function () { mapHere().unit = this.value; libSave(); renderPlay(); });
window.addEventListener('resize', function () { if ($('worldMap').clientWidth && LIB.map) renderMap(); });

/* ---- filling the screen ---- */
function openMap() {
  if (mapFull) return;
  if (deskOn) { goTo('gm-plans'); return; }
  mapFull = location.hash || '#';
  $('mapFullBody').appendChild($('mapIn'));
  $('mapFull').hidden = false;
  mapNow = null;
  renderMap();
  $('mapFullDone').focus({ preventScroll: true });
}
function closeMap() {
  if (!mapFull) return;
  mapFull = mapTool = '';
  $('mapPanel').appendChild($('mapIn'));
  $('mapFull').hidden = true;
  mapNow = null;
  renderMap();
  if (!$('page-gm-plans').hidden) $('mapOpen').focus({ preventScroll: true });
}
/* Leaving the page it was opened from, or changing to the desktop layout, puts it away. */
function mapRoute() {
  if (mapFull && (deskOn || mapFull !== (location.hash || '#'))) closeMap();
  else if (LIB.map && $('worldMap').clientWidth && (!mapNow || !mapNow.shown || mapNow.small !== mapSmall())) renderMap();
}
$('mapOpen').addEventListener('click', openMap);
$('mapBox').addEventListener('click', function () { if (mapSmall()) openMap(); });
$('mapFullDone').addEventListener('click', closeMap);
/* First, so that Escape closes a pop-up over the map and leaves the map. */
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mapFull && $('peekSheet').hidden) closeMap(); }, true);

/* ---- a hexagon's pop-up ---- */
function hexRoutes(x) {
  var out = [];
  mapRoutes(false, x.map).forEach(function (r) { var i = r.path.findIndex(function (h) { return hexSame(h, x); }); if (i > 0 && i < r.path.length - 1) out.push({ route: r, i: i }); });
  return out;
}
function hexTitle(x) { return biomeName(x.biome); }
function hexSub(x) { var r = hexRoutes(x)[0]; return r ? 'Between ' + nameOf(r.route.a) + ' and ' + nameOf(r.route.b) : 'One hexagon, about ' + mapOf(x.map).km + ' ' + mapOf(x.map).unit + ' across'; }
function hexRead(body, x) {
  var scene = libFind('scenes', x.scene), party = hexSame(partyHex(x.map), x), ends = [];
  peekText(body, 'Your notes', x.text, true);
  if (scene) sceneRead(body, scene);
  if (x.events.length) {
    var ev = el('div');
    ev.appendChild(el('div', 'res-label', 'What can happen here'));
    if (x.events.length > 1) ev.appendChild(eventRoll(x)); else ev.appendChild(el('p', 'scene-text quiet', x.events[0].text || 'Nothing written yet.'));
    body.appendChild(ev);
  }
  hexRoutes(x).forEach(function (r) {
    [[r.route.a, r.i], [r.route.b, r.route.path.length - 1 - r.i]].forEach(function (e) { if (!ends.some(function (o) { return o[3] === e[0].uid; })) ends.push([nameOf(e[0]), hexFar(e[1], mapOf(x.map)) + ' away', 'world', e[0].uid]); });
  });
  peekLinks(body, 'On the way to', ends);
  body.appendChild(party ? el('p', 'hint', 'The party is here.') : libRow(gmBtn('Move the party here', 'btn ghost', function () { partyTo(x.uid); peekDirty = true; drawPeek(); })));
}
function hexForm(body, x, redraw, retitle) {
  body.appendChild(libSelect('Biome', [['', 'Not set']].concat(BIOMES.map(function (b) { return [b.id, b.name]; })), x.biome, function (v) { x.biome = v; libSave(); retitle(); }));
  body.appendChild(libField('Your notes', x.text, 2000, 3, function (v) { x.text = v; }));
  body.appendChild(sceneSelect(x.scene, function (v) { x.scene = v; peekDirty = true; }));
  body.appendChild(eventFold(x));
  body.appendChild(el('p', 'hint', 'Players only ever see the biome.'));
  body.appendChild(libRow(gmBtn('Make this a location', 'btn ghost', function () { hexToPlace(x); }), gmSureBtn('Clear', 'Clear this hexagon', function () { x.biome = x.text = x.scene = ''; x.events = []; peekDirty = true; libSave(); redraw(); })));
}
/* What was on the hexagon goes with the new location, and a path joins it to the nearest one. */
function hexToPlace(x) {
  var near = mapPlaces(x.map).sort(function (a, b) { return hexDist(a, x) - hexDist(b, x); })[0];
  var p = normPlace({ kind: 'place', map: x.map, q: x.q, r: x.r, biome: x.biome, text: x.text, events: x.events, areas: x.scene ? [{ name: 'Encounter', scene: x.scene }] : [], links: near ? [{ to: near.uid, text: '' }] : [], tied: true });
  if (LIB.world.length >= LIB_MAX.world) return;
  LIB.hexes = LIB.hexes.filter(function (o) { return o !== x; });
  if (LIB.map.party === x.uid) LIB.map.party = p.uid;
  peekStack.pop();
  libAdd('world', p);
  openWorld(p.uid, true);
}
