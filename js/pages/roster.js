/* The character list. */

/* ---- character roster menu ---- */
var rosterSheet = $('rosterSheet'), rosterBack = $('rosterBack');

function renderRoster() {
  renderMenu();
  renderSession();
  var btn = $('rosterBtn');
  if (btn) btn.textContent = (C.name || 'Unnamed') + ' \u25BE';
  var list = $('rosterList');
  if (!list) return;
  list.innerHTML = '';
  R.order.forEach(function (id) {
    var c = R.chars[id];
    if (!c) return;
    var d = derivedOf(c);
    var li = el('li', 'item roster-row');
    li.style.setProperty('--tone', id === R.current ? 'var(--gold)' : 'var(--line)');
    var pick = el('button', 'roster-pick');
    pick.type = 'button';
    pick.setAttribute('aria-pressed', id === R.current ? 'true' : 'false');
    pick.appendChild(el('span', 'i-name', c.name || 'Unnamed'));
    pick.appendChild(el('span', 'i-meta', (id === R.current ? 'Playing now · ' : '') + 'Level ' + (c.level || 1) + ' · ' + (RACE_BY_ID[c.race] ? RACE_BY_ID[c.race].name + ' · ' : '') + (PCLASS_BY_ID[c.pclass] ? PCLASS_BY_ID[c.pclass].name + ' · ' : '') + 'Health ' + d.health + ' · Energy ' + d.energy));
    pick.addEventListener('click', function () {
      switchChar(id);
      closeRoster();
      if (!$('page-menu').hidden) goTo('character');
    });
    if (c.about.portrait) { li.classList.add('with-pic'); li.appendChild(portraitImg(c, 'roster-pic')); }
    li.appendChild(pick);
    var del = el('button', 'btn ghost', 'Delete');
    del.type = 'button';
    del.addEventListener('click', function () {
      if (del.dataset.armed) { deleteChar(id); return; }
      del.dataset.armed = '1';
      del.textContent = 'Tap again';
      setTimeout(function () { delete del.dataset.armed; del.textContent = 'Delete'; }, 3000);
    });
    li.appendChild(del);
    list.appendChild(li);
  });
}

function afterCharChange() {
  resetTray();
  undoStack = [];
  redoStack = [];
  updateUndoBtn();
  showNote('resMsg', '');
  showNote('featMsg', '');
  showNote('lifeMsg', '');
  showNote('aboutMsg', '');
  ['coinMsg', 'tradeMsg'].forEach(function (id) { showNote(id, ''); });
  clearShopNotes();
  disarmFull();
  renderChar();
  updateOwned();
  updateWeaponBonuses();
  renderBookClasses();
  renderRoster();
}

function switchChar(id) {
  if (!R.chars[id] || id === R.current) return;
  R.current = id;
  C = R.chars[id];
  persist();
  afterCharChange();
}

function deleteChar(id) {
  delete R.chars[id];
  R.order = R.order.filter(function (k) { return k !== id; });
  if (!R.order.length) { var b = blankChar(); R.chars[b.id] = b; R.order.push(b.id); }
  if (R.current === id || !R.chars[R.current]) R.current = R.order[0];
  C = R.chars[R.current];
  persist();
  afterCharChange();
  /* The last character is gone: go back to the main menu to create one. */
  if (!hasCharacter()) { closeRoster(); goTo('menu'); }
}

function openRoster() { renderRoster(); rosterSheet.hidden = false; rosterBack.hidden = false; $('rosterDone').focus(); }
function closeRoster() { rosterSheet.hidden = true; rosterBack.hidden = true; }
$('rosterBtn').addEventListener('click', openRoster);
$('rosterDone').addEventListener('click', closeRoster);
rosterBack.addEventListener('click', closeRoster);
$('rosterNew').addEventListener('click', function () { closeRoster(); openWizard(); });
