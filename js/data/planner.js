/* What the GM's planner offers: kinds of entries, places and scenes, and the ways an adventure can be built. */

var WORLD_KINDS = [['place', 'Place'], ['group', 'Faction'], ['person', 'Person'], ['lore', 'History'], ['other', 'Other']];
var WORLD_PLURAL = { place: 'Places', group: 'Factions', person: 'People', lore: 'History', other: 'Other' };
var PLACE_TYPES = [['', 'Not set'], ['hub', 'Settlement or base'], ['site', 'Dungeon or lair'], ['wild', 'Wilderness'], ['mark', 'Landmark'], ['region', 'Region']];
var DANGERS = [['', 'Not set'], ['safe', 'Safe'], ['uneasy', 'Uneasy'], ['danger', 'Dangerous'], ['deadly', 'Deadly']];
var STANCES = [['', 'Not set'], ['friend', 'Friendly'], ['wary', 'Wary'], ['foe', 'Hostile'], ['hidden', 'Hiding their aims']];
var TALE_STATES = [['idea', 'Idea'], ['ready', 'Ready to play'], ['running', 'Being played'], ['done', 'Finished']];
var STEP_KINDS = [['', 'Not set'], ['fight', 'Combat'], ['talk', 'Social'], ['explore', 'Exploration'], ['trap', 'Trap or puzzle'], ['rest', 'Rest or reward'], ['end', 'Ending']];
var CLOCK_SIZES = [4, 6, 8];
/* A secret needs this many clues, and read-aloud text is best kept under this many words. */
var CLUES_MIN = 3, READ_WORDS = 70;

/* The shapes come from the user's notes on how great adventures are built. scenes, clock and secret are the starter outline, and flow says which scenes each one leads to (counting from 0). */
var TALE_SHAPES = [
  { id: 'hub', name: 'Quest hub', text: 'A safe settlement gives rumours, rest and jobs. Dungeons and lairs lie around it, and the players choose where to go.',
    scenes: [['talk', 'The party arrives at the settlement. Something is wrong, and someone asks for help.'], ['talk', 'Rumours: three people know about three different places.'], ['explore', 'The first lead, close to home.'], ['fight', 'The second lead, held by a rival or a monster.'], ['rest', 'Back to the settlement. The news has spread, and something has changed.'], ['fight', 'The threat behind it all.']],
    flow: [[1], [2, 3], [4], [4], [5]],
    clock: ['The threat reaches the settlement', 'The settlement is attacked and is no longer safe.'], secret: 'Who is really behind the trouble' },
  { id: 'sandbox', name: 'Open region', text: 'One region with clear borders and varied places. The players roam as they like, and the factions keep moving.',
    scenes: [['explore', 'The party enters the region and learns why leaving is hard.'], ['talk', 'A faction makes them an offer.'], ['talk', 'A rival faction makes a different one.'], ['explore', 'A place nobody has returned from.'], ['trap', 'Something old still guards what the factions want.'], ['fight', 'The strongest faction makes its move.']],
    flow: [[1, 2, 3], [4], [4], [4], [5]],
    clock: ['The strongest faction takes over', 'It controls the region, and its enemies go into hiding.'], secret: 'What the factions are really fighting over' },
  { id: 'crawl', name: 'Journey', text: 'Travel from point to point. Weather, supplies, hazards and chance meetings make the road matter.',
    scenes: [['talk', 'Why they must go, and how long they have.'], ['explore', 'The first stretch. Choose between the fast road and the safe one.'], ['trap', 'The land itself is against them: a river, a storm or a broken bridge.'], ['rest', 'Shelter, at a price.'], ['fight', 'Something has been following them.'], ['explore', 'They arrive. It is not what they were told.']],
    flow: [[1], [2], [3], [4], [5]],
    clock: ['Supplies run low', 'Everyone gains a level of Fatigue.'], secret: 'What is waiting at the end of the road' },
  { id: 'site', name: 'Dungeon', text: 'One large place with linked rooms, patrols, hazards and groups who want different things.',
    scenes: [['explore', 'The way in. There is more than one.'], ['trap', 'A hazard that shows how this place works.'], ['talk', 'Someone inside would rather talk than fight.'], ['fight', 'A patrol, or the guards of a deeper level.'], ['rest', 'A room that can be made safe, for a while.'], ['fight', 'The heart of the place.']],
    flow: [[1], [2, 3], [4], [4], [5]],
    clock: ['The alarm spreads', 'Every group in the place is hunting the party.'], secret: 'The weakness of whatever rules this place' },
  { id: 'arcs', name: 'Linked stories', text: 'Short stories that each stand alone, tied together by a patron, a home base or a theme.',
    scenes: [['talk', 'The patron gives them the first job.'], ['explore', 'Story one.'], ['fight', 'Story two.'], ['trap', 'Story three.'], ['rest', 'Back to the patron, who knows more than they should.'], ['fight', 'The stories meet.']],
    flow: [[1, 2, 3], [4], [4], [4], [5]],
    clock: ['The patron\u2019s own plan', 'The patron no longer needs the party.'], secret: 'What links the stories' }
];
