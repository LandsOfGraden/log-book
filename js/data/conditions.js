/* Conditions anyone in a fight can have. The names, effects and usual lengths are assumed, for the user to correct.
   Most have a severity, as in Bleeding (2): the user's idea, with Bleeding rolling one die per level. max is its worst level, 1 if left out.
   turns: how many of their own turns it usually lasts, 0 until it is removed, at any severity. What one does:
   roll: taken off every roll (hit rolls, dodges, awareness and skills). hit: taken off hit rolls only. at: taken off AT.
   Each is [at severity 1, more for each level above it].
   tick: damage at the start of each turn, as a die, one die per level. slow: Movement is halved, and 1 tile from level 2.
   stuck: no Movement. stun: no AP or UP. mute: no spells or singing. stand: removing it on your turn costs 1 AP.
   lasting: no rest ends it, only a cure. kind: 'poison' or 'disease'. more: what each extra level does, for the rules guide. */
var CONDITIONS = [
  { id: 'poisoned', name: 'Poisoned', turns: 1, max: 5, roll: [2, 1], kind: 'poison', more: '\u22121 more' },
  { id: 'diseased', name: 'Diseased', turns: 0, max: 5, roll: [1, 1], kind: 'disease', lasting: true, note: 'Only a cure ends it.', more: '\u22121 more' },
  { id: 'bleeding', name: 'Bleeding', turns: 3, max: 5, tick: 4, more: '+1d4 damage' },
  { id: 'burning', name: 'Burning', turns: 2, max: 5, tick: 6, more: '+1d6 damage' },
  { id: 'stunned', name: 'Stunned', turns: 1, max: 3, stun: true, at: [0, 2], more: '\u22122 AT' },
  { id: 'prone', name: 'Prone', turns: 0, hit: [2, 0], at: [2, 0], stand: true, note: 'Standing up costs 1 AP.' },
  { id: 'blinded', name: 'Blinded', turns: 1, max: 3, hit: [4, 2], more: '\u22122 more' },
  { id: 'frightened', name: 'Frightened', turns: 1, max: 5, hit: [2, 1], more: '\u22121 more' },
  { id: 'slowed', name: 'Slowed', turns: 1, max: 2, slow: true, more: 'Movement is 1 tile' },
  { id: 'held', name: 'Held', turns: 1, max: 3, stuck: true, at: [2, 1], more: '\u22121 more AT' },
  { id: 'silenced', name: 'Silenced', turns: 1, mute: true }
];
/* Curses: the effect of another condition, with no end until the curse is removed. Prone and Stunned are left out (assumed): one is stood up from, and the other would leave no turns at all. */
var CURSES = CONDITIONS.filter(function (c) { return !c.stand && !c.stun; }).map(function (c) {
  return Object.assign({}, c, { id: 'cursed-' + c.id, of: c.id, name: 'Cursed: ' + c.name, turns: 0, curse: true, lasting: true, kind: 'curse', note: 'Only removing the curse ends it.' });
});
var ALL_CONDS = CONDITIONS.concat(CURSES);
/* The Medicine check that holds a curse for a day: [at severity 1, more for each level above it]. */
var CURSE_DC = [12, 2];
/* What gives a condition says so in `gives`, as "id:severity", then ":turns" if not the usual, then ":a save" that avoids it, such as "poisoned:1:1:Might save 12".
   Weapons, ammo (inside its ammo), techniques, spells and enemies can all have one. Several are parted by commas. */
var COND_MAX = 5; /* the worst severity any of them has */
var COND_TURNS = 20; /* the most turns one can be set to last */

/* What one number of a condition is at a severity, from its [first, more]. */
function condNum(pair, lv) { return pair ? pair[0] + pair[1] * (lv - 1) : 0; }
/* What it does at a severity, in words. */
function condText(d, lv) {
  var roll = condNum(d.roll, lv), hit = condNum(d.hit, lv), at = condNum(d.at, lv), less = [];
  if (roll) less.push('\u2212' + roll + ' to all rolls');
  if (hit) less.push('\u2212' + hit + ' to hit');
  if (at) less.push('\u2212' + at + ' AT');
  return [d.tick ? 'Takes ' + lv + 'd' + d.tick + ' damage at the start of each turn.' : '', d.stun ? 'Has no Action Points or Utility Point.' : '', d.stuck ? 'Cannot move.' : '',
    d.slow ? (lv > 1 ? 'Movement is only 1 tile.' : 'Movement is halved.') : '', d.mute ? 'Cannot cast spells or sing.' : '', less.length ? less.join(' and ') + '.' : '', d.note || ''].filter(Boolean).join(' ');
}
