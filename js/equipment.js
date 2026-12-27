/* Moving items between the bag and the equipment slots. */

function slotEntry(ch, slot) { return ch.equipped.find(function (e) { return e.slot === slot; }) || null; }

/* Slots an item can go in: Class C weapons and ranged weapons without the one-handed property use both hands, other weapons use a hand, shields use the off hand, armour is body armour. */
function itemSlots(it) {
  if (it.kind === 'armour') return [it.slot || 'body'];
  if (it.category === 'weapon') {
    if (it.cls.id === 'C' || (it.type === 'ranged' && !it.onehanded)) return ['twohand'];
    return ['mainhand', 'offhand'];
  }
  if (it.kind === 'shield') return ['offhand'];
  if (it.kind === 'pack') return ['pack'];
  if (it.kind === 'implement') return it.dice.twohand ? ['twohand'] : ['mainhand', 'offhand'];
  return [];
}

/* Slots that are open right now. A two handed weapon needs both hands empty, and a hand weapon needs the two handed slot empty. */
function freeSlotsFor(ch, it) {
  var hands = woundMods(ch).hands;
  return itemSlots(it).filter(function (sl) {
    if (slotEntry(ch, sl)) return false;
    if (hands[sl] || (sl === 'twohand' && (hands.mainhand || hands.offhand))) return false;
    if (sl === 'twohand') return !slotEntry(ch, 'mainhand') && !slotEntry(ch, 'offhand');
    if (sl === 'mainhand' || sl === 'offhand') return !slotEntry(ch, 'twohand');
    return true;
  });
}

/* Why nothing can go in an empty slot right now, or ''. */
function slotBlock(ch, slot) {
  var hands = woundMods(ch).hands, both = slot === 'twohand';
  if (hands[slot] || (both && (hands.mainhand || hands.offhand))) return both ? 'You need both hands for this, and one is injured.' : 'This hand is injured and cannot hold anything.';
  var inWay = (both ? ['mainhand', 'offhand'] : slot === 'mainhand' || slot === 'offhand' ? ['twohand'] : []).map(function (sl) { return slotEntry(ch, sl); }).filter(Boolean);
  return inWay.length ? 'Unequip ' + inWay.map(function (e) { return itemOf(e.itemId).name; }).join(' and ') + ' first.' : '';
}

/* What the equipped pack adds to a skill. */
function packBonus(skillId) {
  var e = slotEntry(C, 'pack'), it = e && itemOf(e.itemId);
  return it && it.kind === 'pack' && it.skills.indexOf(skillId) >= 0 ? it.tier : 0;
}

function moveEntry(uid, from, to, slot) {
  var i = C[from].findIndex(function (e) { return e.uid === uid; });
  if (i < 0) return;
  var moved = C[from][i];
  if (to === 'equipped') {
    if (freeSlotsFor(C, itemOf(moved.itemId)).indexOf(slot) < 0) return;
    moved.slot = slot;
  } else {
    delete moved.slot;
  }
  C[to].push(C[from].splice(i, 1)[0]);
  persist();
  renderChar();
  updateOwned();
}

function dropEntry(uid) {
  var i = C.bag.findIndex(function (e) { return e.uid === uid; });
  if (i < 0) return;
  C.bag.splice(i, 1);
  persist();
  renderChar();
  updateOwned();
}
