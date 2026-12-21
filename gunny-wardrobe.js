/* GUNNY GUN GUN — the wardrobe: accessories, emotes and the page that shows everything you own. Loaded after gunny-skins.js. */
(() => {
  const EMOTES = [
    { key: 'thumbs', name: 'Thumbs Up', price: 3000, icon: '👍', code: 'KeyB', secs: 2.2 },
    { key: 'wave', name: 'Wave Dance', price: 3300, icon: '🌊', code: 'KeyZ', secs: 3.2 },
    { key: 'curtsey', name: 'Curtsey', price: 3600, icon: '🙇', code: 'KeyX', secs: 2.4 },
    { key: 'backflip', name: 'Backflip', price: 4000, icon: '🤸', code: 'KeyV', secs: 1.2 },
    { key: 'spin', name: 'Royal Spin', icon: '👑', code: 'KeyG', secs: 2.4, vip: true },
    { key: 'roar', name: 'ROAR', icon: '🦖', code: 'KeyT', secs: 2, vip: true, skin: 'dino' },
  ];
  const ITEMS = [
    { key: 'santa', name: 'Santa Hat', price: 0, icon: '🎅', slot: 'head', event: true },   // free to claim until Christmas Day
    { key: 'partyhat', name: 'Party Hat', price: 250, icon: '🥳', slot: 'head' },
    { key: 'eyepatch', name: 'Pirate Blindfold', price: 300, icon: '🏴‍☠️', slot: 'eyes' },
    { key: 'sneakers', name: 'Sneakers', price: 350, icon: '👟', slot: 'feet' },
    { key: 'sunglasses', name: 'Sunglasses', price: 400, icon: '🕶️', slot: 'eyes' },
    { key: 'headphones', name: 'Headphones', price: 500, icon: '🎧', slot: 'head' },
    { key: 'boots', name: 'Cowboy Boots', price: 600, icon: '🥾', slot: 'feet' },
    { key: 'slippers', name: 'Bunny Slippers', price: 700, icon: '🐰', slot: 'feet' },
    { key: 'chain', name: 'Gold Chain', price: 900, icon: '📿', slot: 'neck' },
    { key: 'katanas', name: 'Ninja Katanas', price: 1200, icon: '⚔️', slot: 'back' },
    { key: 'cape', name: 'Royal Cape', price: 2000, icon: '👑', slot: 'back' },
  ];
  const TINTS = { black: '#101014', blue: '#1d4ed8', pink: '#db2777', gold: '#d99a00' };
  const EM = {}, IT = {};
  EMOTES.forEach(e => { EM[e.key] = e; }); ITEMS.forEach(i => { IT[i.key] = i; });

  /* measurements of each body shape, so everything sits on it without poking through */
  const FIT = {
    human: {
      head: { y: 0.03, z: 0, rx: 0.2, ry: 0.2, rz: 0.2, top: 0.2, band: 0 },
      eye: { x: 0.068, y: 0.015, z: -0.238, r: 0.058, side: 0.205 },
      cape: { top: 0.25, bottom: 0.37, collar: 0.225, collarY: 1.47, line: [[1.5, 0.24], [1.38, 0.35], [1.0, 0.35], [0.8, 0.31], [0.45, 0.31]] },
      chain: { y: 1.43, back: 0.245, front: 0.265, x: 0.25, drop: 0.23 },
      swords: { z: 0.37, tilt: -0.12 },
      foot: { w: 0.23, y: -0.83, z: -0.05, l: 0.36, shin: 0.128 },
      arm: 0.25, shoulderZ: 0,
    },
    panda: {
      head: { y: 0.06, z: 0, rx: 0.335, ry: 0.295, rz: 0.3, top: 0.33, band: 0.14 },
      eye: { x: 0.11, y: 0.105, z: -0.345, r: 0.078, side: 0.335 },
      cape: { top: 0.34, bottom: 0.47, collar: 0.33, collarY: 1.475, line: [[1.52, 0.33], [1.42, 0.46], [1.0, 0.45], [0.9, 0.5], [0.75, 0.47], [0.45, 0.4]] },
      chain: { y: 1.47, back: 0.4, front: 0.43, x: 0.42, drop: 0.27 },
      swords: { z: 0.46, tilt: -0.15 },
      foot: { w: 0.32, y: -0.77, z: -0.07, l: 0.44, shin: 0.19 },
      arm: 0.34, shoulderZ: 0,
    },
    octopus: {
      head: { y: 0.04, z: 0, rx: 0.27, ry: 0.3, rz: 0.27, top: 0.34, band: 0 },
      eye: { x: 0.1, y: 0, z: -0.235, r: 0.075, side: 0.27 },
      cape: { top: 0.25, bottom: 0.36, collar: 0.22, collarY: 1.47, line: [[1.5, 0.25], [1.4, 0.3], [1.2, 0.3], [1.05, 0.34], [0.95, 0.4], [0.85, 0.45], [0.75, 0.5], [0.65, 0.55]] },
      chain: { y: 1.43, back: 0.26, front: 0.28, x: 0.25, drop: 0.22 },
      swords: { z: 0.38, tilt: -0.3 },
      foot: { w: 0.2, y: -0.83, z: -0.05, l: 0.3, shin: 0.085 },
      arm: 0.25, shoulderZ: 0,
    },
    lizard: {
      head: { y: 0.03, z: -0.01, rx: 0.17, ry: 0.17, rz: 0.19, top: 0.17, band: 0 },
      eye: { x: 0.075, y: 0.055, z: -0.2, r: 0.05, side: 0.172 },
      cape: { top: 0.25, bottom: 0.36, collar: 0.22, collarY: 1.47, line: [[1.5, 0.25], [1.4, 0.34], [1.2, 0.36], [1.05, 0.44], [0.95, 0.6], [0.85, 0.74], [0.75, 0.86], [0.65, 0.98]] },
      chain: { y: 1.43, back: 0.27, front: 0.3, x: 0.27, drop: 0.22 },
      swords: { z: 0.38, tilt: -0.3 },
      foot: { w: 0.22, y: -0.82, z: -0.08, l: 0.4, shin: 0.105 },
      arm: 0.25, shoulderZ: 0,
    },
    dino: {
      head: { y: 0.04, z: 0.02, rx: 0.22, ry: 0.22, rz: 0.22, top: 0.24, band: 0.04 },
      eye: { x: 0.132, y: 0.145, z: -0.228, r: 0.074, side: 0.215 },
      cape: { top: 0.27, bottom: 0.42, collar: 0.22, collarY: 1.475, line: [[1.5, 0.27], [1.4, 0.39], [1.2, 0.43], [1.08, 0.46], [1.0, 0.63], [0.9, 0.77], [0.8, 0.92], [0.7, 1.02]] },
      chain: { y: 1.46, back: 0.29, front: 0.37, x: 0.29, drop: 0.23 },
      swords: { z: 0.46, tilt: -0.7 },
      foot: { w: 0.3, y: -0.8, z: -0.1, l: 0.52, shin: 0.15 },
      arm: 0.25, shoulderZ: 0,
    },
  };

  const at = (line, y) => {                         // how far out the back is at this height
    if (y >= line[0][0]) return line[0][1];
    for (let i = 1; i < line.length; i++) if (y >= line[i][0]) { const [y0, z0] = line[i - 1], [y1, z1] = line[i]; return z0 + (z1 - z0) * (y0 - y) / (y0 - y1); }
    return line[line.length - 1][1];
  };

  // moves the cape cloth. It only ever billows away from the back, so it can't cut into the body.
  function flap(cape, time, speed) {
    const { mesh, trim, f, cols, rows } = cape, p = mesh.geometry.attributes.position, c = f.cape;
    const yTop = 1.49, yEnd = c.line[c.line.length - 1][0];
    for (let r = 0; r <= rows; r++) {
      const t = r / rows, half = c.top + (c.bottom - c.top) * t;
      for (let i = 0; i <= cols; i++) {
        const u = i / cols * 2 - 1;
        const wave = (0.5 + 0.5 * Math.sin(time * (3 + speed * 7) - t * 6 + u * 1.7)) * t * (0.025 + speed * 0.11);
        const lift = speed * 0.34 * t * t;
        const y = yTop + (yEnd - yTop) * t + lift * 0.35;
        const z = at(c.line, yTop + (yEnd - yTop) * t) + 0.025 - 0.07 * u * u * (1 - t) + lift + wave;
        p.setXYZ(r * (cols + 1) + i, u * half, y, z);
      }
    }
    p.needsUpdate = true; mesh.geometry.computeVertexNormals();
    const hem = trim.geometry.attributes.position;                                  // gold trim follows the bottom edge
    for (let i = 0; i <= cols; i++) { const n = rows * (cols + 1) + i; hem.setXYZ(i, p.getX(n), p.getY(n) + 0.045, p.getZ(n) + 0.012); hem.setXYZ(i + cols + 1, p.getX(n), p.getY(n) - 0.005, p.getZ(n) + 0.012); }
    hem.needsUpdate = true; trim.geometry.computeVertexNormals();
  }

  // puts the accessories on a body made by GUNNY_SKINS.body
  function dress(T, rig, wear) {
    const f = FIT[rig.type], w = wear || {};
    const M = (c, r = 0.6, m = 0.1, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
    const gold = M('#ffc21a', 0.25, 0.75, { emissive: '#7a5200', emissiveIntensity: 0.6 }), black = M('#111114', 0.5, 0.2), white = M('#f8fafc', 0.8, 0);
    const add = (geo, mat, x, y, z, p) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    const ball = r => new T.SphereGeometry(r, 16, 12), box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (a, b, h, open) => new T.CylinderGeometry(a, b, h, 20, 1, !!open);
    const tube = (pts, r, closed) => new T.TubeGeometry(new T.CatmullRomCurve3(pts, !!closed), 48, r, 8, !!closed);
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const hide = tag => rig.g.traverse(o => { if (o.userData[tag]) o.visible = false; });
    const h = f.head, e = f.eye;

    if (IT[w.head]) hide('hat');
    if (w.head === 'partyhat') {
      const hat = new T.Group(); hat.position.set(0, h.y + h.top - 0.04, h.z); rig.head.add(hat);
      add(new T.ConeGeometry(0.12, 0.3, 24), M('#7c3aed'), 0, 0.15, 0, hat); add(ball(0.04), gold, 0, 0.31, 0, hat);
      for (const [y, r, c] of [[0.05, 0.103, '#22d3ee'], [0.13, 0.071, '#facc15'], [0.21, 0.039, '#f472b6']]) add(new T.TorusGeometry(r, 0.012, 8, 28), M(c), 0, y, 0, hat).rotation.x = Math.PI / 2;
    }
    if (w.head === 'santa') {
      const R = h.rx * 0.92, s = R / 0.18, red = M('#d11a2a', 0.85, 0), hat = new T.Group(); hat.position.set(0, h.y + h.top * 0.52, h.z); hat.rotation.x = 0.12; rig.head.add(hat);
      add(new T.TorusGeometry(R, 0.05 * s, 12, 32), white, 0, 0, 0, hat).rotation.x = Math.PI / 2;           // fluffy brim
      add(new T.CylinderGeometry(R * 0.62, R * 0.98, 0.2 * s, 24, 1, true), red, 0, 0.1 * s, 0, hat).material.side = T.DoubleSide;
      const tip = new T.Group(); tip.position.set(0, 0.2 * s, 0); tip.rotation.x = 0.85; hat.add(tip);          // the tip flops over the back
      add(new T.ConeGeometry(R * 0.62, 0.24 * s, 24), red, 0, 0.12 * s, 0, tip);
      add(ball(0.065 * s), white, 0, 0.25 * s, 0, tip);                                                        // pom-pom
    }
    if (w.head === 'headphones') {
      const red = M('#dc2626', 0.35, 0.4), pts = [];
      for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; pts.push(V(Math.cos(a) * (h.rx + 0.025), h.y + Math.sin(a) * (h.top + 0.035), h.z + h.band * Math.min(1, Math.sin(a) * 2))); }
      add(tube(pts, 0.024), black, 0, 0, 0, rig.head);
      for (const s of [-1, 1]) { add(cyl(0.085, 0.085, 0.07), red, s * (h.rx + 0.025), h.y, h.z, rig.head).rotation.z = Math.PI / 2; add(cyl(0.05, 0.05, 0.02), black, s * (h.rx + 0.07), h.y, h.z, rig.head).rotation.z = Math.PI / 2; }
    }

    if (w.eyes === 'sunglasses') {
      const lens = M(TINTS[w.tint] || TINTS.black, 0.08, 0.6, { emissive: TINTS[w.tint] || TINTS.black, emissiveIntensity: 0.25 }), frame = w.tint === 'gold' ? gold : black;
      for (const s of [-1, 1]) {
        add(cyl(e.r, e.r, 0.016), lens, s * e.x, e.y, e.z, rig.head).rotation.x = Math.PI / 2;
        add(new T.TorusGeometry(e.r, 0.01, 8, 28), frame, s * e.x, e.y, e.z - 0.008, rig.head);
        add(tube([V(s * (e.x + e.r), e.y, e.z), V(s * e.side, e.y, e.z + 0.11), V(s * e.side, e.y, h.z)], 0.01), frame, 0, 0, 0, rig.head);
      }
      add(box(Math.max(0.02, 2 * (e.x - e.r) + 0.02), 0.014, 0.014), frame, 0, e.y + 0.012, e.z - 0.008, rig.head);
    }
    if (w.eyes === 'eyepatch') {
      add(cyl(e.r, e.r, 0.026), black, e.x, e.y, e.z, rig.head).rotation.x = Math.PI / 2;
      const pts = [];                                                           // the strap: a tilted loop round the head, through the patch
      for (let i = 1; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, y = e.y + 0.035 * (1 - Math.cos(a));
        const k = Math.sqrt(Math.max(0.2, 1 - Math.pow((y - h.y) / h.ry, 2)));
        const x0 = Math.sin(a) * (h.rx * k + 0.012), z0 = h.z - Math.cos(a) * (h.rz * k + 0.012);
        pts.push(V(e.x * Math.cos(a / 2) ** 8 + x0 * (1 - Math.cos(a / 2) ** 8), y, z0));
      }
      pts.unshift(V(e.x, e.y, e.z));
      add(tube(pts, 0.014, true), black, 0, 0, 0, rig.head);
    }

    if (IT[w.back]) hide('back');
    if (w.back === 'katanas') {
      const c = f.swords, set = new T.Group(); set.position.set(0, 1.17, c.z); set.rotation.x = c.tilt; rig.g.add(set);
      for (const s of [-1, 1]) {
        const k = new T.Group(); k.rotation.z = s * 0.62; k.position.z = s * 0.022; set.add(k);
        add(box(0.055, 0.82, 0.035), M('#1a1a20', 0.35, 0.5), 0, -0.08, 0, k);                   // sheath
        for (const y of [-0.47, 0.26]) add(box(0.065, 0.05, 0.045), gold, 0, y, 0, k);
        add(cyl(0.062, 0.062, 0.022), gold, 0, 0.345, 0, k);                                     // guard
        add(cyl(0.025, 0.025, 0.24), M('#7f1d1d', 0.7, 0), 0, 0.475, 0, k);                      // grip
        for (let i = 0; i < 4; i++) add(box(0.054, 0.014, 0.054), black, 0, 0.4 + i * 0.052, 0, k).rotation.y = 0.78;
        add(ball(0.032), gold, 0, 0.6, 0, k);
      }
    }
    if (w.back === 'cape') {
      const cols = 10, rows = 16, red = M('#620000', 0.8, 0, { side: T.DoubleSide, emissive: '#1c0000', emissiveIntensity: 0.5 });
      const mesh = add(new T.PlaneGeometry(1, 1, cols, rows), red, 0, 0, 0, rig.g);
      const trim = add(new T.PlaneGeometry(1, 1, cols, 1), M('#ffc21a', 0.3, 0.7, { side: T.DoubleSide, emissive: '#7a5200', emissiveIntensity: 0.6 }), 0, 0, 0, rig.g);
      mesh.frustumCulled = trim.frustumCulled = false;
      rig.cape = { mesh, trim, f, cols, rows }; flap(rig.cape, 0, 0);
      const c = f.cape, fur = add(new T.TorusGeometry(c.collar, 0.05, 10, 36), white, 0, c.collarY, 0, rig.g); fur.rotation.x = Math.PI / 2;
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3; add(ball(0.014), black, Math.cos(a) * (c.collar + 0.035), c.collarY + 0.035, Math.sin(a) * (c.collar + 0.035), rig.g); }
      add(ball(0.04), gold, 0, c.collarY - 0.01, -c.collar - 0.035, rig.g);                      // clasp
    }

    if (w.neck === 'chain') {
      const c = f.chain, pts = [];
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, front = Math.max(0, Math.cos(a)); pts.push(V(Math.sin(a) * c.x, c.y - c.drop * front * front, -Math.cos(a) * (front > 0 ? c.front : c.back))); }
      add(tube(pts, 0.019, true), gold, 0, 0, 0, rig.g);
      add(cyl(0.065, 0.065, 0.025), gold, 0, c.y - c.drop - 0.06, -c.front - 0.012, rig.g).rotation.x = Math.PI / 2;
    }

    if (IT[w.feet]) {
      hide('foot');
      const b = f.foot;
      (rig.feet ? rig.feet.map(ft => ({ leg: ft.leg, x: ft.x, z: ft.z - 0.06 })) : rig.legs.map(leg => ({ leg, x: 0, z: b.z }))).forEach(ft => {   // one pair per leg, or one per tentacle tip
        const leg = ft.leg, shoe = new T.Group(); shoe.position.set(ft.x, b.y, ft.z); leg.add(shoe);
        const oval = (mat, y, sx, sy, sz, z = 0) => add(ball(0.5), mat, 0, y, z, shoe).scale.set(sx, sy, sz);
        if (w.feet === 'sneakers') {
          add(box(b.w * 0.92, 0.045, b.l * 0.86), white, 0, -0.055, 0, shoe); oval(white, -0.055, b.w, 0.06, b.l);
          oval(M('#2563eb'), 0.01, b.w * 0.95, 0.15, b.l * 0.95);
          for (let i = 0; i < 3; i++) add(box(b.w * 0.4, 0.012, 0.02), white, 0, 0.088 - i * 0.008, -0.04 - i * 0.055, shoe);
        }
        if (w.feet === 'boots') {
          const tan = M('#8b4a1c', 0.55, 0.15), dk = M('#4a2409', 0.6, 0.1);
          oval(tan, 0, b.w * 0.95, 0.15, b.l); add(box(b.w * 0.8, 0.03, b.l * 0.8), dk, 0, -0.065, 0, shoe);
          add(cyl(b.shin + 0.012, b.shin, 0.26), tan, 0, 0.14, -b.z, shoe);
          add(new T.TorusGeometry(b.shin + 0.012, 0.016, 8, 28), dk, 0, 0.27, -b.z, shoe).rotation.x = Math.PI / 2;
          add(cyl(0.035, 0.035, 0.012), gold, 0, -0.01, b.l * 0.5, shoe).rotation.x = Math.PI / 2;   // spur
        }
        if (w.feet === 'slippers') {
          const pink = M('#ff9ecb', 0.95, 0);
          oval(pink, 0, b.w * 1.1, 0.18, b.l * 1.05);
          for (const s of [-1, 1]) {
            add(ball(0.035), pink, s * b.w * 0.2, 0.14, -b.l * 0.34, shoe).scale.set(0.8, 2.6, 0.7);   // ears
            add(ball(0.018), black, s * b.w * 0.18, 0.045, -b.l * 0.5, shoe);
          }
          add(ball(0.055), white, 0, 0.03, b.l * 0.5, shoe);
        }
      });
    }
  }

  // each arm gets its own shoulder, so emotes can move one at a time
  function shoulders(T, rig) {
    const f = FIT[rig.type];
    rig.sides = [-1, 1].map(s => {
      const p = new T.Group(); p.position.set(s * f.arm, 0, f.shoulderZ); p.rotation.order = 'ZXY';
      rig.arms.children.filter(o => o.isMesh && Math.sign(o.position.x) === s).forEach(o => { rig.arms.remove(o); o.position.x -= p.position.x; p.add(o); });
      const arm = p.children.find(o => o.geometry.type === 'CapsuleGeometry'), hand = p.children.find(o => o.geometry.type === 'SphereGeometry');
      if (arm && hand) {
        const { radius, length } = arm.geometry.parameters, axis = new T.Vector3(0, 1, 0).applyEuler(arm.rotation);
        if (axis.z < 0) axis.negate();
        const reach = arm.position.clone().addScaledVector(axis, -(length / 2 + radius * 0.7)).sub(hand.position);
        p.userData = { reach, parts: p.children.filter(o => o !== arm).map(o => [o, o.position.clone()]) };
      }
      rig.arms.add(p); return p;
    });
    const thumb = new T.Group(), hand = rig.sides[1].children.find(o => o.geometry.type === 'SphereGeometry');
    if (hand) {
      thumb.position.copy(hand.position); thumb.visible = false; rig.sides[1].add(thumb); rig.thumb = thumb;
      const m = new T.Mesh(new T.CapsuleGeometry(0.032, 0.11, 4, 8), hand.material), fist = new T.Mesh(new T.SphereGeometry(0.085, 14, 10), hand.material);
      m.position.set(0, 0.12, 0); thumb.add(m, fist);
      const d = rig.sides[1].userData; if (d.parts) d.parts.push([thumb, thumb.position.clone()]);
    }
  }

  // with a gun the hands meet on it; empty-handed they belong on the ends of the arms
  function hands(rig, free) {
    rig.sides.forEach(p => { const d = p.userData; if (d.parts) d.parts.forEach(([o, rest]) => { o.position.copy(rest); if (free) o.position.add(d.reach); }); });
  }

  // one moment of an emote. p runs from 0 to 1.
  function pose(rig, key, p, secs) {
    const [L, R] = rig.sides, [a, b] = rig.legs, g = rig.g, t = p * secs, ease = Math.min(1, p * 6, (1 - p) * 6);
    if (rig.thumb) rig.thumb.visible = key === 'thumbs';
    if (key === 'thumbs') {
      R.rotation.set(0.75 * ease, -0.15 * ease, 0);
      if (rig.thumb) rig.thumb.rotation.x = -rig.arms.rotation.x - R.rotation.x;
      rig.head.rotation.z = -0.18 * ease; g.position.y += Math.abs(Math.sin(t * 6)) * 0.04 * ease;
    }
    if (key === 'wave') {
      const s = Math.sin(t * 7);
      L.rotation.set((2.0 + s * 0.45) * ease, 0, (0.35 + Math.sin(t * 3.5) * 0.35) * ease); R.rotation.set((2.0 - s * 0.45) * ease, 0, (-0.35 + Math.sin(t * 3.5) * 0.35) * ease);
      g.rotation.z = Math.sin(t * 3.5) * 0.16 * ease; g.position.y += Math.abs(s) * 0.07 * ease;
      a.rotation.x = Math.max(0, s) * 0.35 * ease; b.rotation.x = Math.max(0, -s) * 0.35 * ease;
    }
    if (key === 'curtsey') {
      const d = Math.min(1, Math.sin(p * Math.PI) * 1.5);
      L.rotation.set(-0.7 * d, 0, -1.0 * d); R.rotation.set(-0.7 * d, 0, 1.0 * d);
      g.position.y -= 0.14 * d; g.rotation.x = -0.2 * d; rig.head.rotation.x = -0.4 * d;
      a.rotation.x = 0.28 * d; b.rotation.x = -0.6 * d;
    }
    if (key === 'spin') {
      const turn = p * p * (3 - 2 * p) * Math.PI * 4;
      rig.spin = turn; g.rotation.y += turn; g.position.y += Math.abs(Math.sin(p * Math.PI * 3)) * 0.35;
      L.rotation.set(2.4 * ease, 0, 0.7 * ease); R.rotation.set(2.4 * ease, 0, -0.7 * ease);
    }
    if (key === 'roar') {
      const shake = Math.sin(t * 38) * ease;
      rig.head.rotation.x = 0.5 * ease; rig.head.rotation.z = shake * 0.08; g.rotation.x = 0.12 * ease; g.rotation.z = shake * 0.025;
      L.rotation.set(0.7 * ease, 0, -0.9 * ease); R.rotation.set(0.7 * ease, 0, 0.9 * ease);
      if (rig.jaw) { rig.jaw.rotation.x = -0.6 * ease; rig.jaw.position.y = -0.105 - 0.09 * ease; }
    }
    if (key === 'backflip') {
      const turn = p * p * (3 - 2 * p) * Math.PI * 2, mid = 0.95, tuck = Math.sin(p * Math.PI);
      const back = -mid * Math.sin(turn);                        // turn about the middle of the body, not the feet
      g.rotation.x = turn; g.position.x += Math.sin(g.rotation.y) * back; g.position.z += Math.cos(g.rotation.y) * back; g.position.y += mid * (1 - Math.cos(turn)) + tuck * 1.1;
      a.rotation.x = b.rotation.x = 1.3 * tuck; L.rotation.set(1.6 * tuck, 0, 0); R.rotation.set(1.6 * tuck, 0, 0);
    }
  }

  // every frame, after the game has placed and walked the body
  function animate(rig, emote, dt, time, moving) {
    if (!rig.sides) return;
    rig.speed = (rig.speed || 0) + ((moving ? 1 : 0) - (rig.speed || 0)) * Math.min(1, dt * 8);
    if (rig.tents) rig.tents.forEach(t => t.segs.forEach((sg, i) => {   // the tentacles ripple, faster and wider while walking
      const k = i / 5, ph = time * (2 + rig.speed * 5) + t.phase + i * 0.7;
      const q = t.leg ? 0.5 : 1;   // the legs stay steadier, so shoes stay put
      sg.rotation.z = sg.userData.base + Math.sin(ph) * (0.03 + rig.speed * 0.12) * (0.4 + k) * q; sg.rotation.x = Math.cos(ph * 0.8) * (0.04 + rig.speed * 0.1) * k * q;
    }));
    rig.g.rotation.order = 'YXZ'; rig.g.rotation.x = rig.g.rotation.z = 0; rig.head.rotation.z = 0;
    rig.sides.forEach(s => s.rotation.set(0, 0, 0)); if (rig.thumb) rig.thumb.visible = false;
    if (rig.jaw) { rig.jaw.rotation.x = 0; rig.jaw.position.y = -0.105; }
    if (emote !== rig.emote) { rig.emote = emote; rig.emoteT = 0; }
    const e = EM[emote];
    rig.hold.visible = !e;
    if (e) {
      rig.emoteT += dt;
      if (rig.emoteT < e.secs) { rig.arms.rotation.x = 0; rig.head.rotation.x = 0; rig.legs[0].rotation.x = rig.legs[1].rotation.x = 0; pose(rig, emote, rig.emoteT / e.secs, e.secs); }
      else rig.hold.visible = true;
    }
    hands(rig, !rig.hold.visible || !rig.hold.children.length);
    if (rig.cape) flap(rig.cape, time, rig.speed);
  }

  window.GUNNY_WARDROBE = { emotes: EMOTES, items: ITEMS, tints: TINTS, emote: k => EM[k], item: k => IT[k], dress, shoulders, animate };

  Object.assign(GUNNY, {
    // what other players need to know to draw your accessories
    _look() { const w = this.wallet; return Object.assign({ tint: w.tint || 'black' }, w.wear); },

    /* ═════ emotes in a match ═════ */
    // bought ones live in the wallet; the VIP ones come with VIP Plus (and ROAR needs the dinosaur on)
    _hasEmote(e) { const w = this.wallet; return !!w && (e.vip ? w.vip === 2 && (!e.skin || w.skin === e.skin) : !!w.emotes[e.key]); },
    _roar(dist) { const v = 0.3 / (1 + (dist || 0) / 14); this._sound(150, 1.3, 'sawtooth', v); this._sound(95, 1.5, 'square', v * 0.6); this._sound(500, 1.1, 'sine', v * 0.8, true); },
    _emoteKey(code) {
      const e = EMOTES.find(x => x.code === code), me = this.me;
      if (!e || !me || me.dead || this.elim || this.state !== 'play' || me.emote || !this._hasEmote(e)) return;
      if (e.key === 'roar') this._roar(0);
      me.emote = e.key; me.emoteLeft = e.secs; this.aimToggle = this.aimHeld = false;
    },
    // your own emote is shown from in front; moving, jumping, shooting or aiming ends it
    _emoteView(dt, cam) {
      const me = this.me;
      if (me.emote) { me.emoteLeft -= dt; if (me.emoteLeft <= 0 || me.dead || this.elim || this.moving || this.firing || this.clicked || this.aimHeld || this.aimToggle || !me.ground || this.keys.Space) me.emote = ''; }
      if (!me.emote) { if (this.selfAv) this.selfAv.g.visible = false; return; }
      if (!this.selfAv) { this.selfAv = this._avatar(this.name, false, this.wallet.skin, this._look()); this.selfAv.tag.visible = false; }
      const a = this.selfAv; a.g.visible = true; a.g.position.set(me.x, me.y, me.z); a.g.rotation.y = me.yaw; a.g.scale.y = 1;
      animate(a, me.emote, dt, this.t, false);
      const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), d = Math.max(0.6, this._ray(me.x, me.y + 1.5, me.z, fx, 0, fz, 3.8) - 0.3);
      cam.position.set(me.x + fx * d, me.y + 1.7, me.z + fz * d); cam.rotation.set(-0.16, me.yaw + Math.PI, 0);
      this.vmRoot.visible = false;
    },

    /* ═════ the Christmas Santa Hat: free for everyone to claim once, until Christmas Day is over ═════ */
    _santaOpen() { const d = this.fakeNow || new Date(); return d.getMonth() === 11 && d.getDate() <= 25; },
    _eventButton(i) { return this._santaOpen() ? '<button onclick="GUNNY.claimSanta()">🎁 CLAIM FREE</button>' : '<span>Christmas event is over</span>'; },
    claimSanta() {
      const w = this.wallet; if (!w || w.items.santa || !this._santaOpen()) return;
      w.items.santa = true; w.wear.head = 'santa'; this._santaThanks = true;
      this.saveWallet(); this._santaBanner(); this._sound(880, 0.4, 'triangle', 0.15); setTimeout(() => this._sound(1175, 0.5, 'triangle', 0.15), 150);
      if (this.inWardrobe) { this._dressPreview(); this._wardrobeBody(); }
    },
    // the homepage notice
    async _santaBanner() {
      await this.walletReady;
      const box = document.getElementById('gg-santa'); if (!box || !this.wallet) return;
      const w = this.wallet;
      box.innerHTML = w.items.santa ? (this._santaThanks ? '<div style="font-weight:900">🎅 Santa Hat claimed, and it is on your head! Change it in Wardrobe → Accessories.</div>' : '') : !this._santaOpen() ? '' :
        '<button class="gg-big" style="font-size:18px;padding:10px 26px;background:linear-gradient(#ef4444,#15803d)" onclick="GUNNY.claimSanta()">🎅 CLAIM YOUR FREE SANTA HAT</button><div style="font-size:13px;font-weight:800">Free until Christmas Day (25 December) · one per player</div>';
    },

    /* ═════ the wardrobe page ═════ */
    async wardrobe() {
      await this.walletReady;
      this.inShop = false; this.inWardrobe = true; this.wTab = 'skins';
      if (!window.THREE) {
        this._ui('<div class="gg-menu"><div class="gg-logo" style="font-size:40px">WARDROBE</div><div>Loading…</div></div>');
        try { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = this.threeUrl; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); }); }
        catch (e) { return this.menu('Could not load the wardrobe.'); }
      }
      if (!this.inWardrobe || this.state !== 'menu') return;
      try { GUNNY_SKINS.photograph(window.THREE); } catch (e) { console.error(e); }
      this._ui('<div class="gg-menu gg-shop"><div class="gg-logo" style="font-size:36px">WARDROBE</div>' +
        '<div style="font-weight:900;font-size:18px">🪙 <span id="gg-wcoins"></span> coins <button onclick="GUNNY.menu()">BACK</button></div>' +
        '<canvas id="gg-look" width="520" height="520" style="width:260px;height:260px;flex:none"></canvas>' +
        '<div class="gg-tabs"><i id="gg-slide"></i>' + [['skins', 'SKINS'], ['emotes', 'EMOTES'], ['acc', 'ACCESSORIES']].map(([k, n]) => '<button onclick="GUNNY.wardrobeTab(\'' + k + '\')">' + n + '</button>').join('') + '</div>' +
        '<div id="gg-wbody" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:10px"></div></div>');
      this._preview();
      this._wardrobeBody();
    },
    wardrobeTab(tab) { this.wTab = tab; this._wardrobeBody(); },
    _wardrobeBody() {
      const box = document.getElementById('gg-wbody'), w = this.wallet; if (!box) return;
      document.getElementById('gg-wcoins').textContent = w.coins;
      document.getElementById('gg-slide').style.transform = 'translateX(' + ['skins', 'emotes', 'acc'].indexOf(this.wTab) * 100 + '%)';
      const card = (on, pic, name, buttons) => '<div class="gg-skin' + (on ? ' on' : '') + '">' + pic + '<b>' + name + '</b>' + buttons + '</div>';
      const icon = i => '<div style="font-size:44px;line-height:1.3">' + i + '</div>';
      const btn = (label, call, off) => '<button onclick="GUNNY.' + call + '"' + (off ? ' disabled' : '') + '>' + label + '</button>';
      const buy = (k, price) => btn('🪙 ' + price, 'buyItem(\'' + k + '\')', w.coins < price);
      let h = '';
      if (this.wTab === 'skins') {
        const mine = GUNNY_SKINS.all.filter(s => w.owned[s.key]), shots = GUNNY_SKINS.shots;
        h = '<div>Your skins (' + mine.length + '). Get more in the Skin Shop.</div><div class="gg-grid">' + mine.map(s => card(w.skin === s.key,
          shots[s.key] ? '<img alt="" src="' + shots[s.key] + '">' : '', s.name + (GUNNY_SKINS.special(s.key) ? ' ✨' : ''),
          w.skin === s.key ? '<span>✅ WEARING</span>' : btn('WEAR', 'wardrobeSkin(\'' + s.key + '\')'))).join('') + '</div>';
      }
      if (this.wTab === 'emotes') {
        h = '<div>In a match, press the emote\'s key. Moving or shooting stops it.</div><div class="gg-grid">' + EMOTES.map(e => card(this._hasEmote(e), icon(e.icon), e.name,
          btn('▶ PREVIEW', 'previewEmote(\'' + e.key + '\')') + (this._hasEmote(e) ? '<span>OWNED · KEY ' + this.keyName(e.key) + '</span>' : !e.vip ? buy(e.key, e.price) : '<span>' + (w.vip === 2 ? 'WEAR THE DINOSAUR' : 'VIP PLUS' + (e.skin ? ' + DINOSAUR' : '')) + '</span>'))).join('') + '</div>';
      }
      if (this.wTab === 'acc') {
        h = '<div>One each for head, eyes, back, neck and feet.</div><div class="gg-grid">' + ITEMS.map(i => {
          const own = w.items[i.key], on = w.wear[i.slot] === i.key;
          let extra = '';
          if (i.key === 'sunglasses' && own) extra = '<div>' + Object.keys(TINTS).map(t => '<button title="' + t + '" aria-label="' + t + ' sunglasses" onclick="GUNNY.tint(\'' + t + '\')" style="width:24px;height:24px;padding:0;margin:2px;border-radius:50%;background:' + TINTS[t] + ';border:3px solid ' + ((w.tint || 'black') === t ? '#fff' : '#ffffff44') + '"></button>').join('') + '</div>';
          return card(on, icon(i.icon), i.name, (!own ? (i.event ? this._eventButton(i) : buy(i.key, i.price)) : on ? btn('✅ TAKE OFF', 'equip(\'' + i.key + '\')') : btn('WEAR', 'equip(\'' + i.key + '\')')) + extra);
        }).join('') + '</div>';
      }
      box.innerHTML = h;
    },
    buyItem(key) {
      const w = this.wallet, e = EM[key], i = IT[key], x = e || i, bag = w && (e ? w.emotes : w.items);
      if (!x || !x.price || !bag || bag[key] || w.coins < x.price) return;
      w.coins -= x.price; bag[key] = true; if (i) w.wear[i.slot] = key;
      this.saveWallet(); this._dressPreview(); this._wardrobeBody(); this._sound(880, 0.3, 'triangle', 0.15);
    },
    equip(key) {
      const w = this.wallet, i = IT[key]; if (!i || !w.items[key]) return;
      if (w.wear[i.slot] === key) delete w.wear[i.slot]; else w.wear[i.slot] = key;
      this.saveWallet(); this._dressPreview(); this._wardrobeBody();
    },
    tint(t) { const w = this.wallet; if (!TINTS[t] || !w.items.sunglasses) return; w.tint = t; w.wear.eyes = 'sunglasses'; this.saveWallet(); this._dressPreview(); this._wardrobeBody(); },
    wardrobeSkin(key) { this.wear(key); this._dressPreview(); this._wardrobeBody(); },
    previewEmote(key) { if (this.look && EM[key]) { this.look.emote = key; this.look.left = EM[key].secs; this.look.rig.emote = ''; } },

    // the little turning model at the top of the wardrobe
    _preview() {
      const T = window.THREE, canvas = document.getElementById('gg-look'); if (!canvas) return;
      let r; try { r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { console.error(e); return; }
      r.setSize(520, 520, false); r.outputEncoding = T.sRGBEncoding;
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 0.1, 30); cam.position.set(0, 1.7, -5); cam.lookAt(0, 1.3, 0);
      scene.add(new T.HemisphereLight(0xffffff, 0x555566, 0.95)); const sun = new T.DirectionalLight(0xfff0d0, 0.9); sun.position.set(2, 3, -3); scene.add(sun);
      const look = this.look = { scene, rig: null, emote: '', left: 0, T };
      this._dressPreview();
      let last = performance.now(), time = 0;
      const tick = now => {
        if (!canvas.isConnected || this.look !== look) { this._undress(look); r.dispose(); r.forceContextLoss(); return; }
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; time += dt;
        const rig = look.rig;
        if (look.left > 0) { look.left -= dt; if (look.left <= 0) look.emote = ''; }
        const walking = !look.emote && time % 8 > 4;                             // strolls now and then, to show the cape off
        rig.g.position.set(0, 0, 0); rig.g.rotation.y = look.emote ? 0.35 : time * 0.7;
        const swing = walking ? Math.sin(time * 9) * 0.6 : 0; rig.legs[0].rotation.x = swing; rig.legs[1].rotation.x = -swing; rig.arms.rotation.x = 0; rig.head.rotation.x = 0;
        animate(rig, look.emote, dt, time, walking);
        r.render(scene, cam); requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    _undress(look) { if (!look.rig) return; look.scene.remove(look.rig.g); look.rig.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); look.rig = null; },
    _dressPreview() {
      const l = this.look; if (!l) return;
      this._undress(l);
      const rig = l.rig = GUNNY_SKINS.body(l.T, this.wallet.skin);
      shoulders(l.T, rig); dress(l.T, rig, this._look()); l.scene.add(rig.g);
    },
  });
})();
