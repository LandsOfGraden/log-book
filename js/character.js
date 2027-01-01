/* The characters: loading, checking, saving and switching the data. C is the active character and R holds them all. */

/* Spend (positive) or give back (negative) Energy. */
function changeEnergy(n) {
  C.lost = C.lost || { health: 0, energy: 0 };
  C.lost.energy = Math.max(0, Math.min(maxOf('energy'), Math.min(maxOf('energy'), C.lost.energy || 0) + n));
  persist();
  updateResources();
}

function currentEnergy() { return Math.max(0, maxOf('energy') - ((C.lost && C.lost.energy) || 0)); }

function giveAmmoBack(id) {
  var st = C.bag.find(function (e) { return e.itemId === id; });
  if (st) { if (st.own && st.own === st.qty) st.own++; st.qty = (st.qty || 0) + 1; }
  else C.bag.push({ uid: newUid(), itemId: id, qty: 1 });
  persist();
  renderBagList();
  updateOwned();
  refreshAmmoLabels();
  buildAmmoRow();
}

/* Character state: name, bag and equipped. Each entry is one owned copy of an item. */
var CHAR_KEY = 'weaponRoller.character';
var C = { id: '', ammo: '', pclass: '', level: 1, dodgeFails: 0, lost: { health: 0, energy: 0 }, levelBonus: { health: 0, energy: 0 }, paths: [], race: '', nameLocked: false, name: '', bag: [], equipped: [], stats: {}, skillStats: {}, racial: { health: 0, energy: 0 } };
var R = { current: '', order: [], chars: {}, imported: false };
var ROSTER_KEY = 'weaponRoller.roster', legacyDoc = null;
var charDoc = null, dbReady = false, writing = false, dirty = false, touched = false;
var saveState = (window.claude && window.claude.use) ? 'connecting' : 'local';
var connTimer = null, nameTimer = null;
var STATUS = {
  local: 'Saved on this device only.',
  full: 'This device has no room left, so changes are not being saved. Remove a picture or a character you no longer need.',
  connecting: 'Connecting to your account…',
  slow: 'Can\u2019t reach your account yet. Changes are kept on this device.',
  synced: 'Saved to your account.',
  error: 'Couldn\u2019t save to your account. Changes are kept on this device.'
};

