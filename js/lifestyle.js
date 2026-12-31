/* Lifestyles on a character: the innate skill, and using the feature and perk. */

function lifeOf(c) { return LIFE_BY_ID[c.lifestyle] || null; }
/* The skill a character is naturally gifted at. Lifestyles with two let the player choose. */
function innateSkill(c) {
  var l = lifeOf(c);
  return !l ? '' : l.innate.indexOf(c.innate) >= 0 ? c.innate : l.innate[0];
}
/* Innate skills start at +2 and gain +1 every 3 levels: 3, 6, 9 and so on. */
function innateValue(level) { return 2 + Math.floor((level || 1) / 3); }
/* Every character adds the same bonus to hit rolls, with weapons, techniques and spells, whatever their innate skill is. */
function hitInnate() { return innateValue(C.level); }
/* A skill's total: half its stat, rounded down, plus the innate bonus if it is the character's innate skill. */
/* What is added to that half: the innate bonus and the equipped pack. */
function skillGift(sk) { return (innateSkill(C) === sk.id ? innateValue(C.level) : 0) + packBonus(sk.id); }
function skillScore(sk) { return halfStat(skillStatId(sk)) + skillGift(sk) + tiredSkill(sk); }
function skillName(id) { return SKILLS.find(function (s) { return s.id === id; }).name; }

/* The lifestyle's feature and perk, with the ids their uses are saved under. */
function lifeParts(l) {
  return [{ key: 'life-feature', kind: 'Feature', name: l.feature.name, d: l.feature }, { key: 'life-perk', kind: 'Perk', name: l.name + ' perk', d: l.perk }];
}
function lifeMeta(p) {
  var c = p.d.cost;
  return [p.kind === 'Perk' ? '' : p.kind, !c && !p.d.uses ? 'Always on' : '', c ? c.ap + ' AP and ' + c.up + ' UP' : '', p.d.uses ? 'Once per ' + p.d.uses : ''].filter(Boolean).join(' \u00B7 ');
}
/* The choices in a lifestyle's starting gear. picks holds the item id chosen for each, in the same order. */
function lifeChoices(l) { return l.gear.filter(function (g) { return typeof g !== 'string'; }); }
function choiceIds(g) { return g.groups.reduce(function (all, x) { return all.concat(x[1]); }, []); }
/* What a choice gives: the item, and anything that comes with it. Nothing until it is made. */
function choiceGear(g, id) {
  var from = g.groups.find(function (x) { return x[1].indexOf(id) >= 0; });
  return from ? [id].concat(from[2] || []) : [];
}
/* Every item id a lifestyle gives with these picks. */
function lifeGearIds(l, picks) {
  var all = lifeChoices(l);
  return l.gear.reduce(function (out, g) { return out.concat(typeof g === 'string' ? g : choiceGear(g, picks[all.indexOf(g)])); }, []);
}
function lifeGearText(l, picks) {
  var all = lifeChoices(l);
  return l.gear.map(function (g) {
    var ids = typeof g === 'string' ? [g] : choiceGear(g, picks[all.indexOf(g)]);
    if (!ids.length) return 'your choice of ' + g.label;
    return ids.map(function (id) { var it = itemOf(id); return tradeName(it, it.kind === 'ammo' ? AMMO_BUNDLE : 0); }).join(', ');
  }).join(', ');
}
function isImplement(id) { return itemOf(id).kind === 'implement'; }
/* True if a lifestyle can start with something to cast with. */
function lifeCasts(l) { return lifeChoices(l).some(function (g) { return choiceIds(g).some(isImplement); }); }
/* Puts the starting gear in a character's bag as personal goods, and adds the starting wealth to their coins. */
function giveLifeGear(c, l, picks) {
  lifeGearIds(l, picks).forEach(function (id) {
    var ammo = itemOf(id).kind === 'ammo', ent = ammo && c.bag.find(function (e) { return e.itemId === id; });
    if (!ent) { ent = { uid: newUid(), itemId: id }; if (ammo) ent.qty = 0; c.bag.push(ent); }
    if (ammo) ent.qty += AMMO_BUNDLE;
    makePersonal(ent, ammo ? AMMO_BUNDLE : 0);
  });
  marksToCoins(l.wealth).forEach(function (x) { c.coins[x.coin.id] = Math.min(COIN_MAX, c.coins[x.coin.id] + x.n); });
}

function lifeNote(msg) { showNote('lifeMsg', msg); turnNote(msg); }

/* Rolls the 1d4 that M1 adds, and logs it. */
function rollM1(p) {
  unlockAudio();
  var r = rand(M1_DIE);
  playLand(); buzz(20);
  rollHistory.unshift({ name: p.name + ' \u00B7 M1', n: 1, s: M1_DIE, tone: 'var(--gold)', vals: [r], matches: 0, mult: 1, total: r, bonus: 0, stat: null, text: '1d' + M1_DIE + ' (' + r + ') for ' + p.d.m1 });
  if (rollHistory.length > 12) rollHistory.pop();
  renderLog();
  return 'M1 rolled ' + r + '. Add it to ' + p.d.m1 + '.';
}

