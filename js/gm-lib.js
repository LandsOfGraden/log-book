/* The GM's saved work: the compendium here, shops in js/gm-shops.js and plans in js/gm-plans.js.
   It is kept in LIB, saved on this device apart from the fight (GM), and never sent to players except an open shop's stock. */

var LIB_KEY = 'weaponRoller.world', LIB_APP = 'graden-gm', LIB_FORMAT = 4, SCENES_ON = 12;
var ITEM_CATS = [['weapon', 'Weapons'], ['implement', 'Implements'], ['instrument', 'Instruments'], ['armour', 'Armour'], ['shield', 'Shields'], ['ammo', 'Ammo'], ['tool', 'Tools'], ['regional', 'Regional items'], ['pack', 'Packs']];
var LIB_MAX = { foes: 300, scenes: 300, shops: 60, world: 500, tales: 200, hexes: 8000, maps: 100, hands: 30, notes: 100 };
/* foes: enemies and NPCs. scenes: narrative encounters. tales: adventures, and one-offs when one is true. maps, hexes and map: js/gm-maps.js and js/gm-map.js. */
var LIB = { foes: [], scenes: [], shops: [], world: [], tales: [], hexes: [], maps: [], map: null, hands: [], notes: [] };
var libOpen = {}; /* the uids of the cards that are open */
var libTimer = 0;

/* ---- checking and saving ---- */
/* Checks a list that was saved or loaded from a file, dropping anything broken. */
function normList(list, max, fn) { return (Array.isArray(list) ? list : []).filter(function (d) { return d && typeof d === 'object'; }).map(fn).filter(Boolean).slice(0, max); }
function libUid(d) { return typeof d.uid === 'string' && /^[\w-]{1,40}$/.test(d.uid) ? d.uid : newUid(); }
function normSide(s) { return s === 'neutral' || s === 'ally' ? s : 'enemy'; }
function normCreature(d) {
  var x = { uid: libUid(d), name: gmText(d.name, 30), side: normSide(d.side), note: gmText(d.note, 1000), gives: normGives(d.gives) };
  GM_FIELDS.forEach(function (k) { x[k[0]] = gmInt(d[k[0]], k[2], k[3], k[0] === 'crit' ? ENEMY_CRIT : k[0] === 'die' ? 6 : Math.max(k[2], 1)); });
  return x;
}
function normScene(d) {
  return { uid: libUid(d), name: gmText(d.name, 60), read: gmText(d.read, 1500), notes: gmText(d.notes, 4000), foes: normFoes(d.foes),
           fight: d.fight === true, level: ENEMY_BASE[d.level] ? Number(d.level) : 1, players: gmInt(d.players, 1, 8, 4),
           ground: gmText(d.ground, 1000), tactics: gmText(d.tactics, 1000), ending: gmText(d.ending, 1000), reward: gmText(d.reward, 500) };
}
/* Who is in an encounter. late: they are reinforcements, held back until the GM brings them in. */
function normFoes(list) { return normList(list, 20, function (f) { return { id: gmText(f.id, 40), n: gmInt(f.n, 1, 20, 1), late: f.late === true }; }); }
/* An encounter running now. from: the one in the compendium it came from. */
function normRunning(d) { return { uid: libUid(d), from: gmText(d.from, 40), name: gmText(d.name, 60), read: gmText(d.read, 1500), notes: gmText(d.notes, 9000), shown: d.shown === true, late: normFoes(d.late) }; }
function normLib(d) {
  d = d && typeof d === 'object' ? d : {};
  return mapsCheck({ foes: normList(d.foes, LIB_MAX.foes, normCreature), scenes: normList(d.scenes, LIB_MAX.scenes, normScene), shops: normList(d.shops, LIB_MAX.shops, normShop),
           world: normList(d.world, LIB_MAX.world, normPlace), tales: normList(d.tales, LIB_MAX.tales, normTale), hands: normList(d.hands, LIB_MAX.hands, normHand), notes: normList(d.notes, LIB_MAX.notes, normNote),
           hexes: normList(d.hexes, LIB_MAX.hexes, normHex).filter(hexUsed), maps: normList(d.maps, LIB_MAX.maps, normOneMap), map: normMap(d.map) }, d.map);
}
function loadLib() {
  var d = null;
  try { d = JSON.parse(localStorage.getItem(LIB_KEY)); } catch (e) {}
  LIB = normLib(d);
}
/* Call after every change. An open shop is sent a moment later, so typing does not send every letter. */
function libSave() {
  var ok = true;
  try { localStorage.setItem(LIB_KEY, JSON.stringify(LIB)); } catch (e) { ok = false; }
  $('libStatus').textContent = ok ? 'Saved on this device.' : 'This device is out of space, so your last changes were not saved. Save a backup file and remove something.';
  clearTimeout(libTimer);
  libTimer = setTimeout(sesPublish, 400);
}
function libFind(kind, uid) { return LIB[kind].find(function (x) { return x.uid === uid; }) || null; }
/* Adds something new at the top of its list, opened. False when the list is full. */
function libAdd(kind, x) {
  if (LIB[kind].length >= LIB_MAX[kind]) return false;
  LIB[kind].unshift(x);
  libOpen[x.uid] = true;
  libSave();
  renderLib();
  return true;
}
function libRemove(kind, uid) { LIB[kind] = LIB[kind].filter(function (x) { return x.uid !== uid; }); libSave(); renderLib(); }

