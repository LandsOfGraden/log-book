/* Every item in the game, and how items are described. */

/* ==== ITEMS: every item is written here, in this order: weapons, armour, implements, ammo, tools, regional items, packs ====
   Each group is added to ITEMS, which the Compendium reads. Ids are made from names (ammo has its own) and are stored in saved characters,
   so renaming an item loses it for characters who own it. Costs and descriptions are in item-info.js. */

/* Multiplier table per weapon: number of matching dice -> multiplier.
   Default is 2 alike = x2, 3 alike = x3, and so on. A weapon can override it
   with the mult extra, e.g. ['Dagger', 'P', 5, 4, { mult: {2:2,3:3,4:5,5:10} }]. */
function defaultMult(n) {
  var m = {};
  for (var k = 2; k <= n; k++) m[k] = k;
  return m;
}

/* What kind of harm a weapon does: [id, name]. Nothing resists or fears a type yet, so it is only shown. */
var HARMS = [['slashing', 'Slashing'], ['piercing', 'Piercing'], ['bludgeoning', 'Bludgeoning']];
/* Weapons, by class: [name, damage type, dice, sides, extras]. S slashing, P piercing, B bludgeoning.
   Extras, all optional: ranged, onehanded (a ranged weapon that needs only one hand), nocrit,
   dmg (damage die, if not the same as sides), mult (crit multipliers), effect. */
