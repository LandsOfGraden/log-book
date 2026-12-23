/* The main menu. */

function renderMenu() {
  $('menuMain').textContent = hasCharacter() ? 'Select Character' : 'Create A New Character';
  $('menuImport').hidden = hasCharacter();
}

function buildMenu() {
  var road = $('roadmapList');
  road.innerHTML = '';
  ROADMAP.forEach(function (r) {
    var li = el('li');
    li.appendChild(el('h3', null, r[0]));
    li.appendChild(el('p', null, r[1]));
    road.appendChild(li);
  });
  var host = $('updateList');
  host.innerHTML = '';
  var older = el('div');
  older.id = 'olderUpdates';
  older.hidden = true;
  UPDATES.forEach(function (u, i) {
    var box = el('div', 'update');
    var h = el('h3', null, u.title);
    h.appendChild(el('span', null, u.version));
    box.appendChild(h);
    var ul = el('ul');
    u.notes.forEach(function (n) { ul.appendChild(el('li', null, n)); });
    box.appendChild(ul);
    (i ? older : host).appendChild(box);
  });
  if (UPDATES.length > 1) {
    var more = el('button', 'update-more', 'View more changes');
    more.type = 'button';
    more.setAttribute('aria-expanded', 'false');
    more.setAttribute('aria-controls', older.id);
    more.addEventListener('click', function () {
      older.hidden = !older.hidden;
      more.setAttribute('aria-expanded', String(!older.hidden));
      more.textContent = older.hidden ? 'View more changes' : 'Show fewer changes';
    });
    host.appendChild(more);
    host.appendChild(older);
  }
  $('appVersion').textContent = 'Version ' + UPDATES[0].version;
}

$('menuMain').addEventListener('click', function () { if (hasCharacter()) openRoster(); else openWizard(); });
