/* Conditions on characters, enemies and NPCs. A list of them is [{ id, turns, lv }], with turns 0 for until it is removed and lv its severity.
   Curses also have chk, today's Medicine check: 0 not tried, 1 held, 2 failed.
   A player's own are C.conds. Enemies, NPCs and players who are not linked keep theirs in the GM's fight (f.conds). */

function condById(id) { return ALL_CONDS.find(function (x) { return x.id === id; }); }
function condLv(id, lv) { return Math.max(1, Math.min(condById(id).max || 1, clampInt(lv) || 1)); }
/* "Bleeding (2)". The few with no levels are only the name. */
function condName(x) { var d = condById(x.id); return d.name + (d.max ? ' (' + x.lv + ')' : ''); }
/* A condition and its severity as one word, for the GM's orders: "bleeding:2". Null if it is not one. */
function condTag(id, lv) { return id + ':' + lv; }
function condUntag(s) { var p = String(s).split(':'); return condById(p[0]) ? { id: p[0], turns: 0, lv: condLv(p[0], p[1]) } : null; }
/* ---- what gives one ---- */
/* Reads a `gives`: [{ id, lv, turns, save }]. Anything unknown is dropped. */
function givesOf(s) {
  return String(s || '').split(',').map(function (t) {
    var p = t.split(':'), x = condUntag(t), d = x && condById(x.id);
    if (!x) return null;
    x.turns = d.curse || p[2] === undefined || p[2] === '' ? d.turns : Math.min(COND_TURNS, clampInt(p[2]));
    x.save = p.slice(3).join(':').slice(0, 40);
    return x;
  }).filter(Boolean);
}
function givesText(s) {
  return givesOf(s).map(function (x) { var left = condLeft(x); return (x.save ? x.save + ', or ' : '') + condName(x) + (left ? ' for ' + left : ''); }).join('. ');
}
/* Two lists to choose what an enemy's hit gives. x.gives is changed; done is called after. */
function givesPicker(x, done) {
  var box = el('div', 'gives'), now = givesOf(x.gives)[0] || null;
  function set(id, lv) { x.gives = id ? condTag(id, condLv(id, lv)) : ''; done(); draw(); }
  function draw() {
    now = givesOf(x.gives)[0] || null;
    box.innerHTML = '';
    var a = libSelect('A hit that hurts gives', [['', 'Nothing']].concat(ALL_CONDS.map(function (c) { return [c.id, c.name]; })), now ? now.id : '', function (v) { set(v, now ? now.lv : 1); box.querySelector('select').focus({ preventScroll: true }); });
    box.appendChild(a);
    var max = now ? condById(now.id).max || 1 : 1, rows = [];
    if (!now) return;
    for (var n = 1; n <= max; n++) rows.push([String(n), String(n)]);
    if (max > 1) box.appendChild(libSelect('Severity', rows, String(now.lv), function (v) { set(now.id, v); box.querySelectorAll('select')[1].focus({ preventScroll: true }); }));
    box.appendChild(el('p', 'hint', condText(condById(now.id), now.lv) + (now.turns ? ' Lasts ' + condLeft(now) + '.' : '')));
  }
  draw();
  return box;
}

