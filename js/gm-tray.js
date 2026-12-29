/* The GM's dice tray: an enemy's attack, whether it hit, then its damage, in the same steps as the player's tray.
   GM.tray is the uid of whoever is in it, and GM.ready is true when their next attack is waiting to be rolled. The attack itself is the enemy's f.last:
   { id, to, d, total, crit, hit, dice[], dmg }. hit is what the GM said (null: not yet), and dmg is null until the damage is rolled. */

var gmRolling = false; /* dice are tumbling, so nothing else may change the tray */
var gmAsked = ''; /* the uid of an enemy the GM got ready with a tap, rather than one whose turn just came */
var gmFree = null; /* a loose die just rolled: { s: sides, n: result }. It covers whoever is in the tray until it is closed. */

/* Did the last attack hit? 'hit', 'miss' or '' for not known yet. A linked player's own answer comes first. */
function gmVerdict(last) {
  var a = gmAnswer(last);
  if (a) return a[1] === 'h' || a[1] === 't' ? 'hit' : 'miss';
  return last.hit === null ? '' : last.hit ? 'hit' : 'miss';
}
/* An attack that still needs something: an answer, or its damage. */
function gmOpenAttack(f) { return !!f.last && f.last.dmg === null && gmVerdict(f.last) !== 'miss'; }
/* Puts an enemy in the tray. ready: with a new attack to roll, instead of the last one. */
function gmLoad(f, ready) {
  if (gmRolling) return;
  gmFree = null;
  gmAsked = '';
  GM.tray = f.uid;
  GM.ready = ready;
}
function gmShowTray(f, ready) {
  if (gmRolling) return;
  gmLoad(f, ready);
  gmAsked = f.uid;
  gmChanged();
  if (GM_LOOSE.matches) $('gmTray').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
}

/* ---- rolling ---- */
/* Tumbles the dice in the tray, then calls done. */
function gmThrow(sides, vals, done) {
  var host = $('gmDice'), wait = reduce ? 120 : 620;
  gmRolling = true;
  $('gmTrayResult').innerHTML = $('gmTrayAim').innerHTML = $('gmTrayActs').innerHTML = '';
  $('gmCalc').textContent = $('gmTrayText').textContent = '';
  $('gmChip').hidden = true;
  host.innerHTML = '';
  vals.forEach(function () { host.appendChild(dieEl(sides, 'rolling')); });
  function flick() { host.querySelectorAll('.face').forEach(function (x) { x.textContent = rand(sides); }); }
  flick();
  var flicker = setInterval(flick, 70);
  unlockAudio(); playRattle(wait / 1000);
  setTimeout(function () {
    clearInterval(flicker);
    gmRolling = false;
    playLand(); buzz(20);
    done();
  }, wait);
}
function gmAttack(f) {
  var d = rand(20), to = gmAim(f);
  if (gmRolling) return;
  gmThrow(20, [d], function () {
    if (!gmFind(f.uid) || gmDown(f)) { gmChanged(); return; }
    f.hits++;
    f.last = { id: newUid(), to: GM.active && to && gmFind(to.uid) ? to.uid : '', d: d, total: d + f.hit, crit: d >= f.crit, hit: null, dice: [], dmg: null };
    gmLoad(f, false);
    gmNote(f.name, 'Attack' + (f.last.to ? ' on ' + to.name : '') + ': d20 (' + d + ')' + plus('', f.hit) + (f.last.crit ? ', critical' : ''), f.last.total, gmTone(f.side));
    gmChanged();
  });
}
/* A crit rolls the damage dice and doubles them, but not the bonus. */
function gmDamage(f) {
  var last = f.last, dice = [];
  if (gmRolling || !last) return;
  for (var i = 0; i < f.n; i++) dice.push(rand(f.die));
  gmThrow(f.die, dice, function () {
    if (!gmFind(f.uid) || f.last !== last) { gmChanged(); return; }
    var sum = dice.reduce(function (a, b) { return a + b; }, 0);
    last.dice = dice;
    last.dmg = Math.max(0, sum * (last.crit ? 2 : 1) + f.dmg);
    if (last.crit) playClink(1);
    gmNote(f.name, (last.crit ? 'Critical damage: ' : 'Damage: ') + gmDice(f) + ' (' + dice.join(', ') + ')' + (last.crit ? ' \u00D7 2' : '') + plus('', f.dmg), last.dmg, gmTone(f.side));
    gmChanged();
  });
}

/* Any die, for whatever the GM needs. Players do not see it. */
DIE_STEPS.forEach(function (s) {
  $('gmFreeDice').appendChild(gmBtn('d' + s, 'btn ghost', function () {
    var n = rand(s);
    if (gmRolling) return;
    if (GM_LOOSE.matches) $('gmTray').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    gmThrow(s, [n], function () { gmFree = { s: s, n: n }; gmNote('GM', 'Rolled a d' + s, n, 'b'); gmChanged(); });
  }, 'Roll a d' + s));
});

