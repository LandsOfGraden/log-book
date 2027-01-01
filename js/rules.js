/* Game rules worked out from the data: costs, Target Numbers, stats after wounds, weapon bonuses. */

var TN_MIN = 5;
/* The least HP a healing spell restores. */
var HEAL_MIN = 1;
function halfEnergy() { return Math.floor(derivedOf(C).energy / 2); }
/* Spirit Efficiency halves the first spell of each combat. */
function halfCost(t) { return !!t.spell && hasFeature('spirit-efficiency') && !C.used['spirit-efficiency']; }
function techCost(t, burst) { var n = (t.halfMax ? halfEnergy() : t.cost) + (burst ? t.burst.cost : 0); return halfCost(t) ? Math.floor(n / 2) : n; }
/* When a used feature or spell comes back. */
function regainText(uses) { return 'Regain it ' + (uses === 'combat' ? 'in your next combat.' : uses === 'rest' ? 'on a rest.' : 'on a full rest.'); }
/* A spell's properties and limits, such as " · Healing · TN 8". */
function spellTags(t, tn) { return (t.healing ? ' \u00B7 Healing' : '') + (t.tn ? ' \u00B7 TN ' + tn : '') + (t.uses ? ' \u00B7 Once per ' + t.uses : ''); }
/* Intelligence lowers a spell's Target Number. */
function spellTN(t) { return Math.max(TN_MIN, t.tn - statOf('intelligence')); }
function techLabel(t, mode) { return t.name + (mode ? ' (' + mode.label + ')' : ''); }
/* The enemy rolls opposed checks against the technique user's save DC. */
function techDC(t) { return t.save ? t.save.base + statOf(t.save.stat) : 0; }
function techEffect(t) {
  var parts = [];
  if (t.save) parts.push('Enemy rolls a ' + t.save.check + ' check against DC ' + techDC(t) + ' (' + t.save.base + plus(STAT_SHORT[t.save.stat], statOf(t.save.stat)) + ').');
  if (t.after) parts.push(t.after);
  return parts.join(' ');
}
function woundInfo(w) { return WOUNDS[w.tier - 1].list.find(function (x) { return x.id === w.id; }) || null; }
/* Before 0.5.0 only a count was saved. Those wounds load without a result, to be chosen on the sheet. */
function normWounds(d) {
  if (typeof d === 'number') { var old = []; for (var i = 1; i <= Math.min(WOUNDS.length, clampInt(d)); i++) old.push({ tier: i }); d = old; }
  if (!Array.isArray(d)) return [];
  return d.filter(function (w) { return w && WOUNDS[w.tier - 1]; }).slice(0, WOUNDS.length).map(function (w) {
    var out = { tier: w.tier, id: w.id, pick: '', ready: w.ready === true && w.tier < 3 }, x = woundInfo(out);
    if (!x) out.id = '';
    else if (x.options && x.options.some(function (o) { return o[0] === w.pick; })) out.pick = w.pick;
    return out;
  });
}
/* Every penalty from a character's wounds, added up. */
function woundMods(c) {
  var o = { at: 0, dt: 0, acc: 0, all: 0, stats: {}, move: 0, half: false, moveMax: 999, dmgDie: 0, hands: {} };
  (c.wounds || []).forEach(function (w) {
    var x = woundInfo(w);
    if (!x) return;
    ['at', 'dt', 'acc', 'all', 'move'].forEach(function (k) { o[k] += x[k] || 0; });
    if (x.half) o.half = true;
    if (x.moveMax) o.moveMax = Math.min(o.moveMax, x.moveMax);
    if (x.dmgDie) o.dmgDie = x.dmgDie;
    if (w.pick === 'mainhand' || w.pick === 'offhand') o.hands[w.pick] = true;
    else if (STAT_NAME[w.pick]) o.stats[w.pick] = (o.stats[w.pick] || 0) - 1;
  });
  return o;
}
/* A stat after wounds. Use this for anything rolled or shown, and c.stats only to change the real score. */
function statOf(id, c) {
  c = c || C;
  var m = woundMods(c);
  return (c.stats[id] || 0) + m.all + (m.stats[id] || 0);
}
/* The bonus a stat adds to attack rolls, dodge, Movement and Awareness: half the stat, rounded down. Spell damage and healing use half too. Weapon and technique damage adds the full stat (statOf). */
function halfStat(id, c) { return Math.floor(statOf(id, c) / 2); }
/* Each turn gives 2 Action Points and 1 Utility Point. A reaction spends the Utility Point. */
var TURN_AP = 2, TURN_UP = 1, SURGE_AT = 2, EVADE = 1, GRACE = 1;
/* stance and grace count the ends of your turn left before Fortified Stance and Protective Grace stop. overflow is Overflowing Spirit.
   overload is Aether Overload, and rend is how far Spell Rend lowers the enemy's AT and DT. glass: the Hourglass has been used this turn. */
function normTurn(t) {
  t = t && typeof t === 'object' ? t : {};
  return {
    active: t.active === true,
    ap: t.active === true ? Math.min(TURN_AP, clampInt(t.ap)) : 0,
    up: t.up === undefined ? TURN_UP : Math.min(TURN_UP, clampInt(t.up)),
    stance: Math.min(2, clampInt(t.stance)),
    surge: t.surge === true,
    evade: t.evade === true,
    hidden: t.hidden === true,
    grace: Math.min(2, clampInt(t.grace)),
    overflow: t.overflow === true,
    overload: t.overload === true,
    rend: Math.min(4, clampInt(t.rend)),
    glass: t.glass === true
  };
}
function derivedOf(c) {
  var m = statOf('might', c), a = statOf('agility', c), sp = statOf('spirit', c);
  var lb = c.levelBonus || {}, hurt = woundMods(c), tired = fatigueMods(c), cond = condMods(c.conds), move = 4 + halfStat('agility', c) + hurt.move - tired.move;
  if (hurt.half || tired.half || cond.slow) move = Math.floor(move / 2);
  return { health: Math.max(0, (c.racial.health || 0) + m + a + (lb.health || 0)), energy: Math.max(0, (c.racial.energy || 0) + a + sp + (lb.energy || 0)), awareness: halfStat('agility', c) + halfStat('wisdom', c) - tired.all - cond.roll, movement: cond.stuck ? 0 : Math.max(0, Math.min(hurt.moveMax, cond.slow > 1 ? 1 : move, move)) };
}

function maxOf(id) { return derivedOf(C)[id]; }
function featuresOf(c) {
  var pc = PCLASS_BY_ID[c.pclass];
  return pc ? pc.features.filter(function (f) { return f.level <= (c.level || 1); }) : [];
}
function hasFeature(id) { return featuresOf(C).some(function (f) { return f.id === id; }); }

/* The stat a weapon class adds to attack rolls. */
function weaponStat(clsId) {
  if (clsId === 'A') return 'agility';
  if (clsId === 'C') return 'might';
  if (clsId === 'B') return statOf('agility') > statOf('might') ? 'agility' : 'might';
  return null;
}

/* value is added to the hit roll (half the stat), damage to the damage roll (the full stat). */
function weaponBonus(it) {
  var id = weaponStat(it.cls.id);
  return { id: id, value: id ? halfStat(id) : 0, damage: id ? statOf(id) : 0 };
}

/* Techniques from your class that you have unlocked. */
function techniquesOf(c) {
  var pc = PCLASS_BY_ID[c.pclass];
  if (!pc) return [];
  return pc.techniques.filter(function (x) { return x.level <= (c.level || 1) && TECHNIQUES[x.id]; }).map(function (x) { return TECHNIQUES[x.id]; });
}