function normConds(a) {
  var seen = {};
  return (Array.isArray(a) ? a : []).filter(function (x) { return x && condById(x.id) && !seen[x.id] && (seen[x.id] = true); })
    .map(function (x) { return { id: x.id, turns: condById(x.id).curse ? 0 : Math.min(COND_TURNS, clampInt(x.turns)), lv: condLv(x.id, x.lv), chk: condById(x.id).curse ? Math.min(2, clampInt(x.chk)) : 0 }; });
}
/* Short text for sending: "poisoned:1:2 prone:0:1", as id, turns and severity. */
function condPack(list) { return list.map(function (x) { return x.id + ':' + x.turns + ':' + x.lv; }).join(' '); }
function condUnpack(s) { return normConds(gmText(s, 300).split(' ').map(function (x) { var p = x.split(':'); return { id: p[0], turns: p[1], lv: p[2] }; })); }
/* The same effect twice, such as Bleeding and Cursed: Bleeding, does not add up: only the more severe one counts. */
function condWorst(list) {
  function base(x) { return condById(x.id).of || x.id; }
  return (list || []).filter(function (x, i) { return !list.some(function (y, j) { return j !== i && base(y) === base(x) && (y.lv > x.lv || (y.lv === x.lv && j < i)); }); });
}
/* Everything a list of conditions does, added up. */
function condMods(list) {
  var o = { roll: 0, hit: 0, at: 0, slow: 0, stuck: false, stun: false, mute: false };
  condWorst(list).forEach(function (x) {
    var d = condById(x.id);
    o.roll += condNum(d.roll, x.lv); o.hit += condNum(d.hit, x.lv); o.at += condNum(d.at, x.lv);
    if (d.slow) o.slow = x.lv;
    ['stuck', 'stun', 'mute'].forEach(function (k) { if (d[k]) o[k] = true; });
  });
  return o;
}
function condNames(list) { return list.map(condName).join(', '); }
function condLeft(x) { return x.turns ? x.turns + (x.turns === 1 ? ' turn' : ' turns') : ''; }
/* Adds one. Getting a condition again never makes it milder or shorter: the more severe one stays, and equal ones keep the longer time. */
function condSet(list, id, turns, lv) {
  var old = list.find(function (x) { return x.id === id; });
  lv = condLv(id, lv);
  if (condById(id).curse) turns = 0;
  if (old && old.lv > lv) return list;
  if (old && old.lv === lv) turns = old.turns && turns ? Math.max(old.turns, turns) : 0;
  return list.filter(function (x) { return x !== old; }).concat({ id: id, turns: turns, lv: lv, chk: old ? old.chk : 0 });
}
function condDrop(list, id) { return list.filter(function (x) { return x.id !== id; }); }
/* The end of their turn: one turn less on each. Returns what is left, and the names of those that ended. */
function condEnd(list) {
  var ended = [], left = [];
  list.forEach(function (x) {
    if (x.turns === 1) ended.push(condById(x.id).name); else left.push(Object.assign({}, x, { turns: Math.max(0, x.turns - 1) }));
  });
  return { list: left, ended: ended };
}
/* The start of their turn: rolls the damage of each that deals some. */
function condTick(list) {
  var n = 0, text = [];
  condWorst(list).forEach(function (x) {
    var d = condById(x.id), r = 0, i;
    if (!d.tick) return;
    for (i = 0; i < x.lv; i++) r += rand(d.tick);
    n += r;
    text.push(d.name + ' ' + x.lv + 'd' + d.tick + ' (' + r + ')');
  });
  return { n: n, text: text.join(' + ') };
}

