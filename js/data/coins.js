/* The currency of Graden, from the smallest coin to the largest.
   units is what one coin is worth in Shards, so sums stay whole numbers: 10 Shards make 1 Mark.
   Ids are stored in saved characters: keep them the same if a name changes. */
var COINS = [
  { id: 'shard', name: 'Shard', units: 1 },
  { id: 'mark', name: 'Mark', units: 10 },
  { id: 'crest', name: 'Crest', units: 100 },
  { id: 'crown', name: 'Crown', units: 1000 },
  { id: 'relic', name: 'Relic', units: 10000 }
];
var MARK_UNITS = 10, COIN_MAX = 999999;
/* The share of an item's price you get for selling it: 0.5 is 50%. */
var SELL_RATE = 0.5;
