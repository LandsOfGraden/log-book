/* Performing: a chain of dice from d4 to d12 that helps allies. The first die costs 1 UP, and each one after it 1 UP or, once that is spent, 1 AP.
   C.perf is the performance under way: {tune, vals: successes, fail: a missed roll that can still be rerolled, used: rerolls spent,
   rolled: dice rolled this turn, me: a Horn's bonus is on you, gain: the Crescendo die}. All five successes complete it. */

function normPerf(d) {
  if (!d || typeof d !== 'object' || !tuneById(d.tune) || !Array.isArray(d.vals)) return null;
  var vals = [];
  d.vals.slice(0, PERF_DICE.length).every(function (v, i) {
    var ok = v === Math.floor(v) && v >= (vals[i - 1] || 1) && v <= PERF_DICE[i];
    if (ok) vals.push(v);
    return ok;
  });
  if (!vals.length) return null;
  return { tune: d.tune, vals: vals, fail: vals.length < PERF_DICE.length ? Math.min(12, clampInt(d.fail)) : 0, used: clampInt(d.used),
    rolled: Math.min(PERF_DICE.length, clampInt(d.rolled)), me: d.me !== false, gain: Math.min(4, clampInt(d.gain)) };
}
function perfDone(p) { return !!p && p.vals.length === PERF_DICE.length; }
function rerollsMax() { return Math.max(0, Math.floor(statOf('charisma') / PERF_REROLL)); }
function rerollsLeft(p) { return Math.max(0, rerollsMax() - (p ? p.used : 0)); }

/* The carried item that plays a tune. Carrying it is enough: it takes no hand. */
function instrumentFor(t) {
  var e = C.bag.find(function (x) { return itemOf(x.itemId).tune === t.id; });
  return e ? itemOf(e.itemId) : null;
}
function tuneNeeds(t) {
  if (statOf('charisma') < t.cha) return 'Needs Charisma ' + t.cha + '. You have ' + num(statOf('charisma')) + '.';
  if (t.voice && condMods(C.conds).mute) return 'You are silenced and cannot sing.';
  if (t.voice) return C.wounds.some(function (w) { return w.id === 'shattered-jaw'; }) ? 'A Shattered Jaw makes singing impossible.' : '';
  return instrumentFor(t) ? '' : 'You are no longer carrying the instrument.';
}
/* The point the next die spends: UP while there is one, then AP, but AP cannot start a performance. '' if none can pay. */
function perfPoint(going) { return C.turn.up > 0 ? 'up' : going && C.turn.ap > 0 ? 'ap' : ''; }
/* Why the next die of a tune cannot be rolled now, or ''. */
function perfBlock(t) {
  var p = C.perf, going = !!p && p.tune === t.id && !perfDone(p), why = tuneNeeds(t);
  if (why) return why;
  if (!C.turn.active) return going ? 'Start your next turn to play on.' : 'Start your turn to perform.';
  return perfPoint(going) ? '' : going ? 'No points left. Play on next turn.' : 'No Utility Point left. Starting a performance costs 1 UP.';
}
/* AT and DT that a Horn gives you. */
function perfGuard() {
  var p = C.perf, t = p && tuneById(p.tune);
  return !t || !t.guard ? 0 : perfDone(p) ? t.guard[1] : p.me ? t.guard[0] : 0;
}

/* Called as your turn ends (the song stops if you did not play this turn) or starts. Returns the name of a performance that ended. */
function perfTurn(starting) {
  var p = C.perf;
  if (!p) return '';
  if (starting ? perfDone(p) : !perfDone(p) && (p.fail || !p.rolled)) { C.perf = null; return tuneById(p.tune).name; }
  if (starting) p.rolled = 0;
  return '';
}

/* ---- in the tray ---- */
var perfToken = -1;
function perfRolling() { return perfToken === token; }

function primePerform(t) {
  if (rollInFlight() || castBusy()) return;
  if (C.perf && !perfDone(C.perf) && C.perf.tune !== t.id) { turnNote('You are already performing ' + tuneById(C.perf.tune).name + '. End it first.'); return; }
  keepAttack();
  clearTimers();
  ++token;
  endCast();
  current = { perform: t.id };
  document.querySelectorAll('.weapon.active').forEach(function (x) { x.classList.remove('active'); });
  renderPerfTray();
  turnNote(C.perf && C.perf.fail ? '' : perfBlock(t));
  showTray();
}

