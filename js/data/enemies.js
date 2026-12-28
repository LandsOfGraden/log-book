/* Enemies and morale, for the GM Tools page. */

/* The three strengths of enemy. aware is added to their awareness roll. */
var ENEMY_TIERS = [
  { id: 'weak', name: 'Weak', aware: 1 },
  { id: 'standard', name: 'Standard', aware: 2 },
  { id: 'tough', name: 'Tough', aware: 3 }
];
/* Baselines by player level, tested for one enemy against one player.
   at, hp, hit: added to the d20. n and die: damage dice. dmg: added to the damage. */
var ENEMY_BASE = {
  1: { weak: { at: 11, hp: 15, hit: 2, n: 1, die: 4, dmg: 1 }, standard: { at: 13, hp: 30, hit: 3, n: 1, die: 6, dmg: 2 }, tough: { at: 15, hp: 50, hit: 4, n: 1, die: 8, dmg: 4 } },
  2: { weak: { at: 11, hp: 18, hit: 3, n: 1, die: 6, dmg: 1 }, standard: { at: 13, hp: 35, hit: 4, n: 1, die: 8, dmg: 2 }, tough: { at: 15, hp: 60, hit: 5, n: 1, die: 10, dmg: 4 } },
  3: { weak: { at: 12, hp: 20, hit: 4, n: 1, die: 6, dmg: 2 }, standard: { at: 14, hp: 40, hit: 5, n: 1, die: 8, dmg: 3 }, tough: { at: 16, hp: 70, hit: 6, n: 1, die: 10, dmg: 5 } }
};
/* An enemy crits on this number or higher, unless changed on its card. */
var ENEMY_CRIT = 20;
var ENEMY_ATTACKS = 2; /* attacks in a turn: 2 AP, the same as players */

var MORALE_MAX = 5; /* the meter runs from -5 to +5 */
/* The die for spending 1, 2, 3, 4 or 5 morale. */
var MORALE_DICE = [4, 6, 8, 10, 12];
var MORALE_REROLL = 3; /* the cost of rerolling a hit roll */
