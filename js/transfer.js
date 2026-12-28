/* Moving characters between devices. */

/* ---- export and import ----
   A file is readable JSON. A code is the same thing in base64, so messaging apps cannot change its quotes or spacing. */
var XFER_APP = 'graden-log-book', XFER_FORMAT = 1, XFER_CODE = 'GRADEN1:';
var xferSheet = $('xferSheet'), xferBack = $('xferBack'), xferSeq = 0;

function realIds() { return R.order.filter(function (id) { return R.chars[id] && !isPristine(R.chars[id]); }); }

function xferMsg(id, text, bad) {
  $(id).textContent = text;
  $(id).classList.toggle('bad', !!bad);
}

/* Codes leave pictures out (noPics), or they would be too long to paste into a message. */
function exportText(noPics) {
  var who = $('xferWho').value, ids = realIds();
  return JSON.stringify({
    app: XFER_APP, format: XFER_FORMAT, version: UPDATES[0].version, exported: new Date().toISOString(),
    characters: ids.filter(function (id) { return who === 'all' || id === who; }).map(function (id) {
      if (!noPics) return R.chars[id];
      var c = normChar(R.chars[id]);
      c.about.portrait = '';
      return c;
    })
  }, null, 2);
}

function toCode(text) { return XFER_CODE + btoa(unescape(encodeURIComponent(JSON.stringify(JSON.parse(text))))); }

