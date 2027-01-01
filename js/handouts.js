/* Handouts: a letter, clue or picture the GM writes ahead of time and shows to players during a session.
   They are LIB.hands. The text goes out with the fight. A picture is too big for that, so it has its own place, sessions/CODE/picture,
   which the access rules (firebase-rules.json) have to allow. Players keep what they were shown until they leave the session (SES.hands). */

var HAND_SIDE = 900, HAND_MAX = 190000, HANDS_KEPT = 12; /* longest side of a picture, its most characters, and how many a player keeps */
var handFor = '', handPics = {}; /* the handout open on a player's screen, and pictures received, by handout id */

function normPicture(s) { return typeof s === 'string' && s.length <= HAND_MAX && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s) ? s : ''; }
function normHand(d) { return { uid: libUid(d), name: gmText(d.name, 60), text: gmText(d.text, 1500), picture: normPicture(d.picture) }; }
/* Makes a picture small enough to send, trying a smaller one each time it is not. */
function handPicture(file, done, fail) {
  var url = URL.createObjectURL(file), img = new Image();
  img.onload = function () {
    var out = '', side = HAND_SIDE;
    try {
      while (!out && side > 200) {
        var k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), cv = el('canvas'), g = cv.getContext('2d');
        cv.width = Math.max(1, Math.round(img.naturalWidth * k));
        cv.height = Math.max(1, Math.round(img.naturalHeight * k));
        g.fillStyle = '#fff';
        g.fillRect(0, 0, cv.width, cv.height);
        g.drawImage(img, 0, 0, cv.width, cv.height);
        out = normPicture(cv.toDataURL('image/jpeg', 0.75));
        side *= 0.8;
      }
    } catch (e) {}
    URL.revokeObjectURL(url);
    if (out) done(out); else fail();
  };
  img.onerror = function () { URL.revokeObjectURL(url); fail(); };
  img.src = url;
}

/* ---- the GM's side ---- */
/* GM.hand is the handout being shown: { uid, name, text, pic }. pic: it has a picture. */
function handOut() { return GM.hand ? { uid: GM.hand.uid, at: GM.hand.at, name: GM.hand.name, text: GM.hand.text, pic: GM.hand.pic } : null; }
function normShownHand(d) { return d && typeof d === 'object' && d.uid ? { uid: gmText(d.uid, 40), at: gmText(d.at, 40), name: gmText(d.name, 60), text: gmText(d.text, 1500), pic: d.pic === true } : null; }
/* Shows x to everyone. say(text) tells the GM how it went. */
function showHand(x, say) {
  var at = newUid();
  GM.hand = { uid: x.uid, at: at, name: x.name || 'Handout', text: x.text, pic: !!x.picture };
  say('Showing it to your players.');
  /* The picture goes first, so it is there when the text arrives. */
  (x.picture ? sesNet.set(sesPath('picture'), JSON.stringify({ uid: x.uid, data: x.picture })) : Promise.resolve()).catch(function () {
    if (GM.hand && GM.hand.at === at) GM.hand.pic = false;
    say('The words were sent, but not the picture. Pictures need the newest access rules in Firebase.');
  }).then(function () { gmChanged(); renderHands(); });
}
function hideHand() {
  GM.hand = null;
  if (sesNet && SES.role === 'gm') sesNet.set(sesPath('picture'), null).catch(function () {});
  gmChanged();
  renderHands();
}
function handCard(x) {
  function shown() { return !!GM.hand && GM.hand.uid === x.uid; }
  return libCard(x, function () { return x.name || 'Untitled handout'; }, function () { return (shown() ? 'Showing now \u00B7 ' : '') + (x.picture ? 'Picture \u00B7 ' : '') + (x.text || 'No words yet').slice(0, 90); }, function () { return shown() ? 'gold' : 'b'; }, function (body, redraw, retitle) {
    var note = libNote(), file = el('input'), pic = el('div', 'hand-pic');
    if (SES.role === 'gm') body.appendChild(libRow(shown() ? gmBtn('Stop showing', 'btn ghost', hideHand) : gmBtn('Show players', 'btn', function () { showHand(x, function (t) { showNote('handMsg', t); }); })));
    else body.appendChild(el('p', 'hint', 'Start a session on the Main page to show this to your players.'));
    body.appendChild(libField('Title', x.name, 60, 0, function (v) { x.name = v; retitle(); }));
    body.appendChild(libField('What it says', x.text, 1500, 5, function (v) { x.text = v; retitle(); }));
    if (x.picture) { var i = el('img'); i.src = x.picture; i.alt = 'Picture for ' + (x.name || 'this handout'); pic.appendChild(i); body.appendChild(pic); }
    file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
    file.addEventListener('change', function () {
      if (!file.files[0]) return;
      note.say('Reading the picture\u2026');
      handPicture(file.files[0], function (data) { x.picture = data; libSave(); redraw(); }, function () { note.say('That picture could not be opened. Try a JPG or PNG.'); });
    });
    body.appendChild(file);
    body.appendChild(libRow(gmBtn(x.picture ? 'Change picture' : 'Add a picture', 'btn ghost', function () { file.click(); }), x.picture ? gmBtn('Remove picture', 'btn ghost', function () { x.picture = ''; libSave(); redraw(); }) : null));
    body.appendChild(note);
    body.appendChild(libRow(gmSureBtn('Delete', 'Delete ' + x.name, function () { if (shown()) hideHand(); libRemove('hands', x.uid); })));
  });
}
function renderHands() {
  libList('libHands', 'libHandCount', LIB.hands, handCard);
  $('handNow').hidden = !GM.hand;
  if (GM.hand) $('handNowText').textContent = 'Players can see: ' + GM.hand.name;
}
$('libAddHand').addEventListener('click', function () { if (!libAdd('hands', normHand({}))) showNote('handMsg', 'You have ' + LIB_MAX.hands + ' handouts. Delete one to add more.'); });
$('handStop').addEventListener('click', function () { hideHand(); showNote('handMsg', ''); });

