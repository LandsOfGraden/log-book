/* Favorites: a character's most used weapons, techniques, spells and skills, as buttons near the top of the Roller.
   Saved as C.favs, a list of keys: w:item id, t:technique id or s:skill id. One that cannot be used now, such as an unequipped weapon, is not shown. */

var FAV_MAX = 8;
function normFavs(d) {
  var seen = {};
  return (Array.isArray(d) ? d : []).filter(function (k) { return typeof k === 'string' && /^[wts]:[\w-]{1,60}$/.test(k) && !seen[k] && (seen[k] = true); }).slice(0, FAV_MAX);
}
/* Everything that could be a favorite now: [heading, [key, name, what tapping does]]. */
function favChoices() {
  var gear = {};
  return [['Equipped', C.equipped.filter(function (e) { var it = itemOf(e.itemId); return (it.n || it.kind === 'implement') && !gear[it.id] && (gear[it.id] = true); }).map(function (e) {
    return ['w:' + e.itemId, itemOf(e.itemId).name, function () { favTap('.weapon[data-uid="' + e.uid + '"]'); }];
  })], ['Techniques and spells', techniquesOf(C).map(function (t) {
    return ['t:' + t.id, t.name, function () { favTap('.tech[data-tech="' + t.id + '"]'); }];
  })], ['Skills', SKILLS.map(function (sk) {
    return ['s:' + sk.id, sk.name, function () { if (rollInFlight() || castBusy()) { turnNote('Finish what is in the dice tray first.'); return; } primeSkill(sk); showTray(); }];
  })]];
}
/* Does the same as tapping the thing itself. If it then asks something, such as which weapon, that is brought into view. */
function favTap(sel) {
  var b = $('page-roller').querySelector(sel);
  if (!b) return;
  b.click();
  var ask = b.classList.contains('tech') ? b.nextElementSibling : null;
  if (ask && !ask.hidden || b.classList.contains('tech') && !$('techMsg').hidden) b.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  else showTray();
}
function renderFavs() {
  var host = $('favList'), n = 0;
  host.innerHTML = '';
  favChoices().forEach(function (g) {
    g[1].forEach(function (x) {
      if (C.favs.indexOf(x[0]) < 0) return;
      n++;
      host.appendChild(gmBtn(x[1], 'btn ghost fav-' + x[0].charAt(0), x[2]));
    });
  });
  $('favHint').hidden = n > 0;
}
function drawFavs() {
  var host = $('favRows'), full = C.favs.length >= FAV_MAX;
  host.innerHTML = '';
  favChoices().forEach(function (g) {
    if (!g[1].length) return;
    var row = el('div', 'filters');
    host.appendChild(el('h3', 'res-label', g[0]));
    g[1].forEach(function (x) {
      var on = C.favs.indexOf(x[0]) >= 0, b = gmBtn(x[1], 'chip', function () {
        C.favs = on ? C.favs.filter(function (k) { return k !== x[0]; }) : C.favs.concat(x[0]);
        persist();
        renderFavs();
        drawFavs();
        var again = host.querySelector('[data-fav="' + x[0] + '"]');
        if (again) again.focus({ preventScroll: true });
      });
      b.dataset.fav = x[0];
      b.setAttribute('aria-pressed', String(on));
      b.disabled = full && !on;
      row.appendChild(b);
    });
    host.appendChild(row);
  });
  $('favNum').textContent = C.favs.length + ' of ' + FAV_MAX + ' chosen.';
}
$('favEdit').addEventListener('click', function () { drawFavs(); $('favSheet').hidden = $('favBack').hidden = false; $('favDone').focus({ preventScroll: true }); });
['favDone', 'favBack'].forEach(function (id) { $(id).addEventListener('click', function () { $('favSheet').hidden = $('favBack').hidden = true; $('favEdit').focus({ preventScroll: true }); }); });
$('logMore').addEventListener('click', function () { var all = $('log').classList.toggle('all'); this.textContent = all ? 'Show fewer rolls' : 'Show all rolls'; });
