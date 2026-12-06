// Music for the Focus timer: steady, calm sound while you focus and relaxing sound in the breaks.
// Like the alarm, it is made live with the Web Audio API, so there are no music files to download,
// nothing under copyright, and it never runs out or loops the same way twice.

export const FOCUS_TRACKS = [
  { id: 'deep', label: 'Deep focus (warm, slow chords)' },
  { id: 'rain', label: 'Gentle rain' },
  { id: 'piano', label: 'Soft piano' },
];
export const BREAK_TRACKS = [
  { id: 'chimes', label: 'Wind chimes' },
  { id: 'waves', label: 'Ocean waves' },
  { id: 'piano', label: 'Soft piano' },
];
export const trackName = (id) => [...FOCUS_TRACKS, ...BREAK_TRACKS].find((t) => t.id === id)?.label.replace(/ \(.*\)/, '') || '';

// on: play music while the timer runs; focus / brk: the track for each kind of step; volume in %
export const DEFAULT_MUSIC = { on: true, focus: 'deep', brk: 'chimes', volume: 50 };
export function loadMusic() {
  try {
    const m = JSON.parse(localStorage.getItem('musicSettings'));
    if (m && typeof m === 'object') {
      const ok = { ...DEFAULT_MUSIC, ...m };
      if (!FOCUS_TRACKS.some((t) => t.id === ok.focus)) ok.focus = DEFAULT_MUSIC.focus;
      if (!BREAK_TRACKS.some((t) => t.id === ok.brk)) ok.brk = DEFAULT_MUSIC.brk;
      return ok;
    }
  } catch {
    /* nothing saved yet */
  }
  return { ...DEFAULT_MUSIC };
}
export function saveMusic(m) {
  try {
    localStorage.setItem('musicSettings', JSON.stringify(m));
  } catch {
    /* storage blocked: the choice still works until the page closes */
  }
}

// ---- small helpers ----
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12); // MIDI note number to frequency
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const PENTA = [0, 2, 4, 7, 9]; // the major pentatonic scale: every note sounds good with every other
const pentaNotes = (lo, hi) => {
  const out = [];
  for (let m = lo; m <= hi; m += 1) if (PENTA.includes(((m % 12) + 12) % 12)) out.push(m);
  return out;
};

// noise and echo (reverb) are made once per audio context and reused
const cache = new WeakMap();
const store = (ctx) => {
  if (!cache.has(ctx)) cache.set(ctx, {});
  return cache.get(ctx);
};

// a 6-second loop of noise: brown (deep rumble), pink (rain, sea) or white (hiss)
function noise(ctx, kind) {
  const c = store(ctx);
  if (c[kind]) return c[kind];
  const len = ctx.sampleRate * 6;
  const fade = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const raw = new Float32Array(len + fade);
    let last = 0;
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < raw.length; i += 1) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        raw[i] = last * 3.5;
      } else if (kind === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      } else raw[i] = w * 0.5;
    }
    // blend the start with the extra tail, so the loop has no click where it joins
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i += 1) d[i] = i < fade ? raw[i] * (i / fade) + raw[len + i] * (1 - i / fade) : raw[i];
  }
  c[kind] = buf;
  return buf;
}

