/* Combats the GM builds ahead of time, on the Plans page. Each is an encounter in LIB.scenes with fight set, so a scene of a story
   or a room of a place can hold one the same way as a narrative encounter. */

function combats() { return LIB.scenes.filter(function (s) { return s.fight; }); }
function sceneName(s) { return s.name || (s.fight ? 'Untitled combat' : 'Untitled encounter'); }
/* What the GM reads on the Roller while it runs. */
function sceneNotes(s) {
  if (!s.fight) return s.notes;
  return [['The ground', s.ground], ['How they fight', s.tactics], ['How it ends', s.ending], ['Reward', s.reward], ['', s.notes]]
    .filter(function (r) { return r[1].trim(); }).map(function (r) { return (r[0] ? r[0] + ': ' : '') + r[1]; }).join('\n\n');
}

/* ---- how hard it is ----
   How many players one creature is a match for, against the baselines in js/data/enemies.js: about half for a Weak one, 1 for a
   Standard one and 2 for a Tough one. It weighs Health, damage, and how often each side hits. */
function combatThreat(c, level) {
  var b = ENEMY_BASE[level].standard;
  function harm(n, die, dmg, hit) { return Math.max(0.5, n * (die + 1) / 2 + dmg) * Math.max(0.1, Math.min(0.95, (7 + hit) / 20)); }
  function tough(hp, at) { return hp / Math.max(0.15, Math.min(0.95, (30 - at) / 20)); }
  return Math.sqrt(harm(c.n, c.die, c.dmg, c.hit) / harm(b.n, b.die, b.dmg, b.hit) * tough(c.max, c.at) / tough(b.hp, b.at));
}
var COMBAT_RATINGS = [[0.7, 'Easy', 'a'], [1.25, 'Fair', 'gold'], [1.75, 'Hard', 'c'], [Infinity, 'Deadly', 'c']];
/* {name, tone}, or null while it has no enemies. Allies count as extra players. Reinforcements are included. */
function combatRating(x) {
  var foes = 0, help = x.players;
  x.foes.forEach(function (f) {
    var c = libFind('foes', f.id);
    if (!c || c.side === 'neutral') return;
    if (c.side === 'ally') help += combatThreat(c, x.level) * f.n; else foes += combatThreat(c, x.level) * f.n;
  });
  if (!foes) return null;
  var r = COMBAT_RATINGS.find(function (r) { return foes / help < r[0]; });
  return { name: r[1], tone: r[2] };
}
function combatFoes(x) {
  return x.foes.map(function (f) { var c = libFind('foes', f.id); return c ? f.n + ' \u00D7 ' + (c.name || 'Unnamed') + (f.late ? ' (later)' : '') : ''; }).filter(Boolean).join(', ');
}
function combatSub(x) { var r = combatRating(x); return (r ? r.name + ' \u00B7 ' : '') + (combatFoes(x) || 'No enemies yet'); }

