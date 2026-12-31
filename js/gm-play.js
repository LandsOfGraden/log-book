/* What the GM needs from a plan while playing it: the panel on the Main page for each story set to Being played. */

/* Puts a room on the Roller page, with its encounter's creatures, ready to show players. */
function startArea(p, a) {
  var s = libFind('scenes', a.scene);
  startScene({ uid: a.uid, name: a.name || nameOf(p), read: a.read || (s ? s.read : ''), foes: s ? s.foes : [],
               notes: [a.notes, a.exits ? 'Ways out: ' + a.exits : '', s ? sceneNotes(s) : ''].filter(Boolean).join('\n\n') });
}
function playLine(title, sub, btn) {
  var row = el('div', 'play-line'), words = el('div', 'clock-words');
  words.appendChild(el('b', null, title));
  if (sub) words.appendChild(el('span', 'hint', sub));
  row.appendChild(words);
  if (btn) row.appendChild(btn);
  return row;
}
function playHead(box, text) { return box.appendChild(el('div', 'res-label', text)); }
/* A tick that stays in the list: a ticked line is dimmed, never hidden, so a mis-tap can be undone. */
function playTick(row, label, on, change) {
  var tick = planTick('', on, function (v) { change(v); row.classList.toggle('ticked', v); });
  tick.firstChild.setAttribute('aria-label', label);
  row.classList.toggle('ticked', on);
  row.appendChild(tick);
}
function playPlace(box, x, again) {
  var here = placeOf(x.at) || placeOf(x.place), pick = worldSelect('The party is at', 'place', here ? here.uid : '', function (v) { x.at = v; partyTo(v); again(); });
  if (pick) { box.appendChild(pick); box.appendChild(libRow(gmBtn('Open the map', 'btn ghost', openMap))); }
  var road = landFrom(LIB.map.party);
  if (road) road = hexHeld(road, road.map);
  else if (here && here.inside) box.appendChild(libRow(gmBtn('Go to ' + mapName(mapOf(here.inside)), 'btn ghost', function () { visitMap(here.inside); })));
  if (road) box.appendChild(playLine('On the road: ' + hexTitle(road), hexSub(road), gmBtn('Open', 'btn ghost', function () { openPeek('hexes', road.uid); }, 'Open the hexagon the party is in')));
  if (!here) return;
  if (here.read) {
    box.appendChild(el('p', 'scene-text', here.read));
    box.appendChild(libRow(gmBtn('Put this on the Roller', 'btn ghost', function () { startArea(here, { uid: here.uid, name: here.name, read: here.read, notes: here.text, exits: '', scene: '' }); }, 'Put ' + nameOf(here) + ' on the Roller')));
  }
  var people = peopleAt(here), routes = routesOf(here);
  if (people.length) { playHead(box, 'People here'); people.forEach(function (w) { box.appendChild(playLine(nameOf(w), [kindName(STANCES, w.stance === '' ? '-' : w.stance), w.goal ? 'Wants: ' + w.goal : ''].filter(Boolean).join(' \u00B7 '), gmBtn('Open', 'btn ghost', function () { openWorld(w.uid); }, 'Open ' + nameOf(w)))); }); }
  if (here.areas.length) { playHead(box, 'Rooms and areas'); here.areas.forEach(function (a, i) { box.appendChild(playLine((i + 1) + '. ' + (a.name || 'Unnamed'), a.exits ? 'Ways out: ' + a.exits : '', gmBtn('Enter', 'btn ghost', function () { startArea(here, a); }, 'Enter ' + (a.name || 'this area')))); }); }
  if (here.events.length > 1) box.appendChild(eventRoll(here));
  if (routes.length) { playHead(box, 'Routes'); routes.forEach(function (r) { box.appendChild(playLine(nameOf(r.place), routeText(here, r), gmBtn('Go', 'btn ghost', function () { x.at = r.place.uid; partyTo(x.at); again(); }, 'Go to ' + nameOf(r.place)))); }); }
}
function playCard(x) {
  var box = el('div', 'res play');
  function fill() {
    var clocks = taleClocks(x), clues = [], sceneHead, clueHead;
    function count() {
      if (sceneHead) sceneHead.textContent = 'Scenes: ' + stepsDone(x);
      if (clueHead) clueHead.textContent = 'Clues: ' + clues.filter(function (r) { return r[1].found; }).length + ' of ' + clues.length + ' found';
    }
    box.innerHTML = '';
    box.appendChild(el('h3', null, x.name || 'Untitled'));
    if (x.stakes) box.appendChild(el('p', 'hint', 'If they do nothing: ' + x.stakes));
    flowPlay(box, x, fill);
    playPlace(box, x, fill);
    if (playSteps(x).length) sceneHead = playHead(box, '');
    playSteps(x).forEach(function (s) {
      var scene = libFind('scenes', s.scene), where = placeOf(s.place), row = el('div', 'play-line');
      var words = el('div', 'clock-words');
      playTick(row, 'Scene done: ' + s.text, s.done, function (v) { s.done = v; count(); planLists(); });
      words.appendChild(el('span', null, s.text || (scene ? sceneName(scene) : 'Nothing written yet')));
      if (s.kind || where) words.appendChild(el('span', 'hint', [s.kind ? kindName(STEP_KINDS, s.kind) : '', where ? nameOf(where) : ''].filter(Boolean).join(' \u00B7 ')));
      if (scene && scene.fight) words.appendChild(el('span', 'hint', combatSub(scene)));
      row.appendChild(words);
      if (scene) row.appendChild(gmBtn('Start', 'btn', function () { startScene(scene); }, 'Start ' + (scene.name || 'this encounter')));
      box.appendChild(row);
    });
    x.secrets.forEach(function (s) { s.clues.forEach(function (c) { if (c.text.trim()) clues.push([s, c]); }); });
    if (clues.length) clueHead = playHead(box, '');
    clues.forEach(function (r) {
      var where = placeOf(r[1].place), row = el('div', 'play-line'), words = el('div', 'clock-words');
      playTick(row, 'Clue found: ' + r[1].text, r[1].found, function (v) { r[1].found = v; count(); planLists(); });
      words.appendChild(el('span', null, r[1].text));
      words.appendChild(el('span', 'hint', [r[0].text, where ? 'At ' + nameOf(where) : ''].filter(Boolean).join(' \u00B7 ')));
      row.appendChild(words);
      box.appendChild(row);
    });
    count();
    if (clocks.length) playHead(box, 'Clocks');
    clocks.forEach(function (r) { box.appendChild(clockView(r.clock, r.owner === x ? null : r.owner)); });
  }
  fill();
  return box;
}
function renderPlay() {
  var list = LIB.tales.filter(function (t) { return t.state === 'running'; }), host = $('playList');
  $('playPanel').hidden = !list.length;
  host.innerHTML = '';
  list.forEach(function (x) { host.appendChild(playCard(x)); });
}
