/* Casting spells in the dice tray. */

/* ---- casting ----
   Roll the implement's dice, bank some of them to reach the Target Number, and cast. Each die is used once, so a good roll can give several casts.
   An exact total refunds 1 Energy. Spirit points lower a total by 1 each and come back when a turn starts. */
var casting = null;   /* the spell in the tray, or null */
function implementsOf(c) { return c.equipped.filter(function (e) { return itemOf(e.itemId).kind === 'implement'; }); }
/* Anyone with a spell can cast it bare-handed with one hand that is empty and uninjured, if they hold no implement. The uid is then BARE_HANDS.id. */
function canBareCast(c) {
  var hands = woundMods(c).hands;
  return !implementsOf(c).length && !slotEntry(c, 'twohand') && ['mainhand', 'offhand'].some(function (sl) { return !slotEntry(c, sl) && !hands[sl]; }) && techniquesOf(c).some(function (t) { return t.spell; });
}
/* What a uid casts with, or null if it is no longer held. */
function castGear(uid) {
  if (uid === BARE_HANDS.id) return canBareCast(C) ? BARE_HANDS : null;
  var e = C.equipped.find(function (x) { return x.uid === uid; });
  return e ? itemOf(e.itemId) : null;
}
function castItem() { return castGear(casting.uid); }
function spiritPool() { return Math.max(0, statOf('spirit')) * (castItem().dice.pool || 1); }
function spiritLeft() { return Math.max(0, spiritPool() - (C.spiritUsed || 0)); }
function sumOf(dice) { return dice.reduce(function (a, d) { return a + d.v; }, 0); }
function diceIn(state) { return casting.dice.filter(function (d) { return d.state === state; }); }

/* ---- what an implement's own rule changes ---- */
var TRICKS = {
  split: { ask: 'Split a die', pick: 'Tap the die to split.', can: function (d) { return d.v > 1; } },
  reroll: { ask: 'Reroll a die', pick: 'Tap the die to reroll.', can: function () { return true; } },
  /* Only a 1 can change, and only once per turn (turn.glass), so the button needs no die picked. */
  flip: { ask: 'Turn a 1 into an 8', turn: 'glass', can: function (d) { return d.v === 1; } }
};
function unusedDice() { return casting.dice.filter(function (d) { return d.state !== 'used'; }); }
function trickReady() {
  var k = castItem().dice.trick;
  return !!(k && casting.open && !casting.tricked && !C.turn[TRICKS[k].turn] && unusedDice().some(TRICKS[k].can));
}
/* The most the unused dice could still add up to, counting a reroll or flip that has not been used. */
function castReach() {
  var x = castItem().dice, left = unusedDice(), best = 0;
  if (trickReady() && x.trick !== 'split') left.filter(TRICKS[x.trick].can).forEach(function (d) { best = Math.max(best, x.s - d.v); });
  return sumOf(left) + best;
}
function useTrick(d) {
  var x = castItem().dice, was = d.v, text;
  casting.picking = false;
  casting.tricked = true;
  if (TRICKS[x.trick].turn) { C.turn[TRICKS[x.trick].turn] = true; persist(); }
  d.state = 'free';
  if (x.trick === 'split') {
    d.v = Math.ceil(was / 2);
    var extra = castDie(was - d.v, 'Split');
    casting.dice.splice(casting.dice.indexOf(d) + 1, 0, extra);
    diceEl.insertBefore(extra.el, d.el.nextSibling);
    text = was + ' split into ' + d.v + ' and ' + extra.v;
  } else {
    d.v = x.trick === 'flip' ? x.s : rand(x.s);
    text = was + (x.trick === 'flip' ? ' turned into ' : ' rerolled to ') + d.v;
  }
  showDie(d);
  d.die.classList.add('land');
  playLand(); buzz(15);
  logSpell(castItem().name, 0, x.s, [], '', text);
  if (castReach() < spellTN(casting.t)) {
    if (casting.casts) closeCast('Your remaining dice cannot reach ' + spellTN(casting.t) + '.');
    else { failCast(); renderCast(); }
  } else renderCast();
}
/* What one cast costs in Energy, given its full cost. */
function castCost(full, exact) {
  var x = castItem().dice;
  return exact ? Math.max(0, full - (x.refund || 1)) : Math.max(full, Math.min(currentEnergy(), full + (x.over || 0)));
}
/* The Chalice pays for damage spells with Health, by choice or when Energy runs short. It never takes the last Health. */
function healthLeft() { return Math.max(0, maxOf('health') - (C.lost.health || 0)); }
function canBleed(cost) { var x = castItem().dice; return !!(x.blood && casting.t.damage) && healthLeft() > cost * x.blood; }
function bleeds(cost) { return canBleed(cost) && (casting.blood || currentEnergy() < cost); }
function canPay(cost) { return currentEnergy() >= cost || canBleed(cost); }
function payText(cost) { return bleeds(cost) ? cost * castItem().dice.blood + ' Health' : cost + ' Energy'; }
function payCast(cost) {
  if (!bleeds(cost)) { changeEnergy(cost); return; }
  C.lost.health = (C.lost.health || 0) + cost * castItem().dice.blood;
  persist();
  updateResources();
}