/* Draws the chain, its result and its buttons from the performance under way, or from current.over, one that has just failed. */
function renderPerfTray() {
  var t = tuneById(current.perform), p = current.over || (C.perf && C.perf.tune === t.id ? C.perf : null), n = p ? p.vals.length : 0, last = n ? p.vals[n - 1] : 0;
  document.getElementById('tray').style.setProperty('--tone', 'var(--gold)');
  titleEl.textContent = t.name;
  var left = rerollsLeft(p);
  subEl.textContent = 'Performance \u00B7 ' + (current.over ? 'Ended' : left + (left === 1 ? ' reroll' : ' rerolls') + ' left');
  chipEl.hidden = true;
  clearResult();
  diceEl.innerHTML = '';
  PERF_DICE.forEach(function (s, i) {
    var missed = p && p.fail && i === n, next = i === n && !missed, d = dieEl(s, i < n ? '' : missed ? 'missed' : next ? 'waiting' : 'ghost'), f = d.querySelector('.face');
    f.textContent = i < n ? p.vals[i] : missed ? p.fail : 'd' + s;
    if (i > n) { f.style.background = 'rgba(255,255,255,.18)'; f.style.color = 'var(--tray-fg)'; }
    diceEl.appendChild(d);
  });
  againEl.innerHTML = '';
  function ghost(label, fn) { addAction(label, fn); againEl.lastChild.classList.add('ghost'); }
  if (p && p.fail) {
    setResult(p.fail, 'needed ' + last + ' or higher');
    if (current.over) calcEl.textContent = 'The performance ends after ' + n + (n === 1 ? ' success.' : ' successes.');
    else {
      calcEl.textContent = 'Reroll the d' + PERF_DICE[n] + ', or the performance ends.';
      addAction('Reroll (' + left + ' left)', function () { playDie(t, true); });
      ghost('End performance', endPerform);
    }
  } else if (perfDone(p)) {
    setResult(p.gain || '', p.gain ? t.unit : 'Crescendo!');
    calcEl.textContent = 'Performance complete.';
    $('dmg').textContent = p.gain ? t.gain(p.gain) : t.finale;
    if (t.die && !p.gain) addAction('Roll the Crescendo d' + t.die, function () { rollFinale(t); });
  } else {
    if (n) {
      setResult(last, 'on the d' + PERF_DICE[n - 1]);
      $('dmg').textContent = 'Rhythm: ' + t.rhythm(n);
    }
    calcEl.textContent = n ? 'Next: d' + PERF_DICE[n] + ', ' + last + ' or higher.' : 'Ready to perform. The d4 starts the song.';
  }
  if (!p || current.over || (!p.fail && !perfDone(p))) {
    var going = !!p && !current.over, pay = perfPoint(going), wait = going && C.turn.active && !pay;
    addAction(wait ? 'd' + PERF_DICE[n] + ' next turn' : (going ? 'Roll the d' + PERF_DICE[n] : current.over ? 'Start again' : 'Roll the d4') + (going && !C.turn.active ? '' : ' (1 ' + (pay || 'up').toUpperCase() + ')'), function () { playDie(t, false); });
    againEl.lastChild.disabled = !!perfBlock(t);
    if (going) ghost('End performance', endPerform);
    if (going && t.guard) {
      var b = el('button', 'tray-toggle', '+1 AT and DT on me');
      b.type = 'button';
      b.setAttribute('aria-pressed', p.me ? 'true' : 'false');
      b.addEventListener('click', function () { p.me = !p.me; b.setAttribute('aria-pressed', p.me ? 'true' : 'false'); persist(); updateDefence(); renderPerform(); });
      againEl.insertBefore(b, againEl.firstChild);
    }
  }
  againEl.hidden = !againEl.firstChild;
}

function endPerform() {
  var t = tuneById(C.perf.tune);
  C.perf = null;
  persist();
  refreshCombat();
  turnNote(t.name + ' ended.');
}

