/* The character creation wizard. */

/* ---- character creation ---- */
var wiz = $('wiz'), wizBack = $('wizBack'), draft = null, wizStep = 0, wizHint = '';
var WIZ_STEPS = ['Race', 'Name', 'Stats', 'Class', 'Review'];
var POINT_CAP = 3;

function draftStepper(label, obj, key) {
  var wrap = el('div', 'stepper');
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', label);
  var minus = el('button', 'step', '\u2212'); minus.type = 'button'; minus.setAttribute('aria-label', 'Decrease ' + label);
  var val = el('output', 'step-val', String(obj[key] || 0));
  var plus = el('button', 'step', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Increase ' + label);
  function bump(d) { obj[key] = clampInt((obj[key] || 0) + d); val.textContent = obj[key]; if (obj._after) obj._after(key); }
  minus.addEventListener('click', function () { bump(-1); });
  plus.addEventListener('click', function () { bump(1); });
  wrap.appendChild(minus); wrap.appendChild(val); wrap.appendChild(plus);
  return wrap;
}

function wizRow(label, note, ctl) {
  var row = el('div', 'wiz-row');
  var t = el('div', 'wiz-label');
  t.appendChild(el('strong', null, label));
  if (note) t.appendChild(el('span', null, note));
  row.appendChild(t);
  row.appendChild(ctl);
  return row;
}

/* Racial stat bonuses for the draft: fixed ones, or the two stats a Human picked. */
function draftBonus() {
  var r = RACE_BY_ID[draft.race], b = {};
  if (!r) return b;
  if (r.any) draft.picks.forEach(function (id) { b[id] = (b[id] || 0) + 1; });
  else Object.keys(r.bonus).forEach(function (k) { b[k] = r.bonus[k]; });
  return b;
}

function draftFinal() {
  var b = draftBonus(), out = {};
  STATS.forEach(function (st) { out[st.id] = clampInt((draft.points[st.id] || 0) + (b[st.id] || 0)); });
  return out;
}

function raceFacts(r) {
  var box = el('div', 'race-detail');
  function line(k, v) { var p = el('p', null); p.appendChild(el('strong', null, k + ' ')); p.appendChild(document.createTextNode(v)); box.appendChild(p); }
  r.lore.split('\n').forEach(function (t) { box.appendChild(el('p', 'race-lore', t)); });
  line('Racial base:', 'Health ' + r.health + ', Energy ' + r.energy);
  line('Stat bonuses:', r.bonusText);
  line('Unique feature:', r.featureText ? r.feature + ' \u2014 ' + r.featureText : r.feature);
  line('Roleplay drawback:', r.drawback + ' \u2014 ' + r.drawbackText);
  line('Culture:', r.culture);
  line('Personality:', r.personality);
  line('Civilization:', r.civ);
  line('Height:', r.height + ' \u00B7 Lifespan: ' + r.life);
  return box;
}

/* Everything a class gains, in level order. Techniques and features added to PCLASSES show up here by themselves. */
function classLevels(c) {
  var list = el('div', 'class-levels');
  c.techniques.map(function (t) {
    var x = TECHNIQUES[t.id];
    return { level: t.level, name: x.name, meta: (x.spell ? 'Spell' : 'Technique') + ' \u00B7 ' + (x.halfMax ? 'Half of max' : x.cost) + ' Energy' + (x.spell ? spellTags(x, x.tn) : ''), text: x.text };
  }).concat(c.features.map(function (f) {
    return { level: f.level, name: f.name, meta: 'Feature \u00B7 ' + featMeta(f), text: f.text };
  })).sort(function (a, b) { return a.level - b.level; }).forEach(function (x) {
    var row = el('div', 'class-level');
    row.appendChild(el('span', 'tech-meta', 'Level ' + x.level));
    row.appendChild(el('span', 'tech-name', x.name));
    row.appendChild(el('span', 'tech-meta', x.meta));
    row.appendChild(el('span', 'tech-text', x.text));
    list.appendChild(row);
  });
  if (!list.firstChild) list.appendChild(el('p', 'hint', 'Techniques and features for this class are still to come.'));
  return list;
}

/* Race and class cards. Tapping one selects and opens it. Tapping it again closes or reopens it, and it stays selected. */
function isOpen(key, id) { return draft[key] === id && !draft.closed; }
function tapOption(key, id) {
  draft.closed = isOpen(key, id);
  draft[key] = id;
  wizHint = '';
  renderWizard();
  /* A section closing above can move this card off screen. */
  var card = $('wizBody').querySelector('.race-opt[aria-pressed="true"]');
  card.focus({ preventScroll: true });
  card.scrollIntoView({ block: 'nearest' });
}

function renderWizard() {
  var body = $('wizBody');
  body.innerHTML = '';
  $('wizStepLabel').textContent = 'Step ' + (wizStep + 1) + ' of ' + WIZ_STEPS.length + ' \u00B7 ' + WIZ_STEPS[wizStep];
  if (wizStep === 0) {
    body.appendChild(el('p', 'hint', 'Your race sets your starting Health and Energy bases, your stat bonuses, a unique feature, and a roleplay drawback. Drawbacks never impose combat penalties.'));
    var list = el('div', 'race-list');
    RACES.forEach(function (r) {
      var b = el('button', 'race-opt');
      b.type = 'button';
      b.setAttribute('aria-pressed', draft.race === r.id ? 'true' : 'false');
      b.setAttribute('aria-expanded', isOpen('race', r.id) ? 'true' : 'false');
      b.appendChild(el('span', 'race-name', r.name));
      b.appendChild(el('span', 'race-epithet', r.epithet));
      b.appendChild(el('span', 'race-sum', 'Health ' + r.health + ' \u00B7 Energy ' + r.energy + ' \u00B7 ' + r.bonusText));
      b.addEventListener('click', function () {
        if (draft.race !== r.id) draft.picks = [];
        tapOption('race', r.id);
      });
      list.appendChild(b);
      if (isOpen('race', r.id)) {
        if (r.any) {
          var pk = el('div', 'race-picks');
          pk.appendChild(el('p', 'hint', 'Pick two stats for +1 each (' + draft.picks.length + ' of 2).'));
          var chips = el('div', 'filters');
          STATS.forEach(function (st) {
            var c = el('button', 'chip', st.name);
            c.type = 'button';
            c.setAttribute('aria-pressed', draft.picks.indexOf(st.id) >= 0 ? 'true' : 'false');
            c.addEventListener('click', function () {
              var i = draft.picks.indexOf(st.id);
              if (i >= 0) draft.picks.splice(i, 1);
              else if (draft.picks.length < 2) draft.picks.push(st.id);
              else { draft.picks.shift(); draft.picks.push(st.id); }
              wizHint = ''; renderWizard();
            });
            chips.appendChild(c);
          });
          pk.appendChild(chips);
          list.appendChild(pk);
        }
        list.appendChild(raceFacts(r));
      }
    });
    body.appendChild(list);
  } else if (wizStep === 1) {
    var f = el('label', 'field'); f.setAttribute('for', 'wizName');
    f.appendChild(el('span', null, 'Name'));
    var inp = el('input'); inp.id = 'wizName'; inp.type = 'text'; inp.maxLength = 40; inp.autocomplete = 'off';
    inp.placeholder = 'Name your character'; inp.value = draft.name;
    inp.addEventListener('input', function () { draft.name = inp.value.slice(0, 40); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') wizNext(); });
    f.appendChild(inp);
    body.appendChild(f);
    body.appendChild(el('p', 'hint', 'Choose carefully. The name is locked once the character is created.'));
    setTimeout(function () { inp.focus(); }, 30);
  } else if (wizStep === 2) {
    var rc = RACE_BY_ID[draft.race], bonus = draftBonus();
    body.appendChild(el('p', 'hint', 'Roll 1d6 + 4 for your stat points, then spend them on your six stats. No stat can hold more than ' + POINT_CAP + ' of your points at level 1. Your race bonus (' + rc.bonusText.replace('any two stats', 'your two picks') + ') is added on top.'));
    var box = el('div', 'pool-box');
    var diceHost = el('div', 'pool-dice');
    var info = el('div', 'pool-info');
    var rollBtn = el('button', 'btn', 'Roll 1d6 + 4');
    rollBtn.type = 'button';
    box.appendChild(diceHost);
    box.appendChild(info);
    box.appendChild(rollBtn);
    body.appendChild(box);
    var rows = [];
    function spent() { return STATS.reduce(function (n, st) { return n + (draft.points[st.id] || 0); }, 0); }
    function updatePool() {
      var left = draft.pool ? draft.pool.total - spent() : 0;
      info.textContent = draft.pool ? ('Rolled ' + draft.pool.die + ' + 4 = ' + draft.pool.total + ' points \u00B7 ' + left + ' left') : 'Roll to get your points.';
      rollBtn.disabled = !!draft.pool || draft.rolling;
      rollBtn.textContent = draft.pool ? 'Rolled' : (draft.rolling ? 'Rolling\u2026' : 'Roll 1d6 + 4');
      rows.forEach(function (r) {
        var v = draft.points[r.id] || 0;
        r.val.textContent = v;
        r.minus.disabled = v <= 0;
        r.plus.disabled = !draft.pool || left <= 0 || v >= POINT_CAP;
      });
    }
    if (draft.pool) {
      var done = dieEl(6); done.querySelector('.face').textContent = draft.pool.die; diceHost.appendChild(done);
    }
    rollBtn.addEventListener('click', function () {
      if (draft.pool || draft.rolling) return;
      unlockAudio();
      draft.rolling = true;
      var r = rand(6);
      diceHost.innerHTML = '';
      var d = dieEl(6, 'rolling'); d.querySelector('.face').textContent = rand(6); diceHost.appendChild(d);
      var fl = setInterval(function () { d.querySelector('.face').textContent = rand(6); }, 70);
      playRattle(reduce ? 0.12 : 0.55);
      setTimeout(function () {
        clearInterval(fl);
        d.classList.remove('rolling'); d.querySelector('.face').textContent = r; d.classList.add('land');
        playLand(); buzz(20);
        draft.rolling = false;
        draft.pool = { die: r, total: r + 4 };
        updatePool();
      }, reduce ? 120 : 600);
      updatePool();
    });
    STATS.forEach(function (st) {
      var wrap = el('div', 'stepper');
      wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', st.name);
      var minus = el('button', 'step', '\u2212'); minus.type = 'button'; minus.setAttribute('aria-label', 'Decrease ' + st.name);
      var val = el('output', 'step-val', '0');
      var plus = el('button', 'step', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Increase ' + st.name);
      minus.addEventListener('click', function () { draft.points[st.id] = Math.max(0, (draft.points[st.id] || 0) - 1); updatePool(); });
      plus.addEventListener('click', function () {
        var left = draft.pool ? draft.pool.total - spent() : 0;
        if (left > 0 && (draft.points[st.id] || 0) < POINT_CAP) { draft.points[st.id] = (draft.points[st.id] || 0) + 1; updatePool(); }
      });
      wrap.appendChild(minus); wrap.appendChild(val); wrap.appendChild(plus);
      rows.push({ id: st.id, val: val, minus: minus, plus: plus });
      var note = st.desc + (bonus[st.id] ? ' \u00B7 +' + bonus[st.id] + ' ' + rc.name.split(' ')[0] : '');
      body.appendChild(wizRow(st.name, note, wrap));
    });
    updatePool();
  } else if (wizStep === 3) {
    body.appendChild(el('p', 'hint', 'Tap a class to see what it gains at each level, and tap it again to close it. Your class sets your role in the party.'));
    var clist = el('div', 'race-list');
    PCLASSES.forEach(function (c) {
      var b = el('button', 'race-opt');
      b.type = 'button';
      b.setAttribute('aria-pressed', draft.pclass === c.id ? 'true' : 'false');
      b.setAttribute('aria-expanded', isOpen('pclass', c.id) ? 'true' : 'false');
      b.appendChild(el('span', 'race-name', c.name));
      b.appendChild(el('span', 'race-epithet', c.epithet));
      b.appendChild(el('span', 'race-sum', 'Role: ' + c.role));
      b.addEventListener('click', function () { tapOption('pclass', c.id); });
      clist.appendChild(b);
      if (isOpen('pclass', c.id)) {
        var box = el('div', 'race-detail');
        box.appendChild(el('p', 'race-lore', c.text));
        box.appendChild(classLevels(c));
        clist.appendChild(box);
      }
    });
    body.appendChild(clist);
  } else {
    var rr = RACE_BY_ID[draft.race], fin = draftFinal();
    var d = derivedOf({ stats: fin, racial: { health: rr.health, energy: rr.energy } });
    body.appendChild(el('p', 'wiz-name', draft.name.trim() || 'Unnamed'));
    body.appendChild(el('p', 'hint', rr.name + ' \u00B7 ' + PCLASS_BY_ID[draft.pclass].name + ' \u00B7 ' + rr.feature));
    var g = el('div', 'res-grid');
    [['Health', d.health], ['Energy', d.energy], ['Awareness', d.awareness], ['Movement', d.movement + ' tiles']].forEach(function (x) {
      var t = el('div', 'res'); t.appendChild(el('div', 'res-label', x[0])); t.appendChild(el('div', 'res-val', String(x[1]))); g.appendChild(t);
    });
    body.appendChild(g);
    var sg = el('div', 'stat-grid wiz-stats');
    STATS.forEach(function (st) {
      var c = el('div', 'stat'); c.appendChild(el('div', 's-name', st.name)); c.appendChild(el('div', 'step-val', String(fin[st.id]))); sg.appendChild(c);
    });
    body.appendChild(sg);
  }
  $('wizHint').textContent = wizHint;
  $('wizBack2').hidden = wizStep === 0;
  $('wizNext').textContent = wizStep === WIZ_STEPS.length - 1 ? 'Create character' : 'Next';
}

function openWizard() {
  draft = { race: '', pclass: '', picks: [], name: '', points: {}, pool: null, rolling: false };
  STATS.forEach(function (st) { draft.points[st.id] = 0; });
  wizStep = 0; wizHint = '';
  wiz.hidden = false; wizBack.hidden = false;
  renderWizard();
}
function closeWizard() { wiz.hidden = true; wizBack.hidden = true; }

function wizNext() {
  if (wizStep === 0) {
    var r = RACE_BY_ID[draft.race];
    if (!r) { wizHint = 'Choose a race to continue.'; renderWizard(); return; }
    if (r.any && draft.picks.length < 2) { draft.closed = false; wizHint = 'Pick two stats for your Human bonus.'; renderWizard(); return; }
  }
  if (wizStep === 2) {
    if (draft.rolling) return;
    if (!draft.pool) { wizHint = 'Roll for your stat points first.'; renderWizard(); return; }
    var used = STATS.reduce(function (n, st) { return n + (draft.points[st.id] || 0); }, 0);
    if (used < draft.pool.total) { wizHint = 'Spend all ' + draft.pool.total + ' points to continue (' + (draft.pool.total - used) + ' left).'; renderWizard(); return; }
  }
  if (wizStep === 3 && !PCLASS_BY_ID[draft.pclass]) { wizHint = 'Choose a class to continue.'; renderWizard(); return; }
  if (wizStep === 1 && !draft.name.trim()) { wizHint = 'Give your character a name to continue.'; renderWizard(); return; }
  wizHint = ''; draft.closed = false;
  if (wizStep < WIZ_STEPS.length - 1) { wizStep++; renderWizard(); return; }
  var rc = RACE_BY_ID[draft.race];
  var ch = normChar({ name: draft.name.trim(), nameLocked: true, race: rc.id, pclass: draft.pclass, racial: { health: rc.health, energy: rc.energy }, stats: draftFinal() });
  ch.id = newCid();
  /* Clear out untouched blank characters, such as the one a new player starts with. */
  R.order = R.order.filter(function (k) {
    if (!isPristine(R.chars[k])) return true;
    delete R.chars[k];
    return false;
  });
  R.chars[ch.id] = ch;
  R.order.push(ch.id);
  R.current = ch.id;
  C = ch;
  persist();
  afterCharChange();
  closeWizard();
  goTo('character');
}
$('wizNext').addEventListener('click', wizNext);
$('wizBack2').addEventListener('click', function () { if (wizStep > 0) { wizStep--; wizHint = ''; draft.closed = false; renderWizard(); } });
$('wizCancel').addEventListener('click', closeWizard);
wizBack.addEventListener('click', closeWizard);
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (!wiz.hidden) closeWizard(); else if (!xferSheet.hidden) closeXfer(); else if (!rosterSheet.hidden) closeRoster();
});
