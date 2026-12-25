/* Skill checks in the dice tray: d20 + the skill's score. Tapping a skill gets its check ready, and nothing is rolled or spent until Roll is tapped. */

function skillById(id) { return SKILLS.find(function (s) { return s.id === id; }); }

function primeSkill(sk) {
  var busy = rollInFlight() || castBusy();
  if (!busy) {
    keepAttack();
    clearTimers();
    ++token;
    endCast();
    current = { skill: sk.id, phase: 'skill' };
    document.querySelectorAll('.weapon.active').forEach(function (x) { x.classList.remove('active'); });
    document.getElementById('tray').style.setProperty('--tone', 'var(--b)');
    titleEl.textContent = sk.name;
    calcEl.textContent = 'Ready to roll.';
    clearResult();
    chipEl.hidden = true;
    diceEl.innerHTML = '';
    var d = dieEl(20, 'waiting');
    d.querySelector('.face').textContent = '?';
    diceEl.appendChild(d);
    refreshSkillTray();
    turnNote('');
    showSkillActions();
  }
  if ($('page-roller').hidden) goTo('roller');
  showTray();
}

/* Keeps the bonus shown up to date while a check is waiting to be rolled. */
function refreshSkillTray() {
  if (!current || current.phase !== 'skill') return;
  var sk = skillById(current.skill);
  subEl.textContent = 'Skill check \u00B7 d20' + plus(STAT_NAME[skillStatId(sk)], statOf(skillStatId(sk))) + skillExtras(sk);
}
/* Everything added besides the stat, such as " + Innate 2 + Pack 1 - Fatigue 1". */
function skillExtras(sk) {
  var innate = innateSkill(C) === sk.id ? innateValue(C.level) : 0, pack = packBonus(sk.id), tired = tiredSkill(sk);
  return (innate ? plus('Innate', innate) : '') + (pack ? plus('Pack', pack) : '') + (tired ? plus('Fatigue', tired) : '');
}

/* The Roll button, and one to change stat for skills that can use either of two. */
function showSkillActions() {
  var sk = skillById(current.skill), other = sk.stats.find(function (s) { return s !== skillStatId(sk); });
  againEl.innerHTML = '';
  addAction('Roll', rollSkill);
  againEl.lastChild.id = 'skillGo';
  if (other) {
    addAction('Use ' + STAT_NAME[other], function () {
      C.skillStats[sk.id] = other;
      persist();
      updateSheetValues();
      primeSkill(sk);
    });
    againEl.lastChild.classList.add('ghost');
  }
  againEl.hidden = false;
  renderTurn();
}

/* A check costs 1 AP during your turn. At any other time, such as while exploring, it is free. */
function rollSkill() {
  if (rollInFlight()) return;
  if (C.turn.active && C.turn.ap < 1) { turnNote(actionBlock('skill')); return; }
  var sk = skillById(current.skill), stat = skillStatId(sk), entry = pushUndo(null), r = rand(20), total = r + skillScore(sk);
  var text = 'd20 (' + r + ')' + plus(STAT_NAME[stat], statOf(stat)) + skillExtras(sk);
  turnNote(C.turn.active ? (spendAction(), 'Skill check: 1 AP spent.') : '');
  calcEl.textContent = '';
  againEl.hidden = true;
  rollInTray([[20, r]], function () {
    setResult(total, sk.name);
    logRoll(entry, { name: sk.name + ' check', n: 1, s: 20, tone: 'var(--b)', vals: [r], matches: 0, mult: 1, total: total, bonus: 0, stat: null, text: text });
    if (rollHistory.length > 12) rollHistory.pop();
    renderLog();
    current.phase = 'skill-done';
    showSkillActions();
  });
}
