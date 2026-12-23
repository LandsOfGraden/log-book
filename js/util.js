/* Small helpers used everywhere. */

var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var $ = function (id) { return document.getElementById(id); };
function rand(s) { return 1 + Math.floor(Math.random() * s); }

function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function clampInt(v) {
  v = Math.floor(Number(v));
  if (!isFinite(v)) return 0;
  return Math.max(0, Math.min(99, v));
}
function num(n) { return n < 0 ? '\u2212' + Math.abs(n) : String(n); }
function plus(label, n) { return (n < 0 ? ' \u2212 ' : ' + ') + (label ? label + ' ' : '') + Math.abs(n); }
function newUid() { return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function plural(n) { return n + (n === 1 ? ' character' : ' characters'); }

function showNote(id, msg) { $(id).textContent = msg; $(id).hidden = !msg; }
/* A labelled dropdown. rows are [value, text]. */
function picker(label, rows, value, onPick) {
  var lab = el('label', null, label), sel = el('select');
  if (!value) { var none = el('option', null, 'Choose'); none.value = ''; sel.appendChild(none); }
  rows.forEach(function (r) { var o = el('option', null, r[1]); o.value = r[0]; sel.appendChild(o); });
  sel.value = value;
  sel.addEventListener('change', function () { onPick(sel.value); });
  lab.appendChild(sel);
  return lab;
}
