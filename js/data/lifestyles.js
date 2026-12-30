/* Lifestyles: what a character did before adventuring. Loads after the stats and items. */

/* M1 means 1 point of morale, which adds a 1d4. Until morale has its own rules, every M1 is simply +1d4. */
var M1_DIE = 4;

/* Weapons a lifestyle can start with, as item ids. */
function weaponIds(type) { return ITEMS.filter(function (it) { return it.category === 'weapon' && it.type === type; }).map(function (it) { return it.id; }); }
/* Tools of a trade that can be swung as weapons. Only some lifestyles offer them as starting gear. */
var TRADE_IDS = ['crafting-hammer', 'wrench', 'pitchfork'];
var MELEE_IDS = weaponIds('melee').filter(function (id) { return TRADE_IDS.indexOf(id) < 0; }), RANGED_IDS = weaponIds('ranged');
var HANDY_IDS = MELEE_IDS.filter(function (id) { return itemOf(id).cls.id !== 'C'; }), HEAVY_IDS = MELEE_IDS.filter(function (id) { return itemOf(id).cls.id === 'C'; });
var BOW_IDS = RANGED_IDS.filter(function (id) { return id !== 'sling'; });
/* Ranged weapons for a choice, each with a bundle of the ammo it needs. */
function bowGroups(ids) {
  return CLASSES.map(function (c) { return ['With Class ' + c.id + ' ammo', ids.filter(function (id) { return itemOf(id).cls === c; }), ['basic-ammo-' + c.id.toLowerCase()]]; }).filter(function (g) { return g[1].length; });
}
var BLADE_IDS = ['dagger', 'dirk', 'stiletto', 'throwing-knife', 'rapier', 'kukri', 'shortsword', 'scimitar', 'cutlass', 'saber', 'longsword', 'katana', 'broadsword', 'greatsword'];

/* The introduction above the list in character creation. scenes are shown in italics between the opening and the closing. */
var LIFE_INTRO = {
  title: 'Who are you?',
  opening: [
    'Every hero starts somewhere. Your lifestyle is the sum of your experiences before the adventure begins - the way you earned your keep, the skills you honed, the challenges that shaped you.',
    'It\u2019s not just a title on your sheet; it\u2019s the first chapter of your story. Find the Lifestyles section below.'
  ],
  scenes: [
    'The lightning strikes as you pull the sails to set the mast, narrowly escaping a perilous squall. You breathe in the salt air - another victory for a sailor of the old seas.',
    'At ease, soldier. You look down at the mud-soaked field and realize you\u2019ve finally earned the respect of your commanding officer. The war is far from over, but you are no longer untested.',
    'Here, little one\u2026 you share your morsel of food with the trembling woodland creature. The predator\u2019s howl fades into the forest night - you\u2019ve made a friend, and perhaps a protector.',
    'The crowd roars as you bow low, the spotlight burning warm on your skin. You\u2019ve turned strangers into allies, skeptics into believers - and all it took was one perfect performance.',
    'Your hands ache from the forge\u2019s heat, but the work is good. In every blade you hammer, you see the dreams of those who will wield it - and perhaps the battles they will win.'
  ],
  closing: [
    'Whether you were a humble farmer, a cunning outlaw, or a mystic wandering in search of truth, your lifestyle defines not just what you can do, but who you are.',
    'Choose the one that speaks to your past - and hints at the kind of future you might build.'
  ]
};

/* innate: the skill it is gifted at, or two to choose between.
   feature and perk: name, text, then optionally
     uses   'rest' or 'encounter', how often it can be used
     cost   points spent on each use
     m1     what the 1d4 is added to. It has its own button, or rolls with Use when rollOnUse is set
     heal   the stat whose value an ally is healed for
     reroll lets the player tap one die of a melee hit roll to reroll it
     quick  also gets a button on the Roller, because it is used in a fight
   wealth: starting money in Marks, given in the largest coins that fit. Assumed values, to be adjusted.
   gear: item ids put in the bag. A { label, groups } entry lets the player choose one item: each group is [heading, item ids, ids that come with any of them].
   Every lifestyle gives the things its role would own, with a weapon or implement to choose. It is all personal goods (js/shop.js), so it cannot normally be sold. */
