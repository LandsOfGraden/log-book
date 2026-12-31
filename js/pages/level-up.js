/* The level up window. */

function renderLevel() {
  var n = $('lvlNum');
  if (n) n.textContent = C.level || 1;
  if (deskOn) renderSide();
}

/* Level up: pick a resource path (Health and Energy). Every even level also raises one stat by 1. */
var lvlPick = null;
function applyLevelUp(path, statId) {
  var next = (C.level || 1) + 1;
  C.levelBonus = C.levelBonus || { health: 0, energy: 0 };
  C.levelBonus.health += path.health;
  C.levelBonus.energy += path.energy;
  C.paths = (C.paths || []).concat(path.id);
  if (statId) C.stats[statId] = clampInt((C.stats[statId] || 0) + 1);
  C.level = next;
  persist();
  closeLevelUp();
  renderChar();
  updateWeaponBonuses();
  renderRoster();
}

function openLevelUp() {
  lvlPick = null;
  showLevelStep();
  $('lvlPop').hidden = false;
  $('lvlBack').hidden = false;
  if ($('lvlOptions').firstChild) $('lvlOptions').firstChild.focus();
}

function showLevelStep() {
  var next = (C.level || 1) + 1, even = next % 2 === 0;
  var host = $('lvlOptions');
  host.innerHTML = '';
  $('lvlPopTitle').textContent = 'Level up to ' + next;
  if (!lvlPick) {
    var pc = PCLASS_BY_ID[C.pclass];
    var gains = pc ? pc.techniques.map(function (x) { return { level: x.level, name: TECHNIQUES[x.id].name }; }).concat(pc.features).filter(function (f) { return f.level === next; }).map(function (f) { return ' You gain ' + f.name + '.'; }).join('') : '';
    if (innateValue(next) > innateValue(C.level)) gains += ' Your innate bonus rises to +' + innateValue(next) + ' for hit rolls' + (lifeOf(C) ? ' and your innate skill' : '') + '.';
    $('lvlPopText').textContent = 'Choose a resource path.' + (even ? ' You also gain a stat improvement at this level.' : '') + gains;
    PATHS.forEach(function (pt) {
      var b = el('button', 'pop-opt');
      b.type = 'button';
      b.appendChild(el('span', null, pt.name));
      b.appendChild(el('span', 'pop-score', '+' + pt.health + ' Health \u00B7 +' + pt.energy + ' Energy'));
      b.addEventListener('click', function () {
        if (even) { lvlPick = pt; showLevelStep(); if (host.firstChild) host.firstChild.focus(); }
        else applyLevelUp(pt, null);
      });
      host.appendChild(b);
    });
  } else {
    $('lvlPopText').textContent = lvlPick.name + ' path chosen. Raise one stat by 1.';
    STATS.forEach(function (st) {
      var b = el('button', 'pop-opt');
      b.type = 'button';
      b.appendChild(el('span', null, st.name));
      b.appendChild(el('span', 'pop-score', (C.stats[st.id] || 0) + ' \u2192 ' + ((C.stats[st.id] || 0) + 1)));
      b.addEventListener('click', function () { applyLevelUp(lvlPick, st.id); });
      host.appendChild(b);
    });
  }
}
function closeLevelUp() { $('lvlPop').hidden = true; $('lvlBack').hidden = true; $('lvlBtn').focus(); }
$('lvlBtn').addEventListener('click', openLevelUp);
$('lvlPopClose').addEventListener('click', closeLevelUp);
$('lvlBack').addEventListener('click', closeLevelUp);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('lvlPop').hidden) closeLevelUp(); });
