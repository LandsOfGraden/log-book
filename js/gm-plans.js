/* The GM's Plans page: the world, adventures set in it, and one-offs. Nothing here is sent to players until the GM shows it.
   The choices are in js/data/planner.js, the map in js/gm-map.js, the flowchart of scenes in js/gm-flow.js and the panel used while playing in js/gm-play.js. */

var worldShow = 'all';

/* ---- checking what was saved ---- */
function kindName(rows, id) { var r = rows.find(function (x) { return x[0] === id; }); return r ? r[1] : ''; }
function planPick(rows, v) { return rows.some(function (r) { return r[0] === v; }) ? v : rows[0][0]; }
function normClock(d) {
  var size = CLOCK_SIZES.indexOf(d.size) >= 0 ? d.size : 6;
  return { uid: libUid(d), name: gmText(d.name, 80), size: size, filled: gmInt(d.filled, 0, size, 0), end: gmText(d.end, 400) };
}
/* Every kind of world entry has the same fields, so changing its kind loses nothing. links are routes to other places, kept on
   one of the two. q and r are its hexagon on the map (x and y were its spot on the older map), secret hides it from the players' map, locked keeps it from being
   dragged, map is the map it is on, inside the map it leads to, and tied says it has had a route, so the map does not add one again. areas are rooms. events are what can happen there, to roll on. home is a person's place and group their faction. */
function normPlace(d) {
  return { uid: libUid(d), kind: planPick(WORLD_KINDS, d.kind), name: gmText(d.name, 60), text: gmText(d.text, 6000),
           type: planPick(PLACE_TYPES, d.type), danger: planPick(DANGERS, d.danger), read: gmText(d.read, 1500), x: gmInt(d.x, 0, 100, null), y: gmInt(d.y, 0, 100, null), q: gmInt(d.q, -HEX_LIMIT, HEX_LIMIT, null), r: gmInt(d.r, -HEX_LIMIT, HEX_LIMIT, null), biome: biomeOf(d.biome) ? d.biome : '', secret: d.secret === true, tied: d.tied === true, locked: d.locked === true, map: gmText(d.map, 40) || 'main', inside: gmText(d.inside, 40),
           links: normList(d.links, 12, function (l) { return { to: gmText(l.to, 40), text: gmText(l.text, 120) }; }),
           areas: normList(d.areas, 60, function (a) { return { uid: libUid(a), name: gmText(a.name, 60), read: gmText(a.read, 1500), notes: gmText(a.notes, 2000), exits: gmText(a.exits, 200), scene: gmText(a.scene, 40) }; }),
           events: normList(d.events, 20, function (e) { return { uid: libUid(e), text: gmText(e.text, 300) }; }),
           goal: gmText(d.goal, 600), lever: gmText(d.lever, 600), stance: planPick(STANCES, d.stance), clocks: normList(d.clocks, 6, normClock),
           home: gmText(d.home, 40), group: gmText(d.group, 40) };
}
/* steps are the scenes of a story. scene links one to a narrative encounter in the compendium. cast: world entries it uses.
   at: where the party is now, for the panel used while playing. */
function normTale(d) {
  return { uid: libUid(d), one: d.one === true, name: gmText(d.name, 60), state: planPick(TALE_STATES, d.state), place: gmText(d.place, 40), at: gmText(d.at, 40),
           shape: TALE_SHAPES.some(function (s) { return s.id === d.shape; }) ? d.shape : '', hook: gmText(d.hook, 2000), stakes: gmText(d.stakes, 1000), notes: gmText(d.notes, 8000),
           cast: (Array.isArray(d.cast) ? d.cast : []).filter(function (c, i, all) { return typeof c === 'string' && all.indexOf(c) === i; }).slice(0, 60),
           clocks: normList(d.clocks, 6, normClock),
           secrets: normList(d.secrets, 20, function (s) {
             return { uid: libUid(s), text: gmText(s.text, 500), clues: normList(s.clues, 8, function (c) { return { uid: libUid(c), text: gmText(c.text, 300), place: gmText(c.place, 40), found: c.found === true }; }) };
           }),
           steps: normList(d.steps, 60, function (s) { return { uid: libUid(s), text: gmText(s.text, 500), done: s.done === true, scene: gmText(s.scene, 40), kind: planPick(STEP_KINDS, s.kind), place: gmText(s.place, 40), title: gmText(s.title, 44),
                                                                   next: normList(s.next, 8, function (l) { return { to: gmText(l.to, 40), text: gmText(l.text, 60) }; }) }; }),
           trail: (Array.isArray(d.trail) ? d.trail : []).filter(function (id) { return typeof id === "string"; }).slice(-100) };
}