/* ---- the character ---- */
/* What is behind a penalty to a roll, for its calculation. hit: for hit rolls, where more conditions count. */
function tiredBy(hit) {
  var m = condMods(C.conds), on = m.roll || (hit && m.hit);
  return [fatigueMods(C).all || !on ? 'Fatigue' : '', on ? 'Conditions' : ''].filter(Boolean).join(' and ');
}
function condsChanged(msg) {
  C.turn.ap = Math.min(C.turn.ap, turnAP(C));
  if (condMods(C.conds).stun) C.turn.up = 0;
  persist();
  updateSheetValues();
  refreshCombat();
  renderLoad();
  if (casting) renderCast();
  showNote('condMsg', msg || '');
}
/* Returns what happened. Unbreakable Bastion cannot be knocked down. */
function giveCond(id, turns, lv) {
  var d = condById(id), x, old = C.conds.find(function (y) { return y.id === id; });
  if (d.stand && hasFeature('unbreakable-bastion')) { showNote('condMsg', 'Unbreakable Bastion: you cannot be knocked down.'); return 'Unbreakable Bastion: you cannot be knocked down.'; }
  C.conds = condSet(C.conds, id, turns, lv);
  condsChanged('');
  x = C.conds.find(function (y) { return y.id === id; });
  if (x === old) return 'You are already ' + condName(x).toLowerCase() + ', which is worse.';
  turns = x.turns;
  return 'You are ' + condName(x).toLowerCase() + (turns ? ' for ' + condLeft(x) : '') + '. ' + condText(d, x.lv);
}
function loseCond(id) {
  var d = condById(id);
  /* Getting up takes an action during a fight. */
  if (d.stand && C.turn.active) {
    if (C.turn.ap < 1) { showNote('condMsg', 'Standing up costs 1 AP, and you have none left.'); turnNote('Standing up costs 1 AP, and you have none left.'); return; }
    C.turn.ap--;
    turnNote('Stood up: 1 AP spent.');
  }
  C.conds = condDrop(C.conds, id);
  condsChanged(d.name + (d.stand ? ': you are back on your feet.' : ' removed.'));
}
/* Everything in a `gives` that has no save to roll first, given to this character. Returns what happened. */
function takeGives(s) { return givesOf(s).map(function (x) { return giveCond(x.id, x.turns, x.lv); }).join(' '); }
/* A new day: each curse whose Medicine check was not passed gets worse. Returns what to say. */
function curseNight() {
  var worse = [];
  C.conds = C.conds.map(function (x) {
    if (!condById(x.id).curse) return x;
    var up = x.chk === 1 ? x.lv : condLv(x.id, x.lv + 1), y = Object.assign({}, x, { lv: up, chk: 0 });
    if (up > x.lv) worse.push(condName(y));
    return y;
  });
  return worse.length ? ' Your curse got worse: ' + worse.join(' and ') + '.' : '';
}
function curseDC(x) { return condNum(CURSE_DC, x.lv); }
/* Holding a curse for today: d20 + Medicine, once a day, by you or an ally. */
function holdCurse(x, score, withM1) {
  unlockAudio();
  var dc = curseDC(x), r = rand(20), m = withM1 ? rand(M1_DIE) : 0, total = r + score + m, ok = total >= dc;
  var mathText = r + plus('Medicine', score) + (m ? plus('M1', m) : '') + ' = ' + total + ' vs ' + dc;
  x.chk = ok ? 1 : 2;
  playLand(); buzz(20);
  rollHistory.unshift({ name: 'Hold ' + condName(x) + ' \u00B7 ' + (ok ? 'Success' : 'Fail'), n: 1, s: 20, tone: 'var(--a)', vals: [r], matches: 0, mult: 1, total: total, bonus: 0, stat: null, text: mathText });
  if (rollHistory.length > 12) rollHistory.pop();
  renderLog();
  condsChanged((ok ? 'The curse is held for today. ' : 'The curse is not held. It gets worse at your next full rest. ') + mathText + '.');
}
/* A disease or curse on the Character page: what it does, the day's check, and the button for when it is really gone. */
function condCard(x) {
  var d = condById(x.id), box = el('div', 'wound'), acts = el('div', 'feat-acts');
  box.appendChild(el('span', 'tech-meta', condName(x)));
  box.appendChild(el('p', 'wound-text', condText(d, x.lv)));
  if (d.curse) {
    if (x.lv >= (d.max || 1)) box.appendChild(el('p', 'wound-text', 'It cannot get any worse.'));
    else if (x.chk) box.appendChild(el('p', 'wound-text', x.chk === 1 ? 'Held for today. Check again after your next full rest.' : 'Today\u2019s check failed, so it gets worse at your next full rest.'));
    else {
      box.appendChild(el('p', 'wound-text', 'Medicine ' + curseDC(x) + ' once a day holds it. Without that, it gets worse at your next full rest.'));
      medicineRow(box, acts, function (score, m1) { holdCurse(x, score, m1); });
    }
  }
  acts.appendChild(gmSureBtn(d.curse ? 'Curse removed' : 'Cured', (d.curse ? 'Curse removed: ' : 'Cured: ') + condName(x), function () { C.conds = condDrop(C.conds, x.id); condsChanged(d.name + (d.curse ? ' is lifted.' : ' is cured.')); }));
  box.appendChild(acts);
  return box;
}
/* A row of badges. onDrop(id) makes them removable; without it they only show what is there.
   A player cannot tap away a disease or curse; who is only given on the GM's side. */
function condBadges(list, onDrop, who) {
  var row = el('div', 'conds');
  list.forEach(function (x) {
    var d = condById(x.id), can = onDrop && (who || !d.lasting), b = el(can ? 'button' : 'span', 'cond' + (d.curse ? ' curse' : ''), condName(x)), left = condLeft(x);
    if (left) b.appendChild(el('small', null, left));
    b.title = condText(d, x.lv);
    if (can) {
      b.type = 'button';
      b.appendChild(el('i', null, '\u00D7'));
      b.setAttribute('aria-label', (d.stand && !who ? 'Stand up' : 'Remove ' + condName(x)) + (who ? ' from ' + who : '') + (left ? ', ' + left + ' left' : ''));
      b.addEventListener('click', function () { onDrop(x.id); });
    }
    row.appendChild(b);
  });
  return row;
}
function renderConds() {
  var host = $('condList'), quick = $('rollConds');
  host.innerHTML = quick.innerHTML = '';
  /* In a live session the GM's device gives them, with the severity already set. */
  var live = SES.role === 'player' && C.id === SES.cid;
  $('condAdd').hidden = live;
  $('condText').textContent = live ? 'None. Attacks and the GM add these for you during a session.' : 'None. Poisoned, prone, stunned and others go here, and change your rolls by themselves.';
  $('condText').hidden = !!C.conds.length;
  quick.hidden = !C.conds.length;
  if (!C.conds.length) return;
  host.appendChild(condBadges(C.conds, loseCond));
  C.conds.forEach(function (x) { var d = condById(x.id); if (d.lasting) { host.appendChild(condCard(x)); return; } var p = el('p', 'wound-text'); p.appendChild(el('b', null, condName(x) + ': ')); p.appendChild(document.createTextNode(condText(d, x.lv))); host.appendChild(p); });
  quick.appendChild(condBadges(C.conds, loseCond));
}