/* Rolls the next die, or rolls a missed one again. The result is saved before the dice move, so leaving the page cannot change it. */
function playDie(t, again) {
  if (rollInFlight()) return;
  var p = C.perf && C.perf.tune === t.id && !perfDone(C.perf) ? C.perf : null;
  if (again ? !p || !p.fail || !rerollsLeft(p) : perfBlock(t)) { turnNote(perfBlock(t)); return; }
  if (!again) { var pay = perfPoint(!!p); C.turn[pay]--; turnNote('Performance: 1 ' + pay.toUpperCase() + ' spent.'); }
  if (!p) p = C.perf = { tune: t.id, vals: [], fail: 0, used: 0, rolled: 0, me: true, gain: 0 };
  var i = p.vals.length, need = i ? p.vals[i - 1] : 1, r = rand(PERF_DICE[i]), ok = r >= need, over = null;
  if (again) p.used++; else p.rolled++;
  p.fail = ok ? 0 : r;
  if (ok) p.vals.push(r);
  else if (!rerollsLeft(p)) { over = p; C.perf = null; }
  persist();
  current = { perform: t.id };
  animatePerf(i, PERF_DICE[i], r, function () {
    current.over = over;
    logPerf(t.name, PERF_DICE[i], r, (i ? 'd' + PERF_DICE[i] + ', needed ' + need + ' or higher: ' + (ok ? 'success' : 'missed') : 'The d4 starts the song') + (again ? ' (reroll)' : '') + (perfDone(p) ? '. Crescendo!' : ''));
    if (perfDone(p)) playClink(3); else if (ok) playClink(1);
  });
}
/* The d4 some tunes roll when they are completed. */
function rollFinale(t) {
  if (rollInFlight() || !perfDone(C.perf) || C.perf.gain) return;
  var r = C.perf.gain = rand(t.die);
  persist();
  animatePerf(-1, t.die, r, function () { logPerf(t.name + ' Crescendo', t.die, r, t.gain(r)); });
}
function logPerf(name, s, r, text) {
  rollHistory.unshift({ name: name, n: 1, s: s, tone: 'var(--gold)', vals: [r], matches: 0, mult: 1, total: r, bonus: 0, stat: null, text: text });
  if (rollHistory.length > 12) rollHistory.pop();
  renderLog();
}
/* Tumbles die i of the chain, or a die by itself when i is -1, then draws the outcome. */
function animatePerf(i, s, r, done) {
  clearTimers();
  unlockAudio();
  var my = perfToken = ++token, wait = reduce ? 120 : 620, d = dieEl(s, 'rolling'), face = d.querySelector('.face');
  if (i < 0) diceEl.innerHTML = '';
  if (diceEl.children[i]) diceEl.replaceChild(d, diceEl.children[i]); else diceEl.appendChild(d);
  /* Starting again after a miss: the old chain's results go back to plain dice. */
  if (i === 0) Array.prototype.slice.call(diceEl.children, 1).forEach(function (x, k) { x.className = 'die ghost d' + PERF_DICE[k + 1]; x.querySelector('.face').textContent = 'd' + PERF_DICE[k + 1]; });
  clearResult();
  calcEl.textContent = '';
  againEl.hidden = true;
  updateUndoBtn();
  face.textContent = rand(s);
  timers.push(setInterval(function () { face.textContent = rand(s); }, 70));
  playRattle(wait / 1000);
  timers.push(setTimeout(function () {
    if (my !== token) return;
    clearTimers();
    perfToken = -1;
    playLand();
    buzz(20);
    done();
    refreshCombat();
    updateUndoBtn();
    var landed = diceEl.children[Math.max(0, i)];
    if (landed && i >= 0) landed.classList.add('land');
  }, wait));
}

/* ---- the Roller's Performance section ---- */
function renderPerform() {
  if (perfRolling()) return;   /* the result shows once the die lands */
  var host = $('perfList'), cha = statOf('charisma'), p = C.perf, shown = 0;
  host.innerHTML = '';
  TUNES.forEach(function (t) {
    var on = !!p && p.tune === t.id, it = instrumentFor(t);
    if (!on && (t.voice ? cha < t.cha : !it)) return;
    shown++;
    var b = el('button', 'tech' + (on ? ' on' : '')), why = tuneNeeds(t);
    b.type = 'button';
    b.appendChild(el('span', 'tech-name', t.name));
    b.appendChild(el('span', 'tech-meta', (it ? it.name : t.by) + ' \u00B7 Charisma ' + t.cha + ' \u00B7 1 UP to start'));
    b.appendChild(el('span', 'tech-text', t.text));
    if (on) b.appendChild(el('span', 'feat-now', perfDone(p) ? 'Complete. ' + (p.gain ? t.gain(p.gain) : t.finale) : 'Playing: ' + p.vals.length + ' of ' + PERF_DICE.length + ' successes.'));
    if (why) b.appendChild(el('span', 'feat-now', why));
    b.disabled = !!why && !on;
    b.addEventListener('click', function () { primePerform(t); });
    host.appendChild(b);
  });
  $('perfEmpty').hidden = shown > 0;
  var r = rerollsMax();
  $('perfCha').textContent = 'Your Charisma is ' + num(cha) + ', which gives ' + r + (r === 1 ? ' reroll' : ' rerolls') + ' per performance.';
  if (current && current.perform) renderPerfTray();
}
