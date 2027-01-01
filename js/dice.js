/* The dice tray: weapon attacks, damage, poison, undo and the roll log. */

var diceEl = $('dice'), calcEl = $('calc'), chipEl = $('multChip'), titleEl = $('trayTitle'), subEl = $('traySub'),
    againEl = $('again'), logEl = $('log');
var current = null, token = 0, timers = [], rollHistory = [], undoStack = [], redoStack = [];

function dieEl(sides, cls) {
  var d = document.createElement('div');
  d.className = 'die d' + sides + (cls ? ' ' + cls : '');
  var f = document.createElement('div');
  f.className = 'face';
  d.appendChild(f);
  return d;
}

var NUM_WORDS = { 2: 'two', 3: 'three', 4: 'four', 5: 'five' };
var MATCH_NAMES = { 2: 'Pair', 3: 'Triple', 4: 'Four alike', 5: 'Five alike' };

function analyze(finals, w) {
  var counts = {}, max = 0, groups = 0;
  finals.forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
  Object.keys(counts).forEach(function (k) { if (counts[k] > max) max = counts[k]; });
  Object.keys(counts).forEach(function (k) { if (counts[k] === max) groups++; });
  var mult = max >= 2 ? (w.mult[max] || 1) : 1;
  var label = max >= 2 ? ((max === 2 && groups >= 2) ? 'Two pair' : (MATCH_NAMES[max] || (max + ' alike'))) : '';
  var vals = max >= 2 ? Object.keys(counts).filter(function (k) { return counts[k] === max; }).map(Number).sort(function (x, y) { return x - y; }) : [];
  var all = Object.keys(counts).filter(function (k) { return counts[k] >= 2; }).map(Number).sort(function (x, y) { return x - y; });
  return { counts: counts, max: max, mult: mult, label: label, vals: vals, all: all };
}

function miniDie(sides) {
  var d = dieEl(sides, 'sm');
  return d;
}

function showLegend() {
  diceEl.innerHTML = '';
  [4, 6, 8, 12].forEach(function (s) {
    var d = dieEl(s, 'ghost');
    d.querySelector('.face').textContent = 'd' + s;
    d.querySelector('.face').style.background = 'rgba(255,255,255,.18)';
    d.querySelector('.face').style.color = 'var(--tray-fg)';
    diceEl.appendChild(d);
  });
}

/* Cancel any roll in flight and return the tray to its starting state. */
function resetTray() {
  clearTimers();
  ++token;
  endCast();
  current = null;
  document.getElementById('tray').style.removeProperty('--tone');
  titleEl.textContent = 'Pick a weapon';
  subEl.textContent = 'Dice tray';
  calcEl.textContent = 'Tap a weapon or technique to get it ready.';
  clearResult();
  chipEl.hidden = true;
  againEl.innerHTML = '';
  againEl.hidden = true;
  showLegend();
}

/* The big, easy to read outcome of a roll, such as "10 damage". Its calculation goes in the roll log. */
function setResult(n, unit, extra) {
  var box = $('trayResult');
  box.innerHTML = '';
  if (n !== '') box.appendChild(el('b', null, String(n)));
  if (unit) box.appendChild(el('span', null, unit));
  if (extra) box.appendChild(el('small', null, extra));
}
/* Empties the outcome and the note under it. */
function clearResult() { setResult('', ''); $('dmg').textContent = ''; dropDeal(); }

function clearTimers() { endPick(); timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; }

function addSparks(d) {
  ['s1', 's2', 's3'].forEach(function (c) {
    var s = document.createElement('span');
    s.className = 'spark ' + c;
    d.appendChild(s);
  });
}

/* Undo: each roll keeps a snapshot of the tray from before it, the ammo it used and its log entry. */
function takeSnap() {
  endPick();
  return {
    title: titleEl.textContent, sub: subEl.textContent, dice: diceEl.innerHTML, calc: calcEl.textContent, dmg: $('dmg').textContent, result: $('trayResult').innerHTML,
    chipHidden: chipEl.hidden, chipClass: chipEl.className, chipText: chipEl.textContent,
    tone: document.getElementById('tray').style.getPropertyValue('--tone'),
    cur: current ? { skill: current.skill, perform: current.perform, w: current.w, uid: current.uid, tech: current.tech, mode: current.mode, ammoItem: current.ammoItem, m: current.m, wb: current.wb, hit: current.hit, aim: current.aim, shot: current.shot, phase: current.phase } : null
  };
}

/* A roll still in flight has not logged yet, so undoing the next roll returns to the state before it. */
function pushUndo(ammoId, energy) {
  var top = undoStack[undoStack.length - 1];
  var en = { snap: (top && !top.logged) ? top.snap : takeSnap(), ammoId: ammoId, energy: energy || 0, logged: false, hist: null };
  undoStack.push(en);
  redoStack = [];
  if (undoStack.length > 10) undoStack.shift();
  updateUndoBtn();
  return en;
}

function logRoll(en, h) { en.logged = true; en.hist = h; rollHistory.unshift(h); }