/* ---- drawing ---- */
function renderGmTray() {
  if (gmRolling) return;
  var f = gmFind(GM.tray), host = $('gmDice'), aim = $('gmTrayAim'), acts = $('gmTrayActs'), res = $('gmTrayResult');
  if (f && (gmPlayer(f) || gmDown(f))) f = null;
  host.innerHTML = aim.innerHTML = acts.innerHTML = res.innerHTML = '';
  $('gmChip').hidden = true;
  $('gmCalc').textContent = '';
  $('gmTray').style.setProperty('--tone', f ? 'var(--' + gmTone(f.side) + ')' : 'var(--gold)');
  $('gmTrayTitle').textContent = f ? f.name : 'GM dice tray';
  $('gmTraySub').textContent = f ? 'd20' + plus('', f.hit) + ' to hit \u00B7 ' + gmDice(f) + plus('', f.dmg) + ' damage' : 'Nobody is attacking';
  function die(sides, text, cls) { var d = dieEl(sides, cls); d.querySelector('.face').textContent = text; host.appendChild(d); return d; }
  function act(text, cls, fn) { acts.appendChild(gmBtn(text, cls, fn)); }
  function result(n, unit) { res.appendChild(el('b', null, num(n))); res.appendChild(el('span', null, unit)); }
  if (gmFree) {
    $('gmTrayTitle').textContent = 'd' + gmFree.s;
    $('gmTraySub').textContent = 'Only you see this roll';
    die(gmFree.s, gmFree.n, 'land');
    result(gmFree.n, 'rolled');
    act('Done', 'btn ghost', function () { gmFree = null; renderGmTray(); });
    return;
  }
  if (!f) { die(20, '?', 'waiting'); $('gmTrayText').textContent = 'Tap Attack on an enemy to get it ready.'; return; }

  var last = f.last, mine = GM.active && GM.now === f.uid;
  if (mine) $('gmTraySub').textContent += ' \u00B7 attacks ' + f.hits + ' of ' + ENEMY_ATTACKS;
  if (GM.ready || !last) {
    die(20, '?', 'waiting');
    /* On someone else's turn it can still attack, such as for an opportunity attack, but does not look like the next thing to do. */
    var turn = GM.active && !mine ? gmFind(GM.now) : null;
    $('gmTrayText').textContent = turn ? 'It is ' + turn.name + '\u2019s turn now.' : 'Ready to roll.';
    if (f.side !== 'ally') gmAimPicker(aim, f);
    act('Roll to hit', turn ? 'btn ghost' : 'btn', function () { gmAttack(f); });
    if (gmOpenAttack(f)) act('Back', 'btn ghost', function () { gmShowTray(f, false); });
    return;
  }
  var sent = gmSentText(last), v = gmVerdict(last), done = last.dmg !== null;
  if (last.crit && v !== 'miss') { $('gmChip').hidden = false; $('gmChip').textContent = done ? 'Critical \u00B7 \u00D72' : 'Critical'; }
  if (done) {
    /* A crit shows its dice twice. */
    last.dice.concat(last.crit ? last.dice : []).forEach(function (n) { die(f.die, n, last.crit ? 'match' : 'land'); });
    result(last.dmg, 'damage');
    if (last.dice.length) $('gmCalc').textContent = (last.crit ? '(' + last.dice.join(' + ') + ') \u00D7 2' : last.dice.join(' + ')) + plus('', last.dmg - last.dice.reduce(function (a, b) { return a + b; }, 0) * (last.crit ? 2 : 1)) + ' = ' + last.dmg;
    $('gmTrayText').textContent = sent || 'Tell the player to take this much damage.';
  } else {
    die(20, last.d || '?', 'land');
    if (v === 'miss' && !sent) res.appendChild(el('span', null, 'Missed')); else result(last.total, 'to hit');
    if (last.d) $('gmCalc').textContent = last.d + plus('', last.total - last.d) + ' = ' + last.total;
    $('gmTrayText').textContent = sent || (v === 'hit' ? 'It hits. Roll the damage.' : v === 'miss' ? '' : 'Hits AT ' + num(last.total) + ' or lower. A dodge must beat ' + num(last.total) + '.');
  }
  function verdict(hit) { return function () { last.hit = hit; gmChanged(); }; }
  function takeBack() { f.last = null; f.hits = Math.max(0, f.hits - 1); GM.ready = true; gmNote(f.name, 'Attack taken back', '', gmTone(f.side)); gmChanged(); }
  if (!done && v === 'hit') {
    act(last.crit ? 'Roll crit damage' : 'Roll damage', 'btn', function () { gmDamage(f); });
    if (sent) act('Take back', 'btn ghost', takeBack); else act('Back', 'btn ghost', verdict(null));
  } else if (!done && !v) {
    act(sent ? 'It hits' : 'Hit?', sent ? 'btn ghost' : 'btn', verdict(true));
    if (sent) act('Take back', 'btn ghost', takeBack); else act('Miss?', 'btn', verdict(false));
  } else {
    var more = !mine || f.hits < ENEMY_ATTACKS;
    act('Attack again', more ? 'btn' : 'btn ghost', function () { gmShowTray(f, true); });
    if (mine) act('Next turn', more ? 'btn ghost' : 'btn', function () { $('gmNext').click(); });
    if (!done && !sent) act('Back', 'btn ghost', verdict(null));
  }
}
/* The line on an enemy's card about its last attack, when that is not what the tray shows. */
function gmLastText(f) {
  var last = f.last;
  if (!last || (GM.tray === f.uid && !GM.ready)) return '';
  return gmSentText(last) || (last.dmg !== null ? 'Last attack: ' + last.dmg + ' damage.' : gmVerdict(last) === 'miss' ? 'Last attack missed.' : 'Rolled ' + num(last.total) + ' to hit.');
}
