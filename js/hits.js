/* Attacks and damage between devices in a live session.
   Enemy to player: gmAttack puts who it is for in the enemy's f.last, fightText sends it, and the player's device asks what they do (SES.foes).
   Their answer goes back in SES.ans. Player to enemy: the target is chosen and the hit checked in js/aim.js, and SES.hits carries the damage to the GM (sesDeal).
   Answers and hits travel inside the player's info, so the access rules did not need to change. */

/* An answer is [attack id, code, number]: h it hits, b blocked by AT, d dodged, t damage taken. A hit is [id, enemy uid, damage], and what it gives if anything. */
var SES_KEEP = 6, HITS_KEEP = 8, SES_SEEN = 80;
var foeDodge = ''; /* the attack being dodged, or 'done' once its die has landed */
var sesDeal = null; /* the damage just rolled: { n, many, left, sent[], entry } */

/* ==== GM's side ==== */
/* The players in the fight whose device is linked. */
function gmLinked() { return SES.role === 'gm' && GM.active ? GM.list.filter(function (f) { return gmPlayer(f) && SES.players[f.pid]; }) : []; }
/* Who an enemy is attacking. With one linked player it is always them unless the GM picks nobody. */
function gmAim(f) {
  var all = gmLinked();
  return all.find(function (p) { return p.uid === f.aim; }) || (all.length === 1 && f.aim !== 'none' ? all[0] : null);
}
function gmAimPicker(li, f) {
  var all = gmLinked(), now = gmAim(f);
  if (!all.length) return;
  var lab = el('label', 'gm-aware', 'Attack target'), sel = el('select', 'gm-aim');
  sel.setAttribute('aria-label', 'Who ' + f.name + ' attacks');
  [['none', 'Nobody (just roll)']].concat(all.map(function (p) { return [p.uid, p.name]; })).forEach(function (x) {
    var o = el('option', null, x[1]);
    o.value = x[0];
    sel.appendChild(o);
  });
  sel.value = now ? now.uid : 'none';
  sel.addEventListener('change', function () { f.aim = sel.value; gmChanged(); });
  lab.appendChild(sel);
  li.appendChild(lab);
}
/* What the player answered to an enemy's last attack, or null. */
function gmAnswer(last) {
  var to = last && last.to && gmFind(last.to), p = to && SES.players[to.pid];
  return p ? p.ans.find(function (a) { return a[0] === last.id; }) || null : null;
}
/* The line under an attack that was sent to a player, or '' for one that was not. */
function gmSentText(last) {
  var to = last.to && gmFind(last.to), a = gmAnswer(last);
  if (!to) return '';
  var p = SES.players[to.pid], who = to.name;
  if (a && a[1] === 'b') return who + '\u2019s AT blocks it.';
  if (a && a[1] === 'd') return who + ' dodges it.';
  if (a && a[1] === 't') return who + ' took ' + num(a[2]) + ' damage.';
  if (last.dmg !== null) return 'Sent to ' + who + '. Waiting for them to take it.';
  return (last.crit ? 'Critical! ' : '') + (a || last.hit ? 'It hits ' + who + '. Roll the damage.' : 'Sent to ' + who + (p && p.on ? '. Waiting for their answer.' : ', who is disconnected. They will see it when they are back.'));
}
/* What the players' devices are told about attacks. */
function gmAttacksOut() {
  return GM.list.filter(function (f) { return !gmPlayer(f) && f.last && f.last.to && gmFind(f.last.to); }).map(function (f) {
    return { id: f.last.id, to: gmFind(f.last.to).pid, by: f.name, total: f.last.total, crit: f.last.crit, dmg: f.last.dmg, gives: f.last.gives || undefined };
  });
}
/* Redraws after news from a player, keeping whatever the GM is typing on the cards. */
function gmRemote() {
  var kept = {}, at = document.activeElement, focus = at && ($('gmList').contains(at) || $('gmTray').contains(at)) ? at.getAttribute('aria-label') : '';
  document.querySelectorAll('#gmList input').forEach(function (i) { kept[i.getAttribute('aria-label')] = i.value; });
  gmChanged();
  document.querySelectorAll('#gmList input, #gmList button, #gmTray select').forEach(function (i) {
    var name = i.getAttribute('aria-label');
    if (i.tagName === 'INPUT' && kept[name]) i.value = kept[name];
    if (focus && name === focus) i.focus({ preventScroll: true });
  });
}
/* Takes the damage players dealt off the enemies, once each, and shows their answers. was: the players before this news. */
function gmNews(was) {
  var changed = false;
  Object.keys(SES.players).forEach(function (pid) {
    var p = SES.players[pid];
    if (gmOrdersDone(pid, p)) changed = true;
    p.buys.forEach(function (b) {
      if (GM.got.indexOf(b[0]) >= 0) return;
      GM.got = GM.got.concat(b[0]).slice(-200);
      changed = true;
      shopSold(p, b);
    });
    if (gmShotIn(pid, p)) changed = true;
    p.hits.forEach(function (h) {
      if (GM.got.indexOf(h[0]) >= 0) return;
      GM.got = GM.got.concat(h[0]).slice(-200);
      changed = true;
      var f = gmFind(h[1]);
      if (!GM.active || !f || gmPlayer(f)) return;
      f.hp = Math.max(0, f.hp - h[2]);
      gmShotPaid(pid, f.uid, h[2]);
      gmNote(f.name, p.name + ' hits for ' + h[2] + '. ' + (f.hp ? f.hp + ' of ' + f.max + ' Health left' : 'Defeated'), '\u2212' + h[2], gmTone(f.side));
      if (h[3] && f.hp) gmGives(f, h[3]);
    });
    if (JSON.stringify(p.ans) !== JSON.stringify(was[pid] ? was[pid].ans : [])) changed = true;
  });
  if (changed) gmRemote();
}
/* Checks a list of answers or hits that came from outside. */
function normTriples(list) {
  return (Array.isArray(list) ? list : []).filter(function (x) { return Array.isArray(x) && x[0] && typeof x[0] === 'string'; }).slice(-20).map(function (x) {
    return [gmText(x[0], 30), gmText(x[1], 60), gmInt(x[2], 0, 9999, 0)].concat(normGives(x[3]) || []);
  });
}

