/* Tappable words: turns game words in descriptions and labels into buttons that open a short explanation. */

/* Where words are looked for. Text inside a button, link or summary is left alone, since a tap there already does something. */
var WORD_IN = '.res-label, .tech-text, .wound-text, .feat-now, .class-levels .tech-text, .race-detail p, .race-detail dd, .book-text p, .book-text li, .book-text td';
var WORD_PAGES = ['page-roller', 'page-character', 'page-compendium', 'wizBody'];
var WORD_FIND = new RegExp('\\b(?:' + GLOSSARY.map(function (g) { return '(' + g.match + ')'; }).join('|') + ')\\b', 'g');
var wordTimer = 0, wordFrom = null;

/* Links the first use of each word in one piece of text. */
function linkWords(box) {
  if (box.dataset.worded === box.textContent || box.closest('button, a, summary, label, [aria-live]')) return;
  var seen = {}, walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
  box.querySelectorAll('.word').forEach(function (b) { seen[b.dataset.word] = true; });
  while (walk.nextNode()) if (!walk.currentNode.parentNode.closest('button, a')) nodes.push(walk.currentNode);
  nodes.forEach(function (n) {
    var text = n.nodeValue, out = document.createDocumentFragment(), at = 0, m;
    WORD_FIND.lastIndex = 0;
    while ((m = WORD_FIND.exec(text))) {
      var g = GLOSSARY[m.slice(1).findIndex(Boolean)];
      if (seen[g.id]) continue;
      seen[g.id] = true;
      out.appendChild(document.createTextNode(text.slice(at, m.index)));
      var b = el('button', 'word', m[0]);
      b.type = 'button';
      b.dataset.word = g.id;
      out.appendChild(b);
      at = m.index + m[0].length;
    }
    if (!at) return;
    out.appendChild(document.createTextNode(text.slice(at)));
    n.parentNode.replaceChild(out, n);
  });
  box.dataset.worded = box.textContent;
}
function linkAllWords() {
  wordTimer = 0;
  WORD_PAGES.forEach(function (id) { var p = $(id); if (p && !p.hidden) p.querySelectorAll(WORD_IN).forEach(linkWords); });
}
function wordsSoon() { if (!wordTimer) wordTimer = setTimeout(linkAllWords, 60); }

function openWord(id, from) {
  var g = GLOSSARY.find(function (x) { return x.id === id; });
  wordFrom = from;
  $('wordTitle').textContent = g.title;
  $('wordText').textContent = g.text;
  $('wordMore').hidden = $('page-compendium').contains(from) && openChapter === g.chapter || !!from.closest('.sheet');
  $('wordMore').dataset.chapter = g.chapter;
  $('wordPop').hidden = $('wordBack').hidden = false;
  $('wordClose').focus({ preventScroll: true });
}
function closeWord() {
  $('wordPop').hidden = $('wordBack').hidden = true;
  if (wordFrom && wordFrom.isConnected) wordFrom.focus({ preventScroll: true });
  wordFrom = null;
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.word');
  if (b) openWord(b.dataset.word, b);
});
['wordClose', 'wordBack'].forEach(function (id) { $(id).addEventListener('click', closeWord); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('wordPop').hidden) closeWord(); });
$('wordMore').addEventListener('click', function () {
  var to = this.dataset.chapter;
  wordFrom = null;
  closeWord();
  goTo('compendium');
  showBook('rules');
  setTimeout(function () { openRules(to); }, 60);
});
/* Pages redraw parts of themselves, so this looks again shortly after anything changes. */
new MutationObserver(wordsSoon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
wordsSoon();