/* Downloads text as a file. */
function saveFile(name, text) {
  var url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  var a = el('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
}
function exportFile() {
  var who = $('xferWho').value;
  var base = who === 'all' ? 'graden-characters' : (slug(R.chars[who].name || '') || 'character');
  var name = base + '-' + new Date().toISOString().slice(0, 10) + '.json';
  saveFile(name, exportText());
  xferMsg('xferOutMsg', 'Saving ' + name + '. If no file appears in your downloads, use Copy as code.');
}

function exportCode() {
  var box = $('xferCode');
  var pics = /"portrait": "data/.test(exportText());
  box.value = toCode(exportText(true));
  box.hidden = false;
  function copied() { xferMsg('xferOutMsg', 'Code copied. Paste it somewhere safe, or send it to your other device.' + (pics ? ' Pictures are left out of codes. Save a file to include them.' : '')); }
  function byHand() {
    box.focus();
    box.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    if (ok) copied(); else xferMsg('xferOutMsg', 'Select all of the code above and copy it.');
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(copied, byHand);
  else byHand();
}

/* Turns a file or code into clean characters, or throws a message for the player. */
function readTransfer(text) {
  var data = null;
  text = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!text) throw new Error('Paste a character code first.');
  try {
    var at = text.indexOf(XFER_CODE);
    if (at >= 0) text = decodeURIComponent(escape(atob(text.slice(at + XFER_CODE.length).replace(/\s+/g, ''))));
    data = JSON.parse(text);
  } catch (e) { throw new Error('That could not be read. Check that you have the whole file or code.'); }
  if (!data || data.app !== XFER_APP || !Array.isArray(data.characters)) throw new Error('That is not a LOG Book character file.');
  if (!(data.format <= XFER_FORMAT)) throw new Error('That was made by a newer version of the app. Update this one first.');
  var seen = {}, plain = {};
  /* Names such as "constructor" exist on every object, so they would pass an id lookup. */
  function safe(v) { return typeof v === 'string' && !(v in plain); }
  var out = data.characters.slice(0, 100).filter(function (d) { return d && typeof d === 'object'; }).map(function (d) {
    ['bag', 'equipped'].forEach(function (k) {
      if (Array.isArray(d[k])) d[k] = d[k].filter(function (e) { return e && safe(e.itemId); });
    });
    if (!safe(d.race)) d.race = '';
    if (!safe(d.pclass)) d.pclass = '';
    var c = normChar(d);
    if (!/^c[a-z0-9]+$/.test(c.id) || !safe(c.id) || seen[c.id]) c.id = newCid();
    seen[c.id] = true;
    return c;
  }).filter(function (c) { return !isPristine(c); });
  if (!out.length) throw new Error('There are no characters in that file.');
  return out;
}

function offerImport(text) {
  var box = $('xferFound'), found;
  box.innerHTML = '';
  box.hidden = true;
  try { found = readTransfer(text); } catch (e) { xferMsg('xferInMsg', e.message, true); return; }
  xferMsg('xferInMsg', 'Found ' + plural(found.length) + ':');
  var clash = 0, ul = el('ul');
  found.forEach(function (c) {
    var here = !!R.chars[c.id];
    if (here) clash++;
    ul.appendChild(el('li', null, (c.name || 'Unnamed') + ' \u00B7 Level ' + c.level +
      (RACE_BY_ID[c.race] ? ' \u00B7 ' + RACE_BY_ID[c.race].name : '') + (PCLASS_BY_ID[c.pclass] ? ' \u00B7 ' + PCLASS_BY_ID[c.pclass].name : '') +
      (here ? ' (already here, level ' + R.chars[c.id].level + ')' : '')));
  });
  box.appendChild(ul);
  if (clash) box.appendChild(el('p', null, 'Replacing overwrites the version on this device and cannot be undone.'));
  var acts = el('div', 'xfer-acts');
  function add(label, ghost, replace) {
    var b = el('button', ghost ? 'btn ghost' : 'btn', label);
    b.type = 'button';
    b.addEventListener('click', function () { doImport(found, replace); });
    acts.appendChild(b);
  }
  if (clash) { add('Keep both', false, false); add('Replace', true, true); }
  else add('Import ' + plural(found.length), false, false);
  box.appendChild(acts);
  box.hidden = false;
  acts.scrollIntoView({ block: 'nearest' });
}

function doImport(found, replace) {
  var before = C, first = '';
  found.forEach(function (c) {
    if (R.chars[c.id] && !replace) c.id = newCid();
    /* A code has no picture, so replacing keeps the one already here. */
    if (R.chars[c.id] && !c.about.portrait) c.about.portrait = R.chars[c.id].about.portrait;
    R.chars[c.id] = c;
    if (R.order.indexOf(c.id) < 0) R.order.push(c.id);
    first = first || c.id;
  });
  /* Clear out untouched blanks, as creating a character does. */
  R.order = R.order.filter(function (k) {
    if (!isPristine(R.chars[k])) return true;
    delete R.chars[k];
    return false;
  });
  if (!R.chars[R.current]) R.current = first;
  C = R.chars[R.current];
  persist();
  var full = saveState === 'full';
  if (C !== before) afterCharChange(); else renderRoster();
  openXfer();
  xferMsg('xferInMsg', 'Imported ' + found.map(function (c) { return c.name || 'Unnamed'; }).join(', ') + (full ? '. This device has no room left, so they will be lost when you close the app. Remove a picture or a character you no longer need.' : '. Tap Done to see your characters.'), full);
}

function openXfer() {
  var ids = realIds(), who = $('xferWho');
  closeRoster();
  xferSeq++;
  who.innerHTML = '';
  if (ids.length > 1) { var all = el('option', null, 'All characters (' + ids.length + ')'); all.value = 'all'; who.appendChild(all); }
  ids.forEach(function (id) { var o = el('option', null, R.chars[id].name || 'Unnamed'); o.value = id; who.appendChild(o); });
  $('xferOut').hidden = !ids.length;
  $('xferCode').hidden = true;
  $('xferCode').value = $('xferPaste').value = $('xferFile').value = '';
  $('xferFound').hidden = true;
  $('xferFound').innerHTML = '';
  xferMsg('xferOutMsg', '');
  xferMsg('xferInMsg', '');
  xferSheet.hidden = false;
  xferBack.hidden = false;
  $('xferDone').focus();
}
function closeXfer() {
  xferSeq++;
  xferSheet.hidden = true;
  xferBack.hidden = true;
  if (hasCharacter()) openRoster();
}

$('menuImport').addEventListener('click', openXfer);
$('rosterXfer').addEventListener('click', openXfer);
$('xferDone').addEventListener('click', closeXfer);
xferBack.addEventListener('click', closeXfer);
$('xferSave').addEventListener('click', exportFile);
$('xferCopy').addEventListener('click', exportCode);
$('xferWho').addEventListener('change', function () { $('xferCode').hidden = true; xferMsg('xferOutMsg', ''); });
$('xferPick').addEventListener('click', function () { $('xferFile').click(); });
$('xferRead').addEventListener('click', function () { offerImport($('xferPaste').value); });
$('xferFile').addEventListener('change', function () {
  var file = this.files && this.files[0], seq = ++xferSeq;
  this.value = '';
  if (!file) return;
  if (file.size > 20000000) { $('xferFound').hidden = true; xferMsg('xferInMsg', 'That file is too big to be a character file.', true); return; }
  var fr = new FileReader();
  fr.onload = function () { if (seq === xferSeq) offerImport(fr.result || '{}'); };
  fr.onerror = function () { if (seq === xferSeq) xferMsg('xferInMsg', 'That file could not be opened.', true); };
  fr.readAsText(file);
});
