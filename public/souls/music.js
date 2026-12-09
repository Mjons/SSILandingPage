// The music of the substrate. Nothing is recorded: every note is made in
// the browser with Web Audio, from the same numbers the map is drawn from.
//
// The whole hums low and wide, with a bell now and then. A cluster is in
// the key of its pigment and moves the way its form does: a spiral climbs,
// a ring repeats, filaments are thin and high. A soul has a tune of nine
// notes, one for each lit day, taken from its number. While it is sealed
// the tune is heard as through a wall, its notes loose and out of order.
// Breaking the seal opens it all at once, and then the tune is played whole.
// Opening a day rings that day's note.
//
// The page tells it where the eye is (ssiMusic.follow) and what happens
// (ignite, moment, travel, fill). Browsers only let sound start after a
// click or a key, so it waits for the first one. The choice to have it off
// is kept on this device.

(() => {
  const STORE = "ssi.souls.sound";
  const query = new URLSearchParams(location.search);
  // Never while a video of the tour is being rendered, or for the card.
  const silent = query.get("tour") === "render" || query.has("card") || !(window.AudioContext || window.webkitAudioContext);

  // ── Keys ────────────────────────────────────────────────────────────
  const IONIAN = [0, 2, 4, 5, 7, 9, 11];
  const DORIAN = [0, 2, 3, 5, 7, 9, 10];
  const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
  const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
  const MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10];
  // One for each pigment, in the order the page lists them: viridian,
  // ultramarine, violet, ochre, vermilion, rose, teal, bone.
  const KEYS = [
    [2, DORIAN],
    [10, LYDIAN],
    [4, AEOLIAN],
    [5, IONIAN],
    [9, MIXOLYDIAN],
    [8, IONIAN],
    [11, DORIAN],
    [0, IONIAN],
  ];
  const WHOLE_KEY = [2, LYDIAN];
  // Chords move through these steps of the key, one every dozen seconds.
  const PROGRESSIONS = [
    [0, 5, 3, 4],
    [0, 3, 0, 4],
    [0, 2, 5, 3],
    [0, 4, 5, 3],
    [0, 5, 1, 4],
    [0, 3, 5, 4],
  ];

  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  function seeded(n) {
    let a = n >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // A place to be: the whole, a cluster or a soul. It knows its key and
  // how to make its next phrase.
  function keyed([root, mode], seed) {
    const r = seeded(seed);
    const base = 60 + (root > 6 ? root - 12 : root);
    return {
      base,
      mode,
      // A step of the key, any number of octaves up or down, as a pitch.
      note: (deg, oct = 0) => {
        const len = mode.length;
        const o = Math.floor(deg / len);
        return base + 12 * (o + oct) + mode[((deg % len) + len) % len];
      },
      progression: PROGRESSIONS[Math.floor(r() * PROGRESSIONS.length)],
      r,
    };
  }

  // ── State ───────────────────────────────────────────────────────────
  let wanted = true;
  try {
    wanted = localStorage.getItem(STORE) !== "off";
  } catch {
    // Storage is switched off; sound is on until it is turned off here.
  }
  let ctx = null;
  let master, tone, voices, padBus, droneGain, drones = [], wet;
  let place = { kind: "whole", key: keyed(WHOLE_KEY, 7) };
  let fill = 0; // how far the slider has been moved toward every soul lit
  let chordAt = 0, chordStep = 0, chord = 0; // the pad
  let phraseAt = 0, phraseCount = 0; // the tune
  const pads = new Set(); // pad voices still sounding: { gain, end }
  let timer = 0;
  let last = ""; // what the page last said, so the same thing is not redone

  // ── Sound ───────────────────────────────────────────────────────────
  // A room for it all to ring in: six seconds of fading noise.
  function room() {
    const length = Math.round(ctx.sampleRate * 6);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.2) * Math.exp(-t * 2.5);
      }
    }
    const verb = ctx.createConvolver();
    verb.buffer = impulse;
    return verb;
  }

  let noise = null;
  function noiseBuffer() {
    if (noise) return noise;
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noise;
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    const squeeze = ctx.createDynamicsCompressor();
    squeeze.threshold.value = -20;
    squeeze.knee.value = 12;
    squeeze.ratio.value = 3;
    squeeze.attack.value = 0.02;
    squeeze.release.value = 0.4;
    squeeze.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(squeeze);

    // Everything passes one filter, so a sealed soul can be heard as
    // through a wall, then dry into the room and wet out of it.
    tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 4000;
    tone.Q.value = 0.4;
    const dry = ctx.createGain();
    dry.gain.value = 0.5;
    const verb = room();
    wet = ctx.createGain();
    wet.gain.value = 0.85;
    tone.connect(dry).connect(master);
    tone.connect(verb).connect(wet).connect(master);

    voices = ctx.createGain();
    voices.gain.value = 1;
    voices.connect(tone);

    // The pad is soft at the top, whatever the filter is doing.
    padBus = ctx.createBiquadFilter();
    padBus.type = "lowpass";
    padBus.frequency.value = 1100;
    padBus.Q.value = 0.3;
    padBus.connect(tone);

    // The drone: the root and its fifth, very low, breathing slowly.
    droneGain = ctx.createGain();
    droneGain.gain.value = 0.05;
    droneGain.connect(tone);
    const breath = ctx.createOscillator();
    breath.frequency.value = 0.045;
    const depth = ctx.createGain();
    depth.gain.value = 0.02;
    breath.connect(depth).connect(droneGain.gain);
    breath.start();
    for (const [shift, type, level] of [[-24, "sine", 0.9], [-17, "sine", 0.45], [-12, "triangle", 0.12]]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(droneGain);
      osc.start();
      drones.push({ osc, shift });
    }
  }

  // A struck note. Three kinds: glass rings long with partials that are
  // not quite in tune, celesta is bright and clean, felt is soft.
  const TIMBRES = {
    glass: { partials: [[1, 1], [2.76, 0.22], [5.4, 0.07], [1.003, 0.35]], attack: 0.006, ring: 1 },
    celesta: { partials: [[1, 1], [2, 0.32], [3, 0.1], [4, 0.05], [0.998, 0.3]], attack: 0.004, ring: 0.7 },
    felt: { partials: [[1, 1], [2, 0.18], [3, 0.04], [1.002, 0.4]], attack: 0.025, ring: 0.85 },
  };
  function strike(t, midi, vel, { timbre = "glass", len = 4, detune = 0, pan = rand(-0.4, 0.4) } = {}) {
    const kind = TIMBRES[timbre];
    const f = hz(midi) * Math.pow(2, detune / 1200);
    const out = ctx.createGain();
    const side = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (side) {
      side.pan.value = pan;
      out.connect(side).connect(voices);
    } else out.connect(voices);
    let end = t;
    for (const [ratio, amp] of kind.partials) {
      if (f * ratio > 12000) continue;
      // Higher partials die sooner, as they do in a bell.
      const decay = (len * kind.ring) / Math.sqrt(ratio);
      const osc = ctx.createOscillator();
      osc.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel * amp, t + kind.attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + kind.attack + decay);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + kind.attack + decay + 0.05);
      end = Math.max(end, t + kind.attack + decay + 0.05);
    }
    // Take it apart once it is silent.
    setTimeout(() => out.disconnect(), (end - ctx.currentTime + 0.5) * 1000);
  }

  // A held chord, swelling in and out.
  function pad(t, midis, dur, level = 0.032) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level * (1 + 0.5 * fill), t + 3.5);
    gain.gain.setValueAtTime(level * (1 + 0.5 * fill), t + dur);
    gain.gain.linearRampToValueAtTime(0, t + dur + 5);
    gain.connect(padBus);
    const end = t + dur + 5.1;
    for (const midi of midis)
      for (const cents of [-6, 5]) {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = hz(midi);
        osc.detune.value = cents;
        osc.connect(gain);
        osc.start(t);
        osc.stop(end);
      }
    const voice = { gain, end };
    pads.add(voice);
    setTimeout(() => {
      pads.delete(voice);
      gain.disconnect();
    }, (end - ctx.currentTime + 0.5) * 1000);
  }
  // Let every held chord go, as when the eye moves to another place.
  function releasePads() {
    const t = ctx.currentTime;
    for (const voice of pads) {
      voice.gain.gain.cancelScheduledValues(t);
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, t);
      voice.gain.gain.linearRampToValueAtTime(0, t + 2.5);
    }
  }

  // A breath of noise that rises and falls, as when flying in or out.
  function rush(t, length, peak = 0.05, from = 180, to = 2400) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.2;
    band.frequency.setValueAtTime(from, t);
    band.frequency.exponentialRampToValueAtTime(to, t + length * 0.7);
    band.frequency.exponentialRampToValueAtTime(from * 1.5, t + length);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + length * 0.6);
    g.gain.linearRampToValueAtTime(0, t + length);
    src.connect(band).connect(g).connect(wet);
    src.start(t);
    src.stop(t + length + 0.1);
    setTimeout(() => g.disconnect(), (t + length - ctx.currentTime + 0.5) * 1000);
  }

  // ── Where the eye is ────────────────────────────────────────────────
  function toneFor(p) {
    if (p.kind === "soul") return p.lit ? 6500 : 620;
    return p.kind === "cluster" ? 5200 : 3200;
  }

  function settle(next) {
    place = next;
    if (!ctx) return;
    const t = ctx.currentTime;
    tone.frequency.cancelScheduledValues(t);
    tone.frequency.setTargetAtTime(toneFor(place), t, 1.2);
    // The drone slides into the new key.
    for (const d of drones) d.osc.frequency.setTargetAtTime(hz(place.key.base + d.shift), t, 2.2);
    releasePads();
    chordAt = t + 0.6;
    chordStep = 0;
    phraseAt = Math.max(phraseAt, t + rand(1.8, 3.2));
    phraseCount = 0;
  }

  // The nine notes of a soul's tune, from its number: a walk through its
  // key that comes to rest on a note of the home chord.
  function tuneOf(n, key) {
    const r = seeded(n * 2654435761);
    let deg = [0, 2, 4][Math.floor(r() * 3)];
    const steps = [-2, -1, -1, 1, 1, 2, 2, 3, -3, 4];
    const notes = [];
    for (let k = 0; k < 9; k++) {
      if (k === 8) deg = [0, 2, 4, 7][Math.floor(r() * 4)];
      notes.push({ midi: key.note(deg), len: [0.55, 0.55, 0.8, 0.8, 1.1, 1.6][Math.floor(r() * 6)] });
      deg = Math.max(-3, Math.min(10, deg + steps[Math.floor(r() * steps.length)]));
    }
    notes[8].len = 2.4;
    return notes;
  }

  // ── What each place plays ───────────────────────────────────────────
  // Each returns how long until its next phrase.
  const chordTones = (key, oct = 0) => [0, 2, 4, 6].map((d) => key.note(chord + d, oct));

  function playWhole(t) {
    const key = place.key;
    if (Math.random() < 0.55) strike(t, key.note(pick([0, 4]), -1), 0.16, { timbre: "felt", len: 7 });
    else strike(t, key.note(pick([0, 1, 2, 4, 5]), 1), 0.07, { timbre: "glass", len: 6 });
    if (Math.random() < 0.25 + 0.4 * fill) strike(t + rand(1.2, 2.4), key.note(pick([2, 4, 6]), 1), 0.05, { timbre: "glass", len: 5 });
    return rand(5, 11) * (1 - 0.45 * fill);
  }

  const FORMS = [
    // A broken shell: a few notes, then a long quiet.
    (t, key) => {
      let at = t;
      for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++) {
        strike(at, key.note(Math.floor(rand(0, 10))), rand(0.09, 0.15), { timbre: place.timbre, len: 4 });
        at += rand(0.35, 1.2);
      }
      return at - t + rand(4, 9);
    },
    // A spiral: the chord climbed, note over note.
    (t, key) => {
      const tones = [...chordTones(key, -1), ...chordTones(key)];
      const n = 5 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) strike(t + i * 0.3, tones[i % tones.length], 0.08 + 0.012 * i, { timbre: place.timbre, len: 3.5, pan: -0.5 + i / n });
      return n * 0.3 + rand(6, 10);
    },
    // A ring: the same figure, round and round, a little changed each time.
    (t, key) => {
      const figure = place.figure;
      if (phraseCount % 3 === 2) {
        const k = Math.floor(Math.random() * figure.length);
        figure[k] = { ...figure[k], deg: figure[k].deg + pick([-1, 1]) };
      }
      let at = t;
      for (const f of figure) {
        strike(at, key.note(f.deg), 0.11, { timbre: place.timbre, len: 3 });
        at += f.len;
      }
      return at - t + rand(2.5, 4.5);
    },
    // Filaments: one thin high note, sometimes with its fifth.
    (t, key) => {
      const deg = Math.floor(rand(0, 7));
      strike(t, key.note(deg, 1), 0.06, { timbre: "glass", len: 6 });
      if (Math.random() < 0.3) strike(t + 0.9, key.note(deg + 4, 1), 0.04, { timbre: "glass", len: 6 });
      return rand(2.5, 6);
    },
    // A cloud: a soft chord, rolled.
    (t, key) => {
      const tones = chordTones(key).slice(0, 3 + Math.floor(Math.random() * 2));
      tones.forEach((m, i) => strike(t + i * 0.07, m, 0.07, { timbre: "felt", len: 6 }));
      return rand(5, 9);
    },
    // A ribbon: a line that steps up and down the key.
    (t, key) => {
      let deg = chord + pick([0, 2, 4]);
      let at = t;
      const n = 4 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        strike(at, key.note(deg), 0.1, { timbre: place.timbre, len: 3.5 });
        at += rand(0.45, 0.75);
        deg += pick([-1, -1, 1, 1, 2, -2]);
      }
      return at - t + rand(4, 8);
    },
  ];

  function playSoul(t) {
    const tune = place.tune;
    if (!place.lit) {
      // Sealed: a loose note at a time, out of order, a little out of tune.
      const k = Math.floor(Math.random() * 9);
      strike(t, tune[k].midi, 0.11, { timbre: "felt", len: 5, detune: rand(-22, 22) });
      return rand(2.6, 6);
    }
    // Lit: the whole tune, then some of it, then the whole again.
    if (phraseCount % 2 === 0) {
      let at = t;
      tune.forEach((note, k) => {
        strike(at, note.midi, k === 8 ? 0.15 : 0.12, { timbre: "celesta", len: 4, pan: -0.4 + k * 0.1 });
        at += note.len;
      });
      return at - t + rand(7, 11);
    }
    const from = Math.floor(Math.random() * 6);
    let at = t;
    for (let k = from; k < from + 3; k++) {
      strike(at, tune[k].midi + 12, 0.06, { timbre: "glass", len: 5 });
      at += tune[k].len * 1.4;
    }
    return at - t + rand(6, 10);
  }

  // Starts the next held chord and says how long it lasts.
  function nextChord(t) {
    const key = place.key;
    let dur;
    if (place.kind === "whole") {
      chord = chordStep % 3 === 2 ? 3 : 0;
      dur = rand(15, 20);
      pad(t, [key.note(chord, -1), key.note(chord + 4, -1), key.note(chord + 8, -1)], dur, 0.026);
    } else if (place.kind === "soul" && !place.lit) {
      // Sealed: one chord with nothing settled in it, held.
      chord = 0;
      dur = 16;
      pad(t, [key.note(0, -1), key.note(3, -1), key.note(4, -1), key.note(8, -1)], dur, 0.03);
    } else {
      chord = key.progression[chordStep % key.progression.length];
      dur = rand(11, 15);
      pad(t, [0, 2, 4, 6].map((d) => key.note(chord + d, -1)), dur);
    }
    chordStep++;
    return dur;
  }

  // Look a little ahead and make whatever falls in that time.
  function tick() {
    if (!ctx || ctx.state !== "running") return;
    const ahead = ctx.currentTime + 0.4;
    if (chordAt < ahead) chordAt = Math.max(chordAt, ctx.currentTime) + nextChord(Math.max(chordAt, ctx.currentTime));
    if (phraseAt < ahead) {
      const t = Math.max(phraseAt, ctx.currentTime + 0.02);
      const gap = place.kind === "whole" ? playWhole(t) : place.kind === "soul" ? playSoul(t) : FORMS[place.form](t, place.key);
      phraseAt = t + gap * (place.kind === "cluster" ? 1 - 0.35 * fill : 1);
      phraseCount++;
    }
  }

  // ── On and off ──────────────────────────────────────────────────────
  const button = document.getElementById("sound");
  function show() {
    if (!button) return;
    button.setAttribute("aria-pressed", String(wanted));
    button.classList.toggle("is-on", wanted && !!ctx && ctx.state === "running");
    button.title = wanted ? "Music on" : "Music off";
  }

  function start() {
    if (silent || !wanted) return;
    if (!ctx) {
      build();
      settle(place);
      phraseAt = ctx.currentTime + 1.5;
      chordAt = ctx.currentTime + 0.2;
      ctx.addEventListener?.("statechange", show);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(1.3, t + 6);
    if (!timer) timer = setInterval(tick, 120);
    show();
  }

  function stop() {
    if (!ctx) return show();
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(0, t + 0.8);
    clearInterval(timer);
    timer = 0;
    setTimeout(() => !wanted && ctx.suspend().catch(() => {}), 1000);
    show();
  }

  function toggle() {
    wanted = !wanted;
    try {
      localStorage.setItem(STORE, wanted ? "on" : "off");
    } catch {
      // Not kept; it holds until the page closes.
    }
    if (wanted) start();
    else stop();
  }

  if (silent) {
    if (button) button.hidden = true;
  } else {
    button?.addEventListener("click", toggle);
    // The first click, tap or key anywhere else starts it.
    const first = (e) => {
      if (button && e.target instanceof Node && button.contains(e.target)) return;
      if (!wanted) return;
      start();
      if (ctx && ctx.state === "running") for (const type of ["pointerdown", "keydown", "touchend"]) window.removeEventListener(type, first, true);
    };
    for (const type of ["pointerdown", "keydown", "touchend"]) window.addEventListener(type, first, true);
    // Quiet while the page is out of sight.
    document.addEventListener("visibilitychange", () => {
      if (!ctx || !wanted) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
    });
    show();
  }

  // ── What the page tells it ──────────────────────────────────────────
  window.ssiMusic = {
    // Where the eye is: the whole, a cluster (with its pigment, accent and
    // form), or a soul (with its number, its own pigment and whether it is
    // lit). Called every frame; only a change does anything.
    follow(level, cluster, soul) {
      const said = soul ? `s${soul.n}:${soul.lit ? 1 : 0}` : level === "whole" ? "w" : `c${cluster.id}`;
      if (said === last) return;
      last = said;
      if (soul) {
        const key = keyed(KEYS[soul.pigment], soul.n);
        settle({ kind: "soul", n: soul.n, lit: soul.lit, key, tune: tuneOf(soul.n, key) });
      } else if (level === "whole") settle({ kind: "whole", key: keyed(WHOLE_KEY, 7) });
      else {
        const key = keyed(KEYS[cluster.pigment], cluster.id + 1);
        const r = seeded(cluster.id * 7919 + 13);
        const figure = Array.from({ length: 5 + Math.floor(r() * 3) }, () => ({ deg: Math.floor(r() * 8), len: [0.4, 0.4, 0.6, 0.8][Math.floor(r() * 4)] }));
        settle({ kind: "cluster", id: cluster.id, form: cluster.form, timbre: ["glass", "celesta", "felt"][cluster.accent % 3], key, figure });
      }
    },

    // The seal breaks: a rush, a bloom, and the nine notes thrown out.
    ignite() {
      if (place.kind !== "soul") return;
      place.lit = true;
      last = `s${place.n}:1`;
      if (!ctx || ctx.state !== "running") return;
      const t = ctx.currentTime;
      const key = place.key;
      rush(t, 1.4, 0.07, 160, 3200);
      tone.frequency.cancelScheduledValues(t);
      tone.frequency.setValueAtTime(tone.frequency.value, t);
      tone.frequency.exponentialRampToValueAtTime(toneFor(place), t + 1.1);
      releasePads();
      // The bloom lands as the light does, about a second in.
      const at = t + 0.95;
      strike(at, key.note(0, -2), 0.28, { timbre: "felt", len: 9, pan: 0 });
      strike(at, key.note(0, -1), 0.2, { timbre: "felt", len: 8, pan: -0.2 });
      strike(at, key.note(4, -1), 0.14, { timbre: "felt", len: 8, pan: 0.2 });
      pad(at, [key.note(0, -1), key.note(2, -1), key.note(4, -1), key.note(7, -1)], 9, 0.045);
      place.tune.forEach((note, k) => strike(at + 0.25 + k * 0.11, note.midi + 12, 0.1 + 0.01 * k, { timbre: "celesta", len: 5, pan: -0.6 + k * 0.15 }));
      chord = 0;
      chordStep = 1;
      chordAt = at + 9;
      phraseAt = at + 6;
      phraseCount = 0;
    },

    // A lit day is opened: its note rings, with its octave.
    moment(k) {
      if (!ctx || ctx.state !== "running" || place.kind !== "soul" || !place.tune[k]) return;
      const t = ctx.currentTime + 0.02;
      const midi = place.tune[k].midi;
      strike(t, midi, 0.16, { timbre: "celesta", len: 5, pan: 0 });
      strike(t + 0.04, midi + 12, 0.06, { timbre: "glass", len: 6, pan: 0.15 });
      phraseAt = Math.max(phraseAt, t + 4);
    },

    // Flying in or out of a cluster.
    travel(length) {
      if (!ctx || ctx.state !== "running") return;
      rush(ctx.currentTime, length, 0.035);
    },

    // The slider, from today (0) to every soul lit (1): the music fills.
    fill(amount) {
      fill = Math.max(0, Math.min(1, amount));
    },

    // For checking from the console: where it is, and how loud it is now.
    state() {
      let peak = 0;
      if (ctx) {
        if (!meter) {
          meter = ctx.createAnalyser();
          meter.fftSize = 2048;
          master.connect(meter);
        }
        const data = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(data);
        for (const v of data) peak = Math.max(peak, Math.abs(v));
      }
      return { wanted, audio: ctx ? ctx.state : "not started", place: place.kind, key: place.key.base, form: place.form, lit: place.lit, pads: pads.size, peak: Math.round(peak * 1000) / 1000 };
    },
  };
  let meter = null;
})();
