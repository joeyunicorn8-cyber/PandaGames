/* BOAT BUILDER — build a boat block by block, then get it across three rivers. Three.js is fetched the first time you play. */
(() => {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  let T = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const HX = 3, HZ = 5, HY = 5;          // build area: 7 wide, 11 long, 5 high
  const WIDTH = 600, EDGE = 260;         // river runs from z=0 to z=WIDTH, banks sideways at ±EDGE
  const CAPTAIN = 80;

  /* w weight · b buoyancy · hp strength · acid resistance 0..1 · pow motor power · boost propeller bonus */
  const CATS = ['Materials', 'Floaties', 'Motors', 'Props', 'Seats', 'Lights', 'Extras'];
  const P = {};
  const part = (cat, key, name, color, o) => { P[key] = Object.assign({ cat, key, name, color, w: 5, b: 0, hp: 2, acid: 0.5 }, o); };
  part('Materials', 'timber', 'Timber', '#a8743f', { w: 30, b: 55, hp: 14, acid: 0.45 });
  part('Materials', 'bamboo', 'Bamboo', '#c9b458', { w: 15, b: 48, hp: 9, acid: 0.3 });
  part('Materials', 'concrete', 'Concrete', '#9a9a98', { w: 70, b: 88, hp: 40, acid: 0.6 });
  part('Materials', 'steel', 'Steel', '#7f8c99', { w: 95, b: 112, hp: 52, acid: 0.7, metal: 0.8 });
  part('Materials', 'titanium', 'Titanium', '#cfd6dd', { w: 45, b: 80, hp: 44, acid: 0.95, metal: 0.9 });
  part('Materials', 'fibre', 'Fibreglass', '#eef2f5', { w: 20, b: 58, hp: 18, acid: 0.8 });
  part('Materials', 'plastic', 'Plastic', '#2f9cf0', { w: 12, b: 42, hp: 8, acid: 0.85 });
  part('Materials', 'glass', 'Acid Glass', '#9fe8ff', { w: 40, b: 55, hp: 7, acid: 0.98, alpha: 0.45 });
  part('Materials', 'foam', 'Foam', '#f6e9f2', { w: 4, b: 62, hp: 3, acid: 0.15 });
  part('Materials', 'cardboard', 'Cardboard', '#b99a6b', { w: 4, b: 22, hp: 1, acid: 0 });
  part('Floaties', 'ring', 'Pool Ring', '#ff5fa2', { w: 3, b: 75 });
  part('Floaties', 'tube', 'Inflatable Tube', '#ffd23f', { w: 6, b: 110, hp: 3 });
  part('Floaties', 'barrel', 'Empty Barrel', '#2e6fb0', { w: 15, b: 140, hp: 10, acid: 0.7 });
  part('Floaties', 'pontoon', 'Pontoon', '#d94a3a', { w: 30, b: 230, hp: 18, acid: 0.75 });
  part('Floaties', 'duck', 'Giant Duck', '#ffe14a', { w: 8, b: 130, hp: 4 });
  part('Motors', 'oars', 'Oars', '#b5834b', { w: 8, pow: 10 });
  part('Motors', 'electric', 'Electric Motor', '#2ecc71', { w: 18, pow: 30 });
  part('Motors', 'outboard', 'Outboard', '#e63946', { w: 40, pow: 55 });
  part('Motors', 'v6', 'V6 Engine', '#3b4cca', { w: 90, pow: 105 });
  part('Motors', 'v8', 'V8 Monster', '#222831', { w: 160, pow: 170 });
  part('Motors', 'jet', 'Jet Drive', '#c0c7d1', { w: 110, pow: 200 });
  part('Motors', 'rocket', 'Rocket', '#ff7a1a', { w: 80, pow: 260 });
  part('Motors', 'paddle', 'Paddle Wheel', '#8d5a3b', { w: 55, pow: 45 });
  part('Motors', 'sail', 'Sail', '#f4f4f4', { w: 14, pow: 28 });
  part('Props', 'prop2', '2-Blade Prop', '#9aa3ad', { w: 6, boost: 0.25 });
  part('Props', 'prop4', 'Bronze 4-Blade', '#c8893a', { w: 12, boost: 0.45 });
  part('Props', 'turbo', 'Turbo Prop', '#5ff0ff', { w: 16, boost: 0.7 });
  part('Seats', 'bench', 'Wood Bench', '#a8743f', { w: 10, seat: 1 });
  part('Seats', 'captain', 'Captain Chair', '#8e1f2f', { w: 18, seat: 1 });
  part('Seats', 'sofa', 'Sofa', '#6b4fa8', { w: 35, seat: 1 });
  part('Seats', 'beach', 'Beach Chair', '#1fb5a9', { w: 6, seat: 1 });
  part('Lights', 'lantern', 'Lantern', '#ffb347', { w: 3, light: 1 });
  part('Lights', 'headlight', 'Headlight', '#fff6d0', { w: 6, light: 2 });
  part('Lights', 'flood', 'Floodlight', '#dff4ff', { w: 15, light: 3 });
  part('Lights', 'red', 'Red Light', '#ff3b3b', { w: 2, light: 1 });
  part('Lights', 'blue', 'Blue Light', '#3b7bff', { w: 2, light: 1 });
  part('Lights', 'disco', 'Disco Ball', '#e8e8ff', { w: 8, light: 1 });
  part('Extras', 'wheel', 'Steering Wheel', '#8a5a2b', { w: 6, wheel: 1 });
  part('Extras', 'rudder', 'Rudder', '#6d4c33', { w: 10, rudder: 1 });
  part('Extras', 'bumper', 'Tyre Bumper', '#1c1c1c', { w: 14, b: 25, hp: 8, bumper: 1 });
  part('Extras', 'armor', 'Armour Plate', '#4b5563', { w: 45, hp: 60, acid: 0.8, metal: 0.8 });
  part('Extras', 'pump', 'Bilge Pump', '#2aa198', { w: 15, pump: 1 });
  part('Extras', 'repair', 'Repair Kit', '#ffffff', { w: 8, repair: 1 });
  part('Extras', 'rail', 'Railing', '#d9d9d9', { w: 4, hp: 3 });
  part('Extras', 'canopy', 'Canopy', '#ff7a1a', { w: 12 });
  part('Extras', 'flag', 'Panda Flag', '#111111', { w: 2 });
  part('Extras', 'anchor', 'Anchor', '#333a44', { w: 50, hp: 4 });

  const LEVELS = [
    { name: 'THE WILD CURRENT', blurb: 'The current drags you downstream. Dodge rocks and logs.', water: '#2b86c9', sky: '#9fd4ff', fog: [150, 800], bank: '#4f9a3a', hull: 0, you: 4, sun: 1.1, amp: 0.45 },
    { name: 'THE ACID RIVER', blurb: 'It eats hulls, and it eats you much faster.', water: '#7be000', sky: '#4d5a22', fog: [80, 560], bank: '#5d5236', hull: 5, you: 14, sun: 0.8, amp: 0.35, glow: '#2c5a00' },
    { name: 'THE DROWNED GRAVEYARD', blurb: 'Pitch black. Something huge lives here. Light keeps it wary.', water: '#101a2c', sky: '#05060d', fog: [18, 190], bank: '#20241f', hull: 0, you: 8, sun: 0.16, amp: 0.7 },
  ];

  function stats(blocks) {
    const s = { w: 0, b: 0, hp: 40, power: 0, speed: 0, seats: 0, lights: 0, wheel: 0, rudder: 0, bumper: 0, pump: 0, repair: 0, motors: 0, props: 0, cx: 0, cz: 0, n: blocks.size };
    const motors = [], props = []; let acid = 0, acidN = 0;
    blocks.forEach((v, k) => {
      const p = P[v.t], [x, , z] = k.split(',').map(Number);
      s.w += p.w; s.b += p.b; s.hp += p.hp; s.cx += x * p.w; s.cz += z * p.w;
      if (p.pow) motors.push(p.pow); if (p.boost) props.push(p.boost);
      if (p.seat) s.seats++; if (p.light) s.lights += p.light;
      ['wheel', 'rudder', 'bumper', 'pump', 'repair'].forEach(f => { if (p[f]) s[f]++; });
      if (p.b > 0) { acid += p.acid; acidN++; }
    });
    if (s.w) { s.cx /= s.w; s.cz /= s.w; }
    motors.sort((a, b) => b - a); props.sort((a, b) => b - a);
    motors.forEach((m, i) => { s.power += m * (1 + (props[i] || 0)); });
    s.motors = motors.length; s.props = props.length;
    s.load = s.b ? (s.w + CAPTAIN) / s.b : 9;
    s.acid = acidN ? acid / acidN : 0;
    s.speed = Math.min(48, 4 + Math.sqrt(s.power / (1 + s.w / 600)) * 2.4);
    if (s.load > 0.85) s.speed *= 0.75;
    s.turn = 0.85 + 0.28 * Math.min(3, s.rudder);
    return s;
  }

  function starter() {
    const m = new Map(), set = (x, y, z, t) => m.set(x + ',' + y + ',' + z, { t, r: 0 });
    for (let x = -1; x <= 1; x++) for (let z = -2; z <= 2; z++) set(x, 0, z, 'timber');
    set(0, 0, -3, 'outboard'); set(0, 0, -4, 'prop2'); set(0, 1, 0, 'wheel'); set(0, 1, -1, 'captain'); set(0, 1, 2, 'headlight');
    return m;
  }

  /* ═════ models ═════ */
  const geos = {}, mats = {};
  const geo = (k, f) => geos[k] || (geos[k] = f());
  const mat = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] || (mats[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o))); };
  const box = (g, c, w, h, d, x = 0, y = 0, z = 0, o) => { const m = new T.Mesh(geo('b' + [w, h, d], () => new T.BoxGeometry(w, h, d)), mat(c, o)); m.position.set(x, y, z); g.add(m); return m; };
  const cyl = (g, c, r1, r2, h, x = 0, y = 0, z = 0, o, seg = 14) => { const m = new T.Mesh(geo('c' + [r1, r2, h, seg], () => new T.CylinderGeometry(r1, r2, h, seg)), mat(c, o)); m.position.set(x, y, z); g.add(m); return m; };
  const ball = (g, c, r, x = 0, y = 0, z = 0, o) => { const m = new T.Mesh(geo('s' + r, () => new T.SphereGeometry(r, 16, 12)), mat(c, o)); m.position.set(x, y, z); g.add(m); return m; };
  const torus = (g, c, r, t, x = 0, y = 0, z = 0, o) => { const m = new T.Mesh(geo('t' + [r, t], () => new T.TorusGeometry(r, t, 10, 22)), mat(c, o)); m.position.set(x, y, z); g.add(m); return m; };

  // each part sits in a 1×1×1 cell centred on the origin; +z is the front of the boat
  function partMesh(key) {
    const p = P[key], g = new T.Group(), c = p.color, X = Math.PI / 2, glow = { emissive: c, emissiveIntensity: 1 };
    if (p.cat === 'Materials') {
      const o = { metalness: p.metal || 0 }; if (p.alpha) Object.assign(o, { transparent: true, opacity: p.alpha, roughness: 0.1 });
      box(g, c, 0.98, 0.98, 0.98, 0, 0, 0, o);
      if (key === 'timber' || key === 'bamboo') for (let i = -1; i <= 1; i++) box(g, '#6e4a26', 0.03, 1, 1, i * 0.25);
      if (key === 'steel' || key === 'titanium') for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) ball(g, '#555', 0.05, x, 0.5, z);
    } else if (key === 'ring') torus(g, c, 0.34, 0.16, 0, -0.3).rotation.x = X;
    else if (key === 'tube') cyl(g, c, 0.36, 0.36, 1, 0, -0.12).rotation.x = X;
    else if (key === 'barrel') { cyl(g, c, 0.45, 0.45, 0.98).rotation.x = X; for (const z of [-0.3, 0.3]) torus(g, '#cccccc', 0.45, 0.03, 0, 0, z); }
    else if (key === 'pontoon') { cyl(g, c, 0.48, 0.48, 0.8).rotation.x = X; ball(g, '#eeeeee', 0.4, 0, 0, 0.35); ball(g, '#eeeeee', 0.4, 0, 0, -0.35); }
    else if (key === 'duck') { ball(g, c, 0.45, 0, -0.1).scale.set(1, 0.8, 1.1); ball(g, c, 0.25, 0, 0.3, 0.3); box(g, '#ff8a1a', 0.2, 0.08, 0.2, 0, 0.26, 0.56); ball(g, '#111', 0.04, 0.12, 0.37, 0.5); ball(g, '#111', 0.04, -0.12, 0.37, 0.5); }
    else if (key === 'oars') for (const s of [-1, 1]) { const a = cyl(g, c, 0.04, 0.04, 1.3, s * 0.35, -0.1, 0); a.rotation.z = s * 1.1; box(g, c, 0.22, 0.05, 0.35, s * 0.9, -0.4, 0); }
    else if (key === 'sail') { cyl(g, '#6d4c33', 0.06, 0.06, 2.6, 0, 0.8); box(g, c, 1.5, 1.5, 0.05, 0, 1.2, 0.08); box(g, '#6d4c33', 1.6, 0.07, 0.07, 0, 1.97); }
    else if (key === 'paddle') { const w = new T.Group(); for (let i = 0; i < 8; i++) { const b = box(w, c, 0.9, 0.9, 0.08); b.rotation.x = i * Math.PI / 8; } g.add(w); g.userData.spin = { o: w, axis: 'x' }; }
    else if (key === 'jet' || key === 'rocket') { cyl(g, c, 0.32, 0.4, 0.95, 0, 0, 0, { metalness: 0.7, roughness: 0.3 }).rotation.x = X; cyl(g, '#222', 0.22, 0.3, 0.2, 0, 0, -0.55).rotation.x = X; const f = cyl(g, key === 'jet' ? '#5fd8ff' : '#ff9a2a', 0.2, 0, 0.9, 0, 0, -1.05, { emissive: key === 'jet' ? '#2aa8ff' : '#ff6a00' }); f.rotation.x = X; g.userData.flame = f; if (key === 'rocket') cyl(g, '#e63946', 0, 0.32, 0.45, 0, 0, 0.68).rotation.x = X; }
    else if (p.cat === 'Motors') { const s = key === 'electric' ? 0.7 : key === 'v8' ? 1.15 : 1; box(g, c, 0.6 * s, 0.5 * s, 0.7 * s, 0, 0.12, 0); box(g, '#555', 0.14, 0.65, 0.14, 0, -0.4, -0.15); if (key === 'v6' || key === 'v8') for (const x of [-0.2, 0.2]) for (let i = 0; i < 3; i++) cyl(g, '#d0d4da', 0.07, 0.07, 0.25, x, 0.5 * s, -0.22 + i * 0.22, { metalness: 0.9, roughness: 0.3 }); }
    else if (p.cat === 'Props') { const w = new T.Group(), n = key === 'prop2' ? 2 : key === 'prop4' ? 4 : 6; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = box(w, c, 0.16, 0.42, 0.04, -Math.sin(a) * 0.22, Math.cos(a) * 0.22, 0, { metalness: 0.7, roughness: 0.35 }); b.rotation.set(0, 0.4, a); } cyl(w, '#444', 0.08, 0.08, 0.2).rotation.x = X; g.add(w); cyl(g, '#555', 0.05, 0.05, 0.6, 0, 0, 0.3).rotation.x = X; g.userData.spin = { o: w, axis: 'z' }; }
    else if (key === 'beach') { box(g, c, 0.6, 0.06, 0.7, 0, -0.25); box(g, c, 0.6, 0.7, 0.06, 0, 0.05, -0.4).rotation.x = -0.35; for (const x of [-0.28, 0.28]) box(g, '#ddd', 0.05, 0.25, 0.6, x, -0.38); }
    else if (p.cat === 'Seats') { const w = key === 'sofa' ? 1 : 0.7; box(g, c, w, 0.22, 0.65, 0, -0.2); box(g, c, w, 0.65, 0.14, 0, 0.2, -0.32); box(g, '#3a2a1a', w * 0.8, 0.2, 0.4, 0, -0.4); if (key !== 'bench') for (const x of [-w / 2, w / 2]) box(g, c, 0.12, 0.2, 0.65, x, 0.02); }
    else if (key === 'lantern') { cyl(g, '#333', 0.16, 0.2, 0.1, 0, -0.45); cyl(g, c, 0.14, 0.14, 0.35, 0, -0.23, 0, glow); cyl(g, '#333', 0, 0.2, 0.16, 0, 0.02); }
    else if (key === 'headlight' || key === 'flood') { const big = key === 'flood'; cyl(g, '#555', 0.05, 0.05, big ? 0.9 : 0.4, 0, big ? -0.05 : -0.3); const y = big ? 0.45 : 0; box(g, '#333', big ? 0.8 : 0.4, 0.34, 0.25, 0, y); box(g, c, big ? 0.7 : 0.3, 0.26, 0.04, 0, y, 0.14, glow); }
    else if (key === 'disco') { cyl(g, '#777', 0.04, 0.04, 0.7, 0, -0.15); ball(g, c, 0.25, 0, 0.3, 0, { metalness: 1, roughness: 0.1, emissive: '#8844cc', emissiveIntensity: 0.6, flatShading: true }); }
    else if (p.cat === 'Lights') { cyl(g, '#444', 0.18, 0.2, 0.15, 0, -0.42); ball(g, c, 0.17, 0, -0.22, 0, glow); }
    else if (key === 'wheel') { cyl(g, '#555555', 0.07, 0.1, 0.55, 0, -0.22, 0.05); torus(g, c, 0.3, 0.06, 0, 0.14); for (let i = 0; i < 3; i++) box(g, c, 0.66, 0.05, 0.05, 0, 0.14).rotation.z = i * Math.PI / 3; }
    else if (key === 'rudder') { box(g, c, 0.1, 0.9, 0.6, 0, -0.2, -0.2); cyl(g, '#555', 0.05, 0.05, 0.7, 0, 0.1, 0.1); }
    else if (key === 'bumper') torus(g, c, 0.3, 0.17);
    else if (key === 'armor') { box(g, c, 1, 1, 0.2, 0, 0, 0.38, { metalness: 0.8, roughness: 0.35 }); for (const x of [-0.35, 0.35]) for (const y of [-0.35, 0.35]) ball(g, '#222', 0.07, x, y, 0.5); }
    else if (key === 'pump') { cyl(g, c, 0.25, 0.3, 0.5, 0, -0.25); torus(g, '#222', 0.25, 0.06, 0.1, 0.05); }
    else if (key === 'repair') { box(g, c, 0.7, 0.4, 0.45, 0, -0.3); box(g, '#e63946', 0.3, 0.1, 0.02, 0, -0.3, 0.24); box(g, '#e63946', 0.1, 0.3, 0.02, 0, -0.3, 0.24); }
    else if (key === 'rail') { for (const x of [-0.45, 0.45]) cyl(g, c, 0.04, 0.04, 0.7, x, -0.15); box(g, c, 1, 0.07, 0.07, 0, 0.2); box(g, c, 1, 0.04, 0.04, 0, -0.1); }
    else if (key === 'canopy') { for (const x of [-0.42, 0.42]) cyl(g, '#ddd', 0.03, 0.03, 1, x); box(g, c, 1.05, 0.08, 1.05, 0, 0.48); }
    else if (key === 'flag') { cyl(g, '#ddd', 0.03, 0.03, 1.8, 0, 0.4); box(g, '#ffffff', 0.04, 0.5, 0.8, 0, 1.05, -0.4); ball(g, '#111', 0.11, 0.03, 1.05, -0.4); ball(g, '#111', 0.11, -0.03, 1.05, -0.4); }
    else if (key === 'anchor') { cyl(g, c, 0.07, 0.07, 0.8); torus(g, c, 0.12, 0.04, 0, 0.45); box(g, c, 0.5, 0.08, 0.08, 0, 0.2); torus(g, c, 0.3, 0.06, 0, -0.15).rotation.z = Math.PI; }
    return g;
  }

  function panda() {
    const g = new T.Group();
    ball(g, '#f5f5f5', 0.34, 0, 0.35); ball(g, '#f5f5f5', 0.3, 0, 0.85);
    for (const s of [-1, 1]) { ball(g, '#111', 0.11, s * 0.22, 1.12); ball(g, '#111', 0.09, s * 0.11, 0.9, 0.24); ball(g, '#111', 0.13, s * 0.33, 0.42, 0.08); ball(g, '#111', 0.15, s * 0.2, 0.08, 0.15); }
    ball(g, '#111', 0.05, 0, 0.8, 0.3);
    return g;
  }

  const CSS = `
  body:has(#screen-boat.active) #chat-bubble,body:has(#screen-boat.active) #chat-panel{display:none}
  #screen-boat{position:fixed;inset:0;padding:0;overflow:hidden;background:#0b1a2a;font-family:inherit;color:#fff;user-select:none}
  #bb-view,#bb-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
  #bb-ui,#bb-hud{position:absolute;inset:56px 0 0 0;pointer-events:none}
  #bb-bar{position:absolute;top:0;left:0;right:0;height:56px;box-sizing:border-box;padding:0 20px;display:flex;align-items:center;justify-content:space-between;background:rgba(0,0,0,.55);backdrop-filter:blur(8px);z-index:10}
  #bb-bar b{font-size:18px;letter-spacing:2px;text-shadow:0 1px 4px rgba(0,0,0,.6)}
  #screen-boat #bb-bar button{padding:8px 24px;font-size:13px;font-weight:800;letter-spacing:1px;border:2px solid rgba(255,255,255,.4);border-radius:30px;background:rgba(0,0,0,.5)}
  #screen-boat #bb-bar button:hover{border-color:#fff}#bb-ui>*,#bb-ui button{pointer-events:auto}
  #screen-boat button{font-family:inherit;color:#fff;cursor:pointer;border:2px solid transparent;border-radius:10px;background:#24405c}
  .bb-panel{position:absolute;background:rgba(8,20,34,.86);border-radius:16px;padding:12px;box-sizing:border-box}
  .bb-left{left:10px;top:10px;bottom:10px;width:292px;display:flex;flex-direction:column;gap:8px}
  .bb-title{font-size:24px;font-weight:900;font-style:italic;text-align:center}
  .bb-tabs{display:flex;flex-wrap:wrap;gap:4px}#screen-boat .bb-tabs button{font-size:12px;padding:5px 8px}
  .bb-parts{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start}
  #screen-boat .bb-parts button{padding:7px 5px;font-size:12px;text-align:left}.bb-parts i{display:block;width:100%;height:10px;border-radius:4px;margin-bottom:4px}.bb-parts small{display:block;opacity:.7;font-size:10px}
  #screen-boat button.on{border-color:#ffd23f;background:#365f87}
  .bb-right{right:10px;top:10px;width:230px;font-size:13px;display:flex;flex-direction:column;gap:5px;max-height:calc(100% - 100px);overflow-y:auto}
  .bb-right div.row{display:flex;justify-content:space-between}
  #screen-boat .bb-right button{padding:6px;font-size:12px}
  #screen-boat .bb-go{position:absolute;right:10px;bottom:14px;width:230px;padding:18px;font-size:26px;font-weight:900;background:linear-gradient(#35d06a,#168a3e);z-index:3}
  .bb-tip{position:absolute;left:312px;right:250px;bottom:12px;text-align:center;font-size:12px;text-shadow:0 1px 4px #000;pointer-events:none!important}
  .bb-top{position:absolute;top:10px;left:50%;transform:translateX(-50%);text-align:center;text-shadow:0 2px 6px #000;white-space:nowrap}
  .bb-bars{position:absolute;left:14px;bottom:14px;width:260px;font-size:12px;text-shadow:0 1px 3px #000}
  .bb-bar{height:14px;background:rgba(0,0,0,.55);border-radius:7px;overflow:hidden;margin:2px 0 7px}.bb-bar i{display:block;height:100%}
  .bb-msg{position:absolute;left:0;right:0;top:24%;text-align:center;font-size:26px;font-weight:900;text-shadow:0 3px 10px #000}
  .bb-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;min-width:320px;padding:24px}
  #screen-boat .bb-card button{padding:12px 22px;margin:6px;font-size:16px;font-weight:800}
  .bb-hurt{position:absolute;inset:0;box-shadow:inset 0 0 140px 40px rgba(220,20,20,.75);opacity:0}
  @media(max-width:800px){.bb-left{width:200px}.bb-parts{grid-template-columns:1fr}.bb-right{width:170px}#screen-boat .bb-go{width:170px;font-size:20px}.bb-tip{display:none}}`;

  const BOAT = {
    state: 'off', blocks: null, sel: 'timber', cat: 'Materials', rot: 0, erase: false, mirror: false, level: 0, keys: {},

    open() {
      const me = document.getElementById('display-username').textContent.trim();
      if (me) postSystemMsg(me + ' JOINED BOAT BUILDER');
      showScreen('boat');
      if (!document.getElementById('bb-css')) { const st = document.createElement('style'); st.id = 'bb-css'; st.textContent = CSS; document.head.appendChild(st); }
      const s = document.getElementById('screen-boat');
      s.innerHTML = '<div id="bb-view"></div><div id="bb-bar"><b>⛵ BOAT BUILDER</b><button onclick="BOAT.quit()">QUIT</button></div><div id="bb-hud"></div><div id="bb-ui"><div class="bb-panel bb-card">Loading the shipyard…</div></div>';
      const fail = () => { document.getElementById('bb-ui').innerHTML = '<div class="bb-panel bb-card">Couldn\'t start the 3D engine.<br><button onclick="BOAT.quit()">BACK</button></div>'; };
      const go = () => { T = window.THREE; if (!s.classList.contains('active')) return; try { this._init(); } catch (e) { console.error(e); fail(); } };
      if (window.THREE) return go();
      const sc = document.createElement('script'); sc.src = THREE_URL; sc.onload = go; sc.onerror = () => { sc.remove(); fail(); };
      document.head.appendChild(sc);
    },
    quit() { this.cleanup(); showScreen('game'); },
    esc() { if (this.state === 'river' || this.state === 'over' || this.state === 'won') this.toBuild(); else this.quit(); },
    cleanup() {
      cancelAnimationFrame(this._raf); clearTimeout(this._next);
      if (this._off) { this._off(); this._off = null; }
      Object.values(geos).forEach(g => g.dispose()); Object.values(mats).forEach(m => m.dispose());
      for (const k in geos) delete geos[k]; for (const k in mats) delete mats[k];
      if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
      this.renderer = this.scene = null; this.keys = {}; this.state = 'off';
    },

    _init() {
      this.cleanup();
      if (!this.blocks) {
        try { const a = JSON.parse(localStorage.getItem('pg_boat_design')); if (a && a.length) this.blocks = new Map(a.filter(e => P[e[1].t])); } catch (e) {}
        if (!this.blocks) this.blocks = starter();
      }
      const view = document.getElementById('bb-view');
      T.ColorManagement.legacyMode = false;
      const r = this.renderer = new T.WebGLRenderer({ antialias: true });
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(view.clientWidth || innerWidth, view.clientHeight || innerHeight, false);
      r.outputEncoding = T.sRGBEncoding; view.appendChild(r.domElement);
      this.camera = new T.PerspectiveCamera(55, (view.clientWidth || innerWidth) / (view.clientHeight || innerHeight), 0.2, 2500);
      this._bind(r.domElement);
      this.toBuild();
      let last = performance.now();
      const loop = now => {
        if (!this.renderer) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        try { this._step(dt); this.renderer.render(this.scene, this.camera); } catch (e) { console.error(e); }
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    },

    _bind(cv) {
      let down = null;
      const kd = e => {
        if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
        if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
        this.keys[e.code] = true;
        if (this.state === 'build') {
          if (e.code === 'KeyR') { this.rot = (this.rot + 1) % 4; this._ghost(); }
          if (e.code === 'KeyX') { this.erase = !this.erase; this._panel(); }
        } else if (this.state === 'river') {
          if (e.code === 'ArrowUp') this.gear = Math.min(5, this.gear + 1);
          if (e.code === 'ArrowDown') this.gear = Math.max(1, this.gear - 1);
        }
      };
      const ku = e => { this.keys[e.code] = false; };
      const pd = e => { down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, btn: e.button }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
      const pm = e => {
        if (down) {
          if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
          if (down.moved) { this.yaw -= (e.clientX - down.lx) * 0.006; this.pitch = clamp(this.pitch + (e.clientY - down.ly) * 0.005, 0.08, 1.45); }
          down.lx = e.clientX; down.ly = e.clientY;
        }
        if (this.state === 'build') { this._mouse = { x: e.clientX, y: e.clientY }; this._ghost(); }
      };
      const pu = e => { if (down && !down.moved && this.state === 'build') { this._mouse = { x: e.clientX, y: e.clientY }; this._place(down.btn === 2); } down = null; };
      const wheel = e => { e.preventDefault(); this.dist = clamp(this.dist * (e.deltaY > 0 ? 1.1 : 0.9), 6, 45); };
      const menu = e => e.preventDefault(), blur = () => { this.keys = {}; down = null; };
      const resize = () => { const w = cv.parentElement.clientWidth, h = cv.parentElement.clientHeight; if (!w) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); window.addEventListener('blur', blur); window.addEventListener('resize', resize);
      cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', blur); cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('contextmenu', menu);
      this._off = () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); window.removeEventListener('resize', resize); };
    },

    /* ═════ builder ═════ */
    toBuild() {
      clearTimeout(this._next);
      this.state = 'build'; this.yaw = 0.7; this.pitch = 0.6; this.dist = 17; this.keys = {};
      const sc = this.scene = new T.Scene(); sc.background = new T.Color('#8fcdf5');
      sc.add(new T.HemisphereLight(0xffffff, 0x446688, 0.8));
      const sun = new T.DirectionalLight(0xffffff, 0.9); sun.position.set(6, 12, 4); sc.add(sun);
      const water = new T.Mesh(new T.PlaneGeometry(400, 400), mat('#2b86c9', { roughness: 0.3 })); water.rotation.x = -Math.PI / 2; water.position.y = -0.56; sc.add(water);
      this.pad = box(sc, '#ffffff', HX * 2 + 1, 0.04, HZ * 2 + 1, 0, -0.52, 0, { transparent: true, opacity: 0.25 });
      const lines = [];
      for (let x = -HX - 0.5; x <= HX + 0.5; x++) lines.push(x, -0.49, -HZ - 0.5, x, -0.49, HZ + 0.5);
      for (let z = -HZ - 0.5; z <= HZ + 0.5; z++) lines.push(-HX - 0.5, -0.49, z, HX + 0.5, -0.49, z);
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
      sc.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#ffffff' })));
      const arrow = cyl(sc, '#ffd23f', 0, 0.7, 1.4, 0, -0.3, HZ + 1.8, {}, 4); arrow.rotation.x = Math.PI / 2;
      this.group = new T.Group(); sc.add(this.group);
      this.ghost = new T.Group(); sc.add(this.ghost); this._ghostKey = '';
      this._redraw();
      document.getElementById('bb-hud').innerHTML = '';
      this._panel();
    },
    _redraw() {
      this.group.clear(); this.meshes = [];
      this.blocks.forEach((v, k) => {
        const m = partMesh(v.t), [x, y, z] = k.split(',').map(Number);
        m.position.set(x, y, z); m.rotation.y = v.r * Math.PI / 2; m.userData.cell = k; this.group.add(m); this.meshes.push(m);
      });
    },
    _panel() {
      const info = p => p.pow ? 'power ' + p.pow : p.boost ? '+' + Math.round(p.boost * 100) + '% thrust' : p.cat === 'Materials' || p.cat === 'Floaties' ? 'float ' + p.b + ' · kg ' + p.w : p.light ? 'light ' + p.light : p.wheel ? 'needed to steer' : 'kg ' + p.w;
      const old = document.querySelector('.bb-parts'), scroll = old ? old.scrollTop : 0;
      document.getElementById('bb-ui').innerHTML =
        '<div class="bb-panel bb-left"><div class="bb-tabs">' +
        CATS.map(c => '<button class="' + (c === this.cat ? 'on' : '') + '" onclick="BOAT.setCat(\'' + c + '\')">' + c + '</button>').join('') +
        '</div><div class="bb-parts">' +
        Object.values(P).filter(p => p.cat === this.cat).map(p => '<button class="' + (p.key === this.sel && !this.erase ? 'on' : '') + '" onclick="BOAT.pick(\'' + p.key + '\')"><i style="background:' + p.color + '"></i>' + p.name + '<small>' + info(p) + '</small></button>').join('') +
        '</div></div><div class="bb-panel bb-right" id="bb-stats"></div>' +
        '<button class="bb-go" onclick="BOAT.submit()">SUBMIT ▶</button>' +
        '<div class="bb-tip">Click to place · Right-click to remove · Drag to look · Scroll to zoom · R rotate · X eraser<br>The yellow arrow is the FRONT of your boat</div>';
      document.querySelector('.bb-parts').scrollTop = scroll;
      this._stats();
    },
    _stats() {
      const s = stats(this.blocks), el = document.getElementById('bb-stats'); if (!el) return;
      const row = (a, b) => '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>';
      const float = !s.n ? 'No boat' : s.load > 1 ? '<span style="color:#ff6b6b">WILL SINK</span>' : s.load > 0.85 ? '<span style="color:#ffd23f">Low & slow</span>' : '<span style="color:#5fe08a">Floats</span>';
      el.innerHTML = row('Floating', float) + row('Load', s.b ? Math.round(s.load * 100) + '%' : '—') + row('Weight', Math.round(s.w) + ' kg') + row('Top speed', Math.round(s.speed * 2) + ' km/h') +
        row('Hull strength', Math.round(s.hp)) + row('Acid proofing', Math.round(s.acid * 100) + '%') + row('Motors / props', s.motors + ' / ' + s.props) + row('Light', s.lights) + row('Seats', s.seats) +
        (!s.wheel ? '<small style="color:#ff6b6b"><b>No steering wheel: you cannot steer! (Extras)</b></small>' : '') + (!s.motors ? '<small>No motor: you can only hand-paddle.</small>' : '') + (!s.seats ? '<small>No seat: crashes throw you overboard!</small>' : '') + (s.props > s.motors ? '<small>Each motor only uses one prop.</small>' : '') +
        '<button class="' + (this.erase ? 'on' : '') + '" onclick="BOAT.tool(\'erase\')">🧽 Eraser: ' + (this.erase ? 'ON' : 'off') + '</button>' +
        '<button class="' + (this.mirror ? 'on' : '') + '" onclick="BOAT.tool(\'mirror\')">🪞 Mirror: ' + (this.mirror ? 'ON' : 'off') + '</button>' +
        '<button onclick="BOAT.tool(\'starter\')">Starter boat</button><button onclick="BOAT.tool(\'clear\')">Clear all</button>';
    },
    setCat(c) { this.cat = c; this._panel(); },
    pick(k) { this.sel = k; this.erase = false; this._ghostKey = ''; this._panel(); },
    tool(t) {
      if (t === 'erase') this.erase = !this.erase;
      else if (t === 'mirror') this.mirror = !this.mirror;
      else { this.blocks = t === 'starter' ? starter() : new Map(); this._redraw(); this._save(); }
      this._panel();
    },
    _save() { try { localStorage.setItem('pg_boat_design', JSON.stringify([...this.blocks])); } catch (e) {} },
    // what is under the mouse: the block hit, and the empty cell next to the face you pointed at
    _aim() {
      if (!this._mouse) return null;
      const b = this.renderer.domElement.getBoundingClientRect();
      const rc = new T.Raycaster();
      this.camera.updateMatrixWorld(); this.scene.updateMatrixWorld();
      rc.setFromCamera(new T.Vector2((this._mouse.x - b.left) / b.width * 2 - 1, -(this._mouse.y - b.top) / b.height * 2 + 1), this.camera);
      const hit = rc.intersectObjects([...this.meshes, this.pad], true)[0];
      if (!hit) return null;
      let o = hit.object; while (o && !o.userData.cell) o = o.parent;
      let x, y, z;
      if (o) {
        const c = o.userData.cell.split(',').map(Number);
        const d = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), q = [Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)], i = q.indexOf(Math.max(...q));
        const n = c.slice(); n[i] += Math.sign(d.getComponent(i)) || 1; [x, y, z] = n;
      } else { x = Math.round(hit.point.x); y = 0; z = Math.round(hit.point.z); }
      const ok = Math.abs(x) <= HX && Math.abs(z) <= HZ && y >= 0 && y < HY && !this.blocks.has(x + ',' + y + ',' + z);
      return { hit: o ? o.userData.cell : null, x, y, z, ok };
    },
    _ghost() {
      const a = this._aim(), g = this.ghost;
      if (!a || (this.erase ? !a.hit : !a.ok)) { g.visible = false; return; }
      const key = this.erase ? 'erase' : this.sel + this.rot;
      if (key !== this._ghostKey) {
        this._ghostKey = key; g.clear();
        if (this.erase) box(g, '#ff2222', 1.08, 1.08, 1.08, 0, 0, 0, { transparent: true, opacity: 0.4 });
        else { const m = partMesh(this.sel); m.rotation.y = this.rot * Math.PI / 2; g.add(m); box(g, '#ffffff', 1.02, 1.02, 1.02, 0, 0, 0, { transparent: true, opacity: 0.22, depthWrite: false }); }
      }
      g.visible = true;
      if (this.erase) g.position.set(...a.hit.split(',').map(Number)); else g.position.set(a.x, a.y, a.z);
    },
    _place(remove) {
      const a = this._aim(); if (!a) return;
      if (remove || this.erase) {
        if (!a.hit) return;
        const [x, y, z] = a.hit.split(',').map(Number);
        this.blocks.delete(a.hit); if (this.mirror) this.blocks.delete((-x) + ',' + y + ',' + z);
      } else {
        if (!a.ok) return;
        this.blocks.set(a.x + ',' + a.y + ',' + a.z, { t: this.sel, r: this.rot });
        const mk = (-a.x) + ',' + a.y + ',' + a.z;
        if (this.mirror && !this.blocks.has(mk)) this.blocks.set(mk, { t: this.sel, r: (4 - this.rot) % 4 });
      }
      this._redraw(); this._save(); this._stats(); this._ghost();
    },
    submit() {
      if (!this.blocks.size) return;
      this._save(); this.startLevel(0);
    },

    /* ═════ the river ═════ */
    startLevel(i) {
      clearTimeout(this._next);
      const L = LEVELS[i], s = this.st = stats(this.blocks);
      this.live = new Map(this.blocks); this.parts = new Map(); this.debris = []; this.maxHp = s.hp; this.acidWear = 0; this.seatKey = null;
      this.level = i; this.state = 'river'; this.t = 0; this.gear = 3; this.keys = {};
      this.hull = s.hp; this.health = 100; this.sink = 0; this.wrecked = false; this.swim = false; this.hurt = 0; this.msgT = 0; this.cool = 0;
      this.pos = { x: i === 0 ? -90 : 0, z: 8 }; this.vel = { x: 0, z: 0 }; this.psi = 0; this.speed = 0;
      this.yaw = 0; this.pitch = 0.4; this.dist = 20;

      const sc = this.scene = new T.Scene(); sc.background = new T.Color(L.sky); sc.fog = new T.Fog(L.sky, L.fog[0], L.fog[1]);
      sc.add(new T.HemisphereLight(0xffffff, 0x334455, L.sun * 0.7));
      const sun = new T.DirectionalLight(i === 2 ? 0x8899ff : 0xffffff, L.sun * 0.8); sun.position.set(-40, 80, -20); sc.add(sun);
      const wg = new T.PlaneGeometry(EDGE * 2, WIDTH, 104, 150); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, WIDTH / 2);
      this.water = new T.Mesh(wg, new T.MeshStandardMaterial({ color: L.water, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.9, flatShading: true, emissive: L.glow || '#000000' }));
      sc.add(this.water);
      for (const z of [-60, WIDTH + 60]) box(sc, L.bank, EDGE * 2 + 200, 6, 120, 0, -1.8, z);
      for (const x of [-EDGE - 50, EDGE + 50]) box(sc, L.bank, 100, 14, WIDTH, x, 0, WIDTH / 2);
      for (let x = -40; x <= 40; x += 8) box(sc, '#7a5230', 7.6, 0.5, 14, x, 1.3, WIDTH + 2);
      for (const x of [-42, 42]) { cyl(sc, '#ffffff', 0.5, 0.5, 18, x, 9, WIDTH); ball(sc, '#ffd23f', 1.6, x, 19, WIDTH, { emissive: '#ffaa00', fog: false }); }

      const rnd = (a, b) => a + Math.random() * (b - a);
      for (let k = 0; k < 150; k++) {
        const far = Math.random() < 0.4, x = far ? rnd(-EDGE, EDGE) : (Math.random() < 0.5 ? -1 : 1) * rnd(EDGE + 4, EDGE + 60), z = far ? (Math.random() < 0.5 ? rnd(-90, -22) : rnd(WIDTH + 18, WIDTH + 100)) : rnd(0, WIDTH), y = far ? 1.2 : 7;
        if (i === 2) { cyl(sc, '#1a1512', 0.2, 0.9, 10, x, y + 4, z); box(sc, '#1a1512', 5, 0.4, 0.4, x, y + 6, z).rotation.z = rnd(-0.6, 0.6); }
        else { cyl(sc, '#5a3b22', 0.6, 0.8, 4, x, y + 1.5, z); cyl(sc, i ? '#4c4a24' : '#2f7d32', 0, 3.4, 8, x, y + 7, z, {}, 8); }
      }

      this.hazards = [];
      const add = (type, x, z, r, mesh, extra) => { mesh.position.set(x, 0, z); sc.add(mesh); this.hazards.push(Object.assign({ type, x, z, r, mesh, phase: rnd(0, 6) }, extra)); };
      const spot = k => ({ x: rnd(-150, 150), z: 45 + (WIDTH - 90) * (k + Math.random()) });
      const many = (n, f) => { for (let k = 0; k < n; k++) { const p = spot(k / n * 1); p.z = 45 + (WIDTH - 90) * (k + Math.random()) / n; f(p, k); } };
      const rock = r => { const g = new T.Group(); const m = new T.Mesh(geo('rock' + r, () => new T.DodecahedronGeometry(r)), mat('#6c6c68', { flatShading: true })); m.scale.y = 0.8; g.add(m); return g; };
      if (i === 0) {
        many(48, p => { const r = Math.round(rnd(2, 5)); add('rock', p.x, p.z, r * 0.85, rock(r)); });
        many(16, p => { const g = new T.Group(); cyl(g, '#6b4326', 1, 1, 10, 0, 0.3, 0).rotation.z = Math.PI / 2; add('log', rnd(-EDGE, EDGE), p.z, 3.5, g, { vx: rnd(7, 14) }); });
      } else if (i === 1) {
        many(24, p => { const r = Math.round(rnd(2, 4)); add('rock', p.x, p.z, r * 0.85, rock(r)); });
        many(26, p => { const g = new T.Group(); cyl(g, '#d9c227', 1.3, 1.3, 3, 0, 0.5); torus(g, '#222', 1.3, 0.15, 0, 1).rotation.x = Math.PI / 2; add('barrel', p.x, p.z, 1.6, g, { vx: rnd(-3, 3) }); });
        many(22, p => { const g = new T.Group(); torus(g, '#e6ff5a', 4, 0.35, 0, 0.5, 0, { emissive: '#99cc00' }).rotation.x = Math.PI / 2; cyl(g, '#caff33', 2, 3.2, 12, 0, 6, 0, { transparent: true, opacity: 0.7, emissive: '#7acc00' }); add('geyser', p.x * 0.7, p.z, 4, g); });
      } else {
        many(40, p => { const g = new T.Group(); box(g, '#59606a', 3, 5, 1, 0, 1.2).rotation.z = rnd(-0.3, 0.3); box(g, '#59606a', 4.4, 1, 1, 0, 2.4); add('rock', p.x, p.z, 2, g); });
        many(18, p => { const g = new T.Group(); torus(g, '#b48cff', 4, 0.25, 0, 0.5, 0, { emissive: '#7a3cff' }).rotation.x = Math.PI / 2; const arm = new T.Group(); for (let k = 0; k < 9; k++) ball(arm, '#3b1d4f', 1.6 - k * 0.14, Math.sin(k * 0.6) * 1.4, k * 1.7, 0); g.add(arm); add('tentacle', p.x * 0.6, p.z, 4, g, { arm }); });
        const g = new T.Group(); this.segs = [];
        for (let k = 0; k < 14; k++) { const seg = new T.Group(); ball(seg, '#123b33', 2.6 - k * 0.13); cyl(seg, '#0a1f1b', 0, 0.6, 2, 0, 2.4 - k * 0.12); if (!k) { for (const x of [-1.2, 1.2]) ball(seg, '#ff2020', 0.55, x, 1.3, 1.8, { emissive: '#ff0000', fog: false }); } g.add(seg); this.segs.push(seg); }
        sc.add(g); this.serpent = { x: 120, z: WIDTH * 0.55, rest: 7, trail: [] };
      }

      // your boat
      const boat = this.boat = new T.Group(), hullG = new T.Group(); boat.add(hullG); this.spins = []; this.flames = [];
      let seatAt = null, top = 0, lamps = 0;
      this.blocks.forEach((v, k) => {
        const [x, y, z] = k.split(',').map(Number), m = partMesh(v.t), p = P[v.t];
        m.position.set(x, y, z); m.rotation.y = v.r * Math.PI / 2; hullG.add(m);
        if (m.userData.spin) this.spins.push(m.userData.spin); if (m.userData.flame) this.flames.push(m.userData.flame);
        if (p.seat && !seatAt) { seatAt = [x, y - 0.1, z]; this.seatKey = k; }
        const entry = { m, x, y, z }; this.parts.set(k, entry);
        if (p.light && lamps < 5) { lamps++; const l = new T.PointLight(p.light > 1 ? 0xfff2cc : p.color, i === 2 ? 0.7 + p.light * 0.6 : 0.4, 14 + p.light * 18); l.position.set(x, y + 1, z + (p.light > 1 ? 2.5 : 0)); hullG.add(l); entry.lamp = l; }
        if (x === 0 && z === 0) top = Math.max(top, y + 0.5);
      });
      if (i === 2) { const l = new T.PointLight(0x8aa4ff, 0.5, 22); l.position.set(0, 4, 0); boat.add(l); }
      this.me = panda(); if (seatAt) this.me.position.set(...seatAt); else this.me.position.set(0, top || 0.5, 0);
      this.seatPos = this.me.position.clone(); boat.add(this.me); sc.add(boat);
      this.ride = clamp(0.5 - s.load, -0.45, 0.3) + 0.2;   // how high the bottom layer sits

      document.getElementById('bb-ui').innerHTML = '';
      document.getElementById('bb-hud').innerHTML = '<div class="bb-hurt" id="bb-hurt"></div><div class="bb-top"><div style="font-size:20px;font-weight:900">LEVEL ' + (i + 1) + '/3 · ' + L.name + '</div><div id="bb-dist"></div></div>' +
        '<div class="bb-bars"><div id="bb-spd"></div><div class="bb-bar"><i id="bb-gear" style="background:#4ac8ff"></i></div>Boat hull<div class="bb-bar"><i id="bb-hull" style="background:#ffb02e"></i></div>You<div class="bb-bar"><i id="bb-hp" style="background:#46d66b"></i></div>W/S drive · A/D steer · ↑/↓ speed · drag to look · Esc rebuild</div><div class="bb-msg" id="bb-msg"></div>';
      this._msg(L.blurb, 3.5);
      this._frame(0);
      if (!s.wheel) this._msg('No steering wheel! You can only go straight.', 4);
    },
    // snap off the parts closest to where the boat was struck (world point), or random hull parts for acid
    _break(at, count) {
      let lx = 0, lz = 0;
      if (at) {
        const dx = at.x - this.pos.x, dz = at.z - this.pos.z, c = Math.cos(this.psi), n = Math.sin(this.psi), d = Math.hypot(dx, dz) || 1;
        lx = (dx * c - dz * n) / d * 9; lz = (dx * n + dz * c) / d * 9;
      }
      const lost = [];
      for (let i = 0; i < count && this.parts.size; i++) {
        const score = e => at ? Math.hypot(e.x - lx, e.z - lz) - e.y * 0.4 : Math.random() + e.y * 2;
        const [key, e] = [...this.parts].map(a => [a, score(a[1])]).sort((a, b) => a[1] - b[1])[0][0];
        lost.push(P[this.live.get(key).t].name);
        this.parts.delete(key); this.live.delete(key);
        if (e.lamp) e.lamp.intensity = 0;
        this.scene.attach(e.m);
        this.debris.push({ m: e.m, t: 2.5, vx: (Math.random() - 0.5) * 8, vy: 5 + Math.random() * 5, vz: (Math.random() - 0.5) * 8 });
        if (key === this.seatKey) { this.seatKey = null; this.seatPos.y = 0.5; if (!this.swim) this.me.position.copy(this.seatPos); }
      }
      if (!lost.length) return;
      const had = this.st.wheel;
      this.st = stats(this.live); this.ride = clamp(0.5 - this.st.load, -0.45, 0.3) + 0.2;
      this._msg(had && !this.st.wheel ? 'YOUR STEERING WHEEL BROKE!' : 'Broke off: ' + lost.join(', '), 1.8);
      if (!this.parts.size) this._wreck('NOTHING LEFT OF YOUR BOAT! SWIM!');
    },
    _msg(text, secs) { const e = document.getElementById('bb-msg'); if (e) e.textContent = text; this.msgT = secs; },
    _wave(x, z) { const a = LEVELS[this.level].amp, t = this.t; return Math.sin(x * 0.18 + t * 1.8) * a * 0.55 + Math.sin(z * 0.13 + t * 1.3) * a * 0.45; },
    _current(z) {   // sideways flow, strongest mid-river
      const mid = Math.sin(Math.PI * clamp(z / WIDTH, 0, 1));
      if (this.level === 0) return mid * (5 + 3 * Math.sin(z * 0.025 + this.t * 0.5));
      return mid * Math.sin(z * 0.02) * (this.level === 1 ? 2.5 : 1.5);
    },
    _damageBoat(n, why) {
      if (this.wrecked) return;
      this.hull -= n; if (why) this._msg(why, 1.2);
      if (this.hull <= 0) { this.hull = 0; this._wreck('YOUR BOAT BROKE APART! SWIM!'); }
    },
    _wreck(text) {
      this.wrecked = true; this._overboard(); this._msg(text, 3);
    },
    _overboard() {
      if (this.swim) return;
      this.swim = true; this.cool = 1.5; this.yaw += this.psi;   // keep the camera where it is
      this.man = { x: this.pos.x - Math.cos(this.psi) * 4, z: this.pos.z + Math.sin(this.psi) * 4 };
      this.scene.add(this.me);
    },
    _hit(h, dmg, text) {
      const s = this.st, fast = Math.abs(this.speed) > 13;
      let nx = this.pos.x - h.x, nz = this.pos.z - h.z; const d = Math.hypot(nx, nz) || 1; nx /= d; nz /= d;
      this.vel.x = nx * 9; this.vel.z = nz * 9; this.speed *= -0.2;
      if (this.cool > 0) return;
      this.cool = 1; this.hurt = 0.6;
      const taken = dmg / (1 + 0.35 * s.bumper);
      this._damageBoat(taken, text);
      if (!this.wrecked) this._break(h, Math.min(3, 1 + Math.floor(taken / 30)));
      if (!s.seats && fast && !this.wrecked) { this._overboard(); this._msg('Thrown overboard! Swim back to your boat.', 2.5); }
    },
    _step(dt) {
      if (this.state === 'river') this._frame(dt);
      const c = this.camera;
      let tx = 0, ty = 1, tz = 0, back = 0;
      if (this.state !== 'build' && this.boat) {
        const f = this.swim ? this.man : this.pos; tx = f.x; ty = 1.5; tz = f.z; back = this.swim ? 0 : this.psi;
      }
      const a = this.yaw + back, h = Math.cos(this.pitch) * this.dist;
      c.position.set(tx - Math.sin(a) * h, ty + Math.sin(this.pitch) * this.dist, tz - Math.cos(a) * h);
      c.lookAt(tx, ty, tz);
    },
    _frame(dt) {
      const L = LEVELS[this.level], s = this.st, k = this.keys;
      this.t += dt; this.cool -= dt; this.hurt -= dt;
      if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) this._msg('', 0); }
      const fwd = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), turn = (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0);

      // boat
      const drive = !this.swim && !this.wrecked && this.sink < 1;
      const want = drive ? fwd * s.speed * (this.gear / 5) * (fwd < 0 ? 0.45 : 1) : 0;
      this.speed += clamp(want - this.speed, -14 * dt, (5 + s.power / 25) * dt);
      if (drive && s.wheel) this.psi += turn * s.turn * dt * (0.5 + 0.5 * Math.min(1, Math.abs(this.speed) / 8));
      const decay = Math.exp(-2 * dt); this.vel.x *= decay; this.vel.z *= decay;
      this.pos.x += (Math.sin(this.psi) * this.speed + this.vel.x + this._current(this.pos.z)) * dt;
      this.pos.z = clamp(this.pos.z + (Math.cos(this.psi) * this.speed + this.vel.z) * dt, 2, WIDTH);
      if (Math.abs(this.pos.x) > EDGE - 6) {
        this.pos.x = Math.sign(this.pos.x) * (EDGE - 6);
        if (this.cool <= 0 && !this.wrecked) { this.cool = 1; this.hurt = 0.4; this._damageBoat(this.level === 0 ? 25 : 10, 'Smashed into the side bank!'); if (!this.wrecked) this._break({ x: this.pos.x * 2, z: this.pos.z }, 1); }
      }
      if (s.load > 1) {
        this.sink = Math.min(1.5, this.sink + dt / (6 * (1 + s.pump)) / Math.min(2, s.load - 0.5) * (s.load > 1.6 ? 2.5 : 1));
        if (this.sink >= 1 && !this.wrecked) this._wreck('TOO HEAVY — YOU SANK! SWIM!');
      }
      if (L.hull && !this.wrecked) {
        const burn = L.hull * (1 - s.acid) / (1 + 0.3 * s.pump) * dt;
        this._damageBoat(burn); this.acidWear += burn;
        if (this.acidWear > 45 && !this.wrecked) { this.acidWear = 0; this._break(null, 1); }
      }
      if (s.repair && !this.wrecked) this.hull = Math.min(this.maxHp, this.hull + 1.5 * Math.min(3, s.repair) * dt);
      if (this.wrecked) this.sink = Math.min(4, this.sink + dt * 0.5);

      // swimming: WASD follows the camera
      if (this.swim) {
        const m = this.man, side = turn, a = this.yaw, v = 7 * dt;
        let dx = Math.sin(a) * fwd + Math.cos(a) * side, dz = Math.cos(a) * fwd - Math.sin(a) * side;
        const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
        m.x = clamp(m.x + dx * v + this._current(m.z) * 0.35 * dt, -EDGE + 3, EDGE - 3); m.z = clamp(m.z + dz * v, 1, WIDTH);
        this.me.position.set(m.x, this._wave(m.x, m.z) - 0.55, m.z); if (fwd || side) this.me.rotation.y = Math.atan2(dx, dz);
        this.health -= L.you * dt; this.hurt = Math.max(this.hurt, 0.1);
        if (!this.wrecked && this.cool <= 0 && Math.hypot(m.x - this.pos.x, m.z - this.pos.z) < 5) {
          this.swim = false; this.yaw -= this.psi; this.boat.add(this.me); this.me.position.copy(this.seatPos); this.me.rotation.y = 0; this._msg('Back aboard!', 1.2);
        }
      }

      // hazards
      const px = this.swim ? this.man.x : this.pos.x, pz = this.swim ? this.man.z : this.pos.z;
      for (const h of this.hazards) {
        if (h.vx) { h.x += h.vx * dt; if (h.x > EDGE) h.x = -EDGE; if (h.x < -EDGE) h.x = EDGE; }
        let live = true;
        if (h.type === 'geyser' || h.type === 'tentacle') {
          const c = (this.t + h.phase) % 5; live = c > 3.2;
          const up = live ? Math.min(1, (c - 3.2) * 3) : 0, body = h.type === 'tentacle' ? h.arm : h.mesh.children[1];
          if (h.type === 'tentacle') body.position.y = lerp(-17, 0, up); else { body.visible = live; body.scale.y = Math.max(0.05, up); body.position.y = 6 * up; }
          h.mesh.children[0].visible = c > 1.8;     // warning ring
        }
        h.mesh.position.set(h.x, this._wave(h.x, h.z) * 0.4, h.z);
        if (!live || this.wrecked) continue;
        if (Math.hypot(this.pos.x - h.x, this.pos.z - h.z) < h.r + 3) {
          if (h.type === 'rock') this._hit(h, 10 + Math.abs(this.speed) * 1.6, 'CRUNCH!');
          else if (h.type === 'log') this._hit(h, 28, 'A log rammed you!');
          else if (h.type === 'barrel') this._hit(h, 40, 'Toxic barrel burst!');
          else if (h.type === 'geyser') this._hit(h, 38, 'Acid geyser!');
          else this._hit(h, 45, 'A tentacle grabbed you!');
        }
      }
      if (this.level === 2) {
        const q = this.serpent, scared = Math.min(1, s.lights / 8);
        q.rest -= dt;
        let dx = px - q.x, dz = pz - q.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        const v = (q.rest > 0 ? -7 : 13 - 5 * scared) * dt;
        if (q.rest <= 0 || d < 70) { q.x += dx * v; q.z += dz * v; }
        if (q.rest <= 0 && d < 5) {
          q.rest = 6 + 6 * scared;
          if (this.swim) { this.health -= 40; this.hurt = 0.8; this._msg('THE SERPENT BIT YOU!', 1.5); }
          else { this.cool = 0; this._hit(q, 60, 'THE SERPENT STRIKES!'); }
        }
        q.trail.unshift({ x: q.x, z: q.z }); if (q.trail.length > 200) q.trail.pop();
        let at = 0;
        this.segs.forEach((seg, n) => {
          while (at < q.trail.length - 1 && Math.hypot(q.trail[at].x - q.x, q.trail[at].z - q.z) < n * 2.4) at++;
          const p = q.trail[at]; seg.position.set(p.x, Math.sin(this.t * 3 - n * 0.7) * 1.2 + (q.rest > 0 ? -2.5 : 0.4), p.z);
        });
        this.segs[0].rotation.y = Math.atan2(dx, dz);
      }

      for (const d of this.debris) {
        d.t -= dt; d.vy -= 18 * dt; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt; d.m.rotation.x += 4 * dt; d.m.rotation.z += 3 * dt;
        if (d.t <= 0) d.m.removeFromParent();
      }
      this.debris = this.debris.filter(d => d.t > 0);

      // visuals
      const pos = this.water.geometry.attributes.position;
      for (let n = 0; n < pos.count; n++) pos.setY(n, this._wave(pos.getX(n), pos.getZ(n)));
      pos.needsUpdate = true;
      const b = this.boat;
      b.position.set(this.pos.x, this._wave(this.pos.x, this.pos.z) * 0.7 + this.ride + 0.1 - this.sink * 1.6, this.pos.z);
      b.rotation.set(clamp(s.cz * 0.06, -0.2, 0.2) - this.speed * 0.004 + Math.sin(this.t * 1.7) * 0.025, this.psi, clamp(-s.cx * 0.1, -0.25, 0.25) + Math.sin(this.t * 2.1) * 0.03 + (this.wrecked ? this.sink * 0.25 : 0), 'YXZ');
      const rev = Math.abs(this.speed) > 0.5 ? 3 + Math.abs(this.speed) : 0;
      this.spins.forEach(sp => { sp.o.rotation[sp.axis] += rev * dt; });
      this.flames.forEach(f => { f.visible = drive && fwd > 0; f.scale.y = 0.7 + Math.random() * 0.6; });

      const set = (id, v) => { const e = document.getElementById(id); if (e) e.style.width = clamp(v, 0, 100) + '%'; };
      set('bb-gear', this.gear * 20); set('bb-hull', this.hull / this.maxHp * 100); set('bb-hp', this.health);
      document.getElementById('bb-spd').textContent = 'Speed setting ' + this.gear + '/5 · ' + Math.round(Math.abs(this.speed) * 2) + ' km/h';
      document.getElementById('bb-dist').textContent = Math.max(0, Math.round(WIDTH - 10 - pz)) + ' m to the far bank';
      document.getElementById('bb-hurt').style.opacity = clamp(this.hurt * 1.5, 0, 1);

      if (this.health <= 0) this._over();
      else if (pz >= WIDTH - 10) this._reach();
    },
    _over() {
      this.state = 'over'; this.health = 0; document.getElementById('bb-hp').style.width = '0%';
      document.getElementById('bb-ui').innerHTML = '<div class="bb-panel bb-card"><div class="bb-title">💀 YOU DIDN\'T MAKE IT</div><p>' + LEVELS[this.level].name + '</p>' +
        '<button onclick="BOAT.startLevel(' + this.level + ')">TRY AGAIN</button><button onclick="BOAT.toBuild()">REBUILD BOAT</button><button onclick="BOAT.quit()">EXIT</button></div>';
    },
    _reach() {
      this.state = 'won';
      if (this.level < LEVELS.length - 1) {
        const n = this.level + 1;
        this._msg('LEVEL ' + (n) + ' COMPLETE! Next: ' + LEVELS[n].name, 9);
        this._next = setTimeout(() => { if (this.state === 'won') this.startLevel(n); }, 2500);
      } else {
        document.getElementById('bb-ui').innerHTML = '<div class="bb-panel bb-card"><div class="bb-title">🏆 MASTER BOAT BUILDER!</div><p>You crossed all three rivers.</p>' +
          '<button onclick="BOAT.startLevel(0)">PLAY AGAIN</button><button onclick="BOAT.toBuild()">NEW BOAT</button><button onclick="BOAT.quit()">EXIT</button></div>';
      }
    },
  };
  window.BOAT = BOAT;
})();
