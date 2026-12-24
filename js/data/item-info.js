/* What each item costs and its description, by item id. Fill these in as they are decided.
   Only the ammo prices are decided. The rest are assumed starting values, to be adjusted.
   cost is in Marks: 10 is shown as 1 Crest and 0.5 as 5 Shards. null means no price yet.
   text is the description. '' shows "Description to be added at a later date."
   Use \' for an apostrophe inside the quotes. */
var ITEM_INFO = {
  /* Weapons */
  'dagger': { cost: 20, text: '' },
  'dirk': { cost: 20, text: '' },
  'stiletto': { cost: 25, text: '' },
  'throwing-knife': { cost: 10, text: '' },
  'shortbow': { cost: 100, text: '' },
  'repeater-crossbow': { cost: 250, text: '' },
  'shortsword': { cost: 60, text: '' },
  'scimitar': { cost: 80, text: '' },
  'longsword': { cost: 120, text: '' },
  'katana': { cost: 150, text: '' },
  'longbow': { cost: 150, text: '' },
  'greataxe': { cost: 180, text: '' },
  'greatsword': { cost: 200, text: '' },
  'greathammer': { cost: 180, text: '' },
  'greatbow': { cost: 220, text: '' },
  /* Armour */
  'basic-light-armour': { cost: 100, text: '' },
  'basic-medium-armour': { cost: 300, text: '' },
  'basic-heavy-armour': { cost: 800, text: '' },
  /* Implements */
  'wand': { cost: 120, text: '' },
  'focus': { cost: 120, text: '' },
  'tome': { cost: 200, text: '' },
  'staff': { cost: 250, text: '' },
  /* Ammo, per bundle of 10 */
  'basic-ammo-a': { cost: 10, text: '' },
  'poison-coated-1': { cost: 100, text: '' },
  'basic-ammo-b': { cost: 10, text: '' },
  'poison-coated-1-b': { cost: 100, text: '' },
  'basic-ammo-c': { cost: 10, text: '' },
  'poison-coated-1-c': { cost: 100, text: '' },
  /* Tools */
  'writing-tools': { cost: 10, text: '' },
  'spellbook': { cost: 100, text: '' },
  'preserved-rations': { cost: 5, text: '' },
  'musical-instrument': { cost: 50, text: '' },
  'costume': { cost: 30, text: '' },
  'artisan-s-tools': { cost: 80, text: '' },
  'thieves-tools': { cost: 100, text: '' },
  'sailor-s-gear': { cost: 40, text: '' },
  'ritual-components': { cost: 60, text: '' },
  'ledger': { cost: 5, text: '' },
  'scales': { cost: 20, text: '' },
  'fine-clothes': { cost: 60, text: '' },
  'tent': { cost: 30, text: '' },
  'travel-rations': { cost: 5, text: '' },
  'disguise-kit': { cost: 75, text: '' },
  'healer-s-kit': { cost: 50, text: '' },
  'pickaxe': { cost: 15, text: '' },
  'lantern': { cost: 10, text: '' },
  'farming-tools': { cost: 25, text: '' },
  'map-case': { cost: 10, text: '' },
  'compass': { cost: 50, text: '' },
  'tinkerer-s-kit': { cost: 80, text: '' },
  'seal-of-office': { cost: 100, text: '' },
  'fine-attire': { cost: 120, text: '' },
  'animal-care-supplies': { cost: 20, text: '' },
  'soul-crafter-s-apprentice-tools': { cost: 150, text: '' }
};