/* ---- building one ---- */
/* Makes a combat and opens it. link(c) ties it to a scene or room before everything is drawn again. */
function newCombat(name, link) {
  var last = combats()[0], here = GM.list.filter(gmPlayer).length;
  var c = normScene({ fight: true, name: name, level: last ? last.level : GM.level, players: last ? last.players : here || 4 });
  if (LIB.scenes.length >= LIB_MAX.scenes) return;
  if (link) link(c);
  libAdd('scenes', c);
  openCombat(c.uid, true);
}
function openCombat(uid, edit) { openPeek('scenes', uid, edit); }
/* Everywhere else that names this combat follows along while it is edited. */
function combatChanged(x) {
  document.querySelectorAll('[data-fight="' + x.uid + '"]').forEach(function (n) { n.draw(); });
  document.querySelectorAll('option[value="' + x.uid + '"]').forEach(function (o) { o.textContent = sceneOption(x); });
}
function foeLine(c) { return 'AT ' + c.at + ' \u00B7 ' + c.max + ' Health \u00B7 d20' + plus('', c.hit) + ' \u00B7 ' + gmDice(c) + plus('', c.dmg) + (c.gives ? ' \u00B7 gives ' + givesText(c.gives) : '') + (c.side === 'enemy' ? '' : c.side === 'ally' ? ' \u00B7 On the party\u2019s side' : ' \u00B7 Neutral'); }
function combatFoeRow(x, f, redraw, changed) {
  var c = libFind('foes', f.id), box = el('div', 'step-row'), row = el('div', 'gm-row lib-line'), n = gmNumber(f.n, 'How many');
  row.appendChild(el('span', 'i-name', c ? c.name || 'Unnamed' : 'Deleted from the compendium'));
  n.addEventListener('change', function () { f.n = gmInt(n.value, 1, 20, f.n); n.value = f.n; changed(); });
  row.appendChild(n);
  row.appendChild(gmBtn('Remove', 'btn ghost', function () { x.foes.splice(x.foes.indexOf(f), 1); changed(); redraw(); }));
  box.appendChild(row);
  if (c) box.appendChild(el('span', 'hint', foeLine(c)));
  box.appendChild(planTick('Arrives later, as reinforcements', f.late, function (on) { f.late = on; changed(); }));
  return box;
}
/* A new enemy from the baselines, saved to the compendium so its numbers can be changed there. */
function combatNewFoe(x, redraw, changed) {
  var box = el('div', 'step-row'), tier = 'standard', name = el('input'), many = gmNumber('1', 'How many'), lab = el('label', 'field'), note = libNote();
  name.type = 'text'; name.maxLength = 30; name.autocomplete = 'off'; name.placeholder = 'Such as Wolf';
  lab.appendChild(el('span', null, 'New enemy'));
  lab.appendChild(name);
  box.appendChild(planTwo(lab, libSelect('Strength', ENEMY_TIERS.map(function (t) { return [t.id, t.name]; }), tier, function (v) { tier = v; })));
  box.appendChild(libRow(many, gmBtn('Add new enemy', 'btn ghost', function () {
    var t = ENEMY_TIERS.find(function (t) { return t.id === tier; }), b = ENEMY_BASE[x.level][tier];
    if (LIB.foes.length >= LIB_MAX.foes) { note.say('Your compendium is full.'); return; }
    var c = normCreature({ name: name.value.trim() || t.name + ' enemy', side: 'enemy', at: b.at, max: b.hp, hit: b.hit, n: b.n, die: b.die, dmg: b.dmg, crit: ENEMY_CRIT, aware: t.aware });
    LIB.foes.unshift(c);
    x.foes.push({ id: c.uid, n: gmInt(many.value, 1, 20, 1), late: false });
    changed();
    renderFoes();
    redraw();
  })));
  box.appendChild(note);
  return box;
}
/* The fields for one combat, in the pop-up. */
function combatForm(card, x, redraw, retitle) {
  var body = el('div', 'plan-body'), rate = el('p', 'hint');
  card.appendChild(body);
  function add(n) { body.appendChild(n); }
  function tell() {
    var r = combatRating(x);
    rate.textContent = r ? r.name + ' for ' + x.players + (x.players === 1 ? ' player' : ' players') + ' at level ' + x.level + '. This is only a guide: gear, luck and tactics matter too.' : 'Add enemies to see how hard it is.';
  }
  function changed() { libSave(); retitle(); tell(); combatChanged(x); }
  function text(label, k, max, rows) { return libField(label, x[k], max, rows, function (v) { x[k] = v; }); }
  add(libField('Title (players can see this)', x.name, 60, 0, function (v) { x.name = v; changed(); }));
  add(planTwo(libSelect('Players', [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return [String(n), String(n)]; }), String(x.players), function (v) { x.players = Number(v); changed(); }),
              libSelect('Their level', Object.keys(ENEMY_BASE).map(function (n) { return [n, 'Level ' + n]; }), String(x.level), function (v) { x.level = Number(v); changed(); })));
  add(rate);
  add(el('div', 'res-label', 'Who is fighting'));
  x.foes.forEach(function (f) { add(combatFoeRow(x, f, redraw, changed)); });
  if (x.foes.length < 20) {
    if (LIB.foes.length) add(libSelect('Add from your compendium', [['', 'Choose']].concat(LIB.foes.map(function (c) { return [c.uid, c.name || 'Unnamed']; })), '', function (v) { x.foes.push({ id: v, n: 1, late: false }); changed(); redraw(); }));
    add(combatNewFoe(x, redraw, changed));
  }
  add(readField('Read aloud as it starts (players can see this)', x, 3));
  add(planFold(x, 'plan', 'Battle plan', function () { return [x.ground, x.tactics, x.ending, x.reward, x.notes].filter(function (t) { return t.trim(); }).length + ' of 5'; }, function (inner, again, count) {
    inner.addEventListener('input', function () { count(); });
    inner.appendChild(text('The ground: cover, hazards, things to use', 'ground', 1000, 2));
    inner.appendChild(text('How they fight', 'tactics', 1000, 2));
    inner.appendChild(text('How it ends: do they flee, surrender or change sides?', 'ending', 1000, 2));
    inner.appendChild(text('Reward', 'reward', 500, 2));
    inner.appendChild(text('Other notes', 'notes', 4000, 2));
  }));
  var used = combatUses(x);
  if (used.length) add(el('p', 'hint', 'Used in: ' + used.join(', ') + '.'));
  else if (LIB.tales.length) add(el('p', 'hint', 'Not in a story yet. Open an adventure, then slot this in under Combats.'));
  add(libRow(gmBtn('Put on the Roller', 'btn', function () { startScene(x); }),
             gmBtn('Copy', 'btn ghost', function () { var c = normScene(Object.assign({}, x, { uid: '', name: (sceneName(x) + ' copy').slice(0, 60) })); if (libAdd('scenes', c)) openCombat(c.uid, true); }),
             gmSureBtn('Delete', 'Delete ' + sceneName(x), function () { libRemove('scenes', x.uid); })));
  tell();
}
function combatUses(x) {
  var out = LIB.tales.filter(function (t) { return t.steps.some(function (s) { return s.scene === x.uid; }); }).map(function (t) { return t.name || 'Untitled'; });
  worldOf('place').forEach(function (p) { p.areas.forEach(function (a) { if (a.scene === x.uid) out.push((a.name || 'a room') + ' (' + nameOf(p) + ')'); }); });
  LIB.hexes.forEach(function (h) { if (h.scene === x.uid) out.push('the map (' + hexTitle(h).toLowerCase() + ')'); });
  return out;
}

