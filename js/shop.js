/* The market: buying items, selling them back, and the history of both, which can be undone until the next rest. */

var TRADES_MAX = 100;

/* A trade: { uid, kind: 'buy' or 'sell', itemId, entry: the bag entry's uid, qty: ammo only, units: its value in Shards, coins: how each coin count changed }. */
function normTrades(d) {
  return (Array.isArray(d) ? d : []).filter(function (t) {
    return t && typeof t === 'object' && (t.kind === 'buy' || t.kind === 'sell') && typeof t.uid === 'string' && typeof t.entry === 'string' && ITEM_BY_ID[t.itemId] && t.units >= 0;
  }).slice(0, TRADES_MAX).map(function (t) {
    var out = { uid: t.uid, kind: t.kind, itemId: t.itemId, entry: t.entry, units: Math.min(COIN_MAX * 10, Math.floor(Number(t.units)) || 0), coins: {} };
    if (ITEM_BY_ID[t.itemId].kind === 'ammo') out.qty = Math.min(AMMO_BUNDLE, Math.max(1, clampInt(t.qty)));
    if (normOwn(t.own, out.qty)) out.own = normOwn(t.own, out.qty);
    COINS.forEach(function (c) { out.coins[c.id] = Math.max(-COIN_MAX, Math.min(COIN_MAX, Math.trunc(Number(t.coins && t.coins[c.id])) || 0)); });
    return out;
  });
}

function priceUnits(it) { var info = infoOf(it); return info && info.cost ? Math.round(info.cost * MARK_UNITS * (it.priceTimes || 1)) : 0; }
function unitsText(units) { return marksText(units / MARK_UNITS); }

/* Personal goods: what a character was created with, which only a GM's shop that buys them will take (own on the shop).
   A bag entry's own is true, or how many of a stack of ammo are personal. */
function makePersonal(ent, n) { ent.own = n ? (ent.own || 0) + n : true; }
function normOwn(own, qty) { return qty ? Math.min(qty, Math.max(0, Math.floor(Number(own)) || 0)) : own === true; }
function ownMarket() { var s = myShop(); return s && s.own ? s : null; }
/* Ammo sells up to a bundle at a time, and a part bundle for its share of the price. */
function sellCount(ent) { return Math.min(AMMO_BUNDLE, !ent.qty ? 1 : ownMarket() ? ent.qty : ent.qty - (ent.own || 0)); }
function sellValue(ent) {
  var it = itemOf(ent.itemId);
  if (!ent.qty && ent.own && !ownMarket()) return 0;
  return Math.floor(priceUnits(it) * SELL_RATE * (it.kind === 'ammo' ? sellCount(ent) / AMMO_BUNDLE : 1));
}
function bagEntry(itemId) { return C.bag.find(function (e) { return e.itemId === itemId; }) || null; }
function tradeName(it, qty) { return it.name + (qty ? ' \u00D7' + qty : ''); }

/* Adds a value to a purse in the largest coins that fit. False when it would not fit, leaving the purse alone. */
function gainCoins(purse, units) {
  var add = marksToCoins(units / MARK_UNITS);
  if (add.some(function (x) { return purse[x.coin.id] + x.n > COIN_MAX; })) return false;
  add.forEach(function (x) { purse[x.coin.id] += x.n; });
  return true;
}
/* Takes a value out of a purse, in Marks where it can. False when there is not enough. */
function loseCoins(purse, units) {
  var whole = units % MARK_UNITS === 0, coin = COINS.find(function (c) { return c.units === (whole ? MARK_UNITS : 1); });
  return !!payCoins(purse, coin, units / coin.units);
}

/* own: how much of a sale was personal goods, so that undoing it gives them back as they were. */
function recordTrade(kind, it, ent, qty, units, before, own) {
  var t = { uid: newUid(), kind: kind, itemId: it.id, entry: ent.uid, units: units, coins: {} };
  if (qty) t.qty = qty;
  if (own) t.own = own;
  COINS.forEach(function (c) { t.coins[c.id] = C.coins[c.id] - before[c.id]; });
  C.trades.unshift(t);
  C.trades.length = Math.min(C.trades.length, TRADES_MAX);
  afterTrade();
}
function afterTrade() { persist(); renderChar(); updateOwned(); }

/* Buying, selling and undoing each return { ok, text } for the page to show. shopUnits is the price in a GM's shop, which can differ from the usual one. */
function buyItem(it, shopUnits) {
  var units = shopUnits || priceUnits(it), ammo = it.kind === 'ammo', st = ammo && bagEntry(it.id), before = Object.assign({}, C.coins);
  if (!units) return { ok: false, text: 'This has no price yet.' };
  if (st && st.qty + AMMO_BUNDLE > 9999) return { ok: false, text: 'You cannot carry any more of this.' };
  if (!loseCoins(C.coins, units)) return { ok: false, text: 'Not enough wealth. This costs ' + unitsText(units) + ' and you have ' + unitsText(wealthOf(C)) + '.' };
  addToBag(it);
  recordTrade('buy', it, ammo ? bagEntry(it.id) : C.bag[C.bag.length - 1], ammo ? AMMO_BUNDLE : 0, units, before);
  return { ok: true, text: 'Bought ' + tradeName(it, ammo ? AMMO_BUNDLE : 0) + ' for ' + unitsText(units) + '.' };
}

