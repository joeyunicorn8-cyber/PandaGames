/* GUNNY GUN GUN — the three maps. Built from a seed so every player in a club gets exactly the same world. */
(() => {
  let T;
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ═════ procedural textures ═════ */
  function canvasTex(kind, size = 256) {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), r = rng(kind.length * 977 + kind.charCodeAt(0)), s = size;
    const fill = v => { g.fillStyle = v; g.fillRect(0, 0, s, s); };
    const speck = (n, a, w = 3) => { for (let i = 0; i < n; i++) { const v = r() > 0.5 ? 255 : 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (a * r()) + ')'; g.fillRect(r() * s, r() * s, 1 + r() * w, 1 + r() * w); } };
    const grey = v => 'rgb(' + (v | 0) + ',' + (v | 0) + ',' + (v | 0) + ')';
    if (kind === 'sand') { fill('#e4e4e4'); speck(5000, 0.16, 2); g.lineWidth = 3; for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(120,120,120,.10)'; g.beginPath(); const y = i * 19; g.moveTo(0, y); for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x / s * Math.PI * 4 + i) * 6); g.stroke(); } }
    else if (kind === 'blocks' || kind === 'brick') { fill('#8d8d8d'); const rows = kind === 'brick' ? 8 : 4, bw = kind === 'brick' ? s / 4 : s / 2; for (let j = 0; j < rows; j++) for (let i = -1; i < s / bw; i++) { g.fillStyle = grey(190 + r() * 55); g.fillRect(i * bw + (j % 2 ? bw / 2 : 0) + 2, j * s / rows + 2, bw - 4, s / rows - 4); } speck(2500, 0.18); }
    else if (kind === 'wood' || kind === 'parquet') { fill('#777'); const n = 6; for (let i = 0; i < n; i++) { g.fillStyle = grey(180 + r() * 60); g.fillRect(0, i * s / n + 1, s, s / n - 2); for (let k = 0; k < 18; k++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(r() * s, i * s / n + 3 + r() * (s / n - 6), 20 + r() * 70, 1); } if (kind === 'parquet') { g.fillStyle = '#666'; g.fillRect(r() * s, i * s / n, 2, s / n); } } }
    else if (kind === 'marble') { fill('#f2f2f2'); for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(90,90,100,' + (0.08 + r() * 0.2) + ')'; g.lineWidth = r() * 2.2; g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += r() * 40 - 12; y += r() * 40 - 20; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = '#bbb'; g.lineWidth = 2; g.strokeRect(0, 0, s, s); }
    else if (kind === 'stone') { fill('#cfcfcf'); speck(4000, 0.22, 4); g.strokeStyle = '#999'; g.lineWidth = 2; g.strokeRect(1, 1, s - 2, s - 2); g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke(); }
    else if (kind === 'asphalt') { fill('#8c8c8c'); speck(6000, 0.3, 2); }
    else if (kind === 'glass') { fill('#cfd6de'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const gr = g.createLinearGradient(i * 64, j * 64, i * 64 + 64, j * 64 + 64), v = 170 + r() * 80; gr.addColorStop(0, grey(v)); gr.addColorStop(1, grey(v - 70)); g.fillStyle = gr; g.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); } }
    else if (kind === 'wallpaper') { fill('#d8d8d8'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#cacaca' : '#e4e4e4'; g.fillRect(i * 32, 0, 16, s); } g.fillStyle = 'rgba(255,255,255,.5)'; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(i * 32 + 8 + (j % 2) * 16, j * 32 + 16, 3, 0, 7); g.fill(); } speck(1500, 0.08); }
    else if (kind === 'carpet') { fill('#d0d0d0'); speck(7000, 0.2, 2); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 8; g.strokeRect(14, 14, s - 28, s - 28); g.lineWidth = 3; g.strokeRect(30, 30, s - 60, s - 60); }
    else { fill('#d8d8d8'); speck(2500, 0.12); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t;
  }

  /* ═════ builder: merges everything that shares a material into one mesh ═════ */
  function builder(scene, seed) {
    const texs = {}, mats = {}, bins = {}, B = { R: rng(seed), colliders: [], containers: [], loose: [], spawns: [], nav: [], notes: [], doors: [], waters: [], anims: [], legends: [], scene };
    const tex = k => texs[k] || (texs[k] = canvasTex(k));
    B.mat = (key, color, o = {}) => {
      if (mats[key]) return mats[key];
      const { tx, scale, ...rest } = o;
      const m = new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0 }, rest));
      if (tx) { m.map = tex(tx); m.bumpMap = m.map; m.bumpScale = 0.02; }
      m.userData.scale = scale || 3; return (mats[key] = m);
    };
    const bin = m => bins[m.uuid] || (bins[m.uuid] = { m, pos: [], nor: [], uv: [] });
    // bake a geometry into its material bin; UVs come from world position so textures never stretch
    B.geo = (mat, geometry, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)));
      const b = bin(mat), p = g.attributes.position.array, n = g.attributes.normal.array, sc = mat.userData.scale;
      for (let i = 0; i < p.length; i += 3) {
        b.pos.push(p[i], p[i + 1], p[i + 2]); b.nor.push(n[i], n[i + 1], n[i + 2]);
        const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]);
        if (ay >= ax && ay >= az) b.uv.push(p[i] / sc, p[i + 2] / sc); else if (ax >= az) b.uv.push(p[i + 2] / sc, p[i + 1] / sc); else b.uv.push(p[i] / sc, p[i + 1] / sc);
      }
      g.dispose();
    };
    const boxG = new T.BoxGeometry(1, 1, 1);
    // box with its base at y0
    B.box = (mat, x, y0, z, w, h, d, solid = true, ry = 0) => {
      B.geo(mat, boxG, x, y0 + h / 2, z, ry, 0, 0, w, h, d);
      if (solid) { const flip = Math.abs(Math.sin(ry)) > 0.7, hw = (flip ? d : w) / 2, hd = (flip ? w : d) / 2; const c = { x0: x - hw, x1: x + hw, y0, y1: y0 + h, z0: z - hd, z1: z + hd }; B.colliders.push(c); return c; }
      return null;
    };
    B.solid = (x, y0, z, w, h, d) => { const c = { x0: x - w / 2, x1: x + w / 2, y0, y1: y0 + h, z0: z - d / 2, z1: z + d / 2 }; B.colliders.push(c); return c; };
    const cyls = {};
    B.cyl = (mat, x, y0, z, rt, rb, h, solid = false, seg = 14) => { const k = [rt, rb, h, seg].join(); B.geo(mat, cyls[k] || (cyls[k] = new T.CylinderGeometry(rt, rb, h, seg)), x, y0 + h / 2, z); if (solid) B.solid(x, y0, z, rb * 1.7, h, rb * 1.7); };
    B.ball = (mat, x, y, z, r, sx = 1, sy = 1, sz = 1) => B.geo(mat, new T.SphereGeometry(r, 14, 10), x, y, z, 0, 0, 0, sx, sy, sz);
    B.stairs = (mat, x, z, dir, width, height, run = 0.55, rise = 0.4) => {   // climbs towards +dir: 0 +z, 1 +x, 2 -z, 3 -x
      const n = Math.ceil(height / rise), dx = [0, 1, 0, -1][dir], dz = [1, 0, -1, 0][dir];
      for (let i = 0; i < n; i++) { const h = height * (i + 1) / n; B.box(mat, x + dx * run * (i + 0.5), 0, z + dz * run * (i + 0.5), dx ? run : width, h, dz ? run : width); }
      return run * n;
    };
    // loot containers: the game decides what is inside
    B.container = (kind, x, z, y = 0, ry = 0) => {
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry;
      const wood = B.mat('cwood', '#8b5a2b', { tx: 'wood', scale: 1 }), iron = B.mat('ciron', '#4a4a50', { metalness: 0.8, roughness: 0.4 }), gold = B.mat('cgold', '#e8b830', { metalness: 1, roughness: 0.25 });
      const add = (geo, m, px, py, pz, p = g) => { const o = new T.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
      let lid;
      if (kind === 'barrel') { add(new T.CylinderGeometry(0.48, 0.42, 1.1, 16), wood, 0, 0.55, 0); for (const h of [0.22, 0.88]) add(new T.TorusGeometry(0.47, 0.04, 6, 20), iron, 0, h, 0).rotation.x = Math.PI / 2; lid = add(new T.CylinderGeometry(0.44, 0.44, 0.07, 16), iron, 0, 1.13, 0); }
      else if (kind === 'crate') { const metal = B.mat('cmetal', '#3d5a73', { metalness: 0.7, roughness: 0.35 }); add(new T.BoxGeometry(1.2, 0.7, 0.8), metal, 0, 0.35, 0); add(new T.BoxGeometry(1.24, 0.08, 0.84), gold, 0, 0.5, 0); lid = add(new T.BoxGeometry(1.24, 0.14, 0.84), metal, 0, 0.77, 0); }
      else { add(new T.BoxGeometry(1.1, 0.55, 0.7), wood, 0, 0.28, 0); add(new T.BoxGeometry(0.1, 0.57, 0.72), gold, -0.38, 0.28, 0); add(new T.BoxGeometry(0.1, 0.57, 0.72), gold, 0.38, 0.28, 0); lid = new T.Group(); lid.position.set(0, 0.56, -0.35); add(new T.BoxGeometry(1.12, 0.2, 0.72), wood, 0, 0.1, 0.35, lid); add(new T.BoxGeometry(0.16, 0.14, 0.05), gold, 0, 0.04, 0.72, lid); g.add(lid); }
      scene.add(g); B.solid(x, y, z, 0.9, 0.8, 0.8);
      B.containers.push({ kind, x, y, z, group: g, lid, open: false });
    };
    B.finish = () => {
      Object.values(bins).forEach(b => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
        const m = new T.Mesh(g, b.m); m.castShadow = !b.m.userData.noCast; m.receiveShadow = true; scene.add(m);
      });
      return B;
    };
    return B;
  }

  /* ═════ scenery pieces ═════ */
  function palm(B, x, z, h) {
    const trunk = B.mat('trunk', '#8a6a44', { tx: 'wood', scale: 0.8 }), leaf = B.mat('leaf', '#3f8f3a', { side: T.DoubleSide, roughness: 0.7 }), nut = B.mat('nut', '#5a3b1e');
    const lean = B.R() * 6.283, seg = 7;
    let px = x, pz = z;
    for (let i = 0; i < seg; i++) { const k = i / seg; B.cyl(trunk, px, k * h, pz, 0.2 - k * 0.08, 0.27 - k * 0.08, h / seg + 0.05, false, 9); px += Math.cos(lean) * k * 0.22; pz += Math.sin(lean) * k * 0.22; }
    B.solid(x, 0, z, 0.5, 3, 0.5);
    const blade = new T.ConeGeometry(0.65, 3.8, 4); blade.translate(0, 1.9, 0);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + B.R(); B.geo(leaf, blade, px, h, pz, -a, 0, -1.75 - B.R() * 0.35, 1, 1, 0.12); }
    for (let i = 0; i < 4; i++) B.ball(nut, px + Math.cos(i * 1.6) * 0.3, h - 0.25, pz + Math.sin(i * 1.6) * 0.3, 0.22);
  }
  function camel(B, x, z, ry) {
    const g = new T.Group(), hide = new T.MeshStandardMaterial({ color: '#b98a52', roughness: 0.95 }), dark = new T.MeshStandardMaterial({ color: '#6b4a2a', roughness: 0.95 }), cloth = new T.MeshStandardMaterial({ color: ['#b5203c', '#2b59c3', '#1f8a5b'][(B.R() * 3) | 0], roughness: 0.8 });
    const add = (geo, m, px, py, pz, p = g) => { const o = new T.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; p.add(o); return o; };
    const sph = new T.SphereGeometry(0.5, 16, 12);
    add(sph, hide, 0, 1.6, 0).scale.set(1.15, 1.05, 2.2);
    add(sph, hide, 0, 2.15, 0.28).scale.set(0.75, 0.85, 0.75); add(sph, hide, 0, 2.15, -0.38).scale.set(0.75, 0.85, 0.75);
    add(new T.BoxGeometry(1.2, 0.08, 0.8), cloth, 0, 2.1, -0.05);
    for (const [lx, lz] of [[-0.34, 0.75], [0.34, 0.75], [-0.34, -0.75], [0.34, -0.75]]) { add(new T.CylinderGeometry(0.1, 0.14, 0.75, 8), hide, lx, 1.12, lz); add(new T.CylinderGeometry(0.075, 0.09, 0.75, 8), hide, lx, 0.4, lz); add(new T.CylinderGeometry(0.13, 0.13, 0.1, 8), dark, lx, 0.05, lz); }
    const neck = new T.Group(); neck.position.set(0, 1.7, 1); g.add(neck);
    add(new T.CylinderGeometry(0.18, 0.3, 1.4, 10), hide, 0, 0.5, 0.35, neck).rotation.x = 0.65;
    add(sph, hide, 0, 1.15, 0.92, neck).scale.set(0.5, 0.48, 0.95);
    for (const s of [-1, 1]) { add(new T.ConeGeometry(0.07, 0.2, 6), dark, s * 0.17, 1.42, 0.72, neck); add(new T.SphereGeometry(0.045, 8, 6), dark, s * 0.21, 1.24, 1.05, neck); }
    add(new T.CylinderGeometry(0.03, 0.06, 0.8, 6), dark, 0, 1.35, -1.15).rotation.x = 0.35;
    g.position.set(x, 0, z); g.rotation.y = ry; B.scene.add(g);
    const flip = Math.abs(Math.sin(ry)) > 0.7; B.solid(x, 0, z, flip ? 2.4 : 1.1, 2.2, flip ? 1.1 : 2.4);
    const phase = B.R() * 6; B.anims.push(t => { neck.rotation.x = Math.sin(t * 0.6 + phase) * 0.22; });
  }
  function water(B, x, z, r, y = 0.06) {
    const m = new T.MeshStandardMaterial({ color: '#1fa9b8', roughness: 0.04, metalness: 0.65, transparent: true, opacity: 0.82, envMapIntensity: 1.3 });
    const o = new T.Mesh(new T.CircleGeometry(r, 64), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; B.scene.add(o);
    B.anims.push(t => { m.opacity = 0.8 + Math.sin(t * 1.7) * 0.04; o.position.y = y + Math.sin(t * 1.1) * 0.015; });
    B.waters.push({ x, z, r });
  }
  const freeSpot = (B, x, z, r = 0.6) => !B.colliders.some(c => c.y0 < 1.6 && x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1);
  function scatterNav(B, half, step) {
    for (let x = -half; x <= half; x += step) for (let z = -half; z <= half; z += step) {
      for (let k = 0; k < 6; k++) { const px = x + (k ? (B.R() - 0.5) * step * 0.7 : 0), pz = z + (k ? (B.R() - 0.5) * step * 0.7 : 0); if (freeSpot(B, px, pz, 0.8)) { B.nav.push({ x: px, z: pz }); break; } }
    }
  }

  /* ═════ the cornucopia: where every match starts ═════ */
  // a golden horn with a cluster of chests round it, ringed by one podium for each player
  function arena(B, cx, cz, players, radius) {
    const gold = B.mat('horn', '#dca62a', { metalness: 0.85, roughness: 0.32, side: T.DoubleSide }), stone = B.mat('podstone', '#8d8f98', { tx: 'stone', scale: 2 }), trim = B.mat('podtrim', '#f0c24b', { metalness: 1, roughness: 0.25 });
    const pts = [], rad = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, r = 1.3 * (1 - t) + 0.07; rad.push(r); pts.push(new T.Vector3(cx + Math.sin(t * 2.6) * 0.7 * t, r + 0.08 + t * t * 1.9, cz + 1.0 - 2.7 * t)); }
    for (let i = 0; i < 12; i++) {
      const d = pts[i + 1].clone().sub(pts[i]), o = new T.Mesh(new T.CylinderGeometry(rad[i + 1], rad[i], d.length() * 1.08, 24, 1, true), gold);
      o.position.copy(pts[i]).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); o.castShadow = o.receiveShadow = true; B.scene.add(o);
      if (i % 3 === 0) { const ring = new T.Mesh(new T.TorusGeometry(rad[i] + 0.02, i ? 0.05 : 0.11, 10, 30), trim); ring.position.copy(pts[i]); ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); ring.castShadow = true; B.scene.add(ring); }
    }
    B.solid(cx, 0, cz - 0.3, 2.4, 2.3, 2.6);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * 6.283, x = cx + Math.sin(a) * 3.1, z = cz + Math.cos(a) * 3.1;
      B.container('chest', x, z, 0, a); Object.assign(B.containers[B.containers.length - 1], { arena: true, angle: a });
    }
    B.pods = []; B.centre = { x: cx, z: cz };
    for (let i = 0; i < players; i++) {
      const a = i / players * 6.283, x = cx + Math.sin(a) * radius, z = cz + Math.cos(a) * radius;
      B.cyl(stone, x, 0, z, 0.6, 0.72, 0.4, false, 24); B.cyl(trim, x, 0.4, z, 0.6, 0.6, 0.03, false, 24); B.solid(x, 0, z, 0.95, 0.43, 0.95);
      B.pods.push({ x, y: 0.43, z });
    }
    B.nav = B.nav.filter(p => Math.hypot(p.x - cx, p.z - cz) > radius + 2.5);
    for (let i = 0; i < 12; i++) for (const r of [4.6, radius + 2.2]) { const a = (i + 0.25) / 12 * 6.283; B.nav.push({ x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r }); }
  }

  /* ═════ map 1: Desert Oasis ═════ */
  function desert(B) {
    const R = B.R, rr = (a, b) => a + R() * (b - a), H = 85;
    const sand = B.mat('sand', '#d6ac6c', { tx: 'sand', scale: 9 }), stone = B.mat('sandstone', '#cf9f62', { tx: 'blocks', scale: 3 }), pale = B.mat('pale', '#e8d2a6', { tx: 'blocks', scale: 3 }),
      rock = B.mat('rock', '#a9714a', { tx: 'stone', scale: 4 }), wood = B.mat('dwood', '#8b5a2b', { tx: 'wood', scale: 1.5 }), grass = B.mat('grass', '#5f9c3d', { tx: 'sand', scale: 3 });
    B.sky = { top: '#2f7fdc', hor: '#f6dfb2', fog: [70, 320], sun: '#fff0cf', sunI: 1.6, hemi: ['#cfe8ff', '#b98a50', 0.45] };
    B.bound = H - 2;
    B.box(sand, 0, -2, 0, 520, 2, 520, false);
    for (let i = 0; i < 70; i++) { const a = R() * 6.283, d = rr(115, 230); B.ball(sand, Math.cos(a) * d, -4, Math.sin(a) * d, rr(18, 40), 1.4, rr(0.3, 0.6), 1); }
    for (let i = -H; i <= H; i += 9) for (const [x, z] of [[i, -H], [i, H], [-H, i], [H, i]]) B.box(rock, x + rr(-1, 1), 0, z + rr(-1, 1), rr(10, 12), rr(6, 12), rr(10, 12));
    // the oasis
    B.cyl(grass, 0, 0, 0, 26, 27, 0.03, false, 48); water(B, 0, 0, 19);
    B.cyl(pale, 0, 0, 0, 12.5, 13, 0.1, false, 48); B.waters[0].dry = 13;   // the cornucopia island
    arena(B, 0, 0, B.players, 8.5);
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + rr(-0.06, 0.06), d = rr(21, 31); palm(B, Math.cos(a) * d, Math.sin(a) * d, rr(5.5, 9)); }
    for (let i = 0; i < 70; i++) { const a = R() * 6.283, d = rr(19.5, 26); B.geo(B.mat('reed', '#3d7a2e'), new T.ConeGeometry(0.22, 1.5, 5), Math.cos(a) * d, 0.7, Math.sin(a) * d, R() * 6, rr(-0.2, 0.2)); }
    for (const [x, z, a] of [[27, 6, 1.9], [23, -17, 0.6], [-28, -5, 4.4], [-12, 27, 5.2], [40, 32, 2.6]]) camel(B, x, z, a);
    // ruins with walls to hide behind
    const ruin = (cx, cz, w, d) => {
      const wall = (x, z, lw, ld) => B.box(stone, x, 0, z, lw, rr(2.4, 4.2), ld);
      const gap = 3;
      wall(cx - w / 4 - gap / 4, cz - d / 2, w / 2 - gap / 2, 0.8); wall(cx + w / 4 + gap / 4, cz - d / 2, w / 2 - gap / 2, 0.8);
      wall(cx - w / 4 - gap / 4, cz + d / 2, w / 2 - gap / 2, 0.8); wall(cx + w / 2, cz, 0.8, d); wall(cx - w / 2, cz - d / 4 - gap / 4, 0.8, d / 2 - gap / 2);
      B.box(pale, cx + w / 2 - 2, 0, cz + d / 2 - 2, 1.4, 1.1, 1.4);
      for (let i = 0; i < 5; i++) B.cyl(pale, cx + rr(-w, w) * 0.4, 0, cz + rr(-d, d) * 0.4, 0.4, 0.5, rr(0.8, 3.5), true);
    };
    ruin(-55, -48, 18, 14); ruin(52, -52, 16, 16); ruin(-50, 50, 14, 18); ruin(56, 44, 18, 14); ruin(0, -60, 22, 10);
    // watch towers with stairs
    for (const [x, z] of [[-60, 0], [62, -8], [8, 60]]) {
      B.box(stone, x, 0, z, 8, 3.6, 8);
      B.stairs(pale, x - 4 - 9 * 0.55, z, 1, 2.6, 3.6);
      for (const [dx, dz, w, d] of [[0, -3.7, 8, 0.6], [0, 3.7, 8, 0.6], [3.7, 0, 0.6, 8]]) B.box(pale, x + dx, 3.6, z + dz, w, 1, d);
      B.box(pale, x + 1.5, 3.6, z - 1.5, 1.2, 0.9, 1.2);
    }
    // market tents
    const cloths = ['#c0392b', '#2471a3', '#d4ac0d', '#7d3c98'];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283 + 0.35, x = Math.cos(a) * 43 + rr(-3, 3), z = Math.sin(a) * 43 + rr(-3, 3), cloth = B.mat('cloth' + (i % 4), cloths[i % 4], { side: T.DoubleSide });
      for (const [dx, dz] of [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]]) B.cyl(wood, x + dx, 0, z + dz, 0.09, 0.09, 2.6);
      B.geo(cloth, new T.ConeGeometry(3.2, 1.3, 4), x, 3.2, z, Math.PI / 4);
      B.box(wood, x, 0, z + 1.4, 3.4, 1.1, 0.7);
    }
    // rocks, crates and dunes of cover
    for (let i = 0; i < 90; i++) {
      const x = rr(-76, 76), z = rr(-76, 76); if (Math.hypot(x, z) < 33 || !freeSpot(B, x, z, 2.5)) continue;
      if (R() < 0.6) { const s = rr(0.9, 2.8); B.geo(rock, new T.DodecahedronGeometry(s), x, s * 0.45, z, R() * 6, R(), 0, 1, rr(0.7, 1.1), 1); B.solid(x, 0, z, s * 1.6, s * 1.1, s * 1.6); }
      else { B.box(wood, x, 0, z, 1.6, 1.4, 1.6); if (R() < 0.5) B.box(wood, x + 0.2, 1.4, z, 1.1, 1, 1.1); }
    }
    let n = 0; for (let t = 0; t < 600 && n < 30; t++) { const x = rr(-72, 72), z = rr(-72, 72); if (Math.hypot(x, z) < 30 || !freeSpot(B, x, z, 1)) continue; B.container('barrel', x, z); n++; }
    for (let t = 0; t < 900 && B.loose.length < 16; t++) { const x = rr(-70, 70), z = rr(-70, 70); if (Math.hypot(x, z) > 28 && freeSpot(B, x, z)) B.loose.push({ x, y: 0, z }); }
    // the dagger hides in the two nastiest places
    B.legends.push({ x: -55 + 7, y: 0, z: -48 + 5 }, { x: 62 + 1.5, y: 3.6, z: -8 + 1.8 }, { x: -60 + 1.5, y: 3.6, z: 1.8 }, { x: 8 + 1.5, y: 3.6, z: 61.8 }, { x: 52, y: 0, z: -52 }, { x: -50, y: 0, z: 50 }, { x: 56, y: 0, z: 44 }, { x: 0, y: 0, z: -60 });
    for (let t = 0; t < 900 && B.spawns.length < 14; t++) { const a = R() * 6.283, d = rr(34, 74), x = Math.cos(a) * d, z = Math.sin(a) * d; if (freeSpot(B, x, z, 1.2)) B.spawns.push({ x, z }); }
    scatterNav(B, 76, 11);
  }

  /* ═════ map 2: Towering Metropolis ═════ */
  function city(B) {
    const R = B.R, rr = (a, b) => a + R() * (b - a), H = 74;
    const road = B.mat('road', '#4a4d55', { tx: 'asphalt', scale: 5, roughness: 0.55, metalness: 0.2 }), walk = B.mat('walk', '#b9bcc4', { tx: 'stone', scale: 3 }),
      marble = B.mat('marble', '#f4f1ea', { tx: 'marble', scale: 4, roughness: 0.15, metalness: 0.1 }), gold = B.mat('gold', '#e9b949', { metalness: 1, roughness: 0.2 }), silver = B.mat('silver', '#d5dbe3', { metalness: 1, roughness: 0.18 }),
      stone = B.mat('cstone', '#8f8a84', { tx: 'blocks', scale: 3 }), black = B.mat('black', '#1d2028', { metalness: 0.5, roughness: 0.3 }), paint = B.mat('paint', '#f5d142'),
      glow = B.mat('neon', '#8ff4ff', { emissive: '#35d9ff', emissiveIntensity: 1.6 }), green = B.mat('hedge', '#3f8f46', { tx: 'sand', scale: 1.5 });
    const houses = [], inHouse = (x, z, p) => houses.some(o => Math.abs(x - o.cx) < o.hw + p && Math.abs(z - o.cz) < o.hw + p);
    const glasses = ['#5fa8e8', '#63d3c6', '#d9a94a', '#aab9c9', '#8d7ad6'].map((c, i) => B.mat('glass' + i, c, { tx: 'glass', scale: 7, metalness: 0.95, roughness: 0.05, envMapIntensity: 1.5 }));
    B.sky = { top: '#2559b8', hor: '#ffc99a', fog: [90, 380], sun: '#ffdfb4', sunI: 1.7, hemi: ['#cfe0ff', '#6d6470', 0.6] };
    B.bound = H - 2;
    B.box(road, 0, -2, 0, 420, 2, 420, false);
    for (let i = -70; i <= 70; i += 7) for (const l of [-18, 18]) { B.box(paint, i, 0.005, l, 3, 0.01, 0.2, false); B.box(paint, l, 0.005, i, 0.2, 0.01, 3, false); }
    // towers on a grid: every one has two floors you can walk and fight inside
    const inner = B.mat('inner', '#efe9dc', { tx: 'marble', scale: 4, roughness: 0.4, emissive: '#3a352c' }), tile = B.mat('tile', '#8d8a94', { tx: 'stone', scale: 2, emissive: '#1c1a1e' }),
      lamp = B.mat('lamp', '#fff6d8', { emissive: '#ffe9a8', emissiveIntensity: 1.4 });
    const tower = (cx, cz, w) => {
      const h = rr(30, 100), g = glasses[(R() * glasses.length) | 0], trim = R() < 0.5 ? gold : silver, F = 4.2, hw = w / 2, t = 0.4;
      houses.push({ cx, cz, hw });
      // one wall: windows you can shoot through, and a doorway if asked
      const side = (alongX, sgn, y0, door) => {
        const put = (off, len, ya, hh) => B.box(inner, cx + (alongX ? off : sgn * (hw - t / 2)), ya, cz + (alongX ? sgn * (hw - t / 2) : off), alongX ? len : t, hh, alongX ? t : len);
        const end = alongX ? hw : hw - t;
        const panel = (a, b) => { const mid = (a + b) / 2, len = b - a; put(mid, len, y0, 1.1); put(mid, len, y0 + 2.7, F - 2.7); put(a + 0.35, 0.7, y0 + 1.1, 1.6); put(b - 0.35, 0.7, y0 + 1.1, 1.6); };
        if (door) { panel(-end, -1.6); panel(1.6, end); put(0, 3.2, y0 + 3, F - 3); } else { panel(-end, 0); panel(0, end); }
      };
      B.box(walk, cx, 0, cz, w + 3, 0.04, w + 3, false); B.box(tile, cx, 0, cz, w, 0.06, w, false);
      side(true, 1, 0, true); side(true, -1, 0, true); side(false, 1, 0, true); side(false, -1, 0, false);
      for (const [a, s] of [[true, 1], [true, -1], [false, 1], [false, -1]]) side(a, s, F, false);
      // upstairs floor with a stairwell hole along one wall
      const hx = -hw + t + 2.4;
      B.box(tile, cx + (hx + hw) / 2, F - 0.3, cz, hw - hx, 0.3, w);
      B.box(tile, cx + (-hw + hx) / 2, F - 0.3, cz + (2.75 + hw) / 2, hx + hw, 0.3, hw - 2.75);
      B.box(tile, cx + (-hw + hx) / 2, F - 0.3, cz - (2.75 + hw) / 2, hx + hw, 0.3, hw - 2.75);
      B.stairs(stone, cx - hw + t + 1.1, cz - 2.75, 0, 2, F, 0.55, 0.42);
      B.box(inner, cx, F * 2 - 0.3, cz, w, 0.3, w);
      for (const y of [F - 0.36, F * 2 - 0.36]) for (const d of [-2.2, 2.2]) B.box(lamp, cx + 1, y, cz + d, 3, 0.05, 0.4, false);
      B.box(trim, cx, F * 2, cz, w + 0.6, 0.45, w + 0.6, false);
      B.box(marble, cx + 2.2, 0, cz + 2.4, 2.4, 1.1, 0.8); B.box(black, cx + 1.8, F, cz - 0.6, 2.6, 0.9, 0.9);
      B.container('crate', cx + hw - 1.3, cz - hw + 1.3, 0); B.container('crate', cx + hw - 1.3, cz + hw - 1.3, F);
      B.legends.push({ x: cx + 1, y: F, z: cz + 1.6 });
      B.nav.push({ x: cx + 0.6, z: cz });
      for (const [dx, dz] of [[1, 0], [0, 1], [0, -1]]) B.nav.push({ x: cx + dx * (hw - 1.5), z: cz + dz * (hw - 1.5) }, { x: cx + dx * (hw + 1.6), z: cz + dz * (hw + 1.6) });
      // the tower above
      B.box(g, cx, F * 2 + 0.45, cz, w, h, w);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(trim, cx + dx * hw, F * 2 + 0.45, cz + dz * hw, 0.45, h, 0.45, false);
      for (let y = F * 2 + 9; y < h; y += 10) B.box(trim, cx, y, cz, w + 0.25, 0.2, w + 0.25, false);
      B.box(glow, cx, F * 2 + h + 0.45, cz, w * 0.7, 0.3, w * 0.7, false); B.cyl(silver, cx, F * 2 + h + 0.45, cz, 0.1, 0.3, rr(5, 14));
    };
    for (const x of [-54, -36, 0, 36, 54]) for (const z of [-54, -36, 0, 36, 54]) {
      if ((Math.abs(x) === 54 && Math.abs(z) === 54) || (x === 0 && z === 0)) continue;
      if ((Math.abs(x) === 36 && Math.abs(z) === 36) || R() < 0.7) tower(x, z, rr(11, 12.5));
    }
    // skyline beyond the walls
    for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, d = rr(105, 185); const h = rr(30, 130), w = rr(10, 20); B.box(glasses[i % 5], Math.cos(a) * d, 0, Math.sin(a) * d, w, h, w, false); }
    for (let i = -H; i <= H; i += 4) for (const [x, z, w, d] of [[i, -H, 4, 1], [i, H, 4, 1], [-H, i, 1, 4], [H, i, 1, 4]]) { B.box(black, x, 0, z, w, 1.3, d); B.box(glow, x, 1.3, z, w, 0.08, d, false); B.solid(x, 0, z, w, 8, d); }
    // central plaza: golden fountain and a raised marble deck
    B.box(marble, 0, 0, 0, 30, 0.14, 30, false);
    arena(B, 0, 0, B.players, 8.5);
    for (const s of [-1, 1]) {
      B.box(marble, s * 17, 0, s * 17, 9, 2.8, 9); B.stairs(stone, s * 17 - s * (4.5 + 7 * 0.55), s * 17, s > 0 ? 1 : 3, 3, 2.8);
      B.box(gold, s * 17, 2.8, s * 17 + s * 4.3, 9, 0.9, 0.35); B.box(gold, s * 17 + s * 4.3, 2.8, s * 17, 0.35, 0.9, 9);
    }
    // street cover: cars, planters, kiosks
    const car = (x, z, ry) => {
      const body = B.mat('car' + ((R() * 4) | 0), ['#c0392b', '#e8e8ee', '#1f3a93', '#f1c40f'][(R() * 4) | 0], { metalness: 0.85, roughness: 0.22 });
      const flip = Math.abs(Math.sin(ry)) > 0.7; B.box(body, x, 0.35, z, 2, 0.65, 4.4, false, ry); B.box(glasses[3], x, 1, z, 1.8, 0.6, 2.2, false, ry); B.box(body, x, 1.6, z, 1.7, 0.08, 1.9, false, ry);
      for (const [a, b] of [[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]]) B.geo(black, new T.CylinderGeometry(0.42, 0.42, 0.35, 16), x + (flip ? b : a), 0.42, z + (flip ? a : b), flip ? Math.PI / 2 : 0, 0, Math.PI / 2);
      B.solid(x, 0, z, flip ? 4.4 : 2, 1.65, flip ? 2 : 4.4);
    };
    for (let i = 0; i < 150; i++) {
      const x = rr(-66, 66), z = rr(-66, 66); if (Math.hypot(x, z) < 14 || inHouse(x, z, 3.2) || !freeSpot(B, x, z, 2.8)) continue;
      const k = R();
      if (k < 0.3) car(x, z, R() < 0.5 ? 0 : Math.PI / 2);
      else if (k < 0.6) { const long = R() < 0.5; B.box(stone, x, 0, z, long ? 4 : 1.4, 0.9, long ? 1.4 : 4); B.box(green, x, 0.9, z, long ? 3.8 : 1.2, 0.7, long ? 1.2 : 3.8); }
      else if (k < 0.75) { B.box(black, x, 0, z, 2.4, 2.6, 2.4); B.box(gold, x, 2.6, z, 2.8, 0.2, 2.8, false); B.box(glow, x, 1.4, z + 1.22, 1.6, 0.7, 0.05, false); }
      else { B.cyl(silver, x, 0, z, 0.09, 0.13, 4.2, true); B.box(glow, x, 4.2, z, 0.7, 0.18, 0.7, false); }
    }
    let n = 0; for (let t = 0; t < 900 && n < 16; t++) { const x = rr(-68, 68), z = rr(-68, 68); if (Math.hypot(x, z) < 14 || inHouse(x, z, 2) || !freeSpot(B, x, z, 1)) continue; B.container('crate', x, z, 0, R() < 0.5 ? 0 : Math.PI / 2); n++; }
    for (let t = 0; t < 900 && B.loose.length < 16; t++) { const x = rr(-66, 66), z = rr(-66, 66); if (Math.hypot(x, z) > 14 && !inHouse(x, z, 1) && freeSpot(B, x, z)) B.loose.push({ x, y: 0, z }); }
    B.legends.push({ x: 17 + 2, y: 2.8, z: 17 + 2 }, { x: -17 - 2, y: 2.8, z: -17 - 2 });
    for (let t = 0; t < 900 && B.spawns.length < 14; t++) { const x = rr(-66, 66), z = rr(-66, 66); if (Math.hypot(x, z) > 20 && !inHouse(x, z, 2) && freeSpot(B, x, z, 1.2)) B.spawns.push({ x, z }); }
    scatterNav(B, 68, 9);
  }

  /* ═════ map 3: Mittenpill's Mansion ═════ */
  function mansion(B) {
    const R = B.R, rr = (a, b) => a + R() * (b - a);
    const NX = 6, NZ = 5, S = 11, WH = 4.6, X0 = -NX * S / 2, Z0 = -NZ * S / 2;
    const paper = ['#8e3b46', '#2f5d50', '#3b4a73', '#7a5c33'].map((c, i) => B.mat('paper' + i, c, { tx: 'wallpaper', scale: 3 }));
    const wood = B.mat('mwood', '#6b4026', { tx: 'wood', scale: 2, roughness: 0.55 }), floor = B.mat('mfloor', '#9a6a3f', { tx: 'parquet', scale: 3, roughness: 0.35, metalness: 0.05 }),
      marble = B.mat('mmarble', '#e9e4da', { tx: 'marble', scale: 3, roughness: 0.15 }), ceil = B.mat('ceil', '#d9cfc0', { tx: 'stone', scale: 5 }), gold = B.mat('mgold', '#d4a53a', { metalness: 1, roughness: 0.3 }),
      red = B.mat('mcarpet', '#9c1f2e', { tx: 'carpet', scale: 5 }), blue = B.mat('mcarpet2', '#1f3f7a', { tx: 'carpet', scale: 5 }), cloth = B.mat('mcloth', '#efe6d8'), flame = B.mat('flame', '#ffd58a', { emissive: '#ffb347', emissiveIntensity: 2 }),
      steel = B.mat('msteel', '#777f8a', { metalness: 0.9, roughness: 0.35 }), books = ['#7c2d12', '#14532d', '#1e3a8a', '#713f12'].map((c, i) => B.mat('book' + i, c)), art = ['#c2410c', '#0e7490', '#a21caf'].map((c, i) => B.mat('art' + i, c, { tx: 'marble', scale: 1.5 }));
    ceil.userData.noCast = true;
    B.sky = { top: '#0b1026', hor: '#2b2340', fog: [30, 95], sun: '#aab8ff', sunI: 0.9, hemi: ['#fff0d8', '#8a6a55', 2.1] };
    B.indoor = true; B.bound = NX * S / 2 - 0.6;
    B.box(floor, 0, -2, 0, NX * S + 2, 2, NZ * S + 2, false);
    B.box(ceil, 0, WH, 0, NX * S + 2, 0.4, NZ * S + 2, false);
    // secret rooms: two corners, sealed. A = code vault, B = hidden behind a bookshelf
    const vault = [NX - 1, 0], lab = [0, NZ - 1], special = (i, j) => (i === vault[0] && j === vault[1]) || (i === lab[0] && j === lab[1]);
    // spanning tree of doorways through the ordinary rooms, plus a few loops
    const key = (a, b) => [a.join(), b.join()].sort().join('|'), open = new Set(), seen = new Set(['2,2']), stack = [[2, 2]];
    const near = ([i, j]) => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < NX && b < NZ && !special(a, b));
    while (stack.length) { const c = stack[stack.length - 1], next = near(c).filter(n => !seen.has(n.join())); if (!next.length) { stack.pop(); continue; } const n = next[(R() * next.length) | 0]; open.add(key(c, n)); seen.add(n.join()); stack.push(n); }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) if (!special(i, j)) for (const n of near([i, j])) if (R() < 0.22) open.add(key([i, j], n));
    // the grand hall: four rooms knocked into one for the cornucopia
    const great = (i, j) => (i === 2 || i === 3) && (j === 1 || j === 2);
    const vaultDoor = key(vault, [vault[0] - 1, 0]), labDoor = key(lab, [1, NZ - 1]);
    const wall = (x, z, alongX, mat, gap) => {
      const t = 0.5;
      const seg = (off, len, y0, h) => B.box(mat, x + (alongX ? off : 0), y0, z + (alongX ? 0 : off), alongX ? len : t, h, alongX ? t : len);
      const trim = (off, len) => B.box(wood, x + (alongX ? off : 0), 0, z + (alongX ? 0 : off), alongX ? len : t + 0.12, 1.05, alongX ? t + 0.12 : len, false);
      if (!gap) { seg(0, S, 0, WH); trim(0, S); return; }
      const side = (S - 3) / 2; seg(-(1.5 + side / 2), side, 0, WH); seg(1.5 + side / 2, side, 0, WH); seg(0, 3, 3.3, WH - 3.3); trim(-(1.5 + side / 2), side); trim(1.5 + side / 2, side);
      for (const s of [-1.55, 1.55]) B.box(gold, x + (alongX ? s : 0), 0, z + (alongX ? 0 : s), alongX ? 0.14 : t + 0.16, 3.35, alongX ? t + 0.16 : 0.14, false);
    };
    const codes = { vault: String(1000 + (R() * 9000 | 0)), lab: String(1000 + (R() * 9000 | 0)) };
    const lock = (id, x, z, alongX, mat, code, label, secret) => {
      const g = new T.Mesh(new T.BoxGeometry(alongX ? 3 : 0.3, 3.3, alongX ? 0.3 : 3), mat); g.position.set(x, 1.65, z); g.castShadow = true; B.scene.add(g);
      const col = B.solid(x, 0, z, alongX ? 3 : 0.5, 3.3, alongX ? 0.5 : 3);
      B.doors.push({ id, x, y: 1.5, z, mesh: g, col, code, label, secret, open: false });
    };
    for (let i = 0; i <= NX; i++) for (let j = 0; j < NZ; j++) {
      const x = X0 + i * S, z = Z0 + j * S + S / 2, inner = i > 0 && i < NX, k = inner ? key([i - 1, j], [i, j]) : '';
      const locked = k === vaultDoor || k === labDoor;
      if (!(great(i - 1, j) && great(i, j))) wall(x, z, false, paper[(i + j) % 4], inner && (open.has(k) || locked));
      if (k === vaultDoor) lock('vault', x, z, false, new T.MeshStandardMaterial({ color: '#8a939e', metalness: 0.95, roughness: 0.3 }), codes.vault, 'the vault', false);
      if (k === labDoor) {   // looks exactly like a bookshelf
        const shelf = new T.Group(); shelf.position.set(x, 1.65, z);
        const part = (w, h, d, m, px, py, pz) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); shelf.add(o); };
        part(0.4, 3.3, 3, wood, 0, 0, 0); for (let r = 0; r < 4; r++) for (let b = 0; b < 12; b++) part(0.5, 0.45 + (b % 3) * 0.08, 0.18, books[(r + b) % 4], 0, -1.2 + r * 0.75, -1.3 + b * 0.235);
        B.scene.add(shelf);
        B.doors.push({ id: 'lab', x, y: 1.5, z, mesh: shelf, col: B.solid(x, 0, z, 0.55, 3.3, 3), code: codes.lab, label: 'a bookshelf… with a tiny keypad', secret: true, open: false });
      }
    }
    for (let j = 0; j <= NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * S + S / 2, z = Z0 + j * S, inner = j > 0 && j < NZ, k = inner ? key([i, j - 1], [i, j]) : ''; if (!(great(i, j - 1) && great(i, j))) wall(x, z, true, paper[(i + j + 1) % 4], inner && open.has(k)); }
    // furnish the rooms
    const types = ['library', 'dining', 'bedroom', 'gallery', 'study', 'ballroom', 'kitchen', 'trophy'];
    let t = 0;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const cx = X0 + i * S + S / 2, cz = Z0 + j * S + S / 2;
      B.cyl(gold, cx, WH - 0.9, cz, 0.05, 0.05, 0.9); B.geo(gold, new T.TorusGeometry(0.8, 0.07, 8, 24), cx, WH - 0.95, cz, 0, Math.PI / 2);
      for (let a = 0; a < 8; a++) B.ball(flame, cx + Math.cos(a / 8 * 6.283) * 0.8, WH - 0.78, cz + Math.sin(a / 8 * 6.283) * 0.8, 0.09, 1, 1.8, 1);
      B.nav.push({ x: cx + 1.8, z: cz + 1.8 });
      for (const [a, b] of [[1, 0], [0, 1]]) if (i + a < NX && j + b < NZ && open.has(key([i, j], [i + a, j + b]))) { B.nav.push({ x: cx + a * S / 2, z: cz + b * S / 2 }); B.nav.push({ x: cx + a * 3, z: cz + b * 3 }); B.nav.push({ x: cx + a * (S - 3), z: cz + b * (S - 3) }); }
      if (special(i, j) || great(i, j)) continue;
      const kind = (i === 2 && j === 2) ? 'hall' : types[t++ % types.length];
      const q = 3.6;   // furniture stays near the walls so doorways stay clear
      if (kind === 'library') for (const [dx, dz] of [[-q, -q], [q, -q], [-q, q], [q, q]]) { B.box(wood, cx + dx, 0, cz + dz, 2.6, 3.2, 0.7); for (let r = 0; r < 4; r++) for (let b = 0; b < 9; b++) B.box(books[(r + b) % 4], cx + dx - 1.1 + b * 0.27, 0.3 + r * 0.72, cz + dz + (dz < 0 ? 0.3 : -0.3), 0.2, 0.5, 0.2, false); }
      else if (kind === 'dining') { B.box(red, cx, 0.01, cz, 8, 0.02, 6, false); B.box(cloth, cx, 0.8, cz, 4.6, 0.12, 1.8); B.box(wood, cx, 0, cz, 0.7, 0.8, 0.7); for (let s = -2; s <= 2; s += 1.33) for (const d of [-1.4, 1.4]) { B.box(wood, cx + s, 0, cz + d, 0.6, 0.55, 0.6); B.box(wood, cx + s, 0.55, cz + d * 1.18, 0.6, 0.8, 0.1); } for (let s = -1.5; s <= 1.5; s += 1.5) { B.cyl(gold, cx + s, 0.92, cz, 0.04, 0.1, 0.45); B.ball(flame, cx + s, 1.45, cz, 0.07, 1, 1.7, 1); } }
      else if (kind === 'bedroom') { B.box(blue, cx, 0.01, cz, 7, 0.02, 7, false); B.box(wood, cx - q + 0.3, 0, cz - q + 0.8, 2.6, 0.6, 3.2); B.box(cloth, cx - q + 0.3, 0.6, cz - q + 0.8, 2.4, 0.25, 3); B.box(wood, cx - q + 0.3, 0, cz - q - 0.9, 2.8, 2, 0.25); B.box(wood, cx + q, 0, cz + q, 2.2, 2.8, 1); }
      else if (kind === 'gallery') { for (const [dx, dz] of [[-q, -q], [q, q], [-q, q], [q, -q]]) { B.box(marble, cx + dx, 0, cz + dz, 1.1, 1.2, 1.1); B.cyl(marble, cx + dx, 1.2, cz + dz, 0.2, 0.35, 0.9); B.ball(marble, cx + dx, 2.35, cz + dz, 0.26); } B.box(red, cx, 0.01, cz, 2.4, 0.02, 10, false); }
      else if (kind === 'study') { B.box(red, cx, 0.01, cz, 6, 0.02, 6, false); B.box(wood, cx + q - 0.4, 0, cz - q + 0.6, 2.6, 1.1, 1.2); B.box(wood, cx + q - 0.4, 0, cz - q - 0.6, 0.8, 1.6, 0.6); B.cyl(gold, cx + q - 1, 1.1, cz - q + 0.6, 0.1, 0.16, 0.4); B.ball(flame, cx + q - 1, 1.6, cz - q + 0.6, 0.12); B.box(wood, cx - q, 0, cz + q, 2.4, 1.5, 1.4); }
      else if (kind === 'ballroom') { B.box(marble, cx, 0.01, cz, 9.6, 0.02, 9.6, false); for (const [dx, dz] of [[-2.8, -2.8], [2.8, 2.8], [-2.8, 2.8], [2.8, -2.8]]) B.cyl(marble, cx + dx, 0, cz + dz, 0.45, 0.55, WH, true); B.box(B.mat('piano', '#111114', { metalness: 0.6, roughness: 0.15 }), cx + q, 0, cz, 1.4, 1.2, 2.4); }
      else if (kind === 'kitchen') { B.box(marble, cx, 0, cz, 3.6, 1.1, 1.4); B.box(steel, cx - q - 0.4, 0, cz - q + 0.6, 1.4, 2.6, 1.2); B.box(marble, cx + q - 1, 0, cz + q + 0.6, 4, 1.1, 1.1); for (let p = -1.2; p <= 1.2; p += 0.8) B.cyl(steel, cx + p, 1.1, cz, 0.22, 0.2, 0.3); }
      else if (kind === 'trophy') { for (const dx of [-q, q]) { B.box(wood, cx + dx, 0, cz - q, 1.6, 0.4, 1.6); B.cyl(steel, cx + dx, 0.4, cz - q, 0.3, 0.45, 1.4, true); B.ball(steel, cx + dx, 2.1, cz - q, 0.3); B.cyl(steel, cx + dx + 0.5, 0.4, cz - q, 0.03, 0.03, 2.4); } B.box(red, cx, 0.01, cz, 5, 0.02, 8, false); }
      else { B.box(red, cx, 0.01, cz, 9, 0.02, 9, false); B.box(marble, cx - q, 0, cz - q, 1.4, 1.4, 1.4); B.cyl(gold, cx - q, 1.4, cz - q, 0.3, 0.5, 1); }
      for (const d of [-3.4, 3.4]) { B.box(gold, cx + d, 2.3, Z0 + j * S + 0.29, 1.5, 1.1, 0.06, false); B.box(art[(i + j + (d > 0)) % 3], cx + d, 2.4, Z0 + j * S + 0.33, 1.3, 0.9, 0.05, false); }
    }
    // loot
    const room = (i, j) => ({ x: X0 + i * S + S / 2, z: Z0 + j * S + S / 2 });
    arena(B, X0 + 3 * S, Z0 + 2 * S, B.players, 7.5);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      if (special(i, j) || great(i, j)) continue; const c = room(i, j);
      for (let a = 0; a < 20; a++) { const x = c.x + rr(-4.4, 4.4), z = c.z + rr(-4.4, 4.4); if ((Math.abs(x - c.x) > 2.4 || Math.abs(z - c.z) > 2.4) && Math.abs(x - c.x) > 1.6 && Math.abs(z - c.z) > 1.6 && freeSpot(B, x, z, 0.8)) { B.container('chest', x, z, 0, ((R() * 4) | 0) * Math.PI / 2); break; } }
      if (R() < 0.55) for (let a = 0; a < 20; a++) { const x = c.x + rr(-4, 4), z = c.z + rr(-4, 4); if (freeSpot(B, x, z)) { B.loose.push({ x, y: 0, z }); break; } }
      if (B.spawns.length < 16) for (let a = 0; a < 20; a++) { const x = c.x + rr(-3, 3), z = c.z + rr(-3, 3); if (freeSpot(B, x, z, 1)) { B.spawns.push({ x, z }); break; } }
    }
    const v = room(...vault), l = room(...lab);
    B.legends.push({ x: v.x, y: 0.9, z: v.z }, { x: l.x, y: 0.9, z: l.z });
    for (const s of [v, l]) { B.cyl(marble, s.x, 0, s.z, 0.7, 0.9, 0.9, false, 20); B.geo(B.mat('rune', '#c084fc', { emissive: '#a855f7', emissiveIntensity: 2 }), new T.TorusGeometry(2, 0.06, 8, 40), s.x, 0.05, s.z, 0, Math.PI / 2); B.container('chest', s.x + 3.5, s.z + 3.5); }
    // the plot: notes that lead to both codes
    const rooms = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) if (!special(i, j) && !great(i, j)) rooms.push([i, j]);
    rooms.sort(() => R() - 0.5);
    const note = (rm, dx, dz, title, text) => {
      const c = room(...rm); let x = c.x + dx, z = c.z + dz; for (let a = 0; a < 20 && !freeSpot(B, x, z, 0.4); a++) { x = c.x + rr(-4, 4); z = c.z + rr(-4, 4); }
      B.cyl(wood, x, 0, z, 0.25, 0.35, 1, false);
      const p = new T.Mesh(new T.BoxGeometry(0.5, 0.03, 0.65), new T.MeshStandardMaterial({ color: '#fff3d0', emissive: '#c9a96a', emissiveIntensity: 0.45 })); p.position.set(x, 1.05, z); B.scene.add(p);
      B.notes.push({ x, y: 1.1, z, title, text });
    };
    const c = codes;
    note([2, 2], -4, -4, "The butler's letter", 'Lord Mittenpill vanished on the night of the ball. His greatest invention, the SHOCKWAVER, never stays in one place: a chest, a floor, his vault. "The vault code is in two halves," he whispered. "The diary holds the first."');
    note(rooms[0], 3, 1, "Mittenpill's diary", 'They are after my machine. The vault code BEGINS with ' + c.vault.slice(0, 2) + '. The rest I hid where the cook would never read it: among my books.');
    note(rooms[1], -3, 1, 'A torn library card', 'The vault code ENDS with ' + c.vault.slice(2) + '. P.S. If you hear tapping inside the walls, do not answer it.');
    note(rooms[2], 1, -3, 'Blueprint', 'I built TWO Shockwavers, and they move every night. There is also a room behind a bookshelf in the far wing. Its keypad wants the year my butler was born… I wrote it on his birthday card.');
    note(rooms[3], -1, 3, 'A birthday card', '"Happy birthday, Jeeves! Born ' + c.lab + ' — you do not look a day over three hundred."');
    note(rooms[4], 2, 2, 'THE TRUTH (scratched into paper)', 'Mittenpill never left. The first Shockwave threw him INTO the walls. The butler has not aged since 1' + c.lab.slice(1, 4) + '. Who do you think wrote the first letter?');
  }

  const LIST = [
    { key: 'desert', name: 'Desert Oasis', legend: 'dagger', loot: 'barrel', build: desert },
    { key: 'city', name: 'Towering Metropolis', legend: 'katana', loot: 'crate', build: city },
    { key: 'mansion', name: "Mittenpill's Mansion", legend: 'shock', loot: 'chest', build: mansion },
  ];
  window.GUNNY_MAPS = {
    list: LIST, rng,
    build(three, scene, key, seed, players = 2) { T = three; const def = LIST.find(m => m.key === key), B = builder(scene, seed); B.players = players; def.build(B); B.finish(); B.def = def; return B; },
  };
})();
