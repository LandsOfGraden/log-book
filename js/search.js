/* Finding items by name, closest spelling first. The search box itself is in js/pages/items.js. */

/* Lower case letters and numbers only, so capitals, accents and apostrophes do not matter. */
function plainText(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'\u2018\u2019]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

/* The fewest typing slips (a wrong, missing, extra or swapped letter) between q and the start of word, or any part of it with inside. */
function slips(q, word, inside) {
  var prev2, prev = [], cur, i, j;
  for (j = 0; j <= word.length; j++) prev[j] = inside ? 0 : j;
  for (i = 1; i <= q.length; i++) {
    cur = [i];
    for (j = 1; j <= word.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (q[i - 1] === word[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && q[i - 1] === word[j - 2] && q[i - 2] === word[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
    }
    prev2 = prev;
    prev = cur;
  }
  return Math.min.apply(null, prev);
}

/* How many slips a typed word may have. Loose is used only when nothing else was found. */
function slipLimit(len, loose) {
  if (len < 3) return 0;
  if (loose) return len < 5 ? 1 : len < 8 ? 2 : 3;
  return len < 4 ? 0 : len < 7 ? 1 : 2;
}

/* 0 is the same word, then: starts with it, contains it, close to its start, close to part of it. Infinity is no match. */
function wordScore(q, word, loose) {
  if (q === word) return 0;
  if (word.indexOf(q) === 0) return 1;
  if (q.length > 1 && word.indexOf(q) > 0) return 2;
  var max = slipLimit(q.length, loose), n;
  if (!max) return Infinity;
  n = slips(q, word, false);
  if (n <= max) return 3 + n;
  n = q.length > 4 ? slips(q, word, true) : Infinity;
  return n <= max ? 5 + n : Infinity;
}

/* Lower is closer. Every typed word has to match something in the name or region, or start a weapon's damage type. */
function searchScore(q, it, loose) {
  var name = plainText(it.name), words = name.split(' '), region = it.region ? plainText(it.region) : '';
  if (name === q) return 0;
  if (name.indexOf(q) === 0) return 0.5;
  return q.split(' ').reduce(function (sum, w) {
    var best = wordScore(w, name.replace(/ /g, ''), loose) + 0.2; /* two words typed as one */
    words.forEach(function (x, i) { best = Math.min(best, wordScore(w, x, loose) + Math.min(i, 5) / 100); });
    if (region) best = Math.min(best, wordScore(w, region, loose) + 10);
    if (it.harm && w.length > 2 && it.harm.indexOf(w) === 0) best = Math.min(best, 10);
    return sum + best;
  }, 1);
}

/* Typing a rarity with a name, such as "rare shortsword", shows items in that rarity. */
function typedRarity(text) {
  var words = plainText(text).split(' '), r = words.length > 1 && RARITIES.find(function (x) { return words.indexOf(x.id) >= 0; });
  return r ? r.id : 'common';
}
function searchItems(text, items) {
  var typed = typedRarity(text), q = plainText(text).split(' ').filter(function (w, i, all) { return all.length < 2 || w !== typed; }).join(' '), found = [];
  if (!q) return items;
  [false, true].forEach(function (loose) {
    if (found.length) return;
    items.forEach(function (it, i) {
      var s = searchScore(q, it, loose);
      if (s < Infinity) found.push({ it: it, s: s, len: it.name.length, i: i });
    });
  });
  found.sort(function (a, b) { return a.s - b.s || a.len - b.len || a.i - b.i; });
  return found.map(function (f) { return f.it; });
}
