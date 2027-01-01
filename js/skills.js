/* Skill checks: d20 + the skill's score. Tapping a skill shows its Roll button under it, and tapping Roll slides to the dice tray and rolls there. */

function skillById(id) { return SKILLS.find(function (s) { return s.id === id; }); }

/* The skill picked on the Character page, and the row under it with its Roll button. */
var pickedSkill = null, pickRow = null;
function closeSkillRow() {
  if (pickRow) pickRow.li.remove();
  if (pickedSkill && skillRefs[pickedSkill]) skillRefs[pickedSkill].box.setAttribute('aria-expanded', 'false');
  pickedSkill = pickRow = null;
}
/* Tapping a skill opens its row, and tapping it again closes it. */
function pickSkill(sk) {
  var again = pickedSkill === sk.id;
  closeSkillRow();
  if (again) return;
  pickedSkill = sk.id;
  var li = el('li', 'skill-go'), sum = el('span', 'sk-sum'), go = el('button', 'btn'), swap = null;
  go.type = 'button';
  go.addEventListener('click', function () { rollFromSheet(sk); });
  li.appendChild(sum);
  if (sk.stats.length > 1) {
    li.classList.add('two');
    swap = el('button', 'btn ghost');
    swap.type = 'button';
    swap.addEventListener('click', function () { swapSkillStat(sk); });
    li.appendChild(swap);
  }
  li.appendChild(go);
  pickRow = { li: li, sum: sum, go: go, swap: swap };
  var box = skillRefs[sk.id].box;
  box.setAttribute('aria-expanded', 'true');
  box.parentNode.after(li);
  refreshSkillRow();
  li.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
}
/* Keeps the row right when stats, fatigue, packs or Action Points change. */
function refreshSkillRow(msg) {
  if (!pickRow) return;
  var sk = skillById(pickedSkill), out = C.turn.active && C.turn.ap < 1;
  pickRow.sum.textContent = msg || (out ? actionBlock('skill') : skillSum(sk));
  pickRow.go.disabled = out;
  pickRow.go.textContent = 'Roll' + (C.turn.active ? ' (1 AP)' : '');
  if (pickRow.swap) pickRow.swap.textContent = 'Use ' + STAT_NAME[otherStat(sk)];
}
function rollFromSheet(sk) {
  if (rollInFlight() || castBusy()) { refreshSkillRow('Finish what is in the dice tray first.'); return; }
  primeSkill(sk);
  againEl.hidden = true;
  slideTo('roller', function (there) {
    /* Another page was opened during the slide, so the check waits in the tray instead. */
    if (!there) { againEl.hidden = false; return; }
    showTray();
    rollSkill();
  });
}

function otherStat(sk) { return sk.stats.find(function (s) { return s !== skillStatId(sk); }); }
function swapSkillStat(sk) {
  C.skillStats[sk.id] = otherStat(sk);
  persist();
  updateSheetValues();
}
/* Gets a check ready in the tray. */
function primeSkill(sk) {
  keepAttack();
  clearTimers();
  ++token;
  endCast();
  current = { skill: sk.id, phase: 'skill' };
  holdTray('roller');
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

/* Keeps the bonus shown up to date while a check is waiting to be rolled. */
function refreshSkillTray() {
  if (!current || current.phase !== 'skill') return;
  subEl.textContent = 'Skill check \u00B7 ' + skillSum(skillById(current.skill));
}
function skillSum(sk) { return 'd20' + plus('half ' + STAT_NAME[skillStatId(sk)], halfStat(skillStatId(sk))) + skillExtras(sk); }
/* Everything added besides the stat, such as " + Innate 2 + Pack 1 - Fatigue 1". */
function skillExtras(sk) {
  var innate = innateSkill(C) === sk.id ? innateValue(C.level) : 0, pack = packBonus(sk.id), tired = tiredSkill(sk);
  return (innate ? plus('Innate', innate) : '') + (pack ? plus('Pack', pack) : '') + (tired ? plus(condMods(C.conds).roll ? (fatigueMods(C).all || fatigueMods(C).physical && PHYSICAL_SKILLS.indexOf(sk.id) >= 0 ? 'Fatigue and Conditions' : 'Conditions') : 'Fatigue', tired) : '');
}

/* The Roll button, and one to change stat for skills that can use either of two. */
function showSkillActions() {
  var sk = skillById(current.skill);
  againEl.innerHTML = '';
  addAction('Roll', rollSkill);
  againEl.lastChild.id = 'skillGo';
  if (sk.stats.length > 1) {
    addAction('Use ' + STAT_NAME[otherStat(sk)], function () { swapSkillStat(sk); primeSkill(sk); });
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
  var text = 'd20 (' + r + ')' + plus('half ' + STAT_NAME[stat], halfStat(stat)) + skillExtras(sk);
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
