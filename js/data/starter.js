/* What the starter shop sells on the last step of character creation. Prices come from item-info.js.
   Common, cheap gear only. To change the stock, add or remove item ids: [heading, [ids]]. */
var STARTER_STOCK = [
  ['Weapons', ['club', 'throwing-knife', 'javelin', 'dagger', 'hatchet', 'sling', 'shortsword', 'spear', 'mace', 'shortbow']],
  ['Armour', ['basic-light-armour', 'buckler']],
  ['Casting', ['wand', 'focus']],
  ['Ammo', ['basic-ammo-a', 'basic-ammo-b', 'basic-ammo-c']],
  ['Supplies', ['preserved-rations', 'travel-rations', 'lantern', 'rope', 'writing-tools', 'map-case', 'tent', 'healer-s-kit']]
];
/* The most of one item a new character can buy. */
var STARTER_MAX = 20;
