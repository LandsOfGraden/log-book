/* The settings menu. */

/* ---- settings menu: add new options here ---- */
var STORE_KEY = 'weaponRoller.settings';
var DEFAULTS = { sound: true, match1: '#B79CFF', match2: '#FF8FB8', high: null, low: null };
var PALETTE = [
  ['#B79CFF', 'Violet'], ['#FF8FB8', 'Pink'], ['#6FD6FF', 'Sky'], ['#7BE3A8', 'Mint'],
  ['#F2B531', 'Gold'], ['#FF9F5A', 'Orange'], ['#F5F7F8', 'White'], ['#FF5D5D', 'Red']
];
var S = {};

function validColor(v) { return PALETTE.some(function (p) { return p[0] === v; }); }

function loadSettings() {
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) {}
  S = {
    sound: saved.sound !== false,
    match1: validColor(saved.match1) ? saved.match1 : DEFAULTS.match1,
    match2: validColor(saved.match2) ? saved.match2 : DEFAULTS.match2,
    high: validColor(saved.high) ? saved.high : null,
    low: validColor(saved.low) ? saved.low : null
  };
}

function saveSettings() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {}
}

function buildSwatches(id, key, allowOff) {
  var host = $('sw-' + id);
  host.innerHTML = '';
  if (allowOff) {
    var off = document.createElement('button');
    off.type = 'button';
    off.className = 'sw off';
    off.textContent = 'Off';
    off.setAttribute('aria-label', 'No color change');
    off.setAttribute('aria-pressed', S[key] === null ? 'true' : 'false');
    off.addEventListener('click', function () { setSetting(key, null); });
    host.appendChild(off);
  }
  PALETTE.forEach(function (p) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sw';
    b.style.background = p[0];
    b.setAttribute('aria-label', p[1]);
    b.setAttribute('aria-pressed', S[key] === p[0] ? 'true' : 'false');
    b.addEventListener('click', function () { setSetting(key, p[0]); });
    host.appendChild(b);
  });
}

function renderPreview() {
  var p = $('preview');
  p.innerHTML = '';
  [[6, 'max', 0], [1, 'min', 0], [3, 'match', 0], [3, 'match', 0], [5, 'match', 1], [5, 'match', 1]].forEach(function (x) {
    var d = dieEl(6, x[1]);
    d.querySelector('.face').textContent = x[0];
    if (x[1] === 'match') {
      d.style.setProperty('--mc', x[2] === 0 ? 'var(--match)' : 'var(--match-2)');
      addSparks(d);
    }
    p.appendChild(d);
  });
}

function applySettings() {
  var r = document.documentElement;
  r.style.setProperty('--match', S.match1);
  r.style.setProperty('--match-2', S.match2);
  if (S.high) r.style.setProperty('--high', S.high); else r.style.removeProperty('--high');
  if (S.low) r.style.setProperty('--low', S.low); else r.style.removeProperty('--low');
  r.classList.toggle('high-on', !!S.high);
  r.classList.toggle('low-on', !!S.low);
  soundOn = S.sound;
  $('soundSwitch').setAttribute('aria-checked', S.sound ? 'true' : 'false');
  buildSwatches('match1', 'match1', false);
  buildSwatches('match2', 'match2', false);
  buildSwatches('high', 'high', true);
  buildSwatches('low', 'low', true);
  renderPreview();
}

function setSetting(key, val) {
  S[key] = val;
  saveSettings();
  applySettings();
}

var sheetEl = $('sheet'), backEl = $('sheetBack'), menuBtn = $('menuBtn');
function openSheet() { sheetEl.hidden = false; backEl.hidden = false; $('sheetDone').focus(); }
function closeSheet() { sheetEl.hidden = true; backEl.hidden = true; menuBtn.focus(); }
menuBtn.addEventListener('click', openSheet);
$('sheetDone').addEventListener('click', closeSheet);
backEl.addEventListener('click', closeSheet);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheetEl.hidden) closeSheet(); });
$('soundSwitch').addEventListener('click', function () {
  setSetting('sound', !S.sound);
  if (S.sound) { unlockAudio(); playClink(1); }
});
$('resetSettings').addEventListener('click', function () {
  S = JSON.parse(JSON.stringify(DEFAULTS));
  saveSettings();
  applySettings();
});
