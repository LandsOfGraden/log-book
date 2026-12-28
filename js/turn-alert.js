/* The turn circle: pops up at the top right, with a buzz, on the device of whoever's turn has just come. Tapping it confirms. */

var ALERT_BUZZ = [250, 120, 250];
/* alertShown: the turn the circle is up for, or ''. alertGm: the GM's turn waiting to be confirmed. alertNpc: whether someone the GM runs is acting. */
var alertShown = '', alertGm = '', alertNpc = false;

/* The GM's turn comes when it passes from a player to an enemy or NPC, not between two enemies. quiet: only take note, as when the app opens. */
function alertGmTurn(quiet) {
  var f = GM.active ? gmFind(GM.now) : null, npc = !!f && !gmPlayer(f);
  if (!npc) alertGm = '';
  else if (!alertNpc && !quiet) alertGm = gmKey();
  alertNpc = npc;
}
/* A player's turn stays unconfirmed, even after closing the app, until they tap the circle, end the turn or it moves on. */
function alertMyTurn() {
  var me = sesMe();
  return me && SES.fight.now === me.uid && SES.okKey !== sesKey() ? sesKey() : '';
}
function renderAlert() {
  var key = SES.role === 'player' ? alertMyTurn() : alertGm;
  if (key === alertShown) return;
  alertShown = key;
  $('turnAlert').hidden = !key;
  $('turnAlertWho').textContent = !key ? '' : SES.role === 'player' ? 'Your turn' : 'GM\u2019s turn';
  if (key) buzz(ALERT_BUZZ);
}
$('turnAlertBtn').addEventListener('click', function () {
  if (SES.role === 'player') { SES.okKey = alertShown; sesSave(); } else alertGm = '';
  renderAlert();
});
/* Phones do not vibrate while the app is out of sight, so it buzzes when the player comes back. */
document.addEventListener('visibilitychange', function () { if (!document.hidden && alertShown) buzz(ALERT_BUZZ); });
