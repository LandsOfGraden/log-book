/* Fatigue levels and carrying capacity. */

/* Level 1 is first. A level's penalties replace those of the level below; they are not added up.
   move: tiles lost. physical: physical skill checks only. all: hit rolls, dodges, awareness and every skill, but not damage, healing or casting dice.
   half: halves Movement. rest: the share of lost Energy a full rest gives back. ap: Action Points each turn. fullOnly: a 1 hour rest does not help. */
var FATIGUE = [
  { name: 'Weary', move: 1, physical: 1, all: 0, rest: 1, text: 'Muscles ache, breathing heavy.', effects: '\u22121 to Movement and physical skill checks.' },
  { name: 'Tired', move: 1, all: 1, rest: 1, text: 'Reflexes dull, focus wanes.', effects: '\u22121 to all rolls and Movement. You cannot Sprint or Dash.' },
  { name: 'Fatigued', move: 1, all: 2, rest: 0.5, text: 'Exhaustion sets in.', effects: '\u22122 to all rolls and \u22121 to Movement. You cannot Sprint or Dash. Rests restore half as much Energy.' },
  { name: 'Exhausted', move: 1, all: 3, half: true, rest: 0, text: 'Body trembles from overuse.', effects: '\u22123 to all rolls. Movement is reduced by 1, then halved. You cannot Sprint or Dash. Rests restore no Energy.' },
  { name: 'Broken', move: 1, all: 4, half: true, rest: 0, ap: 1, fullOnly: true, text: 'Collapse imminent.', effects: '\u22124 to all rolls and only 1 Action Point each turn. Movement is reduced by 1, then halved. You cannot Sprint or Dash. Rests restore no Energy, and only a full rest, shelter or a healer helps.' }
];
/* Level 1 only affects these skills. */
var PHYSICAL_SKILLS = ['athletics', 'endurance', 'acrobatics', 'stealth'];

/* Carrying capacity: CARRY_BASE + Might x CARRY_PER_MIGHT. Each full OVER_STEP above it is one more level of fatigue. */
var CARRY_BASE = 5, CARRY_PER_MIGHT = 5, OVER_STEP = 5, COINS_PER_WEIGHT = 100;
