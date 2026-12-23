/* COMMUNITY SOUNDBOARD: lots of buttons in random colours, with no hint of what they play.
   The colours mean nothing: they are rolled again every visit.
   Anyone can add a sound (1 to 10 seconds) or download one. Nothing records who uploaded what.
   soundboard/index/<id> = {t}     the list of uploaded sounds (small, so it loads quickly)
   soundboard/data/<id>  = base64  the audio, fetched only when its button is pressed
   soundboard/hidden/<id> = true   built-in sounds the admin has deleted
   soundboard/joins/<id> = {n, t}  "name JOINED" notices for whoever is on the board */
(() => {
  const ADMIN = 'joypanda', PER_PAGE = 20, MIN_SECS = 1, MAX_SECS = 10, RATE = 16000, MAX_DATA = 450000;
  const KEY = /^[A-Za-z0-9_-]+$/;

  /* ═════ the starting sounds, made from scratch so there is nothing to download ═════ */
  const TAU = Math.PI * 2;
  const sine = p => Math.sin(TAU * p), square = p => (p % 1 < 0.5 ? 1 : -1), saw = p => (p % 1) * 2 - 1, tri = p => 1 - 4 * Math.abs((p % 1) - 0.5);
  const decay = (t, k) => (t < 0 ? 0 : Math.exp(-t * k));
  const gate = (t, len, a = 0.01) => (t < 0 || t > len ? 0 : Math.min(1, t / a, (len - t) / a));
  // an oscillator whose pitch can move: keeps its own phase, so there are no clicks
  const osc = (wave = sine) => { let p = 0; return (f, sr) => wave(p += f / sr); };
  const noise = seed => { let s = seed * 7919 + 1; return () => ((s = (s * 48271) % 2147483647) / 1073741823.5) - 1; };
  const lowpass = () => { let y = 0; return (x, cut, sr) => (y += (x - y) * Math.min(1, TAU * cut / sr)); };
  // notes one after another: [frequency, start, length]
  const tune = (notes, wave = square, k = 3) => { const o = notes.map(() => osc(wave)); return (t, sr) => notes.reduce((v, [f, s, l], i) => v + (t >= s && t < s + l ? o[i](f, sr) * gate(t - s, l) * decay(t - s, k) : 0), 0); };

  // 'C4', 'F#5' → pitch
  const hz = n => 440 * Math.pow(2, ({ C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 }[n.slice(0, -1)] + (n.slice(-1) - 4) * 12) / 12);
  // one line of music: a word per step. A note starts it, '.' holds it, '-' is silence. It loops.
  const line = (step, words, wave = tri, k = 2) => {
    const at = [], o = osc(wave); let cur = null;
    words.trim().split(/\s+/).forEach((w, i) => { if (w === '-') cur = null; else if (w !== '.') cur = { f: hz(w), from: i, to: i + 1 }; else if (cur) cur.to = i + 1; at.push(cur); });
    return (t, sr) => { const p = t % (at.length * step), c = at[Math.floor(p / step)]; if (!c) return 0; const s = p - c.from * step; return o(c.f, sr) * gate(s, (c.to - c.from) * step) * decay(s, k); };
  };
  // drums: k = kick, s = snare, h = hat, x = kick and hat, o = snare and hat
  const drums = (step, pattern, seed = 3) => {
    const n = noise(seed), o = osc();
    return (t, sr) => { const c = pattern[Math.floor(t / step) % pattern.length], b = t % step, r = n(); return (c === 'k' || c === 'x' ? o(48 + 120 * decay(b, 35), sr) * decay(b, 11) : 0) + (c === 's' || c === 'o' ? r * decay(b, 20) * 0.6 : 0) + ('hxo'.includes(c) ? r * decay(b, 70) * 0.3 : 0); };
  };
  // several parts played together, each with its own volume
  const band = (...parts) => (t, sr) => parts.reduce((v, [f, vol]) => v + f(t, sr) * vol, 0);

  // [seconds, loudness, maker(sampleRate seed) → (time, sampleRate) → sample]
  const BUILT = [
    [1.5, 0.5, () => { const o = osc(); return (t, sr) => o(1500 * decay(t % 0.5, 6) + 120, sr) * gate(t % 0.5, 0.4); }],                       // laser
    [1.2, 0.35, () => tune([[988, 0, 0.1], [1319, 0.1, 1]])],                                                                                   // coin
    [1.4, 0.3, () => tune([[262, 0, 0.1], [330, 0.1, 0.1], [392, 0.2, 0.1], [523, 0.3, 0.1], [659, 0.4, 0.1], [784, 0.5, 0.1], [1047, 0.6, 0.7]], square, 1.5)],   // power up
    [1.3, 0.6, () => { const o = osc(); return (t, sr) => o(180 + 120 * sine(t * 14) * decay(t, 3), sr) * decay(t, 2.5); }],                    // boing
    [4, 0.35, () => { const o = osc(tri); return (t, sr) => o(750 + 350 * sine(t * 0.7), sr); }],                                               // siren
    [3, 0.8, s => { const n = noise(s); return t => n() * (t < 2.4 ? decay((t * (14 + t * 8)) % 1 / 14, 45) * (0.3 + t / 3) : decay(t - 2.4, 6) * 1.2); }],   // drum roll
    [4, 0.9, s => { const n = noise(s), o = osc(); return (t, sr) => { const b = t % 0.5; return o(50 + 110 * decay(b, 30), sr) * decay(b, 9) * (t % 1 < 0.5 ? 1 : 0.6) + (t % 1 >= 0.5 ? n() * decay(b, 22) * 0.6 : 0) + n() * decay(t % 0.25, 60) * 0.2; }; }],   // beat
    [2, 0.4, () => { const o = osc(); return (t, sr) => o(t < 0.7 ? 900 + 1400 * t : 1900 - 900 * (t - 0.9), sr) * (gate(t, 0.6, 0.05) + gate(t - 0.9, 1, 0.05)); }],   // wolf whistle
    [3, 0.3, () => { const o = osc(square); return (t, sr) => o(t % 0.5 < 0.25 ? 880 : 660, sr); }],                                            // alarm
    [2.5, 0.6, () => { const o = osc(); return (t, sr) => { const k = Math.floor(t * 9), b = (t * 9) % 1; return o((300 + (k * 137) % 500) * (1 + b * 1.5), sr) * gate(b, 0.55, 0.08); }; }],   // bubbles
    [6, 1, s => { const n = noise(s), l = lowpass(), l2 = lowpass(); return (t, sr) => l2(l(n(), 220, sr), 400, sr) * 5 * (decay(t - 0.2, 0.7) + decay(t - 2.3, 0.9) * 0.8); }],   // thunder
    [7, 0.5, s => { const n = noise(s), l = lowpass(), m = noise(s + 5); return (t, sr) => (n() - l(n(), 900, sr)) * 0.25 + (m() > 0.995 ? m() : 0); }],   // rain
    [6, 0.9, s => { const n = noise(s), l = lowpass(), l2 = lowpass(); return (t, sr) => l2(l(n(), 500 + 350 * sine(t * 0.23), sr), 900, sr) * 3 * (0.6 + 0.4 * sine(t * 0.31)); }],   // wind
    [4, 0.9, () => { const o = osc(); return (t, sr) => { const b = t % 1; return o(55, sr) * (decay(b, 25) + decay(b - 0.28, 30) * 0.8) * Math.min(1, b * 100); }; }],   // heartbeat
    [5, 0.8, s => { const n = noise(s); return t => (n() * 0.5 + sine(t * (t % 1 < 0.5 ? 2400 : 1800)) * 0.5) * decay(t % 0.5, 90); }],          // clock
    [5, 0.35, () => (t) => (sine(t * 440) + sine(t * 480)) * 0.5 * gate(t % 2.5, 1.2) * (0.6 + 0.4 * square(t * 20))],                           // phone
    [2.5, 0.5, () => t => sine(t * 659) * decay(t, 2.5) + (t > 0.6 ? sine(t * 523) * decay(t - 0.6, 1.8) : 0)],                                  // doorbell
    [5, 0.45, () => t => [1, 1.48, 2.11, 2.74, 3.76].reduce((v, m, i) => v + sine(t * 130 * m) * decay(t, 0.6 + i * 0.35) / (i + 1), 0) * Math.min(1, t * 200)],   // gong
    [3, 0.4, () => { const o = osc(); return (t, sr) => { const b = t % 0.7; return o(3200 + 900 * sine(b * 11) - b * 1500, sr) * (gate(b, 0.12) + gate(b - 0.18, 0.1)); }; }],   // birds
    [4, 0.25, () => t => sine(t * 4300) * gate(t % 0.6, 0.3) * (square(t * 30) > 0 ? 1 : 0)],                                                    // crickets
    [2, 0.5, () => { const o = osc(saw), l = lowpass(); return (t, sr) => { const b = t % 0.8; return l(o(110 + 60 * b, sr) * (square(b * 28) > 0 ? 1 : 0.1), 1200, sr) * gate(b, 0.35, 0.03) * 1.8; }; }],   // frog
    [1.4, 0.5, () => { const o = osc(saw), l = lowpass(); return (t, sr) => { const k = Math.min(1, t / 1.2); return l(o(520 + 320 * Math.sin(k * Math.PI) - 100 * k, sr), 700 + 1800 * Math.sin(k * Math.PI), sr) * gate(t, 1.2, 0.15) * 1.6; }; }],   // meow
    [3, 0.4, () => { const o = osc(); return (t, sr) => o(700 + 450 * sine(t * 6) + 120 * sine(t * 1.3), sr) * gate(t, 3, 0.2); }],              // ufo
    [3.5, 0.3, () => { const o = osc(square); return (t, sr) => { const k = Math.floor(t * 11); return o([220, 330, 440, 294, 587, 392, 180][(k * k + 3) % 7], sr) * (k % 5 === 4 ? 0 : 1); }; }],   // robot
    [3.6, 0.4, () => { const o = osc(saw), l = lowpass(); return (t, sr) => { const i = Math.min(3, Math.floor(t / 0.6)), f = [294, 277, 262, 247][i] * (i === 3 ? 1 + 0.03 * sine(t * 6) : 1); return l(o(f, sr), 1000, sr) * (i < 3 ? gate(t % 0.6, 0.52, 0.05) : gate(t - 1.8, 1.7, 0.1)) * 1.6; }; }],   // sad trombone
    [2.5, 0.3, () => tune([[523, 0, 0.18], [523, 0.2, 0.18], [523, 0.4, 0.18], [698, 0.6, 0.5], [587, 1.15, 0.25], [880, 1.45, 1]], saw, 1)],   // fanfare
    [3, 1, s => { const n = noise(s), l = lowpass(), o = osc(); return (t, sr) => l(n(), 150 + 3000 * decay(t, 4), sr) * decay(t, 1.3) * 2.5 + o(35 + 60 * decay(t, 3), sr) * decay(t, 2); }],   // explosion
    [8, 0.4, () => tune([[659, 0, 0.35], [659, 0.4, 0.35], [659, 0.8, 0.7], [659, 1.6, 0.35], [659, 2, 0.35], [659, 2.4, 0.7], [659, 3.2, 0.35], [784, 3.6, 0.35], [523, 4, 0.55], [587, 4.6, 0.18], [659, 4.8, 1.4]], tri, 1.2)],   // jingle bells
    [2.4, 0.4, () => { const o = osc(); return (t, sr) => o((t < 1.2 ? 400 + 800 * t : 1360 - 800 * (t - 1.2)) * (1 + 0.012 * sine(t * 7)), sr) * gate(t, 2.4, 0.06); }],   // slide whistle
    [3, 0.35, () => { const a = osc(saw), b = osc(saw), c = osc(saw), l = lowpass(); return (t, sr) => l(a(311, sr) + b(370, sr) + c(466, sr), 1800, sr) * (gate(t, 0.9, 0.08) + gate(t - 1.2, 1.7, 0.1)) * 0.6; }],   // train horn

    /* ── music ── */
    [10, 0.4, () => band([line(0.3, 'E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 E5 . D5 D5 . . E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 D5 . C5 C5'), 1], [line(1.2, 'C3 G2 C3 G2 C3 G2 C3 C3', sine, 0.5), 0.6])],   // ode to joy
    [10, 0.4, () => band([line(0.34, 'C5 C5 G5 G5 A5 A5 G5 . F5 F5 E5 E5 D5 D5 C5 . G5 G5 F5 F5 E5 E5 D5 . G5 G5 F5 F5'), 1], [line(0.68, 'C3 E3 F3 E3 D3 C3 G2 C3 E3 D3 C3 G2 E3 D3', sine, 1), 0.5])],   // twinkle
    [10, 0.35, () => band([line(0.22, 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4 . . C4 E4 A4 B4 . . E4 G#4 B4 C5 . . E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4 . . C4 E4 A4 B4 . . E4 C5 B4 A4 .', tri, 1.5), 1])],   // fur elise
    [10, 0.4, () => band([line(0.3, 'D5 G5 G5 A5 G5 F#5 E5 E5 E5 A5 A5 B5 A5 G5 F#5 D5 D5 B5 B5 C6 B5 A5 G5 E5 D5 D5 E5 A5 F#5 G5 . .'), 1], [line(0.9, 'G3 C3 A2 D3 G2 C3 E3 A2 D3 G2 G2', sine, 0.8), 0.6])],   // we wish you a merry christmas
    [10, 0.45, () => band([line(0.5, 'G4 . A4 G4 E4 . . . G4 . A4 G4 E4 . . . D5 . . D5 B4 . . . C5 . . C5 G4 . .', tri, 0.6), 1], [line(3, 'C3 C3 G2 C3', sine, 0.3), 0.5])],   // silent night
    [10, 0.4, () => band([line(0.28, 'G5 . F5 E5 D5 C5 D5 E5 C5 D5 E5 F5 D5 E5 D5 C5 B4 C5 . . G5 . F5 E5 D5 C5 D5 E5 C5 D5 E5 F5 D5 E5 D5 C5'), 1], [drums(0.14, 'x.h.o.h.'), 0.5])],   // deck the halls
    [10, 0.3, () => band([line(0.125, 'C4 E4 G4 C5 E5 C5 G4 E4 A3 C4 E4 A4 C5 A4 E4 C4 F3 A3 C4 F4 A4 F4 C4 A3 G3 B3 D4 G4 B4 G4 D4 B3', square, 6), 0.7], [line(2, 'C2 A1 F2 G2', saw, 0.4), 0.5], [drums(0.25, 'x.h.o.h.'), 0.9])],   // arcade tune
    [10, 0.9, () => band([drums(0.125, 'x.h.o.h.x.x.o.hh'), 1])],                                                                                // rock beat
    [10, 0.8, () => band([drums(0.117, 'x.h.x.h.x.h.x.hh'), 1], [line(0.234, 'A1 A2 A1 A2 A1 A2 G1 G2', saw, 7), 0.6])],                         // dance beat
    [10, 0.8, () => band([drums(0.18, 'k..h.hs..k.kh.s..h', 9), 1], [line(2.88, 'A3 F3 D3 E3', tri, 0.5), 0.5], [line(2.88, 'C4 A3 F3 G#3', tri, 0.5), 0.4], [line(2.88, 'E4 C4 A3 B3', tri, 0.5), 0.3])],   // chill beat
    [8, 0.45, () => band([line(0.19, 'E2 . E2 G2 . A2 . B2 . A2 G2 . E2 . D2 .', saw, 3), 1], [drums(0.19, 'x.h.o.h.'), 0.5])],                 // bass groove
    [10, 0.35, () => band([line(0.15, 'A4 C5 E5 A5 E5 C5 G4 B4 D5 G5 D5 B4 F4 A4 C5 F5 C5 A4 E4 G#4 B4 E5 B4 G#4', saw, 5), 0.6], [drums(0.3, 'xoxo'), 0.8], [line(0.9, 'A2 G2 F2 E2', square, 1), 0.4])],   // synth ride
    [6, 0.4, () => band([line(0.2, 'C5 . E5 . G5 . C6 . . . B5 . C6 . . . . . . . . . . . . . . . . .', square, 0.8), 1], [line(0.2, 'E4 . G4 . C5 . E5 . . . D5 . E5 . . . . . . . . . . . . . . . . .', square, 0.8), 0.7])],   // victory
    [5, 0.4, () => band([line(0.28, 'C5 - G4 - E4 - A4 B4 A4 G#4 A#4 G#4 G4 . . . . .', tri, 1), 1])],                                           // game over
    [10, 0.45, () => band([line(0.4, 'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4 . E4 F4 G4 . G4 A4 G4 F4 E4 C4 C4 G3 C4 .', tri, 1.5), 1])],              // frere jacques
    /* ── sound effects ── */
    [6, 0.8, s => { const n = noise(s), m = noise(s + 1); let c = 0; return t => { if (m() > 0.992) c = 1; c *= 0.995; return n() * c * Math.min(1, t, (6 - t) / 2); }; }],   // applause
    [2, 0.6, s => { const n = noise(s), l = lowpass(); return (t, sr) => { const r = n(); return (r - l(r, 3000, sr)) * decay(t, 6) + [2093, 3140, 4186, 5274].reduce((v, f, i) => v + sine(t * f) * decay(t - i * 0.05, 7) * 0.25, 0); }; }],   // glass smash
    [6, 0.8, s => { const n = noise(s), l = lowpass(); return (t, sr) => l(n(), 600, sr) * 3 * Math.pow(0.5 + 0.5 * sine(t * 11), 3) * Math.min(1, t, 6 - t); }],   // helicopter
    [8, 0.9, s => { const n = noise(s), l = lowpass(); return (t, sr) => l(n(), 120 + t * 300, sr) * 3 * Math.min(1, t / 1.5, (8 - t) / 2); }],   // rocket launch
    [10, 0.8, s => { const n = noise(s), l = lowpass(); return (t, sr) => { const r = n(); return [0, 1.7, 3, 4.6, 6.1, 7.2, 8.4].reduce((v, at, i) => { const d = t - at; if (d < 0) return v; return v + (d < 0.6 ? sine(d * (600 + 900 * d)) * 0.15 : (r * 0.8 + sine((d - 0.6) * (70 + i * 6))) * decay(d - 0.6, 3.5) + (r > 0.99 ? r * decay(d - 0.6, 1.5) : 0)); }, 0) * (1 + l(r, 200, sr)); }; }],   // fireworks
    [2.5, 0.7, () => t => [0, 0.5, 1].reduce((v, at) => v + [523, 783, 1187, 2637].reduce((w, f) => w + sine((t - at) * f), 0) * decay(t - at, 9), 0)],   // sword clash
    [5, 0.9, s => { const n = noise(s), l = lowpass(); return (t, sr) => l(n(), 500, sr) * 4 * decay(t % 0.55, 22); }],                           // footsteps
    [5, 0.7, s => { const n = noise(s), m = noise(s + 2); let at = 0, next = 0; return t => { if (t >= next) { at = t; next = t + 0.07 + Math.abs(m()) * 0.16; } return n() * decay(t - at, 130); }; }],   // typing
    [1.2, 0.8, s => { const n = noise(s); return t => n() * (decay(t - 0.1, 60) + decay(t - 0.35, 45) * 0.8); }],                                // camera
    [3, 0.4, () => { const o = osc(saw), l = lowpass(); return (t, sr) => { const b = t % 0.75; return l(o(330 - 90 * b, sr) * (square(b * 37) > 0 ? 1 : 0.35), 1500, sr) * gate(b, 0.3, 0.02) * 1.5; }; }],   // duck
    [2.5, 0.5, () => { const o = osc(saw), l = lowpass(); return (t, sr) => l(o(125 + 30 * Math.sin(t * 1.4) - 8 * t, sr), 450 + 500 * Math.sin(Math.min(1, t / 2) * Math.PI), sr) * gate(t, 2.3, 0.25) * 2; }],   // cow
    [3.5, 0.6, () => { const o = osc(); return (t, sr) => o(390, sr) * (gate(t, 0.45, 0.08) + gate(t - 0.75, 0.2, 0.05) + gate(t - 1.05, 0.2, 0.05) + gate(t - 1.5, 0.8, 0.1) + gate(t - 2.5, 0.8, 0.1)); }],   // owl
    [5, 0.45, () => { const o = osc(tri); return (t, sr) => o((t < 1 ? 300 + 320 * t : t < 3.5 ? 620 : 620 - 200 * (t - 3.5)) * (1 + 0.015 * sine(t * 5.5)), sr) * gate(t, 5, 0.5); }],   // wolf howl
    [2.5, 0.6, s => { const o = osc(saw), n = noise(s), l = lowpass(); return (t, sr) => { const b = t % 0.6; return l(o(420 - 900 * b, sr) + n() * 0.5, 1100, sr) * gate(b, 0.17, 0.01) * (t < 1.8 ? 2 : 0); }; }],   // dog
    [3, 0.4, () => { const o = osc(saw), l = lowpass(); return (t, sr) => { const p = [[0, 0.16, 520], [0.22, 0.16, 690], [0.44, 0.3, 780], [0.82, 1.3, 860]].find(x => t >= x[0] && t < x[0] + x[1]); if (!p) return 0; const d = t - p[0]; return l(o(p[2] - (p[1] > 1 ? d * 190 : 0) + 25 * sine(t * 30), sr), 2500, sr) * gate(d, p[1], 0.03) * 1.6; }; }],   // rooster
    [1.5, 0.9, s => { const n = noise(s), l = lowpass(); return (t, sr) => l(n(), 200 + 5000 * Math.pow(Math.sin(t / 1.5 * Math.PI), 2), sr) * Math.sin(t / 1.5 * Math.PI) * 3; }],   // whoosh
    [2, 0.7, s => { const n = noise(s), l = lowpass(); return (t, sr) => l(n(), 300 + 2500 * Math.abs(Math.sin(t * 11)), sr) * Math.abs(Math.sin(t * 11)) * 3 * gate(t, 1.6); }],   // record scratch
    [3, 0.4, () => { const a = osc(saw), b = osc(saw), c = osc(saw); return (t, sr) => (a(466, sr) + b(470, sr) + c(587, sr)) * (gate(t, 0.25) + gate(t - 0.35, 0.25) + gate(t - 0.7, 1.9, 0.02)); }],   // air horn
    [1.5, 0.45, () => { const o = osc(square); return (t, sr) => o(110, sr) * gate(t, 1.3); }],                                                  // wrong-answer buzzer
    [6, 0.6, s => { const o = osc(); return (t, sr) => { const b = t % 0.83; return o(700 + 2600 * b * 4 * (b < 0.08 ? 1 : 0), sr) * decay(b, 28); }; }],   // water drips
    [10, 0.7, s => { const o = osc(saw), n = noise(s), l = lowpass(); return (t, sr) => { const rev = 55 + 70 * (gate(t - 2, 1.5, 0.7) + gate(t - 4.5, 1.2, 0.5)) + (t > 6.5 ? (t - 6.5) * 35 : 0); return l(o(rev, sr) * (square(t * rev / 2) > 0 ? 1 : 0.5) + n() * 0.3, 900, sr) * Math.min(1, t * 3, (10 - t)) * 1.8; }; }],   // race car
    [10, 0.7, s => { const n = noise(s), l = lowpass(), l2 = lowpass(); return (t, sr) => l2(l(n(), 300 + 900 * Math.pow(0.5 + 0.5 * sine(t / 5 - 0.25), 3), sr), 1500, sr) * 3 * (0.15 + Math.pow(0.5 + 0.5 * sine(t / 5 - 0.25), 2)); }],   // ocean waves
  ];

  // → mono samples for one built-in sound
  const render = (i, sr) => {
    const [secs, loud, make] = BUILT[i], f = make(i + 1), out = new Float32Array(Math.round(secs * sr));
    let peak = 0;
    for (let n = 0; n < out.length; n++) { const t = n / sr; out[n] = f(t, sr); peak = Math.max(peak, Math.abs(out[n])); }
    const g = peak ? loud / peak : 0, edge = sr * 0.005;
    for (let n = 0; n < out.length; n++) out[n] *= g * Math.min(1, n / edge, (out.length - n) / edge);
    return out;
  };

  const wav = (samples, sr) => {
    const b = new ArrayBuffer(44 + samples.length * 2), v = new DataView(b), str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, samples.length * 2, true);
    samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
    return b;
  };
  const toB64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const inTime = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timed out')), ms))]);

  const CSS = `
#screen-soundboard.active { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; overflow-y: auto; padding: 18px 12px 110px; background: #0d0d0d; color: #f2f2f2; box-sizing: border-box; position: fixed; inset: 0; z-index: 50; }
#screen-soundboard h1 { margin: 4px 0; font-size: clamp(22px, 6vw, 38px); letter-spacing: 3px; text-align: center; }
.sb-bar { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; margin: 8px 0; }
.sb-bar button, .sb-box button { background: #1e1e1e; color: #fff; border: 1px solid #555; border-radius: 10px; padding: 9px 16px; font-weight: 800; cursor: pointer; }
.sb-bar button:disabled { opacity: .35; cursor: default; }
.sb-bar button.sb-on, .sb-box button.sb-danger { background: #b91c1c; border-color: #ef4444; }
.sb-joins { min-height: 22px; text-align: center; font-weight: 800; font-size: 13px; letter-spacing: 1px; color: #bbb; }
.sb-msg { min-height: 20px; font-size: 14px; color: #ddd; text-align: center; }
.sb-grid { flex: none; display: grid; grid-template-columns: repeat(5, minmax(0, 92px)); gap: 22px; justify-content: center; width: 100%; margin: 14px 0; }
@media (max-width: 560px) { .sb-grid { grid-template-columns: repeat(4, minmax(0, 76px)); gap: 14px; } }
.sb-pad { aspect-ratio: 1; width: 100%; border-radius: 50%; border: 6px solid #444; padding: 0; cursor: pointer; background: radial-gradient(circle at 35% 30%, var(--hi), var(--c) 45%, var(--lo)); box-shadow: 0 7px 0 var(--edge), 0 10px 18px rgba(0,0,0,.6); transition: transform .06s, box-shadow .06s; }
.sb-pad:active, .sb-pad.sb-playing { transform: translateY(5px); box-shadow: 0 2px 0 var(--edge), 0 0 22px 6px var(--c); }
.sb-pad { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
.sb-menu { display: flex; flex-direction: column; position: fixed; z-index: 350; background: #161616; border: 1px solid #666; border-radius: 10px; padding: 5px; box-shadow: 0 10px 30px rgba(0,0,0,.7); }
.sb-menu button { background: none; border: 0; color: #fff; font-weight: 900; letter-spacing: 1px; padding: 10px 22px; border-radius: 7px; cursor: pointer; }
.sb-menu button:hover, .sb-menu button:focus-visible { background: #333; }
.sb-drop { position: relative; }
.sb-drop > div { position: absolute; top: calc(100% + 4px); left: 0; right: 0; min-width: 160px; z-index: 300; display: flex; flex-direction: column; gap: 4px; background: #161616; border: 1px solid #666; border-radius: 10px; padding: 5px; box-shadow: 0 10px 30px rgba(0,0,0,.7); }
.sb-drop > div[hidden] { display: none; }
.sb-drop > button { width: 100%; }
@keyframes sbNew { 50% { box-shadow: 0 7px 0 var(--edge), 0 0 24px 9px #fff; } }
.sb-pad.sb-new { animation: sbNew .8s ease-in-out 8; }
#screen-soundboard.sb-disco.active { animation: sbDisco 9s linear infinite; }
.sb-disco h1 { background: linear-gradient(90deg, #ff5ea8, #ffd23f, #4ade80, #38bdf8, #c084fc); -webkit-background-clip: text; background-clip: text; color: transparent; }
@keyframes sbDisco { 0%, 100% { background-color: #1b0a22; } 25% { background-color: #07182b; } 50% { background-color: #0a2118; } 75% { background-color: #261306; } }
@media (prefers-reduced-motion: reduce) { #screen-soundboard.sb-disco.active { animation: none; background-color: #1b0a22; } }
.sb-modal { position: fixed; inset: 0; z-index: 400; background: rgba(0,0,0,.75); display: flex; align-items: center; justify-content: center; padding: 20px; }
.sb-box { background: #161616; border: 2px solid #ef4444; border-radius: 16px; padding: 22px; max-width: 360px; text-align: center; }
.sb-box div { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 16px; }`;

  window.SOUNDBOARD = {
    page: 0, uploads: {}, hidden: {}, cache: {}, render, wav, count: BUILT.length, seconds: i => BUILT[i][0],
    _db() { return typeof getDb === 'function' ? getDb() : null; },
    _el(id) { return document.getElementById(id); },
    _say(t) { const e = this._el('sb-msg'); if (e) e.textContent = t; },
    isAdmin() { return this.name.toLowerCase() === ADMIN; },

    open() {
      this.close();
      this.name = this._el('display-username').textContent.trim() || 'Player';
      this.page = 0; this.stock = false; this.deleting = false; this.disco = false; this._el('screen-soundboard').classList.remove('sb-disco'); this.uploads = {}; this.hidden = {}; this.fresh = new Set(); this.known = null; this.colours = {};
      if (!this._el('sb-css')) { const s = document.createElement('style'); s.id = 'sb-css'; s.textContent = CSS; document.head.appendChild(s); }
      showScreen('soundboard');
      this._el('screen-soundboard').innerHTML =
        '<h1 id="sb-title">COMMUNITY SOUNDBOARD</h1><div class="sb-joins" id="sb-joins" aria-live="polite"></div>' +
        '<div class="sb-bar"><button onclick="SOUNDBOARD.leave()">BACK</button><div class="sb-drop" id="sb-drop"><button onclick="SOUNDBOARD.dropdown()" id="sb-up" aria-haspopup="true" aria-expanded="false">UPLOAD A SOUND &#9662;</button><div id="sb-choices" hidden>' +
        '<button onclick="SOUNDBOARD.dropdown(false); document.getElementById(\'sb-file\').click()">UPLOAD</button><button onclick="SOUNDBOARD.record()">RECORD NOW</button></div></div>' +
        '<button onclick="SOUNDBOARD.toggleDisco()" id="sb-disco" aria-pressed="false">DISCO MODE: OFF</button>' +
        '<button onclick="SOUNDBOARD.toggleStock()" id="sb-stock">STOCK SOUNDS</button>' +
        (this.isAdmin() ? '<button onclick="SOUNDBOARD.toggleDelete()" id="sb-del">DELETE MODE: OFF</button>' : '') +
        '<input type="file" id="sb-file" accept="audio/*" hidden onchange="SOUNDBOARD.pick(this)"></div>' +
        '<div class="sb-msg" id="sb-msg" aria-live="polite">Right-click a button to download or stop (hold it on a phone). Uploads must be 1 to 10 seconds long.</div>' +
        '<div class="sb-grid" id="sb-grid"></div><div class="sb-bar" id="sb-pages"></div>';
      // arrow keys turn the pages: right for the next one, left to go back
      this.keys = e => {
        if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.ctrlKey || e.altKey || e.metaKey) return;
        if (this._el('sb-modal') || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName)) return;   // not while typing
        e.preventDefault(); this.turn(e.key === 'ArrowRight' ? 1 : -1, true);
      };
      document.addEventListener('keydown', this.keys);
      this._draw();
      this._connect();
    },

    _connect() {
      const db = this._db();
      this._joined(this.name);
      if (!db) return this._say('No connection, so only the stock sounds are available.');
      const idx = db.ref('soundboard/index'), hid = db.ref('soundboard/hidden'), joins = db.ref('soundboard/joins');
      idx.on('value', s => this._arrived(s.val() || {}), () => this._say('Could not load the community sounds.'));   // fires again the moment anyone uploads or deletes
      hid.on('value', s => { this.hidden = s.val() || {}; this._draw(); });
      const mine = joins.push(), since = Date.now(), recent = joins.limitToLast(5);
      mine.onDisconnect().remove();
      recent.on('child_added', s => { const j = s.val(); if (j && j.n && s.key !== mine.key && j.t > since - 10000) this._joined(j.n); });
      mine.set({ n: this.name, t: since });
      this.refs = [idx, hid, recent]; this.mine = mine;
    },
    // the live list of uploads. Anything that wasn't there a moment ago flashes so people can spot it.
    _arrived(list) {
      const added = this.known ? Object.keys(list).filter(k => !this.known.has(k)) : [];
      this.known = new Set(Object.keys(list)); this.uploads = list;
      added.forEach(k => { this.fresh.add(k); setTimeout(() => this.fresh.delete(k), 6500); });
      this._draw();
      if (added.length) this._say(this.stock ? 'A new sound was just added to the community board.' : this.page ? 'A new sound was just added. It is on page 1.' : 'A new sound was just added.');
    },
    _joined(n) {
      const box = this._el('sb-joins'); if (!box) return;
      const d = document.createElement('div'); d.textContent = n + ' JOINED COMMUNITY SOUNDBOARD'; box.appendChild(d);
      while (box.children.length > 3) box.firstChild.remove();
      setTimeout(() => d.remove(), 8000);
    },

    close() {
      (this.refs || []).forEach(r => r.off()); this.refs = [];
      if (this.mine) { this.mine.onDisconnect().cancel(); this.mine.remove(); this.mine = null; }
      if (this.keys) { document.removeEventListener('keydown', this.keys); this.keys = null; }
      this.stop(); this.cancelRecording(); this.dropdown(false); this._closeModal(); this._closeMenu();
    },
    leave() { this.close(); showScreen('game'); },
    esc() { if (this.rec) this.cancelRecording(); else if (this._el('sb-choices') && !this._el('sb-choices').hidden) this.dropdown(false); else if (this._el('sb-menu')) this._closeMenu(); else if (this._el('sb-modal')) this._closeModal(); else if (this.stock) this.toggleStock(); else this.leave(); },

    // two boards: what people have uploaded (newest first, so it is seen straight away), and the stock sounds that came with the game
    ids() {
      if (this.stock) return BUILT.map((_, i) => 'b' + i).filter(id => !this.hidden[id]);
      return Object.keys(this.uploads).filter(k => KEY.test(k)).sort((a, b) => ((this.uploads[b] || {}).t || 0) - ((this.uploads[a] || {}).t || 0) || (a < b ? 1 : -1));
    },
    toggleStock() {
      this.stock = !this.stock; this.page = 0;
      this._el('sb-title').textContent = this.stock ? 'STOCK SOUNDS' : 'COMMUNITY SOUNDBOARD';
      const b = this._el('sb-stock'); b.textContent = this.stock ? 'COMMUNITY SOUNDS' : 'STOCK SOUNDS';
      this._draw();
    },
    _draw() {
      const grid = this._el('sb-grid'); if (!grid) return;
      const ids = this.ids(), pages = Math.max(1, Math.ceil(ids.length / PER_PAGE));
      this.page = Math.min(Math.max(0, this.page), pages - 1);
      grid.innerHTML = ''; this._closeMenu();
      ids.slice(this.page * PER_PAGE, (this.page + 1) * PER_PAGE).forEach(id => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'sb-pad' + (this._sounding(id) ? ' sb-playing' : '') + (this.fresh.has(id) ? ' sb-new' : '');
        this._paint(b, id);
        b.setAttribute('aria-label', 'Sound button'); b.dataset.id = id; b.onclick = () => { if (b.dataset.held) delete b.dataset.held; else this.press(id); };
        b.oncontextmenu = e => { e.preventDefault(); const r = b.getBoundingClientRect(); this.menu(id, e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2); };
        // phones have no right click: holding the button does the same (iPhones don't send one for a hold)
        let timer, x = 0, y = 0; const stop = () => clearTimeout(timer);
        b.addEventListener('pointerdown', e => { delete b.dataset.held; stop(); if (e.pointerType === 'mouse') return; x = e.clientX; y = e.clientY; timer = setTimeout(() => { b.dataset.held = '1'; this.menu(id, x, y); }, 550); });
        b.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 12) stop(); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, stop));
        grid.appendChild(b);
      });
      if (!ids.length) grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;opacity:.8">No community sounds yet. Upload the first one.</div>';
      this._el('sb-pages').innerHTML = '<button onclick="SOUNDBOARD.turn(-1)"' + (this.page ? '' : ' disabled') + '>PREVIOUS</button><span>PAGE ' + (this.page + 1) + ' OF ' + pages + '</span>' +
        '<button onclick="SOUNDBOARD.turn(1)"' + (this.page < pages - 1 ? '' : ' disabled') + '>NEXT</button>' +
        (pages > 1 ? '<div style="width:100%;text-align:center;font-size:13px;opacity:.75">Press the RIGHT arrow key for the next page</div>' : '');
    },
    // any colour at all. Kept for the visit, so buttons don't change under your finger when the page redraws
    _paint(b, id) {
      const c = this.colours[id] || (this.colours[id] = [0, 0, 0].map(() => Math.floor(Math.random() * 256)));
      const mix = (to, k) => 'rgb(' + c.map(v => Math.round(v + (to - v) * k)).join(',') + ')';
      [['--c', mix(0, 0)], ['--hi', mix(255, 0.45)], ['--lo', mix(0, 0.45)], ['--edge', mix(0, 0.68)]].forEach(([n, v]) => b.style.setProperty(n, v));
    },
    // the arrow keys go round: right on the last page comes back to the first
    turn(d, round) {
      const pages = Math.max(1, Math.ceil(this.ids().length / PER_PAGE));
      this.page = round ? (this.page + d + pages) % pages : this.page + d; this._draw();
    },

    _audio() {
      const A = window.AudioContext || window.webkitAudioContext;
      const a = this.actx || (this.actx = new A());
      if (a.state === 'suspended') a.resume();
      return a;
    },
    // the sound as a WAV file, built or downloaded the first time it is wanted
    async _bytes(id) {
      if (this.cache[id]) return this.cache[id];
      if (/^b\d+$/.test(id) && BUILT[+id.slice(1)]) return (this.cache[id] = wav(render(+id.slice(1), 22050), 22050));
      const db = this._db(); if (!db || !KEY.test(id)) throw new Error('unavailable');
      const s = (await inTime(db.ref('soundboard/data/' + id).once('value'))).val();
      if (typeof s !== 'string' || s.length > MAX_DATA) throw new Error('bad sound');
      return (this.cache[id] = fromB64(s));
    },
    _decode(buf) { const a = this._audio(); return new Promise((ok, no) => { const p = a.decodeAudioData(buf, ok, no); if (p) p.catch(no); }); },

    async press(id) {
      if (!this.disco) this.stop();   // in disco mode sounds pile up on top of each other
      const turn = this.turnNo || 0;
      if (this.deleting && this.isAdmin()) this._warn(id);
      try {
        const a = this._audio(), buf = await this._decode((await this._bytes(id)).slice(0));
        if (turn !== (this.turnNo || 0)) return;   // stopped, or another button took over, while this one loaded
        if (!this.disco && this.voices.size) this._silence();
        const src = a.createBufferSource(); src.buffer = buf; src.connect(this.disco ? this._mixer(a) : a.destination);
        this._play(src, id);
      } catch (e) { console.error(e); this._say('That sound could not be played.'); }
    },
    // everything that is sounding right now
    voices: new Set(),
    _play(src, id) {
      const v = { src, id };
      this.voices.add(v);
      src.onended = () => { this.voices.delete(v); this._mark(); };
      src.start(0, 0, MAX_SECS);
      if (this.voices.size > 24) { const old = this.voices.values().next().value; this.voices.delete(old); try { old.src.stop(); } catch (e) {} }
      this._mark();
    },
    // keeps a pile of sounds from distorting
    _mixer(a) {
      if (!this.mix) { this.mix = a.createDynamicsCompressor(); this.mix.connect(a.destination); }
      return this.mix;
    },
    _silence() { this.voices.forEach(v => { try { v.src.stop(); } catch (e) {} }); this.voices.clear(); this._mark(); },
    stop() { this.turnNo = (this.turnNo || 0) + 1; this._silence(); },
    _sounding(id) { return [...this.voices].some(v => v.id === id); },
    _mark() { document.querySelectorAll('.sb-pad').forEach(b => b.classList.toggle('sb-playing', this._sounding(b.dataset.id))); },
    toggleDisco() {
      this.disco = !this.disco;
      if (!this.disco) this.stop();
      const b = this._el('sb-disco'); b.classList.toggle('sb-on', this.disco); b.setAttribute('aria-pressed', this.disco); b.textContent = 'DISCO MODE: ' + (this.disco ? 'ON' : 'OFF');
      this._el('screen-soundboard').classList.toggle('sb-disco', this.disco);
      this._say(this.disco ? 'Disco mode: press lots of buttons to play them over each other.' : '');
    },

    // the little right-click menu on a button
    menu(id, x, y) {
      this._closeMenu();
      const m = document.createElement('div'); m.id = 'sb-menu'; m.className = 'sb-menu';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'DOWNLOAD';
      b.onclick = () => { this._closeMenu(); this.download(id); };
      const q = document.createElement('button'); q.type = 'button'; q.textContent = 'STOP';
      q.onclick = () => { this._closeMenu(); this.stop(); };   // silences whatever is playing
      m.append(b, q); this._el('screen-soundboard').appendChild(m);
      m.style.left = Math.max(8, Math.min(x, window.innerWidth - m.offsetWidth - 8)) + 'px';
      m.style.top = Math.max(8, Math.min(y, window.innerHeight - m.offsetHeight - 8)) + 'px';
      this.away = e => { if (!m.contains(e.target)) this._closeMenu(); };
      document.addEventListener('pointerdown', this.away, true); document.addEventListener('scroll', this.away, true);
    },
    _closeMenu() {
      const m = this._el('sb-menu'); if (m) m.remove();
      if (this.away) { document.removeEventListener('pointerdown', this.away, true); document.removeEventListener('scroll', this.away, true); this.away = null; }
    },
    async download(id) {
      try {
        const url = URL.createObjectURL(new Blob([await this._bytes(id)], { type: 'audio/wav' })), a = document.createElement('a');
        a.href = url; a.download = 'soundboard.wav'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch (e) { console.error(e); this._say('Could not download that sound.'); }
    },

    /* ═════ uploading ═════ */
    pick(input) { const f = input.files && input.files[0]; input.value = ''; if (f) this.prepare(f); },
    async prepare(file, recorded) {
      if (this.busy) return;
      if (file.size > 20 * 1024 * 1024) return this._say('That file is too big.');
      this.busy = true; this._say('Checking your sound…');
      try {
        let buf;
        try { buf = await this._decode(await file.arrayBuffer()); } catch (e) { return this._say('That file is not a sound this browser can read. Try an MP3 or WAV.'); }
        const secs = buf.duration;
        if (secs < MIN_SECS) return this._say('Too short: it has to be at least 1 second.');
        if (secs > MAX_SECS + (recorded ? 1 : 0.05)) return this._say('Too long: it can be 10 seconds at most (yours is ' + secs.toFixed(1) + ').');
        // one channel at a modest quality, so it stays small
        const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, off = new O(1, Math.round(Math.min(secs, MAX_SECS) * RATE), RATE), src = off.createBufferSource();
        src.buffer = buf; src.connect(off.destination); src.start();
        const bytes = wav((await off.startRendering()).getChannelData(0), RATE);
        this.pending = bytes;
        this._say('');
        this._modal('Upload this sound?', 'Everyone will be able to hear it and download it. Your name is not saved with it.',
          [['UPLOAD', () => { this.stop(); this.upload(); }, 'sb-danger'], ['LISTEN', null, '', () => this._listen(bytes)]].concat(recorded ? [['RECORD AGAIN', () => { this.stop(); this.record(); }]] : [], [['CANCEL', () => { this.stop(); this.pending = null; }]]));
      } catch (e) { console.error(e); this._say('Could not read that sound.'); }
      finally { this.busy = false; }
    },
    async upload() {
      const bytes = this.pending, db = this._db(); this.pending = null;
      if (!bytes) return;
      if (!db) return this._say('Uploading needs an internet connection.');
      this._say('Uploading…');
      try {
        const ref = db.ref('soundboard/index').push(), id = ref.key;
        await inTime(db.ref('soundboard/data/' + id).set(toB64(bytes)));   // audio first, so a button never points at nothing
        await inTime(ref.set({ t: window.firebase ? firebase.database.ServerValue.TIMESTAMP : Date.now() }));
        this.cache[id] = bytes;
        if (this.stock) this.toggleStock(); this.page = 0; this._draw(); this._say('Uploaded. Your sound is the first button, and everyone can hear it now.');
      } catch (e) { console.error(e); this._say('Upload failed. Try again.'); }
    },

    async _listen(bytes) {
      this.stop();
      const turn = this.turnNo;
      try {
        const a = this._audio(), buf = await this._decode(bytes.slice(0));
        if (turn !== this.turnNo || !this._el('sb-modal')) return;
        const src = a.createBufferSource(); src.buffer = buf; src.connect(a.destination); this._play(src, null);
      } catch (e) { console.error(e); }
    },

    /* ═════ the upload menu and recording with the microphone ═════ */
    dropdown(show) {
      const box = this._el('sb-choices'); if (!box) return;
      const open = show === undefined ? box.hidden : show;
      box.hidden = !open; this._el('sb-up').setAttribute('aria-expanded', open);
      if (this.shut) { document.removeEventListener('pointerdown', this.shut, true); this.shut = null; }
      if (open) { this.shut = e => { if (!this._el('sb-drop').contains(e.target)) this.dropdown(false); }; document.addEventListener('pointerdown', this.shut, true); }
    },
    async record() {
      this.dropdown(false);
      if (this.rec || this.busy) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return this._say('This browser cannot record. Use UPLOAD instead.');
      this.stop();
      const rec = this.rec = { parts: [] };
      this._modal('Waiting for your microphone', 'Allow the microphone if your browser asks.', [['CANCEL', () => this.cancelRecording()]]);
      try {
        rec.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (this.rec !== rec) return rec.stream.getTracks().forEach(t => t.stop());   // cancelled while the browser was still asking
        const m = rec.media = new MediaRecorder(rec.stream);
        m.ondataavailable = e => { if (e.data && e.data.size) rec.parts.push(e.data); };
        m.onstop = () => {
          this._release(rec);
          if (this.rec !== rec) return;   // cancelled: throw it away
          this.rec = null; this._closeModal();
          this.prepare(new Blob(rec.parts, { type: m.mimeType }), true);
        };
        m.start();
        const began = Date.now();
        this._modal('RECORDING', '0.0 of 10 seconds', [['STOP', null, 'sb-danger', () => this.stopRecording()], ['CANCEL', () => this.cancelRecording()]]);
        rec.tick = setInterval(() => {
          const secs = (Date.now() - began) / 1000, p = document.querySelector('#sb-modal p');
          if (p) p.textContent = Math.min(MAX_SECS, secs).toFixed(1) + ' of 10 seconds';
          if (secs >= MAX_SECS) this.stopRecording();
        }, 100);
      } catch (e) {
        console.error(e); this._release(rec);
        if (this.rec !== rec) return;
        this.rec = null; this._closeModal();
        this._say(e && e.name === 'NotAllowedError' ? 'The microphone was blocked. Allow it for this site, then try again.' : 'Could not use a microphone on this device.');
      }
    },
    _release(rec) { clearInterval(rec.tick); if (rec.stream) rec.stream.getTracks().forEach(t => t.stop()); },   // turns the microphone off
    stopRecording() { const r = this.rec; if (r && r.media && r.media.state === 'recording') r.media.stop(); },
    cancelRecording() {
      const r = this.rec; if (!r) return;
      this.rec = null;
      if (r.media && r.media.state === 'recording') r.media.stop();
      this._release(r); this._closeModal();
    },

    /* ═════ deleting (admin only) ═════ */
    toggleDelete() {
      if (!this.isAdmin()) return;
      this.deleting = !this.deleting;
      const b = this._el('sb-del'); b.classList.toggle('sb-on', this.deleting); b.textContent = 'DELETE MODE: ' + (this.deleting ? 'ON' : 'OFF');
      this._say(this.deleting ? 'Press a button to hear it and choose whether to delete it.' : '');
    },
    _warn(id) {
      this._modal('WARNING', 'Delete this sound? It will be removed for everyone and this cannot be undone.', [['DELETE', () => this.remove(id), 'sb-danger'], ['PLAY AGAIN', null, '', () => { this.deleting = false; this.press(id); this.deleting = true; }], ['CANCEL', () => this.stop()]]);
    },
    async remove(id) {
      const db = this._db();
      if (!this.isAdmin() || !KEY.test(id)) return;
      if (!db) return this._say('Deleting needs an internet connection.');
      this.stop();
      try {
        if (/^b\d+$/.test(id)) await inTime(db.ref('soundboard/hidden/' + id).set(true));
        else { await inTime(db.ref('soundboard/index/' + id).remove()); await inTime(db.ref('soundboard/data/' + id).remove()); }
        delete this.cache[id];
        this._say('Sound deleted.');
      } catch (e) { console.error(e); this._say('Could not delete it. Try again.'); }
    },

    // buttons: [label, action (closes the box), class, or an action that keeps the box open]
    _modal(title, text, buttons) {
      this._closeModal();
      const m = document.createElement('div'); m.id = 'sb-modal'; m.className = 'sb-modal';
      const box = document.createElement('div'); box.className = 'sb-box'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', title);
      const h = document.createElement('h2'), p = document.createElement('p'), row = document.createElement('div');
      h.textContent = title; p.textContent = text;
      buttons.forEach(([label, act, cls, stay]) => { const b = document.createElement('button'); b.textContent = label; b.className = cls || ''; b.onclick = stay || (() => { this._closeModal(); act(); }); row.appendChild(b); });
      box.append(h, p, row); m.appendChild(box); this._el('screen-soundboard').appendChild(m);
    },
    _closeModal() { const m = this._el('sb-modal'); if (m) m.remove(); },
  };
})();
