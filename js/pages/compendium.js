/* The Compendium page: its three sections, the class pages and the rules guide. The Items section is in items.js. */

/* ---- sections ---- */
/* For a new section, add its tab and panel in index.html and a line here. */
var BOOK_PAGES = [['items', 'bookTabItems', 'bookItems'], ['classes', 'bookTabClasses', 'bookClasses'], ['rules', 'bookTabRules', 'bookRules']];
function showBook(id) {
  BOOK_PAGES.forEach(function (p) {
    var on = p[0] === id;
    $(p[1]).setAttribute('aria-selected', String(on));
    $(p[1]).tabIndex = on ? 0 : -1;
    $(p[2]).hidden = !on;
  });
  if (id === 'classes') renderBookClasses();
  if (id === 'rules') renderRules();
}
BOOK_PAGES.forEach(function (p, i) {
  $(p[1]).addEventListener('click', function () { showBook(p[0]); });
  $(p[1]).addEventListener('keydown', function (e) {
    var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    var to = BOOK_PAGES[(i + step + BOOK_PAGES.length) % BOOK_PAGES.length];
    showBook(to[0]);
    $(to[1]).focus();
  });
});
/* Links to the Compendium say which section to open. */
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[data-book]');
  if (a) showBook(a.dataset.book);
});

/* ---- classes ---- */
var openClass = '';
function renderBookClasses() {
  var host = $('classList');
  host.innerHTML = '';
  PCLASSES.forEach(function (c) {
    var open = openClass === c.id, b = el('button', 'race-opt');
    b.type = 'button';
    b.setAttribute('aria-expanded', String(open));
    b.appendChild(el('span', 'race-name', c.name));
    b.appendChild(el('span', 'race-epithet', c.epithet));
    b.appendChild(el('span', 'race-sum', 'Role: ' + c.role));
    if (C.pclass === c.id) b.appendChild(el('span', 'book-mine', 'Your class'));
    b.addEventListener('click', function () {
      openClass = open ? '' : c.id;
      renderBookClasses();
      var card = host.querySelectorAll('.race-opt')[PCLASSES.indexOf(c)];
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: 'nearest' });
    });
    host.appendChild(b);
    if (!open) return;
    var box = el('div', 'race-detail');
    box.appendChild(el('p', 'race-lore', c.text));
    box.appendChild(classLevels(c));
    host.appendChild(box);
  });
  $('affinityLevels').textContent = AFFINITY_LEVELS.slice(0, -1).join(', ') + ' and ' + AFFINITY_LEVELS[AFFINITY_LEVELS.length - 1];
}

/* ---- rules ---- */
/* The open chapter's id, or '' for the table of contents. */
var openChapter = '';
function bookBtn(cls, text, id) {
  var b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', function () { openRules(id); });
  return b;
}
function openRules(id) {
  var from = openChapter;
  openChapter = id;
  renderRules();
  $('bookTabs').scrollIntoView({ block: 'start' });
  /* Back at the contents, return to the chapter that was being read. */
  var to = id ? $('rulesBody').querySelector('h2') : $('rulesBody').querySelector('[data-id="' + from + '"]');
  if (to) to.focus({ preventScroll: !!id });
}
function ruleBlock(b) {
  if (typeof b === 'string') return el('p', null, b);
  if (b.example) {
    var x = el('p', 'book-eg');
    x.appendChild(el('strong', null, 'Example: '));
    x.appendChild(document.createTextNode(b.example));
    return x;
  }
  if (b.table) {
    var t = el('table', 'book-table'), head = el('tr'), top = el('thead'), body = el('tbody');
    b.table.forEach(function (h) { var th = el('th', null, h); th.scope = 'col'; head.appendChild(th); });
    top.appendChild(head);
    b.rows.forEach(function (r) {
      var tr = el('tr');
      r.forEach(function (c) { tr.appendChild(el('td', null, c)); });
      body.appendChild(tr);
    });
    t.appendChild(top); t.appendChild(body);
    return t;
  }
  var list = el(b.steps ? 'ol' : 'ul');
  (b.steps || b.list).forEach(function (s) { list.appendChild(el('li', null, s)); });
  return list;
}
function renderRules() {
  var host = $('rulesBody'), all = rulebook(), at = all.findIndex(function (c) { return c.id === openChapter; }), ch = all[at];
  host.innerHTML = '';
  if (!ch) {
    host.appendChild(el('h2', 'book-title', 'Table of contents'));
    var toc = el('ol', 'book-toc');
    all.forEach(function (c, i) {
      var li = el('li'), b = bookBtn('toc-btn', null, c.id);
      b.dataset.id = c.id;
      b.appendChild(el('strong', null, (i + 1) + '. ' + c.title));
      b.appendChild(el('span', null, c.sections.map(function (s) { return s[0]; }).join(' \u00B7 ')));
      li.appendChild(b);
      toc.appendChild(li);
    });
    host.appendChild(toc);
    return;
  }
  host.appendChild(bookBtn('btn ghost', '\u2039 Table of contents', ''));
  var title = el('h2', 'book-title', (at + 1) + '. ' + ch.title), jump = el('div', 'filters book-jump'), text = el('div', 'book-text');
  title.tabIndex = -1;
  host.appendChild(title);
  jump.setAttribute('role', 'group');
  jump.setAttribute('aria-label', 'In this chapter');
  ch.sections.forEach(function (s) {
    var h = el('h3', null, s[0]), go = el('button', 'chip', s[0]);
    go.type = 'button';
    h.tabIndex = -1;
    go.addEventListener('click', function () { h.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); });
    jump.appendChild(go);
    text.appendChild(h);
    s[1].forEach(function (b) { text.appendChild(ruleBlock(b)); });
  });
  if (ch.sections.length > 2) host.appendChild(jump);
  host.appendChild(text);
  var nav = el('div', 'book-nav');
  if (all[at - 1]) nav.appendChild(bookBtn('btn ghost', '\u2039 ' + all[at - 1].title, all[at - 1].id));
  if (all[at + 1]) nav.appendChild(bookBtn('btn next', all[at + 1].title + ' \u203A', all[at + 1].id));
  host.appendChild(nav);
}
showBook('items');
