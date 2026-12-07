/* PLANE SIMULATOR — fly, weave round the scenery and land on the runway. Loaded with the page; Three.js is fetched the first time you play. */
(() => {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  let T = null;
  const BASE = 10;               // ground level of the flat parts of every map
  const RWY_LEN = 820, RWY_W = 84;
  const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const wrapPi = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  /* ═════ data ═════ */
  const PLANES = {
    sport: { label: 'Sport Prop', desc: 'Friendly all-rounder', vmax: 95, vstall: 26, pitch: 1.1, roll: 2.2, turn: 0.85, cam: 26, rad: 5, gh: 1.5, wing: 11, brake: 30, stats: [3, 3, 4] },
    stunt: { label: 'Stunt Biplane', desc: 'Twitchy and super agile', vmax: 78, vstall: 20, pitch: 1.6, roll: 3.2, turn: 1.05, cam: 24, rad: 5, gh: 1.5, wing: 9, brake: 28, stats: [2, 5, 3] },
    jet: { label: 'Fighter Jet', desc: 'Blistering speed', vmax: 175, vstall: 48, pitch: 1.25, roll: 3.0, turn: 0.75, cam: 40, rad: 6, gh: 1.8, wing: 11, brake: 38, stats: [5, 4, 2] },
    liner: { label: 'Airliner', desc: 'Big, steady, stately', vmax: 135, vstall: 44, pitch: 0.7, roll: 1.1, turn: 0.42, cam: 80, rad: 15, gh: 3.6, wing: 34, brake: 34, stats: [4, 1, 5] },
  };
  const BODY = ['#e63946', '#ff7a1a', '#ffd23f', '#2ecc71', '#1fb5a9', '#2f9cf0', '#3b4cca', '#8e44ad', '#ff5fa2', '#f4f4f4', '#2b2f38', '#c0c7d1'];
  const STRIPE = ['#ffffff', '#111111', '#ffd23f', '#e63946', '#2f9cf0', '#2ecc71'];

  const MAPS = {
    valley: {
      name: 'Sunny Valley', blurb: 'Rolling hills, blue lakes and farm towns. A gentle first flight.', stars: 1, seed: 7,
      start: [-900, 1500], air: [700, -1500], rwy: 0, alt: 240, ceil: 640, nscale: 420, amp: 26,
      sky: { top: '#1769e0', hor: '#cfeaff' }, fog: [2200, 8200],
      pal: { a: '#4a9a32', b: '#79b94a', rock: '#8b8573', sand: '#dccd94', rockH: 150, snowH: 1e9 },
    },
    city: {
      name: 'Metro City', blurb: 'Skyscrapers, a bay and tight gaps. Thread the towers.', stars: 3, seed: 21,
      start: [1300, 1500], air: [-1000, -1500], rwy: Math.PI / 2, alt: 230, ceil: 640, nscale: 520, amp: 14,
      sky: { top: '#1b72e6', hor: '#d4ebff' }, fog: [2200, 8200],
      pal: { a: '#5f9440', b: '#78a84f', rock: '#8a8a86', sand: '#d9cc9c', rockH: 140, snowH: 1e9 },
    },
    desert: {
      name: 'Pyramid Desert', blurb: 'Giant pyramids, red mesas and hidden oases.', stars: 2, seed: 33,
      start: [100, 1700], air: [-500, -1600], rwy: 0, alt: 250, ceil: 620, nscale: 360, amp: 30,
      sky: { top: '#1a77e8', hor: '#f3e6c4' }, fog: [2000, 7600],
      pal: { a: '#e0bb6e', b: '#efd08a', rock: '#b4673c', sand: '#f0d9a0', rockH: 90, snowH: 1e9 },
    },
    alpine: {
      name: 'Alpine Peaks', blurb: 'Snowy mountains and narrow valleys. Experts only.', stars: 4, seed: 45,
      start: [-1300, 1500], air: [1200, -1500], rwy: Math.PI / 2, alt: 420, ceil: 780, nscale: 500, amp: 40,
      sky: { top: '#1257d4', hor: '#c6e2ff' }, fog: [1700, 7000],
      pal: { a: '#3f8a3a', b: '#5b9f45', rock: '#7d7a78', sand: '#c9bf99', rockH: 260, snowH: 270 },
    },
  };

  /* ═════ noise / rng ═════ */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(i, j, s) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function vnoise(x, z, s) { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, z, s) { return vnoise(x, z, s) * 0.5 + vnoise(x * 2.1, z * 2.1, s + 1) * 0.25 + vnoise(x * 4.3, z * 4.3, s + 2) * 0.125 + vnoise(x * 8.7, z * 8.7, s + 3) * 0.0625; }

  /* ═════ world generation (pure data + height function) ═════ */
  function genWorld(key) {
    const cfg = MAPS[key], R = rng(cfg.seed * 977 + 3), S = 4800;
    const w = { key, cfg, S, mountains: [], lakes: [], flats: [], circles: [], blds: [], pyr: [], trees: [], palms: [], turbs: [], cols: [] };
    w.start = { x: cfg.start[0], z: cfg.start[1] };
    w.air = { x: cfg.air[0], z: cfg.air[1], psi: cfg.rwy };
    w.circles.push({ x: w.start.x, z: w.start.z, r: 450 }, { x: w.air.x, z: w.air.z, r: 1050 });
    w.flats.push({ x: w.air.x, z: w.air.z, r0: 520, r1: 900, tint: '#74ad58', k: 0.8 });
    const rr = (a, b) => a + R() * (b - a);
    const place = (r, pad = 40) => { for (let t = 0; t < 300; t++) { const x = (R() - 0.5) * (S - 700), z = (R() - 0.5) * (S - 700); if (w.circles.every(c => Math.hypot(x - c.x, z - c.z) > c.r + r + pad)) { w.circles.push({ x, z, r }); return { x, z }; } } return null; };
    const addB = (b) => { w.blds.push(b); w.cols.push({ x: b.x, z: b.z, hx: b.w / 2, hz: b.d / 2, top: BASE + b.h + (b.spire || 0) }); };

    if (key === 'valley') {
      for (let i = 0; i < 9; i++) { const r = rr(240, 420), p = place(r * 0.7); if (p) w.mountains.push({ x: p.x, z: p.z, r, h: rr(110, 250), p: 1.4 }); }
      for (let i = 0; i < 4; i++) { const r = rr(230, 360), p = place(r * 0.9); if (p) w.lakes.push({ x: p.x, z: p.z, r }); }
      const roofs = ['#c8553d', '#b8472f', '#8d5a3b', '#6a7fa8'], walls = ['#f2ead6', '#e8dcc0', '#f5f0e6', '#d8c9a8'];
      for (let v = 0; v < 4; v++) {
        const p = place(220, 60); if (!p) continue;
        w.flats.push({ x: p.x, z: p.z, r0: 150, r1: 240, tint: '#7fae5c', k: 0.5 });
        for (let gx = -2; gx <= 2; gx++) for (let gz = -2; gz <= 2; gz++) {
          if (Math.hypot(gx, gz) > 2.3 || R() < 0.25) continue;
          const bw = rr(14, 22), bd = rr(14, 22), bh = rr(9, 15);
          addB({ x: p.x + gx * 48 + rr(-8, 8), z: p.z + gz * 48 + rr(-8, 8), w: bw, d: bd, h: bh, kind: 'house', wall: walls[(R() * 4) | 0], roof: roofs[(R() * 4) | 0], roofH: rr(7, 11) });
        }
        addB({ x: p.x, z: p.z + 4, w: 14, d: 14, h: 30, kind: 'house', wall: '#f4f0e8', roof: '#7a2d2d', roofH: 26, spire: 0 });
      }
      for (let i = 0; i < 6; i++) { const p = place(40, 30); if (p) { w.flats.push({ x: p.x, z: p.z, r0: 25, r1: 70, tint: '#6fa54f', k: 0.4 }); w.turbs.push({ x: p.x, z: p.z }); w.cols.push({ x: p.x, z: p.z, hx: 5, hz: 5, top: BASE + 92 }); } }
    } else if (key === 'city') {
      for (let i = 0; i < 4; i++) { const r = rr(200, 320), p = place(r * 0.8); if (p) w.mountains.push({ x: p.x, z: p.z, r, h: rr(100, 190), p: 1.5 }); }
      w.lakes.push({ x: -1750, z: 300, r: 640 }); w.circles.push({ x: -1750, z: 300, r: 640 });
      w.lakes.push({ x: 1150, z: -1250, r: 460 }); w.circles.push({ x: 1150, z: -1250, r: 460 });
      const wallC = ['#cfd8e3', '#b7c4d4', '#dcd4c4', '#a9b6c6', '#e6e9ee', '#9fb0c4'];
      const districts = [{ x: 350, z: 450, R: 430 }, { x: -450, z: -250, R: 440 }, { x: 850, z: -450, R: 360 }];
      districts.forEach(d => {
        w.circles.push({ x: d.x, z: d.z, r: d.R });
        w.flats.push({ x: d.x, z: d.z, r0: d.R * 1.05, r1: d.R * 1.5, tint: '#7d8288', k: 0.85 });
        for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 6; gz++) {
          const x = d.x + gx * 80 + rr(-10, 10), z = d.z + gz * 80 + rr(-10, 10), dn = Math.hypot(x - d.x, z - d.z) / d.R;
          if (dn > 1 || R() < 0.14) continue;
          if (Math.hypot(x - w.air.x, z - w.air.z) < 1000) continue;
          const bh = clamp(lerp(400, 70, Math.pow(dn, 0.8)) * (0.55 + R() * 0.75), 60, 430);
          addB({ x, z, w: rr(32, 54), d: rr(32, 54), h: bh, kind: 'tower', wall: wallC[(R() * wallC.length) | 0], spire: bh > 250 ? 50 : 0 });
        }
      });
    } else if (key === 'desert') {
      for (let i = 0; i < 6; i++) { const r = rr(230, 330), p = place(r * 0.8); if (p) w.mountains.push({ x: p.x, z: p.z, r, h: rr(320, 520), p: 0.9, cap: rr(190, 300) }); }
      for (let i = 0; i < 3; i++) { const r = rr(150, 250), p = place(r * 0.9); if (p) w.lakes.push({ x: p.x, z: p.z, r, oasis: true }); }
      const giza = place(380, 20);
      if (giza) {
        w.flats.push({ x: giza.x, z: giza.z, r0: 360, r1: 520, tint: '#e6c88a', k: 0.7 });
        [[0, 0, 140, 210], [-230, 120, 105, 160], [200, 160, 72, 110]].forEach(([dx, dz, a, h]) => w.pyr.push({ x: giza.x + dx, z: giza.z + dz, a, h }));
      }
      for (let i = 0; i < 9; i++) { const a = rr(40, 100), p = place(a * 1.5, 30); if (p) { w.flats.push({ x: p.x, z: p.z, r0: a * 1.5, r1: a * 2.4, tint: '#e3c586', k: 0.5 }); w.pyr.push({ x: p.x, z: p.z, a, h: a * rr(1.2, 1.7) }); } }
    } else if (key === 'alpine') {
      const peaks = [];
      for (let t = 0; t < 400 && peaks.length < 14; t++) {
        const r = rr(300, 520), x = (R() - 0.5) * (S - 700), z = (R() - 0.5) * (S - 700);
        if (!w.circles.every(c => Math.hypot(x - c.x, z - c.z) > c.r + r * 0.6)) continue;
        if (peaks.some(q => Math.hypot(x - q.x, z - q.z) < (q.r + r) * 0.62)) continue;
        peaks.push({ x, z, r, h: rr(430, 700), p: 1.35 });
      }
      peaks.forEach(p => { w.mountains.push(p); w.circles.push({ x: p.x, z: p.z, r: p.r * 0.5 }); });
      for (let i = 0; i < 4; i++) { const r = rr(170, 270), p = place(r * 0.9, 20); if (p) w.lakes.push({ x: p.x, z: p.z, r, ice: true }); }
      for (let i = 0; i < 6; i++) {
        const p = place(60, 20); if (!p) continue;
        w.flats.push({ x: p.x, z: p.z, r0: 50, r1: 110, tint: '#8aa97a', k: 0.5 });
        for (let c = 0; c < 3; c++) addB({ x: p.x + rr(-30, 30), z: p.z + rr(-30, 30), w: rr(14, 20), d: rr(14, 20), h: rr(9, 13), kind: 'house', wall: '#8a5a3a', roof: '#f1f4f8', roofH: 9 });
      }
    }

    // height function
    const mts = w.mountains, lks = w.lakes, fls = w.flats, ns = cfg.nscale, amp = cfg.amp, seed = cfg.seed;
    w.H = (x, z) => {
      let h = BASE + (fbm(x / ns, z / ns, seed) - 0.47) * amp;
      for (let i = 0; i < mts.length; i++) {
        const m = mts[i], d = Math.hypot(x - m.x, z - m.z) / m.r; if (d >= 1) continue;
        let v = m.h * Math.pow(1 - d, m.p) * (0.8 + 0.4 * vnoise(x / 70, z / 70, seed + 9));
        if (m.cap) v = Math.min(v, m.cap * (0.96 + 0.08 * vnoise(x / 40, z / 40, 4)));
        h += v;
      }
      for (let i = 0; i < lks.length; i++) {
        const l = lks[i], d = Math.hypot(x - l.x, z - l.z) / l.r; if (d >= 1.2) continue;
        h = lerp(h, -16, sm((1.2 - d) / 0.6));
      }
      for (let i = 0; i < fls.length; i++) {
        const f = fls[i], d = Math.hypot(x - f.x, z - f.z); if (d >= f.r1) continue;
        h = lerp(h, BASE, 1 - sm((d - f.r0) / (f.r1 - f.r0)));
      }
      return h;
    };
    w.G = (x, z) => Math.max(w.H(x, z), 0);
    w.flatAt = (x, z) => { let best = null, bw = 0; for (const f of fls) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r1) { const k = (1 - sm((d - f.r0) / (f.r1 - f.r0))) * f.k; if (k > bw) { bw = k; best = f; } } } return best ? { f: best, k: bw } : null; };

    // airport colliders (tower, terminal, hangars) in runway-local space
    const A = w.air, ps = Math.sin(A.psi), pc = Math.cos(A.psi);
    w.toWorld = (across, along) => ({ x: A.x + ps * along + pc * across, z: A.z + pc * along - ps * across });
    w.airParts = [
      { across: 150, along: -120, wa: 70, wl: 130, h: 22, kind: 'terminal' },
      { across: 150, along: 60, wa: 16, wl: 16, h: 50, kind: 'tower' },
      { across: 215, along: -250, wa: 60, wl: 70, h: 22, kind: 'hangar' },
      { across: 215, along: -170, wa: 60, wl: 70, h: 22, kind: 'hangar' },
      { across: 215, along: 210, wa: 60, wl: 70, h: 22, kind: 'hangar' },
    ];
    w.airParts.forEach(p => {
      const c = w.toWorld(p.across, p.along); p.x = c.x; p.z = c.z;
      const swap = Math.abs(ps) > 0.5; w.cols.push({ x: c.x, z: c.z, hx: (swap ? p.wl : p.wa) / 2, hz: (swap ? p.wa : p.wl) / 2, top: BASE + p.h });
    });

    // trees
    const Rt = rng(cfg.seed + 55), treeN = key === 'alpine' ? 1900 : key === 'desert' ? 0 : 1500;
    for (let t = 0; t < treeN * 4 && w.trees.length < treeN; t++) {
      const x = (Rt() - 0.5) * (S - 200), z = (Rt() - 0.5) * (S - 200), h = w.H(x, z);
      if (h < 12 || h > (key === 'alpine' ? 300 : 90)) continue;
      if (w.flatAt(x, z)) continue;
      if (fbm(x / 260, z / 260, cfg.seed + 7) < (key === 'city' ? 0.62 : 0.46)) continue;
      const e = 14; if (Math.abs(w.H(x + e, z) - h) > 7 || Math.abs(w.H(x, z + e) - h) > 7) continue;
      w.trees.push({ x, y: h, z, s: 0.7 + Rt() * 0.9, c: Rt() });
    }
    if (key === 'desert') for (const l of lks) for (let i = 0; i < 16; i++) { const a = Rt() * 6.283, d = l.r * (0.95 + Rt() * 0.35); const x = l.x + Math.cos(a) * d, z = l.z + Math.sin(a) * d, h = w.H(x, z); if (h > 1 && h < 14) w.palms.push({ x, y: h, z, s: 0.8 + Rt() * 0.6 }); }
    return w;
  }

  /* ═════ textures & shared helpers (need THREE) ═════ */
  const cache = {};
  function cloudTex(seed) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'), r = rng(seed);
    for (let i = 0; i < 16; i++) {
      const x = 44 + r() * 168, y = 78 + r() * 34 - Math.abs(x - 128) * 0.28, rad = 26 + r() * 36;
      const gr = g.createRadialGradient(x, y, 2, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.6, 'rgba(250,252,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-atop';
    const sh = g.createLinearGradient(0, 70, 0, 150); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(140,165,205,.5)');
    g.fillStyle = sh; g.fillRect(0, 0, 256, 160);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  function winTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#e8edf3'; g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) {
      const gr = g.createLinearGradient(0, j * 16 + 3, 0, j * 16 + 14); gr.addColorStop(0, '#6aa0d6'); gr.addColorStop(1, '#274566');
      g.fillStyle = gr; g.fillRect(i * 16 + 3, j * 16 + 3, 10, 11);
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function grainTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = rng(5);
    g.fillStyle = '#ccc'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { const v = 150 + r() * 105 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(r() * 128, r() * 128, 2 + r() * 5, 2 + r() * 5); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function runwayTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'), r = rng(9);
    g.fillStyle = '#34373d'; g.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 1500; i++) { const v = 40 + r() * 28 | 0; g.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 6) + ')'; g.fillRect(r() * 256, r() * 1024, 2 + r() * 8, 2 + r() * 8); }
    g.fillStyle = '#f2f2f2';
    g.fillRect(8, 0, 5, 1024); g.fillRect(243, 0, 5, 1024);
    for (let y = 120; y < 920; y += 64) g.fillRect(124, y, 8, 34);
    for (const base of [24, 1000 - 134]) for (let i = 0; i < 8; i++) { g.fillRect(34 + i * 24, base, 11, 110); }
    g.fillRect(40, 190, 176, 8); g.fillRect(40, 820, 176, 8);
    g.font = 'bold 70px Arial'; g.textAlign = 'center'; g.save(); g.translate(128, 300); g.rotate(Math.PI); g.fillText('09', 0, 0); g.restore(); g.fillText('27', 128, 760);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  function puffTex(inner) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, inner); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  function makeSky(cfg) {
    const top = new T.Color(cfg.top), hor = new T.Color(cfg.hor);
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: top }, hor: { value: hor }, sun: { value: new T.Vector3(-0.45, 0.62, 0.35).normalize() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sun; varying vec3 vP; void main(){ vec3 d = normalize(vP); float h = clamp(d.y, 0.0, 1.0); vec3 c = mix(hor, top, pow(h, 0.5)); if (d.y < 0.0) c = mix(hor, hor * 0.92, clamp(-d.y * 4.0, 0.0, 1.0)); float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.93, 0.75) * (pow(s, 900.0) * 6.0 + pow(s, 14.0) * 0.28); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}',
    });
    const mesh = new T.Mesh(new T.SphereGeometry(5200, 32, 16), m); mesh.renderOrder = -10; mesh.frustumCulled = false; return mesh;
  }

  /* ═════ aircraft models ═════ */
  function buildPlane(type, bodyCol, stripeCol) {
    const std = (c, r = 0.35, m = 0.3) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: T.DoubleSide });
    const body = std(bodyCol, 0.3, 0.35), accent = std(stripeCol, 0.35, 0.2);
    const dark = std('#1a1d24', 0.6, 0.3), steel = std('#aab2bd', 0.3, 0.8);
    const glass = new T.MeshStandardMaterial({ color: '#a6d8ff', roughness: 0.05, metalness: 0.7, transparent: true, opacity: 0.7 });
    const propM = new T.MeshStandardMaterial({ color: '#1a1d24', transparent: true, opacity: 0.55, side: T.DoubleSide }), discM = new T.MeshBasicMaterial({ color: '#222', transparent: true, opacity: 0.12, side: T.DoubleSide, depthWrite: false });
    const root = new T.Group(), gear = new T.Group(); root.add(gear);
    const add = (m, parent = root) => { m.castShadow = true; parent.add(m); return m; };
    const lathe = (pts, mat) => { const g = new T.LatheGeometry(pts.map(([r, z]) => new T.Vector2(r, z)), 28); g.rotateX(Math.PI / 2); return new T.Mesh(g, mat); };
    const flat = (pts, th, mat, y = 0) => { const sh = new T.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, th / 2 + y, 0); return new T.Mesh(g, mat); };
    const fin = (pts, th, mat, x = 0, y = 0, z = 0, rz = 0) => { const sh = new T.Shape(); pts.forEach(([u, v], i) => i ? sh.lineTo(u, v) : sh.moveTo(u, v)); sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); g.rotateY(-Math.PI / 2); const m = new T.Mesh(g, mat); m.position.set(x, y, z); m.rotation.z = rz; return m; };
    const cyl = (r1, r2, h, mat, x, y, z, ax = 'z') => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 18), mat); if (ax === 'z') m.rotation.x = Math.PI / 2; m.position.set(x, y, z); return m; };
    const wheel = (x, y, z, r = 0.38, wd = 0.22) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, wd, 14), dark); m.rotation.z = Math.PI / 2; m.position.set(x, y, z); add(m, gear); const s = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1, 6), steel); s.position.set(x, y + 0.5, z); gear.add(s); };
    const out = { root, body, accent, spin: null, glow: null, type };
    if (type === 'sport') {
      add(lathe([[0, -5], [0.25, -4.6], [0.55, -3], [0.85, -1], [0.95, 0.6], [0.9, 2], [0.7, 3.3], [0.35, 4.1], [0, 4.3]], body));
      add(lathe([[0.97, -1.6], [0.99, -0.4], [0.97, 0.2]].map(([r, z]) => [r + 0.02, z]), accent));
      add(flat([[-5.5, 0.4], [-5.5, -0.5], [-1, -1], [1, -1], [5.5, -0.5], [5.5, 0.4], [1, 1.5], [-1, 1.5]], 0.18, body, -0.4));
      add(flat([[-5.5, 0.4], [-5.5, -0.5], [-4.5, -0.55], [-4.5, 0.4]], 0.2, accent, -0.4)); add(flat([[5.5, 0.4], [5.5, -0.5], [4.5, -0.55], [4.5, 0.4]], 0.2, accent, -0.4));
      add(flat([[-2.3, -4.9], [-2.3, -4.3], [-0.5, -3.6], [0.5, -3.6], [2.3, -4.3], [2.3, -4.9]], 0.12, body, 0.1));
      add(fin([[-3.4, 0.8], [-4.9, 2.2], [-5.0, 2.2], [-4.9, 0.8]].map(([u, v]) => [u, v]), 0.12, body, 0, 0.5, 0)); add(fin([[-4.6, 1.9], [-5.1, 2.3], [-4.7, 2.3]], 0.13, accent, 0, 0.5, 0));
      const can = new T.Mesh(new T.SphereGeometry(0.7, 20, 14), glass); can.scale.set(0.8, 0.75, 1.5); can.position.set(0, 0.85, 0.45); add(can);
      const sp = new T.Mesh(new T.ConeGeometry(0.4, 0.8, 18), accent); sp.rotation.x = Math.PI / 2; sp.position.set(0, 0, 4.55); add(sp);
      const prop = new T.Group(); prop.position.set(0, 0, 4.9); prop.add(new T.Mesh(new T.BoxGeometry(0.2, 3.6, 0.05), propM)); prop.add(new T.Mesh(new T.CircleGeometry(1.85, 28), discM)); root.add(prop); out.spin = prop;
      wheel(-1.2, -1.45, 0.9); wheel(1.2, -1.45, 0.9); wheel(0, -0.9, -4.3, 0.22, 0.14);
    } else if (type === 'stunt') {
      add(lathe([[0, -4.4], [0.18, -4.1], [0.45, -2.6], [0.75, -0.8], [0.82, 0.6], [0.78, 1.6], [0, 1.7]], body));
      add(cyl(0.95, 0.95, 1.5, accent, 0, 0, 2.3)); add(cyl(0.8, 0.95, 0.4, steel, 0, 0, 3.15));
      add(lathe([[0.84, -1.4], [0.86, -0.4], [0.84, 0.1]], accent));
      const wing = [[-4.8, 0.9], [-4.8, -0.9], [4.8, -0.9], [4.8, 0.9]];
      add(flat(wing, 0.14, body, 1.25)); add(flat(wing, 0.14, body, -0.55));
      add(flat([[-4.8, 0.9], [-4.8, -0.9], [-4.1, -0.9], [-4.1, 0.9]], 0.16, accent, 1.25)); add(flat([[4.8, 0.9], [4.8, -0.9], [4.1, -0.9], [4.1, 0.9]], 0.16, accent, 1.25));
      [[-2.4, 0.5], [2.4, 0.5], [-2.4, -0.5], [2.4, -0.5]].forEach(([x, z]) => { const s = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.85, 6), dark); s.position.set(x, 0.35, z); add(s); });
      add(flat([[-2, -4.3], [-2, -3.5], [2, -3.5], [2, -4.3]], 0.1, body, 0.1));
      add(fin([[-3.2, 0.5], [-4.4, 1.9], [-4.5, 1.9], [-4.4, 0.5]], 0.12, body, 0, 0.5, 0)); add(fin([[-4.1, 1.5], [-4.55, 1.95], [-4.2, 1.95]], 0.13, accent, 0, 0.5, 0));
      const ck = new T.Mesh(new T.SphereGeometry(0.28, 12, 10), new T.MeshStandardMaterial({ color: '#e0b090' })); ck.position.set(0, 0.95, -0.3); add(ck);
      const prop = new T.Group(); prop.position.set(0, 0, 3.5); prop.add(new T.Mesh(new T.BoxGeometry(0.18, 3.2, 0.05), propM)); prop.add(new T.Mesh(new T.CircleGeometry(1.6, 28), discM)); root.add(prop); out.spin = prop;
      wheel(-1.1, -1.5, 0.9); wheel(1.1, -1.5, 0.9);
    } else if (type === 'jet') {
      add(lathe([[0, -8], [0.5, -7.8], [0.9, -6], [1.15, -3], [1.2, 0], [0.95, 3], [0.5, 6], [0.2, 7.4], [0, 7.9]], body));
      add(lathe([[1.22, -4.4], [1.24, -3.4], [1.22, -2.8]], accent));
      add(flat([[0, 2.8], [5.7, -4.4], [5.7, -6.2], [1.2, -6.2], [-1.2, -6.2], [-5.7, -6.2], [-5.7, -4.4]], 0.16, body, -0.15));
      add(flat([[5.7, -4.4], [5.7, -6.2], [4.4, -6.2], [4.8, -4.9]], 0.18, accent, -0.15)); add(flat([[-5.7, -4.4], [-5.7, -6.2], [-4.4, -6.2], [-4.8, -4.9]], 0.18, accent, -0.15));
      add(flat([[0, -5.2], [3.3, -7.4], [3.3, -8.3], [-3.3, -8.3], [-3.3, -7.4]], 0.12, body, 0));
      [-1, 1].forEach(s => { add(fin([[-5.6, 0.9], [-7.2, 3.1], [-8.2, 3.1], [-8.0, 0.9]], 0.14, body, s * 1.0, 0.7, 0, -s * 0.3)); add(fin([[-7.0, 2.6], [-7.3, 3.2], [-8.2, 3.2], [-8.1, 2.6]], 0.15, accent, s * 1.0 - s * 0.16, 0.7, 0, -s * 0.3)); });
      const can = new T.Mesh(new T.SphereGeometry(0.7, 20, 14), glass); can.scale.set(0.85, 0.72, 2.3); can.position.set(0, 1.0, 2.7); add(can);
      [-1, 1].forEach(s => add(new T.Mesh(new T.BoxGeometry(0.55, 0.7, 2.2), dark)).position.set(s * 1.25, -0.05, 0.6));
      add(cyl(0.85, 0.7, 1.2, dark, 0, 0, -8.1));
      const gl = new T.Mesh(new T.ConeGeometry(0.62, 3.2, 14), new T.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.85, toneMapped: false })); gl.rotation.x = -Math.PI / 2; gl.position.set(0, 0, -9.9); root.add(gl); out.glow = gl;
      wheel(-1.4, -1.5, 0.5, 0.42); wheel(1.4, -1.5, 0.5, 0.42); wheel(0, -1.4, 4.2, 0.3, 0.18);
    } else {
      add(lathe([[0, -17], [0.6, -16.6], [1.3, -14], [2, -9], [2.25, -3], [2.25, 8], [1.9, 13], [1.1, 16], [0.4, 17.1], [0, 17.3]], body));
      add(lathe([[2.27, -4], [2.28, -2.6], [2.27, -1.8]].map(([r, z]) => [r, z + 0]), accent));
      add(lathe([[2.27, 12.4], [2.2, 12.9], [2.0, 13.3]], dark));
      add(flat([[0, 3], [17, -8], [17, -10.2], [2, -7], [-2, -7], [-17, -10.2], [-17, -8]], 0.5, body, -1.2));
      add(flat([[17, -8], [17, -10.2], [15.2, -9.7], [15.6, -8.3]], 0.52, accent, -1.2)); add(flat([[-17, -8], [-17, -10.2], [-15.2, -9.7], [-15.6, -8.3]], 0.52, accent, -1.2));
      add(flat([[0, -12], [7, -16.2], [7, -17.6], [-7, -17.6], [-7, -16.2]], 0.3, body, 0.2));
      add(fin([[-10, 2.2], [-13.6, 10], [-17.4, 10], [-16.6, 2.2]], 0.45, body, 0, 0, 0)); add(fin([[-13.2, 8], [-13.8, 10.1], [-17.5, 10.1], [-17.1, 8]], 0.47, accent, 0, 0, 0));
      [-1, 1].forEach(s => { add(cyl(1.25, 1.25, 4.6, accent, s * 6.6, -2.3, -1.4)); add(cyl(1.0, 1.0, 0.3, dark, s * 6.6, -2.3, 1.0)); });
      const wn = new T.InstancedMesh(new T.BoxGeometry(0.06, 0.55, 0.7), dark, 60); const mm = new T.Matrix4(); let n = 0;
      for (let z = -11; z <= 11; z += 1.4) for (const s of [-1, 1]) { mm.makeTranslation(s * 2.2, 0.7, z); wn.setMatrixAt(n++, mm); }
      wn.count = n; root.add(wn);
      const cp = new T.Mesh(new T.BoxGeometry(1.8, 0.45, 0.9), dark); cp.position.set(0, 0.9, 14.6); cp.rotation.x = -0.35; root.add(cp);
      wheel(-1.9, -2.9, 1.5, 0.85, 0.5); wheel(1.9, -2.9, 1.5, 0.85, 0.5); wheel(-3.2, -3.0, -1.5, 0.85, 0.5); wheel(3.2, -3.0, -1.5, 0.85, 0.5); wheel(0, -2.9, 12.5, 0.6, 0.4);
    }
    out.setColors = (b, s) => { body.color.set(b); accent.color.set(s); };
    return out;
  }

  /* ═════ the game ═════ */
  const PLANE = {
    state: 'menu', planeKey: 'sport', body: '#e63946', stripe: '#ffffff', invert: false, mapKey: 'valley',
    keys: {}, running: false, renderer: null, mode: null, pl: null,

    open() {
      try {
        const g = k => localStorage.getItem(k);
        if (PLANES[g('pg_plane_type')]) this.planeKey = g('pg_plane_type');
        if (g('pg_plane_body')) this.body = g('pg_plane_body');
        if (g('pg_plane_stripe')) this.stripe = g('pg_plane_stripe');
        this.invert = g('pg_plane_invert') === '1';
      } catch (e) {}
      const me = document.getElementById('display-username').textContent.trim();
      if (me) postSystemMsg(me + ' JOINED PLANE SIMULATOR');
      showScreen('plane');
      this._dom();
      this._ui('<div class="ps-center"><div class="ps-logo sm">PLANE SIMULATOR</div><div class="ps-sub">Loading the sky…</div></div>');
      this._loadThree().then(() => {
        if (!document.getElementById('screen-plane').classList.contains('active')) return;
        try { this._init(); } catch (e) { console.error(e); this._ui('<div class="ps-center"><div class="ps-logo sm">Oops</div><div class="ps-sub">Couldn\'t start the 3D engine on this device.</div><div class="ps-foot"><button class="ps-ghost" onclick="PLANE.quit()">BACK</button></div></div>'); }
      }).catch(() => this._ui('<div class="ps-center"><div class="ps-logo sm">Offline?</div><div class="ps-sub">Couldn\'t load the 3D library. Check your connection.</div><div class="ps-foot"><button class="ps-ghost" onclick="PLANE.quit()">BACK</button></div></div>'));
    },
    _loadThree() {
      if (window.THREE) { T = window.THREE; return Promise.resolve(); }
      return new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = THREE_URL;
        s.onload = () => { T = window.THREE; res(); }; s.onerror = () => { s.remove(); rej(); };
        document.head.appendChild(s);
      });
    },
    quit() { this.cleanup(); showScreen('game'); },
    esc() {
      if (this.state === 'maps') this.toHome();
      else if (['ready', 'fly', 'rollout', 'crashed', 'landed'].includes(this.state)) this.toHome();
      else this.quit();
    },
    cleanup() {
      this.running = false; cancelAnimationFrame(this._raf);
      if (this._off) { this._off(); this._off = null; }
      this._audio(false);
      [this.menuScene, this.worldScene].forEach(sc => sc && sc.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      }));
      if (this._env) { this._env.dispose(); this._env = null; }
      if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
      this.renderer = this.menuScene = this.worldScene = this.camera = this.mode = this.pl = this.world = null;
      this.keys = {}; this.state = 'menu';
    },

    /* ── DOM scaffolding ── */
    _dom() {
      if (!document.getElementById('ps-css')) { const st = document.createElement('style'); st.id = 'ps-css'; st.textContent = CSS; document.head.appendChild(st); }
      const s = document.getElementById('screen-plane');
      if (!document.getElementById('plane-view')) s.innerHTML = '<div id="plane-view"></div><div id="ps-hud" class="ps-layer"></div><div id="ps-ui" class="ps-layer"></div>';
    },
    _ui(html) { document.getElementById('ps-ui').innerHTML = html; },
    _fmtT(t) { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); },
    _best(k) { try { return Number(localStorage.getItem('pg_plane_best_' + k)) || 0; } catch (e) { return 0; } },

    /* ── three setup ── */
    _init() {
      this.cleanup();
      const view = document.getElementById('plane-view');
      T.ColorManagement.legacyMode = false;
      const r = this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.setSize(view.clientWidth || innerWidth, view.clientHeight || innerHeight);
      r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      view.appendChild(r.domElement);
      this.camera = new T.PerspectiveCamera(60, r.domElement.clientWidth / r.domElement.clientHeight, 0.5, 12000);
      this._bind();
      this._buildMenuScene();
      this.state = 'menu'; this._home();
      this.running = true;
      let last = performance.now();
      const loop = now => {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        try { if (this.mode === 'menu') this._menuFrame(dt, now / 1000); else this._worldFrame(dt, now / 1000); } catch (e) { console.error(e); }
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    },
    _bind() {
      const down = e => {
        if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
        this.keys[e.code] = true;
        if (e.code === 'KeyR' && this.mode === 'world' && !e.repeat) this.startMap(this.mapKey);
        if (e.code === 'KeyI' && !e.repeat) { this.invert = !this.invert; try { localStorage.setItem('pg_plane_invert', this.invert ? '1' : '0'); } catch (x) {} this._warn(this.invert ? 'Pitch inverted' : 'Pitch normal', 1.2); }
        if (e.code === 'KeyM' && !e.repeat) { this._muted = !this._muted; this._audio(!this._muted && this.mode === 'world'); }
      };
      const up = e => { this.keys[e.code] = false; };
      const blur = () => { this.keys = {}; };
      const resize = () => { const v = document.getElementById('plane-view'); if (!this.renderer || !v || !v.clientWidth) return; this.renderer.setSize(v.clientWidth, v.clientHeight); this.camera.aspect = v.clientWidth / v.clientHeight; this.camera.updateProjectionMatrix(); };
      document.addEventListener('keydown', down); document.addEventListener('keyup', up);
      window.addEventListener('blur', blur); window.addEventListener('resize', resize);
      this._off = () => { document.removeEventListener('keydown', down); document.removeEventListener('keyup', up); window.removeEventListener('blur', blur); window.removeEventListener('resize', resize); };
    },
    _lights(sc, cfg) {
      sc.add(new T.HemisphereLight(0xcfe6ff, 0x8a9a6a, 0.85));
      const sun = new T.DirectionalLight(0xfff1d8, 2.6); sun.position.set(-450, 620, 350);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      const c = sun.shadow.camera; c.left = c.bottom = -320; c.right = c.top = 320; c.near = 10; c.far = 1800; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
      sc.add(sun, sun.target); sc.userData.sun = sun;
      const sky = makeSky(cfg); sc.add(sky); sc.userData.sky = sky;
      sc.fog = new T.Fog(new T.Color(cfg.hor), cfg.fogN || 2200, cfg.fogF || 8200);
      if (!this._env || this._envKey !== cfg.top + cfg.hor) {
        if (this._env) this._env.dispose();
        const pm = new T.PMREMGenerator(this.renderer), tmp = new T.Scene(); tmp.add(makeSky(cfg));
        this._env = pm.fromScene(tmp, 0.02); pm.dispose(); this._envKey = cfg.top + cfg.hor;
      }
      sc.environment = this._env.texture;
    },
    _clouds(sc, n, spread, y0, y1, big, minR) {
      const texs = [cloudTex(1), cloudTex(2), cloudTex(3)], R = rng(99), list = [];
      for (let i = 0; i < n; i++) {
        const sp = new T.Sprite(new T.SpriteMaterial({ map: texs[i % 3], transparent: true, depthWrite: false, opacity: 0.96, toneMapped: false }));
        const s = (big ? 1.5 : 1) * (180 + R() * 340);
        sp.scale.set(s, s * 0.62, 1); let cx = (R() - 0.5) * spread, cz = (R() - 0.5) * spread; if (minR) { const a = R() * 6.283, d = minR + R() * (spread / 2 - minR); cx = Math.cos(a) * d; cz = Math.sin(a) * d; }
        sp.position.set(cx, y0 + R() * (y1 - y0), cz);
        sp.userData.v = 3 + R() * 6; sc.add(sp); list.push(sp);
      }
      sc.userData.clouds = list; sc.userData.spread = spread;
    },

    /* ── menu scene: bright sky, clouds and your plane ── */
    _buildMenuScene() {
      const cfg = { top: '#0f5fe0', hor: '#bfe3ff', fogN: 1600, fogF: 9000 };
      const sc = this.menuScene = new T.Scene();
      this._lights(sc, cfg);
      sc.userData.sun.shadow.camera.left = sc.userData.sun.shadow.camera.bottom = -40; sc.userData.sun.shadow.camera.right = sc.userData.sun.shadow.camera.top = 40;
      sc.userData.sun.position.set(-30, 50, 25);
      this._clouds(sc, 34, 2600, -120, 420, false, 380);
      // a few close fluffy ones framing the plane
      const t = cloudTex(4); [[-95, -34, -60, 110], [100, -40, -40, 130], [10, -60, 20, 150], [-150, 30, -190, 150], [160, 20, -170, 160]].forEach(([x, y, z, s]) => {
        const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.97, toneMapped: false })); sp.scale.set(s, s * 0.62, 1); sp.position.set(x, y, z); sp.userData.v = 1.5; sc.userData.clouds.push(sp); sc.add(sp);
      });
      this._menuPlane();
      this.mode = 'menu';
    },
    _menuPlane() {
      const sc = this.menuScene;
      if (this.mp) { sc.remove(this.mp.root); }
      this.mp = buildPlane(this.planeKey, this.body, this.stripe);
      const s = 14 / Math.max(10, PLANES[this.planeKey].wing * 1.3); this.mp.root.scale.setScalar(this.planeKey === 'liner' ? 0.62 : this.planeKey === 'jet' ? 1.35 : 1.8);
      this.mp.root.traverse(o => { if (o.isMesh) { o.castShadow = false; } });
      sc.add(this.mp.root);
    },
    _menuFrame(dt, t) {
      const sc = this.menuScene, cam = this.camera, mp = this.mp;
      mp.root.rotation.y += dt * 0.5; mp.root.rotation.z = Math.sin(t * 0.8) * 0.06; mp.root.rotation.x = Math.sin(t * 0.6) * 0.04; mp.root.position.y = Math.sin(t * 1.1) * 0.5;
      if (mp.spin) mp.spin.rotation.z += dt * 40;
      if (mp.glow) mp.glow.scale.set(1, 1 + Math.sin(t * 30) * 0.1, 1);
      const wide = (this.renderer.domElement.clientWidth || innerWidth) > 900;
      cam.position.set(Math.sin(t * 0.1) * 4, 0.5, wide ? 25 : 34); cam.lookAt(0, 4.5, 0);
      sc.userData.clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > sc.userData.spread / 2) c.position.x -= sc.userData.spread; });
      sc.userData.sky.position.copy(cam.position);
      this.renderer.render(sc, cam);
    },

    /* ── home / map menus ── */
    _home() {
      this.state = 'menu'; this.mode = 'menu'; this._audio(false);
      document.getElementById('ps-hud').innerHTML = '';
      const planes = Object.entries(PLANES).map(([k, p]) => '<button class="ps-card' + (k === this.planeKey ? ' on' : '') + '" onclick="PLANE.setPlane(\'' + k + '\')"><b>' + p.label + '</b><small>' + p.desc + '</small>' +
        ['SPEED', 'AGILITY', 'EASY LANDING'].map((n, i) => '<span class="ps-bar"><em>' + n + '</em><i><u style="width:' + p.stats[i] * 20 + '%"></u></i></span>').join('') + '</button>').join('');
      const sw = (list, cur, fn) => list.map(c => '<button class="ps-sw' + (c.toLowerCase() === cur.toLowerCase() ? ' on' : '') + '" style="background:' + c + '" onclick="PLANE.' + fn + '(\'' + c + '\')"></button>').join('');
      this._ui('<div class="ps-home">' +
        '<div class="ps-head"><div class="ps-logo">PLANE<br>SIMULATOR</div><div class="ps-sub">Pick your aircraft, paint it your way, then take to the skies.</div></div>' +
        '<div class="ps-side ps-left"><div class="ps-lab">AIRCRAFT</div>' + planes + '</div>' +
        '<div class="ps-side ps-right"><div class="ps-lab">BODY COLOUR</div><div class="ps-sws">' + sw(BODY, this.body, 'setBody') + '</div>' +
        '<label class="ps-custom">Custom <input type="color" value="' + this.body + '" oninput="PLANE.setBody(this.value,true)"></label>' +
        '<div class="ps-lab">STRIPE COLOUR</div><div class="ps-sws">' + sw(STRIPE, this.stripe, 'setStripe') + '</div>' +
        '<div class="ps-lab">CONTROLS</div><div class="ps-keys"><span><b>↑ ↓</b> pitch</span><span><b>← →</b> bank</span><span><b>W S</b> throttle</span><span><b>Q E</b> rudder</span></div>' +
        '<button class="ps-toggle" onclick="PLANE.toggleInvert()">Pitch: ' + (this.invert ? '↑ climbs (inverted)' : '↓ climbs (flight stick)') + '</button></div>' +
        '<div class="ps-foot"><button class="ps-play" onclick="PLANE.toMaps()">PLAY</button><button class="ps-ghost" onclick="PLANE.quit()">EXIT</button></div></div>');
    },
    setPlane(k) { this.planeKey = k; try { localStorage.setItem('pg_plane_type', k); } catch (e) {} this._menuPlane(); this._home(); },
    setBody(c, live) { this.body = c; try { localStorage.setItem('pg_plane_body', c); } catch (e) {} this.mp.setColors(this.body, this.stripe); if (!live) this._home(); },
    setStripe(c) { this.stripe = c; try { localStorage.setItem('pg_plane_stripe', c); } catch (e) {} this.mp.setColors(this.body, this.stripe); this._home(); },
    toggleInvert() { this.invert = !this.invert; try { localStorage.setItem('pg_plane_invert', this.invert ? '1' : '0'); } catch (e) {} this._home(); },
    toHome() { this._disposeWorld(); this._home(); },
    toMaps() {
      this.state = 'maps';
      const art = {
        valley: '<svg viewBox="0 0 240 150"><defs><linearGradient id="a1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a7fe8"/><stop offset="1" stop-color="#cfeaff"/></linearGradient></defs><rect width="240" height="150" fill="url(#a1)"/><circle cx="190" cy="34" r="14" fill="#fff6c8"/><path d="M0 110 Q50 70 100 100 T240 90 V150 H0Z" fill="#6fb04a"/><path d="M0 125 Q70 100 130 122 T240 112 V150 H0Z" fill="#4a9a32"/><ellipse cx="150" cy="128" rx="40" ry="9" fill="#3b9be0"/><rect x="40" y="102" width="14" height="10" fill="#f2ead6"/><path d="M37 102 47 94 57 102Z" fill="#c8553d"/><rect x="62" y="106" width="12" height="9" fill="#e8dcc0"/><path d="M59 106 68 99 77 106Z" fill="#b8472f"/></svg>',
        city: '<svg viewBox="0 0 240 150"><defs><linearGradient id="a2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f76e6"/><stop offset="1" stop-color="#d4ebff"/></linearGradient></defs><rect width="240" height="150" fill="url(#a2)"/><g fill="#7e90a8"><rect x="20" y="70" width="26" height="80"/><rect x="52" y="40" width="24" height="110"/><rect x="82" y="80" width="30" height="70"/><rect x="118" y="30" width="22" height="120"/><rect x="146" y="64" width="28" height="86"/><rect x="180" y="86" width="40" height="64"/></g><g fill="#b9c8dc"><rect x="26" y="78" width="6" height="8"/><rect x="58" y="52" width="6" height="8"/><rect x="124" y="44" width="6" height="8"/><rect x="152" y="76" width="6" height="8"/></g><rect y="132" width="240" height="18" fill="#3b9be0"/></svg>',
        desert: '<svg viewBox="0 0 240 150"><defs><linearGradient id="a3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a7fe8"/><stop offset="1" stop-color="#f6e8c6"/></linearGradient></defs><rect width="240" height="150" fill="url(#a3)"/><circle cx="196" cy="34" r="16" fill="#fff3c0"/><path d="M0 120 Q60 92 120 112 T240 104 V150 H0Z" fill="#efd08a"/><path d="M40 118 100 54 160 118Z" fill="#d9a85a"/><path d="M100 54 160 118 118 118Z" fill="#b9833c"/><path d="M130 118 170 76 215 118Z" fill="#e3b96a"/><path d="M0 132 Q80 112 150 130 T240 124 V150 H0Z" fill="#e8c27a"/></svg>',
        alpine: '<svg viewBox="0 0 240 150"><defs><linearGradient id="a4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1257d4"/><stop offset="1" stop-color="#c6e2ff"/></linearGradient></defs><rect width="240" height="150" fill="url(#a4)"/><path d="M-10 150 60 36 130 150Z" fill="#7d7a78"/><path d="M60 36 85 76 70 70 60 82 48 70 38 76Z" fill="#fff"/><path d="M80 150 160 20 240 150Z" fill="#6c6a6c"/><path d="M160 20 188 66 172 58 160 74 146 58 132 66Z" fill="#fff"/><path d="M0 150 Q60 126 120 142 T240 136 V150Z" fill="#3f8a3a"/></svg>',
      };
      const cards = Object.entries(MAPS).map(([k, m]) => {
        const b = this._best(k);
        return '<button class="ps-map" onclick="PLANE.startMap(\'' + k + '\')"><div class="ps-art">' + art[k] + '</div><b>' + m.name + '</b><small>' + m.blurb + '</small><span class="ps-stars">' + '★'.repeat(m.stars) + '<i>' + '★'.repeat(4 - m.stars) + '</i></span><span class="ps-bestt">' + (b ? 'Best ' + this._fmtT(b) : 'No landing yet') + '</span></button>';
      }).join('');
      this._ui('<div class="ps-maps"><div class="ps-logo sm">CHOOSE YOUR MAP</div><div class="ps-sub">Find the airport and land on the runway. Follow the arrow!</div><div class="ps-grid">' + cards + '</div><div class="ps-foot"><button class="ps-ghost" onclick="PLANE.toHome()">← BACK</button></div></div>');
    },

    /* ── building a map ── */
    _disposeWorld() {
      const sc = this.worldScene; if (!sc) return;
      sc.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach(m => { if (m.map && !m.userData.keepMap) m.map.dispose(); m.dispose(); }); });
      this.worldScene = null; this.world = null; this.pl = null; this.mode = 'menu'; this.parts = [];
    },
    startMap(key) {
      this._disposeWorld();
      this.mapKey = key;
      this._ui('<div class="ps-center"><div class="ps-logo sm">' + MAPS[key].name.toUpperCase() + '</div><div class="ps-sub">Building the world…</div></div>');
      setTimeout(() => {
        if (!this.renderer) return;
        try { this._buildWorld(key); this._launch(); } catch (e) { console.error(e); this._ui('<div class="ps-center"><div class="ps-logo sm">Oops</div><div class="ps-sub">Something went wrong building the map.</div><div class="ps-foot"><button class="ps-ghost" onclick="PLANE.toHome()">BACK</button></div></div>'); }
      }, 40);
    },
    _buildWorld(key) {
      const w = this.world = genWorld(key), cfg = w.cfg, S = w.S;
      const sc = this.worldScene = new T.Scene();
      this._lights(sc, { top: cfg.sky.top, hor: cfg.sky.hor, fogN: cfg.fog[0], fogF: cfg.fog[1] });
      this.anims = [];
      // terrain
      const N = 240, geo = new T.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position, cnt = pos.count, hs = new Float32Array(cnt), col = new Float32Array(cnt * 3), V = N + 1, cell = S / N;
      for (let i = 0; i < cnt; i++) { hs[i] = w.H(pos.getX(i), pos.getZ(i)); pos.setY(i, hs[i]); }
      const pal = cfg.pal, ca = new T.Color(pal.a), cb = new T.Color(pal.b), cr = new T.Color(pal.rock), cs = new T.Color(pal.sand), snow = new T.Color('#f4f8ff'), tmp = new T.Color(), tmp2 = new T.Color();
      for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
        const k = j * V + i, x = pos.getX(k), z = pos.getZ(k), h = hs[k];
        const hx = hs[j * V + Math.min(V - 1, i + 1)] - hs[j * V + Math.max(0, i - 1)], hz = hs[Math.min(V - 1, j + 1) * V + i] - hs[Math.max(0, j - 1) * V + i];
        const slope = Math.hypot(hx, hz) / (2 * cell), n = fbm(x / 90, z / 90, 3);
        tmp.copy(ca).lerp(cb, n * 1.2 - 0.2);
        if (h < 6.5) tmp.lerp(cs, sm((6.5 - h) / 5) * (h < -2 ? 1 : 0.9));
        const rk = clamp((slope - 0.34) * 3.4, 0, 1), rh = sm((h - pal.rockH) / 110);
        tmp.lerp(cr, Math.max(rk, rh) * (0.85 + 0.15 * n));
        if (h > pal.snowH) tmp.lerp(snow, sm((h - pal.snowH - 20 * (n - 0.4)) / 35) * (1 - clamp((slope - 0.8) * 1.5, 0, 0.6)));
        const fl = w.flatAt(x, z); if (fl) { tmp2.set(fl.f.tint); tmp.lerp(tmp2, fl.k); }
        const sh = 0.93 + 0.14 * n; col[k * 3] = tmp.r * sh; col[k * 3 + 1] = tmp.g * sh; col[k * 3 + 2] = tmp.b * sh;
      }
      geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
      const grain = grainTex(); grain.repeat.set(260, 260);
      const terrain = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, map: grain, roughness: 0.95, metalness: 0 })); terrain.receiveShadow = true; terrain.frustumCulled = false; sc.add(terrain);
      // water
      const wm = new T.Mesh(new T.PlaneGeometry(S * 1.6, S * 1.6), new T.MeshStandardMaterial({ color: cfg.sky.top === '#1257d4' ? '#3d8ec0' : '#1d86d4', roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.9, envMapIntensity: 1.4 }));
      wm.rotation.x = -Math.PI / 2; wm.position.y = 0; sc.add(wm); this.water = wm;
      // ice on alpine lakes
      w.lakes.filter(l => l.ice).forEach(l => { const m = new T.Mesh(new T.CircleGeometry(l.r * 0.78, 40), new T.MeshStandardMaterial({ color: '#cfe9f7', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.55 })); m.rotation.x = -Math.PI / 2; m.position.set(l.x, 0.3, l.z); sc.add(m); });
      // distant surround (so the map edge is not a cliff into nothing)
      const ring = new T.Mesh(new T.RingGeometry(S / 2 * 1.0, S * 3, 48, 1), new T.MeshStandardMaterial({ color: pal.a, roughness: 1 })); ring.rotation.x = -Math.PI / 2; ring.position.y = BASE - 2; ring.material.color.set(cfg.fog ? pal.a : pal.a); sc.add(ring);

      // buildings
      const wt = winTex(), mats = {};
      const matFor = c => mats[c] || (mats[c] = new T.MeshStandardMaterial({ map: wt, color: c, roughness: 0.3, metalness: 0.3, userData: { keepMap: true } }));
      const spireMat = new T.MeshStandardMaterial({ color: '#c7ccd4', roughness: 0.4, metalness: 0.7 });
      const houseG = new T.BoxGeometry(1, 1, 1), roofG = new T.ConeGeometry(0.72, 1, 4); roofG.rotateY(Math.PI / 4);
      w.blds.forEach(b => {
        if (b.kind === 'tower') {
          const g = new T.BoxGeometry(b.w, b.h, b.d), uv = g.attributes.uv;
          for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; if (f === 2 || f === 3) uv.setXY(k, 0.03, 0.03); else uv.setXY(k, uv.getX(k) * (f < 2 ? b.d : b.w) / 24, uv.getY(k) * b.h / 36); }
          const m = new T.Mesh(g, matFor(b.wall)); m.position.set(b.x, BASE + b.h / 2, b.z); m.castShadow = m.receiveShadow = true; sc.add(m);
          if (b.spire) { const s = new T.Mesh(new T.CylinderGeometry(0.5, 1.2, b.spire, 6), spireMat); s.position.set(b.x, BASE + b.h + b.spire / 2, b.z); s.castShadow = true; sc.add(s); }
        } else {
          const m = new T.Mesh(houseG, new T.MeshStandardMaterial({ color: b.wall, roughness: 0.8 })); m.scale.set(b.w, b.h, b.d); m.position.set(b.x, BASE + b.h / 2, b.z); m.castShadow = m.receiveShadow = true; sc.add(m);
          const r = new T.Mesh(roofG, new T.MeshStandardMaterial({ color: b.roof, roughness: 0.7 })); r.scale.set(b.w * 1.45, b.roofH, b.d * 1.45); r.position.set(b.x, BASE + b.h + b.roofH / 2, b.z); r.castShadow = true; sc.add(r);
        }
      });
      // pyramids
      if (w.pyr.length) {
        const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#e2bb73'; g.fillRect(0, 0, 64, 256);
        for (let y = 0; y < 256; y += 14) { g.fillStyle = 'rgba(120,80,30,.35)'; g.fillRect(0, y, 64, 2); for (let x = (y / 14 % 2) * 16; x < 64; x += 32) g.fillRect(x, y, 2, 14); }
        const pt = new T.CanvasTexture(c); pt.encoding = T.sRGBEncoding; pt.wrapS = pt.wrapT = T.RepeatWrapping;
        w.pyr.forEach(p => {
          const gm = new T.ConeGeometry(p.a * Math.SQRT2, p.h, 4, 1, true); gm.rotateY(Math.PI / 4);
          const m = new T.Mesh(gm, new T.MeshStandardMaterial({ map: pt.clone(), color: '#f2d79a', roughness: 0.9, side: T.DoubleSide })); m.material.map.repeat.set(2, p.h / 40); m.material.map.needsUpdate = true;
          m.position.set(p.x, BASE + p.h / 2, p.z); m.castShadow = m.receiveShadow = true; sc.add(m);
        });
      }
      // trees
      if (w.trees.length) {
        const tg = new T.ConeGeometry(6, 22, 7), im = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ roughness: 0.9 }), w.trees.length), mm = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color();
        const greens = key === 'alpine' ? ['#245a30', '#2d6b3a', '#1f4d2c'] : key === 'city' ? ['#3f7d34', '#4f9040'] : ['#2f7a2e', '#3f9238', '#4aa040'];
        w.trees.forEach((t, i) => { mm.compose(new T.Vector3(t.x, t.y + 9.5 * t.s, t.z), q, new T.Vector3(t.s, t.s * (0.9 + t.c * 0.4), t.s)); im.setMatrixAt(i, mm); c.set(greens[(t.c * greens.length) | 0]); im.setColorAt(i, c); });
        sc.add(im);
      }
      if (w.palms.length) {
        const tr = new T.InstancedMesh(new T.CylinderGeometry(0.7, 1.1, 16, 6), new T.MeshStandardMaterial({ color: '#7a5a38' }), w.palms.length), cr = new T.InstancedMesh(new T.IcosahedronGeometry(6, 0), new T.MeshStandardMaterial({ color: '#3f9a3a', roughness: 0.8 }), w.palms.length), mm = new T.Matrix4(), q = new T.Quaternion();
        w.palms.forEach((t, i) => { mm.compose(new T.Vector3(t.x, t.y + 8 * t.s, t.z), q, new T.Vector3(t.s, t.s, t.s)); tr.setMatrixAt(i, mm); mm.compose(new T.Vector3(t.x, t.y + 17 * t.s, t.z), q, new T.Vector3(t.s * 1.2, t.s * 0.5, t.s * 1.2)); cr.setMatrixAt(i, mm); });
        sc.add(tr, cr);
      }
      // wind turbines
      w.turbs.forEach(t => {
        const pole = new T.Mesh(new T.CylinderGeometry(1.3, 2.4, 80, 10), new T.MeshStandardMaterial({ color: '#f2f4f7', roughness: 0.5 })); pole.position.set(t.x, BASE + 40, t.z); pole.castShadow = true; sc.add(pole);
        const rot = new T.Group(); rot.position.set(t.x, BASE + 82, t.z + 3); for (let b = 0; b < 3; b++) { const bl = new T.Mesh(new T.BoxGeometry(2, 26, 0.6), new T.MeshStandardMaterial({ color: '#f2f4f7' })); bl.position.y = 13; const pv = new T.Group(); pv.rotation.z = b * 2.094; pv.add(bl); rot.add(pv); } sc.add(rot); this.anims.push(dt => { rot.rotation.z += dt * 1.2; });
      });
      // clouds around the sky
      this._clouds(sc, 150, 7000, 280, 1150, false);
      this._airport(sc, w);
      // explosion pool
      this._fxTex = puffTex('rgba(255,200,90,1)'); this._smokeTex = puffTex('rgba(70,70,75,.9)');
      this.fx = [];
      // marker beacon above the runway
      const A = w.air, beam = new T.Mesh(new T.CylinderGeometry(7, 7, 900, 20, 1, true), new T.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, toneMapped: false, fog: false }));
      beam.position.set(A.x, BASE + 450, A.z); sc.add(beam);
      const arrow = new T.Mesh(new T.ConeGeometry(22, 48, 4), new T.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false })); arrow.rotation.x = Math.PI; sc.add(arrow);
      this.anims.push((dt, t) => { arrow.position.set(A.x, BASE + 140 + Math.sin(t * 2.4) * 8, A.z); arrow.rotation.y = t * 1.5; });
    },
    _airport(sc, w) {
      const A = w.air, ps = A.psi, g = new T.Group(); g.position.set(A.x, 0, A.z); g.rotation.y = ps; sc.add(g);
      const rt = runwayTex(), rm = new T.Mesh(new T.PlaneGeometry(RWY_W, RWY_LEN), new T.MeshStandardMaterial({ map: rt, roughness: 0.85 }));
      rm.rotation.x = -Math.PI / 2; rm.position.y = BASE + 0.25; rm.receiveShadow = true; g.add(rm);
      // plane-local: plane's +Z = along. PlaneGeometry after rotateX(-90): its original +Y maps to -Z, so flip so texture numbers read along +Z
      rm.rotation.z = Math.PI;
      const apron = new T.Mesh(new T.BoxGeometry(300, 0.4, 300), new T.MeshStandardMaterial({ color: '#6a6f78', roughness: 0.9 })); apron.position.set(190, BASE + 0.15, -60); apron.receiveShadow = true; g.add(apron);
      const taxi = new T.Mesh(new T.BoxGeometry(26, 0.35, RWY_LEN - 60), new T.MeshStandardMaterial({ color: '#4a4e55', roughness: 0.9 })); taxi.position.set(100, BASE + 0.2, 0); taxi.receiveShadow = true; g.add(taxi);
      const white = new T.MeshStandardMaterial({ color: '#f1f3f6', roughness: 0.5 }), glassM = new T.MeshStandardMaterial({ color: '#7fb4de', roughness: 0.1, metalness: 0.6 }), roofM = new T.MeshStandardMaterial({ color: '#c44a3a', roughness: 0.6 }), grey = new T.MeshStandardMaterial({ color: '#b8bec8', roughness: 0.6, metalness: 0.2 });
      w.airParts.forEach(p => {
        if (p.kind === 'terminal') {
          const b = new T.Mesh(new T.BoxGeometry(p.wa, p.h, p.wl), white); b.position.set(p.across, BASE + p.h / 2, p.along); b.castShadow = b.receiveShadow = true; g.add(b);
          const gl = new T.Mesh(new T.BoxGeometry(p.wa + 0.6, p.h * 0.4, p.wl - 8), glassM); gl.position.set(p.across, BASE + p.h * 0.55, p.along); g.add(gl);
          const rf = new T.Mesh(new T.BoxGeometry(p.wa + 8, 2, p.wl + 8), roofM); rf.position.set(p.across, BASE + p.h + 1, p.along); rf.castShadow = true; g.add(rf);
        } else if (p.kind === 'tower') {
          const sh = new T.Mesh(new T.CylinderGeometry(5, 7, p.h, 14), white); sh.position.set(p.across, BASE + p.h / 2, p.along); sh.castShadow = true; g.add(sh);
          const cab = new T.Mesh(new T.CylinderGeometry(11, 8, 11, 14), glassM); cab.position.set(p.across, BASE + p.h + 5, p.along); g.add(cab);
          const cap = new T.Mesh(new T.CylinderGeometry(12.5, 12.5, 2, 14), roofM); cap.position.set(p.across, BASE + p.h + 11.5, p.along); g.add(cap);
        } else {
          const hg = new T.CylinderGeometry(p.wa / 2, p.wa / 2, p.wl, 20, 1, false, 0, Math.PI); hg.rotateZ(Math.PI / 2); hg.rotateY(0);
          const h = new T.Mesh(new T.CylinderGeometry(p.wl / 2, p.wl / 2, p.wa, 22, 1, false, 0, Math.PI), grey); h.rotation.x = Math.PI / 2; h.rotation.z = Math.PI / 2; h.scale.y = 1; h.position.set(p.across, BASE, p.along);
          h.scale.set(1, 1, p.h / (p.wl / 2)); h.castShadow = h.receiveShadow = true; g.add(h);
        }
      });
      // edge lights
      const lg = new T.SphereGeometry(1.2, 8, 6), li = new T.InstancedMesh(lg, new T.MeshBasicMaterial({ color: '#fff3b0', toneMapped: false }), 64), mm = new T.Matrix4(); let n = 0;
      for (let z = -RWY_LEN / 2 + 10; z <= RWY_LEN / 2 - 10; z += 40) for (const s of [-1, 1]) { mm.makeTranslation(s * (RWY_W / 2 + 2), BASE + 1, z); li.setMatrixAt(n++, mm); }
      li.count = n; g.add(li);
      // approach lights: red/white at both ends
      for (const e of [-1, 1]) for (let i = 1; i <= 8; i++) { const m = new T.Mesh(lg, new T.MeshBasicMaterial({ color: i % 2 ? '#ff4a3a' : '#ffffff', toneMapped: false })); m.position.set(0, BASE + 1.2, e * (RWY_LEN / 2 + i * 22)); g.add(m); }
    },

    /* ── starting a flight ── */
    _launch() {
      const w = this.world, cfg = w.cfg, spec = PLANES[this.planeKey];
      if (this.pl) this.worldScene.remove(this.pl.m.root);
      const m = buildPlane(this.planeKey, this.body, this.stripe);
      this.worldScene.add(m.root);
      const psi0 = Math.atan2(w.air.x - w.start.x, w.air.z - w.start.z) + (Math.random() - 0.5) * 0.5;
      this.pl = { m, x: w.start.x, y: cfg.alt, z: w.start.z, psi: psi0, p: 0, r: 0, v: spec.vstall * 1.9, thr: 0.65, t: 0, vy: 0, alive: true, ground: false };
      this.cam = { psi: psi0, p: 0 };
      this.state = 'ready'; this.mode = 'world'; this.readyT = 3.2; this.time = 0; this.msgT = 0;
      this._hud(); this._ui('');
      document.getElementById('ps-count').textContent = '3';
      this._audio(!this._muted);
      this._placeCamera(1);
    },
    _hud() {
      document.getElementById('ps-hud').innerHTML =
        '<div class="ps-stats"><div class="ps-stat"><small>SPEED</small><b id="ps-spd">0</b><i>km/h</i></div><div class="ps-stat"><small>ALTITUDE</small><b id="ps-alt">0</b><i>m</i></div><div class="ps-stat"><small>TIME</small><b id="ps-time">0:00.0</b></div></div>' +
        '<div class="ps-thr"><small>THROTTLE</small><div class="ps-thr-bar"><div id="ps-thrf"></div></div><b id="ps-thrv">65%</b></div>' +
        '<button class="ps-hudbtn" onclick="PLANE.toHome()">MENU</button>' +
        '<div id="ps-mark"><svg viewBox="0 0 40 40"><path d="M20 4 36 34 20 27 4 34Z" fill="#ffd23f" stroke="#7a5a00" stroke-width="2.5" stroke-linejoin="round"/></svg><span id="ps-mark-t"></span></div>' +
        '<div id="ps-nose"></div><div id="ps-warn"></div>' +
        '<div id="ps-land"><div class="ps-lab">LANDING CHECK</div><div id="ps-l1"></div><div id="ps-l2"></div><div id="ps-l3"></div><div id="ps-l4"></div></div>' +
        '<div id="ps-count"></div>' +
        '<div class="ps-help"><b>↑↓</b> pitch · <b>←→</b> bank · <b>W S</b> throttle · <b>Q E</b> rudder · <b>R</b> restart · <b>I</b> invert · <b>M</b> sound</div>';
    },
    _warn(txt, secs) { const e = document.getElementById('ps-warn'); if (!e) return; e.textContent = txt; e.style.opacity = txt ? 1 : 0; this.msgT = secs || 0.2; },

    /* ── per-frame ── */
    _worldFrame(dt, t) {
      const sc = this.worldScene; if (!sc || !this.pl) { return; }
      const P = this.pl, spec = PLANES[this.planeKey];
      if (this.state === 'ready') {
        this.readyT -= dt; const n = Math.ceil(this.readyT);
        const e = document.getElementById('ps-count'); if (e) e.textContent = this.readyT > 0 ? String(n) : (this.readyT > -0.8 ? 'GO!' : '');
        if (this.readyT <= 0) this.state = 'fly';
      } else if (this.state === 'fly') { this._fly(dt, spec); this.time += dt; if (this.time > 0.9 && this.time < 1.4) { const e = document.getElementById('ps-count'); if (e) e.textContent = ''; } }
      else if (this.state === 'rollout') { this._rollout(dt, spec); this.time += dt; }
      // fx, anims
      this.anims.forEach(f => f(dt, t));
      this._fxUpdate(dt);
      sc.userData.clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 3500) c.position.x -= 7000; });
      if (this.water) { this.water.material.opacity = 0.88 + Math.sin(t * 0.8) * 0.02; }
      // model pose
      const m = P.m;
      if (P.alive) {
        m.root.visible = true; m.root.position.set(P.x, P.y, P.z); m.root.rotation.set(-P.p, P.psi, P.r, 'YXZ');
        if (m.spin) m.spin.rotation.z += dt * (20 + P.thr * 60); if (m.glow) { m.glow.visible = P.thr > 0.15; m.glow.scale.set(1, 0.5 + P.thr * 1.1 + Math.random() * 0.1, 1); }
      } else m.root.visible = false;
      this._placeCamera(dt);
      const sun = sc.userData.sun; sun.position.set(P.x - 450, P.y + 620, P.z + 350); sun.target.position.set(P.x, P.y, P.z);
      sc.userData.sky.position.copy(this.camera.position);
      this._hudFrame(spec);
      if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) { const e = document.getElementById('ps-warn'); if (e) e.style.opacity = 0; } }
      this._audioUpdate(spec);
      this.renderer.render(sc, this.camera);
    },
    _fly(dt, spec) {
      const P = this.pl, w = this.world, cfg = w.cfg, k = this.keys;
      let pin = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0); if (this.invert) pin = -pin;
      const rin = ((k.ArrowRight || k.KeyD) ? 1 : 0) - ((k.ArrowLeft || k.KeyA) ? 1 : 0), yin = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);
      if (k.KeyW) P.thr = Math.min(1, P.thr + 0.5 * dt); if (k.KeyS) P.thr = Math.max(0, P.thr - 0.5 * dt);
      // controls
      P.p = clamp(P.p + pin * spec.pitch * dt, -1.2, 1.2);
      const rt = rin * 1.15, dr = spec.roll * dt; P.r += clamp(rt - P.r, -dr, dr);
      P.psi -= (spec.turn * Math.sin(P.r) + yin * 0.45) * dt;
      // speed
      const idle = spec.vstall * 0.6, vT = idle + P.thr * (spec.vmax - idle);
      P.v += (vT - P.v) * 0.45 * dt - Math.sin(P.p) * 18 * dt; P.v = clamp(P.v, 0, spec.vmax * 1.25);
      // stall: nose drops and the plane sinks
      const stall = clamp(1 - P.v / spec.vstall, 0, 1); let sink = stall * 30 + (1 - Math.cos(P.r)) * P.v * 0.12;
      if (stall > 0) P.p = Math.max(-0.7, P.p - stall * 1.1 * dt);
      // ceiling
      if (P.y > cfg.ceil) { P.p -= clamp((P.y - cfg.ceil) * 0.004, 0, 0.8) * dt * 4; if (P.p > 0.1) P.p = lerp(P.p, 0.1, 0.1); }
      // keep inside the map
      const lim = 2450, out = Math.max(Math.abs(P.x), Math.abs(P.z));
      if (out > lim) { const want = Math.atan2(-P.x, -P.z); P.psi += wrapPi(want - P.psi) * Math.min(1, 1.4 * dt); }
      const cp = Math.cos(P.p), fx = Math.sin(P.psi) * cp, fy = Math.sin(P.p), fz = Math.cos(P.psi) * cp;
      P.x += fx * P.v * dt; P.z += fz * P.v * dt; P.vy = fy * P.v - sink; P.y += P.vy * dt;
      // warnings
      let warn = '';
      if (stall > 0.05) warn = 'STALL! Speed up and nose down';
      else if (out > lim) warn = 'TURN BACK — leaving the map';
      else if (P.y > cfg.ceil - 20) warn = 'MAX ALTITUDE';
      else { const ahead = w.G(P.x + fx * P.v * 3, P.z + fz * P.v * 3), ah2 = w.G(P.x + fx * P.v * 1.6, P.z + fz * P.v * 1.6); if (P.y - 18 < Math.max(ahead, ah2) && P.y < 800 && this._distAir() > 500) warn = 'PULL UP!'; }
      if (warn) this._warn(warn, 0.15);
      // collisions
      const gh = spec.gh, rad = spec.rad, A = w.air, ps = Math.sin(A.psi), pc = Math.cos(A.psi);
      const dxa = P.x - A.x, dza = P.z - A.z, along = dxa * ps + dza * pc, across = dxa * pc - dza * ps;
      const onRwy = Math.abs(along) < RWY_LEN / 2 && Math.abs(across) < RWY_W / 2 - 2;
      const surface = onRwy ? BASE + 0.25 : w.G(P.x, P.z);
      if (P.y - gh <= surface) {
        if (onRwy) { const c = this._landCheck(); if (c.ok) return this._touchdown(c); return this._crash(c.reason); }
        return this._crash(w.H(P.x, P.z) < 0 ? 'Splash! You flew into the water.' : 'You hit the ground. Land on the runway!');
      }
      // wing tips & terrain around (not over the runway)
      if (!onRwy) {
        const hw = spec.wing * 0.45, rx = Math.cos(P.psi), rz = -Math.sin(P.psi);
        for (const s of [-1, 1]) { const wx = P.x + rx * hw * s * Math.cos(P.r), wz = P.z + rz * hw * s * Math.cos(P.r), wy = P.y - Math.sin(P.r) * hw * s * -1; if (wy - 0.8 <= w.G(wx, wz)) return this._crash(w.H(wx, wz) < 0 ? 'Splash! A wing clipped the water.' : 'A wing hit the ground.'); }
      }
      for (const c of w.cols) {
        if (Math.abs(P.x - c.x) < c.hx + rad * 0.6 && Math.abs(P.z - c.z) < c.hz + rad * 0.6 && P.y - gh * 0.5 < c.top) return this._crash('You crashed into a building!');
      }
      for (const p of w.pyr) {
        const rel = P.y - BASE - gh * 0.5; if (rel < p.h) { const half = p.a * (1 - Math.max(0, rel) / p.h) + rad * 0.5; if (Math.abs(P.x - p.x) < half && Math.abs(P.z - p.z) < half) return this._crash('You flew into a pyramid!'); }
      }
    },
    _distAir() { const w = this.world, P = this.pl; return Math.hypot(P.x - w.air.x, P.z - w.air.z); },
    _landCheck() {
      const P = this.pl, spec = PLANES[this.planeKey], A = this.world.air;
      const vLand = spec.vstall * 1.75, vs = P.vy;
      const d = wrapPi(P.psi - A.psi), dm = Math.abs(d) > Math.PI / 2 ? Math.PI - Math.abs(d) : Math.abs(d);
      const c = { vLand, speedOK: P.v <= vLand, vsOK: vs >= -9, levelOK: Math.abs(P.r) < 0.35, alignOK: dm < 0.5, pitchOK: P.p > -0.17 && P.p < 0.5, vs, dm };
      c.ok = c.speedOK && c.vsOK && c.levelOK && c.alignOK && c.pitchOK;
      c.reason = !c.speedOK ? 'Too fast! Slow down below ' + Math.round(vLand * 3.6) + ' km/h before touching down.' : !c.vsOK ? 'Too steep! Come in gently — a slow, shallow descent.' : !c.levelOK ? 'Wings were not level when you touched down.' : !c.alignOK ? 'You were not lined up with the runway.' : 'Nose angle was wrong — keep the nose slightly up.';
      return c;
    },
    _touchdown(c) {
      const P = this.pl; this.state = 'rollout'; P.ground = true; P.td = { v: P.v, vs: -c.vs };
      this._warn('TOUCHDOWN! Braking…', 2);
    },
    _rollout(dt, spec) {
      const P = this.pl, w = this.world, A = w.air;
      P.thr = 0; P.v = Math.max(0, P.v - spec.brake * dt); P.p = lerp(P.p, 0, 1 - Math.exp(-5 * dt)); P.r = lerp(P.r, 0, 1 - Math.exp(-5 * dt));
      P.x += Math.sin(P.psi) * P.v * dt; P.z += Math.cos(P.psi) * P.v * dt; P.y = BASE + 0.25 + spec.gh; P.vy = 0;
      const ps = Math.sin(A.psi), pc = Math.cos(A.psi), dx = P.x - A.x, dz = P.z - A.z, along = dx * ps + dz * pc, across = dx * pc - dz * ps;
      if (Math.abs(across) > RWY_W / 2 + 10 || Math.abs(along) > RWY_LEN / 2 + 70) return this._crash('You ran off the runway!');
      if (P.v < 3) this._win();
    },
    _win() {
      this.state = 'landed'; const P = this.pl, td = P.td, vs = td.vs, b = this._best(this.mapKey);
      const rating = vs < 2.5 ? 'BUTTER SMOOTH' : vs < 5.5 ? 'SMOOTH LANDING' : 'FIRM LANDING', stars = vs < 2.5 ? 3 : vs < 5.5 ? 2 : 1;
      let nb = false; if (!b || this.time < b) { nb = true; try { localStorage.setItem('pg_plane_best_' + this.mapKey, this.time.toFixed(2)); } catch (e) {} }
      this._warn('', 0); this._audio(false);
      this._ui('<div class="ps-end win"><div class="ps-logo sm">SAFELY LANDED!</div><div class="ps-rate">' + rating + ' <span>' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</span></div>' +
        '<div class="ps-sub">' + MAPS[this.mapKey].name + ' · Time ' + this._fmtT(this.time) + (nb ? ' · NEW BEST!' : ' · Best ' + this._fmtT(b)) + '<br>Touchdown ' + Math.round(td.v * 3.6) + ' km/h · sink rate ' + vs.toFixed(1) + ' m/s</div>' +
        '<div class="ps-foot"><button class="ps-play sm" onclick="PLANE.startMap(\'' + this.mapKey + '\')">FLY AGAIN</button><button class="ps-ghost" onclick="PLANE.toMaps()">MAPS</button><button class="ps-ghost" onclick="PLANE.toHome()">HANGAR</button></div></div>');
    },
    _crash(reason) {
      const P = this.pl; if (!P.alive) return; P.alive = false; this.state = 'crashed';
      this._boom(P.x, P.y, P.z); this._warn('', 0); this._audio(false); this._thud();
      setTimeout(() => {
        if (this.state !== 'crashed') return;
        this._ui('<div class="ps-end"><div class="ps-logo sm bad">CRASHED!</div><div class="ps-sub">' + reason + '</div><div class="ps-foot"><button class="ps-play sm" onclick="PLANE.startMap(\'' + this.mapKey + '\')">TRY AGAIN</button><button class="ps-ghost" onclick="PLANE.toMaps()">MAPS</button><button class="ps-ghost" onclick="PLANE.toHome()">HANGAR</button></div></div>');
      }, 1300);
    },
    _boom(x, y, z) {
      const sc = this.worldScene;
      for (let i = 0; i < 44; i++) {
        const smoke = i > 24, sp = new T.Sprite(new T.SpriteMaterial({ map: smoke ? this._smokeTex : this._fxTex, transparent: true, depthWrite: false, blending: smoke ? T.NormalBlending : T.AdditiveBlending, toneMapped: false }));
        sp.position.set(x, y, z); const s = smoke ? 26 + Math.random() * 26 : 16 + Math.random() * 20; sp.scale.set(s, s, 1);
        const a = Math.random() * 6.28, up = Math.random() * 0.9 + 0.1, v = 18 + Math.random() * 50;
        sc.add(sp); this.fx.push({ sp, vx: Math.cos(a) * v, vy: up * v * 0.9, vz: Math.sin(a) * v, life: 0, max: smoke ? 3 : 1.4, s });
      }
    },
    _fxUpdate(dt) {
      for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.life += dt; const k = f.life / f.max; f.sp.position.x += f.vx * dt; f.sp.position.y += f.vy * dt; f.sp.position.z += f.vz * dt; f.vx *= 0.97; f.vz *= 0.97; f.vy *= 0.97; f.sp.material.opacity = Math.max(0, 1 - k); f.sp.scale.setScalar(f.s * (1 + k * 1.2)); if (k >= 1) { this.worldScene.remove(f.sp); f.sp.material.dispose(); this.fx.splice(i, 1); } }
    },
    _placeCamera(dt) {
      const P = this.pl, spec = PLANES[this.planeKey], c = this.cam, cam = this.camera; if (!P) return;
      const kk = 1 - Math.exp(-5 * dt);
      if (P.alive || this.state === 'crashed') {
        if (P.alive) { c.psi += wrapPi(P.psi - c.psi) * kk; c.p = lerp(c.p, P.p * 0.55, kk); } else c.psi += dt * 0.6;
      }
      const dist = spec.cam, cp = Math.cos(c.p), bx = Math.sin(c.psi) * cp, by = Math.sin(c.p), bz = Math.cos(c.psi) * cp;
      let tx = P.x - bx * dist, ty = P.y - by * dist + dist * 0.2, tz = P.z - bz * dist;
      const w = this.world; ty = Math.max(ty, w.G(tx, tz) + 4);
      if (dt >= 1) cam.position.set(tx, ty, tz); else cam.position.lerp(new T.Vector3(tx, ty, tz), 1 - Math.exp(-9 * dt));
      cam.lookAt(P.x + bx * dist * 0.5, P.y + by * dist * 0.5 + dist * 0.03, P.z + bz * dist * 0.5);
      const f = 62 + clamp((P.v - spec.vstall) / spec.vmax, 0, 1) * 14; if (Math.abs(cam.fov - f) > 0.1) { cam.fov = lerp(cam.fov, f, 0.05); cam.updateProjectionMatrix(); }
    },

    /* ── HUD ── */
    _hudFrame(spec) {
      const P = this.pl, w = this.world, cam = this.camera, $ = id => document.getElementById(id); if (!$('ps-spd')) return;
      $('ps-spd').textContent = Math.round(P.v * 3.6); $('ps-alt').textContent = Math.max(0, Math.round(P.y - w.G(P.x, P.z)));
      $('ps-time').textContent = this._fmtT(this.time); $('ps-thrf').style.height = P.thr * 100 + '%'; $('ps-thrv').textContent = Math.round(P.thr * 100) + '%';
      // target marker
      const mk = $('ps-mark'), W = innerWidth, H = innerHeight, A = w.air, tg = new T.Vector3(A.x, BASE + 190, A.z);
      const cc = tg.clone().applyMatrix4(cam.matrixWorldInverse), dist = this._distAir();
      let x, y, rot = 0, mode;
      if (cc.z < 0) { const ndc = tg.clone().project(cam); if (Math.abs(ndc.x) < 0.92 && Math.abs(ndc.y) < 0.86) { mode = 'on'; x = (ndc.x * 0.5 + 0.5) * W; y = (1 - (ndc.y * 0.5 + 0.5)) * H; rot = 180; } }
      if (!mode) { let dx = cc.x, dy = cc.y; if (Math.hypot(dx, dy) < 1e-4) dy = 1; const m = Math.hypot(dx, dy); dx /= m; dy /= m; const sx = (W / 2 - 70) / Math.max(1e-3, Math.abs(dx)), sy = (H / 2 - 90) / Math.max(1e-3, Math.abs(dy)), s = Math.min(sx, sy); x = W / 2 + dx * s; y = H / 2 - dy * s; rot = Math.atan2(dx, dy) * 180 / Math.PI; }
      mk.style.left = x + 'px'; mk.style.top = (mode === 'on' ? y - 46 : y) + 'px'; mk.firstChild.style.transform = 'rotate(' + rot + 'deg)';
      $('ps-mark-t').textContent = 'AIRPORT ' + (dist > 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m');
      mk.style.opacity = this.state === 'fly' || this.state === 'ready' ? 1 : 0.0;
      // nose marker
      const nz = new T.Vector3(P.x + Math.sin(P.psi) * Math.cos(P.p) * 400, P.y + Math.sin(P.p) * 400, P.z + Math.cos(P.psi) * Math.cos(P.p) * 400).project(cam), nose = $('ps-nose');
      nose.style.left = (nz.x * 0.5 + 0.5) * W + 'px'; nose.style.top = (1 - (nz.y * 0.5 + 0.5)) * H + 'px'; nose.style.opacity = P.alive && this.state === 'fly' ? 0.85 : 0;
      // landing check
      const L = $('ps-land');
      if (this.state === 'fly' && dist < 1100 && P.y < BASE + 260) {
        const c = this._landCheck(), row = (id, ok, txt) => { const e = $(id); e.className = ok ? 'ok' : 'no'; e.textContent = (ok ? '✔ ' : '✖ ') + txt; };
        row('ps-l1', c.speedOK, 'Speed under ' + Math.round(c.vLand * 3.6) + ' km/h'); row('ps-l2', c.vsOK, 'Gentle descent'); row('ps-l3', c.levelOK && c.pitchOK, 'Wings level, nose slightly up'); row('ps-l4', c.alignOK, 'Lined up with runway');
        L.style.opacity = 1;
      } else L.style.opacity = 0;
    },

    /* ── sound ── */
    _audio(on) {
      try {
        if (on) {
          if (!this.ac) {
            const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
            o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.0001; o.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination); o.start(); o2.start();
            this.ac = { ac, o, o2, f, g };
          }
          this.ac.ac.resume(); this.ac.g.gain.setTargetAtTime(0.05, this.ac.ac.currentTime, 0.2);
        } else if (this.ac) { this.ac.g.gain.setTargetAtTime(0.0001, this.ac.ac.currentTime, 0.1); if (!this.mode || this.mode === 'menu' && !this.running) { this.ac.ac.close(); this.ac = null; } }
      } catch (e) {}
    },
    _audioUpdate(spec) {
      const a = this.ac, P = this.pl; if (!a || !P) return;
      const jet = this.planeKey === 'jet' || this.planeKey === 'liner', t = a.ac.currentTime;
      a.o.frequency.setTargetAtTime((jet ? 70 : 48) + P.thr * (jet ? 90 : 60) + P.v * 0.25, t, 0.1); a.o2.frequency.setTargetAtTime((jet ? 71 : 96) + P.thr * 50, t, 0.1);
      a.f.frequency.setTargetAtTime(300 + P.thr * (jet ? 1400 : 700), t, 0.1);
    },
    _thud() {
      try { const ac = this.ac ? this.ac.ac : new (window.AudioContext || window.webkitAudioContext)(), n = ac.sampleRate * 1.2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0.5; s.buffer = b; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); } catch (e) {}
    },
  };

  /* ═════ styles ═════ */
  const CSS = `
#screen-plane.active{display:block;position:fixed;inset:0;z-index:150;background:#3d8fe8;overflow:hidden;user-select:none}
body:has(#screen-plane.active) #chat-bubble,body:has(#screen-plane.active) #chat-panel{display:none}
#plane-view{position:absolute;inset:0}#plane-view canvas{display:block}
.ps-layer{position:absolute;inset:0;pointer-events:none}.ps-layer button,.ps-layer input,.ps-layer label{pointer-events:auto}
.ps-logo{font-size:clamp(40px,7.5vw,88px);font-weight:900;font-style:italic;line-height:.95;letter-spacing:2px;color:#fff;text-shadow:0 4px 0 #1a5fc4,0 10px 28px rgba(10,50,120,.45)}
.ps-logo.sm{font-size:clamp(30px,5vw,56px)}.ps-logo.bad{color:#fff;text-shadow:0 4px 0 #c42a2a,0 10px 28px rgba(80,0,0,.5)}
.ps-sub{font-size:15px;color:#fff;text-shadow:0 1px 8px rgba(10,50,120,.6);max-width:560px;margin:10px auto 0;line-height:1.45}
.ps-lab{font-size:11px;letter-spacing:3px;font-weight:800;color:#d8ecff;margin:2px 0 8px;text-shadow:0 1px 4px rgba(10,50,120,.6)}
.ps-home{position:absolute;inset:0;display:grid;grid-template-columns:300px 1fr 300px;grid-template-rows:auto 1fr auto;gap:14px;padding:26px 28px}
.ps-head{grid-column:1/4;text-align:center}
.ps-side{display:flex;flex-direction:column;gap:10px;align-self:center;padding:16px;border-radius:20px;background:rgba(255,255,255,.2);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.45);box-shadow:0 10px 40px rgba(20,70,160,.25);pointer-events:auto}
.ps-left{grid-column:1;grid-row:2}.ps-right{grid-column:3;grid-row:2}
.ps-foot{grid-column:1/4;grid-row:3;display:flex;gap:14px;justify-content:center;align-items:center;margin-top:10px}
.ps-card{text-align:left;padding:10px 12px;border-radius:14px;border:2px solid rgba(255,255,255,.35);background:rgba(20,70,160,.35);color:#fff;cursor:pointer;display:flex;flex-direction:column;gap:3px;transition:transform .15s,border-color .15s,background .15s}
.ps-card:hover{transform:translateX(3px);background:rgba(20,70,160,.5)}
.ps-card.on{border-color:#ffd23f;background:rgba(255,210,63,.28);box-shadow:0 0 0 3px rgba(255,210,63,.3)}
.ps-card b{font-size:15px}.ps-card small{font-size:11.5px;color:#dff0ff;margin-bottom:3px}
.ps-bar{display:flex;align-items:center;gap:6px;font-size:9px;letter-spacing:1.5px;color:#cfe6ff}.ps-bar em{font-style:normal;width:74px}
.ps-bar i{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.22);overflow:hidden}.ps-bar u{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#ff8a3c);border-radius:3px}
.ps-sws{display:flex;flex-wrap:wrap;gap:8px}.ps-sw{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.7);cursor:pointer;transition:transform .12s}
.ps-sw:hover{transform:scale(1.12)}.ps-sw.on{border-color:#ffd23f;box-shadow:0 0 0 3px rgba(255,210,63,.45);transform:scale(1.1)}
.ps-custom{display:flex;align-items:center;gap:10px;color:#fff;font-weight:800;font-size:13px}.ps-custom input{width:54px;height:34px;border:none;border-radius:8px;background:none;cursor:pointer;padding:0}
.ps-keys{display:flex;flex-wrap:wrap;gap:6px}.ps-keys span{padding:4px 10px;border-radius:8px;background:rgba(20,70,160,.4);color:#e6f3ff;font-size:12px}.ps-keys b{color:#ffd23f;margin-right:4px}
.ps-toggle{padding:8px 12px;border-radius:10px;border:2px solid rgba(255,255,255,.5);background:rgba(255,255,255,.18);color:#fff;font-weight:800;font-size:12px;cursor:pointer}
.ps-play{padding:16px 64px;border-radius:40px;border:none;font-size:26px;font-weight:900;font-style:italic;letter-spacing:3px;color:#fff;cursor:pointer;background:linear-gradient(180deg,#ffb23c,#ff6a1f);box-shadow:0 6px 0 #b3440f,0 14px 30px rgba(255,100,20,.4);transition:transform .12s}
.ps-play:hover{transform:translateY(-2px) scale(1.04)}.ps-play:active{transform:translateY(3px);box-shadow:0 2px 0 #b3440f}.ps-play.sm{padding:12px 34px;font-size:18px}
.ps-ghost{padding:12px 26px;border-radius:30px;border:2px solid rgba(255,255,255,.7);background:rgba(255,255,255,.2);color:#fff;font-weight:900;letter-spacing:2px;cursor:pointer;backdrop-filter:blur(6px)}
.ps-ghost:hover{background:rgba(255,255,255,.35)}
.ps-center,.ps-maps,.ps-end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px;gap:6px;pointer-events:none}
.ps-center>*,.ps-maps>*,.ps-end>*{pointer-events:auto}
.ps-end{background:radial-gradient(ellipse at center,rgba(10,40,100,.55),rgba(10,40,100,.15) 70%)}
.ps-rate{font-size:26px;font-weight:900;color:#ffd23f;text-shadow:0 3px 10px rgba(0,0,0,.4);margin-top:8px}.ps-rate span{margin-left:8px;letter-spacing:4px}
.ps-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,230px));gap:16px;justify-content:center;margin:18px 0 6px;max-width:1040px}
.ps-map{display:flex;flex-direction:column;gap:4px;padding:10px;border-radius:20px;border:2px solid rgba(255,255,255,.55);background:rgba(255,255,255,.22);backdrop-filter:blur(10px);color:#fff;cursor:pointer;text-align:left;transition:transform .15s,box-shadow .15s}
.ps-map:hover{transform:translateY(-6px) scale(1.03);box-shadow:0 16px 40px rgba(20,70,160,.4);border-color:#ffd23f}
.ps-art{border-radius:12px;overflow:hidden;line-height:0}.ps-art svg{width:100%;height:auto}
.ps-map b{font-size:17px;margin-top:4px}.ps-map small{font-size:12px;color:#e3f1ff;min-height:46px;line-height:1.35}
.ps-stars{color:#ffd23f;letter-spacing:2px;font-size:15px}.ps-stars i{font-style:normal;color:rgba(255,255,255,.35)}.ps-bestt{font-size:11px;letter-spacing:1px;color:#d8ecff}
.ps-stats{position:absolute;top:14px;left:16px;display:flex;gap:10px}
.ps-stat{min-width:96px;padding:8px 14px;border-radius:12px;background:rgba(10,40,100,.5);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.3);color:#fff}
.ps-stat small{display:block;font-size:9px;letter-spacing:2px;font-weight:800;color:#a9d4ff}.ps-stat b{font-size:22px;font-variant-numeric:tabular-nums}.ps-stat i{font-style:normal;font-size:10px;color:#a9d4ff;margin-left:4px}
.ps-thr{position:absolute;left:16px;top:96px;width:60px;padding:8px 6px;border-radius:12px;background:rgba(10,40,100,.5);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.3);color:#fff;text-align:center}
.ps-thr small{font-size:8px;letter-spacing:1px;font-weight:800;color:#a9d4ff}.ps-thr-bar{height:120px;width:18px;margin:6px auto;border-radius:9px;background:rgba(255,255,255,.2);position:relative;overflow:hidden}
#ps-thrf{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(0deg,#ffd23f,#ff7a2a);border-radius:9px}.ps-thr b{font-size:13px}
.ps-hudbtn{position:absolute;top:14px;right:16px;padding:10px 22px;border-radius:12px;border:1px solid rgba(255,255,255,.4);background:rgba(10,40,100,.55);color:#fff;font-weight:900;letter-spacing:2px;cursor:pointer}
#ps-mark{position:absolute;transform:translate(-50%,-50%);text-align:center;transition:opacity .2s;filter:drop-shadow(0 3px 8px rgba(0,0,0,.45))}
#ps-mark svg{width:42px;height:42px;display:block;margin:0 auto}#ps-mark span{display:block;margin-top:2px;padding:3px 10px;border-radius:10px;background:rgba(10,40,100,.7);color:#ffd23f;font-weight:900;font-size:12px;letter-spacing:1px;white-space:nowrap}
#ps-nose{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border:2px solid rgba(255,255,255,.85);border-radius:50%;box-shadow:0 0 6px rgba(0,0,0,.4)}
#ps-warn{position:absolute;top:22%;left:0;right:0;text-align:center;font-size:clamp(22px,3.4vw,38px);font-weight:900;color:#ff4a3a;text-shadow:0 3px 0 #fff,0 0 20px rgba(255,255,255,.7);opacity:0;transition:opacity .15s;letter-spacing:2px}
#ps-count{position:absolute;top:30%;left:0;right:0;text-align:center;font-size:clamp(70px,13vw,160px);font-weight:900;font-style:italic;color:#fff;text-shadow:0 6px 0 #1a5fc4,0 10px 30px rgba(0,0,0,.35)}
#ps-land{position:absolute;right:16px;bottom:56px;padding:12px 16px;border-radius:14px;background:rgba(10,40,100,.6);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.3);color:#fff;font-size:13px;font-weight:700;opacity:0;transition:opacity .2s;display:flex;flex-direction:column;gap:4px}
#ps-land .ok{color:#7dffa0}#ps-land .no{color:#ff8a80}
.ps-help{position:absolute;left:16px;bottom:14px;padding:6px 14px;border-radius:10px;background:rgba(10,40,100,.45);color:#d8ecff;font-size:11.5px}.ps-help b{color:#ffd23f}
.ps-home{padding-bottom:96px}
.ps-foot{position:absolute;left:0;right:0;bottom:16px;margin:0;z-index:5;pointer-events:none}.ps-foot>*{pointer-events:auto}
.ps-side{max-height:calc(100vh - 230px);overflow-y:auto}
@media(max-height:820px){.ps-logo{font-size:clamp(30px,5vw,56px)}.ps-card{padding:6px 10px;gap:1px}.ps-card small{margin-bottom:0}.ps-bar{display:none}.ps-side{padding:12px;gap:7px;max-height:calc(100vh - 190px)}.ps-sub{margin-top:4px}}
@media(max-width:900px){.ps-home{grid-template-columns:1fr 1fr;grid-template-rows:auto auto 1fr auto;overflow-y:auto;padding:16px}.ps-head{grid-column:1/3}.ps-left{grid-column:1;grid-row:3}.ps-right{grid-column:2;grid-row:3}.ps-home{pointer-events:auto}}
`;
  window.PLANE = PLANE;
})();
