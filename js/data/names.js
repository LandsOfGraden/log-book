/* Names for random characters, by race: [first names, last names]. */
var RACE_NAMES = {
  human: [['Aldric', 'Brenna', 'Corwin', 'Dara', 'Edric', 'Fiora', 'Garrick', 'Helena', 'Joren', 'Marta', 'Rowan', 'Tessa'], ['Ashdown', 'Blackwell', 'Carver', 'Dunmore', 'Fairwind', 'Holt', 'Marsh', 'Thatcher']],
  sprigan: [['Alder', 'Bryony', 'Fennel', 'Hazel', 'Linden', 'Moss', 'Reed', 'Sorrel', 'Tansy', 'Thistle', 'Willow', 'Yarrow'], ['Barkhide', 'Deeproot', 'Dewfall', 'Greenbough', 'Leafturn', 'Mossmantle', 'Oakheart', 'Underfern']],
  sylvari: [['Aelis', 'Caelum', 'Elowen', 'Faelar', 'Ilyana', 'Lorien', 'Maelis', 'Naeris', 'Saelith', 'Thalior', 'Vaelen', 'Yllana'], ['Brightwater', 'Crystalbough', 'Dawnsong', 'Evenstar', 'Moonwell', 'Silverstream', 'Starbloom', 'Windwhisper']],
  dwarf: [['Balda', 'Brokk', 'Dagna', 'Durgan', 'Gerda', 'Grimbold', 'Hilda', 'Korrin', 'Orsik', 'Runa', 'Thora', 'Ulfgar'], ['Anvilborn', 'Coppervein', 'Deepdelver', 'Granitebrow', 'Ironhand', 'Oathstone', 'Stonehelm', 'Strongforge']],
  orc: [['Brakka', 'Dursha', 'Gorrak', 'Grusha', 'Kargan', 'Mogra', 'Orzak', 'Ragna', 'Shurga', 'Thrakk', 'Urzog', 'Vorka'], ['Bonebreaker', 'Bloodoath', 'Ironjaw', 'Redtusk', 'Skullsplitter', 'Stormfist', 'Warcry', 'Wolfbane']],
  halfling: [['Bramble', 'Clover', 'Daisy', 'Finnick', 'Juniper', 'Merrin', 'Nettie', 'Perrin', 'Poppy', 'Rosco', 'Tobin', 'Wren'], ['Applebarrel', 'Butterfield', 'Goodhearth', 'Honeywell', 'Hilltopple', 'Quickfoot', 'Teakettle', 'Warmbread']],
  draconian: [['Azrakar', 'Drazira', 'Ferrax', 'Ignara', 'Kaelthis', 'Morvrax', 'Pyrassa', 'Rhazan', 'Sirrath', 'Tharixa', 'Vorazen', 'Zarekh'], ['Ashwing', 'Cinderscale', 'Embercrest', 'Flamebrand', 'Goldscale', 'Skyrend', 'Smokethroat', 'Wyrmblood']],
  'aether-touched': [['Aurel', 'Cirrus', 'Eon', 'Halcyon', 'Isolde', 'Lumen', 'Nova', 'Oriel', 'Seren', 'Sol', 'Vesper', 'Zephyr'], ['Farlight', 'Glimmerveil', 'Leyborn', 'Nightglow', 'Palefire', 'Starfall', 'Veilwalker', 'Wanderlight']]
};
/* The stats each class relies on, best first. Random characters put most of their points there. */
var CLASS_STATS = { vanguard: ['might', 'agility'], skirmisher: ['agility', 'might'], willshaper: ['spirit', 'wisdom', 'intelligence'], willbender: ['intelligence', 'spirit', 'agility'] };
