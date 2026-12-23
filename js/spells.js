/* Casting spells in the dice tray. */

/* ---- casting ----
   Roll the implement's dice, bank some of them to reach the Target Number, and cast. Each die is used once, so a good roll can give several casts.
   An exact total refunds 1 Energy. Spirit points lower a total by 1 each and come back when a turn starts. */
var casting = null;   /* the spell in the tray, or null */
function implementsOf(c) { return c.equipped.filter(function (e) { return itemOf(e.itemId).kind === 'implement'; }); }
function castItem() { return itemOf(C.equipped.find(function (e) { return e.uid === casting.uid; }).itemId); }
function spiritPool() { return Math.max(0, statOf('spirit')) * (castItem().dice.pool || 1); }
function spiritLeft() { return Math.max(0, spiritPool() - (C.spiritUsed || 0)); }
function sumOf(dice) { return dice.reduce(function (a, d) { return a + d.v; }, 0); }
function diceIn(state) { return casting.dice.filter(function (d) { return d.state === state; }); }

function implementCard(e, it) {
  var b = el('button', 'weapon');
  b.type = 'button';
  b.dataset.uid = e.uid;
  b.style.setProperty('--tone', it.cls.tone);
  b.appendChild(el('span', 'w-name', it.name));
  var dd = el('span', 'w-dice');
  dd.appendChild(miniDie(it.dice.s));
  dd.appendChild(el('span', null, it.dice.n + 'd' + it.dice.s));
  b.appendChild(dd);
  b.appendChild(el('span', 'w-mods', 'Casts spells'));
  b.addEventListener('click', function () { primeImplement(it, b); });
  return b;
}