/* ---- choosing one ---- */
var condPick = null; /* { add(id, turns, severity), has() } while the sheet is open */
var condFor = -1; /* turns to give it: -1 for the usual */
var condCurse = false; /* choosing among curses */
var condHow = 1; /* the severity to give it; one with fewer levels gets its worst */
function openConds(title, has, add, gm) {
  condPick = { has: has, add: add, gm: gm };
  condCurse = false;
  condFor = -1;
  condHow = 1;
  $('condTitle').textContent = title;
  drawConds();
  $('condSheet').hidden = $('condBack').hidden = false;
  $('condDone').focus({ preventScroll: true });
}
function closeConds() { $('condSheet').hidden = $('condBack').hidden = true; condPick = null; }
function condLevelBtn(n) {
  var b = el('button', 'chip', String(n));
  b.type = 'button';
  b.setAttribute('aria-pressed', String(condHow === n));
  b.setAttribute('aria-label', 'Severity ' + n);
  b.addEventListener('click', function () { condHow = n; drawConds(); $('condLevels').children[n - 1].focus({ preventScroll: true }); });
  return b;
}
/* Everything the GM has that gives a condition, so its severity comes with it: [name, gives]. */
function condSources() {
  var out = [], seen = {};
  function add(name, gives) { var t = givesText(gives), k = name + '|' + t; if (t && !seen[k]) { seen[k] = true; out.push([name, gives]); } }
  GM.list.forEach(function (f) { if (!gmPlayer(f)) add(f.name.replace(/ \d+$/, ''), f.gives); });
  LIB.foes.forEach(function (f) { add(f.name || 'Unnamed', f.gives); });
  ITEMS.forEach(function (it) { add(it.ammo ? it.ammo.label + ' coated ammo' : it.name, it.ammo ? it.ammo.gives : it.gives); });
  Object.keys(TECHNIQUES).forEach(function (k) { add(TECHNIQUES[k].name, TECHNIQUES[k].gives); });
  return out;
}
function condOpt(name, small, hint, on, fn) {
  var b = el('button', 'pop-opt cond-opt'), text = el('span');
  b.type = 'button';
  b.setAttribute('aria-pressed', String(!!on));
  text.appendChild(el('b', null, name));
  text.appendChild(el('small', null, small));
  b.appendChild(text);
  if (hint) b.appendChild(el('span', 'hint', hint));
  b.addEventListener('click', fn);
  return b;
}
function drawConds() {
  var lasts = $('condLasts'), rows = $('condRows'), have = condPick.has();
  lasts.innerHTML = rows.innerHTML = $('condLevels').innerHTML = '';
  var from = condPick.gm ? condSources() : [], kinds = $('condKinds');
  $('condFromBox').hidden = !from.length;
  $('condFrom').innerHTML = kinds.innerHTML = '';
  from.forEach(function (x) { $('condFrom').appendChild(condOpt(x[0], givesText(x[1]), '', false, function () { givesOf(x[1]).forEach(function (g) { condPick.add(g.id, g.turns, g.lv); }); closeConds(); })); });
  $('condHand').hidden = !condPick.gm;
  [[false, 'Conditions'], [true, 'Curses']].forEach(function (x) {
    var b = el('button', 'chip', x[1]);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(condCurse === x[0]));
    b.addEventListener('click', function () { condCurse = x[0]; drawConds(); });
    kinds.appendChild(b);
  });
  $('condLastsBox').hidden = condCurse;
  for (var n = 1; n <= COND_MAX; n++) $('condLevels').appendChild(condLevelBtn(n));
  [[-1, 'Usual'], [1, '1 turn'], [2, '2'], [3, '3'], [5, '5'], [0, 'Until removed']].forEach(function (x) {
    var b = el('button', 'chip', x[1]);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(condFor === x[0]));
    b.addEventListener('click', function () { condFor = x[0]; drawConds(); });
    lasts.appendChild(b);
  });
  (condCurse ? CURSES : CONDITIONS).forEach(function (d) {
    var lv = condLv(d.id, condHow), on = have.find(function (x) { return x.id === d.id; }), turns = d.curse ? 0 : condFor < 0 || d.lasting ? d.turns : condFor;
    rows.appendChild(condOpt(condName({ id: d.id, lv: lv }), condText(d, lv), on ? 'Has it' + (d.max ? ' (' + on.lv + ')' : '') : condLeft({ turns: turns }) || (d.lasting && !d.curse ? 'Until cured' : 'Until removed'), on, function () { condPick.add(d.id, turns, lv); closeConds(); }));
  });
}
['condDone', 'condBack'].forEach(function (id) { $(id).addEventListener('click', closeConds); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && condPick) closeConds(); });
$('condAdd').addEventListener('click', function () { openConds('Add a condition', function () { return C.conds; }, giveCond); });