var LIFESTYLES = [
  { id: 'soldier', name: 'Soldier', innate: ['endurance'], wealth: 80,
    feature: { name: 'Battle Drills', cost: { ap: 1, up: 1 }, quick: true, text: 'Spend 1 AP and 1 UP to coordinate your allies. Their next attack is made with M1.' },
    perk: { text: 'Advantage on Morale checks when engaged in combat.' },
    gear: [{ label: 'armour', groups: [['', ['basic-medium-armour', 'basic-heavy-armour']]] }, { label: 'weapon', groups: [['One handed, with a Round shield', HANDY_IDS, ['round-shield']], ['Two handed', HEAVY_IDS]] }] },
  { id: 'scholar', name: 'Scholar', innate: ['lore'], wealth: 100,
    feature: { name: 'Well-Read', uses: 'rest', m1: 'your Lore, Aether or Investigation check', rollOnUse: true, text: 'Once per rest, gain M1 to a related Lore, Aether or Investigation check.' },
    perk: { text: 'Automatically know the general history or origin of a place, item or tradition.' },
    gear: ['writing-tools', 'spellbook', { label: 'implement or weapon', groups: [['Implements', ['wand', 'focus', 'tome']], ['Weapons', ['dagger', 'club']]] }] },
  { id: 'hunter', name: 'Hunter', innate: ['nature'], wealth: 60,
    feature: { name: 'Mark Prey', uses: 'rest', quick: true, m1: 'your attack on, or tracking of, the marked target', text: 'Once per rest, mark a target for M1 to attack and track it for 24 hours.' },
    perk: { m1: 'your Survival check in natural terrain', text: 'M1 on Survival in natural terrain.' },
    gear: [{ label: 'bow or crossbow', groups: bowGroups(BOW_IDS) }, 'basic-light-armour', 'preserved-rations'] },
  { id: 'performer', name: 'Performer', innate: ['performance'], wealth: 80,
    feature: { name: 'Command the Spotlight', uses: 'rest', m1: 'your Performance check', text: 'Once per rest, distract or captivate a crowd for 1 minute. Performance checks gain M1.' },
    perk: { uses: 'encounter', text: 'Reduce hostility in tense social encounters by preventing 1 Morale loss. Social situations only, once per encounter.' },
    gear: [{ label: 'instrument', groups: [['', ['lute', 'harp', 'flute', 'strings', 'drum']]] }, { label: 'weapon', groups: [['', ['dagger', 'rapier', 'throwing-knife', 'whip']]] }, 'costume'] },
  { id: 'artisan', name: 'Artisan', innate: ['tinkering'], wealth: 120,
    feature: { name: 'Master\u2019s Touch', uses: 'rest', text: 'Once per rest, instantly repair a small non-magical item without a check, at the GM\u2019s discretion.' },
    perk: { text: 'Halve the crafting time for items supported by blueprints.' },
    gear: ['artisan-s-tools', 'crafting-hammer', 'blueprints', { label: 'armour, made by your own hand', groups: [['', ['basic-light-armour', 'basic-medium-armour']]] }] },
  { id: 'outlaw', name: 'Outlaw', innate: ['stealth'], wealth: 70,
    feature: { name: 'Vanish', uses: 'rest', quick: true, m1: 'your Stealth check', rollOnUse: true, text: 'Once per rest, immediately attempt a Stealth check after being spotted. Roll with M1.' },
    perk: { m1: 'your Deception check', text: 'Roll Deception with M1 when dealing with illegal activities.' },
    gear: ['thieves-tools', 'basic-light-armour', { label: 'weapon', groups: [['Up close', ['dagger', 'stiletto', 'blackjack', 'shortsword']]].concat(bowGroups(['repeater-crossbow'])) }] },
  { id: 'sailor', name: 'Sailor', innate: ['athletics'], wealth: 70,
    feature: { name: 'Sea Legs', text: 'Ignore penalties for moving on unstable surfaces. You can pilot boats.' },
    perk: { m1: 'your Athletics or Acrobatics check', text: 'Roll Athletics and Acrobatics checks with M1 in unstable environments.' },
    gear: [{ label: 'weapon', groups: [['', ['dagger', 'cutlass', 'hatchet', 'trident']]] }, 'sailor-s-gear', 'rope'] },
  { id: 'mystic', name: 'Mystic', innate: ['aether', 'insight'], wealth: 80,
    feature: { name: 'Mystic Sense', uses: 'rest', text: 'Once per rest, detect supernatural forces within 10 tiles.' },
    perk: { text: 'Halve the time it takes to identify magic items.' },
    gear: ['ritual-components', { label: 'implement or weapon', groups: [['Implements', ['focus', 'orb', 'totem', 'staff']], ['Weapons', ['sickle', 'dagger']]] }] },
  { id: 'gladiator', name: 'Gladiator', innate: ['intimidation'], wealth: 100,
    feature: { name: 'Crowd Pleaser', uses: 'rest', quick: true, reroll: true, text: 'Once per rest, reroll 1 melee hit die. Roll to hit first, then tap the die.' },
    perk: { text: '+1 to Morale checks when fighting in front of spectators.' },
    gear: [{ label: 'fancy melee weapon', groups: [['One handed, with a Buckler', HANDY_IDS, ['buckler']], ['Two handed', HEAVY_IDS]] }, 'basic-light-armour'] },
  { id: 'merchant', name: 'Merchant', innate: ['persuasion'], wealth: 300,
    feature: { name: 'Silver Tongue', uses: 'rest', text: 'Once per rest, reroll a failed Persuasion or Deception check.' },
    perk: { text: 'Buy goods at an additional 10% discount in friendly settlements.' },
    gear: ['ledger', 'scales', 'fine-clothes', { label: 'weapon for the road', groups: [['Up close', ['dagger', 'club', 'rapier']]].concat(bowGroups(['crossbow'])) }] },
  { id: 'nomad', name: 'Nomad', innate: ['survival'], wealth: 40,
    feature: { name: 'Pathfinder', uses: 'rest', text: 'Once per rest, find the fastest route across difficult terrain.' },
    perk: { text: 'Ignore the first level of exhaustion from travel.' },
    gear: ['tent', 'travel-rations', { label: 'weapon', groups: [['Up close', ['spear', 'kukri', 'javelin']]].concat(bowGroups(['sling', 'shortbow'])) }] },
  { id: 'spy', name: 'Spy', innate: ['deception'], wealth: 150,
    feature: { name: 'False Identity', m1: 'your Deception check', text: 'You maintain one well-established disguise or persona. M1 to Deception checks to maintain your identity.' },
    perk: { m1: 'your check', text: 'M1 to checks when gathering secrets.' },
    gear: ['disguise-kit', 'fine-clothes', { label: 'concealed weapon', groups: [['', ['dagger', 'stiletto', 'throwing-knife', 'blackjack']]] }] },
  { id: 'healer', name: 'Healer', innate: ['medicine'], wealth: 100,
    feature: { name: 'Emergency Aid', uses: 'rest', quick: true, heal: 'wisdom', text: 'Once per rest, touch an ally to heal HP equal to your Wisdom without using a resource.' },
    perk: { m1: 'your Medicine check', text: 'M1 on Medicine checks to cure wounds.' },
    gear: ['healer-s-kit', { label: 'implement or weapon', groups: [['Implements', ['wand', 'focus', 'totem']], ['Weapons', ['mace', 'dagger']]] }] },
  { id: 'miner', name: 'Miner', innate: ['endurance'], wealth: 90,
    feature: { name: 'Tunnel Sense', m1: 'your Perception check', text: 'M1 on Perception checks underground.' },
    perk: { text: 'Identify valuable gems and ore at +10% value.' },
    gear: ['pickaxe', 'lantern', 'rope', { label: 'weapon', groups: [['One handed', ['war-pick', 'warhammer']], ['Two handed', ['maul', 'greathammer']]] }] },
  { id: 'farmer', name: 'Farmer', innate: ['nature'], wealth: 50,
    feature: { name: 'Green Thumb', m1: 'your Nature check', text: 'Roll Nature checks with M1 when identifying flora or fauna.' },
    perk: { text: 'Domesticated animals are almost always friendly towards you.' },
    gear: ['farming-tools', { label: 'weapon', groups: [['One handed', ['pitchfork', 'sickle', 'club']], ['Two handed', ['scythe']]] }, 'travel-rations'] },
  { id: 'duelist', name: 'Duelist', innate: ['acrobatics'], wealth: 130,
    feature: { name: 'Riposte', uses: 'rest', quick: true, text: 'Once per rest, when a melee attack would miss you, immediately make a counterattack.' },
    perk: { text: '+1 to Awareness rolls for combat.' },
    gear: [{ label: 'elegant blade', groups: [['', BLADE_IDS]] }, 'basic-light-armour'] },
  { id: 'explorer', name: 'Explorer', innate: ['investigation'], wealth: 120,
    feature: { name: 'Cartographer\u2019s Eye', uses: 'rest', text: 'Once per rest, perfectly recall a path you have traveled.' },
    perk: { m1: 'your navigation check', text: 'Roll navigation checks with M1.' },
    gear: ['map-case', 'compass', 'rope', { label: 'weapon', groups: [['Up close', ['hatchet', 'kukri', 'shortsword']]].concat(bowGroups(['shortbow'])) }] },
  { id: 'inventor', name: 'Inventor', innate: ['tinkering'], wealth: 100,
    feature: { name: 'Prototype Gadget', text: 'Start with one simple device. The device can be improved over time at half cost.' },
    perk: { m1: 'your check to improvise a tool', text: 'Roll checks to improvise tools with M1.' },
    gear: ['tinkerer-s-kit', 'prototype-gadget', { label: 'implement or weapon', groups: [['Implements', ['prism', 'hourglass']], ['Up close', ['wrench']]].concat(bowGroups(['repeater-crossbow', 'crossbow'])) }] },
  { id: 'diplomat', name: 'Diplomat', innate: ['persuasion', 'insight'], wealth: 250,
    feature: { name: 'Parley', uses: 'rest', quick: true, m1: 'your Persuasion check', rollOnUse: true, text: 'Once per rest, attempt to pause hostilities to negotiate. Roll Persuasion with M1.' },
    perk: { m1: 'your check to mediate', text: 'M1 on checks to mediate disputes.' },
    gear: ['seal-of-office', 'fine-attire', { label: 'implement or weapon', groups: [['Implements', ['wand', 'focus']], ['Weapons', ['rapier', 'dagger']]] }] },
  { id: 'beastmaster', name: 'Beastmaster', innate: ['survival'], wealth: 60,
    feature: { name: 'Animal Bond', text: 'You start with a loyal, trained companion: a utility pet that does not fight.' },
    perk: { m1: 'your taming check', text: 'Roll taming checks with M1.' },
    gear: ['animal-care-supplies', 'animal-whistle', 'basic-light-armour', { label: 'weapon', groups: [['Up close', ['whip', 'spear', 'hatchet']]].concat(bowGroups(['shortbow'])) }] },
  { id: 'soul-crafters-apprentice', name: 'Soul Crafter\u2019s Apprentice', innate: ['aether'], wealth: 100,
    feature: { name: 'Core Channeling', m1: 'your check to stabilize a core', text: 'Checks to stabilize cores during Soul Crafting are made with M1.' },
    perk: { text: 'While crafting, the imbuement process takes half the time.' },
    gear: ['soul-crafter-s-apprentice-tools', 'blank-core', { label: 'implement or weapon', groups: [['Implements', ['rod', 'orb', 'focus']], ['Weapons', ['crafting-hammer']]] }] }
];
var LIFE_BY_ID = {};
LIFESTYLES.forEach(function (l) { LIFE_BY_ID[l.id] = l; });
