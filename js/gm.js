/* GM Tools: enemies, turn order and party morale. Saved on this device, apart from the characters. */

var GM_KEY = 'weaponRoller.gm', GM_LIMIT = 40, GM_LOG = 40;
/* list: everyone in the fight, in turn order once it starts. now: the uid of whoever is acting. spent: morale used this round. begun: when this fight started, which tells one fight from the next. */
var GM = { list: [], active: false, begun: 0, round: 0, now: '', morale: 0, spent: false, log: [], level: 1, tier: 'standard',
  got: [], /* the ids of hits from players already taken off an enemy, so none counts twice */
  shots: [], /* attacks players rolled, newest first, and whether they hit (js/aim.js) */
  tray: '', ready: false, /* js/gm-tray.js */
  mapOn: '', /* the map is shown to players: an id for this showing (js/map-view.js) */
  mapUid: '', /* which map that is */
  planRun: false, run: '', /* whether the Plans page is running a story rather than building, and which (js/gm-play.js) */
  scenes: [], /* narrative encounters running now: { uid, name, read, notes, shown } (js/gm-lib.js) */
  orders: [], /* what the GM has done to players that their devices have not confirmed yet (js/gm-party.js) */
  shop: null }; /* the open shop: { id, to, at } (js/gm-shops.js) */
/* The sides an enemy or NPC can be on: [side, name, colour]. Players and allies are green, enemies red, neutral ones blue. */
var GM_SIDES = [['enemy', 'Hostile', 'c'], ['neutral', 'Neutral', 'b'], ['ally', 'Allied', 'a']];
var gmAddSide = 'enemy';
var gmNew = { gives: '' }; /* what the enemy being described gives with a hit */
var gmEditing = ''; /* the uid of the enemy whose numbers are being changed */

/* The numbers that can be changed on an enemy: [key, label, lowest, highest]. */
var GM_FIELDS = [['at', 'AT', 0, 99], ['max', 'Health', 1, 9999], ['hit', 'To hit +', -20, 99], ['n', 'Damage dice', 1, 20], ['die', 'Die sides', 2, 20], ['dmg', 'Damage +', -20, 99], ['crit', 'Crits on', 2, 20], ['aware', 'Awareness +', -20, 99]];

/* A whole number between lo and hi, or fallback when v is not a number. */
function gmInt(v, lo, hi, fallback) {
  if (v === null || v === '' || !isFinite(Number(v))) return fallback;
  return Math.max(lo, Math.min(hi, Math.floor(Number(v))));
}
function normGives(v) { v = gmText(v, 80); return givesOf(v).length ? v : ''; }
function gmText(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }

