/* Stats, skills and equipment slots. */

var STATS = [
  { id: 'might', name: 'Might', desc: 'Strength, melee damage' },
  { id: 'agility', name: 'Agility', desc: 'Stealth, acrobatics, martial skills' },
  { id: 'intelligence', name: 'Intelligence', desc: 'Knowledge, aether power' },
  { id: 'wisdom', name: 'Wisdom', desc: 'Awareness, divine or nature magic' },
  { id: 'spirit', name: 'Spirit', desc: 'Spellcasting resource, willpower' },
  { id: 'charisma', name: 'Charisma', desc: 'Social influence, magical persuasion' }
];
var STAT_NAME = {};
STATS.forEach(function (st) { STAT_NAME[st.id] = st.name; });
var STAT_SHORT = { might: 'Might', agility: 'Agi', intelligence: 'Int', wisdom: 'Wis', spirit: 'Spirit', charisma: 'Cha' };
var SKILLS = [
  { id: 'athletics', name: 'Athletics', stats: ['might'] },
  { id: 'endurance', name: 'Endurance', stats: ['might'] },
  { id: 'acrobatics', name: 'Acrobatics', stats: ['agility'] },
  { id: 'stealth', name: 'Stealth', stats: ['agility'] },
  { id: 'aether', name: 'Aether', stats: ['intelligence', 'spirit'] },
  { id: 'lore', name: 'Lore', stats: ['intelligence'] },
  { id: 'survival', name: 'Survival', stats: ['wisdom'] },
  { id: 'nature', name: 'Nature', stats: ['wisdom'] },
  { id: 'insight', name: 'Insight', stats: ['wisdom'] },
  { id: 'charm', name: 'Charm', stats: ['charisma'] },
  { id: 'persuasion', name: 'Persuasion', stats: ['charisma'] },
  { id: 'deception', name: 'Deception', stats: ['charisma'] },
  { id: 'performance', name: 'Performance', stats: ['charisma'] },
  { id: 'intimidation', name: 'Intimidation', stats: ['might', 'charisma'] },
  { id: 'tinkering', name: 'Tinkering', stats: ['intelligence'] },
  { id: 'perception', name: 'Perception', stats: ['wisdom'] },
  { id: 'medicine', name: 'Medicine', stats: ['wisdom'] },
  { id: 'investigation', name: 'Investigation', stats: ['intelligence', 'wisdom'] }
];
var SLOTS = [['head', 'Head'], ['body', 'Body'], ['gloves', 'Gloves'], ['boots', 'Boots'], ['pack', 'Pack'], ['trinket1', 'Trinket 1'], ['trinket2', 'Trinket 2'], ['trinket3', 'Trinket 3'], ['mainhand', 'Main hand'], ['offhand', 'Off hand'], ['twohand', 'Two handed']];
var SLOT_IDS = SLOTS.map(function (x) { return x[0]; });
var SLOT_LABEL = {};
SLOTS.forEach(function (x) { SLOT_LABEL[x[0]] = x[1]; });
