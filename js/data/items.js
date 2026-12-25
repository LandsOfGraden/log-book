/* Every item in the game, and how items are described. */

/* ==== ITEMS: every item is written here, in this order: weapons, armour, implements, ammo, tools, regional items, packs ====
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
var TOOLS = ['Writing tools', 'Spellbook', 'Preserved rations', 'Costume', 'Artisan\u2019s tools', 'Thieves\u2019 tools', 'Sailor\u2019s gear', 'Ritual components',
  'Ledger', 'Scales', 'Fine clothes', 'Tent', 'Travel rations', 'Disguise kit', 'Healer\u2019s kit', 'Pickaxe', 'Lantern', 'Farming tools', 'Map case', 'Compass', 'Tinkerer\u2019s kit',
  'Seal of office', 'Fine attire', 'Animal care supplies', 'Soul Crafter\u2019s apprentice tools'];
TOOLS.forEach(function (n) {
  var it = { id: slug(n), name: n, kind: 'tool', category: 'tool', n: 0, s: 0, mult: {}, cls: TOOL_CLASS };
  ITEMS.push(it);
  ITEM_BY_ID[it.id] = it;
});
/* Instruments, played from the bag to perform: [name, the tune it plays, from performance.js]. */
var INSTRUMENT_CLASS = { id: 'Instrument', tone: 'var(--gold)', name: 'Instruments' };
var INSTRUMENTS = [['Lute', 'harmony'], ['Harp', 'harmony'], ['Flute', 'battle-hymn'], ['Strings', 'battle-hymn'], ['Drum', 'pulse-of-war'], ['Horn', 'horn-of-valor']];
INSTRUMENTS.forEach(function (n) {
  var it = { id: slug(n[0]), name: n[0], kind: 'instrument', category: 'instrument', tune: n[1], n: 0, s: 0, mult: {}, cls: INSTRUMENT_CLASS };
  ITEMS.push(it);
  ITEM_BY_ID[it.id] = it;
});
/* Regional items, sold in one part of the world: [region, [names]]. The Items page can show one region at a time, in this order.
   They are used by hand, like tools: their bonuses are described, not added to rolls. */
var REGIONS = [
  ['Kybari', ['Waterproof ration', 'Grip-shoes', 'Rain wraps']],
  ['Ferrudia', ['Cooling scarf', 'Cold salts', 'Dust goggles']],
  ['Verdaan', ['Insect warding oil', 'Machete']],
  ['Sypiyria', ['Fur kits', 'Everburn bricks', 'Ice spikes']],
  ['Waypoint', ['Transit pass', 'District map', 'Wayman attire']]
];
var REGION_CLASS = { id: 'Regional', tone: 'var(--gold)', name: 'Regional items' };
REGIONS.forEach(function (r) {
  r[1].forEach(function (n) {
    var it = { id: slug(n), name: n, kind: 'tool', category: 'regional', region: r[0], n: 0, s: 0, mult: {}, cls: REGION_CLASS };
    ITEMS.push(it);
    ITEM_BY_ID[it.id] = it;
  });
});
/* Packs: everything an adventurer needs for one kind of goal, worn in the Pack slot. [name, the skills it improves].
   Each comes in every version of PACK_TIERS: version 1 adds +1 to its skills, and "(2)" adds +2. Versions above 1 are found, not sold. */
