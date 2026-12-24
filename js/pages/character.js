/* The Character page. */

function renderRaceLine() {
  var host = $('raceLine'), r = RACE_BY_ID[C.race], pc = PCLASS_BY_ID[C.pclass];
  if (!host) return;
  host.hidden = !r && !pc;
  host.innerHTML = '';
  if (!r && !pc) return;
  var d = el('details', 'guide');
  d.appendChild(el('summary', null, [r && r.name, pc && pc.name, lifeOf(C) && lifeOf(C).name, r && r.feature].filter(Boolean).join(' \u00B7 ')));
  var box = el('div', 'race-detail');
  function line(k, v) { var p = el('p', null); p.appendChild(el('strong', null, k + ' ')); p.appendChild(document.createTextNode(v)); box.appendChild(p); }
  if (pc) line('Class:', pc.name + ' (' + pc.role + ') \u2014 ' + pc.text);
  if (r) {
    line('Unique feature:', r.feature + ' \u2014 ' + r.featureText);
    line('Roleplay drawback:', r.drawback + ' \u2014 ' + r.drawbackText);
  }
  d.appendChild(box);
  host.appendChild(d);
}

function gearRow(entry, where) {
  var it = itemOf(entry.itemId);
  var li = el('li', 'item gearrow');
  li.style.setProperty('--tone', it.cls.tone);
  li.appendChild(el('div', 'i-name', it.name + (entry.qty ? ' \u00D7' + entry.qty : '')));
  li.appendChild(el('div', 'i-meta', itemMeta(it)));
  var act = el('div', 'i-actions');
  if (where === 'bag') {
    var drop = el('button', 'btn ghost', 'Drop');
    drop.type = 'button';
    drop.addEventListener('click', function () {
      if (drop.dataset.armed) { dropEntry(entry.uid); return; }
      drop.dataset.armed = '1';
      drop.textContent = 'Tap again to drop';
      setTimeout(function () { delete drop.dataset.armed; drop.textContent = 'Drop'; }, 3000);
    });
    act.appendChild(drop);
    var slots = itemSlots(it), free = freeSlotsFor(C, it);
    if (!slots.length) {
      /* Nothing can hold this item yet. */
    } else if (slots.length === 1) {
      var eq = el('button', 'btn', free.length ? 'Equip' : 'Slot full');
      eq.type = 'button';
      eq.disabled = !free.length;
      eq.addEventListener('click', function () { moveEntry(entry.uid, 'bag', 'equipped', free[0]); });
      act.appendChild(eq);
    } else {
      slots.forEach(function (sl) {
        var b = el('button', 'btn', SLOT_LABEL[sl]);
        b.type = 'button';
        b.disabled = free.indexOf(sl) < 0;
        b.addEventListener('click', function () { moveEntry(entry.uid, 'bag', 'equipped', sl); });
        act.appendChild(b);
      });
    }
    var hands = woundMods(C).hands, injured = (it.category === 'weapon' || it.kind === 'implement') && (hands.mainhand || hands.offhand);
    if (slots.length && !free.length) act.appendChild(el('p', 'slot-note', injured ? 'An injured hand or another item is in the way.' : 'Unequip what is in the way first.'));
  }
  li.appendChild(act);
  return li;
}

/* ---- stats and skills ---- */
var valEls = { stats: {}, racial: {} }, resRefs = {}, skillRefs = {}, popSkill = null, popTrigger = null, bonusEls = [];

function stepper(label, kind, id) {
  var wrap = el('div', 'stepper');
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', label);
  var minus = el('button', 'step', '\u2212');
  minus.type = 'button';
  minus.setAttribute('aria-label', 'Decrease ' + label);
  var val = el('output', 'step-val', '0');
  var plus = el('button', 'step', '+');
  plus.type = 'button';
  plus.setAttribute('aria-label', 'Increase ' + label);
  function bump(d) {
    var cur = C[kind][id] || 0, nx = clampInt(cur + d);
    if (nx === cur) return;
    C[kind][id] = nx;
    val.textContent = nx;
    persist();
    updateWeaponBonuses();
    updateSheetValues();
  }
  minus.addEventListener('click', function () { bump(-1); });
  plus.addEventListener('click', function () { bump(1); });
  wrap.appendChild(minus);
  wrap.appendChild(val);
  wrap.appendChild(plus);
  valEls[kind][id] = val;
  return wrap;
}

