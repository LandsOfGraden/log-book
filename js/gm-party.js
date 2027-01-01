/* The players on the GM's Main page, and the master controls that change their characters.
   A control makes an order: { id, to: the player, k: kind, n: amount, x: text or item id }. It goes out with the fight, the player's device
   carries it out (js/orders.js) and confirms it, and only then is it dropped, so it also reaches someone who was away. */

var ORDER_MAX = 8, ORDER_SEND = 4; /* how many can wait for one player, and how many are sent at once */
var ORDER_KINDS = ['dmg', 'heal', 'tire', 'rest-up', 'pay', 'fee', 'fat', 'wound', 'mend', 'rest', 'full', 'item', 'say', 'cond', 'uncond'];
var partyCards = {}, partySig = ''; /* the cards, kept between redraws so nothing being typed is lost */

function normOrder(d) {
  if (!d || typeof d !== 'object' || !d.id || ORDER_KINDS.indexOf(d.k) < 0) return null;
  return { id: gmText(d.id, 30), to: gmText(d.to, 80), k: d.k, n: gmInt(d.n, -10, 10000000, 0), x: gmText(d.x, 200) };
}
/* What an order says in the GM's log. */
function orderText(o) {
  return o.k === 'dmg' ? 'Takes ' + o.n + ' damage' : o.k === 'heal' ? 'Healed for ' + o.n : o.k === 'tire' ? 'Loses ' + o.n + ' Energy' : o.k === 'rest-up' ? 'Regains ' + o.n + ' Energy'
    : o.k === 'pay' ? 'Given ' + unitsText(o.n) : o.k === 'fee' ? 'Loses ' + unitsText(o.n) : o.k === 'fat' ? (o.n > 0 ? 'Fatigue up a level' : 'Fatigue down a level')
    : o.k === 'wound' ? 'Given a wound' : o.k === 'mend' ? 'A wound is healed' : o.k === 'rest' ? 'Takes a rest' : o.k === 'full' ? 'Takes a full rest'
    : o.k === 'item' ? 'Given ' + itemOf(o.x).name : o.k === 'cond' && condUntag(o.x) ? 'Is ' + condName(condUntag(o.x)).toLowerCase() : o.k === 'uncond' && condById(o.x) ? 'No longer ' + condById(o.x).name.toLowerCase() : 'Message: ' + o.x;
}
/* Sends an order to each player. Returns what to tell the GM. */
function gmOrder(pids, k, n, x) {
  var full = [], sent = 0;
  pids.forEach(function (pid) {
    var p = SES.players[pid];
    if (!p) return;
    if (GM.orders.filter(function (o) { return o.to === pid; }).length >= ORDER_MAX) { full.push(p.name); return; }
    var o = { id: newUid(), to: pid, k: k, n: n || 0, x: x || '' };
    GM.orders.push(o);
    gmNote(p.name, orderText(o), '', 'a');
    sent++;
  });
  gmChanged();
  return (sent ? 'Sent.' : '') + (full.length ? ' ' + full.join(' and ') + ' already ' + (full.length > 1 ? 'have ' : 'has ') + ORDER_MAX + ' changes waiting.' : '');
}
/* The orders players' devices are told about, oldest first. */
function gmOrdersOut() {
  var count = {};
  return GM.orders.filter(function (o) { count[o.to] = (count[o.to] || 0) + 1; return SES.players[o.to] && count[o.to] <= ORDER_SEND; });
}
/* Drops the orders a player's device says it has carried out. True when any were. */
function gmOrdersDone(pid, p) {
  var was = GM.orders.length;
  GM.orders = GM.orders.filter(function (o) { return o.to !== pid || p.did.indexOf(o.id) < 0; });
  return GM.orders.length !== was;
}

