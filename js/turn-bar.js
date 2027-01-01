/* The turn banner: during a fight it stays at the top of every page and says who is acting and who is next.
   Players see names only, with their own points and an End turn button on their turn. The GM also sees the points left, and has a Next turn button. */

/* Who comes after now in list, passing over the defeated. wraps: they act in the next round. */
function turnAfter(list, now, down) {
  var i = list.findIndex(function (f) { return f.uid === now; });
  for (var n = 1; i >= 0 && n < list.length; n++) {
    var f = list[(i + n) % list.length];
    if (!down(f)) return { f: f, wraps: i + n >= list.length };
  }
  return null;
}
function apText(ap, up) { return ap + ' AP' + (up === null ? '' : ' \u00B7 ' + up + ' UP'); }
/* What the GM is told about whoever is acting. ready: their turn looks finished, so Next turn stands out. */
function gmActing(f) {
  var foes = GM.list.filter(function (x) { return x.foe; });
  if (foes.length && foes.every(gmDown)) return { text: 'Every enemy is defeated', ready: false };
  if (!gmPlayer(f)) {
    /* Enemies spend their AP on attacks, which are counted, and have no UP to track. */
    var left = Math.max(0, gmAttacks(f) - f.hits);
    return { text: gmAttacks(f) ? apText(left, null) + ' left' : 'Stunned', ready: !left && !gmOpenAttack(f) };
  }
  var p = SES.players[f.pid];
  if (!p) return { text: 'Phone not linked', ready: false };
  if (p.done === gmKey()) return { text: 'Turn ended', ready: true };
  if (!p.on) return { text: 'Disconnected', ready: false };
  return { text: p.acting ? apText(p.ap, p.up) + ' left' : 'Starting their turn', ready: false };
}
/* What the banner shows on this page now, or null for no banner. */
function turnBarNow() {
  var gm = PAGES === GM_PAGES, fight = gm ? GM : SES.role === 'player' ? SES.fight : null;
  if (document.body.classList.contains('on-menu') || !fight || !fight.active) return null;
  var now = fight.list.find(function (f) { return f.uid === fight.now; });
  if (!now) return null;
  var next = turnAfter(fight.list, fight.now, gm ? gmDown : function (f) { return f.down; }), me = gm ? null : sesMe(), mine = !!me && now === me;
  var own = mine && C.id === SES.cid, t = C.turn;
  var conds = gm ? gmConds(now) : own ? C.conds : now.conds;
  var acting = gm ? gmActing(now) : { text: own ? (t.active ? apText(t.ap, t.up) + ' left' : 'Turn ended') : 'Round ' + fight.round, ready: own && t.active && t.ap < 1 };
  return { gm: gm, round: fight.round, mine: mine, ready: acting.ready, go: gm ? 'Next turn' : own && t.active ? 'End turn' : '',
    who: mine ? 'You' : now.name, tone: gmTone(now.side), text: acting.text + (!conds.length || acting.text === 'Stunned' ? '' : ' \u00B7 ' + (conds.length === 1 ? condNames(conds) : conds.length + ' conditions')),
    next: !next ? 'Nobody' : next.f === me ? 'You' : next.f.name, nextTone: next ? gmTone(next.f.side) : '', nextText: next && next.wraps ? 'Round ' + (fight.round + 1) : '', soon: !!next && next.f === me };
}
function renderTurnBar() {
  var t = turnBarNow(), bar = $('turnBar');
  bar.hidden = !t;
  document.body.classList.toggle('in-fight', !!t);
  if (!t) return;
  bar.classList.toggle('mine', t.mine);
  bar.classList.toggle('soon', t.soon);
  /* Only written when it changes, so screen readers do not repeat it. */
  function put(id, text) { if ($(id).textContent !== text) $(id).textContent = text; }
  put('turnBarLabel', t.gm ? 'Round ' + t.round + ', acting' : 'Acting now');
  put('turnBarWho', t.who);
  put('turnBarText', t.text);
  put('turnBarNext', t.next);
  put('turnBarNextText', t.nextText);
  $('turnBarWho').style.setProperty('--tone', 'var(--' + t.tone + ')');
  $('turnBarNext').style.setProperty('--tone', t.nextTone ? 'var(--' + t.nextTone + ')' : 'transparent');
  $('turnBarGo').hidden = !t.go;
  if (t.go) put('turnBarGo', t.go);
  $('turnBarGo').className = t.ready ? 'btn' : 'btn ghost';
}
$('turnBarGo').addEventListener('click', function () { if (PAGES === GM_PAGES) $('gmNext').click(); else if (C.turn.active) toggleTurn(); });