var PACK_TIERS = [1, 2];
var PACKS = [
  ['Explorer\u2019s Pack', ['athletics', 'survival', 'perception']],
  ['Scout\u2019s Pack', ['stealth', 'acrobatics', 'perception']],
  ['Mage Satchel', ['aether', 'lore', 'insight']],
  ['Scholar\u2019s Case', ['lore', 'investigation', 'insight']],
  ['Medic\u2019s Kit', ['medicine', 'insight', 'survival']],
  ['Hunter\u2019s Pack', ['survival', 'perception', 'stealth']],
  ['Diplomat\u2019s Case', ['charm', 'insight', 'performance']],
  ['Trickster\u2019s Pouch', ['deception', 'stealth', 'performance']],
  ['Enforcer\u2019s Kit', ['intimidation', 'endurance', 'athletics']],
  ['Performer\u2019s Bag', ['performance', 'charm', 'deception']],
  ['Investigator\u2019s Satchel', ['investigation', 'perception', 'insight']],
  ['Tinkerer\u2019s Toolbox', ['tinkering', 'investigation', 'lore']],
  ['Soldier\u2019s Pack', ['athletics', 'endurance', 'intimidation']],
  ['Shadow Kit', ['stealth', 'acrobatics', 'deception']],
  ['Pathfinder\u2019s Pack', ['survival', 'athletics', 'perception']]
];
var PACK_CLASS = { id: 'Pack', tone: 'var(--a)', name: 'Packs' };
PACK_TIERS.forEach(function (tier) {
  PACKS.forEach(function (p) {
    var n = p[0] + (tier > 1 ? ' (' + tier + ')' : '');
    var it = { id: slug(n), name: n, kind: 'pack', category: 'pack', tier: tier, skills: p[1], found: tier > 1, n: 0, s: 0, mult: {}, cls: PACK_CLASS };
    ITEMS.push(it);
    ITEM_BY_ID[it.id] = it;
  });
});
/* Such as "+1 Athletics, +1 Survival, +1 Perception". */
function packText(it) { return it.skills.map(function (s) { return '+' + it.tier + ' ' + skillName(s); }).join(', '); }
var UNKNOWN = { id: '?', name: 'Unknown item', n: 0, s: 0, mult: {}, cls: { id: '?', tone: 'var(--muted)' } };
function itemOf(id) { return ITEM_BY_ID[id] || UNKNOWN; }

var CLASS_STAT_LABEL = { A: 'Agi', B: 'Agi or Might', C: 'Might' };

var DMG_STAT_LABEL = { A: 'half Agi', B: 'half the higher of Agi or Might', C: 'half Might' };
function dmgText(it) {
  if (it.kind === 'ammo') return it.ammo ? it.ammo.label + ' d' + it.ammo.die + ', bigger with each matching die' : '';
  if (it.kind === 'implement') return it.dice.text;
  if (it.tune) return tuneById(it.tune).text;
  if (!it.n) return '';
  return 'Damage d' + it.dmg + ' + ' + (DMG_STAT_LABEL[it.cls.id] || '');
}

/* An item's price, such as "20 Marks". */
function costText(it) {
  var info = ITEM_INFO[it.id];
  return info && info.cost ? marksText(info.cost) : it.found ? 'Found, not sold' : 'No price yet';
}
function itemDesc(it) { return ((ITEM_INFO[it.id] && ITEM_INFO[it.id].text) || 'Description to be added at a later date.') + (it.kind === 'pack' ? ' ' + packText(it) + '.' : ''); }

function itemMeta(it) {
  if (it.kind === 'armour') return it.weight + ' armour \u00B7 AT ' + it.at + ' \u00B7 DT ' + (it.dt == null ? '\u2014' : it.dt);
  if (it.kind === 'ammo') return 'Ammo \u00B7 Class ' + it.cls.id + ' weapons \u00B7 ' + AMMO_BUNDLE + ' per bundle' + (it.ammo ? ' \u00B7 ' + it.ammo.text : '');
  if (it.kind === 'implement') return 'Implement \u00B7 Class ' + it.cls.id + ' \u00B7 ' + (it.dice.twohand ? 'Two handed' : 'One hand' + (it.dice.bothHands ? ', both to cast' : '')) + ' \u00B7 ' + it.dice.n + 'd' + it.dice.s;
  if (it.kind === 'pack') return 'Pack slot \u00B7 ' + packText(it);
  if (it.tune) return 'Instrument \u00B7 ' + tuneById(it.tune).name + ' \u00B7 Needs Charisma ' + tuneById(it.tune).cha;
  if (it.region) return 'Regional item \u00B7 ' + it.region;
  if (it.kind === 'tool') return 'Tools and supplies';
  if (!it.n) return 'Not in the item list';
  var mods = it.nocrit ? '' : Object.keys(it.mult).sort(function (x, y) { return x - y; })
    .map(function (k) { return '×' + it.mult[k]; }).join(' ');
  return (it.type === 'ranged' ? 'Ranged' + (it.onehanded ? ' (one-handed)' : ' (both hands)') : 'Melee') + ' \u00B7 Class ' + it.cls.id + ' \u00B7 ' + (CLASS_STAT_LABEL[it.cls.id] || '') + ' · ' + it.n + 'd' + it.s + (mods ? ' · Match ' + mods : '') + (it.nocrit ? ' · No crit' : '');
}
