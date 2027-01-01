/* The player's side of what the GM does outside attacks: changes to their character, scenes to read and shops to visit. The GM's side is in js/gm-party.js, js/gm-lib.js and js/gm-shops.js. */

var BUYS_MAX = 4; /* purchases that may wait for the GM's device at once */

function sesPlaying() { return SES.role === 'player' && !!SES.fight && C.id === SES.cid; }

/* ---- changes to the character ---- */
function myOrders() { return SES.fight ? SES.fight.orders.filter(function (o) { return o.to === SES.uid; }) : []; }
/* The ones carried out that the GM's device has not dropped yet. Sent back so that it does. */
function ordersDid() { return myOrders().filter(function (o) { return SES.seen.indexOf(o.id) >= 0; }).map(function (o) { return o.id; }); }
/* Carries out new orders once each. Called with every update, and when the player switches back to the character who joined. */
function ordersArrive() {
  if (!sesPlaying()) return;
  myOrders().forEach(function (o) {
    if (SES.seen.indexOf(o.id) >= 0) return;
    SES.seen = SES.seen.concat(o.id).slice(-SES_SEEN);
    sesSave();
    $('orderSays').appendChild(el('p', null, doOrder(o)));
    $('orderPop').hidden = $('orderBack').hidden = false;
    buzz(80);
    playLand();
    sesTouched();
  });
}
function resourceText(id) { return ({ health: 'Health ', energy: 'Energy ' })[id] + Math.max(0, maxOf(id) - (C.lost[id] || 0)) + ' / ' + maxOf(id) + '.'; }
/* Runs a change that reports through the message on the Character page, and returns that message. */
function withMessage(fn) { showNote('resMsg', ''); fn(); return $('resMsg').hidden ? '' : ' ' + $('resMsg').textContent; }
function doOrder(o) {
  var t = '';
  if (o.k === 'dmg') { t = withMessage(function () { hurtHealth(o.n); }); return 'You take ' + o.n + ' damage.' + (t || ' ' + resourceText('health')); }
  if (o.k === 'heal') { hurtHealth(-o.n); return 'You are healed for ' + o.n + '. ' + resourceText('health'); }
  if (o.k === 'tire' || o.k === 'rest-up') { changeEnergy(o.k === 'tire' ? o.n : -o.n); return 'You ' + (o.k === 'tire' ? 'lose ' : 'regain ') + o.n + ' Energy. ' + resourceText('energy'); }
  if (o.k === 'pay' || o.k === 'fee') {
    var n = o.k === 'fee' ? Math.min(o.n, wealthOf(C)) : o.n, ok = !n || (o.k === 'pay' ? gainCoins(C.coins, n) : loseCoins(C.coins, n));
    afterTrade();
    renderWealth();
    return !ok ? 'The GM gives you ' + unitsText(n) + ', but you cannot carry any more coins.' : (o.k === 'pay' ? 'You receive ' : 'You lose ') + unitsText(n) + '.';
  }
  if (o.k === 'fat') { setFatigue(Math.max(0, C.fatigue + o.n)); return C.fatigue ? 'Your fatigue is now level ' + C.fatigue + ', ' + FATIGUE[C.fatigue - 1].name + '.' : 'You are no longer fatigued.'; }
  if (o.k === 'wound') { if (C.wounds.length >= WOUNDS.length) return 'You cannot take any more wounds.'; t = gainWound(); woundsChanged(t); return 'You are wounded. ' + t; }
  if (o.k === 'mend') { if (!C.wounds.length) return 'You have no wounds to heal.'; var w = woundInfo(C.wounds.pop()); woundsChanged(''); return (w ? w.name : 'A wound') + ' is healed.'; }
  if (o.k === 'cond' && condUntag(o.x)) return giveCond(condUntag(o.x).id, Math.max(0, Math.min(COND_TURNS, o.n)), condUntag(o.x).lv);
  if (o.k === 'uncond' && condById(o.x)) { C.conds = condDrop(C.conds, o.x); condsChanged(''); return 'You are no longer ' + condById(o.x).name.toLowerCase() + '.'; }
  if (o.k === 'rest' || o.k === 'full') return withMessage(function () { takeRest(o.k === 'full'); }).trim();
  if (o.k === 'item') { var it = itemOf(o.x); if (it.id !== o.x) return 'The GM gave you something this version of the app does not know. Refresh the page.'; addToBag(it); persist(); renderChar(); updateOwned(); return 'You receive ' + tradeName(it, it.kind === 'ammo' ? AMMO_BUNDLE : 0) + '. It is in your bag.'; }
  return '\u201C' + o.x + '\u201D';
}
$('orderOk').addEventListener('click', function () { $('orderPop').hidden = $('orderBack').hidden = true; $('orderSays').innerHTML = ''; });

/* ---- scenes ---- */
function openScene() { $('sceneSheet').hidden = $('sceneBack').hidden = false; $('sceneDone').focus({ preventScroll: true }); }
function closeScene() { $('sceneSheet').hidden = $('sceneBack').hidden = true; }
['sceneDone', 'sceneBack'].forEach(function (id) { $(id).addEventListener('click', closeScene); });
$('sesScene').addEventListener('click', openScene);

