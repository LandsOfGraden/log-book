/* What makes a character personal: portrait, height, age and written details.
   Chosen on the last step of creation (js/pages/wizard.js) and shown on the Character page. */

var ABOUT_TEXTS = [
  { id: 'looks', name: 'Appearance', hint: 'Hair, eyes, scars, clothing\u2026' },
  { id: 'nature', name: 'Personality', hint: 'Habits, fears, ideals\u2026' },
  { id: 'story', name: 'Backstory', hint: 'Where they come from and what drives them\u2026' }
];
var ABOUT_TEXT_MAX = 2000;
/* Pictures are shrunk to this many pixels on their longest side, because the device only has a few MB for all characters. */
var PORTRAIT_SIZE = 480, PORTRAIT_MAX = 250000;
/* For characters without a race. Height is in inches. */
var ANY_TALL = [36, 78], ANY_AGES = [18, 100];

function tallOf(raceId) { return RACE_BY_ID[raceId] ? RACE_BY_ID[raceId].tall : ANY_TALL; }
function agesOf(raceId) { return RACE_BY_ID[raceId] ? RACE_BY_ID[raceId].ages : ANY_AGES; }
function heightText(n) { return Math.floor(n / 12) + '\u2032' + (n % 12) + '\u2033 (' + Math.round(n * 2.54) + ' cm)'; }
function ageText(n) { return n + ' years'; }

/* Height and age are 0 until they are chosen. */
function normAbout(d) {
  d = d && typeof d === 'object' ? d : {};
  function whole(v) { v = Math.floor(Number(v)); return v > 0 && v <= 999 ? v : 0; }
  var out = { height: whole(d.height), age: whole(d.age), portrait: '' };
  ABOUT_TEXTS.forEach(function (t) { out[t.id] = typeof d[t.id] === 'string' ? d[t.id].slice(0, ABOUT_TEXT_MAX) : ''; });
  if (typeof d.portrait === 'string' && d.portrait.length <= PORTRAIT_MAX && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(d.portrait)) out.portrait = d.portrait;
  return out;
}

/* Starting slider positions: middle height, and a young adult. */
function fillAbout(a, raceId) {
  var t = tallOf(raceId), g = agesOf(raceId);
  if (!a.height) a.height = Math.round((t[0] + t[1]) / 2);
  if (!a.age) a.age = Math.round(g[0] + (g[1] - g[0]) * 0.15);
  return a;
}

/* Turns any picture the browser can open into a small JPEG. This also leaves out the photo's location data. */
function shrinkPicture(file, done, fail) {
  var url = URL.createObjectURL(file), img = new Image();
  img.onload = function () {
    var out = '';
    try {
      var k = Math.min(1, PORTRAIT_SIZE / Math.max(img.naturalWidth, img.naturalHeight));
      var cv = el('canvas'), g = cv.getContext('2d');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k));
      cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      g.fillStyle = '#D9DEE0';
      g.fillRect(0, 0, cv.width, cv.height);
      g.drawImage(img, 0, 0, cv.width, cv.height);
      out = normAbout({ portrait: cv.toDataURL('image/jpeg', 0.82) }).portrait;
    } catch (e) {}
    URL.revokeObjectURL(url);
    if (out) done(out); else fail();
  };
  img.onerror = function () { URL.revokeObjectURL(url); fail(); };
  img.src = url;
}

function portraitImg(c, cls) {
  var i = el('img', cls);
  i.src = c.about.portrait;
  i.alt = 'Portrait of ' + (c.name || 'your character');
  return i;
}

function aboutSlider(label, a, key, range, text) {
  /* A saved value outside the range, such as from an imported character, stays reachable. */
  var lo = Math.min(range[0], a[key]), hi = Math.max(range[1], a[key]);
  var box = el('div', 'slide-field'), top = el('div', 'slide-top'), row = el('div', 'slide-row');
  var name = el('label', null, label), val = el('output', 'slide-val'), inp = el('input');
  inp.type = 'range'; inp.id = 'about-' + key; name.htmlFor = inp.id;
  inp.min = lo; inp.max = hi; inp.step = 1; inp.value = a[key];
  function show() { val.textContent = text(a[key]); inp.setAttribute('aria-valuetext', text(a[key])); }
  inp.addEventListener('input', function () { a[key] = Number(inp.value); show(); });
  function step(sign, d) {
    var b = el('button', 'step', sign);
    b.type = 'button';
    b.setAttribute('aria-label', (d < 0 ? 'Decrease ' : 'Increase ') + label.toLowerCase());
    b.addEventListener('click', function () { a[key] = Math.max(lo, Math.min(hi, a[key] + d)); inp.value = a[key]; show(); });
    return b;
  }
  top.appendChild(name); top.appendChild(val);
  row.appendChild(step('\u2212', -1)); row.appendChild(inp); row.appendChild(step('+', 1));
  box.appendChild(top); box.appendChild(row);
  show();
  return box;
}