/* Spell and performance rolls cannot be undone, so both buttons are off while a spell is in the tray or a performance die is rolling. */
function updateUndoBtn() {
  var spell = (!!casting && !!casting.dice) || perfRolling();
  $('undoBtn').disabled = spell || !undoStack.length;
  $('redoBtn').disabled = spell || !redoStack.length;
}

function restoreSnap(sn) {
  clearTimers();
  ++token;
  endCast();
  titleEl.textContent = sn.title; subEl.textContent = sn.sub; diceEl.innerHTML = sn.dice;
  calcEl.textContent = sn.calc; $('dmg').textContent = sn.dmg; $('trayResult').innerHTML = sn.result;
  chipEl.hidden = sn.chipHidden; chipEl.className = sn.chipClass; chipEl.textContent = sn.chipText;
  if (sn.tone) document.getElementById('tray').style.setProperty('--tone', sn.tone);
  document.querySelectorAll('.weapon').forEach(function (x) { x.classList.remove('active'); });
  againEl.innerHTML = '';
  againEl.hidden = true;
  if (sn.cur && sn.cur.skill) { current = { skill: sn.cur.skill, phase: sn.cur.phase }; showSkillActions(); return; }
  if (sn.cur && sn.cur.perform) { current = { perform: sn.cur.perform }; renderPerfTray(); return; }
  var btn = sn.cur ? document.querySelector('.weapon[data-uid="' + sn.cur.uid + '"]') : null;
  if (!sn.cur || !btn) { current = null; return; }
  current = { w: sn.cur.w, btn: btn, uid: sn.cur.uid, tech: sn.cur.tech, mode: sn.cur.mode, ammoItem: sn.cur.ammoItem, m: sn.cur.m, wb: sn.cur.wb, hit: sn.cur.hit, aim: sn.cur.aim, shot: sn.cur.shot, phase: sn.cur.phase };
  btn.classList.add('active');
  if (attackOpen() && current.m) ({ ask: showAsk, hit: showActions, miss: showMiss })[current.phase](current.w, current.m, current.wb);
  else if (current.phase === 'after') showAfterDamage(current.w, btn);
  else if (current.phase === 'primed') showPrimed();
  else if (current.phase === 'cast') loadSpell(current.tech, current.uid);
}

function undoRoll() {
  var top = undoStack[undoStack.length - 1];
  if (top && top.sent) { turnNote('That damage has already gone to the GM. Ask them to heal it back.'); return; }
  var en = undoStack.pop();
  if (!en) return;
  dropDeal();
  /* A finished roll can be redone: keep the tray as it ended up. A roll cancelled mid-flight cannot. */
  if (en.logged) { en.after = takeSnap(); redoStack.push(en); }
  if (en.hist) { var i = rollHistory.indexOf(en.hist); if (i >= 0) rollHistory.splice(i, 1); }
  if (en.ammoId) giveAmmoBack(en.ammoId);
  if (en.energy) changeEnergy(-en.energy);
  restoreSnap(en.snap);
  renderLog();
  updateUndoBtn();
}
function redoRoll() {
  var en = redoStack.pop();
  if (!en) return;
  if (en.ammoId && ammoStack(en.ammoId)) useAmmo(itemOf(en.ammoId));
  if (en.energy) changeEnergy(en.energy);
  if (en.hist) rollHistory.unshift(en.hist);
  undoStack.push(en);
  restoreSnap(en.after);
  renderLog();
  updateUndoBtn();
}
$('undoBtn').addEventListener('click', undoRoll);
$('redoBtn').addEventListener('click', redoRoll);

function rollInFlight() { if (perfRolling()) return true; var last = undoStack[undoStack.length - 1]; return !!last && !last.logged && !last.cancelled; }

/* Load a weapon, or a technique with a weapon, into the tray. Nothing is rolled or spent until its Roll button is tapped. */
function prime(w, btn, tech, mode) {
  if (rollInFlight() || castBusy()) return;
  endCast();
  if (w.type === 'ranged' && !resolveAmmo(w)) { showOutOfAmmo(w, btn); return; }
  loadTray(w, btn, w, (tech ? techLabel(tech, mode) + ' \u00B7 ' + tech.cost + ' Energy \u00B7 ' : ''), 'Ready to roll.');
  current.tech = tech || null;
  current.mode = mode || null;
  showPrimed();
  turnNote(actionBlock(tech ? 'technique' : 'attack'));
}
/* An implement cannot roll by itself, so the tray asks for a spell. The next spell selected uses this implement.
   If a spell is already waiting to be rolled, it changes to this implement. */