function openCast(t) {
  if (rollInFlight() || castBusy()) return;
  var list = implementsOf(C), held = current && (current.phase === 'implement' || current.phase === 'cast');
  techNote('');
  if (C.wounds.some(function (w) { return w.id === 'shattered-jaw'; })) { techNote('Your shattered jaw stops you from casting ' + t.name + '.'); return; }
  if (!list.length) { techNote('Equip an implement, such as a Wand, on the Character page to cast ' + t.name + '.'); return; }
  loadSpell(t, held ? current.uid : list[0].uid);
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

/* Gets a spell ready in the tray. Nothing is rolled or spent until its Roll button is tapped. */
function loadSpell(t, uid) {
  var btn = document.querySelector('.weapon[data-uid="' + uid + '"]'), it = itemOf(C.equipped.find(function (e) { return e.uid === uid; }).itemId);
  loadTray(it, btn, it.dice, '', '');
  current.phase = 'cast';
  current.tech = t;
  casting = { t: t, uid: uid, dice: null, open: false, rolling: false, spirit: 0, casts: 0, msg: '' };
  titleEl.textContent = t.name;
  againEl.innerHTML = '';
  addAction('Roll', function () { if (casting.open) castSpell(); else rollCast(); });
  againEl.lastChild.id = 'castGo';
  addAction('Finish', function () { casting.open = false; casting.msg = 'Spell finished.'; renderCast(); });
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
  $('castBank').hidden = true;
  $('castDone').innerHTML = '';
  updateUndoBtn();
}
/* Rolled dice have to be used, or finished with, before something else goes in the tray. */
function castBusy() {
  if (!casting || !(casting.open || casting.rolling)) return false;
  if (casting.open) turnNote('Cast or finish ' + casting.t.name + ' in the tray first.');
  return true;
}
/* Why the dice cannot be rolled right now, or nothing. */
function castBlock() {
  var hands = woundMods(C).hands;
  if (castItem().dice.bothHands && (hands.mainhand || hands.offhand || (slotEntry(C, 'mainhand') && slotEntry(C, 'offhand')))) return 'The ' + castItem().name + ' needs both hands to cast. Your other hand has to be empty and uninjured.';
  if (casting.t.uses && C.used[casting.t.id]) return casting.casts ? '' : casting.t.name + ' is used. ' + regainText(casting.t.uses);
  if (currentEnergy() < techCost(casting.t)) return 'Not enough Energy. ' + casting.t.name + ' costs ' + techCost(casting.t) + ' and you have ' + currentEnergy() + '.';
  return actionBlock('spell');
}

/* A spell with no Target Number: one tap casts it for its full cost. */
function renderNoRoll() {
  var t = casting.t, go = $('castGo'), why = castBlock(), done = !!(t.uses && C.used[t.id]);
  subEl.textContent = castItem().name + ' \u00B7 ' + techCost(t) + ' Energy' + (t.uses ? ' \u00B7 Once per ' + t.uses : '');
  $('castBank').hidden = $('castBurst').hidden = true;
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
  playLand(); buzz(20);
  turnNote('Spell: 1 AP spent.');
  buildTechniques();
  renderCast();
}
/* A damage spell's roll to hit: d20 + half of Intelligence, compared with the target's AT. Meeting the AT hits. */
function rollSpellHit() {
  var d = rand(20), half = Math.floor(statOf('intelligence') / 2), acc = woundMods(C).acc, n = d + half + acc;
  return { n: n, text: 'd20 (' + d + ')' + plus('half Int', half) + (acc ? plus('Wounds', acc) : '') + ' = ' + n };
}
/* What a damage spell deals, with every feature that adds to it. */
function rollSpellDamage(t, burst) {
  var d = rand(t.damage.die), st = statOf(t.damage.stat), n = d + st, text = '1d' + t.damage.die + ' (' + d + ')' + plus(STAT_NAME[t.damage.stat], st);
  if (hasFeature('primed-stance')) { var int = statOf('intelligence'); n += int; text += plus('Int', int); }
  if (burst) { var b = rand(t.burst.die); n += b; text += ' + 1d' + t.burst.die + ' (' + b + ')'; }
  n = Math.max(0, n);
  if (C.turn.overload) { n *= 2; text = '(' + text + ') \u00D7 2'; }
  return { n: n, text: text + ' = ' + n };
}
/* What a healing spell restores, with every feature that adds to it. */
function rollHeal(t) {
  var base = Math.max(0, statOf(t.heal)), n = base, text = '';
  if (t.healing && hasFeature('restorative-practices')) { var d = rand(4); n += d; text = STAT_NAME[t.heal] + ' ' + base + ' + 1d4 (' + d + ')'; }
  var times = (t.healing && C.turn.overflow ? 2 : 1) * (C.turn.overload ? 2 : 1);
  if (times > 1) { text = (text ? '(' + text + ')' : STAT_NAME[t.heal] + ' ' + base) + ' \u00D7 ' + times; n *= times; }
  return { n: n, text: text ? text + ' = ' + n : '' };
}

function renderCast() {
  if (!C.equipped.some(function (e) { return e.uid === casting.uid; })) return;
  if (!casting.t.tn) { renderNoRoll(); return; }
  var t = casting.t, cost = techCost(t), tn = spellTN(t), int = statOf('intelligence'), it = castItem(), open = casting.open, go = $('castGo'), fin = $('castFinish');
  subEl.textContent = it.name + ' ' + it.dice.n + 'd' + it.dice.s + ' \u00B7 TN ' + tn + ' \u00B7 ' + cost + ' Energy' + (halfCost(t) ? ' (half cost)' : '');
  $('castBank').hidden = !open;
  $('castBurst').hidden = !(open && t.burst);
  if (casting.dice) casting.dice.forEach(function (d) {
    d.el.setAttribute('aria-pressed', d.state === 'bank' ? 'true' : 'false');
    d.el.classList.toggle('used', d.state === 'used');
    d.el.disabled = !open || d.state === 'used';
  });
  updateUndoBtn();
  go.hidden = casting.rolling;
  fin.hidden = true;
  if (casting.rolling) { calcEl.textContent = ''; return; }
  if (!open) {
    var why = castBlock(), ready = 'Ready to roll.' + (int ? ' TN ' + t.tn + ' is ' + tn + ' with Int ' + num(int) + '.' : '') + (it.dice.carry && C.tomeDie ? ' Carrying over a ' + C.tomeDie + '.' : '');
    go.textContent = (casting.dice ? 'Roll again' : 'Roll to cast') + ' (1 AP)';
    go.disabled = !!why;
    calcEl.textContent = [casting.dice ? casting.msg : (why ? '' : ready), why].filter(Boolean).join(' ');
    return;
  }
  var sum = sumOf(diceIn('bank')), poor = currentEnergy() < cost;
  if (t.burst) {
    var bb = $('castBurst'), afford = currentEnergy() >= techCost(t, true);
    if (!afford) casting.burst = false;
    if (casting.burst) cost = techCost(t, true);
    bb.disabled = !afford;
    bb.setAttribute('aria-pressed', casting.burst ? 'true' : 'false');
    bb.textContent = 'Burst: +1d' + t.burst.die + ' in a ' + t.burst.text + ' (+' + (techCost(t, true) - techCost(t)) + ' Energy)';
  }
  casting.spirit = Math.min(casting.spirit, Math.max(0, sum - tn), spiritLeft());
  var total = sum - casting.spirit;
  $('castTotal').textContent = total + ' / ' + tn;
  $('castSpirit').textContent = spiritLeft() - casting.spirit;
  $('castLess').disabled = total <= tn || casting.spirit >= spiritLeft();
  $('castMore').disabled = casting.spirit < 1;
  go.textContent = total < tn ? 'Cast' : 'Cast (' + (total === tn ? Math.max(0, cost - 1) : cost) + ' Energy)';
  go.disabled = total < tn || poor;
  /* A roll that can still cast has to be used at least once. */
  fin.hidden = !(casting.casts || poor || sumOf(diceIn('free')) + sum < tn);
  calcEl.textContent = poor ? 'Not enough Energy to cast.' : total === tn ? 'Exact match: refunds 1 Energy.' : (total > tn ? 'Over by ' + (total - tn) + ': full Energy cost.' : 'Tap dice to bank them. You need ' + (tn - total) + ' more.');
}
function logCast(result, dice, total, text) {
  rollHistory.unshift({ name: casting.t.name + ' \u00B7 ' + castItem().name + ' \u00B7 ' + result, n: dice.length, s: castItem().dice.s, tone: castItem().cls.tone, vals: dice.map(function (d) { return d.v; }), matches: 0, mult: 1, total: total, bonus: 0, stat: null, text: text });
  if (rollHistory.length > 12) rollHistory.pop();
  renderLog();
}

function rollCast() {
  if (!casting.t.tn) { castNoRoll(); return; }
  if (castBlock()) return;
  var x = castItem().dice, dice = [], my = ++token;
  unlockAudio();
  spendAction();
  turnNote('Spell: 1 AP spent.');
  for (var i = 0; i < x.n; i++) dice.push({ v: rand(x.s) });
  if (x.carry) {
    var low = Math.min.apply(null, dice.map(function (d) { return d.v; }));
    if (C.tomeDie) dice.push({ v: C.tomeDie, carried: true });
    C.tomeDie = low;
  }
  persist();
  clearTimers();
  diceEl.innerHTML = '';
  $('castDone').innerHTML = '';
  dice.forEach(function (d) {
    var b = el('button', 'cast-die'), die = dieEl(x.s, d.carried ? '' : 'rolling');
    b.type = 'button';
    b.setAttribute('aria-label', 'Die showing ' + d.v + (d.carried ? ', carried over' : ''));
    die.querySelector('.face').textContent = d.carried ? d.v : rand(x.s);
    b.appendChild(die);
    if (d.carried) b.appendChild(el('span', null, 'Carried'));
    b.addEventListener('click', function () { d.state = d.state === 'bank' ? 'free' : 'bank'; renderCast(); });
    d.state = 'free'; d.el = b; d.die = die;
    diceEl.appendChild(b);
  });
  casting.dice = dice; casting.casts = 0; casting.spirit = 0; casting.burst = false; casting.msg = ''; casting.rolling = true;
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
    var total = sumOf(dice), tn = spellTN(casting.t);
    if (total < tn) {
      var lost = techCost(casting.t);
      if (halfCost(casting.t)) C.used['spirit-efficiency'] = true;
      changeEnergy(lost);
      renderFeatures();
      buildTechniques();
      logCast('Fail', dice, total, dice.map(function (d) { return d.v; }).join(' + ') + ' = ' + total + ' vs TN ' + tn + ' \u00B7 ' + lost + ' Energy');
      casting.open = false;
      casting.msg = 'All your dice add up to ' + total + ', below ' + tn + '. The spell does not cast and ' + lost + ' Energy is spent.';
    }
    renderCast();
  }, 600));
}

