/* The character creation wizard. */

/* ---- character creation ---- */
var wiz = $('wiz'), wizBack = $('wizBack'), draft = null, wizStep = 0, wizHint = '';
var WIZ_STEPS = ['Race', 'Name', 'Stats', 'Class', 'Lifestyle', 'Final Touches and Review'], LIFE_STEP = 4, LAST_STEP = 5;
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

/* A row of choices, where one is picked. */
/* Each row is [value, text, heading]. A heading is shown above the first row that has it. */
function choiceChips(label, rows, value, onPick) {
  var box = el('div', 'race-picks'), chips = el('div', 'filters'), last = '';
  box.appendChild(el('p', 'hint', label));
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', label);
  rows.forEach(function (r) {
    if (r[2] && r[2] !== last) chips.appendChild(el('span', 'filter-label chip-head', last = r[2]));
    var b = el('button', 'chip', r[1]);
    b.type = 'button';
    b.setAttribute('aria-pressed', r[0] === value ? 'true' : 'false');
    b.addEventListener('click', function () { onPick(r[0]); wizHint = ''; renderWizard(); });
    chips.appendChild(b);
  });
  box.appendChild(chips);
  return box;
}

/* What a lifestyle gives, with its choices. */
function lifeDetail(l) {
  var box = el('div', 'race-detail');
  function line(k, v) { var p = el('p', null); p.appendChild(el('strong', null, k + ' ')); p.appendChild(document.createTextNode(v)); box.appendChild(p); }
  if (l.innate.length > 1) box.appendChild(choiceChips('Choose your innate skill.', l.innate.map(function (id) { return [id, skillName(id)]; }), draft.innate, function (v) { draft.innate = v; }));
  line('Innate skill:', l.innate.map(skillName).join(' or ') + ' +' + innateValue(draft.level));
  lifeParts(l).forEach(function (p) { line(p.kind + ':', (p.kind === 'Perk' ? '' : p.name + ' \u2014 ') + p.d.text); });
  line('Gear:', lifeGearText(l, draft.gear));
  line('Starting wealth:', marksText(l.wealth));
  lifeChoices(l).forEach(function (g, i) {
    var rows = [];
    g.groups.forEach(function (x) { x[1].forEach(function (id) { rows.push([id, itemOf(id).name, x[0]]); }); });
    box.appendChild(choiceChips('Choose your ' + g.label + '.', rows, draft.gear[i], function (v) { draft.gear[i] = v; }));
  });
  return box;
}

function lifeIntro() {
  var box = el('div', 'life-intro');
  box.appendChild(el('h3', null, LIFE_INTRO.title));
  LIFE_INTRO.opening.forEach(function (t) { box.appendChild(el('p', null, t)); });
  LIFE_INTRO.scenes.forEach(function (t) { box.appendChild(el('p', 'scene', t)); });
  LIFE_INTRO.closing.forEach(function (t) { box.appendChild(el('p', null, t)); });
  return box;
}

function lifeStep(body) {
  body.appendChild(lifeIntro());
  body.appendChild(el('h3', 'life-head', 'Lifestyles'));
  body.appendChild(el('p', 'hint', 'Tap one to see what it gives. Your innate skill gets +2, and 1 more every 3 levels. M1 means you add 1d4 to the roll. Gear goes in your bag and wealth in your coins' + (draft.only ? '.' : ', which you can spend in the starter shop on the last step.')));
  var list = el('div', 'race-list'), caster = isCaster(draft.pclass);
  if (caster) body.appendChild(el('p', 'hint', PCLASS_BY_ID[draft.pclass].name + 's cast best with an implement, and some lifestyles can start with one. Without one, you cast with bare hands, rolling a single d20.'));
  LIFESTYLES.forEach(function (l) {
    var b = el('button', 'race-opt');
    b.type = 'button';
    b.setAttribute('aria-pressed', draft.lifestyle === l.id ? 'true' : 'false');
    b.setAttribute('aria-expanded', isOpen('lifestyle', l.id) ? 'true' : 'false');
    b.appendChild(el('span', 'race-name', l.name));
    b.appendChild(el('span', 'race-sum', l.innate.map(skillName).join(' or ') + ' \u00B7 ' + l.feature.name));
    if (caster && lifeCasts(l)) b.appendChild(el('span', 'book-mine', 'Can start with an implement'));
    b.addEventListener('click', function () {
      if (draft.lifestyle !== l.id) { draft.innate = l.innate.length > 1 ? '' : l.innate[0]; draft.gear = []; }
      tapOption('lifestyle', l.id);
    });
    list.appendChild(b);
    if (isOpen('lifestyle', l.id)) list.appendChild(lifeDetail(l));
  });
  body.appendChild(list);
}
/* What still has to be chosen on the lifestyle step, or ''. */
function lifeMissing() {
  var l = LIFE_BY_ID[draft.lifestyle], gear = l && lifeChoices(l).find(function (g, i) { return !draft.gear[i]; });
  return !l ? 'Choose a lifestyle to continue.' : !draft.innate ? 'Choose your innate skill.' : gear ? 'Choose your ' + gear.label + '.' : '';
}

