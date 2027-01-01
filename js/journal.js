/* The session journal. Players keep theirs in the character (C.journal), on the Character page.
   The GM's is LIB.notes, on the GM's Main page, with words to read out next time kept apart from private notes. */

var JOURNAL_MAX = 100, JOURNAL_TEXT = 4000;
function dayNow() { return new Date().toISOString().slice(0, 10); }
function normDay(s) { return /^\d{4}-\d\d-\d\d$/.test(s) ? s : ''; }
function dayText(s) { var d = new Date(s + 'T12:00:00'); return !s || isNaN(d) ? 'No date' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }); }
function normJournal(d) { return normList(d, JOURNAL_MAX, function (x) { return { uid: libUid(x), day: normDay(x.day), text: gmText(x.text, JOURNAL_TEXT) }; }); }
function normNote(d) { return { uid: libUid(d), day: normDay(d.day), read: gmText(d.read, 1500), notes: gmText(d.notes, JOURNAL_TEXT) }; }
function firstWords(text) { return text.trim().split('\n')[0].slice(0, 90) || 'Nothing written yet'; }

/* ---- a player's ---- */
var journalOpen = '', journalTimer = 0;
function addJournal(text) {
  if (C.journal.length >= JOURNAL_MAX) return false;
  /* Words added on the same day, such as a handout, go in the same entry. */
  var top = C.journal[0];
  if (text && top && top.day === dayNow() && top.text.length + text.length < JOURNAL_TEXT) top.text = top.text.trim() + (top.text.trim() ? '\n\n' : '') + text;
  else { top = { uid: newUid(), day: dayNow(), text: text || '' }; C.journal.unshift(top); }
  journalOpen = top.uid;
  persist();
  renderJournal(true);
  return true;
}
/* force: even while someone is typing in it. */
function renderJournal(force) {
  var host = $('journalList');
  if (!force && host.contains(document.activeElement)) return;
  host.innerHTML = '';
  $('journalCount').textContent = C.journal.length ? '(' + C.journal.length + ')' : '';
  C.journal.forEach(function (x) {
    var li = el('li', 'item shop lib-card'), head = el('button', 'i-head'), first = el('span', 'i-desc', firstWords(x.text)), open = journalOpen === x.uid;
    head.type = 'button';
    head.setAttribute('aria-expanded', String(open));
    head.appendChild(el('span', 'i-name', dayText(x.day)));
    head.appendChild(first);
    head.addEventListener('click', function () { journalOpen = open ? '' : x.uid; renderJournal(true); });
    li.appendChild(head);
    if (open) {
      var more = el('div', 'i-more'), a = el('textarea'), lab = el('label', 'field');
      lab.appendChild(el('span', null, 'What happened'));
      a.rows = 7; a.maxLength = JOURNAL_TEXT; a.value = x.text;
      a.placeholder = 'Who you met, what you found, and what you want to do next.';
      a.addEventListener('input', function () { x.text = a.value; first.textContent = firstWords(x.text); clearTimeout(journalTimer); journalTimer = setTimeout(persist, 400); });
      a.addEventListener('blur', persist);
      lab.appendChild(a);
      more.appendChild(lab);
      more.appendChild(libRow(gmSureBtn('Delete', 'Delete the entry for ' + dayText(x.day), function () { C.journal = C.journal.filter(function (o) { return o !== x; }); persist(); renderJournal(true); })));
      li.appendChild(more);
    }
    host.appendChild(li);
  });
}
$('journalAdd').addEventListener('click', function () {
  $('journalFold').open = true;
  if (!addJournal('')) { showNote('journalMsg', 'This journal is full. Delete an old entry to add more.'); return; }
  $('journalList').querySelector('textarea').focus();
});
/* Keeps a handout's words after the session ends. Pictures are too big to keep. */
$('handKeep').addEventListener('click', function () {
  var h = SES.hands.find(function (x) { return x.uid === handFor; });
  if (h) showNote('handSaved', addJournal(h.name + '\n' + h.text) ? 'Added to the journal on your Character page.' + (h.pic ? ' The picture is not kept.' : '') : 'Your journal is full.');
});

/* ---- the GM's ---- */
function noteCard(x) {
  return libCard(x, function () { return dayText(x.day); }, function () { return firstWords(x.read || x.notes); }, function () { return 'b'; }, function (body, redraw, retitle) {
    body.appendChild(libField('Last time (to read out or show)', x.read, 1500, 5, function (v) { x.read = v; retitle(); }));
    if (SES.role === 'gm') body.appendChild(libRow(gmBtn('Show players', 'btn', function () { if (x.read.trim()) showHand({ uid: x.uid, name: 'Last time', text: x.read }, function (t) { showNote('noteMsg', t); }); else showNote('noteMsg', 'Write something to show first.'); })));
    body.appendChild(libField('Private notes (only you see these)', x.notes, JOURNAL_TEXT, 5, function (v) { x.notes = v; retitle(); }));
    body.appendChild(libRow(gmSureBtn('Delete', 'Delete the notes for ' + dayText(x.day), function () { libRemove('notes', x.uid); })));
  });
}
function renderNotes() { libList('noteList', 'noteCount', LIB.notes, noteCard); }
$('noteAdd').addEventListener('click', function () { if (!libAdd('notes', normNote({ day: dayNow() }))) showNote('noteMsg', 'Your journal is full. Delete an old entry to add more.'); });
