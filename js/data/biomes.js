/* The kinds of land a hexagon on a map can be. Until a tile has art it is a plain color with its short name on it.
   deep: found underground. wall: paths go around it.
   The art is the user's own: see tile-template and js/data/tile-art.js. Ids are saved and give the picture files their names, and their order is sent to players, so add new ones at the end. */
var BIOMES = [
  { id: 'plains', name: 'Plains', color: '#93A65A' },
  { id: 'forest', name: 'Forest', color: '#4C8052' },
  { id: 'jungle', name: 'Jungle', color: '#2C7A5B' },
  { id: 'hills', name: 'Hills', color: '#A39358' },
  { id: 'mountain', name: 'Mountains', short: 'Mountain', color: '#858992' },
  { id: 'marsh', name: 'Marsh', color: '#66826F' },
  { id: 'river', name: 'River or lake', short: 'Water', color: '#4C8DB5' },
  { id: 'coast', name: 'Coast', color: '#C2B783' },
  { id: 'sea', name: 'Sea', color: '#2F6794' },
  { id: 'desert', name: 'Desert', color: '#D2AC62' },
  { id: 'snow', name: 'Snow and ice', short: 'Snow', color: '#CBDAE0' },
  { id: 'waste', name: 'Wasteland', short: 'Waste', color: '#8D7468' },
  { id: 'town', name: 'Farms and towns', short: 'Town', color: '#B58C68' },
  { id: 'tunnel', name: 'Tunnel', color: '#9C8F80', deep: true },
  { id: 'cavern', name: 'Cavern', color: '#75695E', deep: true },
  { id: 'pool', name: 'Underground water', short: 'Pool', color: '#3B7F8F', deep: true },
  { id: 'chasm', name: 'Chasm', color: '#2A2733', deep: true },
  { id: 'crystal', name: 'Crystals', short: 'Crystal', color: '#A58AC9', deep: true },
  { id: 'fungus', name: 'Fungus', color: '#7E9C8A', deep: true },
  { id: 'lava', name: 'Lava', color: '#D2603A', deep: true },
  { id: 'rock', name: 'Solid rock', short: 'Rock', color: '#4A4A50', deep: true, wall: true }
];
var HEX_KM = 10; /* how far one hexagon is on a new map, until the GM changes it */
var MAP_UNITS = [['km', 'km'], ['mi', 'miles'], ['m', 'metres'], ['ft', 'feet']];
