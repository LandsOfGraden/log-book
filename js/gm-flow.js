/* How an adventure's scenes lead to each other: the flowchart, a scene's pop-up, and what comes next while playing.
   A scene (step) has next: [{to, text}]. The links are suggestions: the GM can jump to any scene, and scenes with no links could happen any time.
   A story's trail is the scenes played so far, the current one last. */

var FLOW_BOX = 62, FLOW_GAP = 28, FLOW_GAP_TEXT = 58, FLOW_COL = 96;
var STEP_TONES = { fight: 'c', talk: 'a', explore: 'b', end: 'fg' };
var flowIds = 0;

/* ---- finding scenes ---- */
function taleOfStep(uid) { return LIB.tales.find(function (t) { return t.steps.some(function (s) { return s.uid === uid; }); }) || null; }
function stepIn(x, uid) { return x.steps.find(function (s) { return s.uid === uid; }) || null; }
function stepName(s) {
  var t = s.title.trim() || s.text.trim();
  return !t ? 'Unnamed scene' : t.length > 44 ? t.slice(0, 42).trim() + '\u2026' : t;
}
function stepLabel(x, s) { return s.kind === 'end' ? 'Ending: ' + stepName(s) : (x.steps.indexOf(s) + 1) + '. ' + stepName(s); }
function stepSub(s) { var p = placeOf(s.place); return [s.kind ? kindName(STEP_KINDS, s.kind) : '', p ? nameOf(p) : ''].filter(Boolean).join(' \u00B7 '); }
/* Endings are not counted as scenes to get through, since only one of them happens. */
function playSteps(x) { return x.steps.filter(function (s) { return s.kind !== 'end'; }); }
function stepsDone(x) { return playSteps(x).filter(function (s) { return s.done; }).length + ' of ' + playSteps(x).length + ' done'; }
/* {step, link} for each scene this one leads to, and each that leads here. */
function stepNext(x, s) { return s.next.map(function (l) { return { step: stepIn(x, l.to), link: l }; }).filter(function (r) { return r.step && r.step !== s; }); }
function stepFrom(x, s) {
  var out = [];
  x.steps.forEach(function (o) { stepNext(x, o).forEach(function (r) { if (r.step === s) out.push({ step: o, link: r.link }); }); });
  return out;
}
function stepLinked(x, s) { return stepNext(x, s).length > 0 || stepFrom(x, s).length > 0; }
function flowStarts(x) { return x.steps.filter(function (s) { return stepNext(x, s).length && !stepFrom(x, s).length; }); }
function linkInOrder(x) { x.steps.forEach(function (s, i) { if (x.steps[i + 1]) s.next = [{ to: x.steps[i + 1].uid, text: '' }]; }); libSave(); }

/* ---- the story so far ---- */
function flowNow(x) { return x.trail.length ? stepIn(x, x.trail[x.trail.length - 1]) : null; }
function flowGo(x, s) {
  var was = flowNow(x);
  if (was === s) return;
  if (was) was.done = true;
  x.trail = x.trail.concat(s.uid).slice(-100);
  libSave();
}
function flowBack(x) {
  x.trail = x.trail.slice(0, -1);
  if (flowNow(x)) flowNow(x).done = false;
  libSave();
}

/* ---- laying out the flowchart ----
   Each scene sits one row below the lowest scene that leads to it. A link past several rows gets an empty spot in each, so its
   line goes around the scenes between. A link that loops back up is written on the scene instead of drawn. */