function implementCard(e, it) {
  var b = el('button', 'weapon');
  b.type = 'button';
  b.dataset.uid = e.uid;
  b.style.setProperty('--tone', it.cls.tone);
  b.appendChild(rarityTint(el('span', 'w-name', it.name), it));
  var dd = el('span', 'w-dice');
  dd.appendChild(miniDie(it.dice.s));
  dd.appendChild(el('span', null, it.dice.n + 'd' + it.dice.s));
  b.appendChild(dd);
  b.appendChild(el('span', 'w-mods', it.power ? '+' + it.power + ' to spells' : 'Casts spells'));
  if (it.dice.text) b.title = it.dice.text;
  b.addEventListener('click', function () { primeImplement(it, b); });
  return b;
}

function openCast(t) {
  if (rollInFlight() || castBusy()) return;
  var list = implementsOf(C), held = current && (current.phase === 'implement' || current.phase === 'cast');
  techNote('');
  if (C.wounds.some(function (w) { return w.id === 'shattered-jaw'; })) { techNote('Your shattered jaw stops you from casting ' + t.name + '.'); return; }
  if (!list.length && !canBareCast(C)) { techNote('To cast ' + t.name + ', equip an implement on the Gear page, or free one uninjured hand to cast with a d20.'); return; }
  loadSpell(t, held ? current.uid : list.length ? list[0].uid : BARE_HANDS.id);
  showTray();
}

/* Gets a spell ready in the tray. Nothing is rolled or spent until its Roll button is tapped. */
function loadSpell(t, uid) {
  var btn = document.querySelector('.weapon[data-uid="' + uid + '"]'), it = castGear(uid);
  loadTray(it, btn, it.dice, '', '');
  current.phase = 'cast';
  current.tech = t;
  casting = { t: t, uid: uid, dice: null, open: false, rolling: false, spirit: 0, casts: 0, msg: '', hits: [], strike: null };
  titleEl.textContent = t.name;
  againEl.innerHTML = '';
  addAction('Roll', function () { if (casting.strike) strikeGo(); else if (casting.open) castSpell(); else rollCast(); });
  againEl.lastChild.id = 'castGo';
  addAction('Finish', function () {
    if (casting.strike) strikeMissed();
    else if (!casting.casts && sumOf(unusedDice()) < spellTN(casting.t)) { failCast(); renderCast(); }   /* kept a low roll and did not use the reroll or flip */
    else closeCast('Spell finished.');
  });
  againEl.lastChild.id = 'castFinish';
  againEl.lastChild.className = 'btn ghost';
  againEl.hidden = false;
  turnNote('');
  renderCast();
}
/* Takes the spell out of the tray. */
function endCast() {
  casting = null;
  $('castBurst').hidden = true;
  $('castTrick').hidden = $('castBlood').hidden = true;
  $('castBank').hidden = true;
  $('castDone').innerHTML = '';
  updateUndoBtn();
}
/* Rolled dice have to be used, or finished with, before something else goes in the tray. */
function castBusy() {
  if (!casting || !(casting.open || casting.rolling || casting.strike)) return false;
  /* A spell that missed everyone, with none waiting behind it, has nothing left to do. */
  if (casting.strike && casting.strike.step === 'rolled' && casting.strike.shot && casting.strike.shot.v && !shotHits(casting.strike.shot).length && !casting.hits.length) return false;
  if (casting.strike) turnNote('Finish the roll to hit for ' + casting.t.name + ' in the tray first.');
  else if (casting.open) turnNote('Cast or finish ' + casting.t.name + ' in the tray first.');
  return true;
}
/* Why the dice cannot be rolled right now, or nothing. */
function castBlock() {
  if (condMods(C.conds).mute) return 'You are silenced and cannot cast spells.';
  var hands = woundMods(C).hands;
  if (castItem().dice.bothHands && (hands.mainhand || hands.offhand || (slotEntry(C, 'mainhand') && slotEntry(C, 'offhand')))) return 'The ' + castItem().name + ' needs both hands to cast. Your other hand has to be empty and uninjured.';
  if (casting.t.uses && C.used[casting.t.id]) return casting.casts ? '' : casting.t.name + ' is used. ' + regainText(casting.t.uses);
  if (casting.t.tn ? !canPay(techCost(casting.t)) : currentEnergy() < techCost(casting.t)) return 'Not enough Energy. ' + casting.t.name + ' costs ' + techCost(casting.t) + ' and you have ' + currentEnergy() + '.';
  return (casting.t.damage && noTargets()) || actionBlock('spell');
}