/* ---- saving ---- */
function normFighter(d) {
  if (!d || typeof d !== 'object' || !d.uid) return null;
  var side = d.foe || d.side === 'enemy' ? 'enemy' : d.side === 'neutral' || d.side === 'ally' ? d.side : 'player';
  var f = { uid: String(d.uid), side: side, foe: side === 'enemy', name: gmText(d.name, 40) || 'Unnamed', aware: gmInt(d.aware, -20, 99, 0), roll: gmInt(d.roll, -20, 199, null), conds: normConds(d.conds) };
  if (side === 'player') { f.cid = gmText(d.cid, 60); f.pid = gmText(d.pid, 80); return f; }
  GM_FIELDS.forEach(function (x) { f[x[0]] = gmInt(d[x[0]], x[2], x[3], x[0] === 'crit' ? ENEMY_CRIT : x[0] === 'die' ? 6 : Math.max(x[2], 1)); });
  f.hp = gmInt(d.hp, 0, f.max, f.max);
  f.hits = gmInt(d.hits, 0, 99, 0);
  f.aim = gmText(d.aim, 60);
  f.gives = normGives(d.gives);
  f.saves = (Array.isArray(d.saves) ? d.saves : []).map(function (s) { return gmText(s, 80); }).filter(function (s) { return givesOf(s).length; }).slice(-4);
  f.note = gmText(d.note, 1000);
  f.last = d.last && typeof d.last === 'object' ? { id: gmText(d.last.id, 30), to: gmText(d.last.to, 60), d: gmInt(d.last.d, 0, 20, 0), total: gmInt(d.last.total, -99, 199, 0), crit: !!d.last.crit,
    gives: normGives(d.last.gives), hit: typeof d.last.hit === 'boolean' ? d.last.hit : null, dice: (Array.isArray(d.last.dice) ? d.last.dice : []).slice(0, 20).map(function (n) { return gmInt(n, 1, 20, 1); }), dmg: gmInt(d.last.dmg, 0, 9999, null) } : null;
  return f;
}
function loadGM() {
  var d = null;
  try { d = JSON.parse(localStorage.getItem(GM_KEY)); } catch (e) {}
  if (!d || typeof d !== 'object') return;
  GM.list = (Array.isArray(d.list) ? d.list : []).map(normFighter).filter(Boolean).slice(0, GM_LIMIT);
  GM.active = !!d.active && GM.list.some(function (f) { return f.uid === d.now; });
  GM.now = GM.active ? String(d.now) : '';
  GM.round = GM.active ? gmInt(d.round, 1, 9999, 1) : 0;
  GM.begun = gmInt(d.begun, 0, 1e15, 0);
  GM.morale = gmInt(d.morale, -MORALE_MAX, MORALE_MAX, 0);
  GM.spent = GM.active && !!d.spent;
  GM.level = ENEMY_BASE[d.level] ? Number(d.level) : 1;
  GM.tier = ENEMY_TIERS.some(function (t) { return t.id === d.tier; }) ? d.tier : 'standard';
  GM.got = (Array.isArray(d.got) ? d.got : []).map(String).slice(-200);
  GM.shots = normList(d.shots, 60, normShotRow);
  GM.tray = gmText(d.tray, 60);
  GM.ready = d.ready === true;
  GM.scenes = normList(d.scenes, SCENES_ON, normRunning);
  GM.orders = normList(d.orders, 200, normOrder);
  GM.hand = normShownHand(d.hand);
  GM.planRun = d.planRun === true;
  GM.run = gmText(d.run, 40);
  GM.mapOn = gmText(d.mapOn, 40);
  GM.mapUid = gmText(d.mapUid, 40) || (GM.mapOn ? 'main' : '');
  GM.shop = d.shop && typeof d.shop === 'object' ? { id: gmText(d.shop.id, 40), to: gmText(d.shop.to, 80), at: gmText(d.shop.at, 40) } : null;
  GM.log = (Array.isArray(d.log) ? d.log : []).filter(function (x) { return x && typeof x === 'object'; }).slice(0, GM_LOG).map(function (x) {
    return { name: gmText(x.name, 60), text: gmText(x.text, 200), total: gmText(x.total, 12), tone: ['a', 'b', 'c'].indexOf(x.tone) >= 0 ? x.tone : 'b' };
  });
  alertGmTurn(true);
}
/* Saves and redraws. Call it after every change. */
function gmChanged() {
  if (sesAway) return; /* another window has the fight */
  var ok = true;
  try { localStorage.setItem(GM_KEY, JSON.stringify(GM)); } catch (e) { ok = false; }
  sesPublish();
  alertGmTurn();
  renderAlert();
  renderGM();
  $('gmStatus').textContent = ok ? 'Saved on this device.' : 'This device could not save the fight. It will be lost when you close the app.';
}
function gmNote(name, text, total, tone) {
  GM.log.unshift({ name: name, text: text, total: String(total), tone: tone });
  GM.log = GM.log.slice(0, GM_LOG);
}