/* Race, class and lifestyle cards. Tapping one selects and opens it. Tapping it again closes or reopens it, and it stays selected. */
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

/* ---- random character ---- */
function pickOne(list) { return list[rand(list.length) - 1]; }
/* A stat for a random character, usually one its class relies on. */
function randomStat(cls, allowed) {
  var pool = [];
  STATS.forEach(function (st) {
    if (!allowed(st.id)) return;
    for (var i = (CLASS_STATS[cls] || []).indexOf(st.id) >= 0 ? 4 : 1; i > 0; i--) pool.push(st.id);
  });
  return pickOne(pool);
}
/* Spells are easier with an implement, so classes that have them are helped to start with one. */
function isCaster(pclass) { var c = PCLASS_BY_ID[pclass]; return !!c && c.techniques.some(function (t) { return TECHNIQUES[t.id].spell; }); }
/* Fills in every step by the same rules as choosing them, then opens the review. Nothing is saved until Create character. */
function randomDraft() {
  var r = pickOne(RACES), c = pickOne(PCLASSES), caster = isCaster(c.id), l = pickOne(caster ? LIFESTYLES.filter(lifeCasts) : LIFESTYLES), names = RACE_NAMES[r.id] || RACE_NAMES.human, die = rand(6);
  draft = blankDraft();
  draft.random = true;
  draft.race = r.id; draft.pclass = c.id; draft.lifestyle = l.id;
  draft.name = pickOne(names[0]) + ' ' + pickOne(names[1]);
  draft.innate = pickOne(l.innate);
  draft.gear = lifeChoices(l).map(function (g) {
    var ids = choiceIds(g), tools = ids.filter(isImplement);
    return pickOne(caster && tools.length ? tools : tools.length ? ids.filter(function (id) { return !isImplement(id); }) : ids);
  });
  while (r.any && draft.picks.length < 2) draft.picks.push(randomStat(c.id, function (id) { return draft.picks.indexOf(id) < 0; }));
  draft.pool = { die: die, total: die + 4 };
  for (var i = 0; i < draft.pool.total; i++) draft.points[randomStat(c.id, function (id) { return draft.points[id] < POINT_CAP; })]++;
  function between(range) { return range[0] - 1 + rand(range[1] - range[0] + 1); }
  draft.about.height = between(r.tall);
  draft.about.age = between(r.ages);
  unlockAudio(); playLand(); buzz(20);
  wizStep = LAST_STEP; wizHint = ''; wizDrawn = -1;
  renderWizard();
  $('wizRandom').focus({ preventScroll: true });
}
function randomBtn(text) {
  var b = el('button', 'btn ghost wiz-random', text);
  b.type = 'button';
  b.id = 'wizRandom';
  b.addEventListener('click', randomDraft);
  return b;
}