function castSpell() {
  var t = casting.t, tn = spellTN(t), dice = diceIn('bank'), sum = sumOf(dice), total = sum - casting.spirit;
  var burst = !!casting.burst, full = techCost(t, burst);
  if (total < tn || currentEnergy() < full) return;
  var exact = total === tn, cost = Math.max(0, full - (exact ? 1 : 0)), grace = !t.damage && hasFeature('protective-grace');
  var done = t.damage ? rollSpellDamage(t, burst) : rollHeal(t), heal = done.n;
  var hit = t.damage ? rollSpellHit() : null;
  var does = t.damage ? 'deals ' + done.n + ' damage' + (burst ? ' in a ' + t.burst.text : '') : 'heals ' + done.n + ' HP';
  C.spiritUsed = (C.spiritUsed || 0) + casting.spirit;
  if (halfCost(t)) C.used['spirit-efficiency'] = true;
  changeEnergy(cost);
  renderFeatures();
  buildTechniques();
  logCast(exact ? 'Exact match' : 'Cast', dice, total, dice.map(function (d) { return d.v; }).join(' + ') + (casting.spirit ? plus('Spirit', -casting.spirit) : '') + ' = ' + total + ' vs TN ' + tn + ' \u00B7 ' + cost + ' Energy \u00B7 ' + (hit ? 'to hit ' + hit.text + ' \u00B7 ' : '') + (t.damage ? 'deals ' : 'heals ') + (done.text || done.n) + (burst ? ' in a ' + t.burst.text : ''));
  dice.forEach(function (d) { d.state = 'used'; });
  casting.spirit = 0;
  casting.burst = false;
  casting.casts++;
  function doneRow(text) {
    var row = el('div', 'cast-row'), me = el('button', 'btn ghost', 'Heal me');
    row.appendChild(el('span', null, text));
    if (t.damage) return row;
    me.type = 'button';
    me.addEventListener('click', function () {
      var max = maxOf('health');
      C.lost.health = Math.max(0, Math.min(max, C.lost.health || 0) - heal);
      if (grace) C.turn.grace = C.turn.active ? 2 : 1;
      persist();
      refreshCombat();
      row.replaceChild(el('span', null, 'You: ' + (max - C.lost.health) + ' / ' + max + ' HP'), me);
    });
    row.appendChild(me);
    return row;
  }
  var row = doneRow('Cast ' + casting.casts + (exact ? ' (exact)' : '') + ': ' + (hit ? hit.n + ' to hit, ' : '') + does + (done.text ? '. ' + done.text + '.' : '') + (grace ? (done.text ? ' ' : '. ') + GRACE_TEXT : ''));
  if (hit) row.firstChild.appendChild(el('small', 'cast-hit', 'To hit: ' + hit.text + '. Hits AT ' + hit.n + ' or lower. A target with DT can roll to dodge and must beat ' + hit.n + '.'));
  $('castDone').appendChild(row);
  /* Twin Cast repeats one successful spell's outcome. Its button goes from every cast once it is used. */
  if (hasFeature('twin-cast') && !C.used['twin-cast']) {
    var twin = el('button', 'btn ghost twin', 'Twin Cast'), nth = casting.casts;
    twin.type = 'button';
    twin.addEventListener('click', function () {
      C.used['twin-cast'] = true;
      persist();
      renderFeatures();
      row.parentNode.insertBefore(doneRow('Twin Cast of cast ' + nth + ': ' + does + ' again.'), row.nextSibling);
      Array.prototype.forEach.call($('castDone').querySelectorAll('.twin'), function (b) { b.remove(); });
      logCast('Twin Cast', [], '', does + ' again');
    });
    row.appendChild(twin);
  }
  playLand(); buzz(20);
  turnNote('');
  if (sumOf(diceIn('free')) < tn) { casting.open = false; casting.msg = diceIn('free').length ? 'Your remaining dice cannot reach ' + tn + '.' : 'Spell finished.'; }
  else if (currentEnergy() < techCost(t)) casting.open = false;
  renderCast();
}

$('castBurst').addEventListener('click', function () { casting.burst = !casting.burst; renderCast(); });
$('castLess').addEventListener('click', function () { casting.spirit++; renderCast(); });
$('castMore').addEventListener('click', function () { casting.spirit--; renderCast(); });