/* ---- who is in the fight ---- */
function gmFind(uid) { return GM.list.find(function (f) { return f.uid === uid; }); }
/* side: player, enemy, neutral or ally. foe is true for enemies only. Everyone but players has numbers for the GM to run. */
function gmPlayer(f) { return f.side === 'player'; }
function gmTone(side) { return (GM_SIDES.find(function (s) { return s[0] === side; }) || [0, 0, 'a'])[2]; }
function gmDown(f) { return !gmPlayer(f) && f.hp <= 0; }
function gmSetSide(f, side) {
  if (f.side === side) return;
  f.side = side;
  f.foe = side === 'enemy';
  gmNote(f.name, 'Is now ' + GM_SIDES.find(function (s) { return s[0] === side; })[1].toLowerCase(), '', gmTone(side));
  gmChanged();
}
function gmFirstFoe() { var i = GM.list.findIndex(function (f) { return f.foe; }); return i < 0 ? GM.list.length : i; }
/* Highest awareness first, with players before enemies on a tie. Players already above the first enemy keep the order they chose. */
function gmSort() {
  var before = GM.list.slice(), lead = GM.active ? before.slice(0, gmFirstFoe()) : [];
  GM.list.sort(function (a, b) { return b.roll - a.roll || a.foe - b.foe || before.indexOf(a) - before.indexOf(b); });
  var top = GM.list.splice(0, gmFirstFoe());
  var kept = lead.filter(function (f) { return top.indexOf(f) >= 0; });
  GM.list = kept.concat(top.filter(function (f) { return kept.indexOf(f) < 0; }), GM.list);
}
function gmRollAwareness(f) {
  var d = rand(20);
  f.roll = d + f.aware;
  gmNote(f.name, 'Awareness: d20 (' + d + ')' + plus('', f.aware), f.roll, 'a');
}
function gmAdd(f) {
  if (!f.conds) f.conds = [];
  if (GM.list.length >= GM_LIMIT) return false;
  /* Someone joining a fight that has started rolls and takes their place in the order. */
  if (GM.active && f.roll === null) gmRollAwareness(f);
  GM.list.push(f);
  if (GM.active) gmSort();
  return true;
}
/* The enemy or NPC being described in the form at the top of the Compendium. */
function gmFormFoe(name) {
  var tier = ENEMY_TIERS.find(function (t) { return t.id === GM.tier; }), b = ENEMY_BASE[GM.level][GM.tier];
  return { name: name || tier.name + (gmAddSide === 'enemy' ? ' enemy' : gmAddSide === 'ally' ? ' ally' : ' NPC'), side: gmAddSide, note: '', gives: gmNew.gives,
           at: b.at, max: b.hp, hit: b.hit, n: b.n, die: b.die, dmg: b.dmg, crit: ENEMY_CRIT, aware: tier.aware };
}
function gmSideCount(n, side) { return n + (side === 'enemy' ? (n === 1 ? ' enemy' : ' enemies') : (side === 'ally' ? ' allied' : ' neutral') + (n === 1 ? ' NPC' : ' NPCs')); }
/* Adds count copies of x to the fight and returns how many fitted. Those sharing a name are numbered: Wolf 1, Wolf 2. Call gmChanged after it. */
function gmAddFoes(x, count) {
  var top = 0, added = 0, name = x.name;
  GM.list.forEach(function (f) {
    if (gmPlayer(f)) return;
    if (f.name === name) { top = Math.max(top, 1); f.name = name + ' 1'; return; }
    if (f.name.indexOf(name + ' ') === 0 && /^\d+$/.test(f.name.slice(name.length + 1))) top = Math.max(top, Number(f.name.slice(name.length + 1)));
  });
  for (var i = 1; i <= count; i++) {
    var f = { uid: newUid(), side: x.side, foe: x.side === 'enemy', name: count > 1 || top ? name + ' ' + (top + i) : name, roll: null, hp: x.max, hits: 0, last: null, note: x.note };
    GM_FIELDS.forEach(function (k) { f[k[0]] = x[k[0]]; });
    f.gives = x.gives || '';
    if (gmAdd(f)) added++;
  }
  return added;
}
function gmRemove(uid) {
  if (GM.active && GM.now === uid) { gmStep(); if (GM.now === uid) gmStop(); }
  GM.list = GM.list.filter(function (f) { return f.uid !== uid; });
  if (!GM.list.length) gmStop();
  gmChanged();
}

