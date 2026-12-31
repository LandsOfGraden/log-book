/* Switching between pages, by tab, address or swipe, and how many show side by side. */

/* ---- pages (hash routing) ---- */
var PLAYER_PAGES = ['roller', 'character', 'gear', 'compendium'], GM_PAGES = ['gm-roller', 'gm-lib', 'gm', 'gm-shops', 'gm-plans'];
/* The set being used now. Each set has its own tab bar, and swiping stays inside it. */
var PAGES = PLAYER_PAGES;
/* Wide landscape screens show pages side by side: two on a phone or tablet, three on a computer, four on a very wide screen. */
var WIDE_2 = window.matchMedia('(orientation: landscape) and (min-width: 600px)');
var WIDE_3 = window.matchMedia('(orientation: landscape) and (min-width: 1200px)');
var WIDE_4 = window.matchMedia('(orientation: landscape) and (min-width: 1600px)');
/* The same limits as in css/style.css: screens too short to pin the player's tray, and the GM's. */
var TRAY_LOOSE = window.matchMedia('(orientation: landscape) and (max-height: 520px)'), GM_LOOSE = window.matchMedia('(max-height: 699px)');
var pageCols = 0, firstPage = 0;
/* The desktop layout (css/desktop.css): a side menu, the Roller always showing, and one other page filling the rest. It needs DESK_FITS.
   Left on automatic, only computers get it: a big screen with a mouse or touchpad. */
var DESK_FITS = window.matchMedia('(min-width: 1000px)'), DESK_AUTO = window.matchMedia('(min-width: 1000px) and (hover: hover) and (pointer: fine)');
var deskOn = false;
/* The page beside the Roller, for each set of pages. */
var deskMain = { roller: 'character', 'gm-roller': 'gm' };
function deskNow() { return S.ui === 'desktop' ? DESK_FITS.matches : S.ui === 'auto' && DESK_AUTO.matches; }
/* The top of the side menu: who is being played, or the GM. */
function renderSide() {
  var gm = PAGES === GM_PAGES, cl = PCLASSES.filter(function (c) { return c.id === C.pclass; })[0];
  $('deskName').textContent = gm ? 'Game Master' : C.name || 'Unnamed';
  $('deskSub').textContent = gm ? 'GM Tools' : 'Level ' + C.level + (cl ? ' ' + cl.name : '');
  $('deskWho').disabled = gm;
}
function colsNow() { return WIDE_4.matches ? 4 : WIDE_3.matches ? 3 : WIDE_2.matches ? 2 : 1; }
/* True when the screen has been turned since the pages were last laid out. */
function turned() { return deskNow() !== deskOn || (!deskOn && colsNow() !== pageCols); }
function route() {
  var h = (location.hash || '').replace('#', '');
  /* The app opens on the main menu, and the other pages need a character. */
  var gm = GM_PAGES.indexOf(h) >= 0;
  if (!gm && (PLAYER_PAGES.indexOf(h) < 0 || !hasCharacter())) h = 'menu';
  /* The menu stands alone, with no tab bar or swiping. */
  var menu = h === 'menu', set = gm ? GM_PAGES : PLAYER_PAGES;
  if (!menu && set !== PAGES) { PAGES = set; pageCols = 0; }
  var desk = deskNow(), home = PAGES[0];
  if (desk !== deskOn) { deskOn = desk; pageCols = 0; }
  if (!menu && h !== home) deskMain[home] = h;
  var i = PAGES.indexOf(h), cols = desk ? 2 : colsNow();
  /* Turning the screen starts from the page before this one, so Character sits beside the Roller. */
  if (cols !== pageCols) { firstPage = i - cols + 1; pageCols = cols; }
  /* Pages already showing stay where they are; otherwise move just far enough to show the chosen one. */
  if (!menu) firstPage = Math.max(0, Math.min(Math.max(firstPage, i - cols + 1), i, PAGES.length - cols));
  $('page-menu').hidden = h !== 'menu';
  if (gm) renderGmPages();
  /* With every page showing there is nothing to switch between. */
  var all = !menu && !desk && cols === PAGES.length;
  document.body.classList.toggle('desk', desk);
  $('deskSide').hidden = menu || !desk;
  if (desk) renderSide();
  $('tabbar').hidden = menu || all || gm;
  $('gmTabbar').hidden = !gm || all;
  document.body.classList.toggle('all-pages', all);
  document.body.classList.toggle('on-menu', menu);
  document.body.classList.toggle('split', !menu && cols > 1);
  document.body.classList.toggle('divided', !menu && cols > 2);
  document.body.style.setProperty('--cols', cols);
  PLAYER_PAGES.concat(GM_PAGES).forEach(function (p) {
    var n = PAGES.indexOf(p);
    $('page-' + p).hidden = menu || n < 0 || (desk ? p !== home && p !== deskMain[home] : n < firstPage || n >= firstPage + cols);
  });
  document.querySelectorAll('.tab').forEach(function (t) {
    var p = t.getAttribute('href').slice(1);
    if (!$('page-' + p).hidden) t.setAttribute('aria-current', p === (desk ? deskMain[home] : h) ? 'page' : 'true');
    else t.removeAttribute('aria-current');
  });
  renderTurnBar();
  window.scrollTo(0, 0);
  mapRoute();
  updateMinis();
  /* Energy, stats or Spirit may have changed on another page. */
  if (casting) renderCast();
}
window.addEventListener('hashchange', route);
/* Routes even when the hash is already set, since no hashchange fires then. */
function goTo(page) { location.hash = page; route(); }
/* Brings the dice tray into view. Side by side, each page scrolls by itself. */
function showTray() {
  var o = { top: 0, behavior: reduce || !trayPinned() ? 'auto' : 'smooth' };
  holdTray('roller');
  MINIS.roller.until = Date.now() + 1000;
  if (document.body.classList.contains('split')) $('page-roller').scrollTo(o);
  else window.scrollTo(o);
}
/* On short screens the tray scrolls away with the page instead of staying pinned. */
function trayPinned() { return !TRAY_LOOSE.matches; }