function portraitField(d) {
  var box = el('div', 'portrait-field'), frame = el('div', 'portrait-frame'), side = el('div', 'portrait-side');
  var file = el('input'), pick = el('button', 'btn'), drop = el('button', 'btn ghost', 'Remove'), msg = el('p', 'hint');
  file.type = 'file'; file.accept = 'image/*'; file.hidden = true; file.id = 'aboutFile';
  pick.type = 'button'; drop.type = 'button';
  msg.setAttribute('role', 'status');
  function show(text) {
    frame.innerHTML = '';
    if (d.about.portrait) frame.appendChild(portraitImg(d)); else frame.appendChild(el('span', null, 'No picture'));
    pick.textContent = d.about.portrait ? 'Change picture' : 'Upload a picture';
    pick.disabled = !!d.reading;
    drop.hidden = !d.about.portrait;
    msg.textContent = text || 'The picture stays on this device.';
  }
  pick.addEventListener('click', function () { file.click(); });
  drop.addEventListener('click', function () { d.about.portrait = ''; show(); pick.focus(); });
  file.addEventListener('change', function () {
    var f = file.files && file.files[0];
    file.value = '';
    if (!f) return;
    d.reading = true;
    show('Opening your picture\u2026');
    shrinkPicture(f, function (data) { d.reading = false; d.about.portrait = data; show(); },
      function () { d.reading = false; show('That picture could not be opened. Try a JPG or PNG.'); });
  });
  side.appendChild(pick); side.appendChild(drop); side.appendChild(msg);
  box.appendChild(frame); box.appendChild(side); box.appendChild(file);
  show();
  return box;
}

/* The controls. d is a draft with name, race and about. */
function aboutForm(d) {
  var box = el('div', 'about-form');
  fillAbout(d.about, d.race);
  box.appendChild(portraitField(d));
  box.appendChild(aboutSlider('Height', d.about, 'height', tallOf(d.race), heightText));
  box.appendChild(aboutSlider('Age', d.about, 'age', agesOf(d.race), ageText));
  ABOUT_TEXTS.forEach(function (t) {
    var f = el('label', 'field'), a = el('textarea');
    f.appendChild(el('span', null, t.name));
    a.rows = 3; a.maxLength = ABOUT_TEXT_MAX; a.placeholder = t.hint; a.value = d.about[t.id]; a.id = 'about-' + t.id;
    a.addEventListener('input', function () { d.about[t.id] = a.value.slice(0, ABOUT_TEXT_MAX); });
    f.appendChild(a);
    box.appendChild(f);
  });
  return box;
}

/* After saving: if the device had no room, keep everything except the picture. */
function dropPictureIfFull() {
  if (saveState !== 'full' || !C.about.portrait) return;
  C.about.portrait = '';
  persist();
  renderAbout();
  renderRoster();
  showNote('aboutMsg', 'There was no room on this device to save the picture. Everything else was saved.');
}

/* The Character page: the portrait beside the name, and the About section. */
function renderAbout() {
  var a = C.about, small = $('charPortrait'), host = $('aboutBody');
  /* tapping the small picture opens the large one (showPicture) */
  small.innerHTML = '';
  small.hidden = !a.portrait;
  if (a.portrait) small.appendChild(portraitImg(C));
  host.innerHTML = '';
  var facts = [a.height && 'Height ' + heightText(a.height), a.age && 'Age ' + a.age].filter(Boolean).join(' \u00B7 ');
  if (facts) host.appendChild(el('p', 'about-facts', facts));
  ABOUT_TEXTS.forEach(function (t) {
    if (!a[t.id].trim()) return;
    host.appendChild(el('h3', null, t.name));
    host.appendChild(el('p', 'about-text', a[t.id].trim()));
  });
  if (!host.firstChild) host.appendChild(el('p', 'hint', a.portrait ? 'Add height, age and personal details.' : 'Add a picture, height, age and personal details.'));
}
function showPicture() {
  $('picPopName').textContent = C.name || 'Your character';
  $('picPopImg').innerHTML = '';
  $('picPopImg').appendChild(portraitImg(C));
  $('picPop').hidden = false;
  $('picBack').hidden = false;
  $('picPopClose').focus();
}
function hidePicture() { $('picPop').hidden = true; $('picBack').hidden = true; $('charPortrait').focus(); }
$('charPortrait').addEventListener('click', showPicture);
$('picPopClose').addEventListener('click', hidePicture);
$('picBack').addEventListener('click', hidePicture);
$('picPopImg').addEventListener('click', hidePicture);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('picPop').hidden) hidePicture(); });
$('aboutEdit').addEventListener('click', function () { openAbout(); });