/* ---- turns ---- */
function gmStart() {
  if (!GM.list.some(function (f) { return f.foe && f.hp > 0; })) { showNote('gmTurnMsg', 'Add at least one enemy first.'); return; }
  unlockAudio(); playLand();
  GM.list.forEach(function (f) { if (f.roll === null) gmRollAwareness(f); if (!gmPlayer(f)) { f.hits = 0; f.last = null; } });
  gmSort();
  GM.active = true;
  GM.begun = Date.now();
  GM.round = 1;
  GM.spent = false;
  GM.now = GM.list.find(function (f) { return !gmDown(f); }).uid;
  if (!gmPlayer(gmFind(GM.now))) gmLoad(gmFind(GM.now), true);
  showNote('gmTurnMsg', '');
  gmChanged();
}
/* Moves to the next one still standing. Passing the end of the list starts a new round. */
function gmStep() {
  var i = GM.list.findIndex(function (f) { return f.uid === GM.now; });
  gmCondEnd(GM.list[i]);
  for (var n = 0; n < GM.list.length; n++) {
    i++;
    if (i >= GM.list.length) { i = 0; GM.round++; GM.spent = false; }
    if (!gmDown(GM.list[i])) break;
  }
  var f = GM.list[i];
  GM.now = f.uid;
  /* Bleeding or burning can defeat them before they act, and then the next one is up. */
  if (gmCondStart(f) && GM.list.some(function (x) { return !gmDown(x); })) { gmStep(); return; }
  if (!gmPlayer(f)) { f.hits = 0; f.last = null; gmLoad(f, true); }
}
/* Ends the fight but keeps everyone in the list. The next one rolls awareness again. */
function gmStop() {
  GM.active = false; GM.round = 0; GM.now = ''; GM.spent = false;
  GM.list.forEach(function (f) { f.roll = null; if (!gmPlayer(f)) { f.hits = 0; f.last = null; } });
}
/* Players above the first enemy may choose their own order. Those who have already acted this round stay put, so nobody is skipped or goes twice. */
function gmCanMove(i, by) {
  var first = gmFirstFoe(), j = i + by, at = GM.list.findIndex(function (f) { return f.uid === GM.now; });
  return i >= 0 && j >= 0 && Math.max(i, j) < first && (at >= first || Math.min(i, j) >= at);
}
function gmMove(uid, by) {
  var i = GM.list.findIndex(function (f) { return f.uid === uid; }), j = i + by;
  if (!gmCanMove(i, by)) return;
  var f = GM.list[i], other = GM.list[j];
  GM.list[i] = other;
  GM.list[j] = f;
  /* Swapping with whoever is acting hands over the turn. */
  if (GM.now === f.uid) GM.now = other.uid; else if (GM.now === other.uid) GM.now = f.uid;
  gmChanged();
}

/* ---- enemy numbers (their rolls are in js/gm-tray.js) ---- */
function gmDice(f) { return f.n + 'd' + f.die; }
function gmHurt(f, amount) {
  var was = f.hp;
  f.hp = Math.max(0, Math.min(f.max, f.hp + amount));
  if (f.hp !== was) gmNote(f.name, f.hp === 0 ? 'Defeated' : f.hp + ' of ' + f.max + ' Health left', (f.hp < was ? '\u2212' : '+') + Math.abs(f.hp - was), gmTone(f.side));
  gmChanged();
}

/* ---- morale ---- */
function gmMorale(by) { GM.morale = gmInt(GM.morale + by, -MORALE_MAX, MORALE_MAX, 0); showNote('gmMoraleMsg', ''); gmChanged(); }
function gmSpend(cost, reroll) {
  if (GM.spent || GM.morale < cost) return;
  GM.morale -= cost;
  GM.spent = GM.active; /* once in each round of a fight */
  var text = 'Reroll one hit roll.';
  if (!reroll) {
    var die = MORALE_DICE[cost - 1], d = rand(die);
    unlockAudio(); playLand();
    text = 'd' + die + ' rolled ' + d + '. Add it to damage or a skill check, or take it off an enemy effect.';
    gmNote('Party morale', 'Spent ' + cost + ' for a d' + die, d, 'a');
  } else gmNote('Party morale', 'Spent ' + cost + ' to reroll a hit roll', '\u2212' + cost, 'a');
  gmChanged();
  showNote('gmMoraleMsg', text);
}

