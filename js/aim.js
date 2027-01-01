/* Choosing who an attack is for, and checking whether it hits, in a live session.
   The order is the user's: weapons and techniques choose a target, roll to hit, check it, then roll damage. Damage spells are cast first, then do the same.
   The player's device sends the roll in its info (SES.shot). The GM's device compares it with each target's AT and answers in the fight text, without the AT itself.
   The GM can change an answer until the damage arrives. If no answer comes, the player says whether it hit, as they do outside a session. */

var AIM_MAX = 6, SHOT_WAIT = 4000; /* the most targets one spell can have, and how long to wait for the GM's device */

/* ==== player's side ==== */
/* What the tray is choosing targets for: h keeps the choice in h.pick, and many allows more than one. null when nothing needs a target. */
function aimFor() {
  if (!sesHoldsTurn() || !sesTargets().length) return null;
  if (casting) { var s = casting.strike; return s && s.step === 'ready' ? { h: s, many: !!s.burst } : null; }
  if (!current || !current.w || ['primed', 'after', 'miss'].indexOf(current.phase) < 0 || rollInFlight() || picking) return null;
  return actionBlock(current.tech && current.phase === 'primed' ? 'technique' : 'attack') ? null : { h: current, many: false };
}
/* The chosen targets still standing, in the order they were chosen. A lone enemy is always the target. */
function aimPicked(a) {
  var up = sesTargets();
  if (up.length === 1) return up;
  return (a.h.pick || []).map(function (uid) { return up.find(function (f) { return f.uid === uid; }); }).filter(Boolean);
}
function aimMissing() { var a = aimFor(); return !!a && !aimPicked(a).length; }
/* The targets for the roll about to be made, as { uid, name }, or null outside a live fight. */
function aimTaken() {
  var a = aimFor();
  return a ? aimPicked(a).map(function (f) { return { uid: f.uid, name: f.name }; }) : null;
}
function renderAim() {
  var box = $('aimBox'), a = aimFor(), up = a ? sesTargets() : [], had = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.uid : '';
  box.innerHTML = '';
  box.hidden = !a;
  if (!a) return;
  if (up.length === 1) { box.appendChild(el('p', null, 'Target: ' + up[0].name)); return; }
  var picked = aimPicked(a), row = el('div', 'deal-row');
  box.appendChild(el('p', null, a.many ? 'Choose everyone it hits, up to ' + AIM_MAX + '.' : 'Choose a target.'));
  up.forEach(function (f) {
    var at = picked.indexOf(f), b = gmBtn((at >= 0 && a.many ? (at + 1) + '. ' : '') + f.name, 'btn ghost aim', function () {
      var now = aimPicked(a).map(function (x) { return x.uid; }), i = now.indexOf(f.uid);
      if (i >= 0) now.splice(i, 1);
      else if (!a.many) now = [f.uid];
      else if (now.length < AIM_MAX) now.push(f.uid);
      a.h.pick = now;
      turnNote('');
      renderTurn();
    });
    b.dataset.uid = f.uid;
    b.setAttribute('aria-pressed', at >= 0 ? 'true' : 'false');
    b.disabled = a.many && at < 0 && picked.length >= AIM_MAX;
    b.style.setProperty('--tone', 'var(--' + gmTone(f.side) + ')');
    row.appendChild(b);
    if (had === f.uid) setTimeout(function () { b.focus({ preventScroll: true }); }, 0);
  });
  box.appendChild(row);
}
/* Sends a finished roll to hit to the GM's device. v becomes one letter for each target: h hits, m misses, x already defeated. */
function aimShot(n, aim, name) {
  var x = SES.shot = { id: newUid(), n: n, aim: aim, name: name, v: '', late: false };
  sesTouched();
  setTimeout(function () { if (!x.v) { x.late = true; shotShow(x); } }, SHOT_WAIT);
  return x;
}
function shotsArrive() {
  var x = SES.shot, r = x && SES.fight ? SES.fight.shots.find(function (s) { return s[0] === x.id; }) : null;
  if (!r || r[1] === x.v || r[1].length !== x.aim.length) return;
  x.v = r[1];
  shotShow(x);
}
/* Shows the answer, or that none came, if that roll is still in the tray. */
function shotShow(x) {
  if (casting) { if (casting.strike && casting.strike.shot === x && casting.strike.step === 'rolled') renderCast(); return; }
  if (current && current.shot === x && attackOpen() && !rollInFlight() && !picking) showAsk(current.w, current.m, current.wb);
}
function shotHits(x) { return x.aim.filter(function (f, i) { return x.v[i] === 'h'; }); }
function shotNames(x) { return x.aim.map(function (f) { return f.name; }).join(', '); }
function shotText(x) {
  if (x.aim.length === 1) return x.v === 'x' ? x.aim[0].name + ' is already defeated.' : (x.v === 'h' ? 'It hits ' : 'It misses ') + x.aim[0].name + '.';
  return x.aim.map(function (f, i) { return (i + 1) + '. ' + f.name + ': ' + ({ h: 'hit', m: 'missed', x: 'already defeated' })[x.v[i]]; }).join('. ') + '.';
}
function shotWaitText(x) { return 'Checking ' + x.n + ' against ' + shotNames(x) + '\u2026'; }