function normChar(d) {
  var out = { id: '', ammo: '', level: 1, dodgeFails: 0, lost: { health: 0, energy: 0 }, levelBonus: { health: 0, energy: 0 }, paths: [], nameLocked: false, name: '', bag: [], equipped: [], stats: {}, skillStats: {}, racial: { health: 0, energy: 0 } };
  if (d && typeof d === 'object' && typeof d.id === 'string') out.id = d.id.slice(0, 40);
  out.race = (d && typeof d === 'object' && RACE_BY_ID[d.race]) ? d.race : '';
  out.pclass = (d && typeof d === 'object' && PCLASS_BY_ID[d.pclass]) ? d.pclass : '';
  out.lifestyle = (d && typeof d === 'object' && LIFE_BY_ID[d.lifestyle]) ? d.lifestyle : '';
  out.innate = out.lifestyle && LIFE_BY_ID[out.lifestyle].innate.indexOf(d.innate) >= 0 ? d.innate : '';
  out.level = (d && typeof d === 'object') ? Math.max(1, clampInt(d.level)) : 1;
  var dl = (d && typeof d === 'object' && d.levelBonus && typeof d.levelBonus === 'object') ? d.levelBonus : {};
  out.levelBonus = { health: Math.min(999, Math.max(0, Math.floor(Number(dl.health)) || 0)), energy: Math.min(999, Math.max(0, Math.floor(Number(dl.energy)) || 0)) };
  out.ammo = (d && typeof d === 'object' && typeof d.ammo === 'string') ? d.ammo.slice(0, 60) : '';
  out.dodgeFails = (d && typeof d === 'object') ? Math.min(2, clampInt(d.dodgeFails)) : 0;
  out.coins = normCoins(d && d.coins);
  out.trades = normTrades(d && d.trades);
  out.wounds = normWounds(d && d.wounds);
  out.turn = normTurn(d && d.turn);
  out.perf = normPerf(d && d.perf);
  out.about = normAbout(d && d.about);
  out.fatigue = clampFatigue(d && d.fatigue);
  out.conds = normConds(d && d.conds);
  out.journal = normJournal(d && d.journal);
  out.favs = normFavs(d && d.favs);
  /* Spirit pool points spent this round, and the die a Tome is carrying over. */
  out.spiritUsed = clampInt(d && d.spiritUsed);
  out.tomeDie = Math.min(8, clampInt(d && d.tomeDie));
  /* Limited features already used, by feature id. */
  out.used = {};
  var du = (d && typeof d === 'object' && d.used && typeof d.used === 'object') ? d.used : {};
  PCLASSES.forEach(function (c) { c.features.forEach(function (f) { if (f.uses && du[f.id] === true) out.used[f.id] = true; }); });
  Object.keys(TECHNIQUES).forEach(function (k) { if (TECHNIQUES[k].uses && du[k] === true) out.used[k] = true; });
  if (out.lifestyle) lifeParts(LIFE_BY_ID[out.lifestyle]).forEach(function (p) { if (p.d.uses && du[p.key] === true) out.used[p.key] = true; });
  out.morale = d && d.morale !== undefined ? clampInt(d.morale) : 1;
  var dx = (d && typeof d === 'object' && d.lost && typeof d.lost === 'object') ? d.lost : {};
  out.lost = { health: Math.min(9999, Math.max(0, Math.floor(Number(dx.health)) || 0)), energy: Math.min(9999, Math.max(0, Math.floor(Number(dx.energy)) || 0)) };
  out.paths = (d && typeof d === 'object' && Array.isArray(d.paths)) ? d.paths.filter(function (x) { return PATHS.some(function (p) { return p.id === x; }); }).slice(0, 98) : [];
  var dr = (d && typeof d === 'object' && d.racial && typeof d.racial === 'object') ? d.racial : {};
  out.racial.health = clampInt(dr.health);
  out.racial.energy = clampInt(dr.energy);
  var ds = (d && typeof d === 'object' && d.stats && typeof d.stats === 'object') ? d.stats : {};
  var dk = (d && typeof d === 'object' && d.skillStats && typeof d.skillStats === 'object') ? d.skillStats : {};
  STATS.forEach(function (st) { out.stats[st.id] = clampInt(ds[st.id]); });
  SKILLS.forEach(function (sk) { if (sk.stats.length > 1 && sk.stats.indexOf(dk[sk.id]) >= 0) out.skillStats[sk.id] = dk[sk.id]; });
  if (!d || typeof d !== 'object') return out;
  if (typeof d.name === 'string') out.name = d.name.slice(0, 40);
  out.nameLocked = d.nameLocked === true || (d.nameLocked === undefined && !!out.name);
  ['bag', 'equipped'].forEach(function (k) {
    if (!Array.isArray(d[k])) return;
    d[k].forEach(function (e) {
      if (e && typeof e.uid === 'string' && typeof e.itemId === 'string') {
        var ent = { uid: e.uid, itemId: e.itemId };
        if (itemOf(e.itemId).kind === 'ammo') {
          if (k === 'equipped') return;
          var q = typeof e.qty === 'number' ? Math.floor(e.qty) : AMMO_BUNDLE;
          if (!(q > 0)) return;
          ent.qty = Math.min(q, 9999);
        }
        if (normOwn(e.own, ent.qty)) ent.own = normOwn(e.own, ent.qty);
        if (k === 'equipped' && SLOT_IDS.indexOf(e.slot) >= 0 && itemSlots(itemOf(e.itemId)).indexOf(e.slot) >= 0 && !out.equipped.some(function (x) { return x.slot === e.slot; })) ent.slot = e.slot;
        out[k].push(ent);
      }
    });
  });
  /* Items equipped before slots existed get a free slot, or go back to the bag. */
  out.equipped = out.equipped.filter(function (ent) {
    if (ent.slot) return true;
    var free = freeSlotsFor(out, itemOf(ent.itemId));
    if (free.length) { ent.slot = free[0]; return true; }
    out.bag.push(ent);
    return false;
  });
  return out;
}

function newCid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

function blankChar() { var c = normChar(null); c.id = newCid(); return c; }

function isPristine(c) {
  return !c.name && !c.race && !c.pclass && !c.lifestyle && (c.level || 1) === 1 && !c.bag.length && !c.equipped.length && !wealthOf(c) &&
    STATS.every(function (st) { return !c.stats[st.id]; }) && !c.racial.health && !c.racial.energy;
}

/* The roster holds every character. C always points at the active one. */
function normRoster(d) {
  var out = { current: '', order: [], chars: {}, imported: false };
  if (d && typeof d === 'object' && d.chars && typeof d.chars === 'object') {
    Object.keys(d.chars).forEach(function (k) {
      var c = normChar(d.chars[k]);
      c.id = k;
      out.chars[k] = c;
    });
    out.imported = d.imported === true;
    if (Array.isArray(d.order)) d.order.forEach(function (k) { if (out.chars[k] && out.order.indexOf(k) < 0) out.order.push(k); });
    Object.keys(out.chars).forEach(function (k) { if (out.order.indexOf(k) < 0) out.order.push(k); });
    if (typeof d.current === 'string' && out.chars[d.current]) out.current = d.current;
  }
  if (!out.order.length) { var c0 = blankChar(); out.chars[c0.id] = c0; out.order.push(c0.id); }
  if (!out.current) out.current = out.order[0];
  return out;
}