/* A spell with no Target Number: one tap casts it for its full cost. */
function renderNoRoll() {
  var t = casting.t, go = $('castGo'), why = castBlock(), done = !!(t.uses && C.used[t.id]);
  subEl.textContent = castItem().name + ' \u00B7 ' + techCost(t) + ' Energy' + (t.uses ? ' \u00B7 Once per ' + t.uses : '');
  $('castBank').hidden = $('castBurst').hidden = $('castTrick').hidden = $('castBlood').hidden = true;
  $('castFinish').hidden = true;
  diceEl.innerHTML = '';
  go.hidden = done && casting.casts > 0;
  go.textContent = (casting.casts ? 'Cast again' : 'Cast') + ' (1 AP, ' + techCost(t) + ' Energy)';
  go.disabled = !!why;
  calcEl.textContent = why || (casting.casts ? '' : 'Ready to cast. No roll needed.');
  updateUndoBtn();
}
function castNoRoll() {
  var t = casting.t, cost = techCost(t);
  if (castBlock() || (t.uses && C.used[t.id])) return;
  unlockAudio();
  spendAction();
  changeEnergy(cost);
  casting.casts++;
  if (t.uses) C.used[t.id] = true;
  if (halfCost(t)) C.used['spirit-efficiency'] = true;
  if (t.id === 'overflowing-spirit') C.turn.overflow = true;
  persist();
  logCast('Cast', [], '', cost + ' Energy \u00B7 ' + t.effect);
  $('castDone').innerHTML = '';
  var row = el('div', 'cast-row');
  row.appendChild(el('span', null, 'Cast: ' + t.effect));
  $('castDone').appendChild(row);
  /* One on you can go straight away. The GM removes those of the others. */
  if (t.cures) C.conds.filter(function (x) { return t.cures.indexOf(condById(x.id).kind) >= 0; }).forEach(function (x) {
    row.appendChild(gmBtn('Cure my ' + condName(x), 'btn ghost cure', function () {
      C.conds = condDrop(C.conds, x.id);
      row.querySelectorAll('.cure').forEach(function (b) { b.remove(); });
      condsChanged(condById(x.id).name + ' is cured.');
    }));
  });
  playLand(); buzz(20);
  turnNote('Spell: 1 AP spent.');
  buildTechniques();
  renderCast();
}
/* A damage spell's roll to hit: d20 + half of Intelligence + the innate bonus, compared with the target's AT. Meeting the AT hits. */
function rollSpellHit() {
  var d = rand(20), half = halfStat('intelligence'), innate = hitInnate(), acc = woundMods(C).acc, tired = tiredHit(), n = d + half + innate + acc + tired;
  var adds = plus('half Int', half) + plus('Innate', innate) + (acc ? plus('Wounds', acc) : '') + (tired ? plus(tiredBy(true), tired) : '');
  return { d: d, n: n, adds: adds, text: 'd20 (' + d + ')' + adds + ' = ' + n };
}
/* What a damage spell deals, with every feature that adds to it. dice lists each die as [sides, result]. */
function rollSpellDamage(t, burst, overload, excess, power) {
  var dice = [], count = t.damage.n || 1, st = halfStat(t.damage.stat);
  for (var i = 0; i < count; i++) dice.push([t.damage.die, rand(t.damage.die)]);
  var n = st + sumOf(dice.map(function (x) { return { v: x[1] }; })), text = count + 'd' + t.damage.die + ' (' + dice.map(function (x) { return x[1]; }).join(' + ') + ')' + plus('half ' + STAT_NAME[t.damage.stat], st);
  if (hasFeature('primed-stance')) { var int = halfStat('intelligence'); n += int; text += plus('half Int', int); }
  if (burst) { var b = rand(t.burst.die); dice.push([t.burst.die, b]); n += b; text += ' + 1d' + t.burst.die + ' (' + b + ')'; }
  if (excess) { n += excess; text += plus('Warstaff', excess); }
  if (power) { n += power; text += plus('Implement', power); }
  n = Math.max(0, n);
  if (overload) { n *= 2; text = '(' + text + ') \u00D7 2'; }
  return { n: n, dice: dice, text: text + ' = ' + n };
}
/* What a healing spell restores: half of each stat in t.heal, plus every feature that adds to it, and never less than HEAL_MIN before doubling. */
function rollHeal(t, excess, power) {
  var n = 0, parts = t.heal.map(function (id) { var h = halfStat(id); n += h; return 'half ' + STAT_NAME[id] + ' ' + h; });
  if (excess) { n += excess; parts.push('Warstaff ' + excess); }
  if (power) { n += power; parts.push('Implement ' + power); }
  if (t.healing && hasFeature('restorative-practices')) { var d = rand(4); n += d; parts.push('1d4 (' + d + ')'); }
  var text = parts.join(' + '), times = (t.healing && C.turn.overflow ? 2 : 1) * (C.turn.overload ? 2 : 1);
  if (n < HEAL_MIN) { n = HEAL_MIN; text += ', minimum ' + HEAL_MIN; }
  if (times > 1) { text = '(' + text + ') \u00D7 ' + times; n *= times; }
  return { n: n, text: text + ' = ' + n };
}