function primeImplement(it, btn) {
  if (rollInFlight() || castBusy()) return;
  if (casting && !casting.dice) { loadSpell(casting.t, btn.dataset.uid); return; }
  var spells = techniquesOf(C).some(function (t) { return t.spell; });
  loadTray(it, btn, it.dice, '', spells ? 'Select a spell to cast first.' : 'Your class has no spells to cast yet.');
  current.phase = 'implement';
  againEl.innerHTML = '';
  againEl.hidden = true;
  turnNote('');
}
/* A hit still waiting for its damage can be brought back with undo. */
function keepAttack() { if (current && (current.phase === 'ask' || current.phase === 'hit')) { pushUndo(null).logged = true; updateUndoBtn(); } }
/* Shows an item in the tray with its dice (n, s) not rolled yet. */
function loadTray(w, btn, dice, prefix, msg) {
  keepAttack();
  clearTimers();
  ++token;
  endCast();
  current = { w: w, btn: btn, uid: btn.dataset.uid, tech: null, mode: null, ammoItem: null };
  document.querySelectorAll('.weapon.active').forEach(function (x) { x.classList.remove('active'); });
  btn.classList.add('active');
  pinTray();
  document.getElementById('tray').style.setProperty('--tone', w.cls.tone);
  titleEl.textContent = w.name;
  subEl.textContent = prefix + dice.n + 'd' + dice.s + (w.cls.id ? ' \u00B7 Class ' + w.cls.id : '');
  calcEl.textContent = msg;
  clearResult();
  chipEl.hidden = true;
  diceEl.innerHTML = '';
  for (var i = 0; i < dice.n; i++) {
    var d = dieEl(dice.s, 'waiting');
    d.querySelector('.face').textContent = '?';
    diceEl.appendChild(d);
  }
}
function showPrimed() {
  current.phase = 'primed';
  showHitButton(function () { roll(current.w, current.btn, current.tech, current.mode); });
}

function roll(w, btn, tech, mode) {
  var shot = null, left = 0;
  /* A second tap while dice are still rolling must not spend another point. */
  if (rollInFlight()) return;
  var why = actionBlock(tech ? 'technique' : 'attack');
  if (why) { turnNote(why); return; }
  if (aimMissing()) { turnNote('Choose a target first.'); return; }
  var aim = aimTaken();
  if (tech && currentEnergy() < tech.cost) { turnNote('Not enough Energy for ' + tech.name + '. It costs ' + tech.cost + ' and you have ' + currentEnergy() + '.'); return; }
  if (w.type === 'ranged') {
    shot = resolveAmmo(w);
    if (!shot) { showOutOfAmmo(w, btn); return; }
  }
  var entry = pushUndo(shot ? shot.id : null, tech ? tech.cost : 0);
  turnNote(spendAction() === 'up' ? 'Opportunity attack: 1 UP spent.' : 'Attack: 1 AP spent.');
  clearTimers();
  unlockAudio();
  var my = ++token, flank = current && current.flank ? 1 : 0;
  current = { w: w, btn: btn, uid: btn.dataset.uid, tech: tech || null, mode: mode || null, ammoItem: shot, aim: aim };
  if (shot) left = useAmmo(shot);
  if (tech) changeEnergy(tech.cost);
  document.querySelectorAll('.weapon.active').forEach(function (x) { x.classList.remove('active'); });
  btn.classList.add('active');
  document.getElementById('tray').style.setProperty('--tone', w.cls.tone);

  titleEl.textContent = w.name;
  subEl.textContent = (tech ? techLabel(tech, mode) + ' · ' : '') + w.n + 'd' + w.s + ' · Class ' + w.cls.id + (shot ? ' \u00B7 ' + shot.name + ' (' + left + ' left)' : '');
  calcEl.textContent = '';
  clearResult();
  chipEl.hidden = true;
  againEl.hidden = true;
  diceEl.innerHTML = '';

  var finals = [];
  for (var i = 0; i < w.n; i++) finals.push(rand(w.s));
  var els = finals.map(function () {
    var d = dieEl(w.s, 'rolling');
    d.querySelector('.face').textContent = rand(w.s);
    diceEl.appendChild(d);
    return d;
  });

  var flicker = setInterval(function () {
    els.forEach(function (d) {
      if (d.classList.contains('rolling')) d.querySelector('.face').textContent = rand(w.s);
    });
  }, 70);
  timers.push(flicker);

  var base = reduce ? 120 : 520, step = reduce ? 40 : 150;
  playRattle((base + (w.n - 1) * step) / 1000);
  els.forEach(function (d, i) {
    timers.push(setTimeout(function () {
      if (my !== token) return;
      d.classList.remove('rolling');
      d.querySelector('.face').textContent = finals[i];
      d.classList.add('land');
      if (finals[i] === w.s) d.classList.add('max');
      else if (finals[i] === 1) d.classList.add('min');
      playLand();
      buzz(10);
    }, base + i * step));
  });

  timers.push(setTimeout(function () {
    if (my !== token) return;
    clearInterval(flicker);
    var m = analyze(finals, w), wb = weaponBonus(w);
    var acc = (mode && mode.accuracy ? mode.accuracy : 0) + flank;
    featuresOf(C).forEach(function (f) { acc += f.acc || 0; });
    var h = { name: (tech ? techLabel(tech, mode) + ' · ' : '') + w.name, n: w.n, s: w.s, tone: w.cls.tone, vals: finals, matches: m.max, mult: m.mult, nocrit: w.nocrit, bonus: wb.value, innate: hitInnate(), acc: acc, hurt: woundMods(C).acc, tired: tiredHit(), by: tiredBy(true), stat: wb.id };
    h.total = hitTotal(h);
    current.hit = h;
    markMatches(els, finals, m);
    showHit(w, h, m, wb);
    logRoll(entry, h);
    if (rollHistory.length > 12) rollHistory.pop();
    renderLog();
    buzz(25);
  }, base + (els.length - 1) * step + 260));
}

