/* AT, DT and the dodge roll. */

/* Defence comes from the equipped armour, and a shield adds to AT. */
var defRefs = {}, defNow = { at: 0, dt: 0 }; /* defNow: the open character's AT and DT */
function buildDefence() {
  var host = $('defGrid');
  host.innerHTML = '';
  defRefs = {};
  [['at', 'AT', 'Armour'], ['dt', 'DT', 'Dodge']].forEach(function (d) {
    var isDt = d[0] === 'dt';
    var tile = el(isDt ? 'button' : 'div', 'def' + (isDt ? ' def-btn' : ''));
    if (isDt) { tile.type = 'button'; tile.setAttribute('aria-haspopup', 'dialog'); tile.addEventListener('click', openDodge); }
    tile.appendChild(el('div', 'res-label', d[1]));
    var v = el('div', 'def-val', '0');
    tile.appendChild(v);
    var sub = el('div', 'def-sub', d[2]);
    tile.appendChild(sub);
    host.appendChild(tile);
    defRefs[d[0]] = v;
    if (isDt) { defRefs.dtSub = sub; defRefs.dtTile = tile; } else defRefs.atSub = sub;
  });
}
function updateDefence() {
  var arm = null;
  C.equipped.forEach(function (e) { var it = itemOf(e.itemId); if (it.kind === 'armour' && !arm) arm = it; });
  if (!defRefs.at) return;
  var at = arm ? arm.at : 0, parts = '', hurt = woundMods(C), base = at;
  C.equipped.forEach(function (e) { var it = itemOf(e.itemId); if (it.kind === 'shield') { at += it.at; parts += plus(it.name, it.at); } });
  featuresOf(C).forEach(function (f) { if (f.at) { at += f.at; parts += plus(f.name, f.at); } });
  if (C.turn.surge) { at += SURGE_AT; parts += plus('Defensive Surge', SURGE_AT); }
  if (C.turn.evade) { at += EVADE; parts += plus('Evasive Step', EVADE); }
  if (C.turn.grace) { at += GRACE; parts += plus('Protective Grace', GRACE); }
  if (perfGuard()) { at += perfGuard(); parts += plus('Horn', perfGuard()); }
  var cond = condMods(C.conds);
  if (cond.at) { at -= cond.at; parts += plus('Conditions', -cond.at); }
  if (hurt.at) { at += hurt.at; parts += plus('Wounds', hurt.at); }
  defNow = { at: Math.max(0, at), dt: dodgeMods().dt };
  defRefs.at.textContent = defNow.at;
  defRefs.at.classList.toggle('hurt', hurt.at < 0 || cond.at > 0);
  defRefs.atSub.textContent = 'Armour' + (parts ? ' ' + base + parts : '');
  defRefs.dt.textContent = num(defNow.dt);
  defRefs.dt.classList.toggle('hurt', hurt.dt < 0);
  var fails = C.dodgeFails || 0;
  defRefs.dtSub.textContent = fails >= 2 ? 'Dodge locked' : (fails ? 'Tap to dodge \u00B7 ' + fails + ' failed' : 'Tap to dodge');
  defRefs.dtTile.classList.toggle('locked', fails >= 2);
}

/* Dodge roll: d20 + DT + half Agility must beat the incoming attack roll. Two failed dodges in a row lock dodging
   until you block the next attack with AT or a full round passes out of range of an enemy. */