function useRoster(r) { R = r; C = R.chars[R.current]; }

function loadLocalChar() {
  var parsed = null;
  try { parsed = JSON.parse(localStorage.getItem(ROSTER_KEY) || 'null'); } catch (e) {}
  if (parsed && typeof parsed === 'object') { useRoster(normRoster(parsed)); return; }
  /* Move a character saved before the roster existed into it. */
  var legacy = null;
  try { legacy = JSON.parse(localStorage.getItem(CHAR_KEY) || 'null'); } catch (e) {}
  var r = normRoster(null);
  if (legacy && typeof legacy === 'object') {
    var c = normChar(legacy);
    c.id = r.current;
    r.chars[c.id] = c;
    r.imported = true;
  }
  useRoster(r);
}

function renderStatus() {
  var s = $('saveStatus');
  if (s) s.textContent = STATUS[saveState] || '';
}

function flush() {
  if (writing) { dirty = true; return; }
  writing = true;
  dirty = false;
  var data = JSON.parse(JSON.stringify(R));
  charDoc.set(data).then(function () {
    saveState = 'synced';
  }, function () {
    saveState = 'error';
  }).then(function () {
    writing = false;
    if (dirty) flush(); else renderStatus();
  });
}

function persist() {
  R.chars[C.id] = C;
  try {
    localStorage.setItem(ROSTER_KEY, JSON.stringify(R));
    if (saveState === 'full') saveState = 'local';
  } catch (e) { if (saveState === 'local') saveState = 'full'; }
  if (!dbReady) touched = true;
  if (charDoc && dbReady) flush(); else renderStatus();
  sesTouched();
}

/* A character saved to the account before the roster existed becomes one of the roster's characters. */
function importLegacy() {
  if (!legacyDoc || R.imported) return;
  legacyDoc.get().then(function (s) {
    R.imported = true;
    if (s.exists) {
      var c = normChar(s.data());
      c.id = newCid();
      if (R.order.length === 1 && isPristine(R.chars[R.order[0]])) {
        delete R.chars[R.order[0]];
        R.order = [];
      }
      R.chars[c.id] = c;
      R.order.push(c.id);
      if (!R.chars[R.current]) R.current = c.id;
      useRoster(R);
    }
    persist();
    renderChar();
    updateOwned();
    renderRoster();
  }).catch(function () {});
}

function onCharSnap(snap) {
  var real = !snap.metadata.fromCache;
  if (real) {
    clearTimeout(connTimer);
    dbReady = true;
    if (saveState !== 'error') saveState = 'synced';
  }
  if (writing || dirty) { renderStatus(); return; }
  if (touched) {
    if (real) { touched = false; flush(); if (!snap.exists) importLegacy(); }
  } else if (snap.exists) {
    useRoster(normRoster(snap.data()));
    try { localStorage.setItem(ROSTER_KEY, JSON.stringify(R)); } catch (e) {}
    renderChar();
    updateOwned();
    renderRoster();
  } else if (real) {
    importLegacy();
  }
  renderStatus();
}

function initCharacter() {
  loadLocalChar();
  buildSheet();
  buildFilters();
  buildItems();
  renderChar();
  renderRoster();
  renderStatus();
  if (!(window.claude && window.claude.use)) return;
  connTimer = setTimeout(function () {
    if (!dbReady) { saveState = 'slow'; renderStatus(); }
  }, 10000);
  Promise.all([window.claude.use('user'), window.claude.use('db')]).then(function (r) {
    var user = r[0], db = r[1];
    if (!user || !db) { saveState = 'local'; clearTimeout(connTimer); renderStatus(); return; }
    return user.id().then(function (id) {
      if (!id) { saveState = 'local'; clearTimeout(connTimer); renderStatus(); return; }
      legacyDoc = db.doc('data/users/' + id + '/character');
      charDoc = db.doc('data/users/' + id + '/roster');
      charDoc.onSnapshot(onCharSnap, function () {
        saveState = 'error';
        renderStatus();
      });
    });
  }).catch(function () {
    saveState = 'local';
    clearTimeout(connTimer);
    renderStatus();
  });
}

function hasCharacter() { return R.order.some(function (id) { return R.chars[id] && !isPristine(R.chars[id]); }); }

/* Ammo stacks: one bag entry per ammo type with a quantity. */
function addToBag(it) {
  if (it.kind === 'ammo') {
    var st = C.bag.find(function (e) { return e.itemId === it.id; });
    if (st) { st.qty = Math.min(9999, (st.qty || 0) + AMMO_BUNDLE); return; }
    C.bag.push({ uid: newUid(), itemId: it.id, qty: AMMO_BUNDLE });
    return;
  }
  C.bag.push({ uid: newUid(), itemId: it.id });
}
