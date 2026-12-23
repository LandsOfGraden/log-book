/* Switching between pages, by tab, address or swipe. */

/* ---- pages (hash routing) ---- */
var PAGES = ['roller', 'character', 'items'];
function route() {
  var h = (location.hash || '').replace('#', '');
  /* The app opens on the main menu, and the other pages need a character. */
  if (PAGES.indexOf(h) < 0 || !hasCharacter()) h = 'menu';
  var menu = h === 'menu';
  $('page-menu').hidden = !menu;
  $('tabbar').hidden = menu;
  document.body.classList.toggle('on-menu', menu);
  PAGES.forEach(function (p) { $('page-' + p).hidden = (p !== h); });
  document.querySelectorAll('.tab').forEach(function (t) {
    if (t.getAttribute('href') === '#' + h) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  /* Energy, stats or Spirit may have changed on another page. */
  if (casting) renderCast();
}
window.addEventListener('hashchange', route);
/* Routes even when the hash is already set, since no hashchange fires then. */
function goTo(page) { location.hash = page; route(); }

/* Swipe between pages. The page follows your finger and the page you are heading to slides in beside it. */
(function () {
  var st = null, busy = false, SPEED = 0.45, FRACTION = 0.33;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function blocked(t) {
    if (!$('page-menu').hidden) return true;
    if (!$('sheet').hidden || !$('skillPop').hidden || !$('rosterSheet').hidden || !$('xferSheet').hidden || !$('wiz').hidden || !$('lvlPop').hidden || !$('dodgePop').hidden) return true;
    return !!(t && t.closest && t.closest('input, textarea, select, [role="slider"], .sheet, .pop'));
  }
  function curIndex() {
    var i = PAGES.indexOf((location.hash || '').replace('#', ''));
    return i < 0 ? PAGES.indexOf('character') : i;
  }
  function dropPeek() {
    if (st && st.peekEl) { st.peekEl.classList.remove('peek'); st.peekEl.style.transform = ''; st.peekEl.hidden = true; }
    if (st) { st.peekEl = null; st.peekIdx = -1; }
  }
  function layout(dx) {
    var W = window.innerWidth || 360;
    var n = st.cur + (dx < 0 ? 1 : -1);
    if (n < 0 || n >= PAGES.length) {
      dropPeek();
      st.curEl.style.transform = 'translateX(' + (dx * 0.25) + 'px)';
      return;
    }
    if (st.peekIdx !== n) {
      dropPeek();
      st.peekIdx = n;
      st.peekEl = $('page-' + PAGES[n]);
      st.peekEl.hidden = false;
      st.peekEl.classList.add('peek');
    }
    st.curEl.style.transform = 'translateX(' + dx + 'px)';
    st.peekEl.style.transform = 'translateX(' + (dx + (dx < 0 ? W : -W)) + 'px)';
  }
  function finish(commit, n) {
    var s = st;
    /* Unlock swiping first, so nothing that goes wrong below can leave it stuck. */
    st = null; busy = false;
    document.documentElement.style.overflowX = '';
    if (!s) { route(); return; }
    [s.curEl, s.peekEl].forEach(function (p) {
      if (!p) return;
      p.style.transition = ''; p.style.transform = '';
      p.classList.remove('peek');
    });
    if (location.hash !== s.hash) { route(); return; } /* a tab was tapped during the slide: that choice wins */
    if (commit) { location.hash = PAGES[n]; route(); }
    else if (s.peekEl) s.peekEl.hidden = true;
  }
  function settle(commit) {
    var W = window.innerWidth || 360, dx = st.dx;
    var n = st.peekIdx;
    commit = commit && n >= 0;
    var curTo = commit ? (dx < 0 ? -W : W) : 0;
    var peekTo = commit ? 0 : (dx < 0 ? W : -W);
    if (reduce) { finish(commit, n); return; }
    busy = true;
    var tr = 'transform 260ms cubic-bezier(.2,.8,.2,1)';
    st.curEl.style.transition = tr;
    st.curEl.style.transform = 'translateX(' + curTo + 'px)';
    if (st.peekEl) { st.peekEl.style.transition = tr; st.peekEl.style.transform = 'translateX(' + peekTo + 'px)'; }
    var done = false;
    function end() { if (done) return; done = true; finish(commit, n); }
    st.curEl.addEventListener('transitionend', end, { once: true });
    setTimeout(end, 340);
  }
  document.addEventListener('touchstart', function (e) {
    if (busy) return; /* the last swipe is still sliding into place and needs its record in st */
    if (st && st.lock === 'h') { settle(false); return; } /* a second finger mid-swipe: slide back */
    if (e.touches.length !== 1 || blocked(e.target)) { st = null; return; }
    var t = e.touches[0], c = curIndex();
    st = { x0: t.clientX, y0: t.clientY, lastX: t.clientX, lastT: Date.now(), v: 0, lock: null, dx: 0,
           cur: c, hash: location.hash, curEl: $('page-' + PAGES[c]), peekEl: null, peekIdx: -1 };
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
    var W = window.innerWidth || 360;
    var dx = st.dx;
    var fast = Math.abs(st.v) > SPEED && Math.abs(dx) > 30 && (st.v < 0) === (dx < 0);
    settle(Math.abs(dx) > W * FRACTION || fast);
  }
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', function () {
    if (!st || busy) return;
    if (st.lock === 'h') settle(false); else st = null;
  }, { passive: true });
})();