/* ==== player's side ==== */
function normAttack(a) {
  if (!a || typeof a !== 'object' || !a.id) return null;
  return { id: gmText(a.id, 30), to: gmText(a.to, 80), by: gmText(a.by, 40) || 'An enemy', total: gmInt(a.total, -99, 199, 0), crit: a.crit === true, dmg: gmInt(a.dmg, 0, 9999, null),
           said: gmText(a.said, 1), gives: normGives(a.gives), hide: a.hide === true, note: gmText(a.note, 400) };
}
function foeFind(id) { return SES.foes.find(function (x) { return x.id === id; }); }
/* Adds new attacks, fills in damage, and drops those the GM took back. Called with every fight update. */
function foesArrive() {
  var here = (SES.fight ? SES.fight.attacks : []).filter(function (a) { return a.to === SES.uid; }), alarm = false;
  here.forEach(function (a) {
    var x = foeFind(a.id);
    if (!x) {
      if (SES.seen.indexOf(a.id) >= 0) return;
      SES.seen = SES.seen.concat(a.id).slice(-SES_SEEN);
      SES.foes.push(a);
      alarm = true;
    } else if (a.dmg !== null && x.dmg === null) {
      x.dmg = a.dmg;
      if (x.said === 'h') { x.hide = false; alarm = true; }
    }
  });
  SES.foes = SES.foes.filter(function (x) { return x.dmg !== null || (x.said && x.said !== 'h') || here.some(function (a) { return a.id === x.id; }); });
  if (alarm && C.id === SES.cid) { buzz([80, 50, 80]); playLand(); }
}
function foeSay(x, code, n) {
  x.said = code;
  SES.ans = SES.ans.filter(function (a) { return a[0] !== x.id; }).concat([[x.id, code, n || 0]]).slice(-SES_KEEP);
  sesSave();
  sesTouched();
}
function foeDone(x) { SES.foes = SES.foes.filter(function (y) { return y !== x; }); sesSave(); renderFoe(); }
/* Called when a dodge for an attack has been rolled. */
function foeDodged(id, ok) {
  var x = foeFind(id);
  foeDodge = 'done';
  if (x && !x.said) { foeSay(x, ok ? 'd' : 'h'); x.note = ok ? 'You dodge it.' : 'The dodge fails, so it hits.'; sesSave(); }
}
function foeTake(x, n) {
  showNote('resMsg', '');
  hurtHealth(n);
  var max = maxOf('health'), msg = $('resMsg').hidden ? '' : $('resMsg').textContent;
  x.note = 'You take ' + n + ' damage. ' + (msg ? msg : 'Health ' + Math.max(0, max - (C.lost.health || 0)) + ' / ' + max + '.');
  /* A hit that did no damage gives nothing. */
  if (n > 0 && x.gives) x.note += ' ' + takeGives(x.gives);
  foeSay(x, 't', n);
  renderFoe();
}
/* The attack window, and the button on the Roller that brings it back after Not yet. */
function renderFoe() {
  var play = SES.role === 'player' && C.id === SES.cid, x = play ? SES.foes.find(function (y) { return !y.hide; }) : null, waiting = play ? SES.foes.filter(function (y) { return y.hide; }) : [];
  $('foeWait').hidden = !waiting.length;
  if (waiting.length) $('foeWait').textContent = waiting[0].by + ': ' + (waiting[0].dmg !== null && waiting[0].said === 'h' ? num(waiting[0].dmg) + ' damage waiting' : waiting[0].said === 'h' ? 'waiting for damage' : 'attack waiting') + (waiting.length > 1 ? ' (+' + (waiting.length - 1) + ')' : '');
  var show = !!x && $('dodgePop').hidden, was = !$('foePop').hidden;
  $('foePop').hidden = $('foeBack').hidden = !show;
  if (!show) return;
  /* AT turns attacks away by itself, which also frees a locked dodge. This includes any behind the one showing, so the GM is not kept waiting. */
  SES.foes.forEach(function (y) {
    if (y.said || y.hide || y.total >= defNow.at) return;
    y.note = 'Your AT of ' + num(defNow.at) + ' blocks it.';
    foeSay(y, 'b');
    if (C.dodgeFails) { C.dodgeFails = 0; persist(); updateDefence(); }
  });
  var hurt = x.said === 'h' && x.dmg !== null, acts = $('foeActs'), locked = (C.dodgeFails || 0) >= 2;
  $('foeTitle').textContent = x.by + ' attacks you';
  $('foeBig').textContent = num(hurt || x.said === 't' ? x.dmg : x.total);
  $('foeUnit').textContent = hurt || x.said === 't' ? 'damage' : 'to hit';
  $('foeText').textContent = (x.crit ? 'Critical! ' : '') + (!x.said ? 'It hits your AT of ' + num(defNow.at) + '. ' + (locked ? 'Your dodge is locked after two fails.' : 'A dodge must beat ' + num(x.total) + '.')
    : x.said === 'h' ? (hurt ? 'It hits you.' + (x.gives ? ' It gives ' + givesText(x.gives) + '.' : '') : (x.note || 'It hits.') + ' Waiting for the GM to roll damage.') : x.note);
  acts.innerHTML = '';
  function act(text, cls, fn) { acts.appendChild(gmBtn(text, cls, fn)); }
  if (!x.said) {
    if (!locked) act('Dodge', 'btn', function () { openDodge(); foeDodge = x.id; $('dodgeIncoming').value = x.total; renderDodge(); renderFoe(); $('dodgeRoll').focus(); });
    act('It hits', locked ? 'btn' : 'btn ghost', function () { foeSay(x, 'h'); renderFoe(); });
  } else if (hurt) {
    if (C.turn.stance) act('Take half: ' + Math.floor(x.dmg / 2), 'btn', function () { foeTake(x, Math.floor(x.dmg / 2)); });
    act('Take ' + num(x.dmg) + ' damage', C.turn.stance ? 'btn ghost' : 'btn', function () { foeTake(x, x.dmg); });
  } else if (x.said !== 'h') act('OK', 'btn', function () { foeDone(x); });
  /* Leaves time for a reaction, such as Fortified Stance. */
  if (!x.said || x.said === 'h') act(x.said && !hurt ? 'Close' : 'Not yet', 'btn ghost', function () { x.hide = true; sesSave(); renderFoe(); });
  if (!was) acts.firstChild.focus();
}
$('foeWait').addEventListener('click', function () { SES.foes.forEach(function (x) { x.hide = false; }); renderFoe(); });