/* A finished hit roll is its log entry, kept in current.hit so that a die can still be rerolled. */
function hitTotal(h) { return h.vals.reduce(function (a, b) { return a + b; }, 0) + h.bonus + h.innate + h.acc + h.hurt + h.tired; }
/* Colours each group of matching dice. */
function markMatches(els, vals, m) {
  if (!m.all.length) return;
  els.forEach(function (d, i) {
    var gi = m.all.indexOf(vals[i]);
    if (gi < 0) return;
    d.style.setProperty('--mc', 'var(--match' + (gi === 0 ? '' : '-' + (gi + 1)) + ')');
    d.classList.remove('land', 'max', 'min'); void d.offsetWidth; d.classList.add('match'); addSparks(d);
  });
  playClink(Math.min(m.all.length, 3));
}
/* The match and the sum, then the question of whether it hit. */
function showHit(w, h, m, wb) {
  var matched = m.vals.map(function (k) { return k + 's'; }).join(' & ');
  chipEl.hidden = false;
  chipEl.className = 'mult-chip' + (m.mult > 1 ? '' : ' none');
  chipEl.textContent = m.max >= 2 ? m.max + ' matching (' + matched + ')' + (w.nocrit ? ' \u00B7 no crit' : ' · ×' + m.mult) : 'No match';
  calcEl.textContent = h.vals.join(' + ') + (h.stat ? plus('half ' + STAT_SHORT[h.stat], h.bonus) : '') + (h.innate ? plus('Innate', h.innate) : '') + (h.acc ? plus('Accuracy', h.acc) : '') + (h.hurt ? plus('Wound', h.hurt) : '') + (h.tired ? plus(h.by || 'Fatigue', h.tired) : '') + ' = ' + h.total;
  showAsk(w, m, wb);
}

/* ---- did it hit? ----
   A finished attack roll is 'ask' until the player says whether it hit, then 'hit' (damage choices) or 'miss'.
   Features that change a hit roll, such as rerolls, are offered while asking. */
function attackOpen() { return !!current && (current.phase === 'ask' || current.phase === 'hit' || current.phase === 'miss'); }
/* Notes the answer in the roll log. */
function setVerdict(v) {
  if (!current.hit || (current.hit.verdict || '') === v) return;
  current.hit.verdict = v;
  renderLog();
}
function showAsk(w, m, wb, note) {
  var n = current.hit.total, x = null;
  current.m = m; current.wb = wb; current.phase = 'ask';
  /* In a live fight the GM's device checks the roll against the chosen target (js/aim.js). */
  if (current.aim && current.aim.length && sesHoldsTurn()) {
    x = current.shot;
    if (!x || x.n !== n) x = current.shot = aimShot(n, current.aim, (current.tech ? current.tech.name + ' with ' : '') + w.name);
    if (x.v) {
      (shotHits(x).length ? showActions : showMiss)(w, m, wb);
      if (note) $('dmg').textContent = note + ' ' + $('dmg').textContent;
      return;
    }
  }
  setVerdict('');
  setResult(n, 'to hit');
  $('dmg').textContent = (note ? note + ' ' : '') + (x && !x.late ? shotWaitText(x) : (x ? 'No answer from the GM\u2019s device, so ask if it hits ' + shotNames(x) + '.' : 'Hits AT ' + n + ' or lower. A target with DT can roll to dodge and must beat ' + n + '.'));
  againEl.innerHTML = '';
  if (!x || x.late) {
    addAction('Hit?', function () { showActions(w, m, wb); });
    addAction('Miss?', function () { showMiss(w, m, wb); });
  }
  addReroll(w);
  againEl.hidden = !againEl.firstChild;
  renderAim();
}
/* Offers a feature that rerolls a hit die, such as Crowd Pleaser. */
function addReroll(w) {
  var again = rerollPart();
  if (!again || w.type !== 'melee' || C.used[again.key]) return;
  addAction(again.name + ': reroll a die', function () { useLife(again); });
  againEl.lastChild.classList.add('ghost');
}
/* Whether the GM's device answered for the attack in the tray, so the player has no answer of their own to change. */
function shotAnswered() { return !!current.shot && !!current.shot.v; }
function showMiss(w, m, wb) {
  current.m = m; current.wb = wb; current.phase = 'miss';
  setVerdict('Missed');
  current.pick = [];
  setResult('', 'Missed');
  $('dmg').textContent = shotAnswered() ? current.hit.total + ' to hit. ' + shotText(current.shot) : '';
  showHitButton(function () { roll(w, current.btn); });
  if (shotAnswered()) addReroll(w); else addBack(w, m, wb);
}
/* For a wrong tap: asks again without rolling anything. */
function addBack(w, m, wb) {
  addAction('Back', function () { redoStack = []; updateUndoBtn(); showAsk(w, m, wb); });
  againEl.lastChild.classList.add('ghost');
}

