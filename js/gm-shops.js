/* The GM's shops. One can be open at a time: its stock goes out with the fight, players buy on their own device (js/orders.js), and what they bought comes off the stock here.
   A shop: { uid, name, note, own: whether players can sell it personal goods, rate: percent of the usual price, stock: [{ id, price: in Marks or null for the usual one, left: how many or null for no limit }] }. */

var STOCK_MAX = 60;

function normShop(d) {
  return { uid: libUid(d), name: gmText(d.name, 40), note: gmText(d.note, 400), own: d.own === true, rate: gmInt(d.rate, 0, 1000, 100), stock: normList(d.stock, STOCK_MAX, function (s) {
    if (typeof s.id !== 'string' || itemOf(s.id).id !== s.id || s.id === UNKNOWN.id) return null;
    var p = Number(s.price);
    return { id: s.id, price: s.price === null || s.price === undefined || s.price === '' || !(p >= 0) ? null : Math.min(1000000, Math.round(p * MARK_UNITS) / MARK_UNITS), left: gmInt(s.left, 0, 999, null) };
  }) };
}
/* What one costs here, in Shards. 0 means it has no price, so players do not see it. */
function stockUnits(shop, s) { return s.price !== null ? Math.round(s.price * MARK_UNITS) : Math.round(priceUnits(itemOf(s.id)) * shop.rate / 100); }
/* What players are sent about the open shop, or null. */
function shopOut() {
  var x = GM.shop && libFind('shops', GM.shop.id);
  if (!x) return null;
  return { at: GM.shop.at, to: GM.shop.to, id: x.uid, name: x.name || 'Shop', note: x.note, own: x.own, rows: x.stock.filter(function (s) { return stockUnits(x, s) > 0; }).map(function (s) { return [s.id, stockUnits(x, s), s.left === null ? -1 : s.left]; }) };
}
function openShopFor(x, to) { GM.shop = { id: x.uid, to: to, at: newUid() }; gmChanged(); renderShops(); }
function closeGmShop() { GM.shop = null; gmChanged(); renderShops(); }
/* A purchase from a player: [id, "shop|item", how many]. */
function shopSold(p, buy) {
  var at = buy[1].split('|'), x = libFind('shops', at[0]), s = x && x.stock.find(function (y) { return y.id === at[1]; });
  if (s && s.left !== null) s.left = Math.max(0, s.left - buy[2]);
  gmNote(p.name, 'Buys ' + itemOf(at[1]).name + (x ? ' at ' + (x.name || 'the shop') : ''), '', 'a');
  if (s && s.left !== null) {
    libSave();
    /* The number on an open card is updated in place, so typing elsewhere on it is kept. */
    document.querySelectorAll('#shopList [data-left]').forEach(function (i) { if (i.dataset.left === buy[1] && i !== document.activeElement) i.value = s.left; });
  }
}

