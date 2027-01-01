/* Classes with their techniques, spells and features. */

/* The four classes. Techniques, spells and features are added to them further down. */
var PCLASSES = [
  { id: 'vanguard', name: 'Vanguard', epithet: 'The Frontline Bulwark', role: 'Tank / Protector',
    text: 'Masters of defence and control, Vanguards hold the line, shield allies, and endure the heaviest hits.' },
  { id: 'skirmisher', name: 'Skirmisher', epithet: 'The Mobile Striker', role: 'Martial / Ranged DPS',
    text: 'Skirmishers excel in hit-and-run tactics, using speed and precision to dismantle foes.' },
  { id: 'willshaper', name: 'Willshaper', epithet: 'The Aether Healer', role: 'Healer / Support',
    text: 'Willshapers channel the Aether to heal wounds and shield allies. Gain Aether Charges to improve your healing.' },
  { id: 'willbender', name: 'Willbender', epithet: 'The Aether Manipulator', role: 'Caster DPS',
    text: 'Willbenders focus raw Aether into devastating ranged attacks. Harness Aether Charges to improve your damage.' }
];
/* Techniques: cost is in Energy. A standard strike is a melee weapon attack. */
var TECHNIQUES = {
  'aether-slam': { id: 'aether-slam', name: 'Aether Slam', cost: 2, strike: 'melee', bonusDamage: 'might',
    save: { stat: 'might', base: 8, check: 'Might' },
    text: 'Standard strike. On hit, the enemy makes a Might check against your save DC (8 + Might). Push the enemy 1 tile and deal additional damage equal to your Might.',
    after: 'Push the enemy 1 tile.' }
  ,
  'aether-strike': { id: 'aether-strike', name: 'Aether Strike', cost: 2, strike: 'weapon',
    text: 'Standard strike with a melee or ranged weapon. +2 accuracy if you do not move this turn. Gain +1d4 damage if you moved this turn.',
    modes: [
      { id: 'still', label: 'Did not move', text: '+2 accuracy', accuracy: 2 },
      { id: 'moved', label: 'Moved', text: '+1d4 damage', damageDie: 4 }
    ] },
  /* Spells are cast in the dice tray. tn is the base Target Number (a spell without one is cast with no roll), healing marks the Healing property,
     heal is the stat whose value is restored, damage is {n, die, stat} (n dice, 1 if left out), burst is an optional extra on a damage spell ({cost, die, text}), effect is what happens instead, halfMax costs half of maximum Energy, and uses works as it does for features. */
  'healing-touch': { id: 'healing-touch', name: 'Healing Touch', cost: 2, spell: true, tn: 10, healing: true, heal: ['spirit', 'wisdom'],
    text: 'Touch spell. Restore HP equal to half your Spirit plus half your Wisdom (at least 1) to an ally within 1 tile.' },
  'aethereal-wave': { id: 'aethereal-wave', name: 'Aethereal Wave', cost: 4, spell: true, healing: true, cures: ['poison', 'disease'],
    text: 'Remove one poison or disease from allies within a 3 tile cone.', effect: 'remove one poison or disease from allies within a 3 tile cone.' },
  'overflowing-spirit': { id: 'overflowing-spirit', name: 'Overflowing Spirit', halfMax: true, spell: true, uses: 'full rest',
    text: 'Your healing spells heal twice as much. Lasts 1 minute.', effect: 'your healing spells heal twice as much for 1 minute.' },
  'aether-bolt': { id: 'aether-bolt', name: 'Aether Bolt', cost: 2, spell: true, tn: 10, damage: { n: 2, die: 8, stat: 'spirit' },
    text: 'Ranged spell. Deal 2d8 + half your Spirit damage to one target.' },
  'aether-blast': { id: 'aether-blast', name: 'Aether Blast', cost: 2, spell: true, tn: 12, damage: { die: 6, stat: 'spirit' }, burst: { cost: 2, die: 4, text: '2-tile burst' },
    text: 'Ranged spell. Deal 1d6 + half your Spirit damage. Spend 2 more Energy to deal +1d4 damage in a 2-tile burst.' }
};
PCLASSES.forEach(function (c) { c.techniques = []; });
PCLASSES[0].techniques = [{ id: 'aether-slam', level: 1 }];
PCLASSES[1].techniques = [{ id: 'aether-strike', level: 1 }];
PCLASSES[2].techniques = [{ id: 'healing-touch', level: 1 }, { id: 'aether-bolt', level: 1 }, { id: 'aethereal-wave', level: 6 }, { id: 'overflowing-spirit', level: 12 }];
/* Class features, unlocked by level. Optional fields: at (always-on AT), acc (always-on accuracy), cost ({ap} or {up}), free (used on your turn at no cost, with a button on the Roller), uses ('combat', 'rest', 'day' or 'full rest', one use each),
   energy ('half' spends half of maximum Energy), auto (triggers by itself), stat (shows the damage that stat blocks), anytime (free, and usable outside your turn), morale (heals Spirit x Morale Level), modes (choices when used). Uses are saved by id, so keep ids stable. */