/* ---- rerolling one hit die ---- */
var picking = null;
function canPick() { return attackOpen() && !!current.hit && current.w.type === 'melee' && !rollInFlight(); }
/* Makes the dice of a finished melee hit roll tappable. name is the feature, and onUse runs once a die is chosen. */
function startPick(name, onUse) {
  picking = { name: name, onUse: onUse };
  diceEl.classList.add('picking');
  Array.prototype.forEach.call(diceEl.children, function (d, i) {
    d.setAttribute('role', 'button');
    d.setAttribute('tabindex', '0');
    d.setAttribute('aria-label', 'Reroll the ' + current.hit.vals[i]);
  });
  $('dmg').textContent = name + ': tap the die you want to reroll.';
  renderAim();
  againEl.innerHTML = '';
  addAction('Cancel', function () { endPick(); showAsk(current.w, current.m, current.wb); });
}
function endPick() {
  if (!picking) return;
  picking = null;
  diceEl.classList.remove('picking');
  Array.prototype.forEach.call(diceEl.children, function (d) { ['role', 'tabindex', 'aria-label'].forEach(function (a) { d.removeAttribute(a); }); });
  $('dmg').textContent = '';
}
/* The new result always replaces the old one. It is part of the same attack, so undo takes back both. */
function rerollDie(i) {
  var name = picking.name, use = picking.onUse, h = current.hit, w = current.w, wb = current.wb, was = h.vals[i], now = rand(w.s);
  var entry = undoStack[undoStack.length - 1], els = Array.prototype.slice.call(diceEl.children), d = els[i], face = d.querySelector('.face');
  clearTimers();
  unlockAudio();
  use();
  var my = ++token;
  redoStack = [];
  if (entry) entry.logged = false;   /* counts as a roll in flight until it lands */
  updateUndoBtn();
  againEl.hidden = true;
  els.forEach(function (x, k) {
    x.classList.remove('land', 'max', 'min', 'match');
    x.style.removeProperty('--mc');
    x.querySelectorAll('.spark').forEach(function (s) { s.remove(); });
    if (k !== i && h.vals[k] === w.s) x.classList.add('max');
    else if (k !== i && h.vals[k] === 1) x.classList.add('min');
  });
  d.classList.add('rolling');
  var flicker = setInterval(function () { face.textContent = rand(w.s); }, 70), wait = reduce ? 120 : 620;
  timers.push(flicker);
  playRattle(wait / 1000);
  timers.push(setTimeout(function () {
    if (my !== token) return;
    clearInterval(flicker);
    d.classList.remove('rolling');
    face.textContent = now;
    d.classList.add('land');
    if (now === w.s) d.classList.add('max');
    else if (now === 1) d.classList.add('min');
    playLand();
    buzz(20);
    h.vals = h.vals.slice();
    h.vals[i] = now;
    var m = analyze(h.vals, w);
    h.matches = m.max;
    h.mult = m.mult;
    h.total = hitTotal(h);
    h.note = name + ': ' + was + ' \u2192 ' + now;
    if (entry) entry.logged = true;
    markMatches(els, h.vals, m);
    showHit(w, h, m, wb);
    showAsk(w, m, wb, name + ': rerolled a ' + was + ' into a ' + now + '.');
    renderLog();
  }, wait));
}
function pickDie(e) {
  var d = picking && e.target.closest ? e.target.closest('.die') : null, i = d ? Array.prototype.indexOf.call(diceEl.children, d) : -1;
  if (i < 0) return;
  e.preventDefault();
  rerollDie(i);
}
diceEl.addEventListener('click', pickDie);
diceEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') pickDie(e); });

function renderLog() {
  $('logMore').hidden = rollHistory.length <= 4;
  logEl.innerHTML = '';
  if (!rollHistory.length) {
    var e = document.createElement('li');
    e.className = 'empty-log';
    e.style.cssText = 'background:none;border:0;padding:6px 0';
    e.textContent = 'Your rolls will stack up here, newest first.';
    logEl.appendChild(e);
    return;
  }
  rollHistory.forEach(function (h) {
    var li = document.createElement('li');
    li.style.setProperty('--tone', h.tone);
    li.innerHTML = '<span class="l-name"></span><span class="l-total"></span><span class="l-vals"></span>';
    li.querySelector('.l-name').innerHTML = '';
    li.querySelector('.l-name').appendChild(document.createTextNode(h.name));
    var sm = document.createElement('small');
    sm.textContent = h.n ? h.n + 'd' + h.s : 'No roll';
    li.querySelector('.l-name').appendChild(sm);
    if (h.matches >= 2) {
      var mt = document.createElement('span');
      mt.className = 'l-mult';
      mt.textContent = h.matches + ' match · ' + (h.nocrit ? 'no crit' : '×' + h.mult);
      li.querySelector('.l-name').appendChild(mt);
    }
    li.querySelector('.l-total').textContent = h.total;
    li.querySelector('.l-vals').textContent = h.text || (h.vals.join(' + ') + (h.stat ? plus('half ' + STAT_SHORT[h.stat], h.bonus) : '') + (h.innate ? plus('Innate', h.innate) : '') + (h.acc ? plus('Accuracy', h.acc) : '') + (h.hurt ? plus('Wound', h.hurt) : '') + (h.tired ? plus(h.by || 'Fatigue', h.tired) : '')) + (h.note ? ' \u00B7 ' + h.note : '') + (h.verdict ? ' \u00B7 ' + h.verdict : '');
    logEl.appendChild(li);
  });
}

