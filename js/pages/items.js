/* The Items section of the Compendium. */

/* ---- items page ---- */
var itemCat = 'all', itemType = 'all', itemCls = 'all', itemHarm = 'all', itemRegion = 'all', itemTier = 'all', itemSlot = 'all', ownedEls = [];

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

/* A row of choices. alone: picking one does not redraw the whole page. */
function filterRow(label, opts, get, set, alone) {
  var row = el('div', 'filter-row');
  row.appendChild(el('span', 'filter-label', label));
  var chips = el('div', 'filters');
  opts.forEach(function (f) {
    var b = el('button', 'chip', f[1]);
    b.type = 'button';
    b.setAttribute('aria-pressed', get() === f[0] ? 'true' : 'false');
    b.addEventListener('click', function () { set(f[0]); if (alone) return; buildFilters(); buildItems(); });
    chips.appendChild(b);
  });
  row.appendChild(chips);
  return row;
}

/* Weapons can be narrowed by type, class and damage type, and regional items by region. */
function buildFilters() {
  var host = $('itemFilters');
  host.innerHTML = '';
  if (itemSlot !== 'all') host.appendChild(filterRow('Slot', [['all', 'All'], [itemSlot, SLOT_LABEL[itemSlot]]], function () { return itemSlot; }, function (v) { itemSlot = v; }));
  host.appendChild(filterRow('Category', [['all', 'All'], ['weapon', 'Weapons'], ['implement', 'Implements'], ['instrument', 'Instruments'], ['armour', 'Armour'], ['shield', 'Shields'], ['ammo', 'Ammo'], ['tool', 'Tools'], ['regional', 'Regional'], ['pack', 'Packs']], function () { return itemCat; }, function (v) { itemCat = v; }));
  if (itemCat === 'pack') {
    host.appendChild(filterRow('Version', [['all', 'All']].concat(PACK_TIERS.map(function (t) { return [t, t > 1 ? 'Improved (' + t + ')' : 'Standard']; })), function () { return itemTier; }, function (v) { itemTier = v; }));
  }
  if (itemCat === 'regional') {
    host.appendChild(filterRow('Region', [['all', 'All']].concat(REGIONS.map(function (r) { return [r[0], r[0]]; })), function () { return itemRegion; }, function (v) { itemRegion = v; }));
  }
  if (itemCat === 'weapon') {
    host.appendChild(filterRow('Type', [['all', 'All'], ['melee', 'Melee'], ['ranged', 'Ranged']], function () { return itemType; }, function (v) { itemType = v; }));
    host.appendChild(filterRow('Class', [['all', 'All'], ['A', 'A'], ['B', 'B'], ['C', 'C']], function () { return itemCls; }, function (v) { itemCls = v; }));
    host.appendChild(filterRow('Damage', [['all', 'All']].concat(HARMS), function () { return itemHarm; }, function (v) { itemHarm = v; }));
  }
}

/* Opens the Compendium's items showing only what fits one equipment slot. The Slot row is there only while such a slot is chosen. */
function shopForSlot(slot) {
  itemCat = 'all';
  itemSlot = slot;
  openItem = '';
  $('itemSearch').value = '';
  buildFilters();
  buildItems();
  showBook('items');
  goTo('compendium');
  $('page-compendium').scrollTo(0, 0);
}

function itemShown(it) {
  if (itemSlot !== 'all' && itemSlots(it).indexOf(itemSlot) < 0) return false;
  if (itemCat !== 'all' && it.category !== itemCat) return false;
  if (itemCat === 'pack' && itemTier !== 'all' && it.tier !== itemTier) return false;
  if (itemCat === 'regional' && itemRegion !== 'all' && it.region !== itemRegion) return false;
  if (itemCat === 'weapon') {
    if (itemType !== 'all' && it.type !== itemType) return false;
    if (itemCls !== 'all' && it.cls.id !== itemCls) return false;
    if (itemHarm !== 'all' && it.harm !== itemHarm) return false;
  }
  return true;
}

/* Each item is a card with its name, cost and description. Tapping it opens the rest and Buy. Selling is done from the bag. One is open at a time. */
var openItem = '';
/* A card shows the common version until another rarity is picked on it, or typed in the search. */
var cardRarity = {};
function cardItem(it) { return tiersOf(it).length ? inRarity(it, cardRarity[it.id] || typedRarity($('itemSearch').value)) : it; }
function toggleItem(id) {
  openItem = openItem === id ? '' : id;
  Array.prototype.forEach.call($('itemList').children, function (li) {
    var open = li.dataset.id === openItem;
    li.querySelector('.i-head').setAttribute('aria-expanded', open ? 'true' : 'false');
    li.querySelector('.i-more').hidden = !open;
    li.querySelector('.i-msg').hidden = true;
    if (li.dataset.id === id) li.scrollIntoView({ block: 'nearest' });
  });
}

