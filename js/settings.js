/* The settings menu. */

/* ---- settings menu: add new options here ---- */
var STORE_KEY = 'weaponRoller.settings';
var DEFAULTS = { look: 'fantasy', theme: 'auto', ui: 'auto', dice: 'ivory', sound: true, match1: '#B79CFF', match2: '#FF8FB8', high: null, low: null };
var PALETTE = [
  ['#B79CFF', 'Violet'], ['#FF8FB8', 'Pink'], ['#6FD6FF', 'Sky'], ['#7BE3A8', 'Mint'],
  ['#F2B531', 'Gold'], ['#FF9F5A', 'Orange'], ['#F5F7F8', 'White'], ['#FF5D5D', 'Red'],
  ['#C6E35B', 'Lime'], ['#5FE0D0', 'Aqua'], ['#FFCBA8', 'Peach'], ['#B9C4CB', 'Silver']
];
/* Colours of ordinary dice: [saved id, name, die, number]. Deep colours, so the bright match colours above stand out. */
var DICE_COLORS = [
  ['ivory', 'Ivory', '#F3F6F7', '#14212B'], ['crimson', 'Crimson', '#B8242F', '#FFFFFF'],
  ['ember', 'Ember', '#B34A0E', '#FFFFFF'], ['bronze', 'Bronze', '#8A5F2B', '#FFFFFF'],
  ['emerald', 'Emerald', '#15794B', '#FFFFFF'], ['teal', 'Teal', '#0F7480', '#FFFFFF'],
  ['sapphire', 'Sapphire', '#2A5CD0', '#FFFFFF'], ['amethyst', 'Amethyst', '#7D42C9', '#FFFFFF'],
  ['rose', 'Rose', '#B83275', '#FFFFFF'], ['obsidian', 'Obsidian', '#4A5B68', '#FFFFFF']
];
/* Themes: [saved id, name]. Fantasy is the standard one (DEFAULTS above, and the script at the top of index.html). The original is css/style.css alone; the others are in css/looks.css. Each works in light and dark. */
var LOOKS = [['fantasy', 'Fantasy'], ['boxy', 'Boxy'], ['original', 'Original']];
/* Light or dark. 'auto' follows the device. */
var THEMES = [['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']];
/* Screen layout. 'auto' gives computers the desktop one (deskNow in js/navigation.js). */
var UIS = [['auto', 'Automatic'], ['desktop', 'Desktop'], ['mobile', 'Mobile']];
var S = {};

function validColor(v) { return PALETTE.some(function (p) { return p[0] === v; }); }

function diceColor(id) { return DICE_COLORS.filter(function (d) { return d[0] === id; })[0]; }

function loadSettings() {
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) {}
  S = {
    look: LOOKS.some(function (k) { return k[0] === saved.look; }) ? saved.look : DEFAULTS.look,
    theme: THEMES.some(function (t) { return t[0] === saved.theme; }) ? saved.theme : DEFAULTS.theme,
    ui: UIS.some(function (u) { return u[0] === saved.ui; }) ? saved.ui : DEFAULTS.ui,
    dice: diceColor(saved.dice) ? saved.dice : DEFAULTS.dice,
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

function buildDiceSwatches() {
  var host = $('sw-dice');
  host.innerHTML = '';
  DICE_COLORS.forEach(function (d) {
    var b = el('button', 'sw');
    b.type = 'button';
    b.style.background = d[2];
    b.setAttribute('aria-label', d[1]);
    b.setAttribute('aria-pressed', String(S.dice === d[0]));
    b.addEventListener('click', function () { setSetting('dice', d[0]); });
    host.appendChild(b);
  });
  $('diceName').textContent = diceColor(S.dice)[1];
}

function buildPick(id, key, list) {
  var host = $(id);
  host.innerHTML = '';
  list.forEach(function (t) {
    var b = el('button', null, t[1]);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(S[key] === t[0]));
    b.addEventListener('click', function () { setSetting(key, t[0]); });
    host.appendChild(b);
  });
}

/* The theme-color tags colour the phone's own bar above the app: one for light devices, one for dark. */
var BAR_COLORS = {
  original: { light: '#E7ECEE', dark: '#0E161B' },
  boxy: { light: '#E3E3E0', dark: '#111111' },
  fantasy: { light: '#E2D0A8', dark: '#19110C' }
};
function applyTheme() {
  var r = document.documentElement, bar = BAR_COLORS[S.look];
  if (S.look === 'original') r.removeAttribute('data-look'); else r.setAttribute('data-look', S.look);
  if (S.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.theme);
  document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
    m.content = bar[S.theme] || bar[m.media.indexOf('dark') >= 0 ? 'dark' : 'light'];
  });
}

