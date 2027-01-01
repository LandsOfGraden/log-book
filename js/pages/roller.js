/* The Roller page. */

function updateWeaponBonuses() {
  bonusEls.forEach(function (o) { var v = weaponBonus(o.it).value + hitInnate(); o.el.textContent = v < 0 ? ' ' + num(v) : ' +' + v; });
}

function techNote(msg) {
  var m = $('techMsg');
  m.textContent = msg;
  m.hidden = !msg;
}

function useTechnique(t, uid, mode) {
  var e = C.equipped.find(function (x) { return x.uid === uid; });
  var it = e ? itemOf(e.itemId) : null;
  var btn = document.querySelector('.weapon[data-uid="' + uid + '"]');
  if (!it || !btn) return;
  techNote('');
  prime(it, btn, t, mode);
  showTray();
}

function buildTechniques() {
  var host = $('techList');
  host.innerHTML = '';
  var list = techniquesOf(C);
  $('techEmpty').hidden = list.length > 0;
  techNote('');
  list.forEach(function (t) {
    var b = el('button', 'tech');
    b.dataset.tech = t.id;
    b.type = 'button';
    b.appendChild(el('span', 'tech-name', t.name));
    b.appendChild(el('span', 'tech-meta', techCost(t) + ' Energy \u00B7 ' + (t.spell ? 'Spell' + spellTags(t, t.tn ? spellTN(t) : 0) : (t.strike ? 'Standard strike' : 'Technique')) + (t.save ? ' \u00B7 DC ' + techDC(t) : '')));
    b.appendChild(el('span', 'tech-text', t.text));
    var lit = t.id === 'overflowing-spirit' && C.turn.overflow, spent = !!(t.uses && C.used[t.id]);
    if (lit || spent) b.appendChild(el('span', 'feat-now', lit ? 'Active: your healing spells heal twice as much.' : 'Used. ' + regainText(t.uses)));
    b.classList.toggle('on', lit);
    var pick = el('div', 'tech-pick');
    pick.hidden = true;
    function chooseWeapon(mode, weapons) {
      pick.innerHTML = '';
      if (weapons.length === 1) { pick.hidden = true; useTechnique(t, weapons[0].uid, mode); return; }
      techNote('Choose a weapon for ' + techLabel(t, mode) + '.');
      weapons.forEach(function (e) {
        var wb = el('button', 'btn', itemOf(e.itemId).name);
        wb.type = 'button';
        wb.addEventListener('click', function () { pick.hidden = true; useTechnique(t, e.uid, mode); });
        pick.appendChild(wb);
      });
      pick.hidden = false;
    }
    b.addEventListener('click', function () {
      pick.hidden = true;
      pick.innerHTML = '';
      if (lit || spent) {
        var fix = el('button', 'btn ghost', lit ? 'End now' : 'Regain use');
        fix.type = 'button';
        fix.addEventListener('click', function () { if (lit) C.turn.overflow = false; else delete C.used[t.id]; persist(); buildTechniques(); if (casting) renderCast(); });
        pick.appendChild(fix);
        pick.hidden = false;
        return;
      }
      if (t.spell) { openCast(t); return; }
      var weapons = C.equipped.filter(function (e) { var it = itemOf(e.itemId); return it.n && (!t.strike || t.strike === 'weapon' || it.type === t.strike); });
      if (!weapons.length) { techNote('Equip a ' + (t.strike && t.strike !== 'weapon' ? t.strike + ' ' : '') + 'weapon on the Gear page to use ' + t.name + '.'); return; }
      if (currentEnergy() < t.cost) { techNote('Not enough Energy for ' + t.name + '. It costs ' + t.cost + ' and you have ' + currentEnergy() + '.'); return; }
      if (!t.modes) { chooseWeapon(null, weapons); return; }
      techNote('How are you attacking with ' + t.name + '?');
      t.modes.forEach(function (m) {
        var mb = el('button', 'btn', m.label + ': ' + m.text);
        mb.type = 'button';
        mb.addEventListener('click', function () { chooseWeapon(m, weapons); });
        pick.appendChild(mb);
      });
      pick.hidden = false;
    });
    host.appendChild(b);
    host.appendChild(pick);
  });
}

