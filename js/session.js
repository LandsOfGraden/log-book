/* Live sessions: the GM starts one, players join with its code, and the fight shows on every device.
   Online, a session is sessions/CODE: { gm: uid, made, fight: text, players: { uid: { info: text, on, done } } }.
   Only the GM writes the fight, and each player writes only their own entry. Characters stay on their own devices. */

var SES_KEY = 'weaponRoller.session', SES_WAIT = 20000;
/* role: '', 'gm' or 'player'. cid: the character a player joined with. turnKey: the last turn of theirs that started, and myTurn whether it is still going. okKey: the last one they confirmed.
   state: 'off', 'connecting', 'on' or 'lost'. players and fight are what the session last sent. */
var SES = { code: '', role: '', cid: '', turnKey: '', okKey: '', myTurn: false, uid: '', state: 'off', players: {}, fight: null,
  /* js/hits.js: attacks on this player, the ids of those already shown, their answers, and damage they dealt. */
  foes: [], seen: [], ans: [], hits: [],
  /* js/orders.js: purchases to tell the GM about, and the scene and shop already shown. */
  buys: [], sceneId: '', shopAt: '', mapAt: '',
  /* js/handouts.js: handouts shown to this player, newest first, and the last one opened. */
  hands: [], handAt: '',
  /* js/aim.js: this player's last roll to hit. */
  shot: null };
var sesNet = null, sesOffs = [], sesRun = 0, sesSent = '', sesTimer = 0;

/* ---- one window at a time ----
   Every window of a browser shares one sign-in and one saved session, so two of them would overwrite each other's fight or character.
   The window using the session holds a lock, which the browser frees when that window closes. */
var sesLock = null, sesAway = false, TAKE_KEY = 'weaponRoller.take';
/* Resolves to whether this window may use a session. Waits a moment, as a page being refreshed frees its lock only once it is gone. */
function sesClaim(take) {
  if (sesLock || !navigator.locks) return Promise.resolve(true);
  return new Promise(function (ok) {
    var stop = new AbortController(), wait = take ? 0 : setTimeout(function () { stop.abort(); }, 1200);
    navigator.locks.request('graden-session', take ? { steal: true } : { signal: stop.signal }, function () {
      clearTimeout(wait);
      return new Promise(function (free) { sesLock = free; ok(true); });
    }).catch(function () {
      if (sesLock) { sesLock = null; sesAside(); } else ok(false);
    });
  });
}
function sesFree() { if (sesLock) { sesLock(); sesLock = null; } }
/* Another window has the session: stop following it, and stop anything here from being saved over it. */
function sesAside() {
  if (sesNet && SES.role === 'player' && SES.uid) sesNet.noDrop(sesPath('players/' + SES.uid + '/on'));
  sesAway = true;
  sesRun++;
  sesOffs.forEach(function (off) { off(); });
  sesOffs = [];
  clearTimeout(sesTimer);
  $('awayText').textContent = (SES.role === 'gm' ? 'You are running session ' + SES.code + ' as GM' : 'You are playing in session ' + SES.code) + ' in another window of this browser. One browser can only be one player or GM at a time. To play a second character on this computer, use another browser or a private window.';
  Array.prototype.forEach.call(document.body.children, function (x) { x.inert = x.id !== 'awayPop'; });
  $('awayPop').hidden = false;
  $('awayTake').focus();
}
/* Starts again from what is saved, so this window has the latest fight and character. */
$('awayTake').addEventListener('click', function () {
  try { sessionStorage.setItem(TAKE_KEY, '1'); } catch (e) {}
  location.reload();
});

