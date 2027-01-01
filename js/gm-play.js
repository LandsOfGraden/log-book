/* Running an adventure: the Run half of the Plans page, and the ways into it from the Main and Roller pages. */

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
  var here = placeOf(x.at) || placeOf(x.place), pick = worldSelect('The party is at', 'place', here ? here.uid : '', function (v) { if (v) partyTo(v); again(); });
  if (pick) box.appendChild(pick);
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
  if (routes.length) { playHead(box, 'Routes'); routes.forEach(function (r) { box.appendChild(playLine(nameOf(r.place), routeText(here, r), gmBtn('Go', 'btn ghost', function () { partyTo(r.place.uid); again(); }, 'Go to ' + nameOf(r.place)))); }); }
}

/* ---- building or running ----
   The Plans page does one or the other, and the switch at its top chooses. Running only reads the plan and keeps its progress: nothing
   written can be changed by accident, and locations stay where they are on the map. GM.planRun is the switch, GM.run the story. */
var RUN_PARTS = [['now', 'Now'], ['place', 'Place'], ['clues', 'Clues'], ['scenes', 'Scenes']];
var runPart = 'now';
function runOn() { return GM.planRun; }
function runTale() { var t = libFind('tales', GM.run); return t && t.state === 'running' ? t : null; }
function taleName(x) { return x.name || (x.one ? 'Untitled one-off' : 'Untitled adventure'); }
function setRun(on) {
  var open = LIB.tales.filter(function (t) { return t.state === 'running'; });
  if (on && !runTale() && open.length === 1) GM.run = open[0].uid;
  GM.planRun = on;
  mapTool = '';
  gmChanged();
  renderPlans();
  runTop();
}
function runTop() { $('page-gm-plans').scrollTop = 0; if (!deskOn && !document.body.classList.contains('split')) window.scrollTo(0, 0); }
function startRun(x) {
  x.state = 'running';
  GM.run = x.uid;
  runPart = 'now';
  if (placeOf(x.at)) { if (!partyWhere()) partyTo(x.at); } else if (placeOf(x.place)) partyTo(x.place);
  libSave();
  setRun(true);
}
/* A story whose scenes were never linked is played in the order they are listed. */
function runStarts(x) { var list = flowStarts(x); return list.length ? list : playSteps(x).slice(0, 1); }
function runNext(x, now) {
  var list = stepNext(x, now), left;
  if (list.length || now.kind === 'end') return list;
  left = x.steps.slice(x.steps.indexOf(now) + 1).find(function (s) { return !s.done && s.kind !== 'end' && (!stepLinked(x, s) || !stepLinked(x, now)); });
  return left ? [{ step: left, link: { text: 'Next in your list' } }] : [];
}
function runGo(x, s) { flowGo(x, s); runPart = 'now'; renderRun(); runTop(); var n = document.querySelector('#runBody .flow-now'); if (n) n.focus({ preventScroll: true }); }

