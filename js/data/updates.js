/* The roadmap, and what is new in each version. The newest version here is the app version. */

/* What's being worked on, shown as a numbered list on the main menu: [title, description]. */
var ROADMAP = [
  ['All basic classes', 'Vanguard, Skirmisher, Willshaper and Willbender.'],
  ['Cantrips', 'Conservative energy spells.'],
  ['Combat spells', 'Less conservative and more BANG... BOOM.'],
  ['Support spells', 'Less conservative and more helpful and handy.'],
  ['Expanded items list', 'More armor options, including helms, gloves, boots, trinkets and more.'],
  ['Affinity system', 'Characters gain an inherent affinity, such as fire/ice or time/decay. These develop into affinity classes that grant bonuses at levels 4, 5, 7, 8, 10, 11, 13, 14, 16, 17, 19 and 20. For example, a Vanguard of the Pyre and a Willshaper of the Pyre both have a fire affinity class.'],
  ['Group session integration', 'Players can interact with each other within a localized environment. Heal and buff, trade items amongst each other, view who is engaged with who in combat, and more.']
];

/* What's new, newest first. The top entry's version is the app version shown on the main menu. */
var UPDATES = [
  { version: '0.71.0', title: 'Curses', notes: [
    'New condition: Cursed. It has the effect of another condition, such as Cursed: Bleeding (1), and never ends by itself.',
    'Pass a Medicine check once a day to hold a curse, or it gets a level worse at your next full rest. Only removing the curse ends it.',
    'Severity now comes from what causes a condition. GMs choose what an enemy\u2019s hit gives when they make it, and damaged players get it by themselves during a session.',
    'Poison coated ammo gives Poisoned (1). In a session, the GM is asked whether the target made its save.',
    'A full rest no longer ends a disease, which has to be cured. Aethereal Wave can cure your own poison or disease.' ] },
  { version: '0.70.0', title: 'Worse conditions', notes: [
    'Conditions now have a severity. Bleeding (2) deals 2d4 damage each turn, Bleeding (3) deals 3d4, and so on up to 5.',
    'Poisoned, Diseased, Burning and Frightened go up to 5, Blinded, Stunned and Held to 3, and Slowed to 2. Prone and Silenced have no levels.',
    'Pick the severity when adding a condition. Choosing one that is already there changes it.' ] },
  { version: '0.69.0', title: 'Play without a connection', notes: [
    'Once you have opened the app online, it opens without a connection too, with your characters and dice. Live sessions still need one.',
    'Online, you always get the newest version as before.'
  ] },
  { version: '0.68.0', title: 'Favorites and a simpler Roller', notes: [
    'Keep up to 8 attacks, spells and skills at the top of the Roller. Tap Choose under Favorites to pick them.',
    'Performance is folded away until you tap it, and the roll log shows your last 4 rolls with the rest a tap away.',
    'Attacks and techniques fade once you have no Action Points left this turn.'
  ] },
  { version: '0.67.0', title: 'Session journal', notes: [
    'Each character has a Journal on the Character page, with an entry for each session. It is included when you export them.',
    'GMs have one on the Main page, with a part to read out or show to players, and private notes.',
    'Players can add the words of a handout to their journal to keep them.'
  ] },
  { version: '0.66.0', title: 'Handouts', notes: [
    'GMs can write letters and clues in their Compendium, add a picture, and show them to everyone in a session.',
    'A handout opens on each player\u2019s screen, and they can read it again from the Roller until they leave the session.'
  ] },
  { version: '0.65.0', title: 'See your party', notes: [
    'During a session, players see the rest of the party on the Roller: Health, wounds and conditions, kept up to date as they change.',
    'It shows outside fights too. Energy, AT and DT are still only for that player and the GM.'
  ] },
  { version: '0.64.0', title: 'Tap a word', notes: [
    'Game words such as AT, Energy, Fatigue and Crescendo have a dotted line under them. Tap one for a short explanation without leaving the page.',
    'It works in labels, features, wounds, class levels and the rules guide.'
  ] },
  { version: '0.63.0', title: 'Conditions', notes: [
    'Poisoned, Prone, Stunned and eight more. Each one changes your rolls, AT, Movement or points by itself, and counts down as your turns end.',
    'Add one under Condition on your Character page. Badges on the Roller show what you have, and tapping one removes it.',
    'GMs can add conditions to enemies, NPCs and players. Everyone sees them in the turn order and the banner at the top.',
    'Bleeding and burning deal their damage at the start of a turn. A rest ends everything except a disease.'
  ] },
  { version: '0.62.0', title: 'Build it, then run it', notes: [
    'The GM Plans page now has two sides. Build is for writing your world and adventures. Run is for playing them.',
    'Run shows one adventure at a time, in four parts: Now, Place, Clues and Scenes. It starts with your hook and the first scene.',
    'Nothing you wrote can be changed while running, and locations stay put on the map. Switch to Build to edit.',
    'Every adventure has its own Run and Edit buttons. Start over clears your progress but keeps what you wrote.',
    'After starting a combat, a button on the Roller takes you back to your adventure.',
    'Scenes that were never linked now play in the order they are listed.'
  ] },
  { version: '0.61.0', title: 'Maps inside maps', notes: [
    'GMs can build as many maps as they like and keep them inside each other: a world, a valley in it, a cave in the valley.',
    'A location can lead to its own map. Each map has its own scale, in km, miles, metres or feet.',
    'Eight kinds of underground land, from tunnels to lava. Paths go around solid rock.',
    'Map tiles are now plain colors with their names, ready for hand-drawn art.'
  ] },
  { version: '0.60.0', title: 'A full-screen map', notes: [
    'On phones the map now fills the whole screen, for the GM and for players.',
    'Zoom with the + and \u2212 buttons, or pinch with two fingers. Two fingers also move the map.' ] },
  { version: '0.59.0', title: 'Party pin and locked locations', notes: [
    'Drag the party\u2019s flag across the map to move them to a location, or anywhere on the way. It tells you how far they are going.',
    'Open a location and lock its position, so it cannot be dragged by accident.' ] },
  { version: '0.58.0', title: 'A hexagon map', notes: [
    'The GM\u2019s map is now made of hexagons. Drag a location and it snaps into place, with a path of hexagons to the places it is linked to.',
    'Each hexagon is a distance, about 10 km unless the GM changes it, so every route shows how far it is.',
    'Tap any hexagon to give it a biome, notes, events and an encounter, or paint biomes across the land.',
    'GMs can show the map to players, who see the land, the distances and where the party is. Locations can be kept hidden.' ] },
  { version: '0.57.0', title: 'A flowchart for your adventures', notes: [
    'Each scene can lead to one or more others. Your adventure draws them as a flowchart, with endings.',
    'Being played now shows the scene happening now and what comes next. Tap Go to move on, or Undo to step back.',
    'You can still jump to any scene. Scenes with no links are listed as things that could happen any time.',
    'Tap a scene to open it in a pop-up.' ] },
  { version: '0.56.2', title: 'Ticked scenes stay put', notes: [
    'In Being played, ticking a scene or clue now leaves it in the list with a checkmark. Tap it again to undo.' ] },
  { version: '0.56.1', title: 'Plans open in a pop-up', notes: [
    'Places, people, factions and combats now open in a pop-up over what you were looking at, so the page stays put.',
    'Open one from inside another, then use Back to return. Tap Edit to change it.',
    'Your world list is now short rows, grouped by kind.' ] },
  { version: '0.56.0', title: 'Build combats for your adventures', notes: [
    'GM Plans has a Combats section. Choose the enemies and reinforcements, and write what to read aloud and how the fight goes.',
    'Each combat shows whether it looks easy, fair, hard or deadly for your party.',
    'Slot combats into scenes and rooms, then put one on the Roller with a single tap.' ] },
  { version: '0.55.0', title: 'A planner for whole worlds', notes: [
    'GM Plans: choose a shape for your adventure, such as a quest hub, journey or dungeon, and get a starter outline.',
    'Places now have a map, routes, rooms to read aloud and events to roll. Factions have goals and clocks.',
    'Secrets track their clues, and a checklist shows what a story still needs.',
    'Set a story to Being played to run it from the GM Main page.' ] },
  { version: '0.54.0', title: 'Innate bonus to hit', notes: [
    'Everyone now adds their innate bonus to hit rolls with weapons, techniques and spells: +2 at level 1, +3 at level 3, and 1 more every 3 levels after that.',
    'The number beside each weapon on the Roller includes it.' ] },
  { version: '0.53.0', title: 'Desktop layout', notes: [
    'Computers now have their own layout: a side menu, the dice tray always in view, and pages in columns that use the whole screen.',
    'Choose Desktop, Mobile or Automatic under Layout in Settings.' ] },
  { version: '0.52.0', title: 'Bare-handed casting', notes: [
    'Spells can be cast with bare hands. Keep one hand free and roll a d20 to reach the Target Number.',
    'Bare hands show as a card on the Roller for anyone who knows a spell.' ] },
  { version: '0.51.0', title: 'Lifestyle gear', notes: [
    'Every lifestyle now starts with gear that suits its role, including a weapon, armour or implement of your choice.',
    'Soldiers choose medium or heavy armour, and a one-handed weapon with a Round shield or a two-handed weapon.',
    'New items: Crafting hammer, Wrench, Pitchfork, Rope, Blueprints, Prototype gadget, Animal whistle and Blank core.',
    'Gear a new character starts with is personal goods. It can only be sold when the GM opens a market that buys it.' ] },
  { version: '0.50.0', title: 'Compendium and starter shop', notes: [
    'Spend your starting wealth in the starter shop, on the last step of character creation.',
    'The Items page is now the Compendium, with sections for items, classes and rules.',
    'Look up every class and what it gains at each level. Affinity classes will be added there.',
    'A new rules guide explains how the game works, with a table of contents.' ] },
  { version: '0.49.0', title: 'Targets first and random characters', notes: [
    'Create a random character: one tap picks everything, and you can change any of it before you save.',
    'In a live session, choose your target before you roll to hit. The hit is checked for you, and the damage goes straight to your target.',
    'Spells cast first, then choose a target. A burst can target several enemies, and each hit is checked.',
    'End turn is now in the banner at the top on your turn, and stands out once your AP is spent.',
    'GMs can see each attack players make and change a hit or a miss.',
    'A session can only be open in one window of a browser, so a second window can no longer end the fight or replace a player.' ] },
  { version: '0.48.1', title: 'Tray shrinks mid-roll', notes: [
    'The dice tray now shrinks whenever you scroll away, even in the middle of a roll.',
    'The slim bar turns gold and says what the roll still needs, such as \u201Cdid it hit?\u201D. Tap it to open the tray right where you are.' ] },
  { version: '0.48.0', title: 'Smaller dice tray', notes: [
    'The dice tray no longer covers the page after a roll. Scroll on and it shrinks to a slim bar with the result.',
    'Tap the bar to go back to the full tray. It also comes back by itself when you get a new roll ready.',
    'The GM\u2019s dice tray works the same way.' ] },
  { version: '0.47.0', title: 'Turn banner', notes: [
    'During a fight, a banner at the top of every page shows who is acting and who is next. It turns gold when it is your turn.',
    'The GM also sees how many AP and UP are left, and when a player has ended their turn.',
    'The GM can tap Next turn in the banner from any GM page.' ] },
  { version: '0.46.0', title: 'GM pages', notes: [
    'GM Tools now has five pages to swipe between: Roller, Compendium, Main, Shops and Plans.',
    'Main shows every player in the session. Damage, heal, tire, wound, rest, reward or message one of them, or the whole party.',
    'The Compendium keeps your enemies, NPCs and narrative encounters. Show a scene to your players when you start it.',
    'Build shops with your own stock and prices, then open one on your players\u2019 devices. They buy with their own coins.',
    'Plans has room for your world, its adventures and one-offs. Save it all to a backup file.' ] },
  { version: '0.45.0', title: 'GM dice tray', notes: [
    'GM Tools has its own dice tray. Enemies attack the way players do: roll to hit, hit or miss, then roll damage.',
    'The tray gets each enemy ready when its turn comes, and Attack on a card loads any other.',
    'When a player in a live session fails to dodge, the tray asks for the damage and sends it to them.',
    'Players are told when an enemy is defeated, and cannot spend attacks when nobody is left to hit.' ] },
  { version: '0.44.0', title: 'Turn circle', notes: [
    'When your turn comes in a live session, a gold circle pops up at the top right. Tap it to confirm.',
    'The GM gets one too, when the turn passes from a player to an enemy or NPC.',
    'Phones that can vibrate will buzz. iPhones cannot do this from a website, so they show the circle only.' ] },
  { version: '0.43.0', title: 'Attacks between devices', notes: [
    'In a live session, the GM picks who an enemy attacks and the attack appears on that player\u2019s device.',
    'Your AT is checked for you. If the attack gets past it, you can dodge or take the hit.',
    'Damage the GM rolls arrives too, and one tap takes it off your Health, wounds included.',
    'After you roll damage, tap the enemy you hit and it comes off their Health on the GM\u2019s screen.' ] },
  { version: '0.42.0', title: 'Live sessions', notes: [
    'GMs can start a session from Add players in GM Tools and get a code to share.',
    'Players tap Join a session on the main menu, type the code and choose a character.',
    'When the GM starts the fight, players see the rounds, turn order and party morale live on the Roller.',
    'Your turn starts by itself when the GM reaches you, with your AP and UP ready.',
    'GMs can add neutral and allied NPCs. Borders are green for players and allies, red for enemies and blue for neutral.',
    'Characters stay saved on each player\u2019s own device.' ] },
  { version: '0.41.0', title: 'GM Tools', notes: [
    'GMs can run a fight from GM Tools on the main menu, with no character needed.',
    'Add Weak, Standard or Tough enemies for levels 1 to 3, roll their attacks and damage, and track their Health.',
    'Everyone rolls awareness for the turn order, and players above the first enemy can choose their own.',
    'A party morale meter runs from \u22125 to +5. Spend it for a bonus die, or to reroll a hit roll.' ] },
  { version: '0.40.0', title: 'Aether Bolt', notes: [
    'Willshapers and Willbenders have a new spell from level 1: Aether Bolt, an attack on one target.',
    'It costs 2 Energy, has a Target Number of 10, and deals 2d8 + half your Spirit damage.',
    'Characters you already have get it too.' ] },
  { version: '0.39.0', title: 'Rarer armour, shields and implements', notes: [
    'Armour gains +1 AT and +1 DT with each rarity, and shields +1 AT, up to +4 for legendary.',
    'Implements add +1 to the damage or healing of every spell with each rarity, up to +4.',
    'Armour and shields cost far more from rare upwards, so the best are for late in the game.' ] },
  { version: '0.38.0', title: 'Item rarity', notes: [
    'Everything you can equip now has a rarity: common, uncommon, rare, epic or legendary.',
    'Each tier of weapon rolls one more damage die. A common Shortsword deals 1d6 and a rare one 3d6.',
    'Open a weapon on the Items page to pick its rarity, then buy it, or tap Found one if your GM gave it to you.',
    'Search for a name with a rarity, such as "rare shortsword".',
    'The Shortsword now deals d6 damage instead of d4.' ] },
  { version: '0.37.1', title: 'Skill balance', notes: [
    'Skills now add half their stat, rounded down, instead of the full stat.',
    'Innate skill and pack bonuses are still added in full.',
    'Treating wounds uses the new Medicine score too.' ] },
  { version: '0.37.0', title: 'New themes', notes: [
    'The app has a new Fantasy look, with parchment, old lettering and a green felt dice tray.',
    'Prefer something else? Choose Boxy, with square corners and bold outlines, or the Original look in Settings.',
    'Every theme works in light and dark.',
    'The small dice on weapon cards are easier to see in dark mode.' ] },
  { version: '0.36.1', title: 'Spell balance', notes: [
    'Spell damage adds half your stat again: half Spirit for Aether Blast, and half Intelligence for Primed Stance.',
    'Healing Touch now heals half your Spirit plus half your Wisdom, and always at least 1 HP.',
    'Weapon and technique damage still adds the full stat.' ] },
  { version: '0.36.0', title: 'Tap a slot to equip', notes: [
    'Tap an empty slot on the Gear page to see what in your bag fits there, and equip it straight away.',
    'You can also jump to the Items page to see everything you can buy for that slot.' ] },
  { version: '0.35.1', title: 'Hourglass change', notes: [
    'The Hourglass now works once per turn and only turns a 1 into an 8. It used to flip any die, once per roll.' ] },
  { version: '0.35.0', title: 'Full stat damage', notes: [
    'Weapon, technique and spell damage now add your full stat instead of half of it.',
    'Rolls to hit, dodge, Movement and Awareness still add half.' ] },
  { version: '0.34.0', title: 'New implements', notes: [
    'Eight new implements, each with its own way to cast: Prism, Rod, Orb, Hourglass, Totem, Chalice, Stormstaff and Warstaff.',
    'Split, reroll or flip a die, gamble on exact matches, pay with Health, and more. Each one explains its rule in the dice tray.' ] },
  { version: '0.33.1', title: 'Defence moved up', notes: [
    'On the Character page, AT and DT now sit right below Health and Energy, above Wounds.' ] },
  { version: '0.33.0', title: 'Shields', notes: [
    'Bucklers, round shields and tower shields are on the Items page. Equip one in your off hand for +1, +2 or +3 AT.' ] },
  { version: '0.32.0', title: 'A bigger armory', notes: [
    '36 new weapons are on the Items page, from the Rapier and Whip to the Halberd and Heavy crossbow. That makes 51 in all.',
    'Every weapon now has a damage type: slashing, piercing or bludgeoning. You can filter by it, and it shows when you roll damage.' ] },
  { version: '0.31.1', title: 'Larger portraits', notes: [
    'Tap your character\u2019s picture on the Character page to see it larger. It no longer shows under About.' ] },
  { version: '0.31.0', title: 'Final touches', notes: [
    'The last step of creating a character is now Final Touches and Review. Upload a picture, set height and age with sliders, and write about appearance, personality and backstory.',
    'Characters you already have can add these too, under About on the Character page.' ] },
  { version: '0.30.0', title: 'Performances', notes: [
    'Any class can now perform. Carry an instrument, or use your voice, and roll from d4 up to d12 in the dice tray to help your allies.',
    'Six instruments are on the Items page, each with its own Rhythm and Crescendo.' ] },
  { version: '0.29.0', title: 'Item search', notes: [
    'Search for items by name on the Items page. The closest matches show first as you type, even with a spelling mistake.' ] },
  { version: '0.28.1', title: 'Settings pages', notes: [
    'Settings is now one button on the main menu, with a page for theme and colors and a page for sound.' ] },
  { version: '0.28.0', title: 'Themes and dice colors', notes: [
    'Choose a light or dark theme, or match your device. Tap Settings on the main menu, or the settings button on the dice tray.',
    'Pick from ten dice colors, and four more colors for matching, highest and lowest dice.' ] },
  { version: '0.27.1', title: 'Smoother skill checks', notes: [
    'Tapping a skill shows its Roll button on the Character page. Tap Roll to slide to the dice tray and roll there.' ] },
  { version: '0.27.0', title: 'Skill checks', notes: [
    'Tap a skill on the Character page to load its check in the dice tray, then roll it.' ] },
  { version: '0.26.0', title: 'Packs', notes: [
    '15 packs for different goals, such as the Explorer\u2019s Pack. Equip one on the Gear page to improve three skills.',
    'Improved (2) versions can be found on your adventures and give +2.' ] },
  { version: '0.25.0', title: 'Regional items', notes: [
    '14 new items from Kybari, Ferrudia, Verdaan, Sypiyria and Waypoint. Choose Regional on the Items page to browse them by region.' ] },
  { version: '0.24.0', title: 'Fatigue and encumbrance', notes: [
    'Track five levels of fatigue on the Character page. Penalties are added to your rolls, and rests remove fatigue.',
    'Items and coins now have weight. The Gear page shows how much you carry and your limit, which grows with Might.' ] },
  { version: '0.23.0', title: 'Hit or miss?', notes: [
    'After an attack roll, the tray asks whether it hit before you roll damage.',
    'Gladiators can use Crowd Pleaser to reroll a die before they answer.' ] },
  { version: '0.22.0', title: 'Buying and selling', notes: [
    'Buy items on the Items page with your coins, and sell them from your bag for half their price.',
    'The Items page has a purchase history, so you can undo a purchase or sale until you rest.',
    'Prices are now all shown in Marks.' ] },
  { version: '0.21.1', title: 'Who are you?', notes: [
    'Choosing a lifestyle now opens with an introduction.' ] },
  { version: '0.21.0', title: 'Prices and starting wealth', notes: [
    'Every item now has a price. These are early values and may change.',
    'Each lifestyle starts with its own amount of coins.' ] },
  { version: '0.20.0', title: 'Tidier Items page', notes: [
    'Each item now shows just its name, cost and description. Tap it for its details and to add it to your bag.' ] },
  { version: '0.19.1', title: 'Crowd Pleaser rerolls', notes: [
    'Gladiators can tap one of their melee hit dice to reroll it.' ] },
  { version: '0.19.0', title: 'Lifestyles', notes: [
    'Choose one of 21 lifestyles when you create a character. Each gives an innate skill, a feature, a perk and starting gear.',
    'Characters you already have can choose one on the Character page.',
    'Nature and Persuasion are new skills, and the Items page has a Tools category.' ] },
  { version: '0.18.0', title: 'Balanced stat bonuses', notes: [
    'Stats now add half their value, rounded down, to attack rolls, weapon and spell damage, dodge, Movement and Awareness.',
    'Health, Energy, skills, healing and spell Target Numbers still use the full stat.' ] },
  { version: '0.17.1', title: 'Clearer panels', notes: [
    'Lines now separate the pages when three or more show side by side.' ] },
  { version: '0.17.0', title: 'Wealth', notes: [
    'Track your Shards, Marks, Crests, Crowns and Relics on the Gear page, above your bag.',
    'Tap a coin, enter an amount, then add or spend it. Larger coins are broken into change when you need it.' ] },
  { version: '0.16.0', title: 'Tidier character sheet', notes: [
    'Your bag and equipment have their own Gear page, between Character and Items.',
    'Class features on the Character page open and close when you tap the heading.' ] },
  { version: '0.15.0', title: 'Fits your screen', notes: [
    'Turn your phone or tablet sideways to see two pages at once, such as Roller and Character. Swipe to change the pair.',
    'Large screens show all three pages together.',
    'Pages now use the full width of the screen, with more cards in each row on tablets.' ] },
  { version: '0.14.0', title: 'Clearer spell and damage rolls', notes: [
    'Damage spells now go step by step: cast the spell, roll a d20 to hit, then roll damage if it hits.',
    'Damage and healing show as one large number in the dice tray. The calculation is in the roll history.' ] },
  { version: '0.13.2', title: 'Roadmap update', notes: [
    'Group session integration is now on the roadmap.' ] },
  { version: '0.13.1', title: 'Tidier code', notes: [
    'The code is now split into smaller files. Nothing about how the app works has changed.' ] },
  { version: '0.13.0', title: 'Willbender levels', notes: [
    'Willbenders can cast Aether Blast, the first damage spell. Turn on Burst before a cast to hit a wider area.',
    'Casting a damage spell also rolls a d20 plus half your Intelligence to hit.',
    'Willbenders also gain seven class features between levels 2 and 18.',
    'Use Aether Step, Aether Overload and Spell Rend from the Roller, and Twin Cast after a spell succeeds.',
    'Tap New combat on the Roller when a fight begins to make your first spell half cost again.' ] },
  { version: '0.12.0', title: 'Install as an app', notes: [
    'Install LOG Book from your browser menu to open it from its own icon, without the browser bars.' ] },
  { version: '0.11.0', title: 'Export and import', notes: [
    'Back up your characters, or move them to another device, as a file or a code.',
    'Find Export or import in your character list, or Import a character on the main menu if you have none.' ] },
  { version: '0.10.1', title: 'Swipe fix', notes: [
    'Swiping quickly between the Roller, Character and Items pages no longer freezes the app.' ] },
  { version: '0.10.0', title: 'Willshaper levels', notes: [
    'Willshapers gain five class features and two new spells between levels 2 and 18.',
    'Restorative Practices, Protective Grace and Overflowing Spirit apply when you cast a healing spell.',
    'Set your Morale Level under Rallying Light to see how much it heals.' ] },
  { version: '0.9.0', title: 'Roadmap', notes: [
    'The main menu now has a roadmap of the features being worked on.' ] },
  { version: '0.8.1', title: 'Shorter updates list', notes: [
    'The main menu now shows only the newest update. Tap View more changes to see the rest.' ] },
  { version: '0.8.0', title: 'Skirmisher features', notes: [
    'Skirmishers gain seven class features between levels 2 and 18.',
    'Choose Flanking or Ambush in the dice tray when they apply to an attack.',
    'Use Evasive Step, Tactical Shift and Unseen Predator from the Roller.' ] },
  { version: '0.7.1', title: 'Casting order', notes: [
    'Tapping an implement now asks you to select a spell first.',
    'Spells are now rolled, banked and cast in the dice tray instead of a pop-up window.',
    'The Spirit pool counts down as you spend it.',
    'The Battle sword is now the Katana.' ] },
  { version: '0.7.0', title: 'Actions cost points', notes: [
    'Attacks and spells now spend Action Points, and stop when you run out.',
    'Attacking outside your turn is an opportunity attack for 1 Utility Point.',
    'Start your turn, move and use utility actions from the Roller.',
    'Tapping a weapon or technique gets it ready in the tray. It rolls when you press Roll to hit.',
    'Unequip weapons and implements from the Roller.' ] },
  { version: '0.6.0', title: 'Spellcasting', notes: [
    'Cast spells by banking dice to reach a Target Number.',
    'The Willshaper learns the first spell, Healing Touch.',
    'Four implements to cast with: Wand, Focus, Tome and Staff.' ] },
  { version: '0.5.0', title: 'Injuries', notes: [
    'Each Wound now rolls an injury, and its penalties apply to your sheet and rolls.',
    'Your Health refills after a 1st or 2nd Wound, and leftover damage carries over.',
    'Treat 1st and 2nd Wounds with a Medicine check during a rest.',
    'An injured hand drops what it was holding into your bag.',
    'Creating a character now shows what each class gains at every level.',
    'Fixed overlapping text on weapon cards and in the dice tray. Roll results now show only in the tray.' ] },
  { version: '0.4.0', title: 'Wounds and rests', notes: [
    'Dropping to 0 HP now gives you a Wound. The third knocks you unconscious.',
    'Rest (1 hour) brings back once per rest features.',
    'Full rest (8 hours) also restores Health, Energy and once per day features.' ] },
  { version: '0.3.0', title: 'Vanguard features', notes: [
    'Vanguards gain seven class features between levels 2 and 18.',
    'Track your Action Points and Utility Points each turn.',
    'Limited features come back when you rest.' ] },
  { version: '0.2.0', title: 'Main menu', notes: [
    'The app now opens on a main menu.',
    'Create a character or select one you have already made from here.',
    'See what is new, and which version you are on.' ] },
  { version: '0.1.1', title: 'Fixes', notes: [
    'Aether Strike adds its bonus damage when you use poison coated ammo.',
    'The roll log shows accuracy separately from your stat.',
    'The Repeater crossbow no longer shows crit multipliers.',
    'Switching characters or unequipping a weapon mid-roll cancels the roll.' ] },
  { version: '0.1.0', title: 'First version', notes: [
    'Dice roller, character sheet and item list.' ] }
];
