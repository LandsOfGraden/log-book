/* Races, and the paths picked at each level up. */

/* Races of Graden. Bonuses are added to the starting stats; Human picks any two. */
/* tall (inches) and ages are the ends of the height and age sliders. They follow the height and life texts, with 18 as the youngest age. */
var RACES = [
  { id: 'human', tall: [62, 74], ages: [18, 85], epithet: "The Adaptable", lore: "Ever resilient and endlessly curious, Humans thrive in nearly every corner of Graden. Their gift is adaptability - where others see barriers, they see opportunity. No human settlements are quite the same, offering distinction amongst one another – An echo of their shorter lifespans.", name: 'Human', health: 5, energy: 8, any: 2, bonus: {}, bonusText: '+1 to any two stats',
    feature: 'Adaptive Talent', featureText: 'Gain one extra trained synergy at character creation.',
    drawback: 'Overconfident', drawbackText: 'Prone to underestimating challenges or overpromising results.',
    height: '5\u20192\u201D \u2013 6\u20192\u201D', life: '70\u201385 years', personality: 'Bold, curious, driven.',
    civ: 'Thriving city-states, trade hubs, and rural communities.',
    culture: 'Highly adaptable, humans have diverse settlements from bustling cities to isolated villages. They are ambitious, quick learners, and often rise to positions of leadership.' },
  { id: 'sprigan', tall: [60, 68], ages: [18, 200], epithet: "The Wildkin", lore: "Children of moss and root, Spriggans embody the pulse of nature itself. They speak in the rhythm of the forest and walk in harmony with beast and bough. Some are guardians of ancient groves; others are wanderers who carry a piece of the wild wherever they go.", name: 'Sprigan (Woodfolk)', health: 4, energy: 10, bonus: { wisdom: 1, spirit: 1 }, bonusText: '+1 Wisdom, +1 Spirit',
    feature: 'Foreststride', featureText: 'Ignore difficult terrain in natural environments.',
    drawback: 'Distrust of industry', drawbackText: 'Uncomfortable in heavily urbanized or mechanical settings.',
    height: '5\u20190\u201D \u2013 5\u20198\u201D', life: '150\u2013200 years', personality: 'Patient, soft-spoken, protective of nature.',
    civ: 'Tribal and semi-nomadic.',
    culture: 'Deeply connected to forests, they live in treebound villages and maintain sacred groves. Revered as keepers of nature.' },
  { id: 'sylvari', tall: [64, 72], ages: [18, 400], epithet: "The Highborn", lore: "Graceful and long-lived, the Sylvari are keepers of old magics and sacred places. They dwell where light and life intertwine - among crystal canopies and silver streams. Many see them as defensive but their serenity masks deep compassion and purpose.", name: 'Sylvari (Elves)', health: 4, energy: 10, bonus: { intelligence: 1, wisdom: 1 }, bonusText: '+1 Intelligence, +1 Wisdom',
    feature: 'Truesight Glimpse', featureText: 'Once per rest, gain advantage on one Perception or Investigation roll.',
    drawback: 'Proud', drawbackText: 'May refuse to admit fault or accept help from outsiders.',
    height: '5\u20194\u201D \u2013 6\u20190\u201D', life: '300\u2013400 years', personality: 'Poised, contemplative, occasionally aloof.',
    civ: 'Thriving magical enclaves.',
    culture: 'Elegant and artistic, with a deep love for magic, art, and fine craft. Cities are often grown from living trees and crystal.' },
  { id: 'dwarf', tall: [54, 62], ages: [18, 300], epithet: "The Stoneborn", lore: "Forged in deep caverns and mountain strongholds, Dwarves are enduring as the stone they shape. They prize craftsmanship, honor, and the weight of one’s word. To a Dwarf, a finely made blade or a carved oath is as sacred as any prayer.", name: 'Dwarf', health: 7, energy: 7, bonus: { might: 1, wisdom: 1 }, bonusText: '+1 Might, +1 Wisdom',
    feature: 'Stoneborn Resilience', featureText: 'Gain +1 AT against physical attacks when standing on stone.',
    drawback: 'Grudge holder', drawbackText: 'Slow to forgive perceived slights.',
    height: '4\u20196\u201D \u2013 5\u20192\u201D', life: '250\u2013300 years', personality: 'Loyal, stubborn, community-focused.',
    civ: 'Thriving fortress-cities.',
    culture: 'Hardy miners and craftsmen, living in fortified mountain halls. Masters of stonework and metallurgy.' },
  { id: 'orc', tall: [68, 78], ages: [18, 65], epithet: "The Ironblooded", lore: "Once feared as conquerors, Orcs have since tempered their fury into discipline. Their clans live by codes of strength and survival, believing that true honor is forged through struggle. To stand beside an Orc is to stand beside an unbroken will - to garner the respect of an Orc is gain an ally for life.", name: 'Orc', health: 8, energy: 6, bonus: { might: 2 }, bonusText: '+2 Might',
    feature: 'Relentless Charge', featureText: 'Move up to 2 tiles toward an enemy as a free action once per rest.',
    drawback: 'Quick-tempered', drawbackText: 'Struggles to back down from a challenge or insult.',
    height: '5\u20198\u201D \u2013 6\u20196\u201D', life: '50\u201365 years', personality: 'Passionate, competitive, honor-bound.',
    civ: 'Tribal and warband-driven.',
    culture: 'Fierce warriors from clan-based societies, often nomadic but capable of settling as conquerors.' },
  { id: 'halfling', tall: [36, 44], ages: [18, 120], epithet: "The Hearthfolk", lore: "Small in stature but large in heart, Halflings find strength in comfort, community, and cleverness. They are storytellers, wanderers, and traders - wherever a warm meal or a good tale is shared, a Halfling is never far behind.", name: 'Halfling', health: 4, energy: 8, bonus: { charisma: 1, wisdom: 1 }, bonusText: '+1 Charisma, +1 Wisdom',
    feature: 'Small Target', featureText: 'Enemies have \u22121 on ranged attacks against you.',
    drawback: 'Comfort-seeker', drawbackText: 'Avoids unnecessary danger when possible.',
    height: '3\u20190\u201D \u2013 3\u20198\u201D', life: '100\u2013120 years', personality: 'Cheerful, clever, lighthearted.',
    civ: 'Farming villages and river communities.',
    culture: 'Peaceful rural folk who value comfort, food, and storytelling. Skilled at avoiding trouble.' },
  { id: 'draconian', tall: [70, 78], ages: [18, 100], epithet: "The Scaled", lore: "Descendants of ancient wyrms, Draconian carry the echo of dragons in their blood. Proud, passionate, and driven by legacy, they pursue mastery in all forms - be it combat, art, or command. To a Draconian, failure is but a forge for greatness.", name: 'Draconian', health: 6, energy: 8, bonus: { might: 1, spirit: 1 }, bonusText: '+1 Might, +1 Spirit',
    feature: 'Draconic Breath', featureText: 'Once per rest, deal fire damage in a 3-tile cone equal to Spirit + Might.',
    drawback: 'Pride bound', drawbackText: 'Refuses to retreat from honorable combat.',
    height: '5\u201910\u201D \u2013 6\u20196\u201D', life: '80\u2013100 years', personality: 'Noble, disciplined, sometimes arrogant.',
    civ: 'Isolated mountain or volcanic citadels.',
    culture: 'Proud descendants of dragons, often living in tight-knit clans with strong codes of honor.' },
  { id: 'aether-touched', tall: [64, 72], ages: [18, 130], epithet: "The Awakened", lore: "Not born of one lineage but marked by the luminous flow of the Aether itself, the Aether-Touched are anomalies within a greater design. Their souls shimmer faintly with inner light, their eyes reflecting colors unseen by mortal sight. Some are born to ordinary parents under strange stars; others are reshaped by exposure to raw Aether or the blessing - or curse - of divine forces.\nEach bears an uncanny talent for magic or intuition beyond mortal limits, yet walks a path of uncertainty, torn between the world of flesh and the vast currents that whisper beyond it.", name: 'Aether-Touched', health: 3, energy: 11, bonus: { spirit: 2, wisdom: 1 }, bonusText: '+2 Spirit, +1 Wisdom',
    feature: 'Aetherborne Resonance', featureText: 'You are attuned to the unseen currents of magic. Once per rest, you may reroll any failed spellcasting or Mana-based check. In addition, you always sense nearby Aetheric energy sources or planar disturbances within 10 tiles.',
    drawback: 'Ethereal Detachment', drawbackText: 'Your bond to the mortal world feels distant. You may seem distracted in crowds, forget to eat or sleep for long stretches, or speak to things no one else can see. Others sometimes find you unsettling or difficult to read.',
    height: '5\u20194\u201D \u2013 6\u20190\u201D', life: 'Unknown (most live 100\u2013130 years before fading or transcending)', personality: 'Introspective, serene, and detached, yet capable of bursts of intense emotion when their Aether stirs.',
    civ: 'Wanderers, scholars, mystics, and visionaries living within other societies or forming secluded enclaves near places of power.',
    culture: 'Rare and often solitary, the Aether-Touched have no unified homeland. They emerge among any race, marked by veins of faint light beneath the skin and eyes that shimmer with shifting hues. Many are drawn to ancient ruins, ley lines, or temples where the veil between realms thins.' }
];
/* Resource paths: pick one each level up. */
var PATHS = [
  { id: 'martial', name: 'Martial', health: 3, energy: 1 },
  { id: 'balance', name: 'Balance', health: 2, energy: 2 },
  { id: 'aether', name: 'Aether', health: 1, energy: 3 }
];
var RACE_BY_ID = {};
RACES.forEach(function (r) { RACE_BY_ID[r.id] = r; });
