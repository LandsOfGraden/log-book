/* Dice sounds. */

/* ---- clink sound, synthesized so no audio file is needed ---- */
var audioCtx = null, noiseBuf = null, soundOn = true;

function unlockAudio() {
  if (!soundOn) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) {
      audioCtx = new AC();
      noiseBuf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.15), audioCtx.sampleRate);
      var ch = noiseBuf.getChannelData(0);
      for (var n = 0; n < ch.length; n++) ch[n] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {}
}

function clinkOnce(delay, f) {
  var t0 = audioCtx.currentTime + delay;
  [[1, 1], [2.76, 0.55], [5.4, 0.3]].forEach(function (p) {
    var o = audioCtx.createOscillator(), g = audioCtx.createGain(), dur = 0.6 / p[0];
    o.type = 'sine';
    o.frequency.value = f * p[0];
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.16 * p[1], t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  });
}

/* One clink per matching group; two pair gives two clinks at slightly different pitches. */
function playClink(groups) {
  if (!soundOn || !audioCtx) return;
  try {
    for (var i = 0; i < groups; i++) clinkOnce(i * 0.14, 1760 * (1 + i * 0.26));
  } catch (e) {}
}

/* ---- dice sounds: a filtered noise burst is one "click" ---- */
function noiseBurst(delay, dur, freq, q, vol, type) {
  var t0 = audioCtx.currentTime + delay;
  var src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
  src.buffer = noiseBuf;
  f.type = type || 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(audioCtx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

/* Rattle while the dice tumble: clicks that thin out toward the end. */
function playRattle(seconds) {
  if (!soundOn || !audioCtx || !noiseBuf) return;
  try {
    var t = 0;
    while (t < seconds) {
      noiseBurst(t, 0.03, 1800 + Math.random() * 2600, 4, 0.1 + Math.random() * 0.08);
      t += 0.04 + Math.random() * 0.05 + t * 0.08;
    }
  } catch (e) {}
}

/* A low knock as each die settles. */
function playLand() {
  if (!soundOn || !audioCtx || !noiseBuf) return;
  try {
    noiseBurst(0, 0.07, 900, 1.5, 0.25, 'lowpass');
    var t0 = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(190, t0);
    o.frequency.exponentialRampToValueAtTime(90, t0 + 0.08);
    g.gain.setValueAtTime(0.22, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + 0.12);
  } catch (e) {}
}