/* ---- finding what belongs together ---- */
function nameOf(x) { return x.name || 'Unnamed'; }
function worldOf(kind) { return LIB.world.filter(function (w) { return w.kind === kind; }); }
function placeOf(uid) { var p = uid ? libFind('world', uid) : null; return p && p.kind === 'place' ? p : null; }
/* Every route from a place, whichever of the two holds it: {place, link, owner}. */
function routesOf(p) {
  var out = [];
  p.links.forEach(function (l) { var to = placeOf(l.to); if (to && to !== p) out.push({ place: to, link: l, owner: p }); });
  worldOf('place').forEach(function (o) { if (o !== p) o.links.forEach(function (l) { if (l.to === p.uid) out.push({ place: o, link: l, owner: o }); }); });
  return out;
}
function peopleAt(p) { return worldOf('person').filter(function (w) { return w.home === p.uid; }); }
/* The world entries a story uses: its cast, its place, and those of its scenes and clues. */
function taleWorld(x) {
  var ids = x.cast.concat(x.place, x.steps.map(function (s) { return s.place; }));
  x.secrets.forEach(function (s) { s.clues.forEach(function (c) { ids.push(c.place); }); });
  return LIB.world.filter(function (w) { return ids.indexOf(w.uid) >= 0; });
}
/* A story's own clocks, then those of the factions in it: {clock, owner}. */
function taleClocks(x) {
  var out = x.clocks.map(function (c) { return { clock: c, owner: x }; });
  taleWorld(x).forEach(function (w) { if (w.kind === 'group') w.clocks.forEach(function (c) { out.push({ clock: c, owner: w }); }); });
  return out;
}
/* Every clock now moving: the story being run, and all factions. */
function allClocks() {
  var out = [];
  if (runTale()) runTale().clocks.forEach(function (c) { out.push({ clock: c, owner: runTale() }); });
  worldOf('group').forEach(function (w) { w.clocks.forEach(function (c) { out.push({ clock: c, owner: w }); }); });
  return out;
}

/* ---- pieces shared by the cards ---- */
function planTwo() { var box = el('div', 'plan-two'); Array.prototype.forEach.call(arguments, function (n) { if (n) box.appendChild(n); }); return box; }
/* A part of a card that opens when tapped. note() is the short text beside its title. build(body, again, tell) fills it. */
function planFold(x, key, title, note, build) {
  var d = el('details', 'plan-fold'), sum = el('summary'), n = el('span', 'count'), body = el('div', 'plan-in'), k = x.uid + ':' + key;
  function tell() { n.textContent = note(); }
  function again() { body.innerHTML = ''; build(body, again, tell); tell(); }
  sum.appendChild(el('span', 'plan-name', title));
  sum.appendChild(n);
  d.appendChild(sum);
  d.appendChild(body);
  d.tell = tell;
  d.again = again;
  d.open = !!libOpen[k];
  if (d.open) again(); else tell();
  d.addEventListener('toggle', function () { if (!d.open) { delete libOpen[k]; return; } libOpen[k] = true; if (!body.firstChild) again(); });
  return d;
}
function countText(list) { return list.length ? String(list.length) : ''; }
/* A dropdown of world entries of one kind, or null when there are none. */
function worldSelect(label, kind, value, onPick, none) {
  var rows = worldOf(kind);
  if (!rows.length) return null;
  return libSelect(label, [['', none || 'Not chosen']].concat(rows.map(function (w) { return [w.uid, nameOf(w)]; })), rows.some(function (w) { return w.uid === value; }) ? value : '', function (v) { onPick(v); libSave(); });
}
/* Text to read out, which says when it is getting long. */
function readField(label, x, rows) {
  var box = el('div'), hint = el('p', 'hint');
  function tell() { var n = (x.read.match(/\S+/g) || []).length; hint.textContent = n + ' words. Players listen best to fewer than ' + READ_WORDS + '.'; hint.hidden = n < READ_WORDS; }
  box.appendChild(libField(label, x.read, 1500, rows, function (v) { x.read = v; tell(); }));
  box.appendChild(hint);
  tell();
  return box;
}
function focusLast(body, sel) { var all = body.querySelectorAll(sel); if (all.length) all[all.length - 1].focus(); }
function planTick(text, on, onSet) {
  var lab = el('label', 'step-done'), t = el('input');
  t.type = 'checkbox';
  t.checked = on;
  t.addEventListener('change', function () { onSet(t.checked); libSave(); });
  lab.appendChild(t);
  lab.appendChild(document.createTextNode(text));
  return lab;
}

/* ---- clocks ----
   The same clock can be on screen in several places. Moving one redraws them all. */