/* ---- defeated enemies ---- */
/* Who damage can go to: enemies and neutral NPCs still standing. */
function sesTargets() { return SES.fight.list.filter(function (f) { return (f.side === 'enemy' || f.side === 'neutral') && !f.down; }); }
/* Why an attack would be wasted in a live fight, or ''. */
function noTargets() { return sesHoldsTurn() && !sesTargets().length ? 'Every enemy is defeated, so there is nobody to attack.' : ''; }
var fallTimer = 0;
/* Tells the player who has just gone down. was: the fight before this update. */
function tellFallen(was) {
  var now = SES.fight, note = $('rollTurnMsg');
  if (!sesMe()) { hideFallen(); return; }
  /* Someone new to fight: the message that nobody is left no longer holds. */
  if (!noTargets() && /^Every enemy is defeated/.test(note.textContent)) turnNote('');
  var old = was && was.id === now.id ? was.list : [];
  var names = now.list.filter(function (f) { return f.side !== 'player' && f.down && old.some(function (o) { return o.uid === f.uid && !o.down; }); }).map(function (f) { return f.name; });
  if (!names.length) return;
  var over = !sesTargets().length;
  $('fallen').textContent = (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] + ' are' : names[0] + ' is') + ' defeated!' + (over ? ' No enemies are left.' : '');
  $('fallen').hidden = false;
  buzz(120);
  clearTimeout(fallTimer);
  if (!over) fallTimer = setTimeout(hideFallen, 6000);
}
function hideFallen() { clearTimeout(fallTimer); $('fallen').hidden = true; }
$('fallen').addEventListener('click', hideFallen);