/* ---- the online service ---- */
function loadScript(src) {
  return new Promise(function (ok, no) {
    var s = el('script');
    s.src = src;
    s.onload = ok;
    s.onerror = function () { s.remove(); no(new Error('offline')); };
    document.head.appendChild(s);
  });
}
/* Loads Firebase the first time it is needed and signs in without an account. Everything else here only uses what this returns. */
var openNet = function () {
  if (!FIREBASE) return Promise.reject(new Error('unset'));
  return (window.firebase ? Promise.resolve() : loadScript(FIREBASE_LIB + 'app-compat.js')).then(function () {
    return firebase.auth ? null : loadScript(FIREBASE_LIB + 'auth-compat.js');
  }).then(function () {
    return firebase.database ? null : loadScript(FIREBASE_LIB + 'database-compat.js');
  }).then(function () {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE);
    return firebase.auth().signInAnonymously();
  }).then(function (who) {
    var db = firebase.database();
    return {
      uid: who.user.uid,
      now: firebase.database.ServerValue.TIMESTAMP,
      get: function (path) { return db.ref(path).get().then(function (s) { return s.val(); }); },
      set: function (path, value) { return db.ref(path).set(value); },
      /* What the service writes by itself when this device drops out. */
      onDrop: function (path, value) { return db.ref(path).onDisconnect().set(value); },
      noDrop: function (path) { return db.ref(path).onDisconnect().cancel(); },
      watch: function (path, fn, bad) {
        var ref = db.ref(path), cb = ref.on('value', function (s) { fn(s.val()); }, bad);
        return function () { ref.off('value', cb); };
      },
      connected: function (fn) { return this.watch('.info/connected', fn); }
    };
  });
};
function sesTimeout(p) {
  return Promise.race([p, new Promise(function (ok, no) { setTimeout(function () { no(new Error('offline')); }, SES_WAIT); })]);
}
function sesError(e) {
  var m = e && e.message;
  return m === 'window' ? 'Another window of this browser is already in a session. Close it first. To play a second character on this computer, use another browser or a private window.' : m === 'unset' ? 'Live sessions are not set up yet.' : m === 'nocode' ? 'No session has that code. Check it with your GM.' : m === 'ended' ? 'That session has ended.'
    : 'Could not connect. Check your internet connection and try again.';
}