/* ---- drawing ---- */
/* pids returns who the controls are for: one player, or everyone in the session. */
function masterControls(pids, who) {
  var box = el('div', 'master'), amt = gmNumber('', 'Amount for ' + who), grid = el('div', 'master-grid'), more = el('div', 'master-grid'), note = libNote();
  amt.placeholder = '0';
  amt.maxLength = 6;
  function go(k, n, x) { note.say(gmOrder(pids(), k, n, x)); }
  function sized(text, k, times) {
    grid.appendChild(gmBtn(text, 'btn ghost', function () {
      var n = gmInt(amt.value, 0, 999999, 0);
      if (!n) { note.say('Type an amount first.'); amt.focus(); return; }
      go(k, n * (times || 1));
      amt.value = '';
    }, text + ': ' + who));
  }
  var lab = el('label', 'gm-aware', 'Amount');
  lab.appendChild(amt);
  box.appendChild(lab);
  sized('Damage', 'dmg'); sized('Heal', 'heal');
  sized('Take Energy', 'tire'); sized('Give Energy', 'rest-up');
  sized('Take Marks', 'fee', MARK_UNITS); sized('Give Marks', 'pay', MARK_UNITS);
  box.appendChild(grid);
  [['Fatigue +1', 'fat', 1], ['Fatigue \u22121', 'fat', -1], ['Give a wound', 'wound'], ['Heal a wound', 'mend'], ['Rest', 'rest'], ['Full rest', 'full']].forEach(function (b) {
    more.appendChild(b[1] === 'wound' || b[1] === 'full' ? gmSureBtn(b[0], b[0] + ': ' + who, function () { go(b[1], 0); }) : gmBtn(b[0], 'btn ghost', function () { go(b[1], b[2]); }, b[0] + ': ' + who));
  });
  box.appendChild(more);
  box.appendChild(libRow(gmBtn('Add a condition', 'btn ghost', function () {
    openConds('Add a condition: ' + who, function () { var ids = pids(), p = ids.length === 1 && SES.players[ids[0]]; return p ? p.conds : []; }, function (id, n, lv) { go('cond', n, condTag(id, lv)); }, true);
  }, 'Add a condition: ' + who), gmBtn('Clear conditions', 'btn ghost', function () {
    pids().forEach(function (pid) { (SES.players[pid] ? SES.players[pid].conds : []).filter(function (x) { return !condById(x.id).lasting; }).forEach(function (x) { gmOrder([pid], 'uncond', 0, x.id); }); });
    note.say('Conditions cleared. Diseases and curses stay until they are cured: tap one on the fight card to remove it.');
  }, 'Clear conditions: ' + who)));
  box.appendChild(itemFinder('Give an item', function (it) { go('item', 1, it.id); note.say('Sent ' + it.name + '.'); }));
  var msg = el('label', 'field'), text = el('input');
  msg.appendChild(el('span', null, 'Send a message'));
  text.type = 'text'; text.maxLength = 200; text.autocomplete = 'off';
  msg.appendChild(text);
  box.appendChild(msg);
  box.appendChild(libRow(gmBtn('Send message', 'btn', function () { if (!text.value.trim()) { text.focus(); return; } go('say', 0, text.value.trim()); text.value = ''; }, 'Send message to ' + who)));
  box.appendChild(note);
  return box;
}
/* A player's card. info returns what they last sent, or null for someone added by name only. */
function partyCard(key, name, pids, info) {
  var li = el('li', 'item shop lib-card'), head = el('button', 'i-head'), title = el('span', 'i-name', name), hp = el('span', 'i-cost'), sub = el('span', 'i-desc'), wait = el('span', 'i-region'), body = null;
  var bar = el('span', 'party-bar'), fill = el('span');
  head.type = 'button';
  bar.appendChild(fill);
  [title, hp, bar, sub, wait].forEach(function (n) { head.appendChild(n); });
  li.appendChild(head);
  li.style.setProperty('--tone', 'var(--a)');
  function toggle() {
    var on = !!libOpen[key];
    if (on && !body) { body = el('div', 'i-more'); body.appendChild(masterControls(pids, name)); li.appendChild(body); }
    if (body) body.hidden = !on;
    head.setAttribute('aria-expanded', String(on));
  }
  head.addEventListener('click', function () { if (libOpen[key]) delete libOpen[key]; else libOpen[key] = true; toggle(); });
  toggle();
  return { li: li, refresh: function () {
    var p = info ? info() : null, waiting = GM.orders.filter(function (o) { return pids().indexOf(o.to) >= 0; }).length;
    hp.textContent = p ? p.hp + ' / ' + p.max : '';
    bar.hidden = !p;
    if (p) {
      title.textContent = p.name;
      fill.style.width = (p.max ? Math.min(100, p.hp / p.max * 100) : 0) + '%';
      sub.textContent = p.cls + ' ' + p.level + ' \u00B7 Energy ' + p.en + '/' + p.em + ' \u00B7 AT ' + num(p.at) + ' \u00B7 DT ' + num(p.dt) + (p.wounds ? ' \u00B7 ' + p.wounds + (p.wounds === 1 ? ' wound' : ' wounds') : '') + (p.fat ? ' \u00B7 ' + FATIGUE[p.fat - 1].name : '') + (p.conds.length ? ' \u00B7 ' + condNames(p.conds) : '') + (p.on ? '' : ' \u00B7 disconnected');
    } else sub.textContent = 'Damage, rest, reward or message everyone at once.';
    wait.textContent = waiting ? waiting + (waiting === 1 ? ' change' : ' changes') + ' waiting to arrive' : '';
    wait.hidden = !waiting;
  } };
}
function renderParty() {
  var ids = SES.role === 'gm' ? Object.keys(SES.players) : [], list = $('partyList'), loose = GM.list.filter(function (f) { return gmPlayer(f) && !SES.players[f.pid]; });
  var keys = (ids.length > 1 ? ['all'] : []).concat(ids), sig = JSON.stringify([keys, loose.map(function (f) { return f.name; })]);
  if (sig !== partySig) {
    partySig = sig;
    Object.keys(partyCards).forEach(function (k) { if (keys.indexOf(k) < 0) delete partyCards[k]; });
    keys.forEach(function (k) {
      if (!partyCards[k]) partyCards[k] = k === 'all' ? partyCard(k, 'Whole party', function () { return Object.keys(SES.players); }, null) : partyCard(k, SES.players[k].name, function () { return [k]; }, function () { return SES.players[k]; });
    });
    /* Cards already in place are left there, so the one being typed in keeps its cursor. */
    Array.prototype.slice.call(list.children).forEach(function (li) { if (!keys.some(function (k) { return partyCards[k].li === li; })) li.remove(); });
    keys.forEach(function (k, i) { if (list.children[i] !== partyCards[k].li) list.insertBefore(partyCards[k].li, list.children[i] || null); });
    loose.forEach(function (f) { var li = el('li', 'item'); li.style.setProperty('--tone', 'var(--a)'); li.appendChild(el('span', 'i-name', f.name)); li.appendChild(el('span', 'i-meta', 'Not linked, so tell them about changes yourself.')); list.appendChild(li); });
    $('partyCount').textContent = ids.length + loose.length || '';
  }
  keys.forEach(function (k) { partyCards[k].refresh(); });
  $('partyHint').textContent = ids.length ? 'Tap a player for master controls. Changes reach their character straight away.' : SES.role === 'gm' ? 'Players appear here when they join with your code.' : 'Start a session to see your players here and change their characters.';
}