function renderPreview() {
  var p = $('preview');
  p.innerHTML = '';
  [[4, '', 0], [6, 'max', 0], [1, 'min', 0], [3, 'match', 0], [3, 'match', 0], [5, 'match', 1], [5, 'match', 1]].forEach(function (x) {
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
  var r = document.documentElement, dc = diceColor(S.dice);
  applyTheme();
  r.style.setProperty('--dice', dc[2]);
  r.style.setProperty('--dice-ink', dc[3]);
  r.style.setProperty('--match', S.match1);
  r.style.setProperty('--match-2', S.match2);
  if (S.high) r.style.setProperty('--high', S.high); else r.style.removeProperty('--high');
  if (S.low) r.style.setProperty('--low', S.low); else r.style.removeProperty('--low');
  r.classList.toggle('high-on', !!S.high);
  r.classList.toggle('low-on', !!S.low);
  soundOn = S.sound;
  $('soundSwitch').setAttribute('aria-checked', S.sound ? 'true' : 'false');
  buildPick('lookPick', 'look', LOOKS);
  buildPick('themePick', 'theme', THEMES);
  buildPick('uiPick', 'ui', UIS);
  renderUiNote();
  buildDiceSwatches();
  buildSwatches('match1', 'match1', false);
  buildSwatches('match2', 'match2', false);
  buildSwatches('high', 'high', true);
  buildSwatches('low', 'low', true);
  renderPreview();
}

function renderUiNote() {
  var text = { auto: 'Desktop on a computer with a big enough window, and Mobile on phones and tablets.',
    desktop: 'A side menu, with the dice tray always beside the page you are using.', mobile: 'Tabs at the bottom and swiping between pages.' }[S.ui];
  if (S.ui === 'desktop' && !DESK_FITS.matches) text = 'This screen is too narrow for the Desktop layout, so it shows Mobile until there is more room.';
  $('uiNote').textContent = text;
}
window.addEventListener('resize', renderUiNote);

function setSetting(key, val) {
  /* The buttons are rebuilt, so put the keyboard focus back on the one that was used. */
  var a = document.activeElement, host = a && a.parentNode, at = host && host.id && sheetEl.contains(a) ? [].indexOf.call(host.children, a) : -1;
  S[key] = val;
  saveSettings();
  applySettings();
  if (key === 'ui') route();
  if (at >= 0 && host.children[at]) host.children[at].focus();
}

var sheetEl = $('sheet'), backEl = $('sheetBack'), menuBtn = $('menuBtn'), sheetFrom = menuBtn;
/* The pages inside settings. For a new one, add its tab and panel in index.html and a line here. */
var SET_PAGES = [['setTabLook', 'setLook'], ['setTabLayout', 'setLayout'], ['setTabSound', 'setSound']];
function showSetPage(i) {
  SET_PAGES.forEach(function (p, n) {
    $(p[0]).setAttribute('aria-selected', String(n === i));
    $(p[0]).tabIndex = n === i ? 0 : -1;
    $(p[1]).hidden = n !== i;
  });
}
SET_PAGES.forEach(function (p, i) { $(p[0]).addEventListener('click', function () { showSetPage(i); }); });
$('setTabs').addEventListener('keydown', function (e) {
  var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  var at = SET_PAGES.findIndex(function (p) { return p[0] === e.target.id; });
  if (!step || at < 0) return;
  at = (at + step + SET_PAGES.length) % SET_PAGES.length;
  showSetPage(at);
  $(SET_PAGES[at][0]).focus();
});
function openSheet(e) { showSetPage(0); sheetFrom = e.currentTarget; sheetEl.hidden = false; backEl.hidden = false; $('sheetDone').focus(); }
function closeSheet() { sheetEl.hidden = true; backEl.hidden = true; sheetFrom.focus(); }
menuBtn.addEventListener('click', openSheet);
$('menuSettings').addEventListener('click', openSheet);
$('sheetDone').addEventListener('click', closeSheet);
backEl.addEventListener('click', closeSheet);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheetEl.hidden) closeSheet(); });
$('soundSwitch').addEventListener('click', function () {
  setSetting('sound', !S.sound);
  if (S.sound) { unlockAudio(); playClink(1); }
});
$('resetSettings').addEventListener('click', function () {
  var sound = S.sound, ui = S.ui;
  S = JSON.parse(JSON.stringify(DEFAULTS));
  S.sound = sound;
  S.ui = ui;
  saveSettings();
  applySettings();
});