/* The lifestyle feature that rerolls a hit die, if the character has one. */
function rerollPart() {
  var l = lifeOf(C);
  return l && l.feature.reroll ? lifeParts(l)[0] : null;
}

function useLife(p) {
  var c = p.d.cost, t = C.turn, msg = p.name + ' used.';
  if (p.d.reroll) {
    /* Only spent once a die is tapped. */
    if (C.used[p.key]) { lifeNote(p.name + ' is already used. ' + regainText(p.d.uses)); return; }
    if (!canPick()) { lifeNote('Roll to hit with a melee weapon first, then use ' + p.name + ' before you roll damage.'); return; }
    lifeNote('');
    if ($('page-roller').hidden) goTo('roller'); else pinTray();
    startPick(p.name, function () { C.used[p.key] = true; persist(); refreshCombat(); });
    return;
  }
  if (c) {
    if (!t.active || t.ap < c.ap || t.up < c.up) { lifeNote(p.name + ' needs your turn, with ' + c.ap + ' AP and ' + c.up + ' UP left.'); return; }
    t.ap -= c.ap;
    t.up -= c.up;
    msg = p.name + ': each ally adds 1d' + M1_DIE + ' to their next attack.';
  }
  if (p.d.uses) C.used[p.key] = true;
  if (p.d.heal) msg = p.name + ': touch an ally to heal ' + Math.max(0, statOf(p.d.heal)) + ' HP.';
  if (p.d.rollOnUse) msg = p.name + ': ' + rollM1(p);
  persist();
  refreshCombat();
  lifeNote(msg);
}

function renderLifestyle() {
  var l = lifeOf(C), host = $('lifeList');
  host.innerHTML = '';
  $('lifeCount').textContent = l ? '(' + l.name + ')' : '';
  $('lifeFold').hidden = !l;
  $('lifeNone').hidden = !!l;
  if (!l) return;
  var id = innateSkill(C), inn = el('div', 'feat');
  inn.appendChild(el('span', 'tech-name', skillName(id) + ' +' + innateValue(C.level)));
  inn.appendChild(el('span', 'tech-meta', 'Innate skill'));
  inn.appendChild(el('span', 'tech-text', 'Added to your ' + skillName(id) + ' skill. It grows by 1 every 3 levels, next at level ' + (Math.floor(C.level / 3) + 1) * 3 + '.'));
  host.appendChild(inn);
  lifeParts(l).forEach(function (p) {
    var spent = !!C.used[p.key], box = el('div', 'feat' + (spent ? ' spent' : '')), acts = el('div', 'feat-acts');
    box.appendChild(el('span', 'tech-name', p.name));
    box.appendChild(el('span', 'tech-meta', lifeMeta(p)));
    box.appendChild(el('span', 'tech-text', p.d.text));
    if (p.d.heal) box.appendChild(el('span', 'feat-now', 'Heals ' + Math.max(0, statOf(p.d.heal)) + ' HP.'));
    if (spent) box.appendChild(el('span', 'feat-now', 'Used. ' + (p.d.uses === 'encounter' ? 'Regain it in your next encounter.' : regainText(p.d.uses))));
    function act(label, cls, fn) { var b = el('button', cls, label); b.type = 'button'; b.setAttribute('aria-label', label + ': ' + p.name); b.addEventListener('click', fn); acts.appendChild(b); }
    if ((p.d.uses || p.d.cost) && !spent) act(p.d.rollOnUse ? 'Use and roll 1d' + M1_DIE : 'Use', 'btn', function () { useLife(p); });
    if (p.d.m1 && !p.d.rollOnUse) act('Roll M1 (1d' + M1_DIE + ')', 'btn ghost', function () { lifeNote(rollM1(p)); });
    if (spent) act(p.d.uses === 'encounter' ? 'New encounter' : 'Regain use', 'btn ghost', function () { delete C.used[p.key]; persist(); refreshCombat(); lifeNote(''); });
    if (acts.firstChild) box.appendChild(acts);
    host.appendChild(box);
  });
}

/* Lifestyle features used in a fight also get a button on the Roller. */
function addLifeButton(quick) {
  var l = lifeOf(C), p = l && lifeParts(l)[0];
  if (!p || !p.d.quick) return;
  var spent = !!C.used[p.key], c = p.d.cost, b = el('button', 'btn ghost', p.name);
  b.type = 'button';
  b.appendChild(el('small', null, spent ? 'Used' : c ? c.ap + ' AP and ' + c.up + ' UP' : 'Once per ' + p.d.uses));
  b.disabled = spent || !!c && (!C.turn.active || C.turn.ap < c.ap || C.turn.up < c.up);
  b.addEventListener('click', function () { useLife(p); });
  quick.appendChild(b);
}
$('lifeChoose').addEventListener('click', function () { openLifestyle(); });
