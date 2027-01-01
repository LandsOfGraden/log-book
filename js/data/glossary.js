/* Words that open a short explanation when tapped (js/glossary.js). Each is { id, match, title, text, chapter }.
   match: how it is written, as part of a pattern, with capitals as shown. chapter: where the rules guide says more.
   When a rule changes, change its text here as well as in rulebook.js. Conditions are added from their own file. */
var GLOSSARY = [
  { id: 'at', match: 'AT|Armour Threshold', title: 'Armour Threshold (AT)', text: 'The number an attack has to meet to hit you. It comes from your armour and shield.', chapter: 'defence' },
  { id: 'dt', match: 'DT|Dodge Threshold', title: 'Dodge Threshold (DT)', text: 'Helps you dodge an attack that would hit. Roll 1d20 + DT + half Agility, and beat the attack roll.', chapter: 'defence' },
  { id: 'ap', match: 'AP|Action Points?', title: 'Action Points (AP)', text: 'You get 2 each turn. Attacks, techniques, spells, skill checks and moving cost 1 each. Any left when your turn ends are lost.', chapter: 'turns' },
  { id: 'up', match: 'UP|Utility Points?', title: 'Utility Point (UP)', text: 'You get 1 each turn, for performing, drinking, loading, interacting, opportunity attacks and reactions. You keep it after your turn for a reaction.', chapter: 'turns' },
  { id: 'health', match: 'Health|HP', title: 'Health', text: 'Race base + Might + Agility + level bonuses. Each time it reaches 0 you gain a Wound and it refills.', chapter: 'wounds' },
  { id: 'energy', match: 'Energy', title: 'Energy', text: 'Race base + Agility + Spirit + level bonuses. Techniques and spells spend it, and a full rest restores it.', chapter: 'character' },
  { id: 'awareness', match: 'Awareness', title: 'Awareness', text: 'Half Agility + half Wisdom. Roll 1d20 and add it at the start of a fight to see who acts first.', chapter: 'turns' },
  { id: 'movement', match: 'Movement', title: 'Movement', text: '4 + half Agility. How many tiles you can move for 1 AP.', chapter: 'character' },
  { id: 'tn', match: 'TN|Target Numbers?', title: 'Target Number (TN)', text: 'What your casting dice have to add up to for a spell to form. Your Intelligence lowers it, to no less than 5. Matching it exactly refunds 1 Energy.', chapter: 'magic' },
  { id: 'pool', match: 'Spirit [Pp]ool', title: 'Spirit pool', text: 'Equal to your Spirit, and refilled every round. Spend 1 point to lower a banked total by 1, to match a Target Number exactly.', chapter: 'magic' },
  { id: 'm1', match: 'M1', title: 'M1', text: 'Roll an extra 1d4 and add it.', chapter: 'basics' },
  { id: 'morale', match: 'Morale', title: 'Morale', text: 'The party\u2019s spirits in a battle, from \u22125 to +5. Positive Morale can be spent once a round for an extra die.', chapter: 'morale' },
  { id: 'wound', match: 'Wounds?|Grievous Wounds?', title: 'Wounds', text: 'You gain one each time your Health reaches 0, and each has an injury. The third is Grievous and leaves you unconscious.', chapter: 'wounds' },
  { id: 'fatigue', match: 'Fatigue', title: 'Fatigue', text: 'Strain from travel, hunger, harsh weather or carrying too much. It has 5 levels, each worse for your rolls and Movement. Resting lowers it.', chapter: 'fatigue' },
  { id: 'conditions', match: 'Conditions', title: 'Conditions', text: 'Things wrong with you for a while, such as being Poisoned or Prone. Each changes your rolls or numbers until it ends. A number, as in Bleeding (2), is its severity.', chapter: 'conditions' },
  { id: 'cursed', match: 'Cursed', title: 'Cursed', text: 'A condition that never ends by itself. Pass a Medicine check once a day to hold it, or it gets a level worse at your next full rest. Only removing the curse ends it.', chapter: 'conditions' },
  { id: 'fullrest', match: '[Ff]ull rest', title: 'Full rest', text: '8 hours. Restores all Health and Energy, brings back every limited feature, and removes 2 levels of Fatigue.', chapter: 'wounds' },
  { id: 'opportunity', match: '[Oo]pportunity attacks?', title: 'Opportunity attack', text: 'A plain attack outside your turn, when an enemy leaves your reach. It costs 1 UP.', chapter: 'turns' },
  { id: 'rhythm', match: 'Rhythm', title: 'Rhythm', text: 'What a tune gives for every successful die of a performance.', chapter: 'performing' },
  { id: 'crescendo', match: 'Crescendo', title: 'Crescendo', text: 'A tune\u2019s big effect, for finishing all five dice of a performance.', chapter: 'performing' }
].concat(CONDITIONS.map(function (c) {
  return { id: c.id, match: c.name + (c.id === 'poisoned' || c.id === 'stunned' ? '|' + c.id : ''), title: c.name, text: condText(c, 1) + (c.more ? ' Each level of severity above 1, up to ' + c.max + ': ' + c.more + '.' : ''), chapter: 'conditions' };
}));