/* A skill's value is the score of its stat. Skills with two possible stats remember which one is chosen. */
function skillStatId(sk) {
  var chosen = C.skillStats && C.skillStats[sk.id];
  return sk.stats.indexOf(chosen) >= 0 ? chosen : sk.stats[0];
}

/* Resources and derived numbers at the top of the sheet. */
function buildResources() {
  var host = $('resGrid');
  host.innerHTML = '';
  resRefs = {};
  [
    { id: 'health', name: 'Health', unit: 'HP', racial: true },
    { id: 'energy', name: 'Energy', unit: '', racial: true },
    { id: 'awareness', name: 'Awareness', unit: '' },
    { id: 'movement', name: 'Movement', unit: 'tiles' }
  ].forEach(function (r) {
    var tile = el('div', 'res res-' + r.id);
    tile.appendChild(el('div', 'res-label', r.name));
    var line = el('div', 'res-line');
    var val = el('span', 'res-val', '0');
    line.appendChild(val);
    var mx = null;
    if (r.racial) { mx = el('span', 'res-max', '/ 0'); line.appendChild(mx); }
    if (r.unit) line.appendChild(el('span', 'res-unit', r.unit));
    tile.appendChild(line);
    var f = el('div', 'res-formula', '');
    if (!r.racial) tile.appendChild(f);
    if (r.racial) tile.appendChild(buildAdjust(r));
    resRefs[r.id] = { val: val, max: mx, f: f, tile: tile };
    host.appendChild(tile);
  });
}

/* Damage and healing (or spending and restoring energy) for a pool. */
var ADJ = { health: ['Take damage', 'Heal', 'Full health'], energy: ['Spend energy', 'Restore energy', 'Full energy'] };
function buildAdjust(r) {
  var labels = ADJ[r.id], row = el('div', 'res-adjust');
  var minus = el('button', 'step adj', '\u2212'); minus.type = 'button'; minus.setAttribute('aria-label', labels[0]);
  var amt = el('input', 'adj-amt'); amt.type = 'text'; amt.inputMode = 'numeric'; amt.value = '1'; amt.maxLength = 3;
  amt.setAttribute('aria-label', r.name + ' amount');
  var plus = el('button', 'step adj', '+'); plus.type = 'button'; plus.setAttribute('aria-label', labels[1]);
  function amount() { var n = parseInt(amt.value, 10); return isFinite(n) && n > 0 ? Math.min(n, 999) : 1; }
  function apply(delta) {
    var max = maxOf(r.id);
    C.lost = C.lost || { health: 0, energy: 0 };
    /* A wound can lower the maximum below the damage already taken. */
    var lost = Math.min(max, C.lost[r.id] || 0), next = Math.max(0, lost + delta), wounded = false;
    showNote('resMsg', '');
    if (r.id === 'health' && next >= max && lost < max) {
      if (hasFeature('iron-resolve') && !C.used['iron-resolve']) {
        next = max - 1;
        C.used['iron-resolve'] = true;
        showNote('resMsg', 'Iron Resolve: you steady yourself at 1 HP and take no wound.');
      } else if (C.wounds.length < WOUNDS.length) {
        /* Each wound refills Health, and the damage left over carries on. The last wound leaves you at 0. */
        var msgs = [];
        wounded = true;
        while (next >= max && C.wounds.length < WOUNDS.length) {
          next -= max;
          msgs.push(gainWound());
          max = maxOf('health');
        }
        if (C.wounds.length >= WOUNDS.length) next = max;
        msgs.push(next >= max ? 'You are at 0 HP and unconscious.' : 'Your Health refills' + (next ? ', then ' + next + ' damage carries over' : '') + ': ' + (max - next) + ' / ' + max + ' HP.');
        showNote('resMsg', 'You drop to 0 HP. ' + msgs.join(' '));
      }
    }
    C.lost[r.id] = Math.min(max, next);
    persist();
    if (wounded) { renderChar(); return; }
    updateResources();
    renderFeatures();
  }
  amt.addEventListener('input', function () { amt.value = amt.value.replace(/[^0-9]/g, '').slice(0, 3); });
  amt.addEventListener('focus', function () { amt.select(); });
  minus.addEventListener('click', function () { apply(amount()); });
  plus.addEventListener('click', function () { apply(-amount()); });
  row.appendChild(minus); row.appendChild(amt); row.appendChild(plus);
  if (r.id !== 'health') return row;
  /* Shown while Fortified Stance is active. Other damage, such as poison, still uses the minus button. */
  var both = document.createDocumentFragment();
  halfBtn = el('button', 'btn half-btn', 'Take half (attack)');
  halfBtn.type = 'button';
  halfBtn.hidden = true;
  halfBtn.addEventListener('click', function () { apply(Math.floor(amount() / 2)); });
  both.appendChild(row); both.appendChild(halfBtn);
  return both;
}

