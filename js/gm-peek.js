/* The pop-up that shows a world entry, a combat or a story's scene over whatever the GM is looking at, so the page behind never moves.
   Opening something from inside it goes one deeper, and Back returns. It opens for reading; Edit shows the fields. */

var peekStack = []; /* {kind: 'world', 'scenes' (combats), 'steps' (a story's scenes), 'hexes' (land on the map) or 'maps', uid, edit, top}, the last one showing */
var peekFrom = null, peekDirty = false;

function peekNow() { return peekStack[peekStack.length - 1] || null; }
function peekFind(p) { if (p.uid === MAP_LIST.uid) return MAP_LIST; var t = p.kind === 'steps' ? taleOfStep(p.uid) : null; return p.kind === 'steps' ? t && stepIn(t, p.uid) : libFind(p.kind, p.uid); }
function peekTitle(p) { var x = peekFind(p); return !x ? '' : x === MAP_LIST ? 'Your maps' : p.kind === 'maps' ? mapName(x) : p.kind === 'world' ? nameOf(x) : p.kind === 'hexes' ? hexTitle(x) : p.kind === 'steps' ? stepLabel(taleOfStep(x.uid), x) : sceneName(x); }
function peekSub(p) { var x = peekFind(p); return x === MAP_LIST ? '' : p.kind === 'maps' ? mapSub(x) : p.kind === 'world' ? worldSub(x, true) : p.kind === 'hexes' ? hexSub(x) : p.kind === 'steps' ? stepSub(x) : combatSub(x); }
/* edit: true opens the fields straight away, for something new. */
function openPeek(kind, uid, edit) {
  if (!peekFind({ kind: kind, uid: uid })) return;
  var now = peekNow(), at = peekStack.findIndex(function (p) { return p.uid === uid; });
  if (now) now.top = $('peekBody').scrollTop; else peekFrom = document.activeElement;
  /* Going round in a circle returns to where it was already open. */
  if (at >= 0) peekStack.length = at + 1; else peekStack.push({ kind: kind, uid: uid, edit: !!edit, top: 0 });
  drawPeek();
  $('peekSheet').hidden = $('peekBack').hidden = false;
  $('peekDone').focus();
}
function closePeek() {
  if (!peekStack.length) return;
  peekStack = [];
  $('peekSheet').hidden = $('peekBack').hidden = true;
  peekRefresh();
  if (peekFrom && peekFrom.isConnected) peekFrom.focus({ preventScroll: true });
}
/* Draws the page behind again after an edit, without moving it. */
function peekRefresh() {
  if (!peekDirty) return;
  peekDirty = false;
  var spots = [document.scrollingElement].concat(Array.prototype.slice.call(document.querySelectorAll('.page:not([hidden])'))).map(function (n) { return [n, n.scrollTop]; });
  renderPlans();
  spots.forEach(function (s) { s[0].scrollTop = s[1]; });
}
/* Called when the library is drawn again: leaves anything that was deleted. */
function peekCheck() {
  var now = peekNow();
  if (!now) return;
  peekStack = peekStack.filter(function (p) { return peekFind(p); });
  if (!peekStack.length) { peekStack = [now]; closePeek(); } else if (peekNow() !== now) drawPeek();
}
function drawPeek() {
  var p = peekNow(), x = peekFind(p), body = $('peekBody'), back = peekStack[peekStack.length - 2];
  function title() { $('peekTitle').textContent = peekTitle(p); }
  function redraw() { var t = body.scrollTop; drawPeek(); body.scrollTop = t; }
  title();
  $('peekUp').hidden = !back;
  $('peekUp').textContent = back ? '\u2039 ' + peekTitle(back) : '';
  $('peekUp').setAttribute('aria-label', back ? 'Back to ' + peekTitle(back) : 'Back');
  /* Nothing can be changed while an adventure is being run. */
  if (runOn()) p.edit = false;
  $('peekEdit').textContent = p.edit ? 'Read' : 'Edit';
  $('peekEdit').hidden = x === MAP_LIST || runOn();
  $('peekSub').textContent = peekSub(p);
  body.innerHTML = '';
  if (p.edit) ({ world: worldForm, scenes: combatForm, steps: stepForm, hexes: hexForm, maps: mapForm })[p.kind](body, x, redraw, function () { peekDirty = true; title(); $('peekSub').textContent = peekSub(p); });
  else {
    ({ world: worldRead, scenes: combatRead, steps: stepRead, hexes: hexRead, maps: mapRead })[p.kind](body, x);
    if (!body.firstChild) body.appendChild(el('p', 'hint', runOn() ? 'Nothing written here.' : 'Nothing written yet. Tap Edit to add to it.'));
  }
  body.scrollTop = p.top;
}