// a soft hall echo, so single notes ring out like in a room
function echo(ctx) {
  const c = store(ctx);
  if (!c.ir) {
    const len = Math.floor(ctx.sampleRate * 4);
    c.ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const d = c.ir.getChannelData(ch);
      for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = c.ir;
  return conv;
}

// Every track gets a kit: it keeps the sources and timers, so the track can be stopped cleanly.
function kit(ctx, out) {
  const sources = [];
  const timers = [];
  const k = {
    ctx,
    out,
    keep(src) {
      sources.push(src);
      return src;
    },
    // plays notes a little ahead of time on the audio clock, so they stay in time even in a background tab
    schedule(nextGap, play) {
      let next = ctx.currentTime + 0.3;
      const tick = () => {
        if (next < ctx.currentTime) next = ctx.currentTime + 0.05; // the tab slept: carry on, don't catch up
        const until = ctx.currentTime + 2;
        while (next < until) {
          play(next);
          next += nextGap();
        }
      };
      tick();
      timers.push(setInterval(tick, 250));
    },
    loop(kind, chain) {
      const src = k.keep(ctx.createBufferSource());
      src.buffer = noise(ctx, kind);
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = src.buffer.duration;
      src.start(ctx.currentTime, rand(0, 5));
      let node = src;
      for (const n of chain) node = node.connect(n);
      return src;
    },
    filter(type, frequency, Q = 0.7) {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = frequency;
      f.Q.value = Q;
      return f;
    },
    gain(value) {
      const g = ctx.createGain();
      g.gain.value = value;
      return g;
    },
    // a slow wobble on a setting (filter, volume): rate in Hz, depth in the setting's own units
    wobble(param, rate, depth) {
      const o = k.keep(ctx.createOscillator());
      o.frequency.value = rate;
      o.connect(k.gain(depth)).connect(param);
      o.start();
    },
    stop(at) {
      timers.forEach(clearInterval);
      sources.forEach((s) => {
        try {
          s.stop(at);
        } catch {
          /* already stopped */
        }
      });
    },
  };
  return k;
}

// a warm pad: each note is two slightly detuned oscillators through a soft filter, breathing slowly
function pad(k, chord, { level = 0.05, cutoff = 800, type = 'sawtooth' } = {}) {
  const { ctx } = k;
  const filter = k.filter('lowpass', cutoff, 0.5);
  k.wobble(filter.frequency, 0.04, cutoff * 0.35);
  const bus = k.gain(level);
  filter.connect(bus).connect(k.out);
  const voices = chord.map((m) =>
    [-6, 6].map((cents) => {
      const o = k.keep(ctx.createOscillator());
      o.type = type;
      o.frequency.value = hz(m);
      o.detune.value = cents;
      const g = k.gain(0.5 / chord.length);
      k.wobble(g.gain, rand(0.03, 0.09), 0.2 / chord.length);
      o.connect(g).connect(filter);
      o.start();
      return o;
    }),
  );
  return {
    // glide every note to the next chord
    to(next, at, glide = 2.5) {
      next.forEach((m, i) => voices[i]?.forEach((o) => o.frequency.setTargetAtTime(hz(m), at, glide / 3)));
    },
  };
}

// a struck note that rings out: partials = [frequency ratio, loudness, ring time in seconds]
function strike(k, dest, freq, at, vol, partials, pan = 0) {
  const { ctx } = k;
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  p.connect(dest);
  let longest = 0;
  for (const [ratio, loud, ring] of partials) {
    const o = ctx.createOscillator();
    o.frequency.value = freq * ratio;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol * loud, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + ring);
    o.connect(g).connect(p);
    o.start(at);
    o.stop(at + ring + 0.05);
    longest = Math.max(longest, ring);
  }
  setTimeout(() => p.disconnect(), (at - ctx.currentTime + longest + 0.5) * 1000);
}

// dry sound plus the hall echo
function room(k, wet = 0.5) {
  const input = k.gain(1);
  const verb = echo(k.ctx);
  input.connect(k.gain(1 - wet * 0.4)).connect(k.out);
  input.connect(verb).connect(k.gain(wet)).connect(k.out);
  return input;
}

const CHORDS = {
  // Cmaj7, Am7, Fmaj7, G6/sus: slow and open, never resolving hard, so it doesn't pull attention
  deep: [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 57, 62]],
  bright: [[53, 60, 64, 69], [48, 55, 62, 67], [50, 57, 60, 65], [55, 62, 67, 71]],
};