function updateResources() {
  var rc = C.racial || {}, now = derivedOf(C), hurt = woundMods(C);
  var a = statOf('agility');
  function put(id, value, formula) {
    var r = resRefs[id];
    if (!r) return;
    if (r.max) {
      var lost = (C.lost && C.lost[id]) || 0, cur = Math.max(0, value - lost);
      r.val.textContent = cur;
      r.max.textContent = '/ ' + value;
      r.tile.classList.toggle('low', value > 0 && cur * 4 <= value);
      r.tile.classList.toggle('empty', cur === 0);
    } else r.val.textContent = value;
    r.f.textContent = formula;
  }
  var lb = C.levelBonus || {}, lh = lb.health || 0, le = lb.energy || 0;
  put('health', now.health, 'Racial ' + (rc.health || 0) + plus('Might', statOf('might')) + plus('Agi', a) + (lh ? ' + Levels ' + lh : ''));
  put('energy', now.energy, 'Racial ' + (rc.energy || 0) + plus('Agi', a) + plus('Spirit', statOf('spirit')) + (le ? ' + Levels ' + le : ''));
  put('awareness', num(now.awareness), 'Half Agi ' + num(halfStat('agility')) + plus('half Wis', halfStat('wisdom')));
  var slowed = hurt.move || hurt.half || hurt.moveMax < 999;
  if (C.turn.stance) put('movement', 0, 'Fortified Stance');
  else put('movement', now.movement, '4' + plus('half Agi', halfStat('agility')) + (slowed ? ', slowed by wounds' : ''));
  resRefs.movement.val.classList.toggle('hurt', !!slowed);
  halfBtn.hidden = !C.turn.stance;
  renderWounds();
  if (hasFeature('absolute-conduit')) renderFeatures();
}

function buildSheet() {
  buildResources();
  buildTurn();
  buildDefence();
  var grid = $('statGrid'), guide = $('statGuide');
  grid.innerHTML = '';
  guide.innerHTML = '';
  STATS.forEach(function (st) {
    var card = el('div', 'stat');
    card.appendChild(el('div', 's-name', st.name));
    var sv = el('output', 'step-val stat-val', '0');
    valEls.stats[st.id] = sv;
    card.appendChild(sv);
    grid.appendChild(card);
    guide.appendChild(el('dt', null, st.name));
    guide.appendChild(el('dd', null, st.desc));
  });
  var list = $('skillList');
  list.innerHTML = '';
  skillRefs = {};
  SKILLS.forEach(function (sk) {
    var li = el('li', 'skill');
    var dual = sk.stats.length > 1;
    var box = el(dual ? 'button' : 'div', 'skill-in');
    if (dual) {
      box.type = 'button';
      box.setAttribute('aria-haspopup', 'dialog');
      box.addEventListener('click', function () { openSkillPop(sk, box); });
    }
    box.appendChild(el('span', 'sk-name', sk.name));
    var lab = el('span', 'sk-stat');
    var val = el('span', 'sk-val', '0');
    box.appendChild(lab);
    box.appendChild(val);
    li.appendChild(box);
    list.appendChild(li);
    skillRefs[sk.id] = { box: box, lab: lab, val: val, dual: dual };
  });
}

function openSkillPop(sk, trigger) {
  popSkill = sk;
  popTrigger = trigger;
  $('skillPopTitle').textContent = sk.name;
  var host = $('skillOptions');
  host.innerHTML = '';
  var cur = skillStatId(sk);
  sk.stats.forEach(function (sid) {
    var b = el('button', 'pop-opt');
    b.type = 'button';
    b.setAttribute('aria-pressed', sid === cur ? 'true' : 'false');
    b.appendChild(el('span', null, STAT_NAME[sid]));
    b.appendChild(el('span', 'pop-score', num(statOf(sid) + (innateSkill(C) === sk.id ? innateValue(C.level) : 0))));
    b.addEventListener('click', function () {
      C.skillStats[sk.id] = sid;
      persist();
      updateSheetValues();
      closeSkillPop();
    });
    host.appendChild(b);
  });
  $('skillPop').hidden = false;
  $('skillBack').hidden = false;
  host.firstChild.focus();
}

