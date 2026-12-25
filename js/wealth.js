/* A character's coins: how many of each they carry, and adding, spending and making change. */

var coinPick = 'mark', coinRefs = {};

/* Coins read from a save or an imported file. */
function normCoins(d) {
  var out = {};
  COINS.forEach(function (c) {
    var n = Math.floor(Number(d && typeof d === 'object' ? d[c.id] : 0));
    out[c.id] = n > 0 ? Math.min(COIN_MAX, n) : 0;
  });
  return out;
}
/* Everything carried, in Shards. */
function wealthOf(c) { return COINS.reduce(function (sum, x) { return sum + c.coins[x.id] * x.units; }, 0); }
/* A value as money, such as $0.1 for a Shard. One Mark is $1. */
function moneyText(units) { return '$' + (units / MARK_UNITS).toLocaleString('en', { maximumFractionDigits: 1 }); }
function coinText(n, coin) { return n.toLocaleString('en') + ' ' + coin.name + (n === 1 ? '' : 's'); }

/* An amount in Marks as the largest coins that fit: [{ coin, n }], largest first. */
function marksToCoins(marks) {
  var left = Math.round(marks * MARK_UNITS), out = [];
  COINS.slice().reverse().forEach(function (c) {
    var n = Math.floor(left / c.units);
    if (n) { out.push({ coin: c, n: n }); left -= n * c.units; }
  });
  return out;
}
/* An amount as Marks, such as "20 Marks" or "12.5 Marks". Every price is shown this way. */
function marksText(marks) { return marks.toLocaleString('en', { maximumFractionDigits: 1 }) + (marks === 1 ? ' Mark' : ' Marks'); }

/* Takes n of a coin out of purse. Short of that coin, it breaks a larger one for change, then uses smaller ones.
   Returns the change as {coinId: count}, or null when there is not enough wealth, leaving the purse alone. */
function payCoins(purse, coin, n) {
  var owed = n * coin.units, change = {}, at = COINS.indexOf(coin);
  if (COINS.reduce(function (sum, x) { return sum + purse[x.id] * x.units; }, 0) < owed) return null;
  function take(x, most) { var k = Math.min(purse[x.id], most); purse[x.id] -= k; owed -= k * x.units; }
  take(coin, n);
  COINS.slice(at + 1).forEach(function (x) { if (owed > 0) take(x, Math.ceil(owed / x.units)); });
  COINS.slice(0, at).reverse().forEach(function (x) { if (owed > 0) take(x, Math.floor(owed / x.units)); });
  COINS.slice().reverse().forEach(function (x) {
    var k = owed < 0 ? Math.floor(-owed / x.units) : 0;
    if (k) { change[x.id] = k; purse[x.id] += k; owed += k * x.units; }
  });
  return change;
}

function buildWealth() {
  var host = $('coinGrid');
  COINS.forEach(function (c) {
    var b = el('button', 'coin'), val = el('span', 'coin-val');
    b.type = 'button';
    b.appendChild(val);
    b.appendChild(el('span', 'coin-name', c.name));
    b.appendChild(el('span', 'coin-worth', moneyText(c.units)));
    b.addEventListener('click', function () { coinPick = c.id; showNote('coinMsg', ''); renderWealth(); });
    host.appendChild(b);
    coinRefs[c.id] = { btn: b, val: val };
  });
  $('coinAdd').addEventListener('click', function () { changeCoins(false); });
  $('coinSpend').addEventListener('click', function () { changeCoins(true); });
}

function renderWealth() {
  COINS.forEach(function (c) {
    var r = coinRefs[c.id], n = C.coins[c.id];
    r.val.textContent = n.toLocaleString('en');
    r.val.classList.toggle('long', n > 999);
    r.btn.classList.toggle('none', !n);
    r.btn.setAttribute('aria-pressed', c.id === coinPick ? 'true' : 'false');
    if (c.id === coinPick) $('coinAmtLabel').textContent = c.name + 's';
  });
  $('wealthTotal').textContent = '(' + unitsText(wealthOf(C)) + ' in total)';
  $('shopWealth').textContent = 'You have ' + unitsText(wealthOf(C)) + '.';
  renderTrades();
  renderLoad();
}

function changeCoins(spend) {
  var coin = COINS.find(function (c) { return c.id === coinPick; }), n = Number($('coinAmt').value.trim());
  if (!(n > 0) || n !== Math.floor(n)) { showNote('coinMsg', 'Enter a whole number of ' + coin.name + 's.'); return; }
  if (!spend) {
    if (C.coins[coin.id] + n > COIN_MAX) { showNote('coinMsg', 'You can carry up to ' + coinText(COIN_MAX, coin) + '.'); return; }
    C.coins[coin.id] += n;
    showNote('coinMsg', 'Added ' + coinText(n, coin) + '.');
  } else {
    var change = payCoins(C.coins, coin, n);
    if (!change) { showNote('coinMsg', 'Not enough wealth to spend ' + coinText(n, coin) + '.'); return; }
    var back = COINS.filter(function (c) { return change[c.id]; }).reverse().map(function (c) { return coinText(change[c.id], c); });
    showNote('coinMsg', 'Spent ' + coinText(n, coin) + '.' + (back.length ? ' Change from a larger coin: ' + back.join(', ') + '.' : ''));
  }
  $('coinAmt').value = '1';
  persist();
  renderWealth();
}

buildWealth();
