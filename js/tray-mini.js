/* The small dice tray. A tray is pinned at full size when something is loaded into it. Scrolling makes it let go at any point in a roll: it scrolls away
   with the page, and a slim bar takes its place with the result, or what the roll still needs. Tapping the bar pins the tray again right there.
   Letting go does not change the tray's place in the page, so nothing jumps. */

var MINI_SCROLL = 30; /* how far to scroll, in pixels, before the tray lets go */

/* What the player's roll still needs, or '' when it needs nothing. */
function trayNeeds() {
  var got = miniResult('trayResult');
  if (!$('foeWait').hidden) return $('foeWait').textContent;
  if (rollInFlight()) return 'Rolling\u2026';
  if (sesDeal && !sesDeal.sent.length && $('sesDeal').querySelector('button')) return got + ': who takes it?';
  if (casting) {
    var s = casting.strike;
    if (casting.rolling || (s && s.step === 'rolling')) return 'Rolling\u2026';
    if (s && s.step === 'rolled' && s.shot && (s.shot.v || !s.shot.late)) return !s.shot.v ? got + ': checking' : shotHits(s.shot).length ? 'It hit: roll damage' : casting.hits.length ? 'Missed: next spell' : '';
    if (s) return s.step === 'rolled' ? got + ': did it hit?' : s.step === 'done' ? 'Next spell' : aimMissing() ? 'Choose a target' : 'Roll to hit';
    if (casting.open) return 'Use your dice';
    return (casting.t.tn ? casting.dice : casting.casts) ? '' : 'Ready to cast';
  }
  if (!current) return '';
  if (current.perform) return C.turn.active && !current.over && !perfDone(C.perf) ? (got ? got + ': keep going?' : 'Ready to play') : '';
  if (current.phase === 'primed' && aimMissing()) return 'Choose a target';
  if (current.phase === 'ask' && current.shot && !current.shot.late) return got + ': checking';
  return { primed: 'Ready to roll', skill: 'Ready to roll', cast: 'Ready to cast', implement: 'Select a spell', ask: got + ': did it hit?', hit: 'It hit: roll damage' }[current.phase] || '';
}
/* The same for the GM's tray. An enemy that is only loaded because its turn came needs nothing, unlike one the GM asked for (gmAsked). */
function gmTrayNeeds() {
  var f = gmFind(GM.tray);
  if (gmRolling) return 'Rolling\u2026';
  if (gmFree || !f || gmPlayer(f) || gmDown(f)) return '';
  if (GM.ready || !f.last) return gmAsked === f.uid ? 'Ready to roll' : '';
  if (!gmOpenAttack(f)) return '';
  return gmVerdict(f.last) === 'hit' ? 'It hits: roll damage' : miniResult('gmTrayResult') + ': did it hit?';
}
function miniResult(id) { return Array.prototype.map.call($(id).children, function (x) { return x.textContent; }).join(' '); }

/* wrap: what is pinned. needs, title and text describe it now. from: how far the page was scrolled when it was pinned, or null to note it at the next update.
   until: until this time the page is moving by itself, which must not make the tray let go. tall: the tray's last height. */
var MINIS = {
  roller: { wrap: document.querySelector('.tray-wrap'), bar: $('trayMini'), needs: trayNeeds, from: null, until: 0,
    title: function () { return !$('foeWait').hidden ? 'Enemy attack' : current || casting ? titleEl.textContent : ''; }, text: function () { return miniResult('trayResult') || subEl.textContent; } },
  'gm-roller': { wrap: $('gmBar'), bar: $('gmTrayMini'), needs: gmTrayNeeds, from: null, until: 0,
    title: function () { return gmFree || gmRolling || gmFind(GM.tray) ? $('gmTrayTitle').textContent : ''; }, text: function () { return miniResult('gmTrayResult') || $('gmTrayText').textContent; } }
};
function pageScroll(page) { return document.body.classList.contains('split') ? page.scrollTop : window.scrollY; }
function updateMini(name) {
  var m = MINIS[name], page = $('page-' + name);
  if (page.hidden) return;
  var at = pageScroll(page), tall = m.wrap.offsetHeight;
  if (at < 2) m.until = 0;
  /* When the tray gets taller or shorter, the browser may move the page to keep its place. That is not the player scrolling. */
  if (tall !== m.tall) { m.tall = tall; m.until = Math.max(m.until, Date.now() + 200); }
  if (m.from === null || Date.now() < m.until) m.from = at;
  if (Math.abs(at - m.from) > MINI_SCROLL) m.wrap.classList.add('let-go');
  var title = m.title(), away = m.wrap.getBoundingClientRect().bottom < m.bar.parentNode.getBoundingClientRect().top + 8;
  m.bar.hidden = !title || !away;
  if (m.bar.hidden) return;
  var needs = m.needs(), text = needs || m.text(), end = ' ' + title;
  if (text.slice(-end.length) === end) text = text.slice(0, -end.length); /* a skill check's result repeats its name */
  m.bar.classList.toggle('needs', !!needs);
  [[m.bar.children[0], title], [m.bar.children[1], text]].forEach(function (x) { if (x[0].textContent !== x[1]) x[0].textContent = x[1]; });
}
var miniSoon = 0;
function updateMinis() {
  if (miniSoon) return;
  miniSoon = requestAnimationFrame(function () { miniSoon = 0; Object.keys(MINIS).forEach(updateMini); });
}
/* Pins a tray at full size where the page is now, until the next scroll. */
function holdTray(name) {
  MINIS[name].from = null;
  MINIS[name].wrap.classList.remove('let-go');
  updateMinis();
}
/* Shows the player's tray at full size. On screens too short to pin it, the page scrolls to it. */
function pinTray() { if (trayPinned()) holdTray('roller'); else showTray(); }
function pinGmTray() {
  holdTray('gm-roller');
  if (GM_LOOSE.matches) $('gmTray').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
}
$('trayMini').addEventListener('click', pinTray);
$('gmTrayMini').addEventListener('click', pinGmTray);
Object.keys(MINIS).forEach(function (name) {
  new MutationObserver(updateMinis).observe(MINIS[name].wrap, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
});
document.addEventListener('scroll', updateMinis, { passive: true, capture: true });
window.addEventListener('resize', updateMinis);
