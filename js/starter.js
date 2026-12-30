/* The starter shop: spending a new character's starting wealth on the last step of character creation.
   draft.cart holds how many of each item id are chosen. Nothing is bought until the character is created. */

var starterGroup = 0;

function cartUnits(cart) { return Object.keys(cart).reduce(function (sum, id) { return sum + priceUnits(itemOf(id)) * cart[id]; }, 0); }
function cartText(cart) {
  return Object.keys(cart).map(function (id) { var it = itemOf(id), n = cart[id] * (it.kind === 'ammo' ? AMMO_BUNDLE : 1); return it.name + (n > 1 ? ' \u00D7' + n : ''); }).join(', ');
}

function starterShop() {
  var wealth = LIFE_BY_ID[draft.lifestyle].wealth * MARK_UNITS, box = el('div', 'starter'), chips = el('div', 'filters'), list = el('div'), rows = [];
  var money = el('p', 'starter-left'), chosen = el('p', 'hint'), changed = '', warn = el('p', 'hint'), load = el('p', 'hint');
  var free = lifeGearIds(LIFE_BY_ID[draft.lifestyle], draft.gear), most = CARRY_BASE + CARRY_PER_MIGHT * draftFinal().might;
  /* Going back to a poorer lifestyle can leave more chosen than it can pay for. */
  if (cartUnits(draft.cart) > wealth) { draft.cart = {}; changed = 'Your lifestyle changed, so the shop was emptied. '; }

  function refresh() {
    var left = wealth - cartUnits(draft.cart);
    money.textContent = unitsText(left) + ' left of ' + unitsText(wealth);
    chosen.textContent = changed + (Object.keys(draft.cart).length ? 'Buying: ' + cartText(draft.cart) + '.' : 'Nothing chosen yet. Anything you do not spend stays with your character.');
    var ids = Object.keys(draft.cart), weight = free.reduce(function (n, id) { return n + itemWeight(itemOf(id)); }, 0) + ids.reduce(function (n, id) { return n + itemWeight(itemOf(id)) * draft.cart[id]; }, 0);
    load.textContent = 'Carrying ' + weight + ' of ' + most + (weight > most ? '. That is over your limit, which causes Fatigue. More Might lets you carry more.' : '.');
    warn.hidden = !isCaster(draft.pclass) || free.concat(ids).some(isImplement);
    warn.textContent = 'You have no implement, so your ' + PCLASS_BY_ID[draft.pclass].name + ' will cast with bare hands: one d20, with one hand free.';
    rows.forEach(function (r) {
      var n = draft.cart[r.id] || 0;
      r.val.textContent = n;
      r.minus.disabled = !n;
      r.more.disabled = priceUnits(itemOf(r.id)) > left || n >= STARTER_MAX;
    });
  }
  function change(id, by) {
    var n = (draft.cart[id] || 0) + by;
    if (n > 0) draft.cart[id] = n; else delete draft.cart[id];
    changed = '';
    refresh();
  }
  function drawGroup() {
    Array.prototype.forEach.call(chips.children, function (b, i) { b.setAttribute('aria-pressed', i === starterGroup ? 'true' : 'false'); });
    list.innerHTML = '';
    rows = STARTER_STOCK[starterGroup][1].map(function (id) {
      var it = itemOf(id), row = el('div', 'wiz-row'), text = el('div', 'wiz-label'), ctl = el('div', 'stepper');
      var minus = el('button', 'step', '\u2212'), val = el('output', 'step-val'), more = el('button', 'step', '+');
      var name = it.name + (it.kind === 'ammo' ? ' \u00D7' + AMMO_BUNDLE : '');
      text.appendChild(el('strong', null, name + ' \u00B7 ' + costText(it)));
      text.appendChild(el('span', null, itemKindText(it).replace(/ . Match .*/, '') + ' \u00B7 Weight ' + itemWeight(it)));
      ctl.setAttribute('role', 'group');
      ctl.setAttribute('aria-label', name);
      minus.type = more.type = 'button';
      minus.setAttribute('aria-label', 'Remove one ' + it.name);
      more.setAttribute('aria-label', 'Add one ' + it.name);
      minus.addEventListener('click', function () { change(id, -1); });
      more.addEventListener('click', function () { change(id, 1); });
      ctl.appendChild(minus); ctl.appendChild(val); ctl.appendChild(more);
      row.appendChild(text); row.appendChild(ctl);
      list.appendChild(row);
      return { id: id, val: val, minus: minus, more: more };
    });
    refresh();
  }

  box.appendChild(el('h3', 'life-head', 'Starter shop'));
  box.appendChild(el('p', 'hint', 'Spend your starting wealth on basic gear. Your lifestyle\u2019s own gear is free and already yours. Nothing you start with can be sold, except at a market that buys personal goods.'));
  money.setAttribute('aria-live', 'polite');
  warn.setAttribute('role', 'status');
  box.appendChild(warn);
  box.appendChild(money);
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', 'Kind of gear');
  STARTER_STOCK.forEach(function (g, i) {
    var b = el('button', 'chip', g[0]);
    b.type = 'button';
    b.addEventListener('click', function () { starterGroup = i; drawGroup(); });
    chips.appendChild(b);
  });
  box.appendChild(chips);
  box.appendChild(list);
  box.appendChild(chosen);
  box.appendChild(load);
  drawGroup();
  return box;
}

/* Buys everything chosen for the character just created, so it is in their purchase history and can be undone until they rest. */
function buyStarter(cart) {
  Object.keys(cart).forEach(function (id) {
    var ammo = itemOf(id).kind === 'ammo';
    for (var i = 0; i < cart[id]; i++) if (buyItem(itemOf(id)).ok) makePersonal(ammo ? bagEntry(id) : C.bag[C.bag.length - 1], ammo ? AMMO_BUNDLE : 0);
  });
  afterTrade();
}