/* Finding an improved pack or a weapon above common adds it for free. */
function takeFound(it) {
  addToBag(it);
  persist();
  renderChar();
  updateOwned();
  return { ok: true, text: it.name + ' added to your bag. Equip it on the Gear page.' };
}

function sellEntry(uid) {
  var i = C.bag.findIndex(function (e) { return e.uid === uid; });
  if (i < 0) return { ok: false, text: 'That is no longer in your bag.' };
  var ent = C.bag[i], it = itemOf(ent.itemId), units = sellValue(ent), qty = ent.qty ? sellCount(ent) : 0, before = Object.assign({}, C.coins);
  if (!units) return { ok: false, text: ent.own ? 'Personal goods can only be sold at a market that buys them.' : 'This cannot be sold.' };
  if (!gainCoins(C.coins, units)) return { ok: false, text: 'You cannot carry any more coins.' };
  /* Ordinary ammo goes before personal ammo. */
  var own = qty ? Math.max(0, qty - (ent.qty - (ent.own || 0))) : ent.own;
  if (qty && ent.qty > qty) { ent.qty -= qty; if (own) ent.own -= own; } else C.bag.splice(i, 1);
  recordTrade('sell', it, ent, qty, units, before, own);
  return { ok: true, text: 'Sold ' + tradeName(it, qty) + ' for ' + unitsText(units) + '.' };
}

/* Puts the exact coins back where possible, otherwise the same value in other coins. */
function reverseCoins(t) {
  var fits = COINS.every(function (c) { var n = C.coins[c.id] - t.coins[c.id]; return n >= 0 && n <= COIN_MAX; });
  if (!fits) return t.kind === 'buy' ? gainCoins(C.coins, t.units) : loseCoins(C.coins, t.units);
  COINS.forEach(function (c) { C.coins[c.id] -= t.coins[c.id]; });
  return true;
}

function undoTrade(uid) {
  var t = C.trades.find(function (x) { return x.uid === uid; });
  if (!t) return { ok: false, text: 'That can no longer be undone.' };
  var it = itemOf(t.itemId), name = tradeName(it, t.qty);
  if (t.kind === 'buy') {
    var ent = t.qty ? bagEntry(t.itemId) : C.bag.find(function (e) { return e.uid === t.entry; });
    if (!ent || (t.qty && ent.qty < t.qty)) {
      var why = 'You no longer have it all.';
      if (!t.qty) {
        why = 'It is no longer in your bag.';
        if (C.equipped.some(function (e) { return e.uid === t.entry; })) why = 'Unequip it first.';
        else if (C.trades.some(function (x) { return x.kind === 'sell' && x.entry === t.entry; })) why = 'Undo its sale first.';
      }
      return { ok: false, text: 'Cannot undo buying ' + name + '. ' + why };
    }
    if (!reverseCoins(t)) return { ok: false, text: 'You cannot carry any more coins.' };
    if (t.qty && ent.qty > t.qty) { ent.qty -= t.qty; if (ent.own) ent.own = Math.min(ent.own, ent.qty); } else C.bag.splice(C.bag.indexOf(ent), 1);
  } else {
    if (!reverseCoins(t)) return { ok: false, text: 'Cannot undo selling ' + name + '. You need ' + unitsText(t.units) + ' to give back.' };
    var st = t.qty && bagEntry(t.itemId);
    if (st) st.qty = Math.min(9999, st.qty + t.qty);
    else C.bag.push(st = t.qty ? { uid: t.entry, itemId: t.itemId, qty: t.qty } : { uid: t.entry, itemId: t.itemId });
    if (t.own) makePersonal(st, t.qty ? t.own : 0);
  }
  C.trades.splice(C.trades.indexOf(t), 1);
  afterTrade();
  return { ok: true, text: t.kind === 'buy' ? 'Returned ' + name + ' and got ' + unitsText(t.units) + ' back.' : 'Got ' + name + ' back and returned ' + unitsText(t.units) + '.' };
}

/* Old "Bought" and "Sold" messages, which an undo or a rest would leave out of date. */
function clearShopNotes() {
  showNote('bagMsg', '');
  document.querySelectorAll('.i-msg').forEach(function (m) { m.hidden = true; });
}

function renderTrades() {
  var host = $('tradeList');
  host.innerHTML = '';
  C.trades.forEach(function (t) {
    var li = el('li', 'trade'), txt = el('span', 'trade-text'), b = el('button', 'btn ghost', 'Undo'), name = tradeName(itemOf(t.itemId), t.qty);
    txt.appendChild(el('strong', null, (t.kind === 'buy' ? 'Bought ' : 'Sold ') + name));
    txt.appendChild(el('span', 'trade-cost', (t.kind === 'buy' ? '\u2212' : '+') + unitsText(t.units)));
    b.type = 'button';
    b.setAttribute('aria-label', 'Undo ' + (t.kind === 'buy' ? 'buying ' : 'selling ') + name);
    b.addEventListener('click', function () { showNote('tradeMsg', undoTrade(t.uid).text); clearShopNotes(); });
    li.appendChild(txt);
    li.appendChild(b);
    host.appendChild(li);
  });
  $('tradeCount').textContent = C.trades.length ? '(' + C.trades.length + ')' : '';
  $('tradeEmpty').hidden = C.trades.length > 0;
}