/* The step last drawn, so that a new step opens at its top but choosing something on a step does not move it. */
var wizDrawn = -1;
function renderWizard() {
  var body = $('wizBody');
  body.innerHTML = '';
  if (wizDrawn !== wizStep) body.closest('.sheet-body').scrollTop = 0;
  wizDrawn = wizStep;
  $('wizTitle').textContent = draft.only === 'about' ? 'Personal details' : draft.only ? 'Choose a lifestyle' : 'New character';
  $('wizStepLabel').textContent = draft.only ? C.name || 'Unnamed' : 'Step ' + (wizStep + 1) + ' of ' + WIZ_STEPS.length + ' \u00B7 ' + WIZ_STEPS[wizStep];
  if (wizStep === 0) {
    body.appendChild(randomBtn(draft.random ? 'Roll another random character' : 'Create a random character'));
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
        if (draft.race !== r.id) { draft.picks = []; draft.about.height = draft.about.age = 0; }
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
  } else if (wizStep === LIFE_STEP) {
    lifeStep(body);
  } else if (draft.only) {
    body.appendChild(aboutForm(draft));
  } else {
    var rr = RACE_BY_ID[draft.race], fin = draftFinal();
    var d = derivedOf({ stats: fin, racial: { health: rr.health, energy: rr.energy } });
    body.appendChild(el('p', 'wiz-name', draft.name.trim() || 'Unnamed'));
    if (draft.random) {
      body.appendChild(randomBtn('Roll another random character'));
      body.appendChild(el('p', 'hint', 'Everything was chosen at random, with the race, class and lifestyle under Review below. Use Back to change any step, including the name.'));
    }
    body.appendChild(el('p', 'hint', 'Make this character your own. All of this is optional, and you can change it later on the Character page.'));
    body.appendChild(aboutForm(draft));
    body.appendChild(el('h3', 'life-head', 'Review'));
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
    var lf = LIFE_BY_ID[draft.lifestyle], ld = el('div', 'race-detail');
    [['Lifestyle:', lf.name], ['Innate skill:', skillName(draft.innate) + ' +' + innateValue(1)], ['Gear:', lifeGearText(lf, draft.gear)], ['Starting wealth:', marksText(lf.wealth)]].forEach(function (x) {
      var p = el('p', null); p.appendChild(el('strong', null, x[0] + ' ')); p.appendChild(document.createTextNode(x[1])); ld.appendChild(p);
    });
    body.appendChild(ld);
    body.appendChild(starterShop());
  }
  $('wizHint').textContent = wizHint;
  $('wizBack2').hidden = wizStep === 0 || !!draft.only;
  $('wizNext').textContent = draft.only === 'about' ? 'Save details' : draft.only ? 'Save lifestyle' : wizStep === WIZ_STEPS.length - 1 ? 'Create character' : 'Next';
}

function blankDraft() {
  var d = { level: 1, lifestyle: '', innate: '', gear: [], race: '', pclass: '', picks: [], name: '', points: {}, pool: null, rolling: false, cart: {}, about: normAbout(null) };
  STATS.forEach(function (st) { d.points[st.id] = 0; });
  return d;
}
function openWizard() {
  draft = blankDraft();
  wizStep = 0; wizHint = '';
  wiz.hidden = false; wizBack.hidden = false;
  renderWizard();
}
/* For characters made before lifestyles: only the lifestyle step, applied to the open character. */
function openLifestyle() {
  draft = { only: 'lifestyle', level: C.level, lifestyle: '', innate: '', gear: [] };
  wizStep = LIFE_STEP; wizHint = '';
  wiz.hidden = false; wizBack.hidden = false;
  renderWizard();
}
/* The personal details of the open character. Nothing changes until they are saved. */
function openAbout() {
  draft = { only: 'about', name: C.name, race: C.race, about: normAbout(C.about) };
  wizStep = LAST_STEP; wizHint = '';
  wiz.hidden = false; wizBack.hidden = false;
  renderWizard();
}
function closeWizard() { wizDrawn = -1; wiz.hidden = true; wizBack.hidden = true; }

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
  if (wizStep === LIFE_STEP && lifeMissing()) { wizHint = lifeMissing(); draft.closed = false; renderWizard(); return; }
  if (draft.reading) { $('wizHint').textContent = 'Your picture is still opening. Try again in a moment.'; return; }
  wizHint = ''; draft.closed = false;
  if (draft.only === 'about') {
    C.about = normAbout(draft.about);
    showNote('aboutMsg', '');
    persist();
    closeWizard();
    renderAbout();
    renderRoster();
    dropPictureIfFull();
    return;
  }
  if (draft.only) {
    C.lifestyle = draft.lifestyle;
    C.innate = draft.innate;
    giveLifeGear(C, lifeOf(C), draft.gear);
    persist();
    closeWizard();
    afterCharChange();
    return;
  }
  if (wizStep < WIZ_STEPS.length - 1) { wizStep++; renderWizard(); return; }
  var rc = RACE_BY_ID[draft.race];
  var ch = normChar({ name: draft.name.trim(), nameLocked: true, race: rc.id, pclass: draft.pclass, racial: { health: rc.health, energy: rc.energy }, stats: draftFinal(), lifestyle: draft.lifestyle, innate: draft.innate, about: draft.about });
  giveLifeGear(ch, lifeOf(ch), draft.gear);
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
  buyStarter(draft.cart);
  persist();
  afterCharChange();
  closeWizard();
  goTo('character');
  dropPictureIfFull();
}
$('wizNext').addEventListener('click', wizNext);
$('wizBack2').addEventListener('click', function () { if (wizStep > 0) { wizStep--; wizHint = ''; draft.closed = false; renderWizard(); } });
$('wizCancel').addEventListener('click', closeWizard);
wizBack.addEventListener('click', closeWizard);
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (!wiz.hidden) closeWizard(); else if (!xferSheet.hidden) closeXfer(); else if (!rosterSheet.hidden) closeRoster();
});