$('deskWho').addEventListener('click', openRoster);
$('deskSettings').addEventListener('click', openSheet);
$('deskMobile').addEventListener('click', function () { setSetting('ui', 'mobile'); });

/* Slides to a page that is one step away, then calls done(true), or done(false) if something else changed the page on the way. Set up below, with swiping. */
var slideTo;
/* Swipe between pages. The pages follow your finger and the one you are heading to slides in beside them. */
(function () {
  var st = null, busy = false, SPEED = 0.45, FRACTION = 0.33;
  function blocked(t) {
    if (deskOn || document.body.classList.contains('on-menu')) return true;
    if (sheetOpen()) return true;
    return !!(t && t.closest && t.closest('input, textarea, select, [role="slider"], .sheet, .pop, .hex-map, .flow.wide'));
  }
  function move(p, x) { p.style.transform = 'translateX(' + x + 'px)'; }
  function dropPeek() {
    if (st.peekEl) { st.peekEl.classList.remove('peek'); st.peekEl.style.transform = ''; st.peekEl.hidden = true; }
    st.peekEl = null; st.peekIdx = -1;
  }
  /* Where the incoming page waits: one step past the pages showing, on the side it comes from. */
  function peekFrom(dx) { return dx < 0 ? st.step * pageCols : -st.step; }
  function layout(dx) {
    var n = dx < 0 ? st.first + pageCols : st.first - 1;
    if (n < 0 || n >= PAGES.length) {
      dropPeek();
      st.els.forEach(function (p) { move(p, dx * 0.25); });
      return;
    }
    if (st.peekIdx !== n) {
      dropPeek();
      st.peekIdx = n;
      st.peekEl = $('page-' + PAGES[n]);
      st.peekEl.hidden = false;
      st.peekEl.classList.add('peek');
    }
    st.els.forEach(function (p) { move(p, dx); });
    move(st.peekEl, dx + peekFrom(dx));
  }
  function finish(commit, n) {
    var s = st;
    /* Unlock swiping first, so nothing that goes wrong below can leave it stuck. */
    st = null; busy = false;
    document.documentElement.style.overflowX = '';
    if (!s) { route(); return; }
    s.els.concat(s.peekEl || []).forEach(function (p) {
      p.style.transition = ''; p.style.transform = '';
      p.classList.remove('peek');
    });
    /* A swipe that slid back leaves everything as it was, including how far the page was scrolled. */
    var same = location.hash === s.hash && !turned();
    if (same && !commit) { if (s.peekEl) s.peekEl.hidden = true; return; }
    /* A tab was tapped or the screen was turned during the slide: that wins. */
    if (same) location.hash = PAGES[n];
    route();
  }
  function settle(commit, ms, done) {
    var s = st, dx = st.dx, n = st.peekIdx;
    commit = commit && n >= 0;
    if (reduce) { finish(commit, n); return; }
    busy = true;
    var by = commit ? (dx < 0 ? -st.step : st.step) : 0;
    st.els.concat(st.peekEl || []).forEach(function (p) {
      p.style.transition = 'transform ' + (ms || 260) + 'ms ' + (ms ? 'cubic-bezier(.45,.05,.2,1)' : 'cubic-bezier(.2,.8,.2,1)');
      move(p, by + (p === st.peekEl ? peekFrom(dx) : 0));
    });
    setTimeout(function () { if (st === s) finish(commit, n); if (done) done(!$('page-' + PAGES[n]).hidden); }, (ms || 260) + 10);
  }
  /* The record of a slide: what is showing now and how far one step is. One step is a whole screen for a single page, or one page and its gap when side by side. */
  function begin(x, y) {
    var els = PAGES.map(function (p) { return $('page-' + p); }).filter(function (p) { return !p.hidden; });
    var step = pageCols > 1 ? els[1].offsetLeft - els[0].offsetLeft : window.innerWidth || 360;
    return { x0: x, y0: y, lastX: x, lastT: Date.now(), v: 0, lock: null, dx: 0,
             first: firstPage, step: step, hash: location.hash, els: els, peekEl: null, peekIdx: -1 };
  }
  slideTo = function (page, done) {
    if (busy) return;
    var n = PAGES.indexOf(page), before = n === firstPage - 1;
    if (!$('page-' + page).hidden) { done(true); return; }
    if (deskOn || reduce || st || !(before || n === firstPage + pageCols)) { goTo(page); done(true); return; }
    st = begin(0, 0);
    st.lock = 'h';
    st.dx = before ? 1 : -1;
    document.documentElement.style.overflowX = 'hidden';
    layout(st.dx);
    void st.peekEl.offsetWidth; /* places the new page at its start, so it slides from there */
    settle(true, 420, done);
  };
  /* Turning the screen changes how many pages show, so a swipe in progress is dropped. */
  window.addEventListener('resize', function () {
    if (!turned()) return;
    if (st) finish(false, -1); else route();
  });
  document.addEventListener('touchstart', function (e) {
    if (busy) return; /* the last swipe is still sliding into place and needs its record in st */
    if (st && st.lock === 'h') { settle(false); return; } /* a second finger mid-swipe: slide back */
    if (e.touches.length !== 1 || blocked(e.target)) { st = null; return; }
    st = begin(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!st || busy) return;
    var t = e.touches[0], dx = t.clientX - st.x0, dy = t.clientY - st.y0;
    if (!st.lock) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.3) { st.lock = 'h'; document.documentElement.style.overflowX = 'hidden'; }
      else { st = null; return; }
    }
    var now = Date.now(), dt = now - st.lastT;
    if (dt > 0) st.v = 0.6 * st.v + 0.4 * ((t.clientX - st.lastX) / dt);
    st.lastX = t.clientX; st.lastT = now;
    st.dx = dx;
    layout(dx);
  }, { passive: true });
  function end(e) {
    if (!st || busy) { if (!busy) st = null; return; }
    if (st.lock !== 'h') { st = null; return; }
    var dx = st.dx;
    var fast = Math.abs(st.v) > SPEED && Math.abs(dx) > 30 && (st.v < 0) === (dx < 0);
    settle(Math.abs(dx) > st.step * FRACTION || fast);
  }
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', function () {
    if (!st || busy) return;
    if (st.lock === 'h') settle(false); else st = null;
  }, { passive: true });
})();