/* ---- the player's side ---- */
/* A picture arrives on its own. */
function pictureArrives(text) {
  var d = null;
  try { d = JSON.parse(text); } catch (e) {}
  if (!d || !normPicture(d.data)) return;
  handPics[gmText(d.uid, 40)] = normPicture(d.data);
  if (handFor === d.uid) drawHand();
}
function handArrives() {
  var h = sesPlaying() ? SES.fight.hand : null;
  if (h) {
    var fresh = SES.handAt !== h.at;
    SES.hands = [h].concat(SES.hands.filter(function (x) { return x.uid !== h.uid; })).slice(0, HANDS_KEPT);
    if (fresh) { SES.handAt = h.at; buzz(60); if (!sheetOpen()) openHand(h.uid); }
  }
  $('sesHands').hidden = !SES.hands.length;
  $('sesHands').textContent = SES.hands.length === 1 ? 'Handout: ' + SES.hands[0].name : 'Handouts (' + SES.hands.length + ')';
}
function openHand(uid) { handFor = uid; drawHand(); $('handSheet').hidden = $('handBack').hidden = false; $('handDone').focus({ preventScroll: true }); }
function closeHand() { $('handSheet').hidden = $('handBack').hidden = true; handFor = ''; }
function drawHand() {
  var h = SES.hands.find(function (x) { return x.uid === handFor; }), pic = $('handPic'), tabs = $('handTabs');
  if (!h) { closeHand(); return; }
  $('handTitle').textContent = h.name;
  $('handText').textContent = h.text;
  pic.innerHTML = '';
  if (h.pic) {
    if (handPics[h.uid]) { var i = el('img'); i.src = handPics[h.uid]; i.alt = h.name; pic.appendChild(i); }
    else pic.appendChild(el('p', 'hint', 'The picture is not here. Ask your GM to show it again.'));
  }
  tabs.innerHTML = '';
  tabs.hidden = SES.hands.length < 2;
  showNote('handSaved', '');
  SES.hands.forEach(function (x) { var b = gmBtn(x.name, 'chip', function () { openHand(x.uid); }); b.setAttribute('aria-pressed', String(x.uid === h.uid)); tabs.appendChild(b); });
}
$('sesHands').addEventListener('click', function () { openHand(SES.hands[0].uid); });
['handDone', 'handBack'].forEach(function (id) { $(id).addEventListener('click', closeHand); });
