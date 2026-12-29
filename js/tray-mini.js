/* The small dice tray. A tray stays pinned at full size only while its roll still needs something. Once the roll is over and the page is scrolled,
   the tray lets go and scrolls away with the page, and a slim bar with the result takes its place. Tapping the bar goes back to the tray.
   Letting go does not change the tray's place in the page, so nothing jumps. */

var MINI_SCROLL = 30; /* how far to scroll, in pixels, before a finished tray lets go */

/* Is the player in the middle of a roll? */
function trayBusy() {
  if (rollInFlight() || !$('foeWait').hidden) return true;
  if (sesDeal && !sesDeal.sent.length && $('sesDeal').querySelector('button')) return true; /* the damage has no target yet */
  if (casting) return casting.open || casting.rolling || !!casting.strike || (casting.t.tn ? !casting.dice : !casting.casts);
  if (!current) return false;
  if (current.perform) return C.turn.active && !current.over && !perfDone(C.perf);
  return ['primed', 'implement', 'cast', 'ask', 'hit', 'skill'].indexOf(current.phase) >= 0;
}
/* The GM's tray gets each enemy ready by itself, so that alone does not hold it. An attack the GM asked for (gmAsked) does. */
function gmTrayBusy() {
  var f = gmFind(GM.tray);
  if (gmRolling) return true;
  if (gmFree || !f || gmPlayer(f) || gmDown(f)) return false;
  return GM.ready ? gmAsked === f.uid : gmOpenAttack(f);
}
function miniResult(id) { return Array.prototype.map.call($(id).children, function (x) { return x.textContent; }).join(' '); }

/* wrap: what is pinned. busy, title and text describe it now. from: how far the page was scrolled when the roll ended, or null. */
var MINIS = [
  { page: 'roller', wrap: document.querySelector('.tray-wrap'), bar: $('trayMini'), busy: trayBusy, from: null,
    title: function () { return current || casting ? titleEl.textContent : ''; }, text: function () { return miniResult('trayResult') || subEl.textContent; } },
  { page: 'gm-roller', wrap: $('gmBar'), bar: $('gmTrayMini'), busy: gmTrayBusy, from: null,
    title: function () { return gmFree || gmFind(GM.tray) ? $('gmTrayTitle').textContent : ''; }, text: function () { return miniResult('gmTrayResult') || $('gmTrayText').textContent; } }
];
function pageScroll(page) { return document.body.classList.contains('split') ? page.scrollTop : window.scrollY; }
function updateMini(m) {
  var page = $('page-' + m.page);
  if (page.hidden) return;
  var at = pageScroll(page);
  if (m.busy()) { m.from = null; m.wrap.classList.remove('let-go'); }
  else if (!m.wrap.classList.contains('let-go')) {
    if (m.from === null) m.from = at;
    if (Math.abs(at - m.from) > MINI_SCROLL) m.wrap.classList.add('let-go');
  }
  var title = m.title(), away = m.wrap.getBoundingClientRect().bottom < m.bar.parentNode.getBoundingClientRect().top + 8;
  m.bar.hidden = !title || !away;
  if (m.bar.hidden) return;
  var text = m.text(), end = ' ' + title;
  if (text.slice(-end.length) === end) text = text.slice(0, -end.length); /* a skill check's result repeats its name */
  [[m.bar.children[0], title], [m.bar.children[1], text]].forEach(function (x) { if (x[0].textContent !== x[1]) x[0].textContent = x[1]; });
}
var miniSoon = 0;
function updateMinis() {
  if (miniSoon) return;
  miniSoon = requestAnimationFrame(function () { miniSoon = 0; MINIS.forEach(updateMini); });
}
MINIS.forEach(function (m) {
  new MutationObserver(updateMinis).observe(m.wrap, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  m.bar.addEventListener('click', function () {
    if (m.page === 'roller') showTray(); else m.wrap.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  });
});
document.addEventListener('scroll', updateMinis, { passive: true, capture: true });
window.addEventListener('resize', updateMinis);