function clockSet(c, n) {
  c.filled = Math.max(0, Math.min(c.size, n));
  libSave();
  document.querySelectorAll('[data-clock="' + c.uid + '"]').forEach(function (box) { box.draw(); });
}
function clockView(c, owner) {
  var box = el('div', 'clock'), top = el('div', 'clock-top'), name = el('b'), who = el('span', 'hint'), pips = el('div', 'clock-pips'), end = el('p', 'clock-end');
  var less = gmBtn('\u2212', 'step', function () { clockSet(c, c.filled - 1); }), more = gmBtn('+', 'step', function () { clockSet(c, c.filled + 1); }), words = el('div', 'clock-words');
  box.dataset.clock = c.uid;
  pips.setAttribute('role', 'img');
  words.appendChild(name);
  words.appendChild(who);
  top.appendChild(words);
  top.appendChild(less);
  top.appendChild(more);
  box.appendChild(top);
  box.appendChild(pips);
  box.appendChild(end);
  box.draw = function () {
    var full = c.filled >= c.size;
    name.textContent = c.name || 'Unnamed clock';
    who.textContent = owner ? nameOf(owner) : '';
    who.hidden = !owner;
    pips.innerHTML = '';
    for (var i = 0; i < c.size; i++) pips.appendChild(el('span', i < c.filled ? 'on' : ''));
    pips.setAttribute('aria-label', c.filled + ' of ' + c.size);
    less.setAttribute('aria-label', 'Move ' + name.textContent + ' back');
    more.setAttribute('aria-label', 'Move ' + name.textContent + ' on');
    less.disabled = !c.filled;
    more.disabled = full;
    box.classList.toggle('full', full);
    end.textContent = full ? 'It happens now: ' + (c.end || 'decide what changes.') : c.end ? 'When full: ' + c.end : '';
    end.hidden = !end.textContent;
  };
  box.draw();
  return box;
}
function clockFold(x) {
  return planFold(x, 'clocks', 'Clocks', function () { return countText(x.clocks); }, function (body, again) {
    body.appendChild(el('p', 'hint', 'Something that gets closer whether or not the players act. Move it on when time passes or they fail. When it is full, it happens.'));
    x.clocks.forEach(function (c) {
      var box = el('div', 'step-row'), view = clockView(c);
      box.appendChild(view);
      box.appendChild(libField('What is coming', c.name, 80, 0, function (v) { c.name = v; view.draw(); }));
      box.appendChild(libField('What happens when it is full', c.end, 400, 2, function (v) { c.end = v; view.draw(); }));
      box.appendChild(libSelect('Steps', CLOCK_SIZES.map(function (n) { return [String(n), n + ' steps']; }), String(c.size), function (v) { c.size = Number(v); clockSet(c, c.filled); }));
      box.appendChild(libRow(gmSureBtn('Remove', 'Remove this clock', function () { x.clocks.splice(x.clocks.indexOf(c), 1); libSave(); again(); renderMotion(); })));
      body.appendChild(box);
    });
    if (x.clocks.length < 6) body.appendChild(libRow(gmBtn('Add a clock', 'btn ghost', function () { x.clocks.push(normClock({})); libSave(); again(); renderMotion(); focusLast(body, '.step-row input'); })));
  });
}
function renderMotion() {
  var list = allClocks(), host = $('clockList');
  host.innerHTML = '';
  list.forEach(function (r) { host.appendChild(clockView(r.clock, r.owner)); });
}

