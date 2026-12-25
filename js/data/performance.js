/* Performances: any class can play one with an instrument, or their voice, and enough Charisma. */

/* The dice of a performance, in order. Each roll must equal or beat the one before. */
var PERF_DICE = [4, 6, 8, 10, 12];
/* Every this many points of Charisma give 1 reroll per performance. */
var PERF_REROLL = 3;
/* Charisma needed for starter and advanced instruments. */
var CHA_STARTER = 2, CHA_ADVANCED = 4;

/* rhythm(n) describes the bonus after n successes. die is rolled for the Crescendo, and gain(r) describes its result.
   guard: AT and DT while playing, and after the Crescendo. voice: needs no instrument. */
var TUNES = [
  { id: 'harmony', name: 'Harmony of Spirits', by: 'Lute or harp', cha: CHA_STARTER,
    text: 'Rhythm: each success restores 1 Energy (Stamina) to an ally. Crescendo: restore 1d4 Energy (Mana) to one ally.',
    rhythm: function () { return 'An ally regains 1 Energy.'; },
    finale: 'Restore 1d4 Energy to one ally.', die: 4, gain: function (r) { return 'One ally regains ' + r + ' Energy.'; }, unit: 'Energy' },
  { id: 'battle-hymn', name: 'Battle Hymn', by: 'Flute or strings', cha: CHA_STARTER,
    text: 'Rhythm: allies\u2019 attacks deal +1 damage while you play. Crescendo: one ally\u2019s next attack deals +1d4 damage.',
    rhythm: function () { return 'Allies\u2019 attacks deal +1 damage while you play.'; },
    finale: 'One ally\u2019s next attack deals +1d4 damage.', die: 4, gain: function (r) { return 'One ally\u2019s next attack deals +' + r + ' damage.'; }, unit: 'bonus damage' },
  { id: 'pulse-of-war', name: 'Pulse of War', by: 'Drum', cha: CHA_STARTER,
    text: 'Rhythm: every 2 successes give the party +1 Morale. Crescendo: one ally\u2019s next melee hit deals +1d4 damage.',
    rhythm: function (n) { var m = Math.floor(n / 2); return n % 2 ? 'One more success gives the party +1 Morale' + (m ? ' (+' + m + ' so far).' : '.') : 'The party gains +1 Morale (+' + m + ' in total).'; },
    finale: 'One ally\u2019s next melee hit deals +1d4 damage.', die: 4, gain: function (r) { return 'One ally\u2019s next melee hit deals +' + r + ' damage.'; }, unit: 'bonus damage' },
  { id: 'horn-of-valor', name: 'Horn of Valor', by: 'Horn', cha: CHA_ADVANCED, guard: [1, 2],
    text: 'Rhythm: you or a chosen ally have +1 AT and DT while you play. Crescendo: the whole party has +2 AT and DT until your next turn.',
    rhythm: function () { return 'You or a chosen ally have +1 AT and DT while you play.'; },
    finale: 'The whole party has +2 AT and DT until your next turn.' },
  { id: 'hymn-or-dirge', name: 'Hymn or Dirge', by: 'Voice', cha: CHA_ADVANCED, voice: true,
    text: 'Rhythm: each success shifts Morale by +1 in your party\u2019s favor, up to +3. Crescendo: Morale is locked at its current value for 1 round.',
    rhythm: function (n) { return n > 3 ? 'Morale has already shifted by the most it can, +3.' : 'Morale shifts +1 in your party\u2019s favor (+' + n + ' in total).'; },
    finale: 'Morale is locked at its current value for 1 round.' }
];
function tuneById(id) { return TUNES.find(function (t) { return t.id === id; }) || null; }