/* A weapon's damage dice: one for common, up to five for legendary. */
function rollDamageDice(w) {
  var vals = [], sum = 0;
  while (vals.length < w.rarity.dice) vals.push(rand(w.dmg));
  vals.forEach(function (v) { sum += v; });
  return { vals: vals, sum: sum, text: vals.join(' + ') };
}

/* Damage, crit and effect rolls replace the hit roll in the tray and on the weapon. A crit multiplies the total of the weapon's dice. */
function doDamage(w, btn, wb, mult, effect) {
  var entry = pushUndo(null);
  clearTimers();
  unlockAudio();
  var my = ++token;
  var kind = effect ? 'Effect' : (mult > 1 ? 'Crit damage' : 'Damage');
  var tech = current && current.tech, mode = current && current.mode;
  var extra = tech && tech.bonusDamage ? statOf(tech.bonusDamage) : 0;
  var xd = mode && mode.damageDie ? mode.damageDie : 0;
  var wd = woundMods(C).dmgDie, r3 = wd ? rand(wd) : 0;
  var hurt = rollDamageDice(w), r2 = xd ? rand(xd) : 0, ambush = ambushDamage(), total = Math.max(0, hurt.sum * mult + wb.damage + extra + ambush + r2 - r3);
  var tail = (mult > 1 ? ' ×' + mult : '') + (wb.id ? plus(STAT_SHORT[wb.id], wb.damage) : '') + (extra ? plus(STAT_SHORT[tech.bonusDamage], extra) + ' (' + tech.name + ')' : '') + (ambush ? plus('Ambush', ambush) : '') + (xd ? ' + ' + r2 + ' (d' + xd + ')' : '') + (wd ? plus('', -r3) + ' (d' + wd + ' wound)' : '');
  subEl.textContent = (tech ? techLabel(tech, mode) + ' · ' : '') + kind + ' · ' + dmgDice(w) + (xd ? ' + d' + xd : '');
  calcEl.textContent = '';
  clearResult();
  chipEl.hidden = true;
  againEl.hidden = true;
  diceEl.innerHTML = '';
  var ds = hurt.vals.map(function () {
    var d = dieEl(w.dmg, 'rolling');
    d.querySelector('.face').textContent = rand(w.dmg);
    diceEl.appendChild(d);
    return d;
  });
  var d2 = null;
  if (xd) { d2 = dieEl(xd, 'rolling'); d2.querySelector('.face').textContent = rand(xd); diceEl.appendChild(d2); }
  var d3 = null;
  if (wd) { d3 = dieEl(wd, 'rolling'); d3.querySelector('.face').textContent = rand(wd); diceEl.appendChild(d3); }
  var flicker = setInterval(function () {
    if (d3) d3.querySelector('.face').textContent = rand(wd);
    ds.forEach(function (d) { d.querySelector('.face').textContent = rand(w.dmg); });
    if (d2) d2.querySelector('.face').textContent = rand(xd);
  }, 70);
  timers.push(flicker);
  var wait = reduce ? 120 : 620;
  playRattle(wait / 1000);
  timers.push(setTimeout(function () {
    if (my !== token) return;
    clearInterval(flicker);
    if (d2) {
      d2.classList.remove('rolling');
      d2.querySelector('.face').textContent = r2;
      d2.style.setProperty('--mc', 'var(--a)');
      d2.classList.add('match');
    }
    if (d3) {
      d3.classList.remove('rolling');
      d3.querySelector('.face').textContent = r3;
      d3.style.setProperty('--mc', 'var(--c)');
      d3.classList.add('match');
    }
    ds.forEach(function (d, i) {
      var r = hurt.vals[i];
      d.classList.remove('rolling');
      d.querySelector('.face').textContent = r;
      d.classList.add('land');
      if (r === w.dmg) d.classList.add('max');
      else if (r === 1) d.classList.add('min');
    });
    playLand();
    buzz(20);
    var label = (mult > 1 && ds.length > 1 ? '(' + hurt.text + ')' : hurt.text) + tail;
    function finish() {
      if (my !== token) return;
      setResult(total, w.harm + ' damage');
      if (effect && w.effect) $('dmg').textContent = 'Effect: ' + w.effect;
      if (tech && techEffect(tech)) $('dmg').textContent = tech.name + ': ' + techEffect(tech);
      var gives = [w.gives, tech && tech.gives].filter(Boolean).join(',');
      if (gives) $('dmg').textContent += ($('dmg').textContent ? ' ' : '') + 'Target: ' + givesText(gives) + '.';
      logRoll(entry, { name: (tech ? techLabel(tech, mode) + ' · ' : '') + w.name + ' · ' + kind, n: ds.length, s: w.dmg, tone: w.cls.tone, vals: hurt.vals, matches: 0, mult: mult, total: total, bonus: wb.value + extra, stat: wb.id, text: label });
      offerHit(total, false, false, current.aim, gives);
      if (rollHistory.length > 12) rollHistory.pop();
      renderLog();
      showAfterDamage(w, btn);
    }
    if (mult > 1) {
      /* A crit duplicates the dice once for each point of the multiplier. */
      ds.forEach(function (d) {
        d.style.setProperty('--mc', 'var(--match)');
        d.classList.remove('land', 'max', 'min'); void d.offsetWidth; d.classList.add('match'); addSparks(d);
      });
      var gap = reduce ? 40 : 170;
      for (var k = 1; k < mult; k++) {
        (function (k) {
          timers.push(setTimeout(function () {
            if (my !== token) return;
            hurt.vals.forEach(function (r) {
              var c = dieEl(w.dmg, 'match');
              c.querySelector('.face').textContent = r;
              c.style.setProperty('--mc', 'var(--match)');
              addSparks(c);
              diceEl.appendChild(c);
            });
            playLand();
            buzz(10);
            if (k === mult - 1) playClink(1);
          }, k * gap));
        })(k);
      }
      timers.push(setTimeout(finish, (mult - 1) * gap + 260));
    } else {
      finish();
    }
  }, wait));
}