function renderCast() {
  if (!castGear(casting.uid)) return;
  renderAim();
  if (!casting.t.tn) { $('castDone').hidden = false; renderNoRoll(); return; }
  /* One damage spell's row would only repeat the big result. */
  $('castDone').hidden = !!casting.t.damage && !casting.open && $('castDone').children.length < 2 && !$('castDone').querySelector('.twin');
  if (casting.strike) { renderStrike(); return; }
  var t = casting.t, cost = techCost(t), tn = spellTN(t), int = statOf('intelligence'), it = castItem(), open = casting.open, go = $('castGo'), fin = $('castFinish');
  subEl.textContent = it.name + ' ' + it.dice.n + 'd' + it.dice.s + ' \u00B7 TN ' + tn + ' \u00B7 ' + payText(cost) + (halfCost(t) ? ' (half cost)' : '');
  $('castBank').hidden = !open;
  var trick = trickReady() && TRICKS[it.dice.trick], tb = $('castTrick'), blood = $('castBlood');
  if (!trick) casting.picking = false;
  tb.hidden = !trick;
  if (trick) {
    tb.textContent = casting.picking ? 'Cancel' : trick.ask;
    tb.setAttribute('aria-pressed', casting.picking ? 'true' : 'false');
  }
  blood.hidden = !(it.dice.blood && t.damage) || casting.rolling;
  blood.disabled = !canBleed(cost) || currentEnergy() < cost;
  blood.setAttribute('aria-pressed', bleeds(cost) ? 'true' : 'false');
  blood.textContent = 'Pay with Health (' + it.dice.blood + ' for each Energy)';
  $('castBurst').hidden = !(open && t.burst);
  if (casting.dice) casting.dice.forEach(function (d) {
    d.el.setAttribute('aria-pressed', d.state === 'bank' ? 'true' : 'false');
    d.el.classList.toggle('used', d.state === 'used');
    d.el.disabled = !open || d.state === 'used' || (casting.picking && !trick.can(d));
  });
  updateUndoBtn();
  go.hidden = casting.rolling;
  fin.hidden = true;
  if (casting.rolling) { calcEl.textContent = ''; return; }
  if (!open) {
    var why = castBlock(), ready = 'Ready to roll.' + (int ? ' TN ' + t.tn + ' is ' + tn + ' with Int ' + num(int) + '.' : '') + (it.dice.carry && C.tomeDie ? ' Carrying over a ' + C.tomeDie + '.' : '') + (it.dice.text && !it.dice.carry ? ' ' + it.name + ': ' + it.dice.text + (it.dice.trick && C.turn[TRICKS[it.dice.trick].turn] ? ' Already used this turn.' : '') : '');
    go.textContent = (casting.dice ? 'Roll again' : 'Roll to cast') + ' (1 AP)';
    go.disabled = !!why;
    calcEl.textContent = [casting.dice ? casting.msg : (why ? '' : ready), why].filter(Boolean).join(' ');
    return;
  }
  var sum = sumOf(diceIn('bank')), poor = !canPay(cost);
  if (t.burst) {
    var bb = $('castBurst'), afford = canPay(techCost(t, true));
    if (!afford) casting.burst = false;
    if (casting.burst) cost = techCost(t, true);
    bb.disabled = !afford;
    bb.setAttribute('aria-pressed', casting.burst ? 'true' : 'false');
    bb.textContent = 'Burst: +1d' + t.burst.die + ' in a ' + t.burst.text + ' (+' + payText(techCost(t, true) - techCost(t)) + ')';
  }
  casting.spirit = Math.min(casting.spirit, Math.max(0, sum - tn), spiritLeft());
  var total = sum - casting.spirit;
  $('castTotal').textContent = total + ' / ' + tn;
  $('castSpirit').textContent = spiritLeft() - casting.spirit;
  $('castLess').disabled = total <= tn || casting.spirit >= spiritLeft();
  $('castMore').disabled = casting.spirit < 1;
  var pays = castCost(cost, total === tn), back = cost - pays, half = it.dice.excess ? Math.floor((total - tn) / 2) : 0;
  go.textContent = total < tn ? 'Cast' : 'Cast (' + payText(pays) + ')';
  go.disabled = total < tn || poor;
  /* A roll that can still cast has to be used at least once. */
  fin.hidden = !(casting.casts || poor || sumOf(diceIn('free')) + sum < tn);
  calcEl.textContent = casting.picking ? trick.pick : poor ? 'Not enough Energy to cast.' : total === tn ? 'Exact match: ' + (bleeds(pays) ? 'costs ' + payText(back) + ' less.' : 'refunds ' + back + ' Energy.') : (total > tn ? 'Over by ' + (total - tn) + ': ' + (pays > cost ? (pays - cost) + ' extra Energy.' : 'full cost.') + (half ? ' Adds ' + half + ' to the ' + (t.damage ? 'damage' : 'healing') + '.' : '') :
    sumOf(unusedDice()) < tn ? 'Your dice add up to ' + sumOf(unusedDice()) + ', below ' + tn + '. You can still ' + trick.ask.toLowerCase() + '.' : 'Tap dice to bank them. You need ' + (tn - total) + ' more.');
}
function logCast(result, dice, total, text) {
  logSpell(castItem().name + ' \u00B7 ' + result, dice.length, castItem().dice.s, dice.map(function (d) { return d.v; }), total, text);
}
function logSpell(what, n, sides, vals, total, text) {
  rollHistory.unshift({ name: casting.t.name + ' \u00B7 ' + what, n: n, s: sides, tone: castItem().cls.tone, vals: vals, matches: 0, mult: 1, total: total, bonus: 0, stat: null, text: text });
  if (rollHistory.length > 12) rollHistory.pop();
  renderLog();
}