function flowPlan(x) {
  var seen = {}, order = [], fwd = [], back = [], level = {}, rows = [], lines = [];
  var linked = x.steps.filter(function (s) { return stepLinked(x, s); });
  function walk(s) {
    seen[s.uid] = 1;
    stepNext(x, s).forEach(function (r) {
      if (seen[r.step.uid] === 1) { back.push([s, r.step]); return; }
      fwd.push([s, r.step, r.link]);
      if (!seen[r.step.uid]) walk(r.step);
    });
    seen[s.uid] = 2;
    order.unshift(s);
  }
  flowStarts(x).concat(linked).forEach(function (s) { if (!seen[s.uid]) walk(s); });
  order.forEach(function (s) {
    level[s.uid] = level[s.uid] || 0;
    fwd.forEach(function (f) { if (f[0] === s) level[f[1].uid] = Math.max(level[f[1].uid] || 0, level[s.uid] + 1); });
  });
  function put(n, item) { (rows[n] = rows[n] || []).push(item); return item; }
  var spots = {};
  linked.forEach(function (s) { spots[s.uid] = put(level[s.uid], { step: s, up: [], down: [] }); });
  fwd.forEach(function (f) {
    var a = spots[f[0].uid], b;
    for (var n = level[f[0].uid] + 1; n <= level[f[1].uid]; n++) {
      b = n === level[f[1].uid] ? spots[f[1].uid] : put(n, { step: null, up: [], down: [] });
      a.down.push(b);
      b.up.push(a);
      lines.push({ from: a, to: b, row: n - 1, text: n === level[f[0].uid] + 1 ? f[2].text.trim() : '' });
      a = b;
    }
  });
  /* A few passes that move each scene under the ones it is linked to, so fewer lines cross. */
  function spread(row) { row.forEach(function (it, i) { it.x = (i + 0.5) / row.length * 100; }); }
  rows.forEach(spread);
  for (var pass = 0; pass < 6; pass++) {
    (pass % 2 ? rows.slice().reverse() : rows).forEach(function (row) {
      row.forEach(function (it, i) { var near = pass % 2 ? it.down : it.up; it.sort = near.length ? near.reduce(function (t, o) { return t + o.x; }, 0) / near.length : it.x; it.i = i; });
      row.sort(function (p, q) { return p.sort - q.sort || p.i - q.i; });
      spread(row);
    });
  }
  return { rows: rows, lines: lines, back: back };
}
function flowLine(svg, id, x1, y1, x2, y2, arrow) {
  var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', x1 + '%');
  line.setAttribute('y1', y1);
  line.setAttribute('x2', x2 + '%');
  line.setAttribute('y2', y2);
  if (arrow) line.setAttribute('marker-end', 'url(#' + id + ')');
  svg.appendChild(line);
}
/* The flowchart, or null when nothing is linked yet. */
function flowChart(x) {
  var plan = flowPlan(x), host = el('div', 'flow'), chart = el('div', 'flow-chart'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  var y = 0, cols = 1, now = flowNow(x), nexts = now ? stepNext(x, now).map(function (r) { return r.step; }) : [], id = 'flowArrow' + (++flowIds);
  if (!plan.rows.length) return null;
  plan.rows.forEach(function (row, n) {
    row.y = y;
    cols = Math.max(cols, row.length);
    y += FLOW_BOX + (plan.lines.some(function (l) { return l.row === n && l.text; }) ? FLOW_GAP_TEXT : FLOW_GAP);
  });
  chart.style.height = plan.rows[plan.rows.length - 1].y + FLOW_BOX + 'px';
  chart.style.minWidth = cols * FLOW_COL + 'px';
  if (cols > 3) host.classList.add('wide');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>';
  chart.appendChild(svg);
  plan.lines.forEach(function (l) {
    var y1 = plan.rows[l.row].y + FLOW_BOX, y2 = plan.rows[l.row + 1].y, at, tag;
    flowLine(svg, id, l.from.x, y1, l.to.x, l.to.step ? y2 - 2 : y2, !!l.to.step);
    if (!l.to.step) flowLine(svg, id, l.to.x, y2, l.to.x, y2 + FLOW_BOX);
    if (!l.text) return;
    /* Nearest the end where the lines are furthest apart. */
    at = l.from.down.length > 1 ? (l.to.up.length > 1 ? 0.5 : 0.75) : l.to.up.length > 1 ? 0.25 : 0.5;
    tag = el('span', 'flow-tag', l.text);
    tag.style.left = l.from.x + (l.to.x - l.from.x) * at + '%';
    tag.style.top = (y1 + y2) / 2 - 2 + 'px';
    tag.style.maxWidth = (at === 0.5 ? 92 : 72) / Math.max(plan.rows[l.row].length, plan.rows[l.row + 1].length) + '%';
    chart.appendChild(tag);
  });
  plan.rows.forEach(function (row) {
    row.forEach(function (it) {
      var s = it.step, b, loops, bits;
      if (!s) return;
      loops = plan.back.filter(function (r) { return r[0] === s; }).map(function (r) { return x.steps.indexOf(r[1]) + 1; });
      bits = [s === now ? 'Now' : s.done ? '\u2713 Done' : s.kind === 'end' ? 'Ending' : s.kind ? kindName(STEP_KINDS, s.kind) : '', loops.length ? '\u21A9 to ' + loops.join(', ') : ''].filter(Boolean).join(' \u00B7 ');
      b = el('button', 'flow-box' + (s === now ? ' now' : s.done ? ' done' : nexts.indexOf(s) >= 0 ? ' next' : '') + (s.kind === 'end' ? ' end' : ''));
      b.type = 'button';
      b.title = stepLabel(x, s);
      b.setAttribute('aria-haspopup', 'dialog');
      b.appendChild(el('span', 'flow-name', s.kind === 'end' ? stepName(s) : stepLabel(x, s)));
      if (bits) b.appendChild(el('span', 'flow-kind', bits));
      b.style.setProperty('--tone', 'var(--' + (STEP_TONES[s.kind] || 'gold') + ')');
      b.style.left = it.x + '%';
      b.style.top = row.y + 'px';
      b.style.width = 'calc(' + 100 / row.length + '% - 8px)';
      b.addEventListener('click', function () { openStep(s.uid); });
      chart.appendChild(b);
    });
  });
  host.appendChild(chart);
  return host;
}
/* The flowchart with the scenes that are not in it underneath. */
function flowView(x) {
  var box = el('div', 'flow-all'), chart = flowChart(x), loose = x.steps.filter(function (s) { return !stepLinked(x, s); });
  if (chart) box.appendChild(chart);
  if (loose.length) {
    var part = el('div', 'peek-links');
    part.appendChild(el('div', 'res-label', chart ? 'Could happen any time' : 'Scenes'));
    loose.forEach(function (s) { var row = playLine(stepLabel(x, s), (s.done ? '\u2713 Done' + (stepSub(s) ? ' \u00B7 ' : '') : '') + stepSub(s), gmBtn('Open', 'btn ghost', function () { openStep(s.uid); }, 'Open ' + stepLabel(x, s))); part.appendChild(row); });
    box.appendChild(part);
  }
  return box;
}

/* ---- a scene's pop-up ---- */
function openStep(uid, edit) { openPeek('steps', uid, edit); }
function newStep(x) {
  var s;
  if (x.steps.length >= 60) return null;
  s = normTale({ steps: [{}] }).steps[0];
  x.steps.push(s);
  peekDirty = true;
  libSave();
  return s;
}
/* A combat or narrative encounter that belongs to a scene or a hexagon. */
function sceneRead(body, scene) {
  peekLinks(body, 'Combat', scene.fight ? [[sceneName(scene), combatSub(scene), 'scenes', scene.uid]] : []);
  if (!scene.fight) peekText(body, 'Encounter', sceneName(scene) + (scene.read ? '\n' + scene.read : ''), true);
  body.appendChild(libRow(gmBtn('Put on the Roller', 'btn', function () { startScene(scene); })));
}
function stepRead(body, s) {
  var x = taleOfStep(s.uid), scene = libFind('scenes', s.scene), place = placeOf(s.place), from;
  function rows(list) { return list.map(function (r) { return [stepLabel(x, r.step), r.link.text || stepSub(r.step), 'steps', r.step.uid]; }); }
  peekText(body, 'What happens', s.text);
  if (scene) sceneRead(body, scene);
  if (place) peekLinks(body, 'Where', worldLinks([place]));
  peekLinks(body, 'Leads to', rows(stepNext(x, s)));
  from = stepFrom(x, s);
  peekLinks(body, 'Comes from', rows(from));
  body.appendChild(planTick(s.kind === 'end' ? 'This is how it ended' : 'This scene is done', s.done, function (on) { s.done = on; }));
}
function stepForm(body, s, redraw, retitle) {
  var x = taleOfStep(s.uid), i = x.steps.indexOf(s), taken = stepNext(x, s).map(function (r) { return r.step; }), left = x.steps.filter(function (o) { return o !== s && taken.indexOf(o) < 0; });
  function changed() { peekDirty = true; libSave(); redraw(); }
  body.appendChild(libField('Short name, for the flowchart', s.title, 44, 0, function (v) { s.title = v; retitle(); }));
  body.appendChild(libField('What happens', s.text, 500, 3, function (v) { s.text = v; retitle(); }));
  body.appendChild(planTwo(libSelect('Kind', STEP_KINDS, s.kind, function (v) { s.kind = v; libSave(); retitle(); }), worldSelect('Where', 'place', s.place, function (v) { s.place = v; retitle(); }),
                           sceneSelect(s.scene, function (v, made) { s.scene = v; if (made && !s.kind) s.kind = 'fight'; peekDirty = true; })));
  body.appendChild(el('div', 'res-label', 'Leads to'));
  body.appendChild(el('p', 'hint', 'What could come next. Add more than one when the players have a choice.'));
  stepNext(x, s).forEach(function (r) {
    var row = el('div', 'step-row'), name = stepLabel(x, r.step);
    row.appendChild(el('span', 'i-name', name));
    row.appendChild(libField('When or why, such as \u201Cthey take the fast road\u201D', r.link.text, 60, 0, function (v) { r.link.text = v; }));
    row.appendChild(libRow(gmBtn('Open', 'btn ghost', function () { openStep(r.step.uid); }, 'Open ' + name), gmSureBtn('Remove link', 'Remove the link to ' + name, function () { s.next.splice(s.next.indexOf(r.link), 1); changed(); })));
    body.appendChild(row);
  });
  if (taken.length < 8) body.appendChild(libSelect('Add what comes next', [['', 'Choose a scene']].concat(x.steps.length < 60 ? [['+', 'Write a new scene']] : [], left.map(function (o) { return [o.uid, stepLabel(x, o)]; })), '', function (v) {
    var made = v === '+' ? newStep(x) : null;
    if (!v) return;
    s.next.push({ to: made ? made.uid : v, text: '' });
    changed();
    if (made) openStep(made.uid, true);
  }));
  var up = gmBtn('Move up in the order', 'btn ghost', function () { x.steps.splice(i, 1); x.steps.splice(i - 1, 0, s); changed(); retitle(); });
  up.disabled = !i;
  body.appendChild(libRow(up, gmSureBtn('Delete', 'Delete ' + stepName(s), function () {
    x.steps.splice(x.steps.indexOf(s), 1);
    x.steps.forEach(function (o) { o.next = o.next.filter(function (l) { return l.to !== s.uid; }); });
    x.trail = x.trail.filter(function (id) { return id !== s.uid; });
    peekDirty = true;
    libSave();
    peekCheck();
  })));
}

/* ---- the Scenes part of a story on the Plans page ---- */
function stepFold(x) {
  return planFold(x, 'steps', 'Scenes', function () { return x.steps.length ? stepsDone(x) : ''; }, function (body, again) {
    body.appendChild(el('p', 'hint', 'What could lead to what, not a script. Tap a scene to read or change it, and to choose what it leads to.'));
    if (x.steps.length > 1 && !x.steps.some(function (s) { return stepLinked(x, s); })) body.appendChild(libRow(gmBtn('Link them in this order', 'btn', function () { linkInOrder(x); again(); })));
    body.appendChild(flowView(x));
    if (x.steps.length < 60) body.appendChild(libRow(gmBtn('Add a scene', 'btn ghost', function () { openStep(newStep(x).uid, true); })));
  });
}

/* ---- what comes next, on the Main page ---- */
function flowPlay(box, x, again) {
  var now = flowNow(x), nexts = now ? stepNext(x, now) : [], scene = now && libFind('scenes', now.scene), to = now && placeOf(now.place), at = placeOf(x.at) || placeOf(x.place), head, others;
  if (!x.steps.length) return;
  function go(s) { flowGo(x, s); again(); planLists(); var n = box.querySelector('.flow-now'); if (n) n.focus(); }
  function rows(label, list) {
    if (!list.length) return;
    playHead(box, label);
    list.forEach(function (r) { box.appendChild(playLine(stepLabel(x, r.step), [r.link ? r.link.text : '', stepSub(r.step)].filter(Boolean).join(' \u00B7 '), gmBtn('Go', 'btn', function () { go(r.step); }, 'Go to ' + stepLabel(x, r.step)))); });
  }
  if (now) {
    head = el('div', 'flow-now');
    head.tabIndex = -1;
    head.appendChild(el('div', 'res-label', now.kind === 'end' ? 'How it ends' : 'Happening now'));
    head.appendChild(el('b', null, stepLabel(x, now)));
    if (stepSub(now)) head.appendChild(el('span', 'hint', stepSub(now)));
    if (now.text.trim() && now.text.trim() !== stepName(now)) head.appendChild(el('p', 'scene-text', now.text));
    head.appendChild(libRow(scene ? gmBtn(scene.fight ? 'Start combat' : 'Start encounter', 'btn', function () { startScene(scene); }) : null,
      to && to !== at ? gmBtn('Move the party to ' + nameOf(to), 'btn ghost', function () { x.at = to.uid; partyTo(x.at); again(); }) : null,
      gmBtn('Open', 'btn ghost', function () { openStep(now.uid); }, 'Open ' + stepLabel(x, now)),
      gmBtn('Undo', 'btn ghost', function () { flowBack(x); again(); planLists(); }, 'Undo: go back to the scene before')));
    box.appendChild(head);
  }
  if (now) rows(nexts.length > 1 ? 'What\u2019s next: the players choose' : 'What\u2019s next', nexts);
  else rows('Start with', flowStarts(x).map(function (s) { return { step: s }; }));
  if (now && !nexts.length) box.appendChild(el('p', 'hint', now.kind === 'end' ? 'The story ends here. Set its Progress to Finished on the Plans page when you are done.' : 'Nothing is linked after this scene. Open it and tap Edit to add what comes next.'));
  others = x.steps.filter(function (s) { return s !== now && !nexts.some(function (r) { return r.step === s; }); });
  if (others.length) box.appendChild(libSelect('Jump to any scene', [['', 'Choose']].concat(others.map(function (s) { return [s.uid, stepLabel(x, s) + (s.done ? ' (done)' : '')]; })), '', function (v) { if (v) go(stepIn(x, v)); }));
  if (x.steps.some(function (s) { return stepLinked(x, s); })) box.appendChild(planFold(x, 'chart', 'Flowchart', function () { return ''; }, function (body) { body.appendChild(flowView(x)); }));
}