var dodging = false;
function dodgeMods() {
  var arm = null;
  C.equipped.forEach(function (e) { var it = itemOf(e.itemId); if (it.kind === 'armour' && !arm) arm = it; });
  return { dt: (arm && arm.dt != null ? arm.dt : 0) + woundMods(C).dt + (C.turn.evade ? EVADE : 0) + (C.turn.grace ? GRACE : 0) + perfGuard(), agi: halfStat('agility'), tired: tiredRoll() };
}
function renderDodge() {
  var m = dodgeMods(), fails = C.dodgeFails || 0, locked = fails >= 2;
  $('dodgeInfo').textContent = locked
    ? 'Dodge locked after 2 failed dodges in a row. Use AT against the next attack, or let a full round pass out of range of an enemy.'
    : 'Rolls d20' + plus('DT', m.dt) + plus('half Agi', m.agi) + (m.tired ? plus(tiredBy(), m.tired) : '') + '. Beat the attack roll to dodge. Failed dodges in a row: ' + fails + ' of 2.';
  $('dodgeRoll').disabled = locked || dodging || foeDodge === 'done';
  $('dodgeIncoming').disabled = locked || !!foeDodge;
  $('dodgeReset').hidden = fails === 0;
}
function openDodge() {
  $('dodgeResult').textContent = '';
  $('dodgeResult').classList.remove('ok', 'bad');
  $('dodgeDie').innerHTML = '';
  $('dodgeIncoming').value = '';
  renderDodge();
  $('dodgePop').hidden = false;
  $('dodgeBack').hidden = false;
  if (!$('dodgeIncoming').disabled) $('dodgeIncoming').focus();
}
function closeDodge() { $('dodgePop').hidden = true; $('dodgeBack').hidden = true; foeDodge = ''; renderFoe(); }
function resetDodge() {
  C.dodgeFails = 0;
  persist();
  updateDefence();
  renderDodge();
  $('dodgeResult').textContent = 'Dodge is available again.';
  $('dodgeResult').classList.remove('ok', 'bad');
}
$('dodgeClose').addEventListener('click', closeDodge);
$('dodgeBack').addEventListener('click', closeDodge);
$('dodgeAT').addEventListener('click', resetDodge);
$('dodgeRound').addEventListener('click', resetDodge);
$('dodgeIncoming').addEventListener('input', function () { this.value = this.value.replace(/[^0-9]/g, '').slice(0, 3); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('dodgePop').hidden) closeDodge(); });
$('dodgeRoll').addEventListener('click', function () {
  if (dodging || (C.dodgeFails || 0) >= 2) return;
  var incoming = parseInt($('dodgeIncoming').value, 10);
  var out = $('dodgeResult');
  out.classList.remove('ok', 'bad');
  if (!isFinite(incoming)) { out.textContent = 'Enter the incoming attack roll first.'; $('dodgeIncoming').focus(); return; }
  unlockAudio();
  dodging = true;
  var foe = foeDodge;
  renderDodge();
  var m = dodgeMods(), r = rand(20);
  var host = $('dodgeDie');
  host.innerHTML = '';
  out.textContent = '';
  var d = dieEl(20, 'rolling'); d.querySelector('.face').textContent = rand(20); host.appendChild(d);
  var fl = setInterval(function () { d.querySelector('.face').textContent = rand(20); }, 70);
  playRattle(reduce ? 0.12 : 0.55);
  setTimeout(function () {
    clearInterval(fl);
    d.classList.remove('rolling'); d.querySelector('.face').textContent = r; d.classList.add('land');
    playLand(); buzz(20);
    dodging = false;
    var total = r + m.dt + m.agi + m.tired, ok = total > incoming;
    C.dodgeFails = ok ? 0 : Math.min(2, (C.dodgeFails || 0) + 1);
    persist();
    updateDefence();
    var mathText = r + plus('DT', m.dt) + plus('half Agi', m.agi) + (m.tired ? plus(tiredBy(), m.tired) : '') + ' = ' + total + ' vs ' + incoming;
    out.textContent = (ok ? 'Dodged! ' : 'Failed. ') + mathText;
    out.classList.add(ok ? 'ok' : 'bad');
    rollHistory.unshift({ name: 'Dodge \u00B7 ' + (ok ? 'Success' : 'Fail'), n: 1, s: 20, tone: 'var(--b)', vals: [r], matches: 0, mult: 1, total: total, bonus: 0, stat: null, text: mathText });
    if (rollHistory.length > 12) rollHistory.pop();
    renderLog();
    if (foe) { foeDodged(foe, ok); if ($('dodgePop').hidden) { foeDodge = ''; renderFoe(); } }
    renderDodge();
  }, reduce ? 120 : 600);
});
