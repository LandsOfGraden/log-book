/* The GM's Plans page: the world, adventures set in it, and one-offs. Nothing here is ever sent to players. */

var WORLD_KINDS = [['place', 'Place'], ['group', 'Faction'], ['person', 'Person'], ['lore', 'History'], ['other', 'Other']];
var TALE_STATES = [['idea', 'Idea'], ['ready', 'Ready to play'], ['running', 'Being played'], ['done', 'Finished']];
var worldShow = 'all';

function normPlace(d) { return { uid: libUid(d), kind: WORLD_KINDS.some(function (k) { return k[0] === d.kind; }) ? d.kind : 'place', name: gmText(d.name, 60), text: gmText(d.text, 6000) }; }
/* steps are the scenes of a story, in order. scene links one to a narrative encounter in the compendium. */
function normTale(d) {
  return { uid: libUid(d), one: d.one === true, name: gmText(d.name, 60), state: TALE_STATES.some(function (s) { return s[0] === d.state; }) ? d.state : 'idea', place: gmText(d.place, 40),
           hook: gmText(d.hook, 2000), notes: gmText(d.notes, 8000),
           steps: normList(d.steps, 60, function (s) { return { uid: libUid(s), text: gmText(s.text, 500), done: s.done === true, scene: gmText(s.scene, 40) }; }) };
}
function kindName(rows, id) { return rows.find(function (r) { return r[0] === id; })[1]; }

function worldCard(x) {
  return libCard(x, function () { return x.name || 'Unnamed'; }, function () { return kindName(WORLD_KINDS, x.kind) + (x.text ? ' \u00B7 ' + x.text.slice(0, 80) : ''); }, function () { return 'gold'; }, function (body, redraw, retitle) {
    body.appendChild(libField('Name', x.name, 60, 0, function (v) { x.name = v; retitle(); }));
    body.appendChild(libSelect('Kind', WORLD_KINDS, x.kind, function (v) { x.kind = v; libSave(); retitle(); }));
    body.appendChild(libField('Details', x.text, 6000, 6, function (v) { x.text = v; retitle(); }));
    body.appendChild(libRow(gmSureBtn('Delete', 'Delete ' + x.name, function () { libRemove('world', x.uid); })));
  });
}
function taleCard(x) {
  function sub() {
    var done = x.steps.filter(function (s) { return s.done; }).length, place = libFind('world', x.place);
    return kindName(TALE_STATES, x.state) + (place ? ' \u00B7 ' + (place.name || 'Unnamed') : '') + (x.steps.length ? ' \u00B7 ' + done + ' of ' + x.steps.length + ' scenes done' : '');
  }
  return libCard(x, function () { return x.name || (x.one ? 'Untitled one-off' : 'Untitled adventure'); }, sub, function () { return x.state === 'running' ? 'a' : x.one ? 'b' : 'gold'; }, function (body, redraw, retitle) {
    body.appendChild(libField('Title', x.name, 60, 0, function (v) { x.name = v; retitle(); }));
    body.appendChild(libSelect('Progress', TALE_STATES, x.state, function (v) { x.state = v; libSave(); retitle(); }));
    var places = LIB.world.filter(function (p) { return p.kind === 'place' || p.uid === x.place; });
    if (places.length) body.appendChild(libSelect('Where it happens', [['', 'Not chosen']].concat(places.map(function (p) { return [p.uid, p.name || 'Unnamed']; })), libFind('world', x.place) ? x.place : '', function (v) { x.place = v; libSave(); retitle(); }));
    body.appendChild(libField('The hook: how it begins', x.hook, 2000, 3, function (v) { x.hook = v; }));
    body.appendChild(el('div', 'res-label', 'Scenes'));
    x.steps.forEach(function (s, i) { body.appendChild(stepRow(x, s, i, redraw, retitle)); });
    if (x.steps.length < 60) body.appendChild(libRow(gmBtn('Add a scene', 'btn ghost', function () {
      x.steps.push({ uid: newUid(), text: '', done: false, scene: '' });
      libSave();
      redraw();
      var all = body.querySelectorAll('.step-row textarea');
      all[all.length - 1].focus();
    })));
    body.appendChild(libField('Notes', x.notes, 8000, 5, function (v) { x.notes = v; }));
    body.appendChild(libRow(gmSureBtn('Delete', 'Delete ' + x.name, function () { libRemove('tales', x.uid); })));
  });
}
function stepRow(x, s, i, redraw, retitle) {
  var box = el('div', 'step-row'), top = el('label', 'step-done'), tick = el('input'), scene = libFind('scenes', s.scene);
  tick.type = 'checkbox';
  tick.checked = s.done;
  tick.addEventListener('change', function () { s.done = tick.checked; libSave(); retitle(); });
  top.appendChild(tick);
  top.appendChild(document.createTextNode('Scene ' + (i + 1)));
  box.appendChild(top);
  box.appendChild(libField('What happens', s.text, 500, 2, function (v) { s.text = v; }));
  if (LIB.scenes.length) box.appendChild(libSelect('Encounter', [['', 'None']].concat(LIB.scenes.map(function (e) { return [e.uid, e.name || 'Untitled encounter']; })), scene ? s.scene : '', function (v) { s.scene = v; libSave(); redraw(); }));
  var up = gmBtn('Up', 'btn ghost', function () { x.steps.splice(i, 1); x.steps.splice(i - 1, 0, s); libSave(); redraw(); }, 'Move scene ' + (i + 1) + ' up');
  up.disabled = !i;
  box.appendChild(libRow(scene ? gmBtn('Start encounter', 'btn', function () { startScene(scene); }) : null, up, gmSureBtn('Remove', 'Remove scene ' + (i + 1), function () { x.steps.splice(x.steps.indexOf(s), 1); libSave(); redraw(); })));
  return box;
}
function renderPlans() {
  var kinds = $('worldKinds');
  kinds.hidden = LIB.world.length < 2;
  if (kinds.hidden) worldShow = 'all';
  kinds.innerHTML = '';
  [['all', 'All']].concat(WORLD_KINDS).forEach(function (k) {
    var b = gmBtn(k[1], 'chip', function () { worldShow = k[0]; renderPlans(); });
    b.setAttribute('aria-pressed', String(worldShow === k[0]));
    kinds.appendChild(b);
  });
  libList('worldList', '', LIB.world.filter(function (x) { return worldShow === 'all' || x.kind === worldShow; }), worldCard);
  $('worldCount').textContent = LIB.world.length || '';
  libList('taleList', 'taleCount', LIB.tales.filter(function (x) { return !x.one; }), taleCard);
  libList('oneList', 'oneCount', LIB.tales.filter(function (x) { return x.one; }), taleCard);
}
$('worldNew').addEventListener('click', function () { var k = worldShow === 'all' ? 'place' : worldShow; libAdd('world', normPlace({ kind: k })); });
$('taleNew').addEventListener('click', function () { libAdd('tales', normTale({})); });
$('oneNew').addEventListener('click', function () { libAdd('tales', normTale({ one: true })); });