const TRACKS = {
  // slow chords that change every 20 seconds, over a soft low rumble
  deep(k) {
    const chords = CHORDS.deep;
    const p = pad(k, chords[0], { level: 0.16, cutoff: 700 });
    k.loop('brown', [k.filter('lowpass', 420), k.gain(0.12), k.out]);
    let i = 0;
    k.schedule(() => 20, (at) => {
      if (at > k.ctx.currentTime + 1) p.to(chords[(i += 1) % chords.length], at, 6);
    });
  },

  // steady rain: soft hiss, a distant rumble, scattered drops, and a quiet chord far behind
  rain(k) {
    const hiss = k.gain(0.18);
    k.loop('pink', [k.filter('highpass', 600), k.filter('lowpass', 6500), hiss, k.out]);
    k.wobble(hiss.gain, 0.03, 0.05);
    k.loop('brown', [k.filter('lowpass', 260), k.gain(0.2), k.out]);
    const drops = k.filter('bandpass', 3000, 0.8);
    drops.connect(k.out);
    k.schedule(() => rand(0.02, 0.16), (at) => {
      const o = k.ctx.createOscillator();
      const f = rand(1800, 4200);
      o.frequency.setValueAtTime(f, at);
      o.frequency.exponentialRampToValueAtTime(f * 0.55, at + 0.04);
      const g = k.ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(rand(0.006, 0.03), at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      const p = k.ctx.createStereoPanner();
      p.pan.value = rand(-0.9, 0.9);
      o.connect(g).connect(p).connect(drops);
      o.start(at);
      o.stop(at + 0.06);
    });
    const chords = CHORDS.deep;
    const p = pad(k, chords[0], { level: 0.05, cutoff: 500 });
    let i = 0;
    k.schedule(() => 24, (at) => {
      if (at > k.ctx.currentTime + 1) p.to(chords[(i += 1) % chords.length], at, 8);
    });
  },

  // a slow, gentle melody that wanders over four chords, with a low note at each chord change
  piano(k) {
    const out = room(k, 0.55);
    const chords = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]; // C, Am, F, G
    const tune = pentaNotes(60, 84);
    const beat = 0.85;
    const bar = beat * 8;
    let pos = tune.indexOf(67);
    let chord = -1;
    let nextBar = 0;
    const key = (freq, at, vol) => {
      const ring = 4.5 - (freq / 1000) * 2;
      strike(k, out, freq, at, vol, [[1, 1, ring], [2, 0.28, ring * 0.6], [3, 0.08, ring * 0.35], [4.02, 0.03, ring * 0.2]], rand(-0.35, 0.35));
    };
    k.schedule(() => beat * pick([1, 1, 2, 2, 2, 3]), (at) => {
      if (at >= nextBar) {
        chord = (chord + 1) % chords.length;
        nextBar = (nextBar || at) + bar;
        const root = chords[chord][0];
        key(hz(root - 12), at, 0.26);
        key(hz(chords[chord][1]), at + 0.04, 0.1);
        key(hz(chords[chord][2]), at + 0.08, 0.1);
      }
      // a random walk of small steps, so it sounds like a melody, not random notes
      pos = Math.min(tune.length - 1, Math.max(0, pos + pick([-2, -1, -1, 0, 1, 1, 2])));
      key(hz(tune[pos]), at, rand(0.12, 0.19));
      if (Math.random() < 0.18) key(hz(tune[Math.max(0, pos - 2)]), at + 0.02, 0.08);
    });
    pad(k, [48, 55, 64], { level: 0.025, cutoff: 500, type: 'triangle' });
  },

  // wind chimes moving in light gusts, a breath of wind, and a bright soft chord
  chimes(k) {
    const out = room(k, 0.6);
    const bells = pentaNotes(74, 98);
    let gust = 0;
    k.schedule(
      () => {
        if (gust > 0) return rand(0.12, 0.55);
        gust = Math.floor(rand(2, 6));
        return rand(2, 5.5);
      },
      (at) => {
        gust -= 1;
        const f = hz(pick(bells));
        const ring = rand(3.5, 6);
        strike(k, out, f, at, rand(0.09, 0.17), [[1, 1, ring], [2.76, 0.32, ring * 0.5], [5.4, 0.12, ring * 0.25], [8.93, 0.04, ring * 0.12]], rand(-0.7, 0.7));
      },
    );
    const wind = k.gain(0.04);
    k.loop('pink', [k.filter('bandpass', 700, 0.5), wind, k.out]);
    k.wobble(wind.gain, 0.07, 0.03);
    const chords = CHORDS.bright;
    const p = pad(k, chords[0], { level: 0.06, cutoff: 1100, type: 'triangle' });
    let i = 0;
    k.schedule(() => 16, (at) => {
      if (at > k.ctx.currentTime + 1) p.to(chords[(i += 1) % chords.length], at, 5);
    });
  },

  // waves that roll in and draw back every 7 to 11 seconds, over a calm low chord
  waves(k) {
    const filter = k.filter('lowpass', 400, 0.4);
    const swell = k.gain(0.05);
    k.loop('pink', [filter, swell, k.out]);
    const deep = k.gain(0.1);
    k.loop('brown', [k.filter('lowpass', 300), deep, k.out]);
    k.schedule(() => rand(7, 11), (at) => {
      const len = rand(7, 11);
      const peak = at + len * rand(0.35, 0.45);
      swell.gain.setValueAtTime(0.05, at);
      swell.gain.linearRampToValueAtTime(rand(0.3, 0.45), peak);
      swell.gain.linearRampToValueAtTime(0.06, at + len * 0.98);
      filter.frequency.setValueAtTime(380, at);
      filter.frequency.linearRampToValueAtTime(rand(1400, 2400), peak);
      filter.frequency.linearRampToValueAtTime(350, at + len * 0.98);
    });
    const chords = CHORDS.deep;
    const p = pad(k, chords[0], { level: 0.05, cutoff: 600, type: 'triangle' });
    let i = 0;
    k.schedule(() => 22, (at) => {
      if (at > k.ctx.currentTime + 1) p.to(chords[(i += 1) % chords.length], at, 8);
    });
  },
};

