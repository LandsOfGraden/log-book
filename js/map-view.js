/* The map as players see it: the GM's side that sends it, and the player's pop-up.
   Sent: biomes, locations that are not hidden, the paths between them and where the party is. Never notes, events, encounters or the words on a route. */

var MAP_SENT = 7000;
var viewSize = 24, viewNow = null, viewPick = null, viewText = '';

/* ---- the GM's side ---- */
/* The land as one row of letters for each row of hexagons, cut to what is near the locations. null when the map is not shown. */
function mapOut() {
  if (!GM.mapOn) return null;
  var on = mapOf(GM.mapUid), routes = mapRoutes(true, on.uid), spots = mapPlaces(on.uid).filter(function (p) { return !p.secret; }), party = partyHex(on.uid), list = spots.concat(party || []), out, b;
  routes.forEach(function (r) { list = list.concat(r.path); });
  for (var room = 6; room >= 0; room -= 3) {
    b = hexBounds(list, 1, 0, 0, room);
    out = { id: GM.mapOn, name: mapName(on), km: on.km, unit: on.unit, r0: b.r0, c0: b.c0, land: [], spots: spots.slice(0, 80).map(function (p) { return [nameOf(p).slice(0, 40), p.q, p.r, p.type === 'hub' ? 1 : 0, p.biome]; }),
            roads: routes.slice(0, 80).map(function (r) { return [spots.indexOf(r.a), spots.indexOf(r.b), r.path.map(function (h) { return h.q + '_' + h.r; }).join(' ')]; }), party: party ? [party.q, party.r] : null };
    for (var r = b.r0; r <= b.r1; r++) {
      var line = '';
      for (var c = b.c0; c <= b.c1; c++) { var h = { q: c - Math.floor(r / 2), r: r }, x = hexRecord(h, on.uid), hid = placeAt(h, null, on.uid), i = BIOMES.findIndex(function (o) { return o.id === (hid ? hid.biome : x ? x.biome : ''); }); line += i < 0 ? '.' : String.fromCharCode(97 + i); }
      out.land.push(line);
    }
    if (JSON.stringify(out).length < MAP_SENT) return out;
  }
  return out;
}

