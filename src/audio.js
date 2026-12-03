/* ===========================================================================
   audio.js - Procedural audio engine (Web Audio API) for a retro horror game
   - No audio files needed (everything is synthesized), except the optional
     Goatman voice which is loaded as a buffer.
   - Call GameAudio.init() from the FIRST user click / keypress (browser rule).
   - All distances/pans are normalized so the game only has to pass numbers.
   =========================================================================== */
const GameAudio = (() => {
  'use strict';

  // ---------- internal state ----------
  let ctx = null, master, ambDuck, ambFilter, reverbSend, white, brown;
  const bus = {};          // sfx, amb, drone, heart, voice
  const buffers = {};      // decoded sample buffers (e.g. goatman voice)
  const state = { threat: 0, breath: false, muted: false, reduced: false, masterVolume: 1 };
  let drone = null, heartTimer = null, ambTimer = null;

  const MASTER_VOL = 0.85;
  const BUS_DEFAULTS = { sfx: 0.9, amb: 0.6, drone: 0.5, heart: 0.9, voice: 1 };
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const now = () => ctx.currentTime;
  const ok = () => !!ctx && ctx.state !== 'closed';
  const running = () => ok() && ctx.state === 'running';

  // ---------- noise / impulse generators ----------
  function makeNoise(kind, secs) {
    const len = Math.floor(ctx.sampleRate * secs);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else d[i] = w;
    }
    return buf;
  }

  function makeImpulse(secs = 2.4, decay = 3) {
    const len = Math.floor(ctx.sampleRate * secs);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  // ---------- small building blocks ----------
  function env(g, t, peak, attack, decay) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  function out(dest, pan) {
    if (!pan || !ctx.createStereoPanner) return dest;
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    p.connect(dest);
    return p;
  }

  function lfo(rate, depth, param) {
    const o = ctx.createOscillator(), d = ctx.createGain();
    o.frequency.value = rate; d.gain.value = depth;
    o.connect(d); d.connect(param); o.start();
    return o;
  }

  // One-shot filtered noise burst (footsteps, clicks, impacts, whooshes...)
  function noiseHit(o) {
    if (!running()) return;
    const t = o.time ?? now();
    const attack = o.attack ?? 0.005, decay = o.decay ?? 0.1;
    const src = ctx.createBufferSource(); src.buffer = white;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 800, t);
    f.Q.value = o.q || 0.7;
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(o.freqEnd, t + attack + decay);
    const g = ctx.createGain();
    env(g, t, o.vol ?? 0.5, attack, decay);
    src.connect(f); f.connect(g); g.connect(out(o.dest || bus.sfx, o.pan));
    const dur = attack + decay + 0.05;
    src.start(t, Math.random() * 1.2, dur);
  }

  // One-shot oscillator (thumps, chirps, stingers...)
  function toneHit(o) {
    if (!running()) return;
    const t = o.time ?? now();
    const attack = o.attack ?? 0.005, decay = o.decay ?? 0.1;
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq || 200, t);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + attack + decay);
    const g = ctx.createGain();
    env(g, t, o.vol ?? 0.3, attack, decay);
    osc.connect(g); g.connect(out(o.dest || bus.sfx, o.pan));
    osc.start(t); osc.stop(t + attack + decay + 0.05);
  }

  // ---------- init ----------
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    white = makeNoise('white', 2);
    brown = makeNoise('brown', 4);

    master = ctx.createGain();
    master.gain.value = state.muted ? 0 : MASTER_VOL * state.masterVolume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);

    // shared "woods" reverb
    const verb = ctx.createConvolver(); verb.buffer = makeImpulse();
    const verbOut = ctx.createGain(); verbOut.gain.value = 0.35;
    verb.connect(verbOut); verbOut.connect(master);
    reverbSend = ctx.createGain(); reverbSend.connect(verb);

    // ambience path: filter (breath-hold muffling) -> duck (silence tricks) -> master
    ambDuck = ctx.createGain(); ambDuck.connect(master);
    ambFilter = ctx.createBiquadFilter();
    ambFilter.type = 'lowpass'; ambFilter.frequency.value = 20000;
    ambFilter.connect(ambDuck);

    // bus: [volume, destination, reverb send]
    const defs = {
      sfx:   [BUS_DEFAULTS.sfx, master,    0.30],
      amb:   [BUS_DEFAULTS.amb, ambFilter, 0.20],
      drone: [BUS_DEFAULTS.drone, ambFilter, 0],
      heart: [BUS_DEFAULTS.heart, master,    0],
      voice: [BUS_DEFAULTS.voice, master,    0.25],
    };
    for (const [name, [vol, dest, send]] of Object.entries(defs)) {
      const g = ctx.createGain(); g.gain.value = vol; g.connect(dest);
      if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(reverbSend); }
      bus[name] = g;
    }

    startAmbience();
    heartLoop();
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend(); else ctx.resume();
    });
  }

  // ---------- ambience: wind + tension drone + random night events ----------
  function startAmbience() {
    // wind: brown noise through a band-pass whose center and level drift slowly
    const src = ctx.createBufferSource(); src.buffer = brown; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.value = 0.6;
    lfo(0.09, 260, bp.frequency);
    lfo(0.05, 0.3, g.gain);
    src.connect(bp); bp.connect(g); g.connect(bus.amb); src.start();

    // tension drone: two detuned saws (beating) + a tritone sine, opens up with threat
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140; lp.Q.value = 2;
    const dg = ctx.createGain(); dg.gain.value = 0.02;
    [['sawtooth', 55], ['sawtooth', 58.27], ['sine', 77.78]].forEach(([type, f]) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
      o.connect(lp); o.start();
    });
    lp.connect(dg); dg.connect(bus.drone);
    drone = { gain: dg, lp };

    scheduleAmbientEvent();
  }

  function scheduleAmbientEvent() {
    const wait = rand(1200, 5000) * (state.threat > 0.5 ? 1.8 : 1);
    ambTimer = setTimeout(() => {
      if (running()) {
        // crickets go SILENT when danger is near - silence is scarier than noise
        if (state.threat < 0.5 && Math.random() < 0.7) cricketChirp();
        else if (Math.random() < 0.5) branchSnap(rand(-1, 1), rand(0.1, 0.4));
        else creak(rand(-1, 1), rand(0.2, 0.4));
      }
      scheduleAmbientEvent();
    }, wait);
  }

  function cricketChirp() {
    const t = now(), pan = rand(-0.9, 0.9), base = rand(4000, 4700);
    const n = Math.floor(rand(3, 6));
    for (let i = 0; i < n; i++) {
      toneHit({ time: t + i * 0.07, type: 'sine', freq: base, vol: 0.05,
                attack: 0.005, decay: 0.035, dest: bus.amb, pan });
    }
  }

  function branchSnap(pan = 0, vol = 0.25) {
    if (!running()) return;
    noiseHit({ type: 'highpass', freq: 1800, vol, attack: 0.001, decay: 0.04, dest: bus.amb, pan });
    noiseHit({ time: now() + 0.03, type: 'lowpass', freq: 900, vol: vol * 0.6, decay: 0.08, dest: bus.amb, pan });
  }

  function creak(pan = 0, vol = 0.4) {
    if (!running()) return;
    const t = now(), d = rand(0.35, 0.8), f0 = rand(120, 220);
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f0 * rand(0.6, 1.5), t + d);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rand(500, 900); bp.Q.value = 6;
    const g = ctx.createGain(); env(g, t, vol * 0.35, 0.05, d);
    o.connect(bp); bp.connect(g); g.connect(out(bus.sfx, pan));
    o.start(t); o.stop(t + d + 0.1);
  }

  // ---------- threat (0..1): drives drone + heartbeat ----------
  function setThreat(t) {
    state.threat = clamp(t);
    if (!ok() || !drone) return;
    const tt = now();
    drone.gain.gain.setTargetAtTime(0.02 + 0.5 * Math.pow(state.threat, 1.5), tt, 0.6);
    drone.lp.frequency.setTargetAtTime(140 + 600 * state.threat, tt, 0.6);
  }

  function heartLoop() {
    const th = state.threat;
    if (running() && (th > 0.12 || state.breath)) {
      const v = 0.25 + 0.75 * Math.max(th, state.breath ? 0.5 : 0);
      thump(now(), v);
      thump(now() + 0.14 + 0.06 * (1 - th), v * 0.7);   // "lub-DUB"
    }
    const bpm = 58 + 100 * th + (state.breath ? 15 : 0);
    heartTimer = setTimeout(heartLoop, 60000 / bpm);
  }

  function thump(t, v) {
    toneHit({ time: t, type: 'sine', freq: 78, freqEnd: 38, vol: 0.9 * v,
              attack: 0.008, decay: 0.16, dest: bus.heart });
  }

  // ---------- hold breath (SPACE) ----------
  function holdBreath(on) {
    if (!ok() || state.breath === !!on) return;
    state.breath = !!on;
    const t = now();
    ambFilter.frequency.setTargetAtTime(on ? 450 : 20000, t, on ? 0.15 : 0.4);   // world gets muffled
    if (on) noiseHit({ type: 'bandpass', freq: 900, freqEnd: 2200, q: 0.6, vol: 0.2, attack: 0.18, decay: 0.1 });
    else    noiseHit({ type: 'bandpass', freq: 1400, q: 0.6, vol: 0.35, attack: 0.12, decay: 0.7 }); // gasp
  }

  // ---------- footsteps ----------
  const SURFACES = {
    grass:  { type: 'lowpass',  freq: 700,  decay: 0.10, vol: 0.45 },
    gravel: { type: 'bandpass', freq: 2800, decay: 0.14, vol: 0.55, double: true },
    wood:   { type: 'lowpass',  freq: 450,  decay: 0.12, vol: 0.60, thump: 95 },
    bridge: { type: 'lowpass',  freq: 380,  decay: 0.16, vol: 0.70, thump: 70, creak: 0.25 },
    water:  { type: 'bandpass', freq: 1200, decay: 0.20, vol: 0.50, double: true },
  };
  const MODES = { sneak: 0.25, walk: 0.55, run: 1 };

  // surface: grass|gravel|wood|bridge|water   mode: sneak|walk|run
  // pan: -1..1   gain: 0..1 (use for other characters' footsteps at distance)
  function footstep(surface = 'grass', mode = 'walk', pan = 0, gain = 1) {
    if (!running()) return;
    const s = SURFACES[surface] || SURFACES.grass;
    const v = s.vol * (MODES[mode] ?? 0.55) * gain * rand(0.85, 1.1);
    const f = s.freq * rand(0.85, 1.2) * (mode === 'run' ? 1.3 : mode === 'sneak' ? 0.7 : 1);
    const decay = s.decay * (mode === 'sneak' ? 0.7 : 1);
    noiseHit({ type: s.type, freq: f, q: s.type === 'bandpass' ? 1.2 : 0.7, vol: v, attack: 0.004, decay, pan });
    if (s.double) noiseHit({ time: now() + 0.045, type: s.type, freq: f * 1.2, vol: v * 0.6, decay: decay * 0.7, pan });
    if (s.thump) toneHit({ type: 'sine', freq: s.thump * rand(0.9, 1.1), freqEnd: s.thump * 0.5, vol: v * 0.8, decay: 0.15, pan });
    if (s.creak && Math.random() < s.creak * (mode === 'sneak' ? 0.5 : 1)) creak(pan, v);
  }

  // ---------- other SFX ----------
  function flashlight(on) {
    noiseHit({ type: 'highpass', freq: 2500, vol: 0.35, attack: 0.001, decay: 0.015 });
    noiseHit({ time: now() + 0.035, type: 'highpass', freq: on ? 3500 : 2000, vol: 0.25, attack: 0.001, decay: 0.02 });
    toneHit({ type: 'square', freq: on ? 1400 : 900, vol: 0.04, decay: 0.02 });
  }

  function rustle(vol = 0.3, len = 0.35) {          // paper / cloth / pickup / journal
    noiseHit({ type: 'bandpass', freq: 3500, q: 0.5, vol, attack: 0.03, decay: len });
    noiseHit({ time: now() + 0.12, type: 'bandpass', freq: 2500, q: 0.5, vol: vol * 0.7, attack: 0.02, decay: len * 0.8 });
  }

  function hide() {                                  // slip into a hiding spot
    rustle(0.3, 0.3);
    toneHit({ time: now() + 0.15, type: 'sine', freq: 90, freqEnd: 45, vol: 0.5, decay: 0.2 });
  }

  function rockThrow(pan = 0) {
    noiseHit({ type: 'bandpass', freq: 600, freqEnd: 2400, q: 1, vol: 0.25, attack: 0.05, decay: 0.15, pan });
  }

  // call this when the rock lands (delay it ~ flight time in the game)
  function rockImpact(surface = 'grass', pan = 0, gain = 1) {
    const hard = surface === 'wood' || surface === 'bridge' || surface === 'gravel';
    noiseHit({ type: 'bandpass', freq: hard ? 2200 : 900, q: 1.5, vol: 0.7 * gain, decay: 0.08, pan });
    toneHit({ type: 'sine', freq: hard ? 420 : 160, freqEnd: 90, vol: 0.5 * gain, decay: 0.12, pan });
  }

  function swell(len = 3) {                          // chapter start / ominous rise
    noiseHit({ type: 'bandpass', freq: 300, freqEnd: 1500, q: 0.8, vol: 0.3, attack: len * 0.8, decay: len * 0.2 });
    toneHit({ type: 'sawtooth', freq: 55, freqEnd: 110, vol: 0.15, attack: len * 0.8, decay: len * 0.2 });
  }

  // ---------- jump scare ----------
  function duck(level = 0.1, time = 0.05) {
    if (ok()) ambDuck.gain.setTargetAtTime(level, now(), time / 3);
  }
  function unduck(time = 1) {
    if (ok()) ambDuck.gain.setTargetAtTime(1, now(), time / 3);
  }

  // power: 0..1+. Honors the "Reduced scares" setting automatically.
  function jumpScare(power = 1) {
    if (!running()) return;
    const k = (state.reduced ? 0.35 : 1) * power, t = now() + 0.04;
    duck(0, 0.02);                                   // a frame of dead silence first
    setTimeout(() => unduck(1.5), 150);
    noiseHit({ time: t, type: 'bandpass', freq: 5000, freqEnd: 300, q: 0.8, vol: 0.9 * k, attack: 0.005, decay: 0.9 });
    [233.08, 246.94, 261.63, 277.18, 311.13].forEach((f, i) => {
      toneHit({ time: t, type: 'sawtooth', freq: f * (i % 2 ? 1 : 2), freqEnd: f * 0.97,
                vol: 0.18 * k, attack: 0.01, decay: 1.2 });
    });
    toneHit({ time: t, type: 'sine', freq: 60, freqEnd: 30, vol: 0.9 * k, decay: 0.8 });
  }

  // Hơi thở ướt sát mic: luồng khí hít vào + nước nhầy trong họng + tiếng rít dưới cổ.
  // close: 0..1 — càng gần thì càng to và càng nhiều nước.
  function wetBreath(close = 0.5) {
    if (!running()) return;
    const k = (state.reduced ? 0.4 : 1) * (0.45 + close * 0.65), t = now() + 0.01;
    noiseHit({ time: t, type: 'bandpass', freq: 240, freqEnd: 880, q: 1.1, vol: 0.30 * k, attack: 0.22, decay: 0.36 });
    noiseHit({ time: t + 0.05, type: 'bandpass', freq: 1450, freqEnd: 680, q: 6, vol: 0.17 * k, attack: 0.10, decay: 0.30 });
    noiseHit({ time: t + 0.21, type: 'bandpass', freq: 2300, q: 9, vol: 0.06 * k, attack: 0.02, decay: 0.18 });
    toneHit({ time: t, type: 'sine', freq: 76, freqEnd: 56, vol: 0.11 * k, attack: 0.18, decay: 0.48 });
  }

  /* tiếng gào tổng hợp: màng rung thấp + họng rách + tiếng rít kim loại ở trên */
  function roar(power = 1) {
    if (!running()) return;
    const k = (state.reduced ? 0.35 : 1) * power, t = now() + 0.01;
    const base = 88 + Math.random() * 26;
    noiseHit({ time: t, type: 'bandpass', freq: 700 + Math.random() * 500, freqEnd: 160, q: 0.9, vol: 0.32 * k, attack: 0.04, decay: 0.8 });
    toneHit({ time: t, type: 'sawtooth', freq: base, freqEnd: base * 0.55, vol: 0.24 * k, attack: 0.03, decay: 0.9 });
    toneHit({ time: t + 0.03, type: 'sawtooth', freq: base * 1.51, freqEnd: base * 0.82, vol: 0.16 * k, attack: 0.03, decay: 0.75 });
    toneHit({ time: t + 0.06, type: 'square', freq: base * 2.7, freqEnd: base * 1.9, vol: 0.05 * k, attack: 0.02, decay: 0.5 });
    toneHit({ time: t, type: 'sine', freq: 46, freqEnd: 28, vol: 0.38 * k, attack: 0.02, decay: 1.0 });
  }

  // ---------- samples (Goatman voice etc.) ----------
  // src can be a URL or a data: URI. NOTE: fetch() of a local file does NOT work
  // when the page is opened via file://, so for the offline single-HTML build,
  // embed the mp3 as a base64 data: URI (build.sh can do this).
  async function loadBuffer(name, src) {
    if (!ctx) return false;
    try {
      let data;
      if (src.startsWith('data:')) {
        const bin = atob(src.split(',')[1]);
        const u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        data = u.buffer;
      } else {
        data = await (await fetch(src)).arrayBuffer();
      }
      buffers[name] = await ctx.decodeAudioData(data);
      return true;
    } catch (e) {
      console.warn('[GameAudio] could not load', name, e);
      return false;
    }
  }

  // distance: 0 = right next to you, ~1 = far side of the screen, 3+ = very far.
  // Returns a handle: handle.update({pan, distance}) every frame, handle.stop().
  function playPositional(name, { pan = 0, distance = 0, volume = 1, loop = false, rate = 1 } = {}) {
    const b = buffers[name];
    if (!running() || !b) return null;
    const src = ctx.createBufferSource(); src.buffer = b; src.loop = loop;
    src.playbackRate.value = clamp(rate, .5, 1.8);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    const g = ctx.createGain();
    const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    src.connect(lp); lp.connect(g);
    if (pn) { g.connect(pn); pn.connect(bus.voice); } else g.connect(bus.voice);

    const update = (o = {}) => {
      const d = o.distance ?? distance, p = o.pan ?? pan, t = now();
      g.gain.setTargetAtTime(volume / (1 + d * 0.9), t, 0.05);                    // quieter when far
      lp.frequency.setTargetAtTime(Math.max(500, 16000 / (1 + d * 2.5)), t, 0.05); // duller when far
      if (pn) pn.pan.setTargetAtTime(clamp(p, -1, 1), t, 0.05);
    };
    update();
    src.start();
    return { update, stop() { try { src.stop(); } catch (e) { /* already stopped */ } }, source: src };
  }

  // Helper: turn world offsets (dx, dy from player) into pan/distance/gain.
  // maxDist = distance (in world units) at which things are considered "far".
  function spatial(dx, dy, maxDist = 600) {
    const dist = Math.hypot(dx, dy);
    return {
      pan: clamp(dx / (maxDist * 0.6), -1, 1),
      distance: dist / maxDist * 1.5,
      gain: clamp(1 - dist / maxDist),
    };
  }

  // ---------- settings ----------
  function setMuted(m) {
    state.muted = !!m;
    if (ctx) master.gain.setTargetAtTime(state.muted ? 0 : MASTER_VOL * state.masterVolume, now(), 0.05);
  }
  function toggleMute() { setMuted(!state.muted); return state.muted; }
  function setMasterVolume(v) {
    state.masterVolume = clamp(v);
    if (ctx) master.gain.setTargetAtTime(state.muted ? 0 : MASTER_VOL * state.masterVolume, now(), 0.05);
  }
  function setVolume(busName, v) {                   // Scale a bus relative to its original level.
    if (ctx && bus[busName] && Object.prototype.hasOwnProperty.call(BUS_DEFAULTS, busName)) {
      bus[busName].gain.setTargetAtTime(BUS_DEFAULTS[busName] * clamp(v), now(), 0.05);
    }
  }
  function setReducedScares(b) { state.reduced = !!b; }
  function pause()  { if (ctx) return ctx.suspend(); }      // ESC pause menu
  function resume() { if (ctx) return ctx.resume(); }

  return {
    init, setThreat, holdBreath, footstep, flashlight, rustle, hide,
    rockThrow, rockImpact, swell, jumpScare, wetBreath, duck, unduck, creak, branchSnap, roar,
    loadBuffer, playPositional, spatial,
    setMuted, toggleMute, setMasterVolume, setVolume, setReducedScares, pause, resume,
    get threat() { return state.threat; },
  };
})();