PCLASSES.forEach(function (c) { c.features = []; });
PCLASSES[0].features = [
  { id: 'bulwark-training', name: 'Bulwark Training', level: 2, kind: 'Always on', at: 1, text: 'Gain +1 AT.' },
  { id: 'fortified-stance', name: 'Fortified Stance', level: 3, kind: 'Reaction', cost: { up: 1 }, uses: 'rest',
    text: 'Receive half damage from attacks. Lose movement until end of next turn. Usable once, regain on rest.' },
  { id: 'iron-resolve', name: 'Iron Resolve', level: 6, kind: 'Automatic', uses: 'day', auto: true,
    text: 'Once per day, do not receive a wound if your health would reach 0. Instead, you steady yourself at 1 HP.' },
  { id: 'defensive-surge', name: 'Defensive Surge', level: 9, kind: 'Action', cost: { ap: 1 },
    text: 'Spend 1 AP to gain +2 AT until start of next turn.' },
  { id: 'towering-presence', name: 'Towering Presence', level: 12, kind: 'Always on', text: 'Adjacent enemies have \u22121 to attack rolls.' },
  { id: 'adamant-guard', name: 'Adamant Guard', level: 15, kind: 'Always on', stat: 'might', text: 'Reduce ally damage received by your Might if they are within 1 tile.' },
  { id: 'unbreakable-bastion', name: 'Unbreakable Bastion', level: 18, kind: 'Always on', text: 'Immune to forced movement and knockdown.' }
];
PCLASSES[1].features = [
  { id: 'mobile-combatant', name: 'Mobile Combatant', level: 2, kind: 'Always on', text: 'Ignore opportunity attacks when leaving the threat range of enemies your size or smaller.' },
  { id: 'eagle-eye', name: 'Eagle Eye', level: 3, kind: 'Always on', acc: 1, text: '+1 to Accuracy.' },
  { id: 'evasive-step', name: 'Evasive Step', level: 6, kind: 'Free', free: true, uses: 'rest', text: 'Once per rest, move 1 tile and gain +1 AT and DT until the start of your next turn.' },
  { id: 'flanking-mastery', name: 'Flanking Mastery', level: 9, kind: 'Choose when attacking', text: 'Gain +1 Accuracy against enemies adjacent to allies.' },
  { id: 'tactical-shift', name: 'Tactical Shift', level: 12, kind: 'Free', free: true, uses: 'rest', text: 'Once per rest, move without costing an AP.' },
  { id: 'ambush-advantage', name: 'Ambush Advantage', level: 15, kind: 'Choose when rolling damage', text: 'Deal additional damage equal to your Might plus your Agility to enemies who have not acted yet, or when striking while concealed.' },
  { id: 'unseen-predator', name: 'Unseen Predator', level: 18, kind: 'Free', free: true, uses: 'rest', text: 'Once per rest, become invisible after movement, until you are detected.' }
];
PCLASSES[2].features = [
  { id: 'soothing-presence', name: 'Soothing Presence', level: 2, kind: 'Always on', text: 'Allies within 2 tiles of you gain +1 to saves against conditions.' },
  { id: 'restorative-practices', name: 'Restorative Practices', level: 3, kind: 'Always on', text: 'Spells with the Healing property heal an additional 1d4.' },
  { id: 'protective-grace', name: 'Protective Grace', level: 9, kind: 'Always on', text: 'Allies you heal gain +1 AT and DT, and +1 to checks, until the end of next turn.' },
  { id: 'rallying-light', name: 'Rallying Light', level: 15, kind: 'Free', free: true, uses: 'full rest', morale: true, text: 'Heal all allies within 6 tiles for Spirit \u00D7 Morale Level.' },
  { id: 'miracle-intervention', name: 'Miracle Intervention', level: 18, kind: 'Free', free: true, anytime: true, uses: 'full rest',
    text: 'Prevent all damage dealt to allies within range this turn, or heal all wounds on targets within range. The range is your Movement.',
    modes: [{ label: 'Prevent damage', text: 'prevent all damage dealt to allies within ' }, { label: 'Heal wounds', text: 'heal all wounds on targets within ' }] }
];
PCLASSES[3].techniques = [{ id: 'aether-bolt', level: 1 }, { id: 'aether-blast', level: 1 }];
PCLASSES[3].features = [
  { id: 'spirit-efficiency', name: 'Spirit Efficiency', level: 2, kind: 'Automatic', auto: true, uses: 'combat', text: 'The first spell you cast each combat costs half the Energy.' },
  { id: 'primed-stance', name: 'Primed Stance', level: 3, kind: 'Always on', text: 'Your spells deal additional damage equal to half your Intelligence.' },
  { id: 'aether-step', name: 'Aether Step', level: 6, kind: 'Free', free: true, uses: 'rest', text: 'Once per rest, teleport a number of tiles equal to half your Movement.' },
  { id: 'aether-overload', name: 'Aether Overload', level: 9, kind: 'Free', free: true, uses: 'rest', energy: 'half', text: 'Once per rest, double the damage or healing of the spells you cast this turn.' },
  { id: 'spell-rend', name: 'Spell Rend', level: 12, kind: 'Free', free: true, uses: 'rest', text: 'Once per rest, reduce an enemy\u2019s AT and DT by 1d4. The reduction shrinks by 1 each round.' },
  { id: 'twin-cast', name: 'Twin Cast', level: 15, kind: 'Choose after casting', uses: 'rest', text: 'Once per rest, after you cast a spell successfully, double its outcome as if you had cast it twice.' },
  { id: 'absolute-conduit', name: 'Absolute Conduit', level: 18, kind: 'Always on', text: 'While you have no wounds, your spells cannot be countered or disrupted.' }
];
/* Features that stay active for a while, and the field in C.turn that tracks each one. */
var TIMED = { 'aether-overload': 'overload', 'spell-rend': 'rend', 'fortified-stance': 'stance', 'defensive-surge': 'surge', 'evasive-step': 'evade', 'unseen-predator': 'hidden', 'protective-grace': 'grace' };
var PCLASS_BY_ID = {};
PCLASSES.forEach(function (c) { PCLASS_BY_ID[c.id] = c; });
/* The levels an affinity class will give something, between those of the base classes. Affinity classes are not made yet. */
var AFFINITY_LEVELS = [4, 5, 7, 8, 10, 11, 13, 14, 16, 17, 19, 20];