/* ---- saving which session this device is in ---- */
function sesSave() {
  if (sesAway) return;
  try {
    if (SES.role) localStorage.setItem(SES_KEY, JSON.stringify({ code: SES.code, role: SES.role, cid: SES.cid, turnKey: SES.turnKey, okKey: SES.okKey, myTurn: SES.myTurn, foes: SES.foes, seen: SES.seen, ans: SES.ans, hits: SES.hits, buys: SES.buys, sceneId: SES.sceneId, shopAt: SES.shopAt, mapAt: SES.mapAt, hands: SES.hands, handAt: SES.handAt }));
    else localStorage.removeItem(SES_KEY);
  } catch (e) {}
}
function readCode(text) {
  var m = /^([A-Z]{4,6})(\d{4})$/.exec(String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
  return m ? m[1] + '-' + m[2] : '';
}
function sesPath(rest) { return 'sessions/' + SES.code + (rest ? '/' + rest : ''); }
function sesReset() {
  sesRun++;
  sesOffs.forEach(function (off) { off(); });
  sesOffs = [];
  sesSent = '';
  clearTimeout(sesTimer);
  SES.code = SES.role = SES.cid = SES.turnKey = SES.okKey = '';
  SES.myTurn = false; SES.state = 'off'; SES.players = {}; SES.fight = null;
  SES.foes = []; SES.seen = []; SES.ans = []; SES.hits = []; SES.buys = [];
  SES.hands = []; SES.handAt = ''; handPics = {};
  closeHand();
  handArrives();
  gmSends(); /* closes a scene or shop left open */
  SES.shot = null;
  sesDeal = null;
  hideFallen();
  sesSave();
  sesFree();
}
/* Follows a part of the session until sesReset. */
function sesWatch(path, fn) {
  var run = sesRun;
  sesOffs.push(sesNet.watch(sesPath(path), function (v) { if (run === sesRun) fn(v); }, function () { if (run === sesRun) { SES.state = 'lost'; renderSession(); } }));
}
function sesFollowConnection(onBack) {
  var run = sesRun;
  sesOffs.push(sesNet.connected(function (yes) {
    if (run !== sesRun) return;
    SES.state = yes ? 'on' : 'lost';
    if (yes && onBack) onBack();
    renderSession();
  }));
}

/* ---- GM ---- */
function newCode() { return CODE_WORDS[rand(CODE_WORDS.length) - 1] + '-' + String(999 + rand(9000)); }
/* Players only see the fight once it starts, and never the enemies' numbers. */
function fightText() {
  var out = { active: GM.active, id: GM.begun, round: GM.round, now: GM.now, morale: GM.morale, spent: GM.spent,
    list: GM.active ? GM.list.map(function (f) { return { uid: f.uid, name: f.name, side: f.side, down: gmDown(f), pid: f.pid || '', c: condPack(gmConds(f)) || undefined }; }) : [], attacks: GM.active ? gmAttacksOut() : [], shots: gmShotsOut(),
    orders: gmOrdersOut(), got: gmGotOut(), party: partyOut(), hand: handOut(), scene: gmSceneOut(), shop: shopOut() }, text = JSON.stringify(out), map = mapOut();
  /* The service refuses 20000 characters, so the map is left out before the fight is. */
  if (map) { out.map = map; map = JSON.stringify(out); if (map.length < 19500) return map; }
  return text;
}
/* How every player is doing, for the others to see. Energy, AT and DT stay between that player and the GM. */
function partyOut() {
  return Object.keys(SES.players).filter(function (k) { return SES.players[k].on; }).slice(0, 12).map(function (k) {
    var p = SES.players[k];
    return { pid: k, name: p.name, cls: p.cls + ' ' + p.level, hp: p.hp, max: p.max, w: p.wounds || undefined, c: condPack(p.conds) || undefined };
  });
}
function normParty(d) {
  return normList(d, 12, function (p) { return { pid: gmText(p.pid, 80), name: gmText(p.name, 40), cls: gmText(p.cls, 40), hp: gmInt(p.hp, 0, 9999, 0), max: gmInt(p.max, 0, 9999, 0), wounds: gmInt(p.w, 0, 3, 0), conds: condUnpack(p.c) }; });
}
/* The rest of the party on the player's Roller, in a fight or not. */
function renderMates() {
  var list = $('sesMates'), rows = SES.fight ? SES.fight.party.filter(function (p) { return p.pid !== SES.uid; }) : [];
  $('sesMatesBox').hidden = !rows.length;
  list.innerHTML = '';
  rows.forEach(function (p) {
    var li = el('li', 'mate'), top = el('div', 'mate-top'), bar = el('span', 'party-bar'), fill = el('span'), low = p.max && p.hp * 4 <= p.max;
    top.appendChild(el('b', null, p.name));
    top.appendChild(el('span', null, p.cls));
    top.appendChild(el('strong', low ? 'hurt' : null, p.hp + ' / ' + p.max));
    fill.style.width = (p.max ? Math.min(100, p.hp / p.max * 100) : 0) + '%';
    if (low) fill.style.background = 'var(--c)';
    bar.appendChild(fill);
    li.appendChild(top);
    li.appendChild(bar);
    if (p.wounds || p.conds.length) {
      var row = condBadges(p.conds);
      if (p.wounds) row.insertBefore(el('span', 'cond', p.wounds === 3 ? 'Grievous Wound' : p.wounds + (p.wounds === 1 ? ' wound' : ' wounds')), row.firstChild);
      li.appendChild(row);
    }
    list.appendChild(li);
  });
}
/* The hits and purchases recorded here that players' devices are still sending. */
function gmGotOut() {
  var ids = [];
  Object.keys(SES.players).forEach(function (k) { SES.players[k].hits.concat(SES.players[k].buys).forEach(function (h) { if (GM.got.indexOf(h[0]) >= 0) ids.push(h[0]); }); });
  return ids;
}
function gmSceneOut() { var s = GM.scenes.find(function (x) { return x.shown; }); return s ? { uid: s.uid, name: s.name, read: s.read } : null; }
function sesStart() {
  var run = ++sesRun;
  GM.orders = []; /* these were for players of an earlier session */
  SES.state = 'connecting';
  renderSession();
  sesClaim().then(function (yes) { if (!yes) throw new Error('window'); return sesTimeout(openNet().then(function (net) {
    sesNet = net;
    SES.uid = net.uid;
    /* A code already in use is refused, so try another. */
    function attempt(left) {
      var code = newCode();
      return net.get('sessions/' + code + '/gm').then(function (gm) {
        if (gm) { if (!left) throw new Error('offline'); return attempt(left - 1); }
        return net.set('sessions/' + code, { gm: net.uid, made: net.now, fight: fightText() }).then(function () { return code; });
      });
    }
    return attempt(4);
  })); }).then(function (code) {
    if (run !== sesRun) { sesNet.set('sessions/' + code, null); return; }
    SES.code = code; SES.role = 'gm';
    sesSave();
    sesHost();
  }).catch(function (e) { if (run === sesRun) { sesFree(); SES.state = 'off'; renderSession(); showNote('sesGmMsg', sesError(e)); } });
}
function sesHost() {
  sesWatch('players', function (all) {
    var was = SES.players;
    SES.players = {};
    Object.keys(all && typeof all === 'object' ? all : {}).slice(0, GM_LIMIT).forEach(function (id) { var p = normJoined(all[id]); if (p) SES.players[id] = p; });
    sesRelink();
    gmNews(was);
    renderJoined();
    sesPublish(); /* the others see how this player is doing */
    /* A player's conditions show on their card in the fight, and to everyone else. */
    if (Object.keys(SES.players).some(function (k) { return condPack(SES.players[k].conds) !== (was[k] ? condPack(was[k].conds) : ''); })) gmChanged();
  });
  sesFollowConnection();
  SES.state = 'on';
  showNote('sesGmMsg', '');
  sesPublish();
  renderSession();
  renderHands();
  renderNotes();
}
/* Sends the fight when anything players can see has changed. Called by gmChanged. */
function sesPublish() {
  if (SES.role !== 'gm' || !sesNet || sesAway) return;
  var text = fightText();
  if (text === sesSent) return;
  sesSent = text;
  sesNet.set(sesPath('fight'), text).catch(function () { sesSent = ''; SES.state = 'lost'; renderSession(); });
}
/* A player who comes back on another device or browser takes over their place in the fight. */
function sesRelink() {
  var moved = false;
  GM.list.forEach(function (f) {
    if (!gmPlayer(f) || !f.cid || (SES.players[f.pid] && SES.players[f.pid].on)) return;
    var id = Object.keys(SES.players).find(function (k) { return SES.players[k].on && SES.players[k].cid === f.cid; });
    if (id && id !== f.pid) {
      GM.orders.forEach(function (o) { if (o.to === f.pid) o.to = id; });
      f.pid = id; moved = true;
    }
  });
  if (moved) gmChanged();
}
/* What a player's device sends about their character. It comes from outside, so everything is checked. */
function normJoined(d) {
  var x = null;
  try { x = JSON.parse(d.info); } catch (e) {}
  if (!x || typeof x !== 'object') return null;
  return { cid: gmText(x.cid, 60), name: gmText(x.name, 40) || 'Unnamed', cls: gmText(x.cls, 30), level: gmInt(x.level, 1, 99, 1), hp: gmInt(x.hp, 0, 9999, 0), max: gmInt(x.max, 0, 9999, 0),
           at: gmInt(x.at, -99, 99, 0), dt: gmInt(x.dt, -99, 99, 0), aware: gmInt(x.aware, -99, 99, 0), wounds: gmInt(x.wounds, 0, 3, 0), on: d.on === true, done: gmText(d.done, 80), ans: normTriples(x.ans), hits: normTriples(x.hits), shot: normShot(x.shot),
           ap: gmInt(x.ap, 0, 9, 0), up: gmInt(x.up, 0, 9, 0), acting: x.act === true, en: gmInt(x.en, 0, 9999, 0), em: gmInt(x.em, 0, 9999, 0), fat: gmInt(x.fat, 0, FATIGUE.length, 0), conds: condUnpack(x.c), buys: normTriples(x.buys), did: (Array.isArray(x.did) ? x.did : []).slice(0, 20).map(function (i) { return gmText(i, 30); }) };
}
function joinedText(p) {
  return !p ? 'Player' : p.cls + ' ' + p.level + ' \u00B7 Health ' + p.hp + '/' + p.max + ' \u00B7 AT ' + num(p.at) + ' \u00B7 DT ' + num(p.dt) + (p.wounds ? ' \u00B7 ' + p.wounds + (p.wounds === 1 ? ' wound' : ' wounds') : '') + (p.on ? '' : ' \u00B7 disconnected');
}
/* Updates what players sent without redrawing the cards, so nothing the GM is typing is lost. */
function renderJoined() {
  document.querySelectorAll('#gmList [data-pid]').forEach(function (n) {
    var f = gmFind(n.dataset.uid);
    if (f) n.textContent = gmSub(f);
  });
  gmTurnText();
  gmChips();
  renderParty();
  var n = Object.keys(SES.players).filter(function (k) { return SES.players[k].on; }).length;
  $('sesGmPlayers').textContent = n ? n + (n === 1 ? ' player' : ' players') + ' connected.' : 'Nobody has joined yet. Give your players the code.';
}
function sesEnd() {
  var path = sesPath();
  if (sesNet) sesNet.set(path, null).catch(function () {});
  sesReset();
  GM.orders = [];
  GM.shop = null;
  GM.hand = null;
  GM.mapOn = GM.mapUid = '';
  GM.scenes.forEach(function (s) { s.shown = false; });
  renderSession();
  gmChanged();
  renderShops();
  renderHands();
  renderNotes();
}

/* ---- player ---- */
function sesInfo() {
  var c = R.chars[SES.cid], d = derivedOf(c), ans = SES.ans.slice(), text = '';
  /* The access rules refuse anything of 1000 characters or more, so the oldest answers go first if it is ever too long. */
  do text = infoText(c, d, ans); while (text.length > 990 && ans.shift());
  return text;
}
function infoText(c, d, ans) {
  return JSON.stringify({ cid: c.id, name: (c.name || 'Unnamed').slice(0, 40), cls: PCLASS_BY_ID[c.pclass] ? PCLASS_BY_ID[c.pclass].name : 'Adventurer', level: c.level || 1, max: d.health,
    hp: Math.max(0, d.health - (c.lost.health || 0)), at: defNow.at, dt: defNow.dt, aware: d.awareness, wounds: c.wounds.length, ans: ans, hits: SES.hits, shot: SES.shot ? [SES.shot.id, SES.shot.n, SES.shot.aim.map(function (f) { return f.uid; }).join(' '), SES.shot.name.slice(0, 40)] : 0,
    ap: c.turn.ap, up: c.turn.up, act: c.turn.active, en: Math.max(0, d.energy - (c.lost.energy || 0)), em: d.energy, fat: c.fatigue || 0, c: condPack(c.conds) || undefined, buys: SES.buys, did: ordersDid() });
}
/* Called after every save, a moment later so a burst of changes sends once. Only the character who joined is sent, while it is open. */
function sesTouched() {
  if (SES.role !== 'player' || !sesNet || SES.state === 'connecting' || C.id !== SES.cid || sesAway) return;
  clearTimeout(sesTimer);
  sesTimer = setTimeout(function () {
    if (SES.role !== 'player' || C.id !== SES.cid) return;
    ordersArrive(); /* any that came while another character was open */
    var text = sesInfo();
    if (text === sesSent) return;
    sesSent = text;
    sesNet.set(sesPath('players/' + SES.uid + '/info'), text).catch(function () { sesSent = ''; });
  }, 250);
}
function sesJoin(code, cid) {
  var run = ++sesRun;
  SES.state = 'connecting';
  renderSession();
  return sesClaim().then(function (yes) { if (!yes) throw new Error('window'); return sesTimeout(openNet().then(function (net) {
    sesNet = net;
    return net.get('sessions/' + code + '/gm');
  })); }).then(function (gm) {
    if (run !== sesRun) return;
    if (!gm) throw new Error(SES.role ? 'ended' : 'nocode');
    SES.uid = sesNet.uid;
    var again = SES.code === code && SES.role === 'player';
    SES.code = code; SES.role = 'player';
    if (!again) { SES.turnKey = SES.okKey = ''; SES.myTurn = false; }
    SES.cid = cid;
    if (C.id !== cid) switchChar(cid);
    sesSave();
    var me = 'players/' + SES.uid;
    /* Runs on joining and each time the connection comes back. */
    sesFollowConnection(function () {
      sesSent = sesInfo();
      sesNet.onDrop(sesPath(me + '/on'), false);
      sesNet.set(sesPath(me + '/info'), sesSent).catch(function () { sesSent = ''; });
      sesNet.set(sesPath(me + '/on'), true).catch(function () {});
    });
    /* The service marks a lost connection as gone a little late, which can land after this device is back. */
    sesWatch(me + '/on', function (v) { if (v === false && SES.state === 'on') sesNet.set(sesPath(me + '/on'), true).catch(function () {}); });
    sesWatch('gm', function (v) { if (!v) { sesLeft('The GM ended the session.'); } });
    sesWatch('fight', sesFight);
    sesWatch('picture', pictureArrives);
    SES.state = 'on';
    renderSession();
  }).catch(function (e) {
    if (run !== sesRun) return;
    if (e.message === 'ended') sesReset(); else SES.state = SES.role ? 'lost' : 'off';
    if (!SES.role) sesFree();
    renderSession();
    showNote('joinMsg', sesError(e));
  });
}
function sesLeft(msg) {
  var mine = SES.myTurn && C.id === SES.cid && C.turn.active;
  sesReset();
  if (mine) toggleTurn();
  renderTurn();
  renderSession();
  showNote('joinMsg', msg || '');
  turnNote(msg || '');
}
function sesLeave() {
  if (sesNet && SES.uid) {
    var me = sesPath('players/' + SES.uid);
    sesNet.noDrop(me + '/on');
    sesNet.set(me, null).catch(function () {});
  }
  sesLeft('');
}
function normFight(text) {
  var d = null;
  try { d = JSON.parse(text); } catch (e) {}
  if (!d || typeof d !== 'object') return null;
  return { active: d.active === true, id: gmInt(d.id, 0, 1e15, 0), round: gmInt(d.round, 0, 9999, 0), now: gmText(d.now, 60), morale: gmInt(d.morale, -MORALE_MAX, MORALE_MAX, 0), spent: d.spent === true,
    list: (Array.isArray(d.list) ? d.list : []).filter(function (f) { return f && typeof f === 'object'; }).slice(0, GM_LIMIT).map(function (f) {
      return { uid: gmText(f.uid, 60), name: gmText(f.name, 40), side: gmText(f.side, 10), down: f.down === true, pid: gmText(f.pid, 80), conds: condUnpack(f.c) };
    }), attacks: (Array.isArray(d.attacks) ? d.attacks : []).slice(0, GM_LIMIT).map(normAttack).filter(Boolean),
    party: normParty(d.party), hand: normShownHand(d.hand), shots: (Array.isArray(d.shots) ? d.shots : []).slice(0, GM_LIMIT).filter(Array.isArray).map(function (s) { return [gmText(s[0], 30), gmText(s[1], AIM_MAX).replace(/[^hmx]/g, 'm')]; }),
    orders: normList(d.orders, 200, normOrder), got: (Array.isArray(d.got) ? d.got : []).slice(0, 40).map(function (i) { return gmText(i, 30); }),
    scene: d.scene && typeof d.scene === 'object' ? { uid: gmText(d.scene.uid, 40), name: gmText(d.scene.name, 60), read: gmText(d.scene.read, 1500) } : null, shop: normVisit(d.shop), map: normMapView(d.map) };
}
/* A shop as a player receives it: rows are [item id, price in Shards, how many are left]. */
function normVisit(d) {
  if (!d || typeof d !== 'object') return null;
  return { at: gmText(d.at, 40), to: gmText(d.to, 80), id: gmText(d.id, 40), name: gmText(d.name, 40), note: gmText(d.note, 400), own: d.own === true, rows: (Array.isArray(d.rows) ? d.rows : []).slice(0, STOCK_MAX).filter(function (r) {
    return Array.isArray(r) && typeof r[0] === 'string' && itemOf(r[0]).id === r[0] && r[0] !== UNKNOWN.id && r[1] > 0;
  }).map(function (r) { return [r[0], gmInt(r[1], 1, 10000000, 1), gmInt(r[2], -1, 999, 0)]; }) };
}
function sesMe() { return SES.role === 'player' && SES.fight && SES.fight.active ? SES.fight.list.find(function (f) { return f.pid === SES.uid; }) : null; }
/* A turn is known by its fight, its round and who is acting. gmKey is the same on the GM's side. */
function sesKey() { return SES.fight.id + ':' + SES.fight.round + ':' + SES.fight.now; }
function gmKey() { return GM.begun + ':' + GM.round + ':' + GM.now; }
/* Something that should not be interrupted is open. */
function sheetOpen() { return Array.prototype.some.call(document.querySelectorAll('.sheet, .pop'), function (s) { return !s.hidden; }); }
function sesFight(text) {
  var was = SES.fight, me, playing = C.id === SES.cid;
  SES.fight = normFight(text);
  me = sesMe();
  /* The fight has just started: bring the Roller up. */
  if (was && !was.active && me) { buzz(60); unlockAudio(); if (!sheetOpen()) goTo('roller'); }
  var mine = !!me && SES.fight.now === me.uid;
  if (SES.myTurn && (!mine || SES.turnKey !== sesKey())) {
    SES.myTurn = false;
    if (playing && C.turn.active) toggleTurn();
  }
  if (mine && SES.turnKey !== sesKey()) {
    SES.turnKey = sesKey();
    if (playing) {
      if (C.turn.active) toggleTurn();
      toggleTurn();
      playLand(); /* renderAlert buzzes */
    }
    SES.myTurn = true; /* last, so ending a leftover turn above does not tell the GM this one is over */
  }
  foesArrive();
  shotsArrive();
  tellFallen(was);
  gmSends();
  handArrives();
  ordersArrive();
  sesSave();
  renderTurn();
  renderSession();
  if (casting) renderCast();
}
/* In a live fight the GM decides whose turn it is, so Start turn is off. */
function sesHoldsTurn() { return !!sesMe() && C.id === SES.cid; }
/* Called when the player ends their turn, to let the GM know. */
function sesTurnEnded() {
  if (!SES.myTurn || !sesHoldsTurn() || SES.fight.now !== sesMe().uid) return;
  SES.okKey = sesKey();
  sesSave();
  renderAlert();
  sesNet.set(sesPath('players/' + SES.uid + '/done'), sesKey()).catch(function () {});
}

/* ---- drawing ---- */
function sesStatus() { return SES.state === 'connecting' ? 'Connecting\u2026' : SES.state === 'lost' ? 'Connection lost. Trying again\u2026' : ''; }
function renderSession() {
  var gm = SES.role === 'gm', player = SES.role === 'player', busy = SES.state === 'connecting';
  /* GM Tools */
  $('sesGmOff').hidden = gm;
  $('sesGmOn').hidden = !gm;
  $('sesGmStart').disabled = busy || player;
  $('sesGmStart').textContent = busy ? 'Connecting\u2026' : 'Start a session';
  if (player) showNote('sesGmMsg', 'This device has joined a session as a player. Leave it first to start your own.');
  else if (/^This device has joined/.test($('sesGmMsg').textContent)) showNote('sesGmMsg', '');
  $('sesGmCode').textContent = SES.code;
  $('sesGmState').textContent = sesStatus();
  if (gm) renderJoined();
  renderAlert();
  renderTurnBar();
  renderConds();
  renderFoe();
  renderDeal();
  /* main menu and the join sheet */
  $('menuJoin').hidden = !hasCharacter() || gm;
  $('menuJoin').textContent = player ? 'Session ' + SES.code : 'Join a session';
  $('joinOff').hidden = player;
  $('joinOn').hidden = !player;
  $('joinGo').disabled = busy;
  $('joinGo').textContent = busy ? 'Connecting\u2026' : 'Join';
  if (player) $('joinAs').textContent = 'You joined ' + SES.code + ' as ' + ((R.chars[SES.cid] || {}).name || 'Unnamed') + '. ' + sesStatus();
  /* the Roller */
  var f = SES.fight, me = sesMe(), away = player && C.id !== SES.cid;
  $('sesBar').hidden = $('sesPanel').hidden = !player;
  if (!player) return;
  /* During a fight the banner says whose turn it is, so this line is only for what else needs saying. */
  $('sesBar').textContent = sesStatus() || (away ? 'You joined as ' + ((R.chars[SES.cid] || {}).name || 'another character') + '. Switch back to play.'
    : !f || !f.active ? 'Waiting for the GM to start a fight.'
    : me && !sesTargets().length ? 'Every enemy is defeated.' : '');
  $('sesBar').hidden = !$('sesBar').textContent;
  $('sesCode').textContent = SES.code;
  $('sesMorale').textContent = f ? 'Party morale ' + (f.morale > 0 ? '+' : '') + num(f.morale) + (f.active && f.spent ? ', spent this round' : '') : '';
  var list = $('sesOrder');
  list.innerHTML = '';
  (f && f.active ? f.list : []).forEach(function (x) {
    var li = el('li', (x.uid === f.now ? 'now' : '') + (x.down ? ' down' : ''), x.name + (x === me ? ' (you)' : ''));
    li.style.setProperty('--tone', 'var(--' + gmTone(x.side) + ')');
    if (x.uid === f.now) li.setAttribute('aria-current', 'true');
    if (x.down) li.appendChild(el('span', null, 'Defeated'));
    else if (x.conds.length) li.appendChild(condBadges(x.conds));
    list.appendChild(li);
  });
  renderMates();
  $('sesNoSeat').hidden = !(f && f.active && !me);
}

/* ---- buttons ---- */
/* The first tap asks, and the second within three seconds does it. */
function twoTaps(id, fn) {
  var b = $(id), text = b.textContent;
  b.addEventListener('click', function () {
    if (b.dataset.armed) { delete b.dataset.armed; b.textContent = text; fn(); return; }
    b.dataset.armed = '1';
    b.textContent = 'Tap again';
    setTimeout(function () { delete b.dataset.armed; b.textContent = text; }, 3000);
  });
}
$('sesGmStart').addEventListener('click', sesStart);
twoTaps('sesGmEnd', sesEnd);
twoTaps('joinLeave', sesLeave);
twoTaps('sesLeaveBtn', sesLeave);
function openJoin() {
  var sel = $('joinWho');
  sel.innerHTML = '';
  R.order.forEach(function (id) {
    if (isPristine(R.chars[id])) return;
    var o = el('option', null, R.chars[id].name || 'Unnamed');
    o.value = id;
    sel.appendChild(o);
  });
  sel.value = isPristine(C) ? sel.options[0].value : C.id;
  showNote('joinMsg', '');
  renderSession();
  $('joinSheet').hidden = $('joinBack').hidden = false;
  $(SES.role ? 'joinDone' : 'joinCode').focus();
}
function closeJoin() { $('joinSheet').hidden = $('joinBack').hidden = true; }
$('menuJoin').addEventListener('click', openJoin);
$('joinDone').addEventListener('click', closeJoin);
$('joinBack').addEventListener('click', closeJoin);
$('joinPlay').addEventListener('click', function () { closeJoin(); if (C.id !== SES.cid && R.chars[SES.cid]) switchChar(SES.cid); goTo('roller'); });
$('joinForm').addEventListener('submit', function (e) {
  e.preventDefault();
  var code = readCode($('joinCode').value);
  if (!code) { showNote('joinMsg', 'A code is a word and four numbers, such as WOLF-4821.'); return; }
  unlockAudio();
  showNote('joinMsg', '');
  sesJoin(code, $('joinWho').value).then(function () { if (SES.role === 'player' && SES.state === 'on' && !$('joinSheet').hidden) { closeJoin(); goTo('roller'); } });
});

/* Goes back into the session this device was in when the app was last open. Called once the characters are loaded. */
function sesResume() {
  var d = null, take = false;
  try { d = JSON.parse(localStorage.getItem(SES_KEY)); } catch (e) {}
  try { take = !!sessionStorage.getItem(TAKE_KEY); sessionStorage.removeItem(TAKE_KEY); } catch (e) {}
  if (!d || typeof d !== 'object' || !readCode(d.code)) { renderSession(); return; }
  sesClaim(take).then(function (yes) {
    if (yes) { sesGoBack(d); return; }
    SES.code = readCode(d.code);
    SES.role = d.role;
    sesAside();
  });
}
function sesGoBack(d) {
  SES.code = readCode(d.code);
  if (d.role === 'player' && R.chars[d.cid]) {
    SES.role = 'player'; SES.cid = d.cid; SES.turnKey = gmText(d.turnKey, 80); SES.okKey = gmText(d.okKey, 80); SES.myTurn = d.myTurn === true;
    SES.foes = (Array.isArray(d.foes) ? d.foes : []).map(normAttack).filter(Boolean);
    SES.seen = (Array.isArray(d.seen) ? d.seen : []).map(String).slice(-SES_SEEN);
    SES.ans = normTriples(d.ans).slice(-SES_KEEP);
    SES.hits = normTriples(d.hits).slice(-SES_KEEP);
    SES.buys = normTriples(d.buys).slice(-BUYS_MAX);
    SES.sceneId = gmText(d.sceneId, 40);
    SES.mapAt = gmText(d.mapAt, 40);
    SES.hands = normList(d.hands, HANDS_KEPT, normShownHand);
    SES.handAt = gmText(d.handAt, 40);
    SES.shopAt = gmText(d.shopAt, 40);
    sesJoin(SES.code, SES.cid);
  } else if (d.role === 'gm') {
    var run = ++sesRun;
    SES.role = 'gm'; SES.state = 'connecting';
    renderSession();
    sesTimeout(openNet().then(function (net) { sesNet = net; SES.uid = net.uid; return net.get(sesPath('gm')); })).then(function (gm) {
      if (run !== sesRun) return;
      if (gm !== SES.uid) { sesReset(); renderSession(); renderGM(); showNote('sesGmMsg', sesError(new Error('ended'))); return; }
      sesHost();
    }).catch(function () { if (run === sesRun) { SES.state = 'lost'; renderSession(); } });
  } else sesReset();
}
/* A lost start, such as opening the app with no signal, is tried again when the signal returns. */
window.addEventListener('online', function () { if (SES.role && SES.state === 'lost' && !sesOffs.length) sesResume(); });