/* ---- the GM's fight ---- */
/* A linked player's conditions live on their own device, and the GM changes them with an order. */
function gmConds(f) { var p = f.pid && SES.players[f.pid]; return p ? p.conds : f.conds; }
/* A player's hit gave this. With a save, the GM is asked how it went; without one it happens by itself. */
function gmGives(f, s) {
  givesOf(s).forEach(function (x) {
    if (x.save) f.saves = (f.saves || []).concat(x.id + ':' + x.lv + ':' + x.turns + ':' + x.save).slice(-4);
    else { f.conds = condSet(f.conds, x.id, x.turns, x.lv); gmNote(f.name, 'Is ' + condName(x).toLowerCase(), condLeft(x), gmTone(f.side)); }
  });
}
function gmSaveRow(f, s) {
  var x = givesOf(s)[0], row = el('div', 'gm-row save-row');
  function done() { f.saves.splice(f.saves.indexOf(s), 1); }
  row.appendChild(el('span', 'hint', x.save + ', or ' + condName(x)));
  row.appendChild(gmBtn('Failed', 'btn ghost', function () { done(); gmGiveCond(f, x.id, x.turns, x.lv); }, f.name + ' fails the save and is ' + condName(x).toLowerCase()));
  row.appendChild(gmBtn('Saved', 'btn ghost', function () { done(); gmNote(f.name, 'Saves against ' + condById(x.id).name.toLowerCase(), '', gmTone(f.side)); gmChanged(); }, f.name + ' passes the save'));
  return row;
}
function gmGiveCond(f, id, turns, lv) {
  if (f.pid && SES.players[f.pid]) gmOrder([f.pid], 'cond', turns, condTag(id, lv));
  else { f.conds = condSet(f.conds, id, turns, lv); gmNote(f.name, 'Is ' + condName({ id: id, lv: lv }).toLowerCase(), condLeft({ turns: turns }), gmTone(f.side)); }
  gmChanged();
}
function gmLoseCond(f, id) {
  if (f.pid && SES.players[f.pid]) gmOrder([f.pid], 'uncond', 0, id);
  else { f.conds = condDrop(f.conds, id); gmNote(f.name, 'No longer ' + condById(id).name.toLowerCase(), '', gmTone(f.side)); }
  gmChanged();
}
/* An enemy's numbers after its conditions. */
function gmAT(f) { return Math.max(0, f.at - condMods(f.conds).at); }
function gmToHit(f) { var m = condMods(f.conds); return f.hit - m.roll - m.hit; }
function gmAttacks(f) { return condMods(f.conds).stun ? 0 : ENEMY_ATTACKS; }
/* The end of someone's turn in the GM's list. Linked players' devices do their own. */
function gmCondEnd(f) {
  if (!f || !f.conds.length) return;
  var r = condEnd(f.conds);
  f.conds = r.list;
  if (r.ended.length) gmNote(f.name, 'No longer ' + r.ended.join(' or ').toLowerCase(), '', gmTone(f.side));
}
/* The start of their turn. Returns true if it defeated them. */
function gmCondStart(f) {
  var r = condTick(f.conds);
  if (!r.n) return false;
  if (!gmPlayer(f)) f.hp = Math.max(0, f.hp - r.n);
  gmNote(f.name, r.text + (gmPlayer(f) ? '. Tell them to take it.' : f.hp ? ', ' + f.hp + ' of ' + f.max + ' Health left' : ', defeated'), '\u2212' + r.n, gmTone(f.side));
  return gmDown(f);
}
function gmCondRow(f) {
  var row = condBadges(gmConds(f), function (id) { gmLoseCond(f, id); }, f.name);
  row.appendChild(gmBtn('+ Condition', 'cond add', function () { openConds('Add a condition to ' + f.name, function () { return gmConds(f); }, function (id, n, lv) { gmGiveCond(f, id, n, lv); }, true); }, 'Add a condition to ' + f.name));
  if (!(f.saves || []).length) return row;
  var box = el('div');
  box.appendChild(row);
  f.saves.forEach(function (s) { box.appendChild(gmSaveRow(f, s)); });
  return box;
}