/* ---- slotting them into stories ---- */
/* The combats a story uses, from its scenes and from the rooms of its places: {fight, steps, where}, one for each combat. */
function taleCombats(x) {
  var out = [];
  function add(id, step, where) {
    var c = libFind('scenes', id), r = out.find(function (o) { return o.fight === c; });
    if (!c || !c.fight) return;
    if (!r) { r = { fight: c, steps: [], where: [] }; out.push(r); }
    if (step) r.steps.push(step);
    r.where.push(where);
  }
  x.steps.forEach(function (s, i) { add(s.scene, s, 'Scene ' + (i + 1)); });
  taleWorld(x).forEach(function (p) { if (p.kind === 'place') p.areas.forEach(function (a) { add(a.scene, null, (a.name || 'A room') + ' in ' + nameOf(p)); }); });
  return out;
}
function combatLine(r, again) {
  var box = el('div', 'step-row'), name = el('b'), sub = el('span', 'hint'), words = el('div', 'clock-words');
  words.appendChild(name);
  words.appendChild(sub);
  words.dataset.fight = r.fight.uid;
  words.draw = function () { name.textContent = sceneName(r.fight); sub.textContent = r.where.join(', ') + ' \u00B7 ' + combatSub(r.fight); };
  words.draw();
  box.appendChild(words);
  box.appendChild(libRow(gmBtn('Open', 'btn ghost', function () { openCombat(r.fight.uid); }, 'Open ' + sceneName(r.fight)),
    gmBtn('Put on the Roller', 'btn ghost', function () { startScene(r.fight); }, 'Put ' + sceneName(r.fight) + ' on the Roller'),
    r.steps.length ? gmBtn('Take out', 'btn ghost', function () { r.steps.forEach(function (s) { s.scene = ''; }); libSave(); again(); }, 'Take ' + sceneName(r.fight) + ' out of this story') : null));
  return box;
}
/* onChange redraws the story's scenes, which hold the combats. */
function combatFold(x, onChange) {
  return planFold(x, 'fights', 'Combats', function () { return countText(taleCombats(x)); }, function (body, again) {
    var mine = taleCombats(x), left = combats().filter(function (c) { return !mine.some(function (r) { return r.fight === c && r.steps.length; }); });
    /* Fills a combat scene that has none yet, or adds a scene for it. */
    function slot(c) {
      var s = x.steps.find(function (s) { return s.kind === 'fight' && !s.scene; });
      if (s) s.scene = c.uid; else x.steps = x.steps.concat(normTale({ steps: [{ kind: 'fight', text: c.name, scene: c.uid }] }).steps).slice(0, 60);
    }
    body.appendChild(el('p', 'hint', 'Slotting one in fills the first combat scene without a fight, or adds a new scene. You can also choose one in any scene or room.'));
    mine.forEach(function (r) { body.appendChild(combatLine(r, function () { again(); onChange(); })); });
    if (left.length) body.appendChild(libSelect('Slot in a combat', [['', 'Choose one you have built']].concat(left.map(function (c) { return [c.uid, sceneOption(c)]; })), '', function (v) { slot(libFind('scenes', v)); libSave(); again(); onChange(); }));
    body.appendChild(libRow(gmBtn('Build a new combat', 'btn ghost', function () { newCombat('', slot); })));
  });
}
function sceneOption(s) { return (s.fight ? 'Combat: ' : '') + sceneName(s); }
/* Chooses a combat or narrative encounter for a scene or room, or builds a new combat for it. */
function sceneSelect(value, onPick) {
  var rows = combats().concat(LIB.scenes.filter(function (s) { return !s.fight; })).map(function (s) { return [s.uid, sceneOption(s)]; });
  return libSelect('Combat or encounter', [['', 'None'], ['+', 'Build a new combat']].concat(rows), libFind('scenes', value) ? value : '', function (v) {
    if (v === '+') newCombat('', function (c) { onPick(c.uid, true); }); else { onPick(v); libSave(); }
  });
}

function renderCombats() {
  libList('combatList', 'combatCount', combats(), function (x) { var r = combatRating(x); return peekRow('scenes', x, sceneName(x), combatSub(x), r ? r.tone : 'gold'); });
  $('combatEmpty').hidden = combats().length > 0;
}
$('combatNew').addEventListener('click', function () { newCombat(''); });