/* One die in the tray that can be banked. note is a word shown under it. */
function castDie(v, note, rolling) {
  var x = castItem().dice, b = el('button', 'cast-die'), die = dieEl(x.s, rolling ? 'rolling' : ''), d = { v: v, note: note, state: 'free', el: b, die: die };
  b.type = 'button';
  b.appendChild(die);
  if (note) b.appendChild(el('span', null, note));
  b.addEventListener('click', function () {
    if (casting.picking) { useTrick(d); return; }
    d.state = d.state === 'bank' ? 'free' : 'bank';
    renderCast();
  });
  showDie(d);
  return d;
}
function showDie(d) {
  d.die.querySelector('.face').textContent = d.v;
  d.el.setAttribute('aria-label', 'Die showing ' + d.v + (d.note ? ', ' + d.note.toLowerCase() : ''));
}
/* None of the dice can reach the Target Number. */
function failCast() {
  var t = casting.t, tn = spellTN(t), dice = casting.dice, total = sumOf(dice), free = castItem().dice.safe, lost = free ? 0 : techCost(t), paid = payText(lost);
  casting.open = false;
  if (!free) {
    if (halfCost(t)) C.used['spirit-efficiency'] = true;
    payCast(lost);
  }
  renderFeatures();
  buildTechniques();
  logCast('Fail', dice, total, dice.map(function (d) { return d.v; }).join(' + ') + ' = ' + total + ' vs TN ' + tn + ' \u00B7 ' + paid);
  casting.msg = 'All your dice add up to ' + total + ', below ' + tn + '. The spell does not cast' + (free ? ', but the ' + castItem().name + ' keeps your Energy.' : ' and ' + paid + ' is spent.');
}