/* ---- world entries ---- */
function routeFold(x, retitle) {
  return planFold(x, 'routes', 'Routes', function () { return countText(routesOf(x)); }, function (body, again) {
    var routes = routesOf(x), left = worldOf('place').filter(function (p) { return p !== x && !routes.some(function (r) { return r.place === p; }); });
    function changed() { libSave(); again(); renderMap(); retitle(); }
    routes.forEach(function (r) {
      var row = el('div', 'step-row');
      row.appendChild(el('span', 'i-name', nameOf(r.place)));
      row.appendChild(el('span', 'hint', mapFar(x, r.place)));
      row.appendChild(libField('The way there', r.link.text, 120, 0, function (v) { r.link.text = v; }));
      row.appendChild(libRow(gmBtn('Open', 'btn ghost', function () { openWorld(r.place.uid); }, 'Open ' + nameOf(r.place)), gmSureBtn('Remove', 'Remove the route to ' + nameOf(r.place), function () { x.tied = r.place.tied = true; r.owner.links.splice(r.owner.links.indexOf(r.link), 1); changed(); })));
      body.appendChild(row);
    });
    if (x.links.length < 12) {
      if (left.length) body.appendChild(libSelect('Add a route to', [['', 'Choose a place']].concat(left.map(function (p) { return [p.uid, nameOf(p)]; })), '', function (v) { x.links.push({ to: v, text: '' }); changed(); }));
      body.appendChild(libRow(gmBtn('New place along the way', 'btn ghost', function () {
        var p = normPlace({ map: x.map, links: [{ to: x.uid, text: '' }] });
        if (libAdd('world', p)) openWorld(p.uid, true);
      })));
    }
    body.appendChild(el('p', 'hint', 'Say how long it takes and what makes it hard, such as \u201C2 days, no water\u201D.'));
  });
}
/* Rooms are keyed the way a GM uses them: what to read, what is there, and the ways out. */
function areaFold(x) {
  return planFold(x, 'areas', 'Rooms and areas', function () { return countText(x.areas); }, function (body, again) {
    x.areas.forEach(function (a, i) {
      body.appendChild(planFold(a, 'area', (i + 1) + '. ' + (a.name || 'Unnamed'), function () { return ''; }, function (inner) {
        inner.appendChild(libField('Name', a.name, 60, 0, function (v) { a.name = v; inner.parentNode.querySelector('.plan-name').textContent = (x.areas.indexOf(a) + 1) + '. ' + (v || 'Unnamed'); }));
        inner.appendChild(readField('Read aloud', a, 3));
        inner.appendChild(libField('What is here: creatures, hazards, treasure', a.notes, 2000, 3, function (v) { a.notes = v; }));
        inner.appendChild(libField('Ways out', a.exits, 200, 0, function (v) { a.exits = v; }));
        inner.appendChild(sceneSelect(a.scene, function (v) { a.scene = v; }));
        var up = gmBtn('Up', 'btn ghost', function () { x.areas.splice(i, 1); x.areas.splice(i - 1, 0, a); libSave(); again(); }, 'Move ' + (a.name || 'this area') + ' up');
        up.disabled = !i;
        inner.appendChild(libRow(up, gmSureBtn('Remove', 'Remove ' + (a.name || 'this area'), function () { x.areas.splice(x.areas.indexOf(a), 1); libSave(); again(); })));
      }));
    });
    if (x.areas.length < 60) body.appendChild(libRow(gmBtn('Add a room or area', 'btn ghost', function () {
      var a = normPlace({ areas: [{}] }).areas[0];
      x.areas.push(a);
      libOpen[a.uid + ':area'] = true;
      libSave();
      again();
      var folds = body.querySelectorAll('.plan-fold'), i = folds[folds.length - 1].querySelector('input');
      if (i) i.focus();
    })));
  });
}
function eventFold(x) {
  return planFold(x, 'events', 'What can happen here', function () { return countText(x.events); }, function (body, again) {
    body.appendChild(el('p', 'hint', 'Weather, hazards, patrols and chance meetings. Roll one when the players travel, rest or take too long.'));
    x.events.forEach(function (e, i) {
      var row = el('div', 'plan-line');
      row.appendChild(libField(String(i + 1), e.text, 300, 2, function (v) { e.text = v; }));
      row.appendChild(gmSureBtn('Remove', 'Remove event ' + (i + 1), function () { x.events.splice(x.events.indexOf(e), 1); libSave(); again(); }));
      body.appendChild(row);
    });
    body.appendChild(libRow(x.events.length < 20 ? gmBtn('Add an event', 'btn ghost', function () { x.events.push({ uid: newUid(), text: '' }); libSave(); again(); focusLast(body, 'textarea'); }) : null));
    if (x.events.length > 1) body.appendChild(eventRoll(x));
  });
}
function eventRoll(p) {
  var box = el('div'), out = libNote();
  box.appendChild(libRow(gmBtn('Roll an event (d' + p.events.length + ')', 'btn ghost', function () { var n = rand(p.events.length); out.say(n + ': ' + (p.events[n - 1].text || 'Nothing written yet.')); })));
  box.appendChild(out);
  return box;
}
/* Buttons that open the entries this one is tied to. */
function tiedTo(label, list) {
  if (!list.length) return null;
  var box = el('div'), row = el('div', 'filters plan-chips');
  box.appendChild(el('div', 'res-label', label));
  list.forEach(function (w) { row.appendChild(gmBtn(nameOf(w), 'chip', function () { openWorld(w.uid); }, 'Open ' + nameOf(w))); });
  box.appendChild(row);
  return box;
}
/* brief leaves out what they want, where it is shown anyway. */
function worldSub(x, brief) {
  var bits = [kindName(WORLD_KINDS, x.kind)], n;
  if (x.kind === 'place') {
    if (x.type) bits[0] = kindName(PLACE_TYPES, x.type);
    if (x.danger) bits.push(kindName(DANGERS, x.danger));
    n = routesOf(x).length;
    if (n) bits.push(n + (n === 1 ? ' route' : ' routes'));
  }
  if (x.kind === 'group' || x.kind === 'person') { if (x.stance) bits.push(kindName(STANCES, x.stance)); if (x.goal && !brief) bits.push('Wants: ' + x.goal.slice(0, 80)); }
  if (bits.length === 1 && x.text && !brief) bits.push(x.text.slice(0, 80));
  return bits.join(' \u00B7 ');
}
function worldTone(x) { return x.kind === 'place' ? { safe: 'a', danger: 'c', deadly: 'c' }[x.danger] || 'gold' : { friend: 'a', foe: 'c', hidden: 'b' }[x.stance] || 'gold'; }
/* The fields for one entry, in the pop-up. */
function worldForm(body, x, redraw, retitle) {
  function set(k) { return function (v) { x[k] = v; libSave(); retitle(); renderMap(); }; }
  function add(n) { if (n) body.appendChild(n); }
  add(planTwo(libField('Name', x.name, 60, 0, function (v) { x.name = v; retitle(); renderMap(); }),
              libSelect('Kind', WORLD_KINDS, x.kind, function (v) { x.kind = v; libSave(); renderPlans(); redraw(); retitle(); })));
  if (x.kind === 'place') {
    add(planTwo(libSelect('Type', PLACE_TYPES, x.type, set('type')), libSelect('Danger', DANGERS, x.danger, set('danger')), libSelect('Biome', [['', 'Not set']].concat(BIOMES.map(function (b) { return [b.id, b.name]; })), x.biome, set('biome'))));
    add(placeMapFields(x, redraw));
    add(readField('First sight, to read aloud', x, 3));
    add(libField('Your notes', x.text, 6000, 5, function (v) { x.text = v; retitle(); }));
    add(routeFold(x, retitle));
    add(areaFold(x));
    add(eventFold(x));
    add(tiedTo('People here', peopleAt(x)));
    add(planTick('Hidden from players on the map', x.secret, function (on) { x.secret = on; }));
  } else if (x.kind === 'group') {
    add(libField('What they want', x.goal, 600, 2, function (v) { x.goal = v; retitle(); }));
    add(libField('What gives them power over others', x.lever, 600, 2, function (v) { x.lever = v; }));
    add(planTwo(libSelect('Toward the party', STANCES, x.stance, set('stance')), worldSelect('Based at', 'place', x.home, function (v) { x.home = v; })));
    add(libField('Your notes', x.text, 6000, 5, function (v) { x.text = v; retitle(); }));
    add(clockFold(x));
    add(tiedTo('Members', worldOf('person').filter(function (w) { return w.group === x.uid; })));
  } else if (x.kind === 'person') {
    add(libField('What they want', x.goal, 600, 2, function (v) { x.goal = v; retitle(); }));
    add(libField('What they know or can offer', x.lever, 600, 2, function (v) { x.lever = v; }));
    add(libSelect('Toward the party', STANCES, x.stance, set('stance')));
    add(planTwo(worldSelect('Found at', 'place', x.home, function (v) { x.home = v; }), worldSelect('Faction', 'group', x.group, function (v) { x.group = v; }, 'None')));
    add(libField('Your notes', x.text, 6000, 5, function (v) { x.text = v; retitle(); }));
  } else add(libField('Details', x.text, 6000, 6, function (v) { x.text = v; retitle(); }));
  var used = LIB.tales.filter(function (t) { return taleWorld(t).indexOf(x) >= 0; });
  if (used.length) add(el('p', 'hint', 'Used in: ' + used.map(function (t) { return t.name || 'Untitled'; }).join(', ') + '.'));
  add(libRow(gmSureBtn('Delete', 'Delete ' + nameOf(x), function () { libRemove('world', x.uid); })));
}
function openWorld(uid, edit) { openPeek('world', uid, edit); }