/* ---- drawing ---- */
function gmBtn(text, cls, fn, label) {
  var b = el('button', cls, text);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', fn);
  return b;
}
function gmNumber(value, label, cls) {
  var i = el('input', cls || 'adj-amt');
  i.type = 'text'; i.inputMode = 'numeric'; i.maxLength = 4; i.autocomplete = 'off';
  i.value = value === null ? '' : value;
  i.setAttribute('aria-label', label);
  return i;
}
/* A button that takes two taps, so a slip does not lose anything. */
function gmSureBtn(text, label, fn) {
  var b = gmBtn(text, 'btn ghost', function () {
    if (b.dataset.armed) { fn(); return; }
    b.dataset.armed = '1'; b.textContent = 'Tap again';
    setTimeout(function () { delete b.dataset.armed; b.textContent = text; }, 3000);
  }, label);
  return b;
}
function gmRemoveBtn(f) { return gmSureBtn('Remove', 'Remove ' + f.name, function () { gmRemove(f.uid); }); }
function gmSub(f) {
  return (!gmPlayer(f) ? (f.foe ? '' : f.side === 'ally' ? 'Allied NPC \u00B7 ' : 'Neutral NPC \u00B7 ') + 'AT ' + gmAT(f) + ' \u00B7 d20' + plus('', gmToHit(f)) + ' \u00B7 ' + gmDice(f) + plus('', f.dmg) + (f.crit < 20 ? ' \u00B7 crits ' + f.crit + '\u201320' : '') + (f.gives ? ' \u00B7 gives ' + givesText(f.gives) : '') : joinedText(SES.players[f.pid])) +
    (GM.active ? ' \u00B7 awareness ' + num(f.roll) : '');
}
function gmHead(f, i) {
  var head = el('div', 'gm-head');
  if (GM.active) head.appendChild(el('span', 'gm-place', i + 1));
  var who = el('div', 'gm-who');
  who.appendChild(el('span', 'i-name', f.name));
  var sub = el('span', 'i-meta', gmSub(f));
  if (f.pid) { sub.dataset.pid = f.pid; sub.dataset.uid = f.uid; }
  who.appendChild(sub);
  head.appendChild(who);
  if (!gmPlayer(f)) {
    var hp = el('div', 'gm-hp');
    hp.appendChild(el('b', null, f.hp));
    hp.appendChild(el('span', null, gmDown(f) ? 'Defeated' : '/ ' + f.max));
    head.appendChild(hp);
  }
  return head;
}
function gmPlayerBody(li, f, i) {
  var row = el('div', 'gm-row');
  if (!GM.active) {
    var lab = el('label', 'gm-aware', 'Awareness roll'), inp = gmNumber(f.roll, 'Awareness roll for ' + f.name);
    inp.placeholder = 'd20' + (f.aware ? plus('', f.aware) : '');
    inp.addEventListener('change', function () { f.roll = gmInt(inp.value, -20, 199, null); gmChanged(); });
    lab.appendChild(inp);
    row.appendChild(lab);
  } else if (gmFirstFoe() > 1 && i < gmFirstFoe()) {
    var up = gmBtn('Up', 'btn ghost', function () { gmMove(f.uid, -1); }, 'Move ' + f.name + ' up'), down = gmBtn('Down', 'btn ghost', function () { gmMove(f.uid, 1); }, 'Move ' + f.name + ' down');
    up.disabled = !gmCanMove(i, -1);
    down.disabled = !gmCanMove(i, 1);
    row.appendChild(up);
    row.appendChild(down);
  }
  row.appendChild(gmRemoveBtn(f));
  li.appendChild(row);
}
function gmFoeBody(li, f) {
  var row = el('div', 'gm-row'), amt = gmNumber('', 'Amount for ' + f.name);
  amt.placeholder = '0';
  function change(sign) {
    var n = gmInt(amt.value, 0, 9999, 0);
    if (n) gmHurt(f, sign * n); else amt.focus();
  }
  row.appendChild(amt);
  row.appendChild(gmBtn('Damage', 'btn ghost', function () { change(-1); }, 'Damage ' + f.name));
  row.appendChild(gmBtn('Heal', 'btn ghost', function () { change(1); }, 'Heal ' + f.name));
  /* Loads the tray, where the dice are rolled. */
  var open = gmOpenAttack(f);
  if (!gmDown(f)) row.appendChild(gmBtn(open ? 'Open attack' : 'Attack', 'btn', function () { gmShowTray(f, !open); }, open ? 'Open ' + f.name + '\u2019s attack' : f.name + ' attacks'));
  li.appendChild(row);
  if (f.note) li.appendChild(el('p', 'hint gm-count', f.note));
  var news = gmDown(f) ? '' : gmLastText(f);
  if (news) li.appendChild(el('p', 'hint gm-count', news));
  /* NPCs can change sides at any time. For enemies the choice is under Change numbers, to keep their cards short. */
  if (!f.foe || gmEditing === f.uid) {
    var sides = el('div', 'theme-pick gm-side');
    sides.setAttribute('role', 'group');
    sides.setAttribute('aria-label', 'Side of ' + f.name);
    gmPicks(sides, GM_SIDES, f.side, function (v) { gmSetSide(f, v); });
    li.appendChild(sides);
  }
  if (gmEditing === f.uid) gmEditor(li, f);
  else {
    var foot = el('div', 'gm-row');
    foot.appendChild(gmBtn('Change numbers', 'btn ghost', function () { gmEditing = f.uid; renderGM(); }, 'Change numbers for ' + f.name));
    foot.appendChild(gmRemoveBtn(f));
    li.appendChild(foot);
  }
}
function gmEditor(li, f) {
  var grid = el('div', 'gm-edit'), inputs = {};
  GM_FIELDS.forEach(function (x) {
    var lab = el('label', null, x[1]);
    inputs[x[0]] = gmNumber(f[x[0]], x[1]);
    lab.appendChild(inputs[x[0]]);
    grid.appendChild(lab);
  });
  li.appendChild(grid);
  var give = { gives: f.gives };
  li.appendChild(givesPicker(give, function () {}));
  var row = el('div', 'gm-row');
  row.appendChild(gmBtn('Save', 'btn', function () {
    var full = f.hp === f.max;
    GM_FIELDS.forEach(function (x) { f[x[0]] = gmInt(inputs[x[0]].value, x[2], x[3], f[x[0]]); });
    f.hp = full ? f.max : Math.min(f.hp, f.max);
    f.gives = give.gives;
    gmEditing = '';
    gmChanged();
  }));
  row.appendChild(gmBtn('Cancel', 'btn ghost', function () { gmEditing = ''; renderGM(); }));
  li.appendChild(row);
}
function gmPicks(host, rows, value, onPick) {
  host.innerHTML = '';
  rows.forEach(function (r) {
    var b = gmBtn(r[1], null, function () { onPick(r[0]); gmChanged(); });
    b.setAttribute('aria-pressed', String(r[0] === value));
    host.appendChild(b);
  });
}
function gmTurnText() {
  var now = gmFind(GM.now), foes = GM.list.filter(function (f) { return f.foe; }), p = now && SES.players[now.pid];
  $('gmNow').textContent = !GM.active ? 'Add players and enemies, then start.' : foes.length && foes.every(gmDown) ? 'Every enemy is defeated.'
    : p && p.done === gmKey() ? now.name + ' has ended their turn.' : now.name + (gmPlayer(now) ? ', a player,' : '') + ' is acting.';
  $('gmMainNow').textContent = 'No fight right now.';
  $('gmMainFight').hidden = GM.active; /* the banner says it instead */
  renderTurnBar();
}
/* Players to add: those who joined the session, then characters saved on this device. */
function gmChips() {
  var mine = $('gmMine'), taken = function (cid) { return GM.list.some(function (f) { return f.cid && f.cid === cid; }); };
  mine.innerHTML = '';
  Object.keys(SES.players).forEach(function (pid) {
    var p = SES.players[pid];
    if (!p.on || taken(p.cid) || GM.list.some(function (f) { return f.pid === pid; })) return;
    mine.appendChild(gmBtn('+ ' + p.name + ' (joined)', 'chip joined', function () {
      gmAdd({ uid: newUid(), side: 'player', foe: false, cid: p.cid, pid: pid, name: p.name, aware: SES.players[pid] ? SES.players[pid].aware : p.aware, roll: null });
      gmChanged();
    }));
  });
  R.order.forEach(function (id) {
    var c = R.chars[id];
    if (!c || isPristine(c) || taken(id) || Object.keys(SES.players).some(function (k) { return SES.players[k].on && SES.players[k].cid === id; })) return;
    mine.appendChild(gmBtn('+ ' + (c.name || 'Unnamed'), 'chip', function () {
      gmAdd({ uid: newUid(), side: 'player', foe: false, cid: id, name: c.name || 'Unnamed', aware: derivedOf(c).awareness, roll: null });
      gmChanged();
    }));
  });
  mine.hidden = !mine.children.length;
}
function renderGM() {
  var foes = GM.list.filter(function (f) { return f.foe; });
  /* turn bar */
  $('gmRound').textContent = GM.active ? 'Round ' + GM.round : 'No fight yet';
  gmTurnText();
  renderParty();
  renderScenes();
  $('gmNext').hidden = $('gmNow').hidden = GM.active; /* the banner has both during a fight */
  $('gmEnd').hidden = !GM.active;
  renderGmTray();
  renderShots();
  $('page-gm-roller').style.setProperty('--gm-bar', $('gmBar').offsetHeight + 'px');
  /* morale */
  $('gmMoraleNow').textContent = (GM.morale > 0 ? '+' : '') + num(GM.morale);
  var pips = $('gmMoralePips');
  pips.innerHTML = '';
  for (var m = -MORALE_MAX; m <= MORALE_MAX; m++) {
    var on = m === 0 || (m < 0 ? GM.morale <= m : GM.morale >= m);
    pips.appendChild(el('span', (m < 0 ? 'low' : m ? 'high' : 'mid') + (on ? ' on' : '')));
  }
  $('gmMoraleDown').disabled = GM.morale <= -MORALE_MAX;
  $('gmMoraleUp').disabled = GM.morale >= MORALE_MAX;
  var spend = $('gmSpend');
  spend.innerHTML = '';
  function option(cost, what, reroll) {
    var b = gmBtn(what, 'btn ghost', function () { gmSpend(cost, reroll); }, 'Spend ' + cost + ' morale: ' + what);
    b.appendChild(el('small', null, 'Spend ' + cost));
    b.disabled = GM.spent || GM.morale < cost;
    spend.appendChild(b);
  }
  MORALE_DICE.forEach(function (d, i) { option(i + 1, 'd' + d); });
  option(MORALE_REROLL, 'Reroll hit', true);
  $('gmSpent').textContent = GM.spent ? 'Morale has been spent this round. It can be spent again next round.' : 'Positive morale can be spent once each round.';
  /* the fight */
  var list = $('gmList');
  list.innerHTML = '';
  GM.list.forEach(function (f, i) {
    var li = el('li', 'item gm-card' + (f.uid === GM.now ? ' now' : '') + (gmDown(f) ? ' down' : ''));
    li.style.setProperty('--tone', 'var(--' + gmTone(f.side) + ')');
    if (f.uid === GM.now) li.setAttribute('aria-current', 'true');
    li.appendChild(gmHead(f, i));
    if (!gmDown(f)) li.appendChild(gmCondRow(f));
    if (gmPlayer(f)) gmPlayerBody(li, f, i); else gmFoeBody(li, f);
    list.appendChild(li);
  });
  $('gmCount').textContent = GM.list.length ? String(GM.list.length) : '';
  $('gmEmpty').hidden = !!GM.list.length;
  $('gmOrderHint').hidden = !GM.active || gmFirstFoe() < 2;
  $('gmClear').hidden = !foes.length;
  /* adding enemies */
  gmPicks($('gmSide'), GM_SIDES, gmAddSide, function (v) { gmAddSide = v; });
  gmPicks($('gmLevel'), Object.keys(ENEMY_BASE).map(function (l) { return [Number(l), 'Level ' + l]; }), GM.level, function (v) { GM.level = v; });
  gmPicks($('gmTier'), ENEMY_TIERS.map(function (t) { return [t.id, t.name]; }), GM.tier, function (v) { GM.tier = v; });
  var b = ENEMY_BASE[GM.level][GM.tier];
  $('gmPreview').textContent = 'AT ' + b.at + ', ' + b.hp + ' Health, d20' + plus('', b.hit) + ' to hit, ' + b.n + 'd' + b.die + plus('', b.dmg) + ' damage';
  gmChips();
  /* log */
  var log = $('gmLog');
  log.innerHTML = '';
  if (!GM.log.length) log.appendChild(el('li', 'empty-log', 'No rolls yet.'));
  GM.log.forEach(function (x) {
    var li = el('li');
    if (x.name) li.style.setProperty('--tone', 'var(--' + x.tone + ')');
    li.appendChild(el('span', 'l-name', x.name));
    li.appendChild(el('span', 'l-vals', x.text));
    li.appendChild(el('span', 'l-total', x.total));
    log.appendChild(li);
  });
}