/* ---- damage the player deals ---- */
/* Sends the damage just rolled to the targets it hit (to), or asks who takes it when that is not known. many: it can hit more than one. spell: it has no undo. */
function offerHit(n, many, spell, to, gives) {
  sesDeal = { n: n, gives: gives || '', many: many, left: 1, sent: [], entry: spell ? null : undoStack[undoStack.length - 1] };
  if (!sesHoldsTurn() || n < 1) sesDeal = null;
  else if (to) {
    var up = sesTargets(), d = sesDeal;
    to = to.filter(function (f) { return up.some(function (x) { return x.uid === f.uid; }); });
    to.forEach(function (f) { dealTo(d, f); });
    if (to.length) { d.left = 0; d.many = false; }
  }
  renderDeal();
}
function dealTo(d, f) {
  d.left--;
  d.sent.push({ uid: f.uid, name: f.name });
  if (d.entry) d.entry.sent = true;
  SES.hits = SES.hits.concat([[newUid(), f.uid, d.n].concat(d.gives || [])]).slice(-HITS_KEEP);
  sesSave();
  sesTouched();
}
function dropDeal() { sesDeal = null; renderDeal(); }
/* Twin Cast deals the same damage a second time. */
function dealAgain(n, many, to, gives) {
  if (to) { offerHit(n, many, true, to, gives); return; }
  if (sesDeal && sesDeal.n === n) { sesDeal.left++; sesDeal.sent = []; renderDeal(); } else offerHit(n, many, true, null, gives);
}
function renderDeal() {
  var box = $('sesDeal'), d = sesDeal;
  box.innerHTML = '';
  box.hidden = !d || !sesHoldsTurn();
  if (box.hidden) return;
  var open = d.many || d.left > 0;
  var names = sesTargets().filter(function (f) { return !d.sent.some(function (s) { return s.uid === f.uid; }); });
  if (d.sent.length) box.appendChild(el('p', null, 'Sent ' + d.n + ' damage to ' + d.sent.map(function (s) { return s.name; }).join(', ') + '.'));
  if (!d.sent.length && !names.length) box.appendChild(el('p', null, 'Every enemy is defeated, so this damage has no target.'));
  if (!open || !names.length) return;
  box.appendChild(el('p', null, d.sent.length ? 'Who else does it hit?' : 'Who takes the ' + d.n + ' damage?'));
  var row = el('div', 'deal-row');
  names.forEach(function (f) {
    var b = gmBtn(f.name, 'btn ghost', function () {
      dealTo(d, f);
      renderDeal();
    });
    b.style.setProperty('--tone', 'var(--' + gmTone(f.side) + ')');
    row.appendChild(b);
  });
  box.appendChild(row);
}
