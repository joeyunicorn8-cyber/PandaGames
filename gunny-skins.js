/* GUNNY GUN GUN — coins, the skin shop and what players look like. Loaded after gunny.js. */
(() => {
  const KILL_COINS = 20, WIN_COINS = 40;

  // key, name, price, suit, trousers/gear, skin tone, visor, accessory, accessory colour, finish
  const S = (key, name, price, suit, dark, face, visor, acc, col, fx) => ({ key, name, price, suit, dark, face, visor, acc, col, fx });
  const LIST = [
    S('recruit', 'Recruit', 0, '#d97706', '#14161c', '#e0ac86', '#7dd3fc'),
    S('forest', 'Forest Scout', 60, '#3f6212', '#1c2410', '#c68a63', '#bef264', 'cap', '#365314'),
    S('navy', 'Deep Navy', 60, '#1e3a8a', '#0b1020', '#e0ac86', '#93c5fd', 'cap', '#172554'),
    S('crimson', 'Crimson', 80, '#b91c1c', '#1c0a0a', '#8d5a3c', '#fecaca', 'bandana', '#111111'),
    S('snow', 'Snowfall', 80, '#e5e7eb', '#9ca3af', '#f1c7a5', '#38bdf8', 'cap', '#ffffff'),
    S('sandstorm', 'Sandstorm', 100, '#c2a36b', '#6b5530', '#a86f4c', '#422006', 'bandana', '#8a6a3a'),
    S('bubblegum', 'Bubblegum', 100, '#f472b6', '#831843', '#e0ac86', '#fce7f3', 'mohawk', '#22d3ee'),
    S('lime', 'Lime Rush', 120, '#84cc16', '#1a2e05', '#c68a63', '#111111', 'mohawk', '#facc15'),
    S('grape', 'Grape Soda', 120, '#7c3aed', '#2e1065', '#f1c7a5', '#e9d5ff', 'cap', '#c084fc'),
    S('courier', 'Courier', 150, '#0f766e', '#042f2e', '#8d5a3c', '#99f6e4', 'backpack', '#92400e'),
    S('hazard', 'Hazard Crew', 150, '#facc15', '#111111', '#e0ac86', '#111111', 'helmet', '#f59e0b'),
    S('medic', 'Field Medic', 180, '#f8fafc', '#b91c1c', '#c68a63', '#ef4444', 'backpack', '#dc2626'),
    S('tiger', 'Tiger Stripe', 200, '#ea580c', '#111111', '#e0ac86', '#fde047', 'catears', '#ea580c', 'stripes'),
    S('zebra', 'Zebra', 200, '#f5f5f5', '#111111', '#8d5a3c', '#111111', 'mohawk', '#111111', 'stripes'),
    S('cat', 'Alley Cat', 240, '#44403c', '#1c1917', '#f1c7a5', '#a3e635', 'catears', '#292524'),
    S('pirate', 'Pirate', 260, '#7f1d1d', '#111111', '#a86f4c', '#111111', 'tophat', '#111111'),
    S('chef', 'Head Chef', 260, '#f9fafb', '#374151', '#e0ac86', '#1f2937', 'chef', '#ffffff'),
    S('viking', 'Viking', 300, '#78350f', '#451a03', '#f1c7a5', '#bae6fd', 'horns', '#9ca3af'),
    S('wizard', 'Wizard', 350, '#3730a3', '#1e1b4b', '#e0ac86', '#fde047', 'wizard', '#312e81'),
    S('gentleman', 'Gentleman', 350, '#111827', '#030712', '#c68a63', '#d1d5db', 'tophat', '#0f172a'),
    S('angler', 'Deep Diver', 400, '#0369a1', '#082f49', '#e0ac86', '#fef08a', 'antenna', '#facc15'),
    S('ninja', 'Shadow Ninja', 450, '#18181b', '#09090b', '#18181b', '#ef4444', 'bandana', '#dc2626'),
    S('devil', 'Little Devil', 500, '#991b1b', '#450a0a', '#f87171', '#fde047', 'horns', '#111111'),
    S('angel', 'Angel', 550, '#fafafa', '#d4d4d8', '#f1c7a5', '#7dd3fc', 'angel', '#fde68a'),
    S('alien', 'Visitor', 600, '#6b7280', '#27272a', '#4ade80', '#000000', 'antenna', '#4ade80'),
    S('robot', 'Tin Robot', 650, '#9ca3af', '#4b5563', '#d1d5db', '#ef4444', 'antenna', '#ef4444', 'metal'),
    S('astronaut', 'Astronaut', 750, '#f3f4f6', '#6b7280', '#e0ac86', '#f59e0b', 'space', '#e5e7eb'),
    S('knight', 'Steel Knight', 850, '#cbd5e1', '#64748b', '#94a3b8', '#111111', 'helmet', '#e2e8f0', 'metal'),
    S('samurai', 'Samurai', 900, '#7f1d1d', '#18181b', '#e0ac86', '#facc15', 'horns', '#facc15'),
    S('neon', 'Neon Runner', 1000, '#06b6d4', '#111827', '#c68a63', '#f0abfc', 'mohawk', '#f0abfc', 'glow'),
    S('lava', 'Magma', 1100, '#ea580c', '#1c1917', '#7c2d12', '#fde047', 'horns', '#f97316', 'glow'),
    S('frost', 'Frost King', 1200, '#7dd3fc', '#0c4a6e', '#e0f2fe', '#ffffff', 'crown', '#bae6fd', 'glow'),
    S('toxic', 'Toxic', 1300, '#65a30d', '#14532d', '#bbf7d0', '#d9f99d', 'space', '#84cc16', 'glow'),
    S('phantom', 'Phantom', 1500, '#c4b5fd', '#4c1d95', '#ede9fe', '#22d3ee', 'cape', '#5b21b6', 'ghost'),
    S('hero', 'Super Hero', 1700, '#2563eb', '#1e3a8a', '#e0ac86', '#facc15', 'cape', '#dc2626'),
    S('silver', 'Silver Agent', 2000, '#e5e7eb', '#9ca3af', '#d1d5db', '#38bdf8', 'cape', '#94a3b8', 'metal'),
    S('gold', 'Solid Gold', 2500, '#fbbf24', '#b45309', '#fcd34d', '#111111', 'crown', '#fde047', 'metal'),
    S('diamond', 'Diamond', 3000, '#a5f3fc', '#0891b2', '#cffafe', '#ffffff', 'crown', '#ecfeff', 'metal'),
    S('galaxy', 'Galaxy Emperor', 3500, '#312e81', '#0b0a2a', '#818cf8', '#f0abfc', 'cape', '#7e22ce', 'glow'),
    S('phoenix', 'Phoenix', 3800, '#f97316', '#7f1d1d', '#fed7aa', '#fef08a', 'angel', '#fb923c', 'glow'),
    S('panda', 'Real Panda', 4000, '#f7f4ec', '#17171a', '#f7f4ec', '#111111', 'panda'),
  ];
  // exclusive skins. They are not in LIST, so the shop never shows or sells them: each has an owner, and the admin can gift them.
  const ADMIN = 'joypanda';
  const EXCLUSIVE = [
    S('dino', 'Dinosaur', 0, '#f0579f', '#b8246c', '#f0579f', '#111111', 'dino', '#8b5cf6'),
    S('goldpanda', 'Golden Panda', 0, '#ffd633', '#7a4a00', '#ffd633', '#111111', 'panda', '#ffb300', 'gold'),
    S('lizard', 'Lizard', 0, '#2f9a3a', '#175a24', '#46b24a', '#111111', 'lizard', '#e8a021'),   // gift only: no owner
    S('octopus', 'Octopus', 0, '#2229d6', '#10106a', '#4a4cff', '#111111', 'octopus', '#22d3ee'),   // gift only: no owner
  ];
  const OWNER = { dino: 'barbie', goldpanda: ADMIN };
  const FREE_VIP = { joypanda: 2, barbie: 1 };   // 1 = Standard VIP, 2 = VIP Plus
  const BY = {}; LIST.concat(EXCLUSIVE).forEach(s => { BY[s.key] = s; });
  const BOT_COLOURS = { HiddenBlue: '#2563eb', FE4R_ME101: '#b91c1c', gunszbot: '#15803d', G0T_SNIPED: '#111827', NoScopeNinja: '#6d28d9', BambooBandit: '#4d7c0f', LootGoblin7: '#a16207', SilentStorm: '#475569', TurboTaco: '#be185d' };

  // a player's body. Returns the moving parts so the game can animate them.
  function body(T, key, botName) {
    let k = BY[key] || BY.recruit;
    if (botName) k = Object.assign({}, BY.recruit, { suit: BOT_COLOURS[botName] || '#555555' });
    const M = (c, r = 0.7, m = 0.1, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
    const finish = c => k.fx === 'metal' ? M(c, 0.22, 0.95, { emissive: c, emissiveIntensity: 0.12 }) : k.fx === 'glow' ? M(c, 0.4, 0.2, { emissive: c, emissiveIntensity: 0.6 }) : k.fx === 'ghost' ? M(c, 0.3, 0.1, { emissive: c, emissiveIntensity: 0.45, transparent: true, opacity: 0.72 }) : M(c);
    const panda = k.acc === 'panda', dino = k.acc === 'dino', lizard = k.acc === 'lizard', octo = k.acc === 'octopus', gold = k.fx === 'gold';
    const shine = (c, glow) => M(c, 0.24, 0.7, { emissive: c, emissiveIntensity: glow });
    const g = new T.Group(), suit = gold ? shine(k.suit, 0.28) : finish(k.suit), dark = gold ? shine(k.dark, 0.12) : M(k.dark, panda ? 0.95 : 0.5, panda ? 0 : 0.4), skin = gold ? shine(k.face, 0.28) : M(k.face, panda ? 0.95 : 0.7, 0), visor = M(k.visor, 0.08, 0.9);
    const add = (geo, mat, x, y, z, p = g) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    const cap = (r, l) => new T.CapsuleGeometry(r, l, 4, 10), ball = r => new T.SphereGeometry(r, 18, 14), box = (x, y, z) => new T.BoxGeometry(x, y, z), cone = (r, h) => new T.ConeGeometry(r, h, 16), ring = (r, t) => new T.TorusGeometry(r, t, 8, 28);
    const head = new T.Group(); head.position.set(0, 1.62, 0); g.add(head);
    const arms = new T.Group(); arms.position.set(0, 1.38, 0); g.add(arms);
    const hold = new T.Group(); hold.position.set(0.07, -0.13, -0.45); arms.add(hold);

    if (dino) {
      const hide = M(k.suit, 0.75, 0), shade = M(k.dark, 0.75, 0), belly = M('#ffd1e6', 0.8, 0), spike = M(k.col, 0.55, 0.1), white = M('#ffffff', 0.3, 0), black = M('#111111', 0.15, 0);
      const legs = [-1, 1].map(s => {
        const p = new T.Group(); p.position.set(s * 0.19, 0.9, 0); g.add(p);
        add(ball(0.17), hide, 0, -0.1, 0.02, p).scale.set(0.9, 1.35, 1.1);              // thick thigh
        add(cap(0.125, 0.4), hide, 0, -0.5, 0.02, p);
        const foot = add(ball(0.13), shade, 0, -0.8, -0.08, p); foot.scale.set(1, 0.65, 1.5); foot.userData.foot = true;  // big foot
        for (const t of [-1, 0, 1]) { const c = add(cone(0.03, 0.09), white, t * 0.075, -0.83, -0.29, p); c.rotation.x = -Math.PI / 2; c.userData.foot = true; }
        return p;
      });
      add(ball(0.33), hide, 0, 1.13, 0.03).scale.set(1, 1.3, 0.95);
      add(ball(0.26), belly, 0, 1.08, -0.11).scale.set(0.92, 1.3, 0.85);
      [[0.17, 0, 0.88, 0.34], [0.13, 0, 0.74, 0.55], [0.095, 0, 0.64, 0.74], [0.065, 0, 0.6, 0.9]].forEach(([r, x, y, z]) => add(ball(r), hide, x, y, z).scale.set(1, 1, 1.5));  // tail
      add(cone(0.045, 0.2), hide, 0, 0.6, 1.07).rotation.x = Math.PI / 2;
      [[1.48, 0.3, 0.1], [1.3, 0.36, 0.11], [1.1, 0.37, 0.1], [0.97, 0.45, 0.09], [0.86, 0.65, 0.075], [0.75, 0.83, 0.06]].forEach(([y, z, h]) => { const o = add(cone(h * 0.55, h * 1.5), spike, 0, y, z); o.rotation.x = 1; o.userData.back = true; });  // back spikes
      add(cap(0.14, 0.1), hide, 0, -0.14, 0.03, head);                                   // neck
      add(ball(0.21), hide, 0, 0.04, 0.02, head);
      add(cap(0.1, 0.2), hide, 0, 0.015, -0.24, head).rotation.x = Math.PI / 2;           // upper jaw
      add(ball(0.11), hide, 0, 0.015, -0.34, head).scale.set(1.15, 0.85, 1);
      const jaw = add(ball(0.11), belly, 0, -0.105, -0.21, head); jaw.scale.set(1, 0.4, 1.5); jaw.userData.jaw = true;   // lower jaw
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) add(cone(0.017, 0.055), white, s * (0.092 - i * 0.008), -0.075, -0.15 - i * 0.065, head).rotation.x = Math.PI;  // teeth
        add(ball(0.066), white, s * 0.125, 0.14, -0.12, head);
        add(ball(0.033), black, s * 0.135, 0.145, -0.175, head);
        add(ball(0.018), black, s * 0.055, 0.095, -0.39, head);                            // nostrils
        const a = add(cap(0.07, 0.42), hide, s * 0.25, -0.08, -0.2, arms); a.rotation.set(1.15, 0, s * 0.35);
        add(ball(0.055), hide, s * 0.1, -0.15, -0.46, arms).scale.set(0.9, 0.8, 1.3);
        for (const t of [-1, 1]) add(cone(0.018, 0.07), white, s * 0.1 + t * 0.025, -0.165, -0.54, arms).rotation.x = -Math.PI / 2;  // claws
      }
      for (let i = 0; i < 3; i++) { const o = add(cone(0.05 - i * 0.006, 0.13 - i * 0.015), spike, 0, 0.27 - i * 0.07, -0.02 + i * 0.11, head); o.rotation.x = 0.35 + i * 0.4; o.userData.hat = true; }
      return { g, legs, arms, head, hold, jaw, type: 'dino' };
    }

    if (octo) {   // an octopus standing upright on six tentacles, with two more for arms (eight in all) and a glowing blue trail
      const hide = M(k.suit, 0.45, 0.05), shade = M(k.dark, 0.5, 0.05), glow = M('#7fe9ff', 0.3, 0, { emissive: '#22d3ee', emissiveIntensity: 0.9 }), white = M('#ffffff', 0.25, 0), black = M('#0b0b16', 0.15, 0);
      const tents = [];
      // one tentacle: a chain of segments that ripple. 'leans' bends each one outward (about its own z axis)
      const tentacle = (parent, theta, phase, o) => {
        const w = new T.Group(); w.position.set(Math.cos(theta) * o.out, o.y || 0, Math.sin(theta) * o.out); w.rotation.y = -theta; parent.add(w);
        const segs = []; let p = w;
        o.leans.forEach((lean, i) => {
          const r = o.r - i * o.dr, sg = new T.Group(); sg.position.set(0, i ? -o.gap : 0, 0); p.add(sg);
          add(cap(r, o.gap * 0.7), i % 2 ? shade : hide, 0, -o.gap / 2, 0, sg);
          if (i % 2) add(ball(r * 0.5), glow, -r * 0.85, -o.gap / 2, 0, sg);   // a glowing sucker on the inside
          sg.userData.base = lean; sg.rotation.z = lean; segs.push(sg); p = sg;
        });
        const t = { segs, phase, leg: !!o.leg }; tents.push(t); return t;
      };
      const LEG = { out: 0.09, leans: [0.35, 0.2, 0, -0.2, -0.3, -0.35], r: 0.1, dr: 0.012, gap: 0.15, leg: true };
      const feet = [];   // where each of the four feet goes (the tentacle tips), for shoes and slippers
      const legs = [-1, 1].map(s => {
        const p = new T.Group(); p.position.set(s * 0.14, 0.9, 0); g.add(p);
        const ts = (s < 0 ? [Math.PI * 1.2, Math.PI * 0.8] : [-Math.PI * 0.2, Math.PI * 0.2]).map((th, i) => tentacle(p, th, (s < 0 ? 0 : 3) + i * 1.3, LEG));   // two legs per side: four in all
        feet.push(...ts.map(t => ({ leg: p, seg: t.segs[t.segs.length - 1] })));
        return p;
      });
      for (const s of [-1, 1]) tentacle(g, s < 0 ? Math.PI : 0, s < 0 ? 1.7 : 4.4, { out: 0.27, y: 1.3, leans: [0.3, 0.1, 0.15, 0.35], r: 0.065, dr: 0.011, gap: 0.14 });   // two relaxed ones hanging at the sides
      add(ball(0.25), shade, 0, 0.98, 0.01).scale.set(1, 0.55, 1);                       // where the tentacles meet
      add(ball(0.22), hide, 0, 1.2, 0).scale.set(1, 1.15, 0.95);                         // body
      add(ball(0.27), hide, 0, 0.04, 0, head).scale.set(1, 1.12, 1);                     // the big round head
      for (let i = 0; i < 7; i++) {                                                      // glowing spots across the top
        const u = i * 2.4, ph = 0.35 + (i % 3) * 0.32, dx = Math.sin(ph) * Math.cos(u), dz = Math.sin(ph) * Math.sin(u);
        if (dz < -0.35) continue;
        add(ball(0.028), glow, dx * 0.27, 0.04 + Math.cos(ph) * 0.3, dz * 0.27, head).scale.set(1, 0.5, 1);
      }
      for (const s of [-1, 1]) {
        add(ball(0.075), white, s * 0.1, 0, -0.225, head);
        add(ball(0.04), black, s * 0.1, 0, -0.29, head).scale.set(1.7, 0.55, 0.45);      // wide sideways pupils
        const a = add(cap(0.065, 0.42), hide, s * 0.25, -0.08, -0.2, arms); a.rotation.set(1.15, 0, s * 0.35);   // the two arm tentacles
        add(ball(0.075), glow, s * 0.1, -0.15, -0.46, arms);
      }
      g.updateMatrixWorld(true);
      feet.forEach(f => { const tip = f.leg.worldToLocal(f.seg.localToWorld(new T.Vector3(0, -0.16, 0))); f.x = tip.x; f.z = tip.z; delete f.seg; });
      return { g, legs, arms, head, hold, type: 'octopus', tents, feet, trail: true };
    }

    if (lizard) {   // a lizard standing upright, the same height as everyone else
      const hide = M(k.suit, 0.8, 0), shade = M(k.dark, 0.8, 0), belly = M('#e6f08a', 0.85, 0), spike = M(k.col, 0.55, 0.1), eye = M('#ffe14d', 0.2, 0), black = M('#111111', 0.15, 0), white = M('#ffffff', 0.3, 0), tongue = M('#e11d48', 0.6, 0);
      const legs = [-1, 1].map(s => {
        const p = new T.Group(); p.position.set(s * 0.14, 0.9, 0); g.add(p);
        add(cap(0.1, 0.5), hide, 0, -0.4, 0, p);
        const foot = add(ball(0.12), shade, 0, -0.82, -0.08, p); foot.scale.set(1, 0.6, 1.55); foot.userData.foot = true;
        for (const t of [-1, 0, 1]) { const c = add(cone(0.025, 0.08), white, t * 0.06, -0.835, -0.27, p); c.rotation.x = -Math.PI / 2; c.userData.foot = true; }
        return p;
      });
      add(cap(0.21, 0.36), hide, 0, 1.17, 0.01);                                         // body
      add(ball(0.2), belly, 0, 1.12, -0.1).scale.set(0.85, 1.35, 0.7);                   // pale belly
      for (let i = 0; i < 5; i++) add(box(0.26 - i * 0.015, 0.012, 0.03), shade, 0, 1.28 - i * 0.07, -0.265 + i * 0.012);   // belly plates
      add(ball(0.2), hide, 0, 0.93, 0.03).scale.set(1, 0.8, 1);                          // hips
      [[0.15, 0.86, 0.26], [0.12, 0.78, 0.45], [0.095, 0.72, 0.64], [0.07, 0.68, 0.82], [0.045, 0.66, 0.98]].forEach(([r, y, z]) => add(ball(r), hide, 0, y, z).scale.set(1, 1, 1.5));   // tail
      [[1.45, 0.2, 0.07], [1.3, 0.23, 0.08], [1.15, 0.24, 0.08], [1.0, 0.27, 0.07], [0.9, 0.38, 0.06], [0.82, 0.55, 0.05]].forEach(([y, z, h]) => { const o = add(cone(h * 0.55, h * 1.6), spike, 0, y, z); o.rotation.x = 1.05; o.userData.back = true; });   // back spines
      add(cap(0.09, 0.08), hide, 0, -0.13, 0.02, head);                                  // neck
      add(ball(0.17), hide, 0, 0.03, 0.02, head).scale.set(1, 0.95, 1.05);               // head
      add(ball(0.095), hide, 0, -0.005, -0.2, head).scale.set(0.85, 0.7, 1.4);           // snout
      add(ball(0.08), belly, 0, -0.065, -0.19, head).scale.set(0.8, 0.35, 1.35);         // lower jaw
      add(box(0.02, 0.008, 0.07), tongue, 0, -0.06, -0.33, head);
      for (const s of [-1, 1]) {
        add(ball(0.058), eye, s * 0.115, 0.095, -0.085, head);
        add(ball(0.03), black, s * 0.147, 0.1, -0.095, head).scale.set(0.4, 1.7, 0.6);   // slit pupil
        add(ball(0.012), black, s * 0.035, 0.01, -0.34, head);                          // nostrils
        const a = add(cap(0.065, 0.42), hide, s * 0.25, -0.08, -0.2, arms); a.rotation.set(1.15, 0, s * 0.35);
        add(ball(0.07), hide, s * 0.1, -0.15, -0.46, arms);
        for (const t of [-1, 1]) add(cone(0.014, 0.06), white, s * 0.1 + t * 0.03, -0.16, -0.53, arms).rotation.x = -Math.PI / 2;   // claws
      }
      for (let i = 0; i < 3; i++) { const o = add(cone(0.035 - i * 0.005, 0.1 - i * 0.015), spike, 0, 0.2 - i * 0.04, 0.01 + i * 0.1, head); o.rotation.x = 0.4 + i * 0.35; o.userData.hat = true; }   // head crest
      return { g, legs, arms, head, hold, type: 'lizard' };
    }

    const legs = [-1, 1].map(s => {
      const p = new T.Group(); p.position.set(s * (panda ? 0.18 : 0.14), 0.9, 0); g.add(p);
      add(cap(panda ? 0.17 : 0.11, panda ? 0.46 : 0.6), dark, 0, -0.4, 0, p);
      const foot = panda ? add(ball(0.15), dark, 0, -0.77, -0.07, p) : add(box(0.19, 0.13, 0.32), dark, 0, -0.83, -0.05, p);
      if (panda) foot.scale.set(1, 0.7, 1.35);
      foot.userData.foot = true;
      return p;
    });
    for (const s of [-1, 1]) {
      const a = add(cap(panda ? 0.12 : 0.075, 0.42), panda ? dark : suit, s * (panda ? 0.34 : 0.25), -0.08, -0.2, arms); a.rotation.set(1.15, 0, s * 0.35);
      add(ball(panda ? 0.115 : 0.075), panda ? dark : skin, s * 0.1, -0.15, -0.46, arms);
    }

    if (panda) {
      add(ball(0.4), suit, 0, 1.1, 0).scale.set(1, 1.08, 0.92);                       // round white belly
      add(ring(0.31, 0.11), dark, 0, 1.38, 0).rotation.x = Math.PI / 2;               // black shoulder band
      add(ball(0.09), suit, 0, 0.92, 0.37);                                          // stubby tail
      add(ball(0.29), skin, 0, 0.06, 0, head).scale.set(1.12, 0.98, 1);
      for (const s of [-1, 1]) {
        add(ball(0.105), dark, s * 0.23, 0.31, 0.02, head);                           // ears
        const patch = add(ball(0.085), dark, s * 0.115, 0.09, -0.245, head); patch.scale.set(0.85, 1.25, 0.55); patch.rotation.z = -s * 0.6;
        add(ball(0.03), M('#ffffff', 0.2), s * 0.105, 0.105, -0.295, head); add(ball(0.015), M('#000000', 0.1), s * 0.103, 0.105, -0.321, head);
      }
      add(ball(0.12), skin, 0, -0.06, -0.24, head).scale.set(1.15, 0.8, 0.8);         // muzzle
      add(ball(0.045), dark, 0, -0.025, -0.34, head).scale.set(1.3, 0.85, 0.8);       // nose
      add(box(0.07, 0.012, 0.012), dark, 0, -0.1, -0.33, head);                       // mouth
      const stick = gold ? shine('#c99700', 0.15) : M('#6a9a3a', 0.6);
      for (let i = 0; i < 4; i++) { const b = add(new T.CylinderGeometry(0.04, 0.04, 0.24, 10), stick, -0.3 + i * 0.16, 0.86 + i * 0.19, 0.4); b.rotation.z = -0.7; b.userData.back = true; }  // bamboo on its back
      if (gold) {                                                                     // crown, sitting between the ears
        const crown = shine(k.col, 0.2), before = head.children.length;
        add(new T.CylinderGeometry(0.135, 0.125, 0.09, 24, 1, true), crown, 0, 0.32, 0, head).material.side = T.DoubleSide;
        add(ring(0.128, 0.014), crown, 0, 0.278, 0, head).rotation.x = Math.PI / 2;
        for (let i = 0; i < 6; i++) { const a = i * 1.047 - Math.PI / 2, x = Math.cos(a) * 0.132, z = Math.sin(a) * 0.132; add(cone(0.032, 0.11), crown, x, 0.42, z, head); add(ball(0.018), crown, x, 0.48, z, head); }
        add(ball(0.028), M('#e11d48', 0.15, 0.3, { emissive: '#e11d48', emissiveIntensity: 0.35 }), 0, 0.325, -0.135, head);  // ruby
        head.children.slice(before).forEach(o => { o.userData.hat = true; });
      }
      return { g, legs, arms, head, hold, type: 'panda' };
    }

    add(cap(0.24, 0.38), suit, 0, 1.18, 0); add(box(0.42, 0.3, 0.4), dark, 0, 1.22, 0); add(box(0.34, 0.36, 0.16), dark, 0, 1.2, 0.24);
    if (k.fx === 'stripes') for (const y of [0.98, 1.4, 1.5]) add(ring(0.235, 0.022), dark, 0, y, 0).rotation.x = Math.PI / 2;
    add(ball(0.17), skin, 0, 0, 0, head);
    add(new T.SphereGeometry(0.19, 16, 10, 0, 6.283, 0, 1.6), suit, 0, 0.03, 0, head);
    add(box(0.27, 0.075, 0.08), visor, 0, 0.01, -0.15, head);
    if (k.acc) {
      const worn = head.children.length, carried = g.children.length;
      const c = finish(k.col);
      const horn = (s, tilt, len) => { add(cone(0.05, len), c, s * 0.17, 0.2, 0, head).rotation.z = -s * tilt; };
      if (k.acc === 'cap') { add(new T.CylinderGeometry(0.19, 0.2, 0.1, 18), c, 0, 0.15, 0, head); add(box(0.22, 0.03, 0.16), c, 0, 0.12, -0.23, head); }
      if (k.acc === 'bandana') { add(ring(0.185, 0.035), c, 0, 0.07, 0, head).rotation.x = Math.PI / 2; add(box(0.05, 0.2, 0.03), c, 0.05, -0.02, 0.2, head).rotation.z = 0.5; }
      if (k.acc === 'mohawk') for (let i = 0; i < 5; i++) add(box(0.05, 0.14, 0.06), c, 0, 0.24 - Math.abs(i - 2) * 0.02, -0.12 + i * 0.06, head);
      if (k.acc === 'helmet') { add(ball(0.22), c, 0, 0.05, 0.02, head); add(box(0.27, 0.06, 0.08), visor, 0, 0.01, -0.19, head); }
      if (k.acc === 'horns') for (const s of [-1, 1]) horn(s, 0.6, 0.25);
      if (k.acc === 'catears') for (const s of [-1, 1]) horn(s * 0.7, 0.2, 0.15);
      if (k.acc === 'tophat') { add(new T.CylinderGeometry(0.25, 0.25, 0.03, 20), c, 0, 0.17, 0, head); add(new T.CylinderGeometry(0.15, 0.16, 0.26, 20), c, 0, 0.31, 0, head); }
      if (k.acc === 'chef') { add(new T.CylinderGeometry(0.15, 0.15, 0.18, 18), c, 0, 0.26, 0, head); add(ball(0.19), c, 0, 0.39, 0, head).scale.y = 0.65; }
      if (k.acc === 'wizard') { add(new T.CylinderGeometry(0.3, 0.3, 0.03, 20), c, 0, 0.16, 0, head); add(cone(0.18, 0.5), c, 0, 0.42, 0, head); add(ball(0.04), M('#fde047', 0.3, 0.3, { emissive: '#eab308' }), 0, 0.68, 0, head); }
      if (k.acc === 'crown') { add(new T.CylinderGeometry(0.17, 0.17, 0.09, 20, 1, true), c, 0, 0.23, 0, head).material.side = T.DoubleSide; for (let i = 0; i < 6; i++) add(cone(0.035, 0.12), c, Math.cos(i * 1.047) * 0.16, 0.33, Math.sin(i * 1.047) * 0.16, head); }
      if (k.acc === 'antenna') { add(new T.CylinderGeometry(0.012, 0.012, 0.24, 8), dark, 0, 0.3, 0, head); add(ball(0.055), M(k.col, 0.3, 0.2, { emissive: k.col, emissiveIntensity: 1 }), 0, 0.44, 0, head); }
      if (k.acc === 'space') { add(ball(0.28), M(k.col, 0.05, 0.3, { transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.02, 0, head); add(box(0.36, 0.44, 0.2), c, 0, 1.22, 0.36); }
      if (k.acc === 'backpack') { add(box(0.36, 0.42, 0.2), c, 0, 1.2, 0.38); add(box(0.3, 0.08, 0.06), dark, 0, 1.3, 0.5); }
      if (k.acc === 'cape') add(box(0.52, 0.95, 0.03), c, 0, 0.98, 0.38).rotation.x = -0.16;
      if (k.acc === 'angel') { add(ring(0.16, 0.022), M(k.col, 0.3, 0.6, { emissive: k.col, emissiveIntensity: 1 }), 0, 0.33, 0, head).rotation.x = Math.PI / 2; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const f = add(box(0.42 - i * 0.08, 0.11, 0.03), c, s * (0.4 - i * 0.04), 1.42 - i * 0.13, 0.32); f.rotation.z = s * (0.45 - i * 0.15); } }
      head.children.slice(worn).forEach(o => { o.userData.hat = true; });   // so a new hat or back piece can replace these
      g.children.slice(carried).forEach(o => { o.userData.back = true; });
    }
    return { g, legs, arms, head, hold, type: 'human' };
  }

  // small pictures of every skin for the shop, drawn once
  const shots = {};
  function photograph(T) {
    if (shots.recruit) return;
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(200, 240, false); r.outputEncoding = T.sRGBEncoding;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 200 / 240, 0.1, 20); cam.position.set(1.5, 1.6, -3.4); cam.lookAt(0, 1.06, 0);
    scene.add(new T.HemisphereLight(0xffffff, 0x555566, 0.95)); const sun = new T.DirectionalLight(0xfff0d0, 0.9); sun.position.set(2, 3, -3); scene.add(sun);
    for (const s of LIST.concat(EXCLUSIVE)) {
      const a = body(T, s.key); scene.add(a.g); r.render(scene, cam); shots[s.key] = r.domElement.toDataURL(); scene.remove(a.g);
      a.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
    r.dispose(); r.forceContextLoss();
  }

  window.GUNNY_SKINS = { list: LIST, all: LIST.concat(EXCLUSIVE), special: k => EXCLUSIVE.some(s => s.key === k), get: k => BY[k] || BY.recruit, body, photograph, shots };

  Object.assign(GUNNY, {
    KILL_COINS, WIN_COINS,
    // coins and owned skins live on the PandaGames account, with a copy in this browser
    async loadWallet() {
      this.wallet = null; this.cloud = null;
      const name = this.name, key = name.toLowerCase();
      let data = null, gifts = {}, promoRec = null;
      try { data = JSON.parse(localStorage.getItem('gunny_wallet_' + key)); } catch (e) {}
      try {
        const db = !this.offline && typeof getDb === 'function' && getDb();
        if (db && !/[.#$\[\]\/]/.test(key)) {
          const acc = (await Promise.race([db.ref('accounts/' + key).once('value'), new Promise((_, no) => setTimeout(() => no(new Error('timed out')), 5000))])).val();
          if (acc) { this.cloud = db.ref('accounts/' + key + '/gunny'); if (acc.gunny) data = acc.gunny; gifts = acc.gunnyGifts || {}; promoRec = acc.gunnyPromo || null; }
        }
      } catch (e) { console.error(e); }
      const w = this.wallet = { coins: Math.max(0, +(data && data.coins) || 0), owned: Object.assign({ recruit: true }, data && data.owned), skin: (data && BY[data.skin] && data.skin) || 'recruit',
        vip: [1, 2].includes(data && data.vip) ? data.vip : 0, vipCols: [0, 1].map(i => (data && data.vipCols && data.vipCols[i]) || ['#ffd23f', '#f472b6'][i]), vipTag: (data && data.vipTag) || '', tex: Object.assign({}, data && data.tex),
        items: Object.assign({}, data && data.items), emotes: Object.assign({}, data && data.emotes), wear: Object.assign({}, data && data.wear), tint: (data && data.tint) || 'black', promoOn: !!(data && data.promoOn), promo: null };
      if (key === 'joypanda' && !w.owned.panda) { w.owned.panda = true; w.skin = 'panda'; this.saveWallet(); }
      if (w.vip < (FREE_VIP[key] || 0)) { w.vip = FREE_VIP[key]; this.saveWallet(); }   // never lowers a tier they bought
      for (const s of EXCLUSIVE) {
        if (OWNER[s.key] !== key && gifts[s.key] !== true) { delete w.owned[s.key]; if (w.skin === s.key) w.skin = 'recruit'; }  // owner or gifted only
        else if (!w.owned[s.key]) { w.owned[s.key] = true; w.skin = s.key; this.saveWallet(); }
      }
      if (this._promoSync) await this._promoSync(promoRec);
      this._coinText();
      this._customButton();
    },
    // the admin's gift controls on the homepage (skins themselves are worn from the wardrobe)
    _customButton() {
      const box = document.getElementById('gg-custom');
      if (!box) return;
      box.innerHTML = this.name.toLowerCase() !== ADMIN ? '' : '<button onclick="const p=document.getElementById(\'gg-giftbox\');p.hidden=!p.hidden">👑 ADMIN: GIFT A SKIN</button><div id="gg-giftbox" hidden style="margin-top:8px;font-weight:800"><input id="gg-gift" maxlength="30" placeholder="Player\'s username" autocomplete="off" style="width:200px;text-align:center;pointer-events:auto"><br>' +
        EXCLUSIVE.map(s => '<button onclick="GUNNY.gift(\'' + s.key + '\')">🎁 ' + s.name.toUpperCase() + '</button>').join(' ') + '<br>' +
        EXCLUSIVE.map(s => '<button onclick="GUNNY.ungift(\'' + s.key + '\')">TAKE BACK ' + s.name.toUpperCase() + '</button>').join(' ') + '<div id="gg-giftmsg"></div></div>';
    },
    async gift(skin) {
      const s = EXCLUSIVE.find(x => x.key === skin), input = document.getElementById('gg-gift');
      if (!s || !input || this.name.toLowerCase() !== ADMIN) return;
      const say = t => { const e = document.getElementById('gg-giftmsg'); if (e) e.textContent = t; };
      const to = input.value.trim(), key = to.toLowerCase();
      if (!key || /[.#$\[\]\/]/.test(key)) return say('Type the player\'s username first.');
      const db = !this.offline && typeof getDb === 'function' && getDb();
      if (!db) return say('Gifting needs an internet connection.');
      say('Sending…');
      const inTime = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timed out')), 8000))]);
      try {
        if (!(await inTime(db.ref('accounts/' + key).once('value'))).val()) return say('There is no PandaGames account called "' + to + '".');
        // kept apart from the player's wallet, so their own saves can't wipe it
        await inTime(db.ref('accounts/' + key + '/gunnyGifts/' + skin).set(true));
        say('🎁 ' + s.name + ' sent to ' + to + '! They get it next time they open Gunny Gun Gun.');
      } catch (e) { console.error(e); say('Could not send the gift. Try again.'); }
    },
    // takes a gifted skin back. They lose it (and stop wearing it) the next time they open Gunny Gun Gun.
    async ungift(skin) {
      const s = EXCLUSIVE.find(x => x.key === skin), input = document.getElementById('gg-gift');
      if (!s || !input || this.name.toLowerCase() !== ADMIN) return;
      const say = t => { const e = document.getElementById('gg-giftmsg'); if (e) e.textContent = t; };
      const to = input.value.trim(), key = to.toLowerCase();
      if (!key || /[.#$\[\]\/]/.test(key)) return say('Type the player\'s username first.');
      if (OWNER[skin] === key) return say(s.name + ' belongs to ' + to + ', so it can\'t be taken back.');
      const db = !this.offline && typeof getDb === 'function' && getDb();
      if (!db) return say('Taking a gift back needs an internet connection.');
      say('Working…');
      const inTime = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timed out')), 8000))]);
      try {
        if (!(await inTime(db.ref('accounts/' + key).once('value'))).val()) return say('There is no PandaGames account called "' + to + '".');
        const ref = db.ref('accounts/' + key + '/gunnyGifts/' + skin);
        if ((await inTime(ref.once('value'))).val() !== true) return say(to + ' has not been gifted the ' + s.name + '.');
        await inTime(ref.remove());
        say(s.name + ' taken back from ' + to + '. It disappears the next time they open Gunny Gun Gun.');
      } catch (e) { console.error(e); say('Could not take it back. Try again.'); }
    },
    saveWallet() {
      try { localStorage.setItem('gunny_wallet_' + this.name.toLowerCase(), JSON.stringify(this.wallet)); } catch (e) {}
      if (this.cloud) this.cloud.set(this.wallet).catch(e => console.error(e));
    },
    _coinText() { const e = document.getElementById('gg-coins'); if (e && this.wallet) e.textContent = this.wallet.coins; },
    earn(n) {
      if (!this.wallet) return;
      this.wallet.coins += n; this.earned = (this.earned || 0) + n; this.saveWallet();
      this._feed('🪙 +' + n + ' coins');
    },
    async shop() {
      await this.walletReady;
      this.inShop = true;
      if (!window.THREE) {
        this._ui('<div class="gg-menu"><div class="gg-logo" style="font-size:40px">SKIN SHOP</div><div>Loading…</div></div>');
        try { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = this.threeUrl; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); }); }
        catch (e) { return this.menu('Could not load the shop.'); }
      }
      if (!this.inShop || this.state !== 'menu') return;
      try { photograph(window.THREE); } catch (e) { console.error(e); }
      this._shopPage();
    },
    _shopPage() {
      const w = this.wallet, old = document.querySelector('#gg-ui .gg-menu'), top = old ? old.scrollTop : 0;
      this._ui('<div class="gg-menu gg-shop"><div class="gg-logo" style="font-size:40px">SKIN SHOP</div>' +
        '<div style="font-weight:900;font-size:20px">🪙 ' + w.coins + ' coins</div><div>Elimination: +' + KILL_COINS + ' · Winning a game: an extra +' + WIN_COINS + '</div>' +
        '<button onclick="GUNNY.menu()">BACK</button><div class="gg-grid">' + LIST.map(s => {
          const own = w.owned[s.key], on = w.skin === s.key;
          return '<div class="gg-skin' + (on ? ' on' : '') + '">' + (shots[s.key] ? '<img alt="" src="' + shots[s.key] + '">' : '') + '<b>' + s.name + '</b>' +
            (on ? '<span>✅ WEARING</span>' : own ? '<button onclick="GUNNY.wear(\'' + s.key + '\')">WEAR</button>' : '<button onclick="GUNNY.buy(\'' + s.key + '\')"' + (w.coins < s.price ? ' disabled' : '') + '>🪙 ' + s.price + '</button>') + '</div>';
        }).join('') + '</div></div>');
      const page = document.querySelector('#gg-ui .gg-menu'); if (page) page.scrollTop = top;
    },
    buy(key) {
      const w = this.wallet, s = BY[key];
      if (!w || !s || !LIST.includes(s) || w.owned[key] || w.coins < s.price) return;
      w.coins -= s.price; w.owned[key] = true; w.skin = key; this.saveWallet(); this._shopPage(); this._sound(880, 0.3, 'triangle', 0.15);
    },
    wear(key) { const w = this.wallet; if (!w || !w.owned[key]) return; w.skin = key; this.saveWallet(); if (this.inShop) this._shopPage(); },
  });
})();