function runClue(box, r, count) {
  var where = placeOf(r[1].place), row = el('div', 'play-line'), words = el('div', 'clock-words');
  playTick(row, 'Clue found: ' + r[1].text, r[1].found, function (v) { r[1].found = v; if (count) count(); });
  words.appendChild(el('span', null, r[1].text));
  words.appendChild(el('span', 'hint', [r[0].text ? 'Points to: ' + r[0].text : '', where ? 'At ' + nameOf(where) : ''].filter(Boolean).join(' \u00B7 ')));
  row.appendChild(words);
  box.appendChild(row);
}
function runClues(x) {
  var out = [];
  x.secrets.forEach(function (s) { s.clues.forEach(function (c) { if (c.text.trim()) out.push([s, c]); }); });
  return out;
}
function runNow(box, x) {
  var now = flowNow(x), nexts = now ? runNext(x, now) : [], scene = now && libFind('scenes', now.scene), to = now && placeOf(now.place), at = placeOf(x.at) || placeOf(x.place), head, near, on;
  function rows(label, list, word) {
    playHead(box, label);
    list.forEach(function (r) { box.appendChild(playLine(stepLabel(x, r.step), [r.link ? r.link.text : '', stepSub(r.step)].filter(Boolean).join(' \u00B7 '), gmBtn(word, 'btn', function () { runGo(x, r.step); }, word + ': ' + stepLabel(x, r.step)))); });
  }
  if (!now) {
    if (x.hook) { playHead(box, 'The hook'); box.appendChild(el('p', 'scene-text', x.hook)); }
    if (x.stakes) { playHead(box, 'If the players do nothing'); box.appendChild(el('p', 'scene-text quiet', x.stakes)); }
    if (x.steps.length) rows('Start with', runStarts(x).map(function (s) { return { step: s }; }), 'Begin');
    else box.appendChild(el('p', 'hint', 'This adventure has no scenes yet. Switch to Build to add some, or use Place to run it from the map.'));
    return;
  }
  head = el('div', 'flow-now');
  head.tabIndex = -1;
  head.appendChild(el('div', 'res-label', now.kind === 'end' ? 'How it ends' : 'Happening now'));
  head.appendChild(el('b', null, stepLabel(x, now)));
  if (stepSub(now)) head.appendChild(el('span', 'hint', stepSub(now)));
  if (now.text.trim() && now.text.trim() !== stepName(now)) head.appendChild(el('p', 'scene-text', now.text));
  on = scene && GM.scenes.some(function (s) { return s.from === scene.uid; });
  head.appendChild(libRow(scene ? gmBtn(on ? 'Back to it on the Roller' : scene.fight ? 'Start combat' : 'Start encounter', 'btn', function () { if (on) goTo('gm-roller'); else startScene(scene); }) : null,
    to && to !== at ? gmBtn('Move the party to ' + nameOf(to), 'btn ghost', function () { partyTo(to.uid); renderRun(); }) : null,
    now.kind === 'end' ? gmBtn('Finish the adventure', 'btn', function () { runDone(x); }) : null,
    gmBtn('Undo', 'btn ghost', function () { flowBack(x); renderRun(); }, 'Undo: go back to the scene before')));
  box.appendChild(head);
  if (nexts.length) rows(nexts.length > 1 ? 'What\u2019s next: the players choose' : 'What\u2019s next', nexts, 'Go');
  else if (now.kind !== 'end') box.appendChild(el('p', 'hint', 'Nothing comes after this scene. Pick another under Scenes, or finish the adventure below.'));
  near = runClues(x).filter(function (r) { return r[1].place && r[1].place === (to || at || {}).uid; });
  if (near.length) { playHead(box, 'Clues to find here'); near.forEach(function (r) { runClue(box, r); }); }
}
function runScenes(box, x) {
  var now = flowNow(x);
  if (x.steps.some(function (s) { return stepLinked(x, s); })) { box.appendChild(el('p', 'hint', 'Tap a scene to read it, or to play it now.')); box.appendChild(flowChart(x)); }
  playHead(box, 'All scenes: ' + stepsDone(x));
  x.steps.forEach(function (s) {
    var row = el('div', 'play-line'), words = el('div', 'clock-words');
    playTick(row, 'Scene done: ' + stepName(s), s.done, function (v) { s.done = v; renderRun(); });
    words.appendChild(el('span', null, stepLabel(x, s)));
    words.appendChild(el('span', 'hint', [s === now ? 'Happening now' : '', stepSub(s)].filter(Boolean).join(' \u00B7 ')));
    row.appendChild(words);
    row.appendChild(gmBtn('Open', 'btn ghost', function () { openStep(s.uid); }, 'Open ' + stepLabel(x, s)));
    box.appendChild(row);
  });
  if (!x.steps.length) box.appendChild(el('p', 'hint', 'No scenes yet. Switch to Build to add some.'));
}
function runDone(x) { x.state = 'done'; libSave(); GM.run = ''; setRun(false); }
/* Puts the progress back to the start. What was written stays. */
function runAgain(x) {
  x.trail = [];
  x.at = '';
  x.steps.forEach(function (s) { s.done = false; });
  x.secrets.forEach(function (s) { s.clues.forEach(function (c) { c.found = false; }); });
  x.clocks.forEach(function (c) { c.filled = 0; });
  startRun(x);
}
function runMore(x) {
  return planFold(x, 'run', 'Notes and options', function () { return ''; }, function (body) {
    if (flowNow(x)) peekText(body, 'The hook', x.hook, true);
    if (flowNow(x)) peekText(body, 'If the players do nothing', x.stakes, true);
    peekText(body, 'Your notes', x.notes, true);
    body.appendChild(libRow(gmBtn('Run a different one', 'btn ghost', function () { GM.run = ''; gmChanged(); renderPlans(); runTop(); }),
      gmSureBtn('Start over', 'Start over: clears ticked scenes, found clues and this story\u2019s clocks', function () { runAgain(x); }),
      gmSureBtn('Finish', 'Finish ' + taleName(x), function () { runDone(x); })));
    body.appendChild(el('p', 'hint', 'Start over clears your progress, never what you wrote.'));
  });
}
/* Which story to run, when none is chosen. Those already begun come first. */
function runPick(box) {
  var order = { running: 0, ready: 1, idea: 2, done: 3 };
  if (!LIB.tales.length) { box.appendChild(el('p', 'hint', 'You have no adventures yet. Switch to Build to make one.')); return; }
  LIB.tales.slice().sort(function (a, b) { return order[a.state] - order[b.state]; }).forEach(function (x) {
    box.appendChild(playLine(taleName(x), kindName(TALE_STATES, x.state) + (x.state === 'running' ? ' \u00B7 Scenes: ' + stepsDone(x) : ''), gmBtn(x.state === 'running' ? 'Continue' : 'Run', 'btn', function () { startRun(x); }, 'Run ' + taleName(x))));
  });
}
function renderRun() {
  var x = runTale(), on = runOn(), body = $('runBody'), where, clues, clocks = on && x && runPart === 'now' && allClocks().length > 0;
  renderRunLinks();
  if (!on) return;
  body.innerHTML = '';
  $('runTitle').textContent = x ? taleName(x) : 'Choose an adventure';
  where = x && (placeOf(x.at) || placeOf(x.place));
  $('runSub').textContent = !x ? 'Running reads your plan and keeps track of progress. Nothing you wrote can change here.' : ['Scenes: ' + stepsDone(x), where ? 'Party at ' + nameOf(where) : ''].filter(Boolean).join(' \u00B7 ');
  $('runTabs').hidden = !x;
  Array.prototype.forEach.call($('runTabs').children, function (b) { b.setAttribute('aria-selected', String(b.id === 'runTab-' + runPart)); });
  $('clockPanel').hidden = !clocks;
  $('runMap').hidden = !x || runPart !== 'place';
  $('runCols').classList.toggle('one', !clocks && $('runMap').hidden);
  if (!x) { runPick(body); return; }
  if (runPart === 'now') { runNow(body, x); body.appendChild(runMore(x)); }
  if (runPart === 'place') playPlace(body, x, renderRun);
  if (runPart === 'scenes') runScenes(body, x);
  if (runPart === 'clues') {
    clues = runClues(x);
    var head = playHead(body, ''), count = function () { head.textContent = clues.length ? 'Clues: ' + clues.filter(function (r) { return r[1].found; }).length + ' of ' + clues.length + ' found' : 'Clues'; };
    clues.forEach(function (r) { runClue(body, r, count); });
    if (!clues.length) body.appendChild(el('p', 'hint', 'No clues in this adventure. Switch to Build to add some.'));
    count();
  }
}
/* The ways in from other pages: the Adventure panel on Main and the link back from the Roller. */
function renderRunLinks() {
  var x = runTale(), now = x && flowNow(x), host = $('playList');
  host.innerHTML = '';
  if (x) host.appendChild(playLine(taleName(x), now ? 'Now: ' + stepLabel(x, now) : 'Ready to begin', gmBtn('Continue', 'btn', runOpen, 'Continue ' + taleName(x))));
  else host.appendChild(playLine('No adventure running', LIB.tales.length ? '' : 'Make one on the Plans page first.', gmBtn(LIB.tales.length ? 'Run an adventure' : 'Plans', 'btn', LIB.tales.length ? runOpen : function () { goTo('gm-plans'); })));
  $('runBack').hidden = !(runOn() && x);
  if (x) $('runBack').textContent = '\u2039 Back to ' + taleName(x);
}
function runOpen() { if (!runOn()) setRun(true); goTo('gm-plans'); }
/* Shows the half of the page in use. The one map panel moves between them. */
function renderMode() {
  var on = runOn();
  document.body.classList.toggle('run-mode', on);
  $('planBuild').hidden = on;
  $('planRun').hidden = !on;
  $('modeBuild').setAttribute('aria-pressed', String(!on));
  $('modeRun').setAttribute('aria-pressed', String(on));
  $('planTab').textContent = on ? 'Run' : 'Plans';
  if (on) { if ($('mapPanel').parentNode !== $('runMap')) $('runMap').appendChild($('mapPanel')); }
  else if ($('mapPanel').parentNode === $('runMap')) $('planLeft').insertBefore($('mapPanel'), $('planLeft').firstChild);
}
RUN_PARTS.forEach(function (p) {
  var b = el('button', null, p[1]);
  b.type = 'button';
  b.id = 'runTab-' + p[0];
  b.setAttribute('role', 'tab');
  b.setAttribute('aria-controls', 'runBody');
  b.addEventListener('click', function () { runPart = p[0]; renderRun(); if (runPart === 'place') { mapNow = null; renderMap(); } });
  $('runTabs').appendChild(b);
});
$('modeBuild').addEventListener('click', function () { if (runOn()) setRun(false); });
$('modeRun').addEventListener('click', function () { if (!runOn()) setRun(true); });
$('runBack').addEventListener('click', function () { goTo('gm-plans'); });
