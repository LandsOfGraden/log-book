/* Turns, action points, class features and rests. */

/* ---- turn tracker and class features ---- */
var halfBtn = null, turnRefs = {};
function buildTurn() {
  var host = $('turnGrid');
  host.innerHTML = '';
  [['ap', 'Action Points', TURN_AP], ['up', 'Utility Points', TURN_UP]].forEach(function (p) {
    var key = p[0], tile = el('div', 'res');
    tile.appendChild(el('div', 'res-label', p[1]));
    var row = el('div', 'res-adjust'), line = el('div', 'res-line');
    var minus = el('button', 'step adj', '\u2212'); minus.type = 'button'; minus.setAttribute('aria-label', 'Spend 1 ' + key.toUpperCase());
    var plus = el('button', 'step adj', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Restore 1 ' + key.toUpperCase());
    var val = el('span', 'res-val', '0');
    line.appendChild(val);
    line.appendChild(el('span', 'res-max', '/ ' + p[2]));
    function bump(d) { C.turn[key] = Math.max(0, Math.min(turnRefs[key].max, C.turn[key] + d)); persist(); renderTurn(); }
    minus.addEventListener('click', function () { bump(-1); });
    plus.addEventListener('click', function () { bump(1); });
    row.appendChild(minus); row.appendChild(line); row.appendChild(plus);
    tile.appendChild(row);
    host.appendChild(tile);
    turnRefs[key] = { val: val, minus: minus, plus: plus, max: p[2], maxEl: line.lastChild };
  });
}

function renderTurn() {
  var t = C.turn;
  if (casting) renderCast();
  turnRefs.ap.max = turnAP(C);
  $('page-roller').classList.toggle('no-ap', t.active && t.ap < 1);
  ['ap', 'up'].forEach(function (k) {
    var r = turnRefs[k];
    r.maxEl.textContent = '/ ' + r.max;
    r.val.textContent = t[k];
    r.minus.disabled = t[k] <= 0;
    r.plus.disabled = t[k] >= r.max;
  });
  $('turnState').textContent = t.active ? '(your turn)' : '';
  $('turnBtn').textContent = $('rollTurnBtn').textContent = t.active ? 'End turn' : 'Start turn';
  $('turnBtn').disabled = $('rollTurnBtn').disabled = !t.active && sesHoldsTurn();
  $('rollAP').textContent = t.ap + ' / ' + turnAP(C);
  $('rollUP').textContent = t.up + ' / ' + TURN_UP;
  $('actMove').disabled = !!actionBlock('move') || !!t.stance || condMods(C.conds).stuck;
  $('actUtility').disabled = t.up < 1;
  var check = $('skillGo');
  if (check) {
    check.disabled = t.active && t.ap < 1;
    check.textContent = 'Roll' + (current && current.phase === 'skill-done' ? ' again' : '') + (t.active ? ' (1 AP)' : '');
  }
  refreshSkillRow();
  renderPerform();
  renderAim();
  renderTurnBar();
  var again = $('hitAgain');
  if (again) {
    var primed = !!current && current.phase === 'primed', tech = primed && current.tech;
    again.disabled = !!actionBlock(tech ? 'technique' : 'attack') || aimMissing();
    again.textContent = 'Roll to hit' + (primed ? '' : ' again') + ' (1 ' + (t.active || tech ? 'AP' : 'UP') + ')';
  }
}

/* Attacks, techniques, spells, movement and skill checks cost 1 AP on your turn. Outside it, a plain attack is an opportunity attack for 1 UP.
   Points do not come back with undo, or undo would be a free reroll. */
function actionBlock(kind) {
  var t = C.turn, nobody = kind === 'attack' || kind === 'technique' ? noTargets() : '';
  if (nobody) return nobody;
  if (t.active) return t.ap < 1 && !turnAP(C) ? 'You are stunned and have no Action Points this turn.' : t.ap < 1 ? 'No Action Points left. End your turn, then start your next one.' : '';
  if (kind !== 'attack') return 'It is not your turn. Tap Start turn to get your Action Points.';
  return t.up < 1 ? 'No Utility Point left for an opportunity attack. Tap Start turn on your next turn.' : '';
}
/* Spends the point for an action that actionBlock allows. */
function spendAction() {
  var k = C.turn.active ? 'ap' : 'up';
  C.turn[k]--;
  persist();
  renderTurn();
  return k;
}
function turnNote(msg) { showNote('rollTurnMsg', msg); }
$('actMove').addEventListener('click', function () { spendAction(); turnNote('Move: 1 AP spent. You can move up to ' + derivedOf(C).movement + ' tiles.'); });
/* Goes to the skills, where tapping one shows its Roll button. Changing page scrolls to the top a moment later, so this waits for that. */
$('actSkill').addEventListener('click', function () {
  goTo('character');
  setTimeout(function () { $('skillsPanel').scrollIntoView({ block: 'start' }); }, 60);
});
$('actUtility').addEventListener('click', function () { C.turn.up--; persist(); renderTurn(); turnNote('Utility action or reaction: 1 UP spent.'); });

/* Starting a turn refreshes AP and UP. Unspent AP is lost when it ends, while UP stays for a reaction. */
function toggleTurn() {
  var t = C.turn, ended = [], tick = null;
  if (t.active) {
    t.active = false;
    t.ap = 0;
    if (t.stance && --t.stance === 0) ended.push('Fortified Stance');
    if (t.grace && --t.grace === 0) ended.push('Protective Grace');
    if (t.overload) { t.overload = false; ended.push('Aether Overload'); }
    var less = condEnd(C.conds);
    C.conds = less.list;
    ended = ended.concat(less.ended);
  } else {
    t.active = true;
    t.ap = turnAP(C);
    t.up = condMods(C.conds).stun ? 0 : TURN_UP;
    tick = condTick(C.conds);
    C.spiritUsed = 0;
    t.glass = false;
    C.wounds.forEach(function (w) { w.ready = false; });
    if (t.surge) { t.surge = false; ended.push('Defensive Surge'); }
    if (t.evade) { t.evade = false; ended.push('Evasive Step'); }
    if (t.rend && --t.rend === 0) ended.push('Spell Rend');
  }
  var song = perfTurn(t.active);
  if (song) ended.push(song);
  persist();
  refreshCombat();
  if (!t.active) sesTurnEnded();
  /* Bleeding and burning take their damage now, wounds included. */
  var hurtBy = '';
  if (tick && tick.n) { hurtBy = tick.text + ': you take ' + tick.n + ' damage.' + withMessage(function () { hurtHealth(tick.n); }); playClink(1); }
  else if (t.active && !turnAP(C)) hurtBy = 'You are stunned and have no points this turn. End your turn.';
  renderSession();
  var msg = ended.length ? ended.join(' and ') + ' ended.' : (t.active && t.rend ? 'Spell Rend: the enemy now has \u2212' + t.rend + ' AT and DT.' : '');
  msg = [hurtBy, msg].filter(Boolean).join(' ');
  showNote('featMsg', msg);
  turnNote(msg);
  showNote('condMsg', '');
  showNote('lifeMsg', '');
  techNote('');
}
$('turnBtn').addEventListener('click', toggleTurn);
$('rollTurnBtn').addEventListener('click', toggleTurn);

function refreshCombat() {
  updateResources();
  updateDefence();
  renderTurn();
  renderFeatures();
}

function useFeature(f, mode) {
  var t = C.turn, k = f.cost && f.cost.ap ? 'ap' : 'up';
  if (f.cost && t[k] < f.cost[k]) {
    showNote('featMsg', 'Not enough ' + k.toUpperCase() + ' for ' + f.name + '. Start your turn to refresh it.');
    return;
  }
  if (f.free && !f.anytime && !t.active) { showNote('featMsg', 'Start your turn to use ' + f.name + '.'); return; }
  if (f.energy && currentEnergy() < halfEnergy()) {
    var poor = 'Not enough Energy for ' + f.name + '. It costs ' + halfEnergy() + ' and you have ' + currentEnergy() + '.';
    showNote('featMsg', poor); turnNote(poor);
    return;
  }
  if (f.cost) t[k] -= f.cost[k];
  if (f.energy) changeEnergy(halfEnergy());
  if (f.uses) C.used[f.id] = true;
  /* Used on your own turn, "next turn" is the one after this. */
  if (f.id === 'fortified-stance') t.stance = t.active ? 2 : 1;
  else if (f.id === 'spell-rend') t.rend = rand(4);
  else if (TIMED[f.id]) t[TIMED[f.id]] = true;
  persist();
  refreshCombat();
  var tiles = derivedOf(C).movement, step = Math.floor(tiles / 2), msg = f.id === 'aether-step' ? 'Aether Step: teleport up to ' + step + (step === 1 ? ' tile.' : ' tiles.')
    : f.id === 'aether-overload' ? 'Aether Overload: ' + halfEnergy() + ' Energy spent. Your spells do double damage or healing this turn.'
    : f.id === 'spell-rend' ? 'Spell Rend: rolled ' + t.rend + '. The enemy has \u2212' + t.rend + ' AT and DT, shrinking by 1 each time your turn starts.'
    : f.id === 'evasive-step' ? 'Evasive Step: move 1 tile. +1 AT and DT until your next turn starts.'
    : f.id === 'tactical-shift' ? 'Tactical Shift: move up to ' + tiles + ' tiles for no AP.'
    : f.id === 'unseen-predator' ? 'Unseen Predator: you are invisible until you are detected.'
    : f.morale ? 'Rallying Light: allies within 6 tiles heal ' + rallyHeal() + ' HP.' + (hasFeature('protective-grace') ? ' ' + GRACE_TEXT : '')
    : mode ? f.name + ': ' + mode.text + tiles + (tiles === 1 ? ' tile' : ' tiles') + (mode === f.modes[0] ? ' this turn.' : '.') : '';
  showNote('featMsg', msg);
  if (msg) turnNote(msg);
}

var GRACE_TEXT = 'They gain +1 AT and DT, and +1 to checks, until the end of next turn.';
function rallyHeal() { return Math.max(0, statOf('spirit')) * (C.morale || 0); }

function featureNow(f) {
  if (f.id === 'aether-overload' && C.turn.overload) return 'Active until the end of this turn: your spells do double damage or healing.';
  if (f.id === 'spell-rend' && C.turn.rend) return 'The enemy has \u2212' + C.turn.rend + ' AT and DT. This shrinks by 1 when your turn starts.';
  if (f.id === 'protective-grace' && C.turn.grace) return 'You have +1 AT and DT, and +1 to checks, until the end of ' + (C.turn.active && C.turn.grace === 1 ? 'this turn.' : 'your next turn.');
  if (f.id === 'fortified-stance' && C.turn.stance) return C.turn.stance === 2 ? 'Active until the end of your next turn.' : (C.turn.active ? 'Active until the end of this turn.' : 'Active until the end of your next turn.');
  if ((f.id === 'defensive-surge' && C.turn.surge) || (f.id === 'evasive-step' && C.turn.evade)) return 'Active until the start of your next turn.';
  if (f.id === 'unseen-predator' && C.turn.hidden) return 'You are invisible until you are detected.';
  return '';
}

/* A feature's kind, cost and limit, such as "Reaction · 1 UP · Once per rest". */
function featMeta(f) {
  return [f.kind, f.cost ? (f.cost.ap ? f.cost.ap + ' AP' : f.cost.up + ' UP') : '', f.energy ? 'Half of max Energy' : '', f.uses ? 'Once per ' + f.uses : ''].filter(Boolean).join(' \u00B7 ');
}

function renderFeatures() {
  var host = $('featList'), have = featuresOf(C), pc = PCLASS_BY_ID[C.pclass], all = pc ? pc.features : [];
  host.innerHTML = '';
  $('featSection').hidden = !all.length;
  /* The count shows while the section is closed, so an active feature is not forgotten. */
  var active = have.filter(featureNow).length;
  $('featCount').textContent = have.length ? '(' + have.length + (active ? ', ' + active + ' active' : '') + ')' : '';
  have.forEach(function (f) {
    var now = featureNow(f), spent = !!C.used[f.id];
    var box = el('div', 'feat' + (now ? ' on' : (spent ? ' spent' : '')));
    box.appendChild(el('span', 'tech-name', f.name));
    box.appendChild(el('span', 'tech-meta', featMeta(f)));
    box.appendChild(el('span', 'tech-text', f.text));
    if (f.stat) box.appendChild(el('span', 'feat-now', 'Reduces damage by ' + Math.max(0, statOf(f.stat)) + '.'));
    if (f.morale) box.appendChild(moraleRow());
    if (f.id === 'primed-stance') box.appendChild(el('span', 'feat-now', 'Spell damage: ' + (halfStat('intelligence') < 0 ? '' : '+') + num(halfStat('intelligence')) + '.'));
    if (f.id === 'absolute-conduit') box.appendChild(el('span', 'feat-now', C.wounds.length ? 'Off while you have a wound.' : 'Active: you have no wounds.'));
    if (now) box.appendChild(el('span', 'feat-now', now));
    else if (spent) box.appendChild(el('span', 'feat-now', 'Used. ' + regainText(f.uses)));
    var acts = el('div', 'feat-acts');
    function act(label, cls, fn) { var b = el('button', cls, label); b.type = 'button'; b.setAttribute('aria-label', label + ': ' + f.name); b.addEventListener('click', fn); acts.appendChild(b); }
    if (now) act(f.id === 'unseen-predator' ? 'Detected' : 'End early', 'btn ghost', function () {
      C.turn[TIMED[f.id]] = typeof C.turn[TIMED[f.id]] === 'number' ? 0 : false;
      persist(); refreshCombat();
    });
    if ((f.cost || f.free) && !now && !spent) (f.modes || [null]).forEach(function (m) { act(m ? m.label : 'Use', 'btn', function () { useFeature(f, m); }); });
    if (spent) act(f.uses === 'combat' ? 'New combat' : 'Regain use', 'btn ghost', function () { regainUse(f); });
    if (acts.firstChild) box.appendChild(acts);
    host.appendChild(box);
  });
  /* Free features also get a button on the Roller, which ends the ones that are active. */
  var quick = $('rollFeats');
  quick.innerHTML = '';
  have.filter(function (f) { return f.free; }).forEach(function (f) { (f.modes || [null]).forEach(function (m) {
    var now = featureNow(f), spent = !!C.used[f.id], hide = now && f.id === 'unseen-predator', b = el('button', 'btn ghost', hide ? 'Detected' : f.name);
    b.type = 'button';
    b.appendChild(el('small', null, hide ? 'End invisible' : now ? 'Active' : (spent ? 'Used' : m ? m.label : f.morale ? 'Heals ' + rallyHeal() + ' HP' : 'Once per ' + f.uses)));
    b.disabled = !hide && (spent || !!now || !(C.turn.active || f.anytime));
    b.addEventListener('click', function () {
      if (!hide) { useFeature(f, m); return; }
      C.turn.hidden = false; persist(); refreshCombat(); turnNote('You were detected and are no longer invisible.');
    });
    quick.appendChild(b);
  }); });
  /* Once per combat features come back when the player says a new fight has begun. */
  have.filter(function (f) { return f.uses === 'combat'; }).forEach(function (f) {
    var b = el('button', 'btn ghost', 'New combat');
    b.type = 'button';
    b.appendChild(el('small', null, C.used[f.id] ? f.name + ' used' : f.name + ' ready'));
    b.disabled = !C.used[f.id];
    b.addEventListener('click', function () { regainUse(f); turnNote('New combat: ' + f.name + ' is ready.'); });
    quick.appendChild(b);
  });
  addLifeButton(quick);
  renderLifestyle();
  quick.hidden = !quick.firstChild;
  var later = (pc ? pc.techniques : []).filter(function (x) { return x.level > (C.level || 1); }).map(function (x) { return { level: x.level, name: TECHNIQUES[x.id].name, text: TECHNIQUES[x.id].text }; })
    .concat(all.filter(function (f) { return have.indexOf(f) < 0; })).sort(function (a, b) { return a.level - b.level; }), dl = $('featLaterList');
  $('featLater').hidden = !later.length;
  dl.innerHTML = '';
  later.forEach(function (f) { dl.appendChild(el('dt', null, 'Level ' + f.level)); dl.appendChild(el('dd', null, f.name + ': ' + f.text)); });
}

function regainUse(f) {
  delete C.used[f.id];
  persist();
  renderFeatures();
  buildTechniques();
  if (casting) renderCast();
}

/* Morale Level, set by hand until morale has rules of its own. */
function moraleRow() {
  var row = el('div', 'morale');
  row.appendChild(el('span', 'feat-now', 'Morale Level ' + C.morale + ': heals ' + rallyHeal() + ' HP'));
  var step = el('div', 'stepper');
  [['\u2212', -1, 'Lower'], ['+', 1, 'Raise']].forEach(function (x) {
    var b = el('button', 'step', x[0]);
    b.type = 'button';
    b.setAttribute('aria-label', x[2] + ' Morale Level');
    b.disabled = x[1] < 0 && C.morale < 1;
    b.addEventListener('click', function () { C.morale = clampInt(C.morale + x[1]); persist(); renderFeatures(); });
    step.appendChild(b);
  });
  row.appendChild(step);
  return row;
}

/* A rest (1 hour) brings back once per rest features. A full rest (8 hours) also starts a new day and restores Health and Energy.
   Either one outlasts the fight, so timed effects, the turn and the dodge lock reset. Wounds stay. */
function takeRest(full) {
  featuresOf(C).forEach(function (f) { if (full || f.uses === 'rest' || f.uses === 'combat') delete C.used[f.id]; });
  techniquesOf(C).forEach(function (t) { if (full || t.uses === 'rest') delete C.used[t.id]; });
  delete C.used['life-feature'];
  delete C.used['life-perk'];
  /* How tired you were when the rest began decides how much Energy comes back. */
  var share = fatigueMods(C).rest, lostEnergy = Math.min(maxOf('energy'), C.lost.energy);
  if (full) C.lost = { health: 0, energy: lostEnergy - Math.floor(lostEnergy * share) };
  var tiredMsg = restFatigue(full);
  C.conds = C.conds.filter(function (x) { return condById(x.id).lasting; });
  var curseMsg = full ? curseNight() : '';
  C.turn = normTurn(null);
  C.perf = null;
  C.spiritUsed = 0;
  C.tomeDie = 0;
  C.dodgeFails = 0;
  C.trades = [];
  var treatable = C.wounds.filter(function (w) { return w.tier < 3; });
  treatable.forEach(function (w) { w.ready = true; });
  persist();
  updateSheetValues();
  refreshCombat();
  buildTechniques();
  renderWealth();
  ['featMsg', 'lifeMsg', 'tradeMsg'].forEach(function (id) { showNote(id, ''); });
  clearShopNotes();
  showNote('resMsg', (!full ? 'Rested: once per rest features are ready.' : share === 1 ? 'Full rest: Health, Energy and all limited features restored.' : 'Full rest: Health and all limited features restored, but fatigue ' + (share ? 'halved the Energy you got back.' : 'kept you from getting Energy back.')) + tiredMsg + curseMsg + (treatable.length ? ' You can try to treat your wounds.' : ''));
}
$('restBtn').addEventListener('click', function () { takeRest(false); });
/* A full rest cannot be undone, so it asks for a second tap. */
var fullTimer = null;
function disarmFull() { clearTimeout(fullTimer); fullTimer = null; $('fullRestBtn').textContent = 'Full rest (8 hours)'; }
$('fullRestBtn').addEventListener('click', function () {
  if (fullTimer) { disarmFull(); takeRest(true); return; }
  this.textContent = 'Tap again to rest';
  fullTimer = setTimeout(disarmFull, 3000);
});