function showOutOfAmmo(w, btn) {
  clearTimers();
  ++token;
  current = { w: w, btn: btn, uid: btn.dataset.uid, phase: 'none' };
  pinTray();
  document.querySelectorAll('.weapon.active').forEach(function (x) { x.classList.remove('active'); });
  btn.classList.add('active');
  document.getElementById('tray').style.setProperty('--tone', w.cls.tone);
  titleEl.textContent = w.name;
  subEl.textContent = 'Out of ammo';
  diceEl.innerHTML = '';
  chipEl.hidden = true;
  againEl.hidden = true;
  clearResult();
  calcEl.textContent = 'No Class ' + w.cls.id + ' ammo in your bag. Buy some in the Compendium.';
}

/* Ammo effect roll: also rolls the weapon's basic (non-crit) damage. The effect die grows one size for each matching die on the attack. */
function doPoison(w, btn, wb, ammoIt, matchDice) {
  var entry = pushUndo(null);
  clearTimers();
  unlockAudio();
  var my = ++token;
  var a = ammoIt.ammo;
  var at = DIE_STEPS.indexOf(a.die);
  var size = DIE_STEPS[Math.min(DIE_STEPS.length - 1, at + matchDice)];
  var tech = current && current.tech, mode = current && current.mode;
  var extra = tech && tech.bonusDamage ? statOf(tech.bonusDamage) : 0;
  var wd = woundMods(C).dmgDie, r3 = wd ? rand(wd) : 0;
  var xd = mode && mode.damageDie ? mode.damageDie : 0;
  var hurt = rollDamageDice(w), re = rand(size), rx = xd ? rand(xd) : 0;
  var ambush = ambushDamage(), total = Math.max(0, hurt.sum + wb.damage + extra + ambush + rx - r3);
  subEl.textContent = (tech ? techLabel(tech, mode) + ' · ' : '') + 'Damage ' + dmgDice(w) + (xd ? ' + d' + xd : '') + ' + ' + a.label + ' d' + size;
  calcEl.textContent = '';
  clearResult();
  chipEl.hidden = true;
  againEl.hidden = true;
  diceEl.innerHTML = '';
  /* Each entry is [die element, result, sides]: weapon damage, the technique's bonus die if any, then the ammo effect. */
  var pd = dieEl(size, 'rolling');
  var rolled = hurt.vals.map(function (v) { return [dieEl(w.dmg, 'rolling'), v, w.dmg]; });
  if (xd) rolled.push([dieEl(xd, 'rolling'), rx, xd]);
  if (wd) { var hd = dieEl(wd, 'rolling'); hd.style.setProperty('--face', 'var(--c)'); hd.style.setProperty('--dice-ink', 'var(--die-ink)'); rolled.push([hd, r3, wd]); }
  rolled.push([pd, re, size]);
  function tumble() { rolled.forEach(function (x) { x[0].querySelector('.face').textContent = rand(x[2]); }); }
  tumble();
  rolled.forEach(function (x) { diceEl.appendChild(x[0]); });
  var flicker = setInterval(tumble, 70);
  timers.push(flicker);
  var wait = reduce ? 120 : 620;
  playRattle(wait / 1000);
  timers.push(setTimeout(function () {
    if (my !== token) return;
    clearInterval(flicker);
    rolled.forEach(function (x) {
      x[0].classList.remove('rolling');
      x[0].querySelector('.face').textContent = x[1];
      x[0].classList.add('land');
      if (x[1] === x[2]) x[0].classList.add('max');
      else if (x[1] === 1) x[0].classList.add('min');
    });
    pd.style.setProperty('--mc', 'var(--a)');
    pd.classList.remove('land', 'max', 'min'); void pd.offsetWidth; pd.classList.add('match');
    playLand();
    buzz(20);
    var dmgLabel = hurt.text + (wb.id ? plus(STAT_SHORT[wb.id], wb.damage) : '') + (extra ? plus(STAT_SHORT[tech.bonusDamage], extra) + ' (' + tech.name + ')' : '') + (ambush ? plus('Ambush', ambush) : '') + (xd ? ' + ' + rx + ' (d' + xd + ')' : '') + (wd ? plus('', -r3) + ' (d' + wd + ' wound)' : '');
    var effLabel = a.label + ' d' + size + ' \u2192 ' + re + (matchDice ? ' (d' + a.die + ', +' + matchDice + (matchDice === 1 ? ' size' : ' sizes') + ')' : '');
    setResult(total, w.harm + ' damage', '+ ' + re + ' ' + a.label.toLowerCase());
    var gives = [a.gives, w.gives, tech && tech.gives].filter(Boolean).join(',');
    $('dmg').textContent = 'Target: ' + givesText(gives) + '.';
    logRoll(entry, { name: (tech ? techLabel(tech, mode) + ' · ' : '') + w.name + ' \u00B7 Damage + ' + a.label, n: hurt.vals.length, s: w.dmg, tone: w.cls.tone, vals: hurt.vals.concat(re), matches: 0, mult: 1, total: total, bonus: wb.value, stat: wb.id, text: 'Damage ' + dmgLabel + ' = ' + total + ' \u00B7 ' + effLabel });
    offerHit(total, false, false, current.aim, gives);
    if (rollHistory.length > 12) rollHistory.pop();
    renderLog();
    showAfterDamage(w, btn);
  }, wait));
}