/* ---- fields and cards, shared by the compendium, shops and plans. Typing saves at once and does not redraw. ---- */
function libField(label, value, max, area, onSet) {
  var lab = el('label', 'field'), i = el(area ? 'textarea' : 'input');
  lab.appendChild(el('span', null, label));
  if (area) i.rows = area; else { i.type = 'text'; i.autocomplete = 'off'; }
  i.maxLength = max;
  i.value = value;
  i.addEventListener('input', function () { onSet(i.value); libSave(); });
  lab.appendChild(i);
  return lab;
}
function libSelect(label, rows, value, onPick) {
  var lab = el('label', 'field'), s = el('select');
  lab.appendChild(el('span', null, label));
  rows.forEach(function (r) { var o = el('option', null, r[1]); o.value = r[0]; s.appendChild(o); });
  s.value = value;
  s.addEventListener('change', function () { onPick(s.value); });
  lab.appendChild(s);
  return lab;
}
function libRow() { var row = el('div', 'gm-row'); Array.prototype.forEach.call(arguments, function (b) { if (b) row.appendChild(b); }); return row; }
function libNote() { var p = el('p', 'note'); p.hidden = true; p.setAttribute('role', 'status'); p.say = function (t) { p.textContent = t; p.hidden = !t; }; return p; }
/* A card that opens when tapped. title and sub are functions, read again as things change. build(body, redraw, retitle) fills it when it is open. */
function libCard(x, title, sub, tone, build) {
  var li = el('li', 'item shop lib-card'), head = el('button', 'i-head'), name = el('span', 'i-name'), desc = el('span', 'i-desc'), body = el('div', 'i-more');
  head.type = 'button';
  head.appendChild(name);
  head.appendChild(desc);
  function retitle() { name.textContent = title(); desc.textContent = sub(); li.style.setProperty('--tone', 'var(--' + tone() + ')'); }
  function redraw() { body.innerHTML = ''; if (libOpen[x.uid]) build(body, redraw, retitle); body.hidden = !libOpen[x.uid]; head.setAttribute('aria-expanded', String(!!libOpen[x.uid])); retitle(); }
  head.addEventListener('click', function () { if (libOpen[x.uid]) delete libOpen[x.uid]; else libOpen[x.uid] = true; redraw(); });
  li.appendChild(head);
  li.appendChild(body);
  redraw();
  return li;
}
function libList(id, countId, list, card) {
  var host = $(id);
  host.innerHTML = '';
  list.forEach(function (x) { host.appendChild(card(x)); });
  if (countId) $(countId).textContent = list.length ? String(list.length) : '';
}
/* A box that finds items as you type and offers the closest few. Used for shop stock and for giving items. */
function itemFinder(label, onPick) {
  var box = el('div', 'finder'), found = el('div', 'filters'), lab = el('label', 'field'), i = el('input');
  lab.appendChild(el('span', null, label));
  i.type = 'text'; i.autocomplete = 'off'; i.maxLength = 40; i.placeholder = 'Such as rare longsword';
  lab.appendChild(i);
  box.appendChild(lab);
  box.appendChild(found);
  i.addEventListener('input', function () {
    found.innerHTML = '';
    if (!plainText(i.value)) return;
    var hits = searchItems(i.value, ITEMS).slice(0, 6), tier = typedRarity(i.value);
    hits.forEach(function (base) {
      var it = tiersOf(base).length ? inRarity(base, tier) : base;
      found.appendChild(gmBtn('+ ' + it.name, 'chip', function () { i.value = ''; found.innerHTML = ''; onPick(it); i.focus(); }));
    });
    if (!hits.length) found.appendChild(el('span', 'hint', 'No items match.'));
  });
  return box;
}