/* ---- adventures ---- */
function shapeOf(x) { return TALE_SHAPES.find(function (s) { return s.id === x.shape; }) || null; }
/* Fills only what is still empty: scenes, a clock, and a secret with room for its clues. */
function addOutline(x) {
  var s = shapeOf(x);
  if (!x.steps.length) {
    x.steps = normTale({ steps: s.scenes.map(function (r) { return { kind: r[0], text: r[1] }; }) }).steps;
    s.flow.forEach(function (to, i) { x.steps[i].next = to.map(function (n) { return { to: x.steps[n].uid, text: "" }; }); });
  }
  if (!x.clocks.length) x.clocks = [normClock({ name: s.clock[0], end: s.clock[1] })];
  if (!x.secrets.length) x.secrets = normTale({ secrets: [{ text: s.secret, clues: [{}, {}, {}] }] }).secrets;
  libSave();
}
/* What a strong adventure has, as [done, what to do]. */
function taleCheck(x) {
  var out = [], used = taleWorld(x), main = placeOf(x.place), places = used.filter(function (w) { return w.kind === 'place'; });
  var kinds = {}, row = 0, most = 0, rest = false;
  function add(ok, text) { out.push([!!ok, text]); }
  x.steps.forEach(function (s) { if (s.kind && s.kind !== 'rest' && s.kind !== 'end') kinds[s.kind] = true; if (s.kind === 'rest') rest = true; row = s.kind === 'fight' ? row + 1 : 0; most = Math.max(most, row); });
  add(x.hook.trim(), 'A hook gives the players a reason to act now.');
  add(x.stakes.trim(), 'The stakes say what happens if they do nothing.');
  add(taleClocks(x).length, 'At least one clock keeps the world moving.');
  add(used.some(function (w) { return w.kind === 'group'; }), x.one ? 'A faction wants something here.' : 'Factions with their own goals are involved.');
  add(playSteps(x).length >= 3, 'It has at least 3 scenes.');
  if (x.steps.length > 1) add(x.steps.some(function (s) { return stepNext(x, s).length; }), 'Scenes lead to each other, so you can see what comes next.');
  if (x.steps.length > 1) add(x.steps.some(function (s) { return stepNext(x, s).length > 1; }), 'At least one scene leads to a choice.');
  if (x.one) add(playSteps(x).length <= 6, 'It has 6 scenes or fewer, so it fits in one night.');
  add(Object.keys(kinds).length >= 3, 'The scenes mix at least 3 of combat, social, exploration and traps.');
  add(x.steps.length && most < 3, 'No more than 2 fights come in a row.');
  add(rest, 'There is a place to rest, or a reason they cannot.');
  if (x.steps.some(function (s) { return s.kind === 'fight'; })) add(x.steps.every(function (s) { return s.kind !== 'fight' || libFind('scenes', s.scene); }), 'Every combat scene has its fight built and slotted in.');
  add(x.secrets.length && x.secrets.every(function (s) { return s.clues.filter(function (c) { return c.text.trim(); }).length >= CLUES_MIN; }), 'Every secret has at least ' + CLUES_MIN + ' clues, so one bad roll cannot hide it.');
  add(x.secrets.some(function (s) { return s.clues.filter(function (c, i, all) { return c.place && all.findIndex(function (o) { return o.place === c.place; }) === i; }).length > 1; }), 'Clues can be found in more than one place.');
  add(main, 'It has a main place on your map.');
  if (x.shape === 'hub') add(main && main.type === 'hub' && routesOf(main).length >= 2, 'The main place is a settlement or base with at least 2 routes out.');
  if (x.shape === 'sandbox') add(places.length >= 4, 'It uses at least 4 places in the region.');
  if (x.shape === 'crawl') add(places.some(function (p) { return p.events.length >= 4; }), 'A place on the way has at least 4 events to roll.');
  if (x.shape === 'site') add(main && main.areas.length >= 5, 'The main place has at least 5 rooms or areas.');
  if (x.shape === 'arcs') add(used.some(function (w) { return w.kind === 'person' || w.type === 'hub'; }), 'A patron or home base links the stories.');
  return out;
}
function castFold(x) {
  return planFold(x, 'cast', 'Places, people and factions', function () { return countText(taleWorld(x)); }, function (body, again) {
    var mine = taleWorld(x), left = LIB.world.filter(function (w) { return mine.indexOf(w) < 0; }), chips = el('div', 'filters plan-chips');
    mine.forEach(function (w) { chips.appendChild(gmBtn(nameOf(w), 'chip', function () { openWorld(w.uid); }, 'Open ' + nameOf(w))); });
    if (mine.length) body.appendChild(chips);
    if (left.length) body.appendChild(libSelect('Add from your world', [['', 'Choose']].concat(left.map(function (w) { return [w.uid, nameOf(w) + ' (' + kindName(WORLD_KINDS, w.kind).toLowerCase() + ')']; })), '', function (v) { x.cast.push(v); libSave(); again(); }));
    var out = x.cast.map(function (id) { return libFind('world', id); }).filter(Boolean);
    if (out.length) body.appendChild(libSelect('Take out', [['', 'Choose']].concat(out.map(function (w) { return [w.uid, nameOf(w)]; })), '', function (v) { x.cast.splice(x.cast.indexOf(v), 1); libSave(); again(); }));
    if (!LIB.world.length) body.appendChild(el('p', 'hint', 'Add places, people and factions under World, then choose them here.'));
  });
}
function secretFold(x) {
  function note() {
    var all = 0;
    x.secrets.forEach(function (s) { all += s.clues.length; });
    return all ? x.secrets.length + ' \u00B7 ' + all + (all === 1 ? ' clue' : ' clues') : countText(x.secrets);
  }
  return planFold(x, 'secrets', 'Secrets and clues', note, function (body, again, tell) {
    body.appendChild(el('p', 'hint', 'Give each secret at least ' + CLUES_MIN + ' clues in different places, so the story never hangs on one roll.'));
    x.secrets.forEach(function (s, i) {
      var box = el('div', 'step-row');
      box.appendChild(libField('Secret ' + (i + 1), s.text, 500, 2, function (v) { s.text = v; }));
      s.clues.forEach(function (c, j) {
        var row = el('div', 'clue');
        row.appendChild(libField('Clue ' + (j + 1) + ': what it shows', c.text, 300, 2, function (v) { c.text = v; }));
        var where = worldSelect('Where', 'place', c.place, function (v) { c.place = v; });
        if (where) row.appendChild(where);
        row.appendChild(libRow(gmSureBtn('Remove clue', 'Remove clue ' + (j + 1), function () { s.clues.splice(s.clues.indexOf(c), 1); libSave(); again(); })));
        box.appendChild(row);
      });
      box.appendChild(libRow(s.clues.length < 8 ? gmBtn('Add a clue', 'btn ghost', function () { s.clues.push({ uid: newUid(), text: '', place: '', found: false }); libSave(); again(); }) : null,
                             gmSureBtn('Remove secret', 'Remove secret ' + (i + 1), function () { x.secrets.splice(x.secrets.indexOf(s), 1); libSave(); again(); })));
      body.appendChild(box);
    });
    if (x.secrets.length < 20) body.appendChild(libRow(gmBtn('Add a secret', 'btn ghost', function () { x.secrets = x.secrets.concat(normTale({ secrets: [{ clues: [{}, {}, {}] }] }).secrets); libSave(); again(); })));
  });
}
function checkFold(x) {
  return planFold(x, 'check', 'Is it ready?', function () { var c = taleCheck(x); return c.filter(function (r) { return r[0]; }).length + ' of ' + c.length; }, function (body) {
    var ul = el('ul', 'plan-check');
    taleCheck(x).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) { var li = el('li', r[0] ? 'ok' : '', r[1]); li.insertBefore(el('b', null, r[0] ? '\u2713 ' : '\u25CB '), li.firstChild); li.setAttribute('aria-label', (r[0] ? 'Done: ' : 'To do: ') + r[1]); ul.appendChild(li); });
    body.appendChild(ul);
    body.appendChild(el('p', 'hint', 'These are suggestions. A story can break any of them on purpose.'));
  });
}
function taleCard(x) {
  function sub() {
    var place = placeOf(x.place), s = shapeOf(x);
    return kindName(TALE_STATES, x.state) + (s ? ' \u00B7 ' + s.name : '') + (place ? ' \u00B7 ' + nameOf(place) : '') + (x.steps.length ? ' \u00B7 ' + playSteps(x).length + (playSteps(x).length === 1 ? ' scene' : ' scenes') : '');
  }
  var li = libCard(x, function () { return taleName(x); }, sub, function () { return x.state === 'running' ? 'a' : x.one ? 'b' : 'gold'; }, function (card, redraw, retitle) {
    var body = el('div', 'plan-body'), s = shapeOf(x), check = checkFold(x), steps = stepFold(x);
    var fights = combatFold(x, function () { if (steps.open) steps.again(); else { steps.lastChild.innerHTML = ''; steps.tell(); } retitle(); });
    card.appendChild(body);
    body.appendChild(planTwo(libField('Title', x.name, 60, 0, function (v) { x.name = v; retitle(); }),
                             libSelect('Status', TALE_STATES.filter(function (s) { return s[0] !== 'running' || x.state === 'running'; }), x.state, function (v) { x.state = v; libSave(); retitle(); renderMotion(); renderRun(); })));
    body.appendChild(planTwo(libSelect('Shape', [['', 'Not chosen']].concat(TALE_SHAPES.map(function (t) { return [t.id, t.name]; })), x.shape, function (v) { x.shape = v; libSave(); redraw(); }),
                             worldSelect('Main place', 'place', x.place, function (v) { x.place = v; retitle(); })));
    if (s) body.appendChild(el('p', 'hint', s.text));
    if (s && !(x.steps.length && x.clocks.length && x.secrets.length)) body.appendChild(libRow(gmBtn('Fill in a starter outline', 'btn', function () { addOutline(x); libOpen[x.uid + ':steps'] = true; redraw(); renderMotion(); })));
    body.appendChild(libField('The hook: why the players act now', x.hook, 2000, 3, function (v) { x.hook = v; }));
    body.appendChild(libField('The stakes: what happens if they do nothing', x.stakes, 1000, 2, function (v) { x.stakes = v; }));
    body.appendChild(steps);
    body.appendChild(fights);
    body.appendChild(secretFold(x));
    body.appendChild(clockFold(x));
    body.appendChild(castFold(x));
    body.appendChild(check);
    body.appendChild(libField('Notes', x.notes, 8000, 4, function (v) { x.notes = v; }));
    body.appendChild(libRow(gmSureBtn('Delete', 'Delete ' + (x.name || 'this story'), function () { libRemove('tales', x.uid); })));
    /* The checklist follows whatever changes in the card. */
    ['input', 'change', 'click'].forEach(function (type) { body.addEventListener(type, function () { setTimeout(function () { if (check.open) check.again(); else check.tell(); }, 0); }); });
    /* The combats follow the scenes. */
    steps.addEventListener('change', function () { fights.lastChild.innerHTML = ''; if (fights.open) fights.again(); else fights.tell(); });
    steps.addEventListener('click', function () { setTimeout(function () { if (fights.open) fights.again(); else { fights.lastChild.innerHTML = ''; fights.tell(); } }, 0); });
  });
  /* The two things to do with a story, always in view. */
  var head = li.firstChild, edit = gmBtn('', 'btn ghost', function () { head.click(); });
  function word() { var open = head.getAttribute('aria-expanded') === 'true'; edit.textContent = open ? 'Close' : 'Edit'; edit.setAttribute('aria-label', edit.textContent + ' ' + taleName(x)); }
  head.addEventListener('click', word);
  word();
  li.insertBefore(libRow(gmBtn(x.state === 'running' ? 'Continue running' : 'Run', 'btn', function () { startRun(x); }, 'Run ' + taleName(x)), edit), li.lastChild);
  return li;
}

