/* The rules guide in the Compendium. Chapters are shown in this order, and the table of contents is made from their titles.
   A chapter is { id, title, sections: [[heading, [blocks]]] }. A block is one of:
     'text'                              a paragraph
     { list: ['text', ...] }             bullet points
     { steps: ['text', ...] }            numbered steps
     { table: [headings], rows: [[...]] }
     { example: 'text' }
   Numbers the app also uses are read from their own files, so the guide changes with them. When a rule changes, change its text here too. */
function rulebook() {
  function diceOf(c) { return { A: '5d4', B: '4d6 or 3d8', C: '2d12' }[c]; }
  function injuries(tier) {
    return WOUNDS[tier].list.map(function (w, i) { return [String(i + 1), w.name, w.text]; });
  }
  return [
    { id: 'basics', title: 'The basics', sections: [
      ['Rolling dice', [
        'Dice are written as how many, then how many sides: 2d12 means two twelve-sided dice added together. Most checks roll 1d20, add a bonus, and try to meet or beat a number.'
      ] ],
      ['Stats', [
        'Every character has six stats.',
        { table: ['Stat', 'What it covers'], rows: STATS.map(function (s) { return [s.name, s.desc]; }) }
      ] ],
      ['Half the stat', [
        'Most bonuses add half of a stat, rounded down. This covers attack rolls, dodging, skills, Movement, Awareness, spell damage and healing spells.',
        'Weapon damage is the exception: it adds the full stat.',
        { example: 'With 5 Agility, half is 2 for your hit rolls with a Dagger, and you add all 5 to its damage.' }
      ] ],
      ['Skills and checks', [
        'Roll 1d20 and add your skill. A skill is half its stat, plus your innate bonus and any pack you wear. Skills with two stats let you choose which to use.',
        'A check costs 1 AP during your turn in a fight, and nothing at any other time.',
        { table: ['Skill', 'Stat'], rows: SKILLS.map(function (s) { return [s.name, s.stats.map(function (x) { return STAT_NAME[x]; }).join(' or ')]; }) }
      ] ],
      ['M1', [ 'When a feature says to roll with M1, add 1d' + M1_DIE + ' to that roll.' ] ]
    ] },
    { id: 'character', title: 'Your character', sections: [
      ['What makes a character', [
        { list: [
          'Race sets your base Health and Energy, your stat bonuses and a unique feature.',
          'Stats: roll 1d6 + 4 for your points and spend them, with no more than ' + POINT_CAP + ' in one stat. Race bonuses go on top.',
          'Class sets your techniques, spells and features. See the Classes section of this Compendium.',
          'Lifestyle is what you did before adventuring. It gives an innate skill, a feature, a perk, starting wealth and the gear its role would own, with a weapon or implement to choose.',
          'Spells are easier to cast with an implement. Some lifestyles can start with one.'
        ] }
      ] ],
      ['The starter shop', [ 'On the last step of character creation, you can spend your starting wealth on basic gear. Anything you do not spend stays with you.' ] ],
      ['Innate bonus', [ 'Your innate bonus is +2 at level 1, and 1 more at levels 3, 6, 9 and so on. It is added to your innate skill, and to every roll to hit with a weapon, technique or spell.' ] ],
      ['Health, Energy and more', [
        { table: ['Value', 'How it is worked out'], rows: [
          ['Health', 'Race base + Might + Agility + level bonuses'],
          ['Energy', 'Race base + Agility + Spirit + level bonuses'],
          ['Awareness', 'Half Agility + half Wisdom'],
          ['Movement', '4 + half Agility, in tiles']
        ] }
      ] ],
      ['Leveling up', [
        'Each level, choose a path. On even levels, also raise one stat by 1.',
        { table: ['Path', 'Health', 'Energy'], rows: PATHS.map(function (p) { return [p.name, '+' + p.health, '+' + p.energy]; }) }
      ] ]
    ] },
    { id: 'turns', title: 'Turns and actions', sections: [
      ['Who acts first', [
        { steps: [
          'Everyone rolls 1d20 + Awareness.',
          'List the results from highest to lowest.',
          'Players above the first enemy may choose the order they act in.',
          'From that enemy down, everyone acts strictly in order.'
        ] }
      ] ],
      ['Your turn', [
        { steps: [
          'Start of turn: status effects, healing and damage over time apply.',
          'Action phase: spend your Action Points and Utility Point.',
          'Reaction phase: 1 reaction each round.',
          'End of turn: effects that last until the end of your turn finish.'
        ] }
      ] ],
      ['Action and Utility Points', [
        'Each turn gives you 2 Action Points (AP) and 1 Utility Point (UP).',
        { table: ['Point', 'Spend it on'], rows: [
          ['AP', 'Attacks, techniques, spells, skill checks and moving'],
          ['UP', 'Performing, drinking, loading, interacting, opportunity attacks and reactions']
        ] },
        'Ending your turn loses any AP left, but keeps your UP for a reaction. Rolling damage is part of the attack and costs nothing more.'
      ] ]
    ] },
    { id: 'attacking', title: 'Attacking', sections: [
      ['Making an attack', [
        { steps: [
          'Choose a target.',
          'Roll to hit: roll your weapon\u2019s dice, then add half its stat and your innate bonus.',
          'Check the hit: meet or beat the target\u2019s Armour Threshold (AT).',
          'Roll damage: the weapon\u2019s damage dice plus its full stat.'
        ] }
      ] ],
      ['Weapon classes', [
        { table: ['Class', 'Dice to hit', 'Stat'], rows: CLASSES.map(function (c) { return [c.id, diceOf(c.id), { A: 'Agility', B: 'The higher of Agility or Might', C: 'Might' }[c.id]]; }) },
        'Class C weapons, and most ranged weapons, need both hands.'
      ] ],
      ['Matching dice and crits', [
        'If two or more of your hit dice show the same number, you can roll a crit. Multiply the damage dice by the size of your largest matching group, then add your stat once.',
        { example: 'You roll 4, 4, 4, 2 and 1 with a Dagger and hit. Three dice match, so your damage dice are multiplied by 3.' }
      ] ],
      ['Rarity', [
        'Rarer weapons roll more damage dice. Hit dice stay the same.',
        { table: ['Rarity', 'Damage dice', 'Shortsword'], rows: RARITIES.map(function (r) { return [r.name, String(r.dice), r.dice + 'd6']; }) }
      ] ],
      ['Ammo and poison', [
        'Each ranged shot uses one ammo of the weapon\u2019s class. Ammo comes in bundles of ' + AMMO_BUNDLE + '.',
        'Poison coated ammo adds a poison die, starting at d4. It grows one size for each die in your largest matching group: d4, d6, d8, d10, d12, then d20. The target also makes a Might save 12, or is Poisoned (1) for 1 turn.'
      ] ],
      ['Techniques', [
        'Techniques are special attacks from your class. They cost Energy as well as 1 AP, and follow the same steps as any attack.',
        'If a technique calls for a save, the enemy rolls against 8 + your stat.'
      ] ]
    ] },
    { id: 'defence', title: 'Defending', sections: [
      ['AT and DT', [
        'Armour Threshold (AT) is the number an attack has to meet to hit you. Dodge Threshold (DT) helps you dodge the attacks that would.',
        { table: ['Armour', 'AT', 'DT'], rows: ARMOURS.map(function (a) { return [a.weight, String(a.at), String(a.dt)]; }) },
        'Each rarity above common adds +1 AT and +1 DT to armour.'
      ] ],
      ['Shields', [
        'A shield goes in your off hand and adds to your AT, so you cannot use a two-handed weapon with one.',
        { table: ['Shield', 'AT'], rows: SHIELDS.map(function (s) { return [s[0], '+' + s[1]]; }) },
        'Each rarity above common adds +1 AT to shields.'
      ] ],
      ['Dodging', [
        'When an attack meets your AT, you can try to dodge. Roll 1d20 + DT + half Agility. You must beat the attack roll: a tie fails.',
        'If you fail two dodges in a row, you cannot dodge again until your AT blocks an attack or the round passes.'
      ] ]
    ] },
    { id: 'magic', title: 'Casting spells', sections: [
      ['Casting a spell', [
        'Cast with an implement, such as a Wand or a Staff, or with your bare hands. Rolling the dice costs 1 AP.',
        { steps: [
          'Choose a spell. Each has a Target Number (TN).',
          'Roll your implement\u2019s dice, or 1d20 with bare hands.',
          'Bank dice: add them together to reach the TN. Each die can be used once.',
          'If you have dice left, you can cast again. Each cast costs its own Energy.'
        ] },
        { table: ['Your total', 'What happens'], rows: [
          ['Exactly the TN', 'The spell is cast and refunds 1 Energy'],
          ['Over the TN', 'The spell is cast for its full Energy'],
          ['Under the TN', 'The spell fails and its Energy is still spent']
        ] }
      ] ],
      ['Intelligence and Spirit', [
        { list: [
          'Your full Intelligence lowers every Target Number, to no less than 5.',
          'Your Spirit pool equals your Spirit. Spend 1 point to lower a banked total by 1, to help you match the TN exactly. The pool refills every round.'
        ] },
        { example: 'Healing Touch has a TN of 10. With 2 Intelligence, you need 8.' }
      ] ],
      ['Hitting with a spell', [
        'A damage spell also has to hit, after it is cast.',
        { steps: [
          'Choose a target. A spell that hits several enemies chooses all of them now.',
          'Roll 1d20 + half Intelligence + your innate bonus.',
          'Meet or beat the AT of each target. A target with a DT can try to dodge.',
          'Roll damage once for everyone hit.'
        ] },
        'Healing and support spells skip this.'
      ] ],
      ['Bare hands', [
        'With one hand free, you can cast without an implement by rolling 1d20. A single die makes one cast at most, and has less chance of reaching the TN.',
        { example: 'With a TN of 8, a roll of 8 is an exact match, and 7 or less fails.' }
      ] ],
      ['Implements', [
        { table: ['Implement', 'Dice', 'What it does'], rows: IMPLEMENTS.map(function (m) { return [m.name, m.n + 'd' + m.s, [m.twohand ? 'Two handed.' : m.bothHands ? 'Needs both hands to cast.' : '', m.text].filter(Boolean).join(' ') || 'Nothing extra.']; }) },
        'Each rarity above common adds +1 to the damage or healing of your spells.'
      ] ]
    ] },
    { id: 'wounds', title: 'Wounds and rest', sections: [
      ['Taking a wound', [
        'Each time your Health reaches 0, you gain 1 Wound. Your Health refills, and any damage left over carries on into it.',
        { example: 'You have 7 of 13 Health and take 10 damage. You gain a Wound, and 3 damage carries over, leaving you at 10 of 13.' },
        'Roll 1d4 for the injury, on the table for how many Wounds you now have.'
      ] ],
      ['1st Wound', [ 'Minor but meaningful. Treated with a Medicine check of ' + WOUNDS[0].dc + '.', { table: ['d4', 'Injury', 'Effect'], rows: injuries(0) } ] ],
      ['2nd Wound', [ 'Serious trauma. Treated with a Medicine check of ' + WOUNDS[1].dc + '.', { table: ['d4', 'Injury', 'Effect'], rows: injuries(1) } ] ],
      ['3rd Wound', [ 'A Grievous Wound. You fall unconscious. It cannot be treated during a rest, and needs major healing, ritual magic or specialized care.', { table: ['d4', 'Injury', 'Effect'], rows: injuries(2) } ] ],
      ['Resting', [
        { table: ['Rest', 'Time', 'What it does'], rows: [
          ['Rest', '1 hour', 'Brings back features used once per rest'],
          ['Full rest', '8 hours', 'Restores all Health and Energy, and brings back everything']
        ] },
        'Neither heals Wounds by itself. During a rest, you can try to treat each 1st or 2nd Wound once: roll 1d20 + Medicine. An ally can do it for you.'
      ] ]
    ] },
    { id: 'conditions', title: 'Conditions', sections: [
      ['How conditions work', [
        'A condition is something wrong with you for a while. It changes your rolls and numbers until it ends.',
        'Most have a severity, shown as a number: Bleeding (2) is worse than Bleeding. Severity changes what it does, not how long it lasts. If you get a condition you already have, they do not add up: the more severe one counts.',
        'The severity belongs to whatever causes the condition: the enemy, item, technique or spell.',
        { list: [
          'A condition that lasts a number of turns loses one at the end of each of your turns.',
          'Damage from a condition is taken at the start of your turn.',
          'A rest ends them all, except diseases and curses. No rest ends those: a disease has to be cured, and a curse removed.'
        ] }
      ] ],
      ['Curses', [
        'A curse has the effect of another condition, and never ends by itself. Cursed: Bleeding (1) deals 1d4 damage at the start of every turn until the curse is removed.',
        { list: [
          'Once a day, you or an ally can roll 1d20 + Medicine to hold a curse at bay.',
          'If the check fails, or nobody tries, the curse gets one level worse at your next full rest.',
          'A curse at its highest level stays there.'
        ] },
        { table: ['Curse level', 'Medicine check'], rows: [1, 2, 3, 4].map(function (n) { return [String(n), String(condNum(CURSE_DC, n))]; }) },
        'It can be any condition except Prone and Stunned.'
      ] ],
      ['All conditions', [
        { table: ['Condition', 'Effect', 'Each level above 1', 'Usually lasts'], rows: CONDITIONS.map(function (c) { return [c.name, condText(c, 1), c.more ? c.more + ', up to (' + c.max + ')' : 'No levels', condLeft(c) || (c.lasting ? 'Until cured' : 'Until removed')]; }) }
      ] ]
    ] },
    { id: 'fatigue', title: 'Fatigue and weight', sections: [
      ['Fatigue', [
        'Fatigue is strain from carrying too much, travel, hunger, harsh weather or going without rest. Each level replaces the one before it.',
        { table: ['Level', 'Effect'], rows: FATIGUE.map(function (f, i) { return [(i + 1) + ' ' + f.name, f.effects]; }) },
        '\u201CAll rolls\u201D means hit rolls, dodges, awareness and skills. It does not change damage, healing or casting dice.'
      ] ],
      ['Recovering', [
        { list: [
          'A rest removes 1 level, if you are safe and fed. It does not help at level 5.',
          'A full rest removes 2 levels.',
          'A sheltered rest or a healer\u2019s aid removes it all.',
          'Resting while carrying too much removes none.'
        ] }
      ] ],
      ['Carrying weight', [
        'You can carry ' + CARRY_BASE + ' + ' + CARRY_PER_MIGHT + ' for each point of Might. Everything in your bag and equipped counts.',
        { table: ['Item', 'Weight'], rows: [
          ['Light: daggers, light armour, trinkets', '1'],
          ['Medium: swords, bows, medium armour', '2'],
          ['Heavy: great weapons, heavy armour, shields', '4'],
          [COINS_PER_WEIGHT + ' coins', '1'],
          [AMMO_BUNDLE + ' ammo', '1']
        ] },
        'Going over your limit gives 1 level of Fatigue, and 1 more for every full ' + OVER_STEP + ' over.'
      ] ]
    ] },
    { id: 'wealth', title: 'Wealth and gear', sections: [
      ['Coins', [
        { table: ['Coin', 'Worth'], rows: COINS.map(function (c) { return [c.name, marksText(c.units / MARK_UNITS)]; }) },
        'Prices are always shown in Marks.'
      ] ],
      ['Buying and selling', [
        'Buy items in the Items section of this Compendium. Sell them from your bag for ' + Math.round(SELL_RATE * 100) + '% of their price.',
        'Personal goods are everything your character was created with: your lifestyle\u2019s gear and anything from the starter shop. They can only be sold while your GM has a market open that buys personal goods.',
        'If you buy or sell something by accident, undo it in Purchase history. The history clears when you rest.'
      ] ],
      ['Equipment slots', [
        { list: [
          'One each for Head, Body, Gloves, Boots and Pack, and three Trinkets.',
          'Main hand and Off hand, or one two-handed item instead.'
        ] }
      ] ],
      ['Packs', [ 'A pack stands for all the supplies one kind of goal needs. Wear one to add +1 to three skills. Improved packs, marked (2), add +2 and are found, not sold.' ] ]
    ] },
    { id: 'performing', title: 'Performing', sections: [
      ['Playing', [
        'Any class can perform, with enough Charisma and an instrument in your bag, or your voice.',
        { steps: [
          'Roll ' + PERF_DICE.map(function (d) { return 'd' + d; }).join(', ') + ' in order.',
          'Each roll must be at least as high as the one before, or the performance ends.',
          'Every success gives your tune\u2019s Rhythm.',
          'Finish on the d' + PERF_DICE[PERF_DICE.length - 1] + ' for its Crescendo.'
        ] },
        'The first die costs 1 UP. Each one after costs 1 UP, or 1 AP when you have no UP left.',
        'For every ' + PERF_REROLL + ' Charisma, you can reroll 1 failed die in each performance.'
      ] ],
      ['Tunes', [
        { table: ['Tune', 'Played with', 'What it does'], rows: TUNES.map(function (t) { return [t.name, t.by + '. Needs Charisma ' + t.cha + '.', t.text]; }) }
      ] ]
    ] },
    { id: 'morale', title: 'Morale', sections: [
      ['The meter', [
        'Morale is the tension of a battle. It runs from \u2212' + MORALE_MAX + ' to +' + MORALE_MAX + ', and 0 is neutral. It rises when things go well and falls when the enemy takes the advantage. The GM keeps track of it.'
      ] ],
      ['Spending Morale', [
        'Spend positive Morale to add a die to damage or a skill check, or to reduce an effect from an enemy. It can only be spent once each round.',
        { table: ['Morale spent', 'Die'], rows: MORALE_DICE.map(function (d, i) { return [String(i + 1), 'd' + d]; }) },
        'It cannot be added to a hit roll, but you can spend ' + MORALE_REROLL + ' Morale to reroll one.'
      ] ]
    ] }
  ];
}