/* ---- enemies and NPCs ---- */
/* Starts again at Nothing, so the next enemy does not get it by mistake. */
function gmNewClear() { gmNew.gives = ''; $('gmGives').innerHTML = ''; $('gmGives').appendChild(givesPicker(gmNew, function () {})); }
gmNewClear();
function gmAddToFight(noteId, x, count) {
  var added = gmAddFoes(x, count);
  gmChanged();
  var text = added < count ? 'The fight is full at ' + GM_LIMIT + '. Remove someone to add more.' : 'Added ' + gmSideCount(added, x.side) + ' to the fight.';
  if (typeof noteId === 'string') showNote(noteId, text); else noteId.say(text);
}
function foeCard(x) {
  function sub() { return (x.side === 'enemy' ? 'Enemy' : x.side === 'ally' ? 'Allied NPC' : 'Neutral NPC') + ' \u00B7 AT ' + x.at + ' \u00B7 ' + x.max + ' Health \u00B7 d20' + plus('', x.hit) + ' \u00B7 ' + gmDice(x) + plus('', x.dmg) + (x.gives ? ' \u00B7 gives ' + givesText(x.gives) : ''); }
  return libCard(x, function () { return x.name || 'Unnamed'; }, sub, function () { return gmTone(x.side); }, function (body, redraw, retitle) {
    var many = gmNumber('1', 'How many ' + x.name), note = libNote();
    body.appendChild(libRow(many, gmBtn('Add to the fight', 'btn', function () { gmAddToFight(note, Object.assign({}, x, { name: x.name || 'Unnamed' }), gmInt(many.value, 1, 20, 1)); })));
    body.appendChild(note);
    body.appendChild(libField('Name', x.name, 30, 0, function (v) { x.name = v; retitle(); }));
    var sides = el('div', 'theme-pick');
    sides.setAttribute('role', 'group');
    sides.setAttribute('aria-label', 'Side');
    GM_SIDES.forEach(function (s) {
      var b = gmBtn(s[1], null, function () { x.side = s[0]; libSave(); redraw(); });
      b.setAttribute('aria-pressed', String(s[0] === x.side));
      sides.appendChild(b);
    });
    body.appendChild(sides);
    var grid = el('div', 'gm-edit');
    GM_FIELDS.forEach(function (k) {
      var lab = el('label', null, k[1]), i = gmNumber(x[k[0]], k[1]);
      i.addEventListener('change', function () { x[k[0]] = gmInt(i.value, k[2], k[3], x[k[0]]); i.value = x[k[0]]; libSave(); retitle(); });
      lab.appendChild(i);
      grid.appendChild(lab);
    });
    body.appendChild(grid);
    body.appendChild(givesPicker(x, function () { libSave(); retitle(); }));
    body.appendChild(libField('Notes (only you see these)', x.note, 1000, 3, function (v) { x.note = v; }));
    body.appendChild(libRow(gmBtn('Copy', 'btn ghost', function () { libAdd('foes', normCreature(Object.assign({}, x, { uid: '', name: (x.name + ' copy').slice(0, 30) }))); }), gmSureBtn('Delete', 'Delete ' + x.name, function () { libRemove('foes', x.uid); })));
  });
}
function renderFoes() {
  var q = plainText($('libSearch').value), list = LIB.foes.filter(function (x) { return plainText(x.name + ' ' + x.note).indexOf(q) >= 0; });
  $('libSearchBox').hidden = LIB.foes.length < 6 && !q;
  libList('libFoes', '', list, foeCard);
  $('libFoeCount').textContent = LIB.foes.length || '';
  $('libFoeEmpty').hidden = list.length > 0;
  $('libFoeEmpty').textContent = LIB.foes.length ? 'Nothing here matches.' : 'Nothing saved yet. Describe an enemy or NPC above, then tap Save to compendium.';
}