function shopCard(x) {
  function isOpen() { return !!GM.shop && GM.shop.id === x.uid; }
  function sub() { return (isOpen() ? 'Open now \u00B7 ' : '') + x.stock.length + (x.stock.length === 1 ? ' item' : ' items') + (x.rate !== 100 ? ' \u00B7 ' + x.rate + '% prices' : '') + (x.own ? ' \u00B7 Buys personal goods' : ''); }
  return libCard(x, function () { return x.name || 'Unnamed shop'; }, sub, function () { return isOpen() ? 'a' : 'gold'; }, function (body, redraw, retitle) {
    var note = libNote(), to = GM.shop && isOpen() ? GM.shop.to : 'all';
    if (isOpen()) body.appendChild(libRow(gmBtn('Close the shop', 'btn', closeGmShop)));
    else {
      var ids = Object.keys(SES.players);
      if (ids.length > 1) body.appendChild(libSelect('Who can visit', [['all', 'Everyone']].concat(ids.map(function (k) { return [k, SES.players[k].name]; })), to, function (v) { to = v; }));
      body.appendChild(libRow(gmBtn('Open for players', 'btn', function () {
        if (SES.role !== 'gm') { note.say('Start a session on the Main page first.'); return; }
        if (!x.own && !x.stock.some(function (s) { return stockUnits(x, s) > 0; })) { note.say('Add something with a price to its stock first, or let it buy personal goods.'); return; }
        openShopFor(x, to);
      })));
    }
    body.appendChild(note);
    body.appendChild(libField('Name', x.name, 40, 0, function (v) { x.name = v; retitle(); }));
    body.appendChild(libField('Welcome (players see this)', x.note, 400, 2, function (v) { x.note = v; }));
    body.appendChild(libSelect('Personal goods (what characters started with)', [['', 'Does not buy them'], ['own', 'Players can sell them for ' + Math.round(SELL_RATE * 100) + '%']], x.own ? 'own' : '', function (v) { x.own = v === 'own'; libSave(); retitle(); }));
    var rateLab = el('label', 'gm-aware', 'Prices, as % of usual'), rate = gmNumber(x.rate, 'Prices, as percent of usual');
    rate.addEventListener('change', function () { x.rate = gmInt(rate.value, 0, 1000, x.rate); libSave(); redraw(); });
    rateLab.appendChild(rate);
    body.appendChild(rateLab);
    body.appendChild(el('div', 'res-label', 'Stock'));
    x.stock.forEach(function (s) {
      var it = itemOf(s.id), row = el('div', 'gm-row lib-line'), usual = priceUnits(it) * x.rate / 100 / MARK_UNITS;
      var price = gmNumber(s.price, 'Price of ' + it.name + ' in Marks'), left = gmNumber(s.left, 'How many ' + it.name + ' are left');
      row.appendChild(rarityTint(el('span', 'i-name', it.name + (it.kind === 'ammo' ? ' \u00D7' + AMMO_BUNDLE : '')), it));
      price.placeholder = usual ? String(Math.round(usual * 10) / 10) : 'Price';
      price.inputMode = 'decimal'; price.maxLength = 8;
      left.placeholder = '\u221E';
      left.dataset.left = x.uid + '|' + s.id;
      price.addEventListener('change', function () { s.price = normShop({ stock: [{ id: s.id, price: price.value.trim() }] }).stock[0].price; price.value = s.price === null ? '' : s.price; libSave(); });
      left.addEventListener('change', function () { s.left = gmInt(left.value.trim(), 0, 999, null); left.value = s.left === null ? '' : s.left; libSave(); });
      row.appendChild(price);
      row.appendChild(left);
      row.appendChild(gmBtn('\u00D7', 'btn ghost lib-x', function () { x.stock.splice(x.stock.indexOf(s), 1); libSave(); redraw(); }, 'Remove ' + it.name));
      body.appendChild(row);
    });
    body.appendChild(el('p', 'hint', x.stock.length ? 'The first box is the price in Marks and the second is how many are left. Leave them blank for the usual price and no limit.' : 'Nothing in stock yet.'));
    function add(list) {
      var room = list.filter(function (it) { return !x.stock.some(function (s) { return s.id === it.id; }); });
      room.slice(0, STOCK_MAX - x.stock.length).forEach(function (it) { x.stock.push({ id: it.id, price: null, left: null }); });
      libSave();
      redraw();
    }
    if (x.stock.length < STOCK_MAX) {
      body.appendChild(itemFinder('Add an item', function (it) { add([it]); var i = body.querySelector('.finder input'); if (i) i.focus({ preventScroll: true }); }));
      body.appendChild(libSelect('Add a whole category', [['', 'Choose one']].concat(ITEM_CATS), '', function (v) { add(ITEMS.filter(function (it) { return it.category === v && priceUnits(it); })); }));
    } else body.appendChild(el('p', 'hint', 'This shop is full at ' + STOCK_MAX + ' items.'));
    body.appendChild(libRow(gmSureBtn('Delete shop', 'Delete ' + x.name, function () { if (isOpen()) closeGmShop(); libRemove('shops', x.uid); })));
  });
}
function renderShops() {
  var x = GM.shop && libFind('shops', GM.shop.id), who = x && GM.shop.to !== 'all' && SES.players[GM.shop.to];
  showNote('shopNow', x ? (x.name || 'Your shop') + ' is open to ' + (who ? who.name : 'everyone') + '.' : '');
  libList('shopList', '', LIB.shops, shopCard);
  $('shopEmpty').hidden = LIB.shops.length > 0;
}
$('shopNew').addEventListener('click', function () { libAdd('shops', normShop({})); });
