/* The GM's maps, kept inside each other like folders. LIB.maps holds {uid, name, up: the map it is inside ('' at the top), km and unit: how far one hexagon is}.
   'main' is the first map and always exists. Each location and hexagon says which map it is on (map), and a location can lead to another map (inside).
   LIB.map is {now: the map on screen, party}. The drawing is in js/gm-map.js. */

var MAP_LIST = { uid: 'all-maps' }; /* stands for the list of every map in the pop-up */

function normOneMap(d) { return { uid: libUid(d), name: gmText(d.name, 40), up: gmText(d.up, 40), km: gmInt(d.km, 1, 1000, HEX_KM), unit: planPick(MAP_UNITS, d.unit) }; }
/* Puts right anything that points to a map that is not there. L: a library. old: how the single map of older versions was saved. */
function mapsCheck(L, old) {
  var main = L.maps.find(function (m) { return m.uid === 'main'; });
  if (!main) { main = normOneMap({ uid: 'main', name: 'World map', km: old && old.km }); L.maps.unshift(main); }
  function has(uid) { return L.maps.some(function (m) { return m.uid === uid; }); }
  main.up = '';
  L.maps.forEach(function (m) {
    var seen = [m.uid], at = m;
    if (!has(m.up)) m.up = '';
    while (at && at.up) { if (seen.indexOf(at.up) >= 0) { m.up = ''; break; } seen.push(at.up); at = L.maps.find(function (o) { return o.uid === at.up; }); }
  });
  L.world.forEach(function (p) { if (!has(p.map)) { p.map = 'main'; p.q = p.r = null; } if (!has(p.inside) || p.inside === p.map) p.inside = ''; });
  L.hexes = L.hexes.filter(function (h) { return has(h.map); });
  if (!has(L.map.now)) L.map.now = 'main';
  return L;
}
function mapOf(uid) { return libFind('maps', uid) || LIB.maps[0]; }
function mapHere() { return mapOf(LIB.map.now); }
function mapName(m) { return m.name || 'Unnamed map'; }
function mapsIn(uid) { return LIB.maps.filter(function (m) { return m.up === uid; }); }
/* The maps this one is inside, from the top down, then itself. */
function mapWay(m) { var out = [m]; while (out[0].up) out.unshift(mapOf(out[0].up)); return out; }
/* Every map in folder order: [map, how deep]. */
function mapTree(up, deep) { return mapsIn(up || '').reduce(function (out, m) { return out.concat([[m, deep || 0]], mapTree(m.uid, (deep || 0) + 1)); }, []); }
function mapChoices(but) { return mapTree().filter(function (r) { return !but || !but(r[0]); }).map(function (r) { return [r[0].uid, new Array(r[1] + 1).join('\u2014 ') + mapName(r[0])]; }); }
function hexScale(m) { return m.km + ' ' + m.unit + ' a hexagon'; }
function mapSub(m) {
  var n = mapPlaces(m.uid).length, k = mapsIn(m.uid).length, party = partyWhere();
  return [n + (n === 1 ? ' location' : ' locations'), k ? k + (k === 1 ? ' map inside' : ' maps inside') : '', hexScale(m), party && party.map === m.uid ? 'the party is here' : ''].filter(Boolean).join(' \u00B7 ');
}
/* Shows a map, whatever is on screen. */
function visitMap(uid) {
  LIB.map.now = mapOf(uid).uid;
  mapNow = null;
  libSave();
  closePeek();
  if (runOn() && runTale()) { runPart = 'place'; renderRun(); }
  openMap();
  renderMap();
}
/* from: the location that leads to it, if any. Something you can walk into is measured in metres. */
function mapNew(up, from) {
  var m = normOneMap({ name: from ? nameOf(from).slice(0, 40) : '', up: up, km: 10, unit: from ? 'm' : up ? mapOf(up).unit : 'km' });
  if (LIB.maps.length >= LIB_MAX.maps) return null;
  LIB.maps.push(m);
  if (from) from.inside = m.uid;
  peekDirty = true;
  libSave();
  return m;
}
/* Its painted land goes. Its locations, and the maps inside it, move to the map it was in. */
function mapRemove(m) {
  var to = m.up || 'main', party = landFrom(LIB.map.party);
  if (m.uid === 'main') return;
  LIB.maps = LIB.maps.filter(function (o) { return o !== m; });
  LIB.maps.forEach(function (o) { if (o.up === m.uid) o.up = m.up; });
  LIB.world.forEach(function (p) { if (p.map === m.uid) { p.map = to; p.q = p.r = null; } });
  if (party && party.map === m.uid) LIB.map.party = '';
  if (LIB.map.now === m.uid) { LIB.map.now = to; mapNow = null; }
  mapsCheck(LIB);
  if (GM.mapUid === m.uid) { GM.mapOn = GM.mapUid = ''; gmChanged(); }
  libSave();
  renderLib();
}