/* ---- narrative encounters ---- */
function sceneCard(x) {
  function sub() { var n = x.foes.reduce(function (s, f) { return s + f.n; }, 0); return (x.read || x.notes || 'Nothing written yet').slice(0, 90) + (n ? ' \u00B7 ' + n + (n === 1 ? ' creature' : ' creatures') : ''); }
  return libCard(x, function () { return x.name || 'Untitled encounter'; }, sub, function () { return 'b'; }, function (body, redraw, retitle) {
    body.appendChild(libRow(gmBtn('Start this encounter', 'btn', function () { startScene(x); })));
    body.appendChild(libField('Title (players can see this)', x.name, 60, 0, function (v) { x.name = v; retitle(); }));
    body.appendChild(libField('What players see', x.read, 1500, 4, function (v) { x.read = v; retitle(); }));
    body.appendChild(libField('Your notes (only you see these)', x.notes, 4000, 4, function (v) { x.notes = v; retitle(); }));
    x.foes.forEach(function (f) {
      var c = libFind('foes', f.id), row = el('div', 'gm-row lib-line'), n = gmNumber(f.n, 'How many');
      row.appendChild(el('span', 'i-name', c ? c.name || 'Unnamed' : 'Deleted from the compendium'));
      n.addEventListener('change', function () { f.n = gmInt(n.value, 1, 20, f.n); n.value = f.n; libSave(); retitle(); });
      row.appendChild(n);
      row.appendChild(gmBtn('Remove', 'btn ghost', function () { x.foes.splice(x.foes.indexOf(f), 1); libSave(); redraw(); }));
      body.appendChild(row);
    });
    var left = LIB.foes.filter(function (c) { return !x.foes.some(function (f) { return f.id === c.uid; }); });
    if (left.length && x.foes.length < 20) body.appendChild(libSelect('Add creatures', [['', 'Choose from your compendium']].concat(left.map(function (c) { return [c.uid, c.name || 'Unnamed']; })), '', function (v) { x.foes.push({ id: v, n: 1 }); libSave(); redraw(); }));
    else if (!LIB.foes.length) body.appendChild(el('p', 'hint', 'Save enemies or NPCs to your compendium to put them in this encounter.'));
    body.appendChild(libRow(x.foes.length ? gmBtn('Make it a combat', 'btn ghost', function () { x.fight = true; libSave(); renderLib(); openCombat(x.uid); }) : null, gmSureBtn('Delete', 'Delete ' + x.name, function () { libRemove('scenes', x.uid); })));
  });
}
/* Adds an encounter's creatures to the fight, and says so if they do not all fit. */
function sceneFoes(list) {
  var missed = 0;
  list.forEach(function (f) { var c = libFind('foes', f.id); if (c) missed += f.n - gmAddFoes(Object.assign({}, c, { name: c.name || 'Unnamed' }), f.n); });
  if (missed) showNote('gmTurnMsg', 'The fight is full at ' + GM_LIMIT + ', so ' + missed + ' could not be added.');
}
/* Puts an encounter on the Roller page, with its creatures added to the fight and any reinforcements waiting. Players see nothing until the GM shows it. */
function startScene(x) {
  closePeek();
  if (GM.scenes.length >= SCENES_ON) GM.scenes.pop();
  GM.scenes.unshift(normRunning({ uid: newUid(), from: x.uid, name: sceneName(x), read: x.read, notes: sceneNotes(x), late: x.foes.filter(function (f) { return f.late && libFind('foes', f.id); }) }));
  showNote('gmTurnMsg', '');
  sceneFoes(x.foes.filter(function (f) { return !f.late; }));
  gmChanged();
  goTo('gm-roller');
  $('gmScenes').scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
}
/* Those running now, on the Roller page. One at a time is shown to players. */
function renderScenes() {
  libList('gmScenes', 'gmSceneCount', GM.scenes, function (s) {
    var li = el('li', 'item gm-card' + (s.shown ? ' now' : ''));
    li.style.setProperty('--tone', 'var(--b)');
    li.appendChild(el('span', 'i-name', s.name));
    if (s.read) li.appendChild(el('p', 'scene-text', s.read));
    if (s.notes) { li.appendChild(el('div', 'res-label', 'Your notes')); li.appendChild(el('p', 'scene-text quiet', s.notes)); }
    if (s.late.length) li.appendChild(libRow(gmBtn('Bring in reinforcements: ' + combatFoes({ foes: s.late.map(function (f) { return { id: f.id, n: f.n }; }) }), 'btn ghost', function () { sceneFoes(s.late); s.late = []; gmChanged(); })));
    li.appendChild(libRow(SES.role === 'gm' ? gmBtn(s.shown ? 'Hide from players' : 'Show players', s.shown ? 'btn ghost' : 'btn', function () {
      var on = !s.shown;
      GM.scenes.forEach(function (o) { o.shown = false; });
      s.shown = on;
      gmChanged();
    }) : null, gmBtn('Finish', 'btn ghost', function () { GM.scenes = GM.scenes.filter(function (o) { return o !== s; }); gmChanged(); }, 'Finish ' + s.name)));
    return li;
  });
  $('gmSceneEmpty').hidden = GM.scenes.length > 0;
}

