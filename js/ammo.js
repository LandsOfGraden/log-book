/* Finding, using and showing ammo. */

/* Ammo: a ranged weapon needs ammo of its own class. It uses the ammo picked on the Roller page when the class matches, else basic ammo. */
function ammoStack(id) { return C.bag.find(function (e) { return e.itemId === id && e.qty > 0; }) || null; }

function resolveAmmo(w) {
  if (w.type !== 'ranged') return null;
  var pick = C.ammo ? itemOf(C.ammo) : null;
  if (pick && pick.kind === 'ammo' && pick.cls.id === w.cls.id && ammoStack(pick.id)) return pick;
  var basic = itemOf('basic-ammo-' + w.cls.id.toLowerCase());
  return ammoStack(basic.id) ? basic : null;
}

function useAmmo(it) {
  var st = ammoStack(it.id);
  if (!st) return 0;
  st.qty--;
  if (st.own) st.own = Math.min(st.own, st.qty); /* ordinary ammo is used first */
  if (st.qty <= 0) C.bag.splice(C.bag.indexOf(st), 1);
  persist();
  renderBagList();
  updateOwned();
  refreshAmmoLabels();
  buildAmmoRow();
  return st.qty > 0 ? st.qty : 0;
}

function refreshAmmoLabels() {
  document.querySelectorAll('.weapon').forEach(function (b) {
    if (!b._ammoEl || !b._w) return;
    var am = resolveAmmo(b._w);
    var left = am ? ammoStack(am.id).qty : 0;
    b._ammoEl.textContent = am ? am.name + ' \u00D7' + left : 'Out of ammo';
    b._ammoEl.classList.toggle('out', !am);
  });
}