/* ---- where you are, above the map ---- */
function renderTrail() {
  var host = $('mapTrail'), way = mapWay(mapHere());
  host.innerHTML = '';
  way.forEach(function (m, i) {
    if (i) host.appendChild(el('span', 'crumb-gap', '\u203A'));
    if (i === way.length - 1) { var b = el('b', 'crumb', mapName(m)); b.setAttribute('aria-current', 'page'); host.appendChild(b); }
    else host.appendChild(gmBtn(mapName(m), 'crumb', function () { LIB.map.now = m.uid; mapNow = null; libSave(); renderMap(); }, 'Go up to ' + mapName(m)));
  });
  host.appendChild(gmBtn(LIB.maps.length > 1 ? 'All maps (' + LIB.maps.length + ')' : 'Add a map', 'crumb all', function () { openPeek('maps', MAP_LIST.uid); }));
}

/* ---- the pop-up ---- */
function mapListRead(body) {
  var list = el('div', 'map-tree');
  body.appendChild(el('p', 'hint', 'Maps can hold other maps, as deep as you like: a world, a valley in it, a cave in the valley.'));
  mapTree().forEach(function (r) {
    var m = r[0], row = playLine(mapName(m), mapSub(m), gmBtn('Show', 'btn ghost', function () { visitMap(m.uid); }, 'Show ' + mapName(m)));
    row.style.setProperty('--deep', Math.min(r[1], 6));
    if (r[1]) row.classList.add('inner');
    if (!runOn()) row.appendChild(gmBtn('Edit', 'btn ghost', function () { openPeek('maps', m.uid, true); }, 'Edit ' + mapName(m)));
    list.appendChild(row);
  });
  body.appendChild(list);
  if (!runOn()) body.appendChild(libRow(gmBtn('New map', 'btn', function () { var m = mapNew(''); if (m) openPeek('maps', m.uid, true); })));
}
function mapRead(body, m) {
  if (m === MAP_LIST) { mapListRead(body); return; }
  peekLinks(body, 'Reached from', worldLinks(worldOf('place').filter(function (p) { return p.inside === m.uid; })));
  peekLinks(body, 'Maps inside', mapsIn(m.uid).map(function (o) { return [mapName(o), mapSub(o), 'maps', o.uid]; }));
  peekLinks(body, 'Locations', worldLinks(mapPlaces(m.uid)));
  body.appendChild(libRow(gmBtn('Show this map', 'btn', function () { visitMap(m.uid); }), runOn() ? null : mapNewBtn(m)));
}
function mapNewBtn(m) { return gmBtn('New map inside', 'btn ghost', function () { var x = mapNew(m.uid); if (x) openPeek('maps', x.uid, true); }); }
function mapForm(body, m, redraw, retitle) {
  function inside(o) { return mapWay(o).indexOf(m) >= 0; }
  body.appendChild(libField('Name', m.name, 40, 0, function (v) { m.name = v; retitle(); renderTrail(); }));
  if (m.uid !== 'main') body.appendChild(libSelect('Inside', [['', 'Nothing, keep it at the top']].concat(mapChoices(inside)), m.up, function (v) { m.up = v; libSave(); retitle(); renderTrail(); }));
  var far = libField('Each hexagon is about', String(m.km), 4, 0, function (v) { var n = gmInt(v.trim(), 1, 1000, null); if (n) { m.km = n; retitle(); } });
  far.querySelector('input').inputMode = 'numeric';
  body.appendChild(planTwo(far, libSelect('Measured in', MAP_UNITS, m.unit, function (v) { m.unit = v; libSave(); retitle(); })));
  body.appendChild(libRow(gmBtn('Show this map', 'btn', function () { visitMap(m.uid); }), runOn() ? null : mapNewBtn(m)));
  if (m.uid === 'main') return;
  body.appendChild(el('p', 'hint', 'If you delete this map, its painted land goes. Its locations, and any maps inside it, move to ' + mapName(mapOf(m.up || 'main')) + '.'));
  body.appendChild(libRow(gmSureBtn('Delete map', 'Delete ' + mapName(m), function () { mapRemove(m); })));
}
/* In a location's pop-up: the map it leads to, or a way to make one. */
function placeMapRow(p) {
  var m = p.inside && libFind('maps', p.inside);
  return libRow(m ? gmBtn('Go to ' + mapName(m), 'btn', function () { visitMap(m.uid); }) : runOn() ? null : gmBtn('Make a map inside', 'btn ghost', function () { var x = mapNew(p.map, p); if (x) visitMap(x.uid); }, 'Make a map inside ' + nameOf(p)),
                LIB.maps.length > 1 && p.map !== LIB.map.now ? gmBtn('Show on ' + mapName(mapOf(p.map)), 'btn ghost', function () { visitMap(p.map); }) : null);
}
/* In a location's fields: which map it is on, and where it leads. */
function placeMapFields(p, redraw) {
  if (LIB.maps.length < 2) return null;
  return planTwo(libSelect('On the map', mapChoices(function (m) { return m.uid === p.inside; }), p.map, function (v) { p.map = v; p.q = p.r = null; libSave(); renderMap(); redraw(); }),
                 libSelect('Leads to the map', [['', 'None']].concat(mapChoices(function (m) { return m.uid === p.map; })), p.inside, function (v) { p.inside = v; libSave(); renderMap(); redraw(); }));
}