/* ---- the player's side ---- */
function normMapView(d) {
  if (!d || typeof d !== 'object') return null;
  function spot(q, r) { return { q: gmInt(q, -HEX_LIMIT * 2, HEX_LIMIT * 2, 0), r: gmInt(r, -HEX_LIMIT * 2, HEX_LIMIT * 2, 0) }; }
  function list(v, n) { return (Array.isArray(v) ? v : []).filter(Array.isArray).slice(0, n); }
  var out = { id: gmText(d.id, 40), name: gmText(d.name, 40), km: gmInt(d.km, 1, 1000, HEX_KM), unit: planPick(MAP_UNITS, d.unit), r0: gmInt(d.r0, -200, 200, 0), c0: gmInt(d.c0, -200, 200, 0), land: (Array.isArray(d.land) ? d.land : []).slice(0, 200).map(function (l) { return gmText(l, 300); }),
              spots: list(d.spots, 80).map(function (s) { var h = spot(s[1], s[2]); return { name: gmText(s[0], 40), q: h.q, r: h.r, hub: s[3] === 1, biome: biomeOf(s[4]) ? s[4] : '' }; }), party: Array.isArray(d.party) ? spot(d.party[0], d.party[1]) : null };
  out.roads = list(d.roads, 80).map(function (r) {
    return { a: out.spots[r[0]], b: out.spots[r[1]], path: gmText(r[2], 2000).split(' ').map(function (t) { var m = /^(-?\d+)_(-?\d+)$/.exec(t); return m ? spot(m[1], m[2]) : null; }).filter(Boolean) };
  }).filter(function (r) { return r.a && r.b && r.path.length > 1; });
  return out;
}
function myMap() { return sesPlaying() ? SES.fight.map : null; }
function viewBiome(v, h) { var s = v.spots.find(function (o) { return hexSame(o, h); }), line = v.land[h.r - v.r0] || '', b = BIOMES[line.charCodeAt(hexCol(h) - v.c0) - 97]; return s && s.biome ? s.biome : b ? b.id : ''; }
/* What a tapped hexagon is, and how far things are from it. */
function viewSay(v, h) {
  var s = v.spots.find(function (o) { return hexSame(o, h); }), out = [s ? s.name + (s.biome ? ' (' + biomeName(s.biome).toLowerCase() + ')' : '') : biomeName(viewBiome(v, h))];
  if (hexSame(v.party, h)) out.push('You are here.');
  else if (v.party) out.push(hexFar(hexDist(v.party, h), v) + ' from you in a straight line.');
  return out.join('. ').replace(/\.\. /g, '. ');
}
function renderView() {
  var v = myMap(), host = $('viewMap'), size = viewSize, list, m;
  if (!v || $('mapSheet').hidden) return;
  list = v.spots.concat(v.party || []);
  v.roads.forEach(function (r) { list = list.concat(r.path); });
  m = hexSheet(hexBounds(list, size, host.clientWidth, host.clientHeight, 2), size);
  m.shown = true;
  hexGrid(m, function (h) { return viewBiome(v, h); });
  hexRoads(m, v.roads.map(function (r) { return r.path; }));
  v.spots.slice().sort(function (a, b) { return b.r - a.r; }).forEach(function (s) { var g = hexSpot(m, s); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', s.name); });
  if (v.party) hexParty(m, v.party);
  if (viewPick) m.move(hexEl('polygon', { points: m.shape, 'class': 'hx-pick' }, m.roads), viewPick);
  hexShow(host, m, viewNow, v.party ? [v.party] : v.spots);
  viewNow = m;
  $('mapTitle').textContent = v.name || 'Map';
  $('viewSay').textContent = viewPick ? viewSay(v, viewPick) : 'Each hexagon is about ' + v.km + ' ' + v.unit + '. Tap one to see what it is.';
  $('viewLess').disabled = viewSize <= HEX_SMALL;
  $('viewMore').disabled = viewSize >= HEX_BIG;
  $('viewRoads').innerHTML = '';
  v.roads.forEach(function (r) { $('viewRoads').appendChild(playLine(r.a.name + ' to ' + r.b.name, hexFar(r.path.length - 1, v))); });
}
function openView() { $('mapSheet').hidden = $('mapBack').hidden = false; viewNow = viewPick = null; renderView(); $('mapDone').focus({ preventScroll: true }); }
function closeView() { $('mapSheet').hidden = $('mapBack').hidden = true; }
/* Called with every update from the GM. A map opens by itself the first time it is shown. */
function mapArrives() {
  var v = myMap(), text = JSON.stringify(v);
  $('sesMap').hidden = !v;
  if (!v) { SES.mapAt = ''; viewText = ''; closeView(); return; }
  if (text !== viewText) { viewText = text; renderView(); }
  if (SES.mapAt !== v.id) { SES.mapAt = v.id; if (!$('mapSheet').hidden) openView(); buzz(60); if (!sheetOpen()) openView(); }
}
function viewTap(t) { var g = t.closest && t.closest('[data-hex]'); if (g) { viewPick = hexFrom(g.getAttribute('data-hex')); renderView(); } }
$('viewMap').addEventListener('click', function (e) { viewTap(e.target); });
$('viewMap').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); viewTap(e.target); } });
$('sesMap').addEventListener('click', openView);
['mapDone', 'mapBack'].forEach(function (id) { $(id).addEventListener('click', closeView); });
function viewZoom(n) { viewSize = hexSize(n); renderView(); }
$('viewLess').addEventListener('click', function () { viewZoom(viewSize / HEX_STEP); });
$('viewMore').addEventListener('click', function () { viewZoom(viewSize * HEX_STEP); });
hexZooms($('viewMap'), function () { return viewNow; }, viewZoom);
window.addEventListener('resize', renderView);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('mapSheet').hidden) closeView(); });