/* Ammo chips show when a ranged weapon is equipped: the ammo you own for its class, or a note that you are out. */
function buildAmmoRow() {
  var row = $('ammoRow'), host = $('ammoChips');
  host.innerHTML = '';
  var weapons = C.equipped.map(function (e) { return itemOf(e.itemId); }).filter(function (it) { return it.type === 'ranged'; });
  row.hidden = !weapons.length;
  if (row.hidden) return;
  var classes = {};
  weapons.forEach(function (w) { classes[w.cls.id] = 1; });
  var list = ITEMS.filter(function (it) { return it.kind === 'ammo' && classes[it.cls.id] && ammoStack(it.id); });
  if (!list.length) {
    host.appendChild(el('span', 'ammo-none', 'Out of ammo. Add Class ' + Object.keys(classes).join('/') + ' ammo from the Compendium.'));
    return;
  }
  var active = {};
  weapons.forEach(function (w) { var a = resolveAmmo(w); if (a) active[a.id] = 1; });
  list.forEach(function (it) {
    var b = el('button', 'ammo-chip', it.name + ' \u00D7' + ammoStack(it.id).qty);
    b.type = 'button';
    b.setAttribute('aria-pressed', active[it.id] ? 'true' : 'false');
    b.addEventListener('click', function () {
      C.ammo = it.id;
      persist();
      buildAmmoRow();
      refreshAmmoLabels();
    });
    host.appendChild(b);
  });
}

/* A Roller card with an Unequip button below it, which asks to confirm. */
function gearCell(card, e, it) {
  var cell = el('div', 'gear-cell'), un = el('button', 'btn ghost', 'Unequip'), ask = el('div', 'gear-confirm');
  var yes = el('button', 'btn', 'Confirm unequip'), no = el('button', 'btn ghost', 'Cancel');
  un.type = yes.type = no.type = 'button';
  un.setAttribute('aria-label', 'Unequip ' + it.name);
  yes.setAttribute('aria-label', 'Confirm unequip ' + it.name);
  ask.hidden = true;
  un.addEventListener('click', function () { un.hidden = true; ask.hidden = false; yes.focus(); });
  no.addEventListener('click', function () { ask.hidden = true; un.hidden = false; un.focus(); });
  yes.addEventListener('click', function () { moveEntry(e.uid, 'equipped', 'bag'); turnNote(it.name + ' is now in your bag.'); });
  ask.appendChild(yes); ask.appendChild(no);
  cell.appendChild(card); cell.appendChild(un); cell.appendChild(ask);
  return cell;
}

function buildRollerGear() {
  var host = $('rollerGear');
  host.innerHTML = '';
  turnNote('');
  var shown = 0, activeBtn = null;
  bonusEls = [];
  C.equipped.forEach(function (e) {
    var it = itemOf(e.itemId);
    if (it.kind === 'implement') {
      var card = implementCard(e, it);
      host.appendChild(gearCell(card, e, it));
      shown++;
      if (current && current.uid === e.uid) activeBtn = card;
      return;
    }
    if (!it.n) return;
    var b = el('button', 'weapon');
    b.type = 'button';
    b.dataset.uid = e.uid;
    b.style.setProperty('--tone', it.cls.tone);
    b.appendChild(rarityTint(el('span', 'w-name', it.name), it));
    var dd = el('span', 'w-dice');
    dd.appendChild(miniDie(it.s));
    dd.appendChild(el('span', null, it.n + 'd' + it.s));
    var bonusSpan = el('span', null, '');
    dd.appendChild(bonusSpan);
    bonusEls.push({ it: it, el: bonusSpan });
    b.appendChild(dd);
    var mods = el('span', 'w-mods', it.nocrit ? 'No crit' : 'Match');
    if (!it.nocrit) Object.keys(it.mult).sort(function (x, y) { return x - y; }).forEach(function (k) {
      mods.appendChild(el('b', null, '×' + it.mult[k]));
    });
    b.appendChild(mods);
    b.appendChild(el('span', 'w-mods', it.harmName + ' \u00B7 ' + dmgDice(it)));
    if (it.type === 'ranged') {
      var ammoEl = el('span', 'w-ammo', '');
      b.appendChild(ammoEl);
      b._ammoEl = ammoEl;
      b._w = it;
    }
    b.addEventListener('click', function () { prime(it, b); });
    host.appendChild(gearCell(b, e, it));
    shown++;
    if (current && current.uid === e.uid) activeBtn = b;
  });
  if (canBareCast(C)) {
    var bare = implementCard({ uid: BARE_HANDS.id }, BARE_HANDS);
    host.appendChild(bare);
    shown++;
    if (current && current.uid === BARE_HANDS.id) activeBtn = bare;
  }
  updateWeaponBonuses();
  buildTechniques();
  refreshAmmoLabels();
  buildAmmoRow();
  $('rollerEmpty').hidden = shown > 0;
  renderPerform();
  renderFavs();
  if (current && !current.skill && !current.perform) {
    if (activeBtn) { activeBtn.classList.add('active'); current.btn = activeBtn; }
    else {
      /* The weapon was unequipped. Clear it if it was only ready, and cancel its roll if that has not landed yet. */
      if (rollInFlight()) { undoStack[undoStack.length - 1].cancelled = true; resetTray(); }
      else if (current.phase === 'primed' || current.phase === 'implement' || current.phase === 'cast') resetTray();
      current = null;
      againEl.hidden = true;
    }
  }
}