function rollCast() {
  if (!casting.t.tn) { castNoRoll(); return; }
  if (castBlock()) return;
  var x = castItem().dice, dice = [], my = ++token;
  unlockAudio();
  spendAction();
  turnNote('Spell: 1 AP spent.');
  for (var i = 0; i < x.n; i++) dice.push(castDie(rand(x.s), '', true));
  if (x.burst) dice.filter(function (d) { return d.v === x.s; }).forEach(function () { dice.push(castDie(rand(x.s), 'Extra', true)); });
  if (x.carry) {
    var low = Math.min.apply(null, dice.map(function (d) { return d.v; }));
    if (C.tomeDie) dice.push(castDie(C.tomeDie, 'Carried'));
    C.tomeDie = low;
  }
  persist();
  clearTimers();
  diceEl.innerHTML = '';
  $('castDone').innerHTML = '';
  clearResult();
  dice.forEach(function (d) {
    if (d.die.classList.contains('rolling')) d.die.querySelector('.face').textContent = rand(x.s);
    diceEl.appendChild(d.el);
  });
  casting.dice = dice; casting.casts = 0; casting.spirit = 0; casting.burst = false; casting.msg = ''; casting.tricked = casting.picking = false; casting.rolling = true;
  renderCast();
  playRattle(0.6);
  timers.push(setInterval(function () {
    dice.forEach(function (d) { if (d.die.classList.contains('rolling')) d.die.querySelector('.face').textContent = rand(x.s); });
  }, 70));
  timers.push(setTimeout(function () {
    if (my !== token) return;
    clearTimers();
    dice.forEach(function (d) { d.die.classList.remove('rolling'); d.die.querySelector('.face').textContent = d.v; });
    playLand(); buzz(25);
    casting.rolling = false;
    casting.open = true;
    /* Spirit only lowers a total, so a roll below the Target Number can never be saved. */
    if (castReach() < spellTN(casting.t)) failCast();
    renderCast();
  }, 600));
}

function castSpell() {
  var t = casting.t, tn = spellTN(t), dice = diceIn('bank'), sum = sumOf(dice), total = sum - casting.spirit;
  var burst = !!casting.burst, full = techCost(t, burst);
  if (total < tn || !canPay(full)) return;
  var exact = total === tn, cost = castCost(full, exact), paid = payText(cost), excess = castItem().dice.excess ? Math.floor((total - tn) / 2) : 0, grace = !t.damage && hasFeature('protective-grace');
  /* A damage spell only forms here. It rolls to hit, then for damage, once the implement's dice are finished with. */
  var power = castItem().power || 0, done = t.damage ? null : rollHeal(t, excess, power), does = done ? 'heals ' + done.n + ' HP' : '';
  C.spiritUsed = (C.spiritUsed || 0) + casting.spirit;
  if (halfCost(t)) C.used['spirit-efficiency'] = true;
  payCast(cost);
  renderFeatures();
  buildTechniques();
  logCast(exact ? 'Exact match' : 'Cast', dice, total, dice.map(function (d) { return d.v; }).join(' + ') + (casting.spirit ? plus('Spirit', -casting.spirit) : '') + ' = ' + total + ' vs TN ' + tn + ' \u00B7 ' + paid + (done ? ' \u00B7 heals ' + (done.text || done.n) : '') + (burst ? ' \u00B7 ' + t.burst.text : ''));
  dice.forEach(function (d) { d.state = 'used'; });
  casting.spirit = 0;
  casting.burst = casting.picking = false;
  casting.casts++;
  function doneRow(text) {
    var row = castRow(text), me = el('button', 'btn ghost', 'Heal me');
    me.type = 'button';
    me.addEventListener('click', function () {
      var max = maxOf('health');
      C.lost.health = Math.max(0, Math.min(max, C.lost.health || 0) - done.n);
      if (grace) C.turn.grace = C.turn.active ? 2 : 1;
      persist();
      refreshCombat();
      row.replaceChild(el('span', null, 'You: ' + (max - C.lost.health) + ' / ' + max + ' HP'), me);
    });
    row.appendChild(me);
    return row;
  }
  var name = 'Cast ' + casting.casts + (exact ? ' (exact)' : '') + ': ', row;
  if (done) {
    row = doneRow(name + does + (grace ? '. ' + GRACE_TEXT : ''));
    setResult(done.n, 'healing');
    addTwin(row, casting.casts, does, doneRow);
  } else {
    row = castRow(name + 'ready to roll to hit');
    casting.hits.push({ nth: casting.casts, name: name, burst: burst, overload: !!C.turn.overload, excess: excess, power: power, row: row, step: 'ready' });
  }
  $('castDone').appendChild(row);
  playLand(); buzz(20);
  turnNote('');
  if (castReach() < tn) closeCast(diceIn('free').length ? 'Your remaining dice cannot reach ' + tn + '.' : 'Spell finished.');
  else if (!canPay(techCost(t))) closeCast('');
  else renderCast();
}
function castRow(text) {
  var row = el('div', 'cast-row');
  row.appendChild(el('span', null, text));
  return row;
}
/* Twin Cast repeats one successful spell's outcome. Its button goes from every cast once it is used. makeRow builds the repeat's row. */
function addTwin(row, nth, does, makeRow, many, to) {
  if (!hasFeature('twin-cast') || C.used['twin-cast']) return;
  var twin = el('button', 'btn ghost twin', 'Twin Cast');
  twin.type = 'button';
  twin.addEventListener('click', function () {
    C.used['twin-cast'] = true;
    persist();
    renderFeatures();
    row.parentNode.insertBefore(makeRow('Twin Cast of cast ' + nth + ': ' + does + ' again'), row.nextSibling);
    Array.prototype.forEach.call($('castDone').querySelectorAll('.twin'), function (b) { b.remove(); });
    logCast('Twin Cast', [], '', does + ' again');
    if (/ damage$/.test(does)) dealAgain(parseInt(does, 10), many, to, casting && casting.t.gives);
  });
  row.appendChild(twin);
}

