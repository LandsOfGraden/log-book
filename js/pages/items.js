/* The Items page. */

/* ---- items page ---- */
var itemCat = 'all', itemType = 'all', itemCls = 'all', ownedEls = [];

function ownedText(id) {
  var b = C.bag.filter(function (e) { return e.itemId === id; }).reduce(function (a, e) { return a + (e.qty || 1); }, 0);
  var q = C.equipped.filter(function (e) { return e.itemId === id; }).length;
  var parts = [];
  if (b) parts.push('In bag ×' + b);
  if (q) parts.push('Equipped ×' + q);
  return parts.join(' · ');
}

function updateOwned() {
  ownedEls.forEach(function (o) { o.el.textContent = ownedText(o.id); });
}

function filterRow(label, opts, get, set) {
  var row = el('div', 'filter-row');
  row.appendChild(el('span', 'filter-label', label));
  var chips = el('div', 'filters');
  opts.forEach(function (f) {
    var b = el('button', 'chip', f[1]);
    b.type = 'button';
    b.setAttribute('aria-pressed', get() === f[0] ? 'true' : 'false');
    b.addEventListener('click', function () { set(f[0]); buildFilters(); buildItems(); });
    chips.appendChild(b);
  });
  row.appendChild(chips);
  return row;
}

/* Items are grouped: Weapons (Melee or Ranged, each in Class A, B or C) and Armour. */
function buildFilters() {
  var host = $('itemFilters');
  host.innerHTML = '';
  host.appendChild(filterRow('Category', [['all', 'All'], ['weapon', 'Weapons'], ['implement', 'Implements'], ['armour', 'Armour'], ['ammo', 'Ammo']], function () { return itemCat; }, function (v) { itemCat = v; }));
  if (itemCat === 'weapon') {
    host.appendChild(filterRow('Type', [['all', 'All'], ['melee', 'Melee'], ['ranged', 'Ranged']], function () { return itemType; }, function (v) { itemType = v; }));
    host.appendChild(filterRow('Class', [['all', 'All'], ['A', 'A'], ['B', 'B'], ['C', 'C']], function () { return itemCls; }, function (v) { itemCls = v; }));
  }
}

function itemShown(it) {
  if (itemCat !== 'all' && it.category !== itemCat) return false;
  if (itemCat === 'weapon') {
    if (itemType !== 'all' && it.type !== itemType) return false;
    if (itemCls !== 'all' && it.cls.id !== itemCls) return false;
  }
  return true;
}

function buildItems() {
  var host = $('itemList');
  host.innerHTML = '';
  ownedEls = [];
  ITEMS.filter(itemShown).forEach(function (it) {
    var li = el('li', 'item');
    li.style.setProperty('--tone', it.cls.tone);
    li.appendChild(el('div', 'i-name', it.name));
    li.appendChild(el('div', 'i-meta', itemMeta(it)));
    li.appendChild(el('div', 'i-dmg', dmgText(it)));
    var act = el('div', 'i-actions');
    var btn = el('button', 'btn', it.kind === 'ammo' ? 'Add ' + AMMO_BUNDLE + ' to bag' : 'Add to bag');
    btn.type = 'button';
    var owned = el('span', 'i-owned', ownedText(it.id));
    owned.setAttribute('aria-live', 'polite');
    btn.addEventListener('click', function () {
      addToBag(it);
      persist();
      updateOwned();
      renderChar();
      btn.textContent = 'Added';
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.textContent = it.kind === 'ammo' ? 'Add ' + AMMO_BUNDLE + ' to bag' : 'Add to bag'; }, 1200);
    });
    act.appendChild(btn);
    act.appendChild(owned);
    li.appendChild(act);
    host.appendChild(li);
    ownedEls.push({ id: it.id, el: owned });
  });
}