// The player. play() fades from the current track to another; stop() fades out; duck() lowers the
// music for a moment so the alarm can be heard.
export function createMusic() {
  let ctx = null;
  let master = null;
  let now = null; // { id, gain, k }
  let level = 0.5;
  const gainFor = (v) => (Math.min(100, Math.max(0, v)) / 100) ** 1.6 * 2.6;

  const setup = (c) => {
    if (ctx === c && master) return;
    ctx = c;
    const limit = ctx.createDynamicsCompressor(); // keeps loud moments smooth instead of crackling
    limit.threshold.value = -16;
    limit.knee.value = 10;
    limit.ratio.value = 4;
    limit.attack.value = 0.01;
    limit.release.value = 0.4;
    master = ctx.createGain();
    master.gain.value = level;
    master.connect(limit).connect(ctx.destination);
  };

  const fadeOut = (cur, secs) => {
    const t = ctx.currentTime;
    const g = cur.gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + secs);
    cur.k.stop(t + secs + 0.1);
    setTimeout(() => cur.gain.disconnect(), (secs + 0.6) * 1000);
  };

  return {
    play(c, id, fade = 3) {
      if (!c) return;
      setup(c);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (now?.id === id) return;
      if (now) fadeOut(now, 2.5);
      now = null;
      if (!TRACKS[id]) return;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, ctx.currentTime + fade);
      gain.connect(master);
      const k = kit(ctx, gain);
      TRACKS[id](k);
      now = { id, gain, k };
    },
    stop(fade = 1.5) {
      if (now && ctx) fadeOut(now, fade);
      now = null;
    },
    setVolume(v) {
      level = gainFor(v);
      if (master) master.gain.setTargetAtTime(level, ctx.currentTime, 0.1);
    },
    duck(ms) {
      if (!master) return;
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(level * 0.2, t, 0.15);
      master.gain.setTargetAtTime(level, t + ms / 1000, 1.2);
    },
    get playing() {
      return now?.id || null;
    },
  };
}
