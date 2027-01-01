/* Gaining, showing and treating wounds. */

function renderWounds() {
  var n = C.wounds.length, pips = $('woundPips'), list = $('woundList');
  var grievous = C.wounds.some(function (w) { return w.tier === 3; });
  pips.innerHTML = '';
  WOUNDS.forEach(function (w, i) { pips.appendChild(el('span', i < n ? 'on' : null)); });
  pips.setAttribute('aria-label', n + ' of ' + WOUNDS.length + ' wounds');
  $('woundPlus').disabled = n >= WOUNDS.length;
  $('woundTile').classList.toggle('down', grievous);
  $('woundText').textContent = grievous ? 'You are unconscious with a Grievous Wound.' : 'You gain one each time you drop to 0 HP. Your Health then refills, and any leftover damage carries over.';
  $('woundText').hidden = n > 0 && !grievous;
  list.innerHTML = '';
  C.wounds.forEach(function (w) { list.appendChild(woundCard(w)); });
}

/* A box for the Medicine score, yours or an ally's, and the buttons that roll it. A Healer's perk adds M1. go(score, withM1). */
function medicineRow(box, acts, fn) {
  var lab = el('label', null, 'Medicine score (yours or an ally\u2019s)'), inp = el('input');
  inp.type = 'text'; inp.inputMode = 'numeric'; inp.maxLength = 3; inp.autocomplete = 'off';
  inp.value = skillScore(SKILLS.find(function (s) { return s.id === 'medicine'; }));
  lab.appendChild(inp);
  box.appendChild(lab);
  function add(text, m1) {
    var b = el('button', 'btn', text); b.type = 'button';
    b.addEventListener('click', function () { fn(parseInt(inp.value, 10) || 0, m1); });
    acts.appendChild(b);
  }
  add('Roll Medicine', false);
  if (C.lifestyle === 'healer') add('Roll with M1 (+1d' + M1_DIE + ')', true);
}

function woundCard(w) {
  var table = WOUNDS[w.tier - 1], x = woundInfo(w), box = el('div', 'wound');
  box.appendChild(el('span', 'tech-meta', table.name + ' \u00B7 ' + (table.dc ? 'Medicine ' + table.dc : 'Grievous')));
  box.appendChild(picker('Injury', table.list.map(function (i) { return [i.id, i.name]; }), w.id, function (v) {
    w.id = v;
    w.pick = rollPick(woundInfo(w));
    woundsChanged(dropHeld());
  }));
  if (x) box.appendChild(el('p', 'wound-text', x.text));
  if (x && x.options) box.appendChild(picker(x.optLabel, x.options, w.pick, function (v) { w.pick = v; woundsChanged(dropHeld()); }));
  var acts = el('div', 'feat-acts');
  if (w.ready) medicineRow(box, acts, function (score, m1) { treatWound(w, score, m1); });
  else box.appendChild(el('p', 'wound-text', table.dc ? 'Can be treated during a rest.' : 'Cannot be treated during a rest. It needs major healing, ritual magic or specialized medical care.'));
  var rm = el('button', 'btn ghost', 'Remove'); rm.type = 'button';
  rm.setAttribute('aria-label', 'Remove ' + (x ? x.name : table.name));
  rm.addEventListener('click', function () { C.wounds.splice(C.wounds.indexOf(w), 1); woundsChanged(''); });
  acts.appendChild(rm);
  box.appendChild(acts);
  return box;
}

function woundsChanged(msg) { persist(); renderChar(); showNote('resMsg', msg); }

function rollPick(x) { return x && x.options && !x.choose ? x.options[rand(x.options.length) - 1][0] : ''; }

/* Adds the next wound, rolled among the injuries on its table that you do not already have. Returns what happened. */
function gainWound() {
  var tier = C.wounds.length + 1, table = WOUNDS[tier - 1];
  var open = table.list.filter(function (x) { return !C.wounds.some(function (w) { return w.id === x.id; }); });
  var x = open[rand(open.length) - 1], w = { tier: tier, id: x.id, pick: rollPick(x), ready: false };
  C.wounds.push(w);
  var opt = w.pick ? x.options.find(function (o) { return o[0] === w.pick; })[1] : '';
  return (table.name + ': ' + x.name + (opt ? ' (' + opt.toLowerCase() + ')' : '') + '. ' + dropHeld()).trim();
}

/* Anything held in an unusable hand goes back to the bag. */
function dropHeld() {
  var hands = woundMods(C).hands, names = [];
  if (!hands.mainhand && !hands.offhand) return '';
  C.equipped = C.equipped.filter(function (e) {
    if (!hands[e.slot] && e.slot !== 'twohand') return true;
    delete e.slot;
    C.bag.push(e);
    names.push(itemOf(e.itemId).name);
    return false;
  });
  return names.length ? 'You drop your ' + names.join(' and ') + '. It is now in your bag.' : '';
}

/* d20 + Medicine must reach the wound's number. Each rest allows one try per wound. */
function treatWound(w, score, withM1) {
  unlockAudio();
  var x = woundInfo(w), dc = WOUNDS[w.tier - 1].dc, name = x ? x.name : WOUNDS[w.tier - 1].name;
  var r = rand(20), m = withM1 ? rand(M1_DIE) : 0, total = r + score + m, ok = total >= dc, mathText = r + plus('Medicine', score) + (m ? plus('M1', m) : '') + ' = ' + total + ' vs ' + dc;
  w.ready = false;
  if (ok) C.wounds.splice(C.wounds.indexOf(w), 1);
  playLand(); buzz(20);
  rollHistory.unshift({ name: 'Treat ' + name + ' \u00B7 ' + (ok ? 'Success' : 'Fail'), n: 1, s: 20, tone: 'var(--a)', vals: [r], matches: 0, mult: 1, total: total, bonus: 0, stat: null, text: mathText });
  if (rollHistory.length > 12) rollHistory.pop();
  renderLog();
  woundsChanged((ok ? name + ' treated. ' : name + ' was not treated. Try again on your next rest. ') + mathText + '.');
}

$('woundPlus').addEventListener('click', function () { var msg = gainWound(); woundsChanged(msg); });
