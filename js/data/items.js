/* Every item in the game, and how items are described. */

/* ==== ITEMS: every item is written here, in this order: weapons, armour, implements, ammo, tools ====
   Each group is added to ITEMS, which the Items page reads. Ids are made from names (ammo has its own) and are stored in saved characters,
   so renaming an item loses it for characters who own it. Costs and descriptions are in item-info.js. */

/* Multiplier table per weapon: number of matching dice -> multiplier.
   Default is 2 alike = x2, 3 alike = x3, and so on. A weapon can override it
   with a fourth entry, e.g. ['Dagger',5,4,{2:2,3:3,4:5,5:10}]. */
function defaultMult(n) {
  var m = {};
  for (var k = 2; k <= n; k++) m[k] = k;
  return m;
}

/* Weapons, by class: [name, dice, sides, crit multipliers, damage die, effect, 'ranged', extras]. null means the default. */
var CLASSES = [
  { id: 'A', tone: 'var(--a)', name: 'Class A', blurb: 'Light finesse weapons. Lots of little dice.',
    weapons: [ ['Dagger',5,4], ['Dirk',5,4], ['Stiletto',5,4], ['Throwing knife',5,4], ['Shortbow',5,4,null,null,null,'ranged'], ['Repeater crossbow',5,4,null,null,null,'ranged',{ onehanded: true, nocrit: true }] ] },
  { id: 'B', tone: 'var(--b)', name: 'Class B', blurb: 'Versatile weapons. A balanced handful.',
    weapons: [ ['Shortsword',4,6,null,4], ['Scimitar',4,6], ['Longsword',3,8], ['Katana',3,8], ['Longbow',3,8,null,null,null,'ranged'] ] },
  { id: 'C', tone: 'var(--c)', name: 'Class C', blurb: 'Heavy two-handed hitters. Few dice, big numbers.',
    weapons: [ ['Greataxe',2,12], ['Greatsword',2,12], ['Greathammer',2,12], ['Greatbow',2,12,null,null,null,'ranged'] ] }
];
var ITEMS = [], ITEM_BY_ID = {};
CLASSES.forEach(function (c) {
  c.weapons.forEach(function (w) {
    var it = { id: slug(w[0]), name: w[0], n: w[1], s: w[2], mult: w[3] || defaultMult(w[1]), dmg: w[4] || w[2], effect: w[5] || null, category: 'weapon', type: w[6] || 'melee', onehanded: !!(w[7] && w[7].onehanded), nocrit: !!(w[7] && w[7].nocrit), cls: c };
    ITEMS.push(it);
    ITEM_BY_ID[it.id] = it;
  });
});
/* Armour: Armour Threshold (AT) and Dodge Threshold (DT). */
var ARMOUR_CLASS = { id: 'Armour', tone: 'var(--gold)', name: 'Armour' };
var ARMOURS = [
  { name: 'Basic light armour', weight: 'Light', at: 8, dt: 3 },
  { name: 'Basic medium armour', weight: 'Medium', at: 10, dt: 2 },
  { name: 'Basic heavy armour', weight: 'Heavy', at: 14, dt: 0 }
];
ARMOURS.forEach(function (a) {
  var it = { id: slug(a.name), name: a.name, kind: 'armour', category: 'armour', weight: a.weight, at: a.at, dt: a.dt, n: 0, s: 0, mult: {}, cls: ARMOUR_CLASS };
  ITEMS.push(it);
  ITEM_BY_ID[it.id] = it;
});
/* Implements: the dice (n, s) rolled to cast spells. They cannot attack, so the item's own n stays 0.
   bothHands: carried in one hand, but the other must be empty to cast. carry: keeps the lowest die for the next cast. pool: multiplies the Spirit pool. */
var IMPLEMENTS = [
  { name: 'Wand', cls: 'A', n: 5, s: 4, text: '' },
  { name: 'Focus', cls: 'A', n: 4, s: 6, text: '' },
  { name: 'Tome', cls: 'B', n: 3, s: 8, bothHands: true, carry: true, text: 'Carries your lowest die over to your next cast.' },
  { name: 'Staff', cls: 'C', n: 2, s: 12, twohand: true, pool: 2, text: 'Doubles your Spirit pool.' }
];
IMPLEMENTS.forEach(function (m) {
  var it = { id: slug(m.name), name: m.name, kind: 'implement', category: 'implement', dice: m, n: 0, s: 0, mult: {}, cls: CLASSES.find(function (c) { return c.id === m.cls; }) };
  ITEMS.push(it);
  ITEM_BY_ID[it.id] = it;
});
/* Ammo comes in bundles of 10 and stacks in the bag. Each ranged shot uses one, and the ammo class has to match the weapon class.
   Each matching die on the attack makes the coated effect die one size bigger. */