var CLASSES = [
  { id: 'A', tone: 'var(--a)', name: 'Class A', blurb: 'Light finesse weapons. Lots of little dice.', weapons: [
    ['Dagger', 'P', 5, 4], ['Dirk', 'P', 5, 4], ['Stiletto', 'P', 5, 4], ['Throwing knife', 'P', 5, 4],
    ['Rapier', 'P', 5, 4], ['Sai', 'P', 5, 4], ['Javelin', 'P', 5, 4],
    ['Kukri', 'S', 5, 4], ['Sickle', 'S', 5, 4], ['Hatchet', 'S', 5, 4], ['Throwing axe', 'S', 5, 4], ['Claws', 'S', 5, 4], ['Whip', 'S', 5, 4],
    ['Club', 'B', 5, 4], ['Blackjack', 'B', 5, 4], ['Knuckledusters', 'B', 5, 4], ['Nunchaku', 'B', 5, 4], ['Crafting hammer', 'B', 5, 4], ['Wrench', 'B', 5, 4],
    ['Shortbow', 'P', 5, 4, { ranged: true }], ['Repeater crossbow', 'P', 5, 4, { ranged: true, onehanded: true, nocrit: true }], ['Sling', 'B', 5, 4, { ranged: true }] ] },
  { id: 'B', tone: 'var(--b)', name: 'Class B', blurb: 'Versatile weapons. A balanced handful.', weapons: [
    ['Shortsword', 'P', 4, 6], ['Scimitar', 'S', 4, 6], ['Cutlass', 'S', 4, 6], ['Saber', 'S', 4, 6],
    ['Spear', 'P', 4, 6], ['Trident', 'P', 4, 6], ['Pitchfork', 'P', 4, 6], ['Mace', 'B', 4, 6],
    ['Longsword', 'S', 3, 8], ['Katana', 'S', 3, 8], ['Broadsword', 'S', 3, 8], ['Battleaxe', 'S', 3, 8],
    ['War pick', 'P', 3, 8], ['Warhammer', 'B', 3, 8], ['Flail', 'B', 3, 8], ['Morningstar', 'B', 3, 8],
    ['Recurve bow', 'P', 4, 6, { ranged: true }], ['Longbow', 'P', 3, 8, { ranged: true }], ['Crossbow', 'P', 3, 8, { ranged: true }] ] },
  { id: 'C', tone: 'var(--c)', name: 'Class C', blurb: 'Heavy two-handed hitters. Few dice, big numbers.', weapons: [
    ['Greataxe', 'S', 2, 12], ['Greatsword', 'S', 2, 12], ['Halberd', 'S', 2, 12], ['Glaive', 'S', 2, 12], ['Scythe', 'S', 2, 12],
    ['Pike', 'P', 2, 12], ['Lance', 'P', 2, 12],
    ['Greathammer', 'B', 2, 12], ['Maul', 'B', 2, 12], ['Greatclub', 'B', 2, 12], ['Heavy flail', 'B', 2, 12],
    ['Greatbow', 'P', 2, 12, { ranged: true }], ['Heavy crossbow', 'P', 2, 12, { ranged: true }] ] }
];
var ITEMS = [], ITEM_BY_ID = {};
CLASSES.forEach(function (c) {
  c.weapons.forEach(function (w) {
    var x = w[4] || {}, harm = HARMS.find(function (h) { return h[1][0] === w[1]; });
    var it = { id: slug(w[0]), name: w[0], harm: harm[0], harmName: harm[1], n: w[2], s: w[3], mult: x.mult || defaultMult(w[2]), dmg: x.dmg || w[3], effect: x.effect || null, category: 'weapon', type: x.ranged ? 'ranged' : 'melee', onehanded: !!x.onehanded, nocrit: !!x.nocrit, cls: c };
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
/* Shields go in the off hand, so they rule out two-handed weapons. at is added to the armour's AT. */
var SHIELD_CLASS = { id: 'Shield', tone: 'var(--gold)', name: 'Shields' };
var SHIELDS = [['Buckler', 1], ['Round shield', 2], ['Tower shield', 3]];
SHIELDS.forEach(function (s) {
  var it = { id: slug(s[0]), name: s[0], kind: 'shield', category: 'shield', at: s[1], n: 0, s: 0, mult: {}, cls: SHIELD_CLASS };
  ITEMS.push(it);
  ITEM_BY_ID[it.id] = it;
});
/* Implements: the dice (n, s) rolled to cast spells. They cannot attack, so the item's own n stays 0.
   bothHands: carried in one hand, but the other must be empty to cast. carry: keeps the lowest die for the next cast. pool: multiplies the Spirit pool.
   trick: once per roll, change one die that has not been cast yet (reroll it or split it in two). flip is once per turn and only turns a 1 into the highest number.
   refund and over: Energy given back by an exact match, and added when over the Target Number. safe: a failed roll costs no Energy.
   blood: Health per Energy when paying for a damage spell with Health. burst: each highest roll adds one more die. excess: half of what goes over the Target Number is added to damage or healing. */
var IMPLEMENTS = [
  { name: 'Wand', cls: 'A', n: 5, s: 4, text: '' },
  { name: 'Focus', cls: 'A', n: 4, s: 6, text: '' },
  { name: 'Tome', cls: 'B', n: 3, s: 8, bothHands: true, carry: true, text: 'Carries your lowest die over to your next cast.' },
  { name: 'Staff', cls: 'C', n: 2, s: 12, twohand: true, pool: 2, text: 'Doubles your Spirit pool.' },
  { name: 'Prism', cls: 'A', n: 5, s: 4, trick: 'split', text: 'Once per roll, split one die into two smaller ones that add up to it.' },
  { name: 'Rod', cls: 'A', n: 4, s: 6, trick: 'reroll', text: 'Once per roll, reroll one die. The new result stands.' },
  { name: 'Orb', cls: 'A', n: 4, s: 6, refund: 2, over: 1, text: 'An exact match refunds 2 Energy instead of 1. Going over the Target Number costs 1 extra Energy.' },
  { name: 'Hourglass', cls: 'B', n: 3, s: 8, trick: 'flip', text: 'Once per turn, turn a 1 into an 8.' },
  { name: 'Totem', cls: 'B', n: 3, s: 8, safe: true, text: 'A failed roll costs no Energy.' },
  { name: 'Chalice', cls: 'B', n: 3, s: 8, blood: 2, text: 'Pay for damage spells with Health instead of Energy: 2 Health for each Energy.' },
  { name: 'Stormstaff', cls: 'C', n: 2, s: 12, twohand: true, burst: true, text: 'Each 12 you roll adds one more d12 to that roll.' },
  { name: 'Warstaff', cls: 'C', n: 2, s: 12, twohand: true, excess: true, text: 'Half of what you go over the Target Number by is added to the damage or healing.' }
];
IMPLEMENTS.forEach(function (m) {
  var it = { id: slug(m.name), name: m.name, kind: 'implement', category: 'implement', dice: m, n: 0, s: 0, mult: {}, cls: CLASSES.find(function (c) { return c.id === m.cls; }) };
  ITEMS.push(it);
  ITEM_BY_ID[it.id] = it;
});
/* Casting with no implement: one d20, while one hand is free. Not in ITEMS, because it cannot be owned, bought or equipped. */
var BARE_HANDS = { id: 'bare-hands', name: 'Bare hands', kind: 'implement', category: 'implement', rarity: 'common', dice: { name: 'Bare hands', n: 1, s: 20, text: '' }, n: 0, s: 0, mult: {}, cls: { id: '', tone: CLASSES[1].tone } };
/* Ammo comes in bundles of 10 and stacks in the bag. Each ranged shot uses one, and the ammo class has to match the weapon class.
   Each matching die on the attack makes the coated effect die one size bigger. */
var AMMO_BUNDLE = 10;
var DIE_STEPS = [4, 6, 8, 10, 12, 20];
CLASSES.forEach(function (c) {
  var low = c.id.toLowerCase();
  var basic = { id: 'basic-ammo-' + low, name: 'Class ' + c.id + ' ammo', kind: 'ammo', category: 'ammo', ammo: null, n: 0, s: 0, mult: {}, cls: c };
  var poison = { id: c.id === 'A' ? 'poison-coated-1' : 'poison-coated-1-' + low, name: 'Class ' + c.id + ' poison coated (1)', kind: 'ammo', category: 'ammo', n: 0, s: 0, mult: {}, cls: c,
    ammo: { label: 'Poison', gives: 'poisoned:1:1:Might save 12', die: 4, text: 'Target makes a Might save 12, or is Poisoned (1) for 1 turn.' } };
  [basic, poison].forEach(function (it) { ITEMS.push(it); ITEM_BY_ID[it.id] = it; });
});
/* Tools and supplies, mostly from lifestyles. They sit in the bag and have no numbers. */
var TOOL_CLASS = { id: 'Tool', tone: 'var(--muted)', name: 'Tools' };
var TOOLS = ['Writing tools', 'Spellbook', 'Preserved rations', 'Costume', 'Artisan\u2019s tools', 'Thieves\u2019 tools', 'Sailor\u2019s gear', 'Ritual components',
  'Ledger', 'Scales', 'Fine clothes', 'Tent', 'Travel rations', 'Disguise kit', 'Healer\u2019s kit', 'Pickaxe', 'Lantern', 'Farming tools', 'Map case', 'Compass', 'Tinkerer\u2019s kit',
  'Seal of office', 'Fine attire', 'Animal care supplies', 'Soul Crafter\u2019s apprentice tools',
  'Rope', 'Blueprints', 'Prototype gadget', 'Animal whistle', 'Blank core'];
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
/* Regional items, sold in one part of the world: [region, [names]]. The Compendium can show one region at a time, in this order.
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
/* Rarity: everything that can be equipped has one. [id, name, damage dice a weapon rolls, how many times the common price].
   Weapons come in all five: ITEMS lists the common one, and the others (ids such as "shortsword-rare") are only in ITEM_BY_ID.
   Armour, shields and implements get theirs from TIER_BONUS below. A pack's version is its rarity: (2) is uncommon. */
var RARITIES = [['common', 'Common', 1, 1], ['uncommon', 'Uncommon', 2, 3], ['rare', 'Rare', 3, 10], ['epic', 'Epic', 4, 30], ['legendary', 'Legendary', 5, 100]]
  .map(function (r) { return { id: r[0], name: r[1], dice: r[2], price: r[3] }; });
/* What each tier above common adds. Armour: AT and DT. Shield: AT only.
   Implement: damage or healing of every spell cast with it (power). */
var TIER_BONUS = {
  armour: { uncommon: 1, rare: 2, epic: 3, legendary: 4 },
  shield: { uncommon: 1, rare: 2, epic: 3, legendary: 4 },
  implement: { uncommon: 1, rare: 2, epic: 3, legendary: 4 }
};
/* Armour and shields climb in price much faster from rare on, so the best ones belong to the late game. */
var GUARD_PRICE = { uncommon: 3, rare: 20, epic: 150, legendary: 1000 };
ITEMS.forEach(function (it) {
  if (['weapon', 'armour', 'shield', 'implement', 'pack'].indexOf(it.category) < 0) return;
  it.rarity = RARITIES[(it.tier || 1) - 1];
  if (it.category === 'pack') return;
  var bonus = TIER_BONUS[it.category];
  RARITIES.slice(1).forEach(function (r) {
    var plus = bonus && bonus[r.id];
    if (bonus && !plus) return;
    var v = Object.assign({}, it, { id: it.id + '-' + r.id, base: it.id, rarity: r, priceTimes: r.price,
      name: r.name + ' ' + it.name.replace(/^Basic (.)/, function (m, c) { return c.toUpperCase(); }) });
    if (it.category === 'armour') { v.at += plus; v.dt += plus; }
    if (it.category === 'shield') v.at += plus;
    if (it.category === 'implement') v.power = plus;
    else if (bonus) v.priceTimes = GUARD_PRICE[r.id];
    ITEM_BY_ID[v.id] = v;
  });
});
/* The tiers an item comes in. A pack has only its own. */
function tiersOf(it) { return RARITIES.filter(function (r) { return r === RARITIES[0] ? it.category !== 'pack' && it.rarity : ITEM_BY_ID[(it.base || it.id) + '-' + r.id]; }); }
/* Such as "+2 to spell damage and healing", or '' for a common implement. */
function powerText(it) { return it.power ? '+' + it.power + ' to spell damage and healing' : ''; }
/* The same item in another rarity, or its common one if it has no such tier. */
function inRarity(it, rarityId) { return ITEM_BY_ID[(it.base || it.id) + '-' + rarityId] || ITEM_BY_ID[it.base || it.id] || it; }
/* A weapon's damage dice, such as "3d6". */
function dmgDice(w) { return w.rarity.dice + 'd' + w.dmg; }
/* Cost, weight and description, which every rarity of an item shares. */
function infoOf(it) { return ITEM_INFO[it.base || it.id]; }
/* Colours the name of anything better than common. */
function rarityTint(node, it) { if (it.rarity && it.rarity !== RARITIES[0]) node.classList.add('rar', 'rar-' + it.rarity.id); return node; }
/* Such as "+1 Athletics, +1 Survival, +1 Perception". */
function packText(it) { return it.skills.map(function (s) { return '+' + it.tier + ' ' + skillName(s); }).join(', '); }
var UNKNOWN = { id: '?', name: 'Unknown item', n: 0, s: 0, mult: {}, cls: { id: '?', tone: 'var(--muted)' } };
function itemOf(id) { return ITEM_BY_ID[id] || UNKNOWN; }

var CLASS_STAT_LABEL = { A: 'Agi', B: 'Agi or Might', C: 'Might' };

var DMG_STAT_LABEL = { A: 'Agi', B: 'the higher of Agi or Might', C: 'Might' };
function dmgText(it) {
  if (it.kind === 'ammo') return it.ammo ? it.ammo.label + ' d' + it.ammo.die + ', bigger with each matching die' : '';
  if (it.kind === 'implement') return [it.dice.text, it.power ? powerText(it) + '.' : ''].filter(Boolean).join(' ');
  if (it.tune) return tuneById(it.tune).text;
  if (!it.n) return '';
  return it.harmName + ' damage ' + dmgDice(it) + ' + ' + (DMG_STAT_LABEL[it.cls.id] || '');
}

/* An item's price, such as "20 Marks". */
function costText(it) {
  var units = priceUnits(it);
  return units ? unitsText(units) : it.found ? 'Found, not sold' : 'No price yet';
}
function itemDesc(it) { return ((infoOf(it) && infoOf(it).text) || 'Description to be added at a later date.') + (it.kind === 'pack' ? ' ' + packText(it) + '.' : ''); }

function itemMeta(it) { return (it.rarity ? it.rarity.name + ' \u00B7 ' : '') + itemKindText(it); }
function itemKindText(it) {
  if (it.kind === 'armour') return it.weight + ' armour \u00B7 AT ' + it.at + ' \u00B7 DT ' + (it.dt == null ? '\u2014' : it.dt);
  if (it.kind === 'shield') return 'Shield \u00B7 Off hand \u00B7 +' + it.at + ' AT';
  if (it.kind === 'ammo') return 'Ammo \u00B7 Class ' + it.cls.id + ' weapons \u00B7 ' + AMMO_BUNDLE + ' per bundle' + (it.ammo ? ' \u00B7 ' + it.ammo.text : '');
  if (it.kind === 'implement') return 'Implement \u00B7 Class ' + it.cls.id + ' \u00B7 ' + (it.dice.twohand ? 'Two handed' : 'One hand' + (it.dice.bothHands ? ', both to cast' : '')) + ' \u00B7 ' + it.dice.n + 'd' + it.dice.s;
  if (it.kind === 'pack') return 'Pack slot \u00B7 ' + packText(it);
  if (it.tune) return 'Instrument \u00B7 ' + tuneById(it.tune).name + ' \u00B7 Needs Charisma ' + tuneById(it.tune).cha;
  if (it.region) return 'Regional item \u00B7 ' + it.region;
  if (it.kind === 'tool') return 'Tools and supplies';
  if (!it.n) return 'Not in the item list';
  var mods = it.nocrit ? '' : Object.keys(it.mult).sort(function (x, y) { return x - y; })
    .map(function (k) { return '×' + it.mult[k]; }).join(' ');
  return (it.type === 'ranged' ? 'Ranged' + (it.onehanded ? ' (one-handed)' : ' (both hands)') : 'Melee') + ' \u00B7 ' + it.harmName + ' \u00B7 Class ' + it.cls.id + ' \u00B7 ' + (CLASS_STAT_LABEL[it.cls.id] || '') + ' · ' + it.n + 'd' + it.s + (mods ? ' · Match ' + mods : '') + (it.nocrit ? ' · No crit' : '');
}