/* ---- buttons ---- */
$('menuGM').addEventListener('click', function () { goTo('gm'); });
$('gmNext').addEventListener('click', function () {
  if (gmRolling) return;
  if (!GM.active) { gmStart(); return; }
  gmStep();
  gmChanged();
  /* On short screens the tray is not pinned, so show it instead of the card. */
  var card = GM_LOOSE.matches && !gmPlayer(gmFind(GM.now)) ? $('gmTray') : $('gmList').querySelector('.now');
  if (card) card.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
});
$('gmEnd').addEventListener('click', function () { gmStop(); gmChanged(); });
$('gmMoraleDown').addEventListener('click', function () { gmMorale(-1); });
$('gmMoraleUp').addEventListener('click', function () { gmMorale(1); });
$('gmAddFoe').addEventListener('click', function () {
  gmAddToFight('gmFoeMsg', gmFormFoe($('gmFoeName').value.trim()), gmInt($('gmFoeCount').value, 1, 20, 1));
  $('gmFoeName').value = '';
  $('gmFoeCount').value = '1';
  gmNewClear();
});
$('gmAddPlayer').addEventListener('click', function () {
  var name = $('gmPlayerName').value.trim();
  if (!name) { showNote('gmPlayerMsg', 'Type the player\u2019s name first.'); $('gmPlayerName').focus(); return; }
  var ok = gmAdd({ uid: newUid(), side: 'player', foe: false, cid: '', name: name, aware: gmInt($('gmPlayerAware').value, -20, 99, 0), roll: null });
  showNote('gmPlayerMsg', ok ? '' : 'The fight is full at ' + GM_LIMIT + '. Remove someone to add more.');
  $('gmPlayerName').value = '';
  $('gmPlayerAware').value = '';
  gmChanged();
});
$('gmClear').addEventListener('click', function () {
  var b = $('gmClear');
  if (!b.dataset.armed) {
    b.dataset.armed = '1'; b.textContent = 'Tap again to remove them';
    setTimeout(function () { delete b.dataset.armed; b.textContent = 'Remove all enemies'; }, 3000);
    return;
  }
  gmStop();
  GM.list = GM.list.filter(function (f) { return !f.foe; });
  gmChanged();
});
$('gmLogClear').addEventListener('click', function () { GM.log = []; gmChanged(); });