function closeSkillPop() {
  $('skillPop').hidden = true;
  $('skillBack').hidden = true;
  if (popTrigger) popTrigger.focus();
  popSkill = null;
}

$('skillBack').addEventListener('click', closeSkillPop);
$('skillPopClose').addEventListener('click', closeSkillPop);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('skillPop').hidden) closeSkillPop(); });

function updateSheetValues() {
  STATS.forEach(function (st) {
    var v = valEls.stats[st.id];
    if (!v) return;
    v.textContent = num(statOf(st.id));
    v.classList.toggle('hurt', statOf(st.id) < (C.stats[st.id] || 0));
  });
  ['health', 'energy'].forEach(function (k) { if (valEls.racial[k]) valEls.racial[k].textContent = (C.racial && C.racial[k]) || 0; });
  updateResources();
  updateDefence();
  SKILLS.forEach(function (sk) {
    var r = skillRefs[sk.id];
    if (!r) return;
    var sid = skillStatId(sk), score = num(skillScore(sk)), gift = innateSkill(C) === sk.id;
    r.val.textContent = score;
    r.box.classList.toggle('innate', gift);
    r.lab.textContent = STAT_SHORT[sid] + (gift ? ' +' + innateValue(C.level) : '') + (r.dual ? ' \u25BE' : '');
    if (r.dual) r.box.setAttribute('aria-label', sk.name + ', uses ' + STAT_NAME[sid] + ', value ' + score + '. Change stat.');
  });
}

function renderBagList() {
  var bagList = $('bagList');
  bagList.innerHTML = '';
  C.bag.forEach(function (e) { bagList.appendChild(gearRow(e, 'bag')); });
  $('bagCount').textContent = C.bag.length ? '(' + C.bag.length + ')' : '';
  $('bagEmpty').hidden = C.bag.length > 0;
}

function renderSlots() {
  var grid = $('slotGrid');
  grid.innerHTML = '';
  SLOTS.forEach(function (x) {
    var ent = slotEntry(C, x[0]);
    var tile = el('div', 'slot' + (ent ? ' filled' : ''));
    tile.appendChild(el('div', 'slot-label', x[1]));
    if (ent) {
      var it = itemOf(ent.itemId);
      tile.style.setProperty('--tone', it.cls.tone);
      tile.appendChild(el('div', 'slot-item', it.name));
      var un = el('button', 'btn ghost', 'Unequip');
      un.type = 'button';
      un.addEventListener('click', function () { moveEntry(ent.uid, 'equipped', 'bag'); });
      tile.appendChild(un);
    } else {
      tile.appendChild(el('div', 'slot-item none', 'Empty'));
    }
    grid.appendChild(tile);
  });
}

function renderChar() {
  var nameIn = $('charName');
  if (document.activeElement !== nameIn) nameIn.value = C.name;
  nameIn.readOnly = !!C.nameLocked;
  nameIn.classList.toggle('locked', !!C.nameLocked);
  $('charNameLabel').hidden = !!C.nameLocked;
  nameIn.tabIndex = C.nameLocked ? -1 : 0;
  renderRaceLine();
  renderLevel();
  var rb = $('rosterBtn'); if (rb) rb.textContent = (C.name || 'Unnamed') + ' \u25BE';
  renderSlots();
  renderWealth();
  renderBagList();
  $('eqCount').textContent = C.equipped.length ? '(' + C.equipped.length + ')' : '';
  updateSheetValues();
  renderTurn();
  renderFeatures();
  buildRollerGear();
}

$('charName').addEventListener('input', function () {
  if (C.nameLocked) return;
  C.name = this.value.slice(0, 40);
  clearTimeout(nameTimer);
  nameTimer = setTimeout(persist, 500);
});
/* A character named on the sheet locks its name once the field loses focus. */
$('charName').addEventListener('blur', function () {
  if (C.nameLocked) return;
  var n = C.name.trim();
  if (!n) return;
  clearTimeout(nameTimer);
  C.name = n;
  C.nameLocked = true;
  persist();
  renderChar();
  renderRoster();
});