/* The search looks inside the chosen filters. If they hide every match, it offers to look through everything. */
function renderSearchNote(n) {
  var text = $('itemSearch').value.trim(), on = !!plainText(text);
  $('itemSearchClear').hidden = !$('itemSearch').value;
  $('itemList').classList.toggle('searching', on);
  $('searchNote').hidden = !on;
  $('searchNote').textContent = !on ? '' : n ? n + (n === 1 ? ' item found' : ' items found, closest first') : 'No items here match \u201C' + text + '\u201D.';
  $('searchAll').hidden = !on || n > 0 || (itemCat === 'all' && itemSlot === 'all') || !searchItems(text, ITEMS).length;
}

$('itemSearch').addEventListener('input', function () {
  openItem = '';
  cardRarity = {};
  buildItems();
  /* Bring the box to the top, so a phone's keyboard does not cover the results. */
  if (this.value) this.parentNode.scrollIntoView({ block: 'start' });
});
$('itemSearch').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') this.blur(); /* puts the phone keyboard away */
  if (e.key === 'Escape') { e.preventDefault(); clearSearch(); }
});
function clearSearch() { $('itemSearch').value = ''; buildItems(); $('itemSearch').focus(); }
$('itemSearchClear').addEventListener('click', clearSearch);
$('searchAll').addEventListener('click', function () { itemCat = itemSlot = 'all'; buildFilters(); buildItems(); });

function buildItems() {
  var host = $('itemList');
  host.innerHTML = '';
  ownedEls = [];
  var shown = searchItems($('itemSearch').value, ITEMS.filter(itemShown));
  renderSearchNote(shown.length);
  shown.forEach(function (it) { host.appendChild(itemCard(it)); });
}

/* base is the item in ITEMS, and the card shows it in the chosen rarity. */
function itemCard(base) {
  var it = cardItem(base);
  var li = el('li', 'item shop'), head = el('button', 'i-head'), more = el('div', 'i-more');
  li.dataset.id = base.id;
  li.style.setProperty('--tone', it.cls.tone);
  head.type = 'button';
  head.setAttribute('aria-expanded', openItem === base.id ? 'true' : 'false');
  head.appendChild(rarityTint(el('span', 'i-name', it.name), it));
  head.appendChild(el('span', 'i-cost', costText(it)));
  if (it.region || it.harm) head.appendChild(el('span', 'i-region', it.region || it.harmName));
  if (it.kind === 'armour') head.appendChild(el('span', 'i-region', 'AT ' + it.at + ' \u00B7 DT ' + it.dt));
  if (it.kind === 'shield') head.appendChild(el('span', 'i-region', '+' + it.at + ' AT'));
  head.appendChild(el('span', 'i-desc', itemDesc(it)));
  head.addEventListener('click', function () { toggleItem(base.id); });
  li.appendChild(head);
  more.hidden = openItem !== base.id;
  if (tiersOf(base).length) {
    more.appendChild(filterRow('Rarity', tiersOf(base).map(function (r) { return [r.id, r.name]; }), function () { return it.rarity.id; }, function (v) {
      cardRarity[base.id] = v;
      ownedEls = ownedEls.filter(function (o) { return o.el !== owned; });
      var fresh = itemCard(base);
      li.replaceWith(fresh);
      fresh.querySelector('.chip[aria-pressed="true"]').focus({ preventScroll: true });
    }, true));
  }
  more.appendChild(el('div', 'i-meta', itemMeta(it) + ' \u00B7 Weight ' + itemWeight(it)));
  more.appendChild(el('div', 'i-dmg', dmgText(it)));
  var act = el('div', 'i-actions');
  var price = priceUnits(it);
  var btn = el('button', 'btn', price ? 'Buy ' + (it.kind === 'ammo' ? AMMO_BUNDLE + ' ' : '') + 'for ' + unitsText(price) : it.found ? 'Found one: add to bag' : 'No price yet');
  btn.type = 'button';
  btn.disabled = !price && !it.found;
  var owned = el('span', 'i-owned', ownedText(it.id)), msg = el('p', 'note i-msg');
  msg.hidden = true;
  msg.setAttribute('role', 'status');
  function take(free) {
    var r = free ? takeFound(it) : buyItem(it);
    showNote('tradeMsg', '');
    msg.textContent = r.text + (r.ok && !free ? ' You can undo this in Purchase history until you rest.' : '');
    msg.hidden = false;
  }
  btn.addEventListener('click', function () { take(it.found && !price); });
  act.appendChild(btn);
  if (it.base) {
    var got = el('button', 'btn ghost', 'Found one');
    got.type = 'button';
    got.setAttribute('aria-label', 'Found one: add ' + it.name + ' to bag for free');
    got.addEventListener('click', function () { take(true); });
    act.appendChild(got);
  }
  act.appendChild(owned);
  more.appendChild(act);
  more.appendChild(msg);
  li.appendChild(more);
  ownedEls.push({ id: it.id, el: owned });
  return li;
}