/* ---- reading views. Only what has been filled in is shown. ---- */
function peekText(body, label, text, quiet) {
  if (!text.trim()) return;
  var box = el('div');
  if (label) box.appendChild(el('div', 'res-label', label));
  box.appendChild(el('p', 'scene-text' + (quiet ? ' quiet' : ''), text));
  body.appendChild(box);
}
/* A list of things to open: rows are [title, sub, kind, uid]. */
function peekLinks(body, label, rows) {
  if (!rows.length) return;
  var box = el('div', 'peek-links');
  box.appendChild(el('div', 'res-label', label));
  rows.forEach(function (r) { box.appendChild(playLine(r[0], r[1], gmBtn('Open', 'btn ghost', function () { openPeek(r[2], r[3]); }, 'Open ' + r[0]))); });
  body.appendChild(box);
}
function worldLinks(list) { return list.map(function (w) { return [nameOf(w), worldSub(w), 'world', w.uid]; }); }
function worldRead(body, x) {
  var place = x.kind === 'place', home = !place && placeOf(x.home), group = x.kind === 'person' && libFind('world', x.group), used;
  if (place) peekText(body, 'First sight, to read aloud', x.read);
  peekText(body, 'What they want', place ? '' : x.goal);
  peekText(body, x.kind === 'group' ? 'What gives them power over others' : 'What they know or can offer', place ? '' : x.lever);
  peekText(body, 'Your notes', x.text, true);
  if (place) {
    peekLinks(body, 'People here', worldLinks(peopleAt(x)));
    if (x.areas.length) {
      var rooms = el('div', 'peek-links');
      rooms.appendChild(el('div', 'res-label', 'Rooms and areas'));
      x.areas.forEach(function (a, i) {
        rooms.appendChild(planFold(a, 'read', (i + 1) + '. ' + (a.name || 'Unnamed'), function () { return ''; }, function (inner) {
          var s = libFind('scenes', a.scene);
          peekText(inner, 'Read aloud', a.read);
          peekText(inner, 'What is here', a.notes, true);
          peekText(inner, 'Ways out', a.exits, true);
          if (s && s.fight) peekLinks(inner, 'Combat', [[sceneName(s), combatSub(s), 'scenes', s.uid]]);
          if (runOn()) inner.appendChild(libRow(gmBtn('Put this on the Roller', 'btn ghost', function () { startArea(x, a); }, 'Put ' + (a.name || 'this area') + ' on the Roller')));
        }));
      });
      body.appendChild(rooms);
    }
    if (x.events.length > 1) { var ev = el('div'); ev.appendChild(el('div', 'res-label', 'What can happen here')); ev.appendChild(eventRoll(x)); body.appendChild(ev); }
    peekLinks(body, 'Routes', routesOf(x).map(function (r) { return [nameOf(r.place), routeText(x, r), 'world', r.place.uid]; }));
  }
  if (place) {
    var here = hexSame(partyHex(x.map), x);
    body.appendChild(placeMapRow(x));
    if (here) body.appendChild(el('p', 'hint', 'The party is here.'));
    body.appendChild(libRow(here ? null : gmBtn('Move the party here', 'btn ghost', function () { partyTo(x.uid); peekDirty = true; drawPeek(); }),
                            runOn() ? null : gmBtn(x.locked ? 'Unlock its position' : 'Lock its position', 'btn ghost', function () { x.locked = !x.locked; libSave(); renderMap(); drawPeek(); }, (x.locked ? 'Unlock ' : 'Lock ') + nameOf(x) + ' on the map')));
  }
  if (home) peekLinks(body, x.kind === 'group' ? 'Based at' : 'Found at', worldLinks([home]));
  if (group) peekLinks(body, 'Faction', worldLinks([group]));
  if (x.kind === 'group') {
    peekLinks(body, 'Members', worldLinks(worldOf('person').filter(function (w) { return w.group === x.uid; })));
    if (x.clocks.length) { var c = el('div'); c.appendChild(el('div', 'res-label', 'Clocks')); x.clocks.forEach(function (k) { c.appendChild(clockView(k)); }); body.appendChild(c); }
  }
  used = LIB.tales.filter(function (t) { return taleWorld(t).indexOf(x) >= 0; });
  if (used.length && body.firstChild) body.appendChild(el('p', 'hint', 'Used in: ' + used.map(function (t) { return t.name || 'Untitled'; }).join(', ') + '.'));
}
function combatRead(body, x) {
  var used = combatUses(x);
  peekText(body, 'Read aloud', x.read);
  if (x.foes.length) {
    var box = el('div', 'peek-links');
    box.appendChild(el('div', 'res-label', 'Who is fighting'));
    x.foes.forEach(function (f) { var c = libFind('foes', f.id); if (c) box.appendChild(playLine(f.n + ' \u00D7 ' + (c.name || 'Unnamed') + (f.late ? ' (arrives later)' : ''), foeLine(c))); });
    body.appendChild(box);
  }
  peekText(body, 'The ground', x.ground);
  peekText(body, 'How they fight', x.tactics);
  peekText(body, 'How it ends', x.ending);
  peekText(body, 'Reward', x.reward);
  peekText(body, 'Other notes', x.notes, true);
  if (used.length) body.appendChild(el('p', 'hint', 'Used in: ' + used.join(', ') + '.'));
  if (x.foes.length) body.appendChild(libRow(gmBtn('Put on the Roller', 'btn', function () { startScene(x); })));
}

/* ---- the short rows on the Plans page that open it ---- */
function peekRow(kind, x, title, sub, tone) {
  var li = el('li', 'item shop lib-card peek-row'), head = el('button', 'i-head');
  head.type = 'button';
  head.setAttribute('aria-haspopup', 'dialog');
  head.appendChild(el('span', 'i-name', title));
  head.appendChild(el('span', 'i-desc', sub));
  head.addEventListener('click', function () { openPeek(kind, x.uid); });
  li.style.setProperty('--tone', 'var(--' + tone + ')');
  li.appendChild(head);
  return li;
}

$('peekUp').addEventListener('click', function () { peekStack.pop(); drawPeek(); });
$('peekEdit').addEventListener('click', function () { var p = peekNow(); p.edit = !p.edit; p.top = 0; drawPeek(); });
$('peekDone').addEventListener('click', closePeek);
$('peekBack').addEventListener('click', closePeek);
$('peekSheet').addEventListener('input', function () { peekDirty = true; });
$('peekSheet').addEventListener('change', function () { peekDirty = true; });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && peekStack.length) closePeek(); });
window.addEventListener('hashchange', closePeek);