/* ---- hitting with a damage spell ----
   Every damage spell formed from one roll waits in casting.hits. Once the implement's dice are finished with, each becomes casting.strike in turn:
   'ready' (in a live fight, choosing targets) -> d20 to hit -> 'rolled' (the GM's device or the player says whether it hit) -> damage dice -> 'done' (only while another is waiting). */
function closeCast(msg) {
  casting.open = false;
  casting.msg = msg;
  nextStrike();
}
function nextStrike() {
  var s = casting.strike = casting.hits.shift() || null;
  if (s) {
    clearResult();
    diceEl.innerHTML = '';
    var d = dieEl(20, 'waiting');
    d.querySelector('.face').textContent = '?';
    diceEl.appendChild(d);
  }
  renderCast();
}
function renderStrike() {
  var s = casting.strike, t = casting.t, go = $('castGo'), fin = $('castFinish'), n = s.hit ? s.hit.n : 0;
  var which = casting.casts > 1 ? 'Cast ' + s.nth + ' of ' + casting.casts + ' \u00B7 ' : '';
  $('castBank').hidden = $('castBurst').hidden = $('castTrick').hidden = $('castBlood').hidden = true;
  go.disabled = false;
  go.hidden = s.step === 'rolling';
  fin.hidden = s.step !== 'rolled';
  fin.textContent = 'Missed';
  subEl.textContent = which + (s.damage ? 'Damage' : 'To hit \u00B7 d20' + (s.hit ? s.hit.adds : ' + half Int + Innate'));
  if (s.step === 'ready') {
    var nobody = noTargets();
    go.textContent = nobody ? 'Finish' : 'Roll to hit';
    go.disabled = aimMissing();
    calcEl.textContent = nobody || (go.disabled ? 'The spell is cast. Choose ' + (s.burst ? 'your targets' : 'a target') + ', then roll to hit.' : 'The spell is cast. Now roll to hit.');
  }
  else if (s.step === 'rolled' && s.shot && s.shot.v) {
    var landed = shotHits(s.shot).length > 0;
    go.hidden = !landed;
    fin.hidden = landed;
    go.textContent = 'Roll damage';
    fin.textContent = casting.hits.length ? 'Next' : 'Finish';
    calcEl.textContent = shotText(s.shot);
  }
  else if (s.step === 'rolled' && s.shot && !s.shot.late) { go.hidden = fin.hidden = true; calcEl.textContent = shotWaitText(s.shot); }
  else if (s.step === 'rolled') {
    go.textContent = 'Hit: roll damage';
    calcEl.textContent = 'Hits AT ' + n + ' or lower. A target with DT can roll to dodge and must beat ' + n + '.' + (s.burst ? ' Compare it with each target in the ' + t.burst.text + '.' : '');
  }
  else if (s.step === 'done') { go.textContent = (sesHoldsTurn() ? 'Next: cast ' : 'Roll to hit: cast ') + casting.hits[0].nth; calcEl.textContent = casting.msg; }
  else calcEl.textContent = '';
  updateUndoBtn();
}
function strikeGo() {
  var s = casting.strike;
  turnNote('');
  if (s.step === 'done') {
    nextStrike();
    s = casting.strike;
    if (sesHoldsTurn()) return; /* its targets come first */
  }
  if (s.step === 'ready' && noTargets()) {
    casting.hits = [];
    s.row.firstChild.textContent = s.name + 'no target left';
    endStrike('Every enemy is defeated.');
  } else if (s.step === 'ready') {
    if (aimMissing()) { turnNote('Choose a target first.'); return; }
    s.aim = aimTaken();
    s.hit = rollSpellHit();
    s.step = 'rolling';
    renderCast();
    rollInTray([[20, s.hit.d]], function () {
      s.step = 'rolled';
      setResult(s.hit.n, 'to hit');
      logSpell('To hit', 1, 20, [s.hit.d], s.hit.n, s.hit.text);
      if (s.aim && sesHoldsTurn()) s.shot = aimShot(s.hit.n, s.aim, casting.t.name);
      renderCast();
    });
  } else if (s.step === 'rolled') {
    /* Who takes it: those the GM's device says were hit, or the only target. Otherwise the player is asked. */
    var to = s.shot && s.shot.v ? shotHits(s.shot) : s.aim && s.aim.length === 1 ? s.aim : null;
    s.damage = rollSpellDamage(casting.t, s.burst, s.overload, s.excess, s.power);
    s.step = 'rolling';
    renderCast();
    rollInTray(s.damage.dice, function () {
      var does = s.damage.n + ' damage';
      setResult(s.damage.n, 'damage');
      logSpell('Damage', casting.t.damage.n || 1, casting.t.damage.die, [], s.damage.n, s.damage.text + (s.burst ? ' in a ' + casting.t.burst.text : ''));
      s.row.firstChild.textContent = s.name + does;
      addTwin(s.row, s.nth, does, castRow, s.burst, to);
      offerHit(s.damage.n, s.burst, true, to, casting.t.gives);
      endStrike(s.burst && !to ? 'Every target hit in the ' + casting.t.burst.text + ' takes this.' : casting.t.gives ? 'It gives ' + givesText(casting.t.gives) + '.' : '');
    });
  }
}
function strikeMissed() {
  var s = casting.strike;
  s.row.firstChild.textContent = s.name + 'missed';
  setResult('', 'Missed');
  endStrike('');
}
/* Leaves the outcome in the tray until the next roll. */
function endStrike(msg) {
  casting.msg = msg;
  if (casting.hits.length) casting.strike.step = 'done';
  else { casting.strike = null; $('castFinish').textContent = 'Finish'; }
  renderCast();
}
/* Rolls dice, each [sides, result], in the tray and then calls done. */
function rollInTray(dice, done) {
  clearTimers();
  unlockAudio();
  clearResult();
  diceEl.innerHTML = '';
  var my = ++token, wait = reduce ? 120 : 620;
  var els = dice.map(function (x) { var d = dieEl(x[0], 'rolling'); diceEl.appendChild(d); return d; });
  function tumble() { els.forEach(function (d, i) { d.querySelector('.face').textContent = rand(dice[i][0]); }); }
  tumble();
  timers.push(setInterval(tumble, 70));
  playRattle(wait / 1000);
  timers.push(setTimeout(function () {
    if (my !== token) return;
    clearTimers();
    els.forEach(function (d, i) {
      d.classList.remove('rolling');
      d.querySelector('.face').textContent = dice[i][1];
      d.classList.add('land');
      if (dice[i][1] === dice[i][0]) d.classList.add('max');
      else if (dice[i][1] === 1) d.classList.add('min');
    });
    playLand(); buzz(20);
    done();
  }, wait));
}

$('castBurst').addEventListener('click', function () { casting.burst = !casting.burst; renderCast(); });
$('castTrick').addEventListener('click', function () {
  var trick = TRICKS[castItem().dice.trick];
  if (trick.pick) { casting.picking = !casting.picking; renderCast(); return; }
  var ready = unusedDice().filter(trick.can);
  useTrick(ready.find(function (d) { return d.state === 'free'; }) || ready[0]);
});
$('castBlood').addEventListener('click', function () { casting.blood = !casting.blood; renderCast(); });
$('castLess').addEventListener('click', function () { casting.spirit++; renderCast(); });
$('castMore').addEventListener('click', function () { casting.spirit--; renderCast(); });