function addAction(label, fn) {
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'btn'; b.textContent = label;
  b.addEventListener('click', fn);
  againEl.appendChild(b);
}

/* An on/off choice above the tray's buttons, kept in current[key]. Each attack starts with it off, unless set already. */
function addToggle(label, key) {
  var b = el('button', 'tray-toggle', label);
  b.type = 'button';
  b.setAttribute('aria-pressed', current && current[key] ? 'true' : 'false');
  b.addEventListener('click', function () {
    if (!current) return;
    current[key] = !current[key];
    b.setAttribute('aria-pressed', current[key] ? 'true' : 'false');
  });
  againEl.appendChild(b);
}
function ambushBonus() { return Math.max(0, statOf('might')) + Math.max(0, statOf('agility')); }
function ambushDamage() { return current && current.ambush ? ambushBonus() : 0; }

function showAfterDamage(w, btn) {
  if (current) { current.phase = 'after'; current.pick = []; }
  showHitButton(function () { roll(w, current ? current.btn : btn); });
}

/* The tray's Roll to hit button. renderTurn keeps its cost and whether it can be used up to date. */
function showHitButton(fn) {
  againEl.innerHTML = '';
  if (hasFeature('flanking-mastery')) addToggle('Enemy next to an ally: +1 Accuracy', 'flank');
  addAction('Roll to hit', fn);
  againEl.lastChild.id = 'hitAgain';
  againEl.hidden = false;
  renderTurn();
}

/* What can be rolled after a hit. */
function showActions(w, m, wb) {
  againEl.innerHTML = '';
  current.m = m; current.wb = wb; current.phase = 'hit';
  setVerdict('Hit');
  setResult(current.hit.total, 'to hit');
  $('dmg').textContent = shotAnswered() ? shotText(current.shot) : '';
  if (hasFeature('ambush-advantage')) {
    if (C.turn.hidden) current.ambush = true;   /* invisible counts as concealed */
    addToggle('Ambush: +' + ambushBonus() + ' damage', 'ambush');
  }
  var canCrit = m.max >= 2 && !w.nocrit;
  if (canCrit) addAction('Roll Crit', function () { doDamage(w, current.btn, wb, m.mult, false); });
  else addAction('Roll Damage', function () { doDamage(w, current.btn, wb, 1, false); });
  var ammo = current.ammoItem && current.ammoItem.ammo ? current.ammoItem : null;
  if (ammo) {
    var steps = m.max >= 2 ? m.max : 0;
    addAction('Damage + ' + ammo.ammo.label, function () { doPoison(w, current.btn, wb, ammo, steps); });
  } else if (m.max >= 2 && w.effect) {
    addAction('Roll Effect', function () { doDamage(w, current.btn, wb, 1, true); });
  }
  if (shotAnswered()) addReroll(w); else addBack(w, m, wb);
  againEl.hidden = false;
  renderAim();
}
$('clear').addEventListener('click', function () { rollHistory = []; renderLog(); });