var AMMO_BUNDLE = 10;
var DIE_STEPS = [4, 6, 8, 10, 12, 20];
CLASSES.forEach(function (c) {
  var low = c.id.toLowerCase();
  var basic = { id: 'basic-ammo-' + low, name: 'Class ' + c.id + ' ammo', kind: 'ammo', category: 'ammo', ammo: null, n: 0, s: 0, mult: {}, cls: c };
  var poison = { id: c.id === 'A' ? 'poison-coated-1' : 'poison-coated-1-' + low, name: 'Class ' + c.id + ' poison coated (1)', kind: 'ammo', category: 'ammo', n: 0, s: 0, mult: {}, cls: c,
    ammo: { label: 'Poison', save: 'Might save 12', turns: 1, die: 4, text: 'Target makes a Might save 12, or is poisoned for 1 turn.' } };
  [basic, poison].forEach(function (it) { ITEMS.push(it); ITEM_BY_ID[it.id] = it; });
});
/* Tools and supplies, mostly from lifestyles. They sit in the bag and have no numbers. */
var TOOL_CLASS = { id: 'Tool', tone: 'var(--muted)', name: 'Tools' };
var TOOLS = ['Writing tools', 'Spellbook', 'Preserved rations', 'Musical instrument', 'Costume', 'Artisan\u2019s tools', 'Thieves\u2019 tools', 'Sailor\u2019s gear', 'Ritual components',
  'Ledger', 'Scales', 'Fine clothes', 'Tent', 'Travel rations', 'Disguise kit', 'Healer\u2019s kit', 'Pickaxe', 'Lantern', 'Farming tools', 'Map case', 'Compass', 'Tinkerer\u2019s kit',
  'Seal of office', 'Fine attire', 'Animal care supplies', 'Soul Crafter\u2019s apprentice tools'];
TOOLS.forEach(function (n) {
  var it = { id: slug(n), name: n, kind: 'tool', category: 'tool', n: 0, s: 0, mult: {}, cls: TOOL_CLASS };
  ITEMS.push(it);
  ITEM_BY_ID[it.id] = it;
});
var UNKNOWN = { id: '?', name: 'Unknown item', n: 0, s: 0, mult: {}, cls: { id: '?', tone: 'var(--muted)' } };
function itemOf(id) { return ITEM_BY_ID[id] || UNKNOWN; }

var CLASS_STAT_LABEL = { A: 'Agi', B: 'Agi or Might', C: 'Might' };

var DMG_STAT_LABEL = { A: 'half Agi', B: 'half the higher of Agi or Might', C: 'half Might' };
function dmgText(it) {
  if (it.kind === 'ammo') return it.ammo ? it.ammo.label + ' d' + it.ammo.die + ', bigger with each matching die' : '';
  if (it.kind === 'implement') return it.dice.text;
  if (!it.n) return '';
  return 'Damage d' + it.dmg + ' + ' + (DMG_STAT_LABEL[it.cls.id] || '');
}

/* An item's price in the largest coins that fit, such as "1 Crest" or "2 Crests, 5 Marks". */
function costText(it) {
  var info = ITEM_INFO[it.id];
  return info && info.cost ? marksText(info.cost) : 'No price yet';
}
function itemDesc(it) { return (ITEM_INFO[it.id] && ITEM_INFO[it.id].text) || 'Description to be added at a later date.'; }

function itemMeta(it) {
  if (it.kind === 'armour') return it.weight + ' armour \u00B7 AT ' + it.at + ' \u00B7 DT ' + (it.dt == null ? '\u2014' : it.dt);
  if (it.kind === 'ammo') return 'Ammo \u00B7 Class ' + it.cls.id + ' weapons \u00B7 ' + AMMO_BUNDLE + ' per bundle' + (it.ammo ? ' \u00B7 ' + it.ammo.text : '');
  if (it.kind === 'implement') return 'Implement \u00B7 Class ' + it.cls.id + ' \u00B7 ' + (it.dice.twohand ? 'Two handed' : 'One hand' + (it.dice.bothHands ? ', both to cast' : '')) + ' \u00B7 ' + it.dice.n + 'd' + it.dice.s;
  if (it.kind === 'tool') return 'Tools and supplies';
  if (!it.n) return 'Not in the item list';
  var mods = it.nocrit ? '' : Object.keys(it.mult).sort(function (x, y) { return x - y; })
    .map(function (k) { return '×' + it.mult[k]; }).join(' ');
  return (it.type === 'ranged' ? 'Ranged' + (it.onehanded ? ' (one-handed)' : ' (both hands)') : 'Melee') + ' \u00B7 Class ' + it.cls.id + ' \u00B7 ' + (CLASS_STAT_LABEL[it.cls.id] || '') + ' · ' + it.n + 'd' + it.s + (mods ? ' · Match ' + mods : '') + (it.nocrit ? ' · No crit' : '');
}
