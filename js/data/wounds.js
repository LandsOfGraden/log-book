/* Injury tables. */

/* Dropping to 0 Health gives one Wound, rolled on the table for how many you then have. Wound ids are saved, so keep them stable.
   Effects: at, dt, acc (attack rolls), all (every stat), move (tiles), half (halve movement), moveMax, dmgDie (taken off weapon damage).
   options is a second result, rolled unless choose is set. A mainhand or offhand option makes that hand unusable, and a stat option takes 1 off that stat. */
var HANDS = [['mainhand', 'Main hand'], ['offhand', 'Off hand']];
var WOUNDS = [
  { name: '1st Wound', dc: 12, list: [
    { id: 'bruised-ribs', name: 'Bruised Ribs', text: '\u22122 AT.', at: -2 },
    { id: 'split-brow', name: 'Split Brow', text: 'Vision is blurred. Attacks are made with \u22122 accuracy.', acc: -2 },
    { id: 'twisted-knee', name: 'Twisted Knee', text: 'Speed reduced by 2 tiles and \u22121 DT.', move: -2, dt: -1 },
    { id: 'dislocated-shoulder', name: 'Dislocated Shoulder', text: 'Weapon attacks deal \u22121d4 damage.', dmgDie: 4 } ] },
  { name: '2nd Wound', dc: 16, list: [
    { id: 'cracked-ribs', name: 'Cracked Ribs', text: '\u22123 AT and speed is reduced to half.', at: -3, half: true },
    { id: 'concussion', name: 'Concussion', text: '\u22121 to all stats.', all: -1 },
    { id: 'broken-leg', name: 'Broken Leg', text: 'Speed is reduced to 1 tile.', moveMax: 1 },
    { id: 'broken-hand', name: 'Broken Hand', text: 'You cannot hold items in this hand, and drop what it was holding.', optLabel: 'Broken hand', options: HANDS } ] },
  { name: '3rd Wound', list: [
    { id: 'crushed-limb', name: 'Crushed Limb', text: 'The limb is unusable. It may require magical reconstruction or a prosthetic.', optLabel: 'Affected limb',
      options: [['mainhand', 'Main arm'], ['offhand', 'Off arm'], ['leftleg', 'Left leg'], ['rightleg', 'Right leg']] },
    { id: 'broken-spine', name: 'Broken Spine', text: 'Paralysis, either partial or complete.', optLabel: 'Paralysis', options: [['partial', 'Partial'], ['complete', 'Complete']] },
    { id: 'shattered-jaw', name: 'Shattered Jaw', text: 'Speech is impossible. Spellcasting that requires verbalization fails.' },
    { id: 'brain-trauma', name: 'Severe Brain Trauma', text: 'Choose either \u22121 Intelligence or \u22121 Wisdom.', optLabel: 'Stat lost', choose: true,
      options: [['intelligence', '\u22121 Intelligence'], ['wisdom', '\u22121 Wisdom']] } ] }
];