/* ==== GM's side ==== */
/* A roll as a player's device sends it: [id, total, target uids, attack name]. */
function normShot(s) {
  if (!Array.isArray(s) || !s[0] || typeof s[0] !== 'string') return null;
  return { id: gmText(s[0], 30), n: gmInt(s[1], -99, 999, 0), to: gmText(s[2], 200).split(' ').filter(Boolean).slice(0, AIM_MAX), name: gmText(s[3], 40) };
}
/* One in GM.shots, as it was saved. */
function normShotRow(d) {
  if (!d || typeof d !== 'object' || !d.id) return null;
  return { id: gmText(d.id, 30), pid: gmText(d.pid, 80), who: gmText(d.who, 40), name: gmText(d.name, 40), n: gmInt(d.n, -99, 999, 0), key: gmText(d.key, 80),
    to: (Array.isArray(d.to) ? d.to : []).filter(function (t) { return t && typeof t === 'object'; }).slice(0, AIM_MAX).map(function (t) {
      return { uid: gmText(t.uid, 60), name: gmText(t.name, 40), at: gmInt(t.at, -99, 999, 0), v: ['h', 'm', 'x'].indexOf(t.v) >= 0 ? t.v : 'm', paid: gmInt(t.paid, 0, 99999, null) };
    }) };
}
/* Checks a new roll against each target's AT. Meeting the AT hits. Returns whether there was one. */
function gmShotIn(pid, p) {
  var s = p.shot;
  if (!s || !GM.active || GM.shots.some(function (x) { return x.id === s.id; })) return false;
  var row = { id: s.id, pid: pid, who: p.name, name: s.name, n: s.n, key: gmKey(), to: s.to.map(function (uid) {
    var f = gmFind(uid), gone = !f || gmPlayer(f) || gmDown(f);
    return { uid: uid, name: f ? f.name : 'Someone', at: gone ? 0 : gmAT(f), v: gone ? 'x' : s.n >= gmAT(f) ? 'h' : 'm', paid: null };
  }) };
  GM.shots = [row].concat(GM.shots).slice(0, 60);
  gmNote(p.name, s.name + ': ' + row.to.map(function (t) { return t.name + (t.v === 'x' ? ' is already defeated' : t.v === 'h' ? ' is hit' : ' is missed'); }).join(', '), s.n, 'a');
  return true;
}
/* Notes the damage under the roll it came from, which also settles that answer. */
function gmShotPaid(pid, uid, n) {
  GM.shots.some(function (x) {
    var t = x.pid === pid && x.to.find(function (y) { return y.uid === uid && y.v === 'h'; });
    if (t) t.paid = (t.paid || 0) + n;
    return !!t;
  });
}
/* The answers players' devices are waiting for. */
function gmShotsOut() {
  return GM.shots.filter(function (x) { var p = SES.players[x.pid]; return p && p.shot && p.shot.id === x.id; }).map(function (x) { return [x.id, x.to.map(function (t) { return t.v; }).join('')]; });
}
/* The attacks players made this turn, where the GM can overrule each answer. */
function renderShots() {
  var list = $('gmShots'), rows = GM.active ? GM.shots.filter(function (x) { return x.key === gmKey(); }) : [];
  $('gmShotsBox').hidden = !rows.length;
  list.innerHTML = '';
  rows.forEach(function (x) {
    var li = el('li', 'item shot-row');
    li.style.setProperty('--tone', 'var(--a)');
    li.appendChild(el('span', 'i-name', x.who + ': ' + x.name));
    li.appendChild(el('span', 'i-meta', num(x.n) + ' to hit'));
    x.to.forEach(function (t) {
      var line = el('div', 'shot-line');
      line.appendChild(el('span', null, t.name + (t.v === 'x' ? ' is already defeated' : ' (AT ' + num(t.at) + '): ' + (t.v === 'h' ? 'hit' : 'missed') + (t.paid !== null ? ', ' + t.paid + ' damage' : ''))));
      if (t.v !== 'x' && t.paid === null) line.appendChild(gmBtn(t.v === 'h' ? 'Make it a miss' : 'Make it a hit', 'btn ghost', function () {
        t.v = t.v === 'h' ? 'm' : 'h';
        gmNote(x.who, x.name + ': the GM makes it a ' + (t.v === 'h' ? 'hit' : 'miss') + ' on ' + t.name, t.v === 'h' ? 'Hit' : 'Miss', 'a');
        gmChanged();
      }, (t.v === 'h' ? 'Make it a miss' : 'Make it a hit') + ' on ' + t.name));
      li.appendChild(line);
    });
    list.appendChild(li);
  });
}
