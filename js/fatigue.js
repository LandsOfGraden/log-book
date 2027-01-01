/* Fatigue, and the weight a character carries. Players set their own fatigue; only resting changes it for them. */

function clampFatigue(n) { return Math.max(0, Math.min(FATIGUE.length, clampInt(n))); }
/* The current level's entry, with no penalties when the character is not fatigued. */
function fatigueMods(c) { return FATIGUE[(c.fatigue || 0) - 1] || { name: '', move: 0, physical: 0, all: 0, rest: 1 }; }
/* What fatigue adds to a roll: 0 or less. */
/* Conditions count here too. tiredHit is for hit rolls, which more of them affect. */
function tiredRoll() { return 0 - fatigueMods(C).all - condMods(C.conds).roll; }
function tiredHit() { return tiredRoll() - condMods(C.conds).hit; }
function tiredSkill(sk) { var f = fatigueMods(C); return 0 - (f.all || (PHYSICAL_SKILLS.indexOf(sk.id) >= 0 ? f.physical : 0)) - condMods(C.conds).roll; }
function turnAP(c) { return condMods(c.conds).stun ? 0 : fatigueMods(c).ap || TURN_AP; }

/* ---- weight ---- */
function itemWeight(it) { var x = infoOf(it); return x && x.weight !== undefined ? x.weight : (it === UNKNOWN ? 0 : 1); }
function entryWeight(e) { return itemWeight(itemOf(e.itemId)) * (e.qty ? Math.ceil(e.qty / AMMO_BUNDLE) : 1); }
function coinWeight(c) { return Math.floor(COINS.reduce(function (n, x) { return n + c.coins[x.id]; }, 0) / COINS_PER_WEIGHT); }
function carriedWeight(c) { return c.bag.concat(c.equipped).reduce(function (n, e) { return n + entryWeight(e); }, coinWeight(c)); }
function carryMax(c) { return Math.max(0, CARRY_BASE + CARRY_PER_MIGHT * statOf('might', c)); }
/* The fatigue level being over the limit gives: 1, and 1 more for each full 5 above it. */
function overLevel(c) {
  var over = carriedWeight(c) - carryMax(c);
  return over > 0 ? Math.min(FATIGUE.length, 1 + Math.floor(over / OVER_STEP)) : 0;
}

function renderLoad() {
  var w = carriedWeight(C), max = carryMax(C), over = w - max, lv = overLevel(C), coins = coinWeight(C);
  $('loadNow').textContent = w;
  $('loadMax').textContent = '/ ' + max;
  $('loadTile').classList.toggle('down', over > 0);
  $('loadNow').classList.toggle('hurt', over > 0);
  $('loadBar').style.width = (max ? Math.min(100, w / max * 100) : (w ? 100 : 0)) + '%';
  $('loadText').textContent = over > 0
    ? 'Over-encumbered by ' + over + '. This gives fatigue level ' + lv + ' (' + FATIGUE[lv - 1].name + '), and more the longer you carry it without a rest.'
    : CARRY_BASE + ' + Might ' + num(statOf('might')) + ' \u00D7 ' + CARRY_PER_MIGHT + (coins ? '. Coins weigh ' + coins + '.' : '');
  $('loadTake').hidden = !(lv > C.fatigue);
  $('loadTake').textContent = 'Set fatigue to level ' + lv;
}

/* ---- fatigue ---- */
function renderFatigue() {
  var n = C.fatigue, f = FATIGUE[n - 1], pips = $('fatPips');
  pips.innerHTML = '';
  FATIGUE.forEach(function (x, i) { pips.appendChild(el('span', i < n ? 'on' : null)); });
  pips.setAttribute('aria-label', 'Fatigue level ' + n + ' of ' + FATIGUE.length);
  $('fatName').textContent = f ? n + ' \u00B7 ' + f.name : 'None';
  $('fatText').textContent = f ? f.text + ' ' + f.effects : 'Add a level for over-encumbrance, 24 hours without rest, harsh weather, hunger or thirst, failed endurance checks or drained energy.';
  $('fatTile').classList.toggle('down', n >= 4);
  $('fatMinus').disabled = !n;
  $('fatPlus').disabled = n >= FATIGUE.length;
  $('fatClear').hidden = !n;
}
function setFatigue(n) {
  C.fatigue = clampFatigue(n);
  C.turn.ap = Math.min(C.turn.ap, turnAP(C));
  persist();
  updateSheetValues();
  renderTurn();
  renderLoad();
}
/* Fatigue after a rest. Returns what happened, for the rest message. */
function restFatigue(full) {
  var was = C.fatigue, f = fatigueMods(C);
  if (!was) return '';
  if (overLevel(C)) return ' Your fatigue stays while you are over-encumbered.';
  if (f.fullOnly && !full) return ' You are Broken: only a full rest, shelter or a healer helps.';
  C.fatigue = clampFatigue(Math.max(0, was - (full ? 2 : 1)));
  return ' Fatigue went from ' + was + ' to ' + C.fatigue + '.';
}

$('fatMinus').addEventListener('click', function () { setFatigue(C.fatigue - 1); });
$('fatPlus').addEventListener('click', function () { setFatigue(C.fatigue + 1); });
$('fatClear').addEventListener('click', function () { setFatigue(0); showNote('resMsg', 'All fatigue removed.'); });
$('loadTake').addEventListener('click', function () { setFatigue(overLevel(C)); });