/* ---- shops ---- */
/* The open shop, if this player may visit it. */
function myShop() { var s = sesPlaying() ? SES.fight.shop : null; return s && (s.to === 'all' || s.to === SES.uid) ? s : null; }
/* How many are left, counting this player's own purchases that the GM's device has not taken off yet. -1 is no limit. */
function shopLeft(shop, row) {
  if (row[2] < 0) return -1;
  return Math.max(0, row[2] - SES.buys.filter(function (b) { return b[1] === shop.id + '|' + row[0]; }).reduce(function (n, b) { return n + b[2]; }, 0));
}
function shopBuy(shop, row) {
  var it = itemOf(row[0]);
  if (SES.state !== 'on') return 'You are not connected. Try again in a moment.';
  if (SES.buys.length >= BUYS_MAX) return 'Your last purchases are still being recorded. Try again in a moment.';
  if (!shopLeft(shop, row)) return 'That is sold out.';
  var r = buyItem(it, row[1]);
  if (r.ok) {
    SES.buys = SES.buys.concat([[newUid(), shop.id + '|' + it.id, 1]]);
    sesSave();
    sesTouched();
  }
  return r.text;
}
function renderVisit() {
  var s = myShop(), host = $('shopRows');
  if (!s) return;
  $('shopTitle').textContent = s.name;
  $('shopNote').textContent = s.note;
  $('shopNote').hidden = !s.note;
  $('shopOwn').hidden = !s.own;
  $('shopPurse').textContent = 'You have ' + unitsText(wealthOf(C)) + '.';
  host.innerHTML = '';
  s.rows.forEach(function (row) {
    var it = itemOf(row[0]), left = shopLeft(s, row), li = el('li', 'item visit'), b;
    li.style.setProperty('--tone', it.cls.tone);
    li.appendChild(rarityTint(el('span', 'i-name', tradeName(it, it.kind === 'ammo' ? AMMO_BUNDLE : 0)), it));
    li.appendChild(el('span', 'i-meta', itemMeta(it) + ' \u00B7 Weight ' + itemWeight(it) + (left < 0 ? '' : left ? ' \u00B7 ' + left + ' left' : ' \u00B7 Sold out')));
    if (dmgText(it)) li.appendChild(el('span', 'i-dmg', dmgText(it)));
    b = gmBtn(unitsText(row[1]), 'btn', function () {
      showNote('shopMsg', shopBuy(s, row));
      renderVisit();
      var again = host.querySelector('[data-buy="' + it.id + '"]');
      if (again) again.focus({ preventScroll: true });
    }, 'Buy ' + it.name + ' for ' + unitsText(row[1]));
    b.dataset.buy = it.id;
    b.disabled = !left;
    li.appendChild(b);
    host.appendChild(li);
  });
}
function openVisit() { showNote('shopMsg', ''); renderVisit(); $('shopSheet').hidden = $('shopBack').hidden = false; $('shopDone').focus({ preventScroll: true }); }
function closeVisit() { $('shopSheet').hidden = $('shopBack').hidden = true; }
['shopDone', 'shopBack'].forEach(function (id) { $(id).addEventListener('click', closeVisit); });
$('sesShop').addEventListener('click', openVisit);
$('shopToBag').addEventListener('click', function () { closeVisit(); goTo('gear'); $('bagOwn').scrollIntoView({ block: 'center' }); });
var ownShown = ''; /* the market the bag was last drawn for */

/* Called with every update from the GM. New scenes and shops open by themselves, unless something else is open. */
function gmSends() {
  /* Hits and purchases the GM's device has recorded no longer need to be sent. */
  var got = SES.fight ? SES.fight.got : [], waiting = SES.hits.length + SES.buys.length;
  SES.hits = SES.hits.filter(function (h) { return got.indexOf(h[0]) < 0; });
  SES.buys = SES.buys.filter(function (b) { return got.indexOf(b[0]) < 0; });
  if (SES.hits.length + SES.buys.length !== waiting || ordersDid().length) sesTouched();
  var scene = sesPlaying() ? SES.fight.scene : null, shop = myShop();
  if (scene) {
    $('sceneTitle').textContent = scene.name;
    $('sceneText').textContent = scene.read;
    if (SES.sceneId !== scene.uid) { SES.sceneId = scene.uid; buzz(60); if (!sheetOpen()) openScene(); }
  } else { SES.sceneId = ''; closeScene(); }
  $('sesScene').hidden = !scene;
  $('sesScene').textContent = scene ? 'Read: ' + scene.name : '';
  if (shop) {
    if (SES.shopAt !== shop.at) { SES.shopAt = shop.at; buzz(60); if (!sheetOpen()) openVisit(); }
    if (!$('shopSheet').hidden) renderVisit();
  } else { SES.shopAt = ''; closeVisit(); }
  var market = ownMarket() ? shop.id + shop.name : '';
  if (market !== ownShown) { ownShown = market; renderBagList(); }
  $('sesShop').hidden = !shop;
  $('sesShop').textContent = shop ? 'Visit ' + shop.name : '';
  mapArrives();
}