/* ---- drawing ---- */
function worldMatches() {
  var q = plainText($('worldSearch').value);
  return LIB.world.filter(function (x) { return (worldShow === 'all' || x.kind === worldShow) && plainText(x.name + ' ' + x.text + ' ' + x.goal).indexOf(q) >= 0; });
}
function renderWorld() {
  var kinds = $('worldKinds'), list;
  kinds.hidden = LIB.world.length < 5;
  if (kinds.hidden) worldShow = 'all';
  $('worldSearchBox').hidden = LIB.world.length < 8 && !$('worldSearch').value;
  kinds.innerHTML = '';
  [['all', 'All']].concat(WORLD_KINDS).forEach(function (k) {
    var b = gmBtn(k[1], 'chip', function () { worldShow = k[0]; renderWorld(); });
    b.setAttribute('aria-pressed', String(worldShow === k[0]));
    kinds.appendChild(b);
  });
  list = worldMatches();
  /* Everything together is grouped by kind. */
  $('worldList').innerHTML = '';
  WORLD_KINDS.forEach(function (k) {
    var some = list.filter(function (x) { return x.kind === k[0]; });
    if (some.length && worldShow === 'all') $('worldList').appendChild(el('li', 'res-label world-kind', WORLD_PLURAL[k[0]] + ' (' + some.length + ')'));
    some.forEach(function (x) { $('worldList').appendChild(peekRow('world', x, nameOf(x), worldSub(x), worldTone(x))); });
  });
  $('worldEmpty').hidden = list.length > 0 || !LIB.world.length;
  $('worldCount').textContent = LIB.world.length || '';
}
function planLists() {
  libList('taleList', 'taleCount', LIB.tales.filter(function (x) { return !x.one; }), taleCard);
  libList('oneList', 'oneCount', LIB.tales.filter(function (x) { return x.one; }), taleCard);
}
function renderPlans() {
  renderMode();
  renderWorld();
  renderCombats();
  renderMap();
  renderMotion();
  planLists();
  renderRun();
}
WORLD_KINDS.forEach(function (k) {
  $('worldNew').appendChild(gmBtn('+ ' + k[1], 'chip', function () { var x = normPlace({ kind: k[0], map: LIB.map.now }); $('worldSearch').value = ''; if (worldShow !== k[0]) worldShow = 'all'; if (libAdd('world', x)) openWorld(x.uid, true); }, 'New ' + k[1].toLowerCase()));
});
$('worldSearch').addEventListener('input', renderWorld);
$('clockAll').appendChild(gmSureBtn('Time passes: move every clock on', 'Move every clock on by 1', function () { allClocks().forEach(function (r) { clockSet(r.clock, r.clock.filled + 1); }); }));
$('taleNew').addEventListener('click', function () { libAdd('tales', normTale({})); });
$('oneNew').addEventListener('click', function () { libAdd('tales', normTale({ one: true })); });