/* ---- drawing ---- */
function renderLib() {
  renderFoes();
  libList('libScenes', 'libSceneCount', LIB.scenes.filter(function (s) { return !s.fight; }), sceneCard);
  renderHands();
  renderNotes();
  renderShops();
  renderPlans();
  peekCheck();
}
/* Called when a GM page is opened. */
function renderGmPages() { renderGM(); renderLib(); }

$('libSearch').addEventListener('input', renderFoes);
$('libAddFoe').addEventListener('click', function () {
  var x = normCreature(gmFormFoe($('gmFoeName').value.trim()));
  $('libSearch').value = '';
  showNote('gmFoeMsg', libAdd('foes', x) ? 'Saved ' + x.name + ' to your compendium.' : 'Your compendium is full.');
  $('gmFoeName').value = '';
  gmNewClear();
});
$('libAddScene').addEventListener('click', function () { libAdd('scenes', normScene({})); });

/* ---- backup file ---- */
$('libSaveFile').addEventListener('click', function () {
  var name = 'graden-gm-' + new Date().toISOString().slice(0, 10) + '.json';
  saveFile(name, JSON.stringify({ app: LIB_APP, format: LIB_FORMAT, version: UPDATES[0].version, exported: new Date().toISOString(), library: LIB }, null, 2));
  showNote('libFileMsg', 'Saving ' + name + '. Check your downloads.');
});
$('libPickFile').addEventListener('click', function () { $('libFile').click(); });
$('libFile').addEventListener('change', function () {
  var file = this.files[0], box = this;
  if (!file) return;
  file.text().then(function (text) { showNote('libFileMsg', libRead(text)); }, function () { showNote('libFileMsg', 'That file could not be read.'); }).then(function () { box.value = ''; });
});
/* Adds what is in a backup to what is here. Entries already here are replaced by the file's copy, and nothing else is removed. */
function libRead(text) {
  var d = null, fresh = 0, same = 0;
  try { d = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch (e) {}
  if (!d || d.app !== LIB_APP || !d.library) return 'That is not a GM backup file.';
  if (!(d.format <= LIB_FORMAT)) return 'That was made by a newer version of the app. Update this one first.';
  var got = normLib(d.library);
  if (!LIB.world.length) LIB.map = got.map; else if (!d.library.maps) got.maps = []; /* from before there were several, so keep how the first map is set up here */
  Object.keys(LIB_MAX).forEach(function (kind) {
    got[kind].forEach(function (x) {
      var i = LIB[kind].findIndex(function (y) { return y.uid === x.uid; });
      if (i >= 0) { LIB[kind][i] = x; same++; } else if (LIB[kind].length < LIB_MAX[kind]) { LIB[kind].push(x); fresh++; }
    });
  });
  mapsCheck(LIB);
  mapNow = null;
  libSave();
  renderLib();
  return 'Loaded: ' + fresh + ' added and ' + same + ' replaced.';
}
