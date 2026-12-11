/* HOME — design a house, shop, office or tower block by block, then walk around inside it. Three.js is fetched the first time you press DESIGN. */
(() => {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  let T = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const GX0 = -6, GX1 = 5, GZ0 = -6, GZ1 = 5, HY = 9;   // build area: 12 × 12 cells, 9 storeys. 1 unit = 1 cell
  const FT = 0.12;                                       // floor thickness
  const COLS = ['#ffffff', '#f2e8d0', '#c9c9c9', '#6b7280', '#222831', '#b5533c', '#e63946', '#ff8c42', '#ffd23f', '#9bd36b', '#2e9e57', '#1f6f4a', '#7fd4ff', '#2f80ed', '#1d3a8a', '#8e44ad', '#ff7ac6', '#b88a5a', '#6b4a2b', '#f5e1c0'];

  /* ═════ parts ═════ */
  const CATS = ['Bases', 'Walls', 'Doors & Windows', 'Roofs', 'Ways Up', 'Furniture', 'Outdoors', 'Extras'];
  const P = {};
  const part = (cat, key, name, c, kind, o = {}) => { P[key] = Object.assign({ cat, key, name, c, kind, h: 1 }, o); };
  // bases are floor tiles that you can also stack at any height
  [['slab', 'Concrete Slab', '#b9b9b9', 'concrete'], ['lawn', 'Lawn', '#4fae3f', 'grass'], ['deck', 'Wood Deck', '#b88a5a', 'planks'], ['tile', 'Tile Floor', '#f4f4f4', 'tiles'],
    ['carpet', 'Carpet', '#c0394d', 'carpet'], ['paving', 'Paving', '#b0a89a', 'stone'], ['marble', 'Marble', '#ececec', 'tiles'], ['parquet', 'Parquet', '#a8743f', 'planks'],
    ['stilt', 'Stilt Deck', '#b88a5a', 'planks'], ['path', 'Garden Path', '#d8c9a0', 'stone'], ['sand', 'Sand', '#e8d48c', 'stucco'], ['balcony', 'Balcony', '#d9d9d9', 'concrete']]
    .forEach(([k, n, c, t]) => part('Bases', k, n, c, 'floor', { tex: t }));
  part('Bases', 'pool', 'Swimming Pool', '#3fb8ff', 'floor', { tex: 'water' });
  [['brick', 'Brick', '#b5533c'], ['wood', 'Wood Planks', '#b88a5a'], ['concrete', 'Concrete', '#bdbdbd'], ['stone', 'Stone', '#9a9a9a'], ['stucco', 'Plaster', '#f2e8d0'], ['siding', 'Siding', '#8fb3d9'],
    ['metal', 'Metal Panel', '#8a949e'], ['tiles', 'Tiled Wall', '#f4f4f4'], ['log', 'Log Cabin', '#8b5a2b']].forEach(([k, n, c]) => part('Walls', k, n, c, 'solid', { tex: k }));
  part('Walls', 'glass', 'Glass Wall', '#9fe0ff', 'solid', { tex: 'glass' });
  part('Walls', 'half', 'Half Wall', '#b5533c', 'solid', { tex: 'brick', h: 0.5 });
  part('Walls', 'pillar', 'Pillar', '#e8e8e8', 'solid', { tex: 'concrete' });
  part('Walls', 'fence', 'Picket Fence', '#ffffff', 'solid', { h: 0.5 });
  part('Doors & Windows', 'window', 'Window', '#f2e8d0', 'solid', { tex: 'stucco' });
  part('Doors & Windows', 'arch', 'Arched Window', '#f2e8d0', 'solid', { tex: 'stucco' });
  part('Doors & Windows', 'shutter', 'Shuttered Window', '#b5533c', 'solid', { tex: 'brick' });
  part('Doors & Windows', 'shopfront', 'Shop Front', '#222831', 'solid', { tex: 'metal' });
  part('Doors & Windows', 'porthole', 'Round Window', '#8a949e', 'solid', { tex: 'metal' });
  part('Doors & Windows', 'door', 'Front Door', '#8b4a2b', 'door');
  part('Doors & Windows', 'double', 'Double Door', '#6b4a2b', 'door');
  part('Doors & Windows', 'glassdoor', 'Glass Door', '#cfeeff', 'door');
  part('Doors & Windows', 'garage', 'Garage Door', '#e8e8e8', 'door');
  part('Doors & Windows', 'archway', 'Archway', '#f2e8d0', 'door', { tex: 'stucco' });
  part('Roofs', 'flat', 'Flat Roof', '#6b7280', 'floor', { tex: 'concrete', rim: 1 });
  part('Roofs', 'slope', 'Slope', '#b5533c', 'solid', { tex: 'tiles' });
  part('Roofs', 'gable', 'Gable Ridge', '#b5533c', 'solid', { tex: 'tiles' });
  part('Roofs', 'hip', 'Pyramid', '#b5533c', 'solid', { tex: 'tiles' });
  part('Roofs', 'dome', 'Dome', '#c9c9c9', 'solid');
  part('Roofs', 'cone', 'Tower Cone', '#6a4fa8', 'solid');
  part('Roofs', 'saw', 'Sawtooth', '#8a949e', 'solid', { tex: 'metal' });
  part('Roofs', 'glassroof', 'Glass Roof', '#9fe0ff', 'floor', { tex: 'glass' });
  part('Roofs', 'solar', 'Solar Roof', '#1d3a8a', 'floor', { tex: 'solar' });
  part('Roofs', 'garden', 'Green Roof', '#4fae3f', 'floor', { tex: 'grass' });
  part('Ways Up', 'stairs', 'Stairs', '#b88a5a', 'ramp');
  part('Ways Up', 'spiral', 'Spiral Stairs', '#d9d9d9', 'ramp');
  part('Ways Up', 'ramp', 'Ramp', '#b9b9b9', 'ramp');
  part('Ways Up', 'escalator', 'Escalator', '#8a949e', 'ramp');
  part('Ways Up', 'slide', 'Slide', '#ffd23f', 'ramp');
  part('Ways Up', 'ladder', 'Ladder', '#b88a5a', 'climb');
  part('Ways Up', 'rope', 'Rope Ladder', '#d8c9a0', 'climb');
  part('Ways Up', 'pole', 'Fire Pole', '#e63946', 'climb');
  part('Ways Up', 'elevator', 'Elevator', '#c9c9c9', 'climb');
  part('Ways Up', 'glasslift', 'Glass Lift', '#9fe0ff', 'climb');
  [['bed', 'Bed', '#2f80ed'], ['sofa', 'Sofa', '#8e44ad'], ['table', 'Table', '#b88a5a'], ['chair', 'Chair', '#b5533c'], ['desk', 'Office Desk', '#6b4a2b'], ['shelf', 'Bookshelf', '#8b5a2b'],
    ['tv', 'TV', '#222831'], ['counter', 'Shop Counter', '#f4f4f4'], ['fridge', 'Fridge', '#e8e8e8'], ['bath', 'Bathtub', '#ffffff'], ['piano', 'Piano', '#111111'], ['wardrobe', 'Wardrobe', '#a8743f'],
    ['plant', 'House Plant', '#2e9e57'], ['lamp', 'Floor Lamp', '#ffd23f'], ['rug', 'Rug', '#e63946'], ['stock', 'Shop Shelves', '#c9c9c9'], ['cash', 'Cash Desk', '#6b7280'], ['pc', 'Computer', '#2f80ed']]
    .forEach(([k, n, c]) => part('Furniture', k, n, c, 'prop'));
  [['tree', 'Tree', '#2e9e57'], ['pine', 'Pine Tree', '#1f6f4a'], ['bush', 'Bush', '#4fae3f'], ['flowers', 'Flower Bed', '#ff7ac6'], ['fountain', 'Fountain', '#c9c9c9'], ['car', 'Car', '#e63946'], ['bench', 'Park Bench', '#b88a5a'],
    ['streetlamp', 'Street Lamp', '#ffd23f'], ['mailbox', 'Mailbox', '#2f80ed'], ['statue', 'Statue', '#c9c9c9'], ['bbq', 'BBQ', '#222831'], ['swing', 'Swing', '#e63946'], ['hedge', 'Hedge', '#2e9e57']]
    .forEach(([k, n, c]) => part('Outdoors', k, n, c, 'prop'));
  part('Extras', 'chimney', 'Chimney', '#b5533c', 'solid', { tex: 'brick' });
  part('Extras', 'awning', 'Shop Awning', '#e63946', 'prop');
  part('Extras', 'signshop', 'SHOP Sign', '#ffd23f', 'prop', { text: 'SHOP' });
  part('Extras', 'signopen', 'OPEN Sign', '#2ecc71', 'prop', { text: 'OPEN' });
  part('Extras', 'signhome', 'HOME Sign', '#8b5a2b', 'prop', { text: 'HOME' });
  part('Extras', 'signcafe', 'CAFE Sign', '#ff8c42', 'prop', { text: 'CAFE' });
  part('Extras', 'signhotel', 'HOTEL Sign', '#8e44ad', 'prop', { text: 'HOTEL' });
  part('Extras', 'railing', 'Railing', '#d9d9d9', 'prop');
  part('Extras', 'antenna', 'Antenna', '#9aa3ad', 'prop');
  part('Extras', 'dish', 'Satellite Dish', '#ffffff', 'prop');
  part('Extras', 'ac', 'Air Con Unit', '#d9d9d9', 'prop');
  part('Extras', 'flag', 'Flag', '#e63946', 'prop');
  part('Extras', 'lights', 'Fairy Lights', '#ffd23f', 'prop');
  part('Extras', 'planter', 'Window Box', '#ff7ac6', 'prop');

  /* ═════ templates ═════ */
  // a block's key is "x,y,z"; floor tiles use "x,y,zf" so a wall and a floor can share a cell
  const keyOf = (x, y, z, t) => x + ',' + y + ',' + z + (P[t].kind === 'floor' ? 'f' : '');
  const maker = () => {
    const m = new Map(), set = (x, y, z, t, c, r = 0) => m.set(keyOf(x, y, z, t), { t, c: c || P[t].c, r });
    const fill = (x0, x1, z0, z1, y, t, c) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) set(x, y, z, t, c); };
    const ring = (x0, x1, z0, z1, y, t, c) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (x === x0 || x === x1 || z === z0 || z === z1) set(x, y, z, t, c); };
    const del = (x, y, z, t) => m.delete(keyOf(x, y, z, t));
    return { m, set, fill, ring, del };
  };
  const TEMPLATES = {
    cottage() {
      const { m, set, fill, ring } = maker();
      fill(-4, 3, -4, 3, 0, 'lawn'); fill(-2, 1, -2, 1, 0, 'parquet'); for (let z = 2; z <= 3; z++) set(-1, 0, z, 'path');
      ring(-2, 1, -2, 1, 0, 'brick'); set(-1, 0, 1, 'door'); set(0, 0, 1, 'window'); set(-2, 0, 0, 'shutter'); set(1, 0, 0, 'shutter'); set(0, 0, -2, 'window');
      for (let z = -2; z <= 1; z++) { set(-2, 1, z, 'slope', null, 1); set(-1, 1, z, 'slope', null, 1); set(0, 1, z, 'slope', null, 3); set(1, 1, z, 'slope', null, 3); }
      set(-1, 0, 0, 'bed', null, 0); set(0, 0, -1, 'table'); set(0, 0, 0, 'plant'); set(1, 1, -1, 'chimney'); set(-3, 0, 3, 'tree'); set(2, 0, 2, 'tree'); set(2, 0, -3, 'bush'); set(-3, 0, -3, 'flowers'); set(-3, 0, 1, 'hedge'); set(0, 0, 2, 'mailbox');
      return m;
    },
    shop() {
      const { m, set, fill, ring } = maker();
      fill(-4, 3, -3, 3, 0, 'paving'); fill(-3, 2, -3, 1, 0, 'tile');
      ring(-3, 2, -3, 1, 0, 'brick', '#e8c27a'); for (let x = -3; x <= 2; x++) set(x, 0, 1, 'shopfront'); set(-1, 0, 1, 'glassdoor'); set(0, 0, 1, 'glassdoor'); set(-3, 0, -1, 'window'); set(2, 0, -1, 'window');
      fill(-3, 2, -3, 1, 1, 'flat', '#7a7f87'); for (let x = -2; x <= 1; x++) set(x, 0, 2, 'awning', null); set(-1, 1, 1, 'signshop'); set(0, 1, 1, 'flag');
      set(-2, 0, -2, 'stock'); set(-1, 0, -2, 'stock'); set(1, 0, -2, 'stock'); set(1, 0, 0, 'counter'); set(0, 0, 0, 'cash'); set(3, 0, 2, 'streetlamp'); set(-4, 0, 2, 'bush'); set(2, 0, 3, 'bench');
      return m;
    },
    office() {
      const { m, set, fill, ring, del } = maker();
      fill(-4, 3, -4, 3, 0, 'paving');
      for (let y = 0; y <= 6; y++) { fill(-2, 1, -2, 1, y, y ? 'tile' : 'marble', y ? '#e8e8e8' : '#ececec'); ring(-2, 1, -2, 1, y, 'glass', '#8fd0ff'); if (y) del(0, y, 0, 'tile'); set(0, y, 0, 'elevator'); }
      fill(-2, 1, -2, 1, 7, 'flat'); del(0, 7, 0, 'flat'); set(-1, 0, 1, 'glassdoor'); set(0, 0, 1, 'glassdoor');
      for (let y = 1; y <= 6; y++) { set(-1, y, -1, 'desk'); set(-1, y, -1 + 1, 'pc'); }
      set(-2, 8, -2, 'antenna'); set(1, 8, 1, 'dish'); set(-3, 0, 2, 'tree'); set(2, 0, 2, 'tree'); set(-4, 0, 0, 'bench');
      return m;
    },
    villa() {
      const { m, set, fill, ring, del } = maker();
      fill(-5, 5, -5, 5, 0, 'lawn'); fill(-4, 1, -3, 1, 0, 'marble'); fill(-4, 1, -3, 1, 1, 'tile', '#eeeeee'); del(-2, 1, -2, 'tile');
      ring(-4, 1, -3, 1, 0, 'stucco', '#f7f2e6'); ring(-4, 1, -3, 1, 1, 'glass', '#9fe0ff'); fill(-4, 1, -3, 1, 2, 'flat', '#4b5563');
      set(-2, 0, 1, 'double'); set(-1, 0, 1, 'double'); set(-3, 0, 1, 'window'); set(0, 0, 1, 'window'); set(-4, 0, -1, 'arch'); set(1, 0, -1, 'arch');
      set(-2, 0, -2, 'stairs', '#d9d9d9', 1); set(-2, 1, 1, 'railing'); set(-3, 1, -2, 'bed'); set(-1, 0, -2, 'sofa'); set(-3, 0, -1, 'rug'); set(0, 0, -2, 'piano'); set(0, 1, 0, 'plant');
      fill(2, 4, -1, 1, 0, 'pool'); set(5, 0, 3, 'tree'); set(-5, 0, 3, 'pine'); set(4, 0, -4, 'statue'); set(3, 0, 3, 'car'); set(-5, 0, -4, 'fountain'); set(2, 0, -3, 'bbq');
      return m;
    },
    tower() {
      const { m, set, fill, ring, del } = maker();
      fill(-3, 2, -3, 2, 0, 'slab');
      for (let y = 0; y <= 7; y++) { ring(-2, 1, -2, 1, y, 'stone', '#e8dcc0'); if (y) fill(-1, 0, -1, 0, y, 'parquet'); }
      for (let y = 1; y <= 8; y++) del(-1, y, -1, 'parquet');
      for (let y = 0; y <= 7; y++) set(-1, y, -1, 'ladder');
      set(-1, 0, 1, 'archway'); set(0, 1, -2, 'arch'); set(1, 2, 0, 'porthole'); set(-2, 3, 0, 'arch'); set(0, 4, 1, 'window'); set(1, 5, -1, 'arch'); set(-2, 6, -1, 'porthole');
      fill(-2, 1, -2, 1, 8, 'flat', '#8a949e'); del(-1, 8, -1, 'flat');
      for (const [x, z] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) set(x, 9, z, 'cone', '#c0394d'); set(0, 9, 0, 'flag');
      return m;
    },
  };

  /* ═════ materials, textures & shapes ═════ */
  const geos = {}, mats = {}, texs = {};
  const geo = (k, f) => geos[k] || (geos[k] = f());
  let night = false;
  function tex(kind) {
    if (texs[kind] !== undefined) return texs[kind];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    let seed = 7; const rn = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const base = (v) => { g.fillStyle = v; g.fillRect(0, 0, 128, 128); };
    const noise = (n, a) => { for (let i = 0; i < n; i++) { const v = rn() > 0.5 ? 255 : 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')'; g.fillRect(rn() * 128, rn() * 128, 2 + rn() * 4, 2 + rn() * 4); } };
    if (kind === 'brick') { base('#c4c4c4'); for (let r = 0; r < 8; r++) for (let b = -1; b < 4; b++) { const v = 215 + rn() * 40 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(b * 32 + (r % 2 ? 16 : 0) + 1, r * 16 + 1, 30, 14); } }
    else if (kind === 'planks' || kind === 'log') { base('#aaa'); for (let i = 0; i < 6; i++) { const v = 205 + rn() * 50 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(0, i * 21 + 1, 128, 19); g.fillStyle = '#00000018'; for (let k = 0; k < 4; k++) g.fillRect(rn() * 128, i * 21 + 3 + rn() * 14, 20 + rn() * 30, 1); } if (kind === 'log') { g.fillStyle = '#00000022'; for (let i = 0; i < 6; i++) g.fillRect(0, i * 21 + 17, 128, 4); } }
    else if (kind === 'stone') { base('#aaa'); for (let r = 0; r < 4; r++) { let x = 0; while (x < 128) { const w = 24 + rn() * 28 | 0, v = 200 + rn() * 55 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x + 1, r * 32 + 1, w - 2, 30); x += w; } } }
    else if (kind === 'concrete') { base('#e2e2e2'); noise(500, 0.08); g.fillStyle = '#00000018'; g.fillRect(0, 0, 128, 2); g.fillRect(0, 0, 2, 128); }
    else if (kind === 'stucco') { base('#f4f4f4'); noise(700, 0.05); }
    else if (kind === 'siding') { base('#e6e6e6'); for (let i = 0; i < 8; i++) { g.fillStyle = '#00000022'; g.fillRect(0, i * 16 + 13, 128, 3); g.fillStyle = '#ffffff55'; g.fillRect(0, i * 16, 128, 2); } }
    else if (kind === 'metal') { base('#ddd'); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#ffffff55' : '#00000022'; g.fillRect(i * 8, 0, 4, 128); } }
    else if (kind === 'tiles') { base('#bbb'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#f6f6f6' : '#ebebeb'; g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } }
    else if (kind === 'carpet') { base('#e8e8e8'); noise(1200, 0.08); g.strokeStyle = '#00000025'; g.lineWidth = 3; g.strokeRect(8, 8, 112, 112); }
    else if (kind === 'grass') { base('#e0e0e0'); for (let i = 0; i < 400; i++) { const v = 150 + rn() * 105 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(rn() * 128, rn() * 128, 2, 5); } }
    else if (kind === 'water') { base('#e8f4ff'); g.strokeStyle = '#ffffff'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, 15 + i * 25); for (let x = 0; x <= 128; x += 16) g.lineTo(x, 15 + i * 25 + (x / 16 % 2 ? 6 : -6)); g.stroke(); } }
    else if (kind === 'solar') { base('#bbb'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = '#e8e8e8'; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); g.fillStyle = '#ffffff44'; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 4); } }
    else return (texs[kind] = null);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return (texs[kind] = t);
  }
  const mat = (c, o = {}, tx) => {
    const k = c + (tx || '') + JSON.stringify(o); if (mats[k]) return mats[k];
    const p = Object.assign({ color: c, roughness: 0.85 }, o); if (tx) p.map = tex(tx);
    return (mats[k] = new T.MeshStandardMaterial(p));
  };
  const winMat = () => mats.win || (mats.win = new T.MeshStandardMaterial({ color: '#a8dcff', roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.55, emissive: '#ffcc66', emissiveIntensity: 0 }));
  const lampMat = () => mats.lamp || (mats.lamp = new T.MeshStandardMaterial({ color: '#fff3c0', emissive: '#ffcc55', emissiveIntensity: 0.25 }));

  const bx = (g, m, w, h, d, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo('b' + [w, h, d], () => new T.BoxGeometry(w, h, d)), m); o.position.set(x, y, z); g.add(o); return o; };
  const cy = (g, m, r1, r2, h, x = 0, y = 0, z = 0, seg = 16) => { const o = new T.Mesh(geo('c' + [r1, r2, h, seg], () => new T.CylinderGeometry(r1, r2, h, seg)), m); o.position.set(x, y, z); g.add(o); return o; };
  const sp = (g, m, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(geo('s' + r, () => new T.SphereGeometry(r, 14, 10)), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  // triangular prisms: slope (rises toward +z) and gable (ridge along z)
  const prism = (g, m, kind) => {
    const gm = geo('p' + kind, () => {
      const sh = new T.Shape();
      if (kind === 'slope') { sh.moveTo(-0.5, -0.5); sh.lineTo(0.5, -0.5); sh.lineTo(0.5, 0.5); } else { sh.moveTo(-0.5, -0.5); sh.lineTo(0.5, -0.5); sh.lineTo(0, 0.5); }
      const e = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); e.translate(0, 0, -0.5);
      if (kind === 'slope') e.rotateY(-Math.PI / 2); return e;   // slope: shape in (z,y), extruded along x
    });
    const o = new T.Mesh(gm, m); g.add(o); return o;
  };
  const signTex = (txt, bg) => { const k = 'sign' + txt + bg; if (texs[k]) return texs[k]; const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#222'; g.font = 'bold 62px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 52); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return (texs[k] = t); };

  // builds one cell (centred on the origin). c is the main colour.
  function build(key, c) {
    const p = P[key], g = new T.Group(), M = (col = c, o) => mat(col, o), tx = p.tex, body = tx ? mat(c, {}, tx) : mat(c);
    const wall = () => bx(g, body, 1, 1, 1);
    const dark = mat('#2a2a2a'), wood = mat('#8b5a2b'), steel = mat('#9aa3ad', { metalness: 0.7, roughness: 0.35 }), W = winMat(), white = mat('#f4f4f4');
    if (p.kind === 'floor') {
      if (key === 'stilt') { bx(g, body, 1, FT, 1, 0, -0.5 + FT / 2); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) bx(g, wood, 0.08, 0.5, 0.08, x, -0.5 - 0.25, z); }
      else if (key === 'flat' || key === 'balcony') { bx(g, body, 1, FT, 1, 0, -0.5 + FT / 2); if (key === 'balcony') { for (const x of [-0.46, 0.46]) bx(g, mat('#444'), 0.04, 0.4, 1, x, -0.28, 0); bx(g, mat('#444'), 1, 0.4, 0.04, 0, -0.28, 0.48); } }
      else if (key === 'glassroof') bx(g, W, 1, FT, 1, 0, -0.5 + FT / 2);
      else if (key === 'pool') { bx(g, mat('#cfd8e3'), 1, FT, 1, 0, -0.5 + FT / 2); bx(g, mat(c, { transparent: true, opacity: 0.8, roughness: 0.1 }, 'water'), 0.9, 0.02, 0.9, 0, -0.5 + FT + 0.01); }
      else bx(g, body, 1, FT, 1, 0, -0.5 + FT / 2);
    } else if (p.kind === 'solid' || p.kind === 'door') {
      if (key === 'glass') bx(g, mat(c, { transparent: true, opacity: 0.4, roughness: 0.05, metalness: 0.5 }), 1, 1, 0.12);
      else if (key === 'half') bx(g, body, 1, 0.5, 1, 0, -0.25);
      else if (key === 'pillar') bx(g, body, 0.36, 1, 0.36);
      else if (key === 'fence') { for (let i = -2; i <= 2; i++) bx(g, body, 0.1, 0.46, 0.06, i * 0.2, -0.27, 0); bx(g, body, 1, 0.06, 0.05, 0, -0.18, 0); bx(g, body, 1, 0.06, 0.05, 0, -0.38, 0); }
      else if (['brick', 'wood', 'concrete', 'stone', 'stucco', 'siding', 'metal', 'tiles', 'log'].includes(key)) wall();
      else if (key === 'window' || key === 'arch' || key === 'shutter' || key === 'porthole') {
        wall();
        for (const z of [0.505, -0.505]) {
          if (key === 'window' || key === 'shutter') { bx(g, W, 0.5, 0.52, 0.02, 0, 0.05, z); bx(g, white, 0.58, 0.05, 0.03, 0, 0.33, z); bx(g, white, 0.58, 0.05, 0.03, 0, -0.23, z); bx(g, white, 0.05, 0.58, 0.03, 0, 0.05, z); bx(g, white, 0.05, 0.58, 0.03, -0.27, 0.05, z); bx(g, white, 0.05, 0.58, 0.03, 0.27, 0.05, z); }
          if (key === 'arch') { bx(g, W, 0.46, 0.4, 0.02, 0, -0.05, z); const o = new T.Mesh(geo('cc', () => new T.CircleGeometry(0.23, 16, 0, Math.PI)), W); o.position.set(0, 0.15, z * 1.002); if (z < 0) o.rotation.y = Math.PI; g.add(o); bx(g, white, 0.06, 0.62, 0.03, 0, 0.0, z); }
          if (key === 'porthole') { const o = cy(g, W, 0.28, 0.28, 0.02, 0, 0.0, z); o.rotation.x = Math.PI / 2; const r = new T.Mesh(geo('tr', () => new T.TorusGeometry(0.28, 0.035, 8, 20)), steel); r.position.set(0, 0, z); g.add(r); }
        }
        if (key === 'shutter') for (const z of [0.51, -0.51]) for (const x of [-0.36, 0.36]) bx(g, mat('#2e6f4a'), 0.14, 0.58, 0.03, x, 0.05, z);
      } else if (key === 'shopfront') {
        bx(g, body, 1, 0.14, 1, 0, 0.43); bx(g, body, 1, 0.1, 1, 0, -0.45);
        for (const z of [0.46, -0.46]) { bx(g, W, 0.92, 0.7, 0.03, 0, -0.02, z); bx(g, steel, 0.04, 0.76, 0.04, -0.46, -0.02, z); bx(g, steel, 0.04, 0.76, 0.04, 0.46, -0.02, z); }
      } else if (key === 'slope') { prism(g, body, 'slope'); }
      else if (key === 'gable') { prism(g, body, 'gable'); }
      else if (key === 'hip') { const o = cy(g, body, 0, 0.7071, 1, 0, 0, 0, 4); o.rotation.y = Math.PI / 4; }
      else if (key === 'dome') { const o = new T.Mesh(geo('dome', () => new T.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)), mat(c, { metalness: 0.4, roughness: 0.4 })); o.position.y = -0.5; o.scale.set(1, 1.0, 1); g.add(o); cy(g, body, 0.5, 0.5, 0.1, 0, -0.45); }
      else if (key === 'cone') { cy(g, body, 0, 0.62, 1, 0, 0, 0, 12); bx(g, mat('#cccccc'), 0.0, 0, 0); }
      else if (key === 'saw') { prism(g, body, 'slope'); bx(g, mat('#9fe0ff', { transparent: true, opacity: 0.6 }), 0.96, 0.9, 0.03, 0, 0.0, 0.5); }
      else if (key === 'sawOLD') { for (let i = 0; i < 2; i++) { const o = new T.Mesh(geo('pgs', () => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.5, 0); sh.lineTo(0.5, 0.9); sh.lineTo(0, 0); const e = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); e.translate(0, -0.5, -0.5); e.rotateY(-Math.PI / 2); e.rotateY(Math.PI); return e; }), body); o.position.x = i * 0.5 - 0.5; o.position.y = 0; g.add(o); } }
      else if (key === 'chimney') { bx(g, body, 0.4, 1, 0.4); bx(g, dark, 0.3, 0.02, 0.3, 0, 0.51); }
      else if (key === 'shopfront') { }
      else wall();
      if (p.kind === 'door') {
        const lo = key === 'archway' ? 0.0 : 0;
        g.clear();
        const frame = tx ? body : mat('#f2e8d0');
        bx(g, frame, 1, 0.2, 1, 0, 0.4); bx(g, frame, 0.14, 0.8, 1, -0.43, -0.1); bx(g, frame, 0.14, 0.8, 1, 0.43, -0.1);
        if (key === 'door' || key === 'double' || key === 'glassdoor') {
          const leaf = key === 'glassdoor' ? mat('#cfeeff', { transparent: true, opacity: 0.45, metalness: 0.4, roughness: 0.1 }) : body, n = key === 'double' ? 2 : 1, w = 0.72 / n;
          for (let i = 0; i < n; i++) { const hinge = new T.Group(); hinge.position.set(n === 2 ? (i ? 0.36 : -0.36) : -0.36, -0.1, 0.45); hinge.rotation.y = (i ? -1 : 1) * 1.15; bx(hinge, leaf, w, 0.78, 0.05, (i ? -1 : 1) * w / 2, 0, 0); bx(hinge, mat('#e8c25a', { metalness: 0.8 }), 0.05, 0.05, 0.08, (i ? -1 : 1) * (w - 0.08), 0, 0); g.add(hinge); }
        } else if (key === 'garage') { bx(g, body, 0.72, 0.18, 0.06, 0, 0.3, 0.2); for (let i = 0; i < 3; i++) bx(g, mat('#bbbbbb'), 0.72, 0.01, 0.07, 0, 0.35 - i * 0.05, 0.2); }
      }
    } else if (p.kind === 'ramp') {
      // rises toward +z (the front of the piece)
      if (key === 'stairs') for (let i = 0; i < 6; i++) bx(g, body, 0.9, (i + 1) / 6, 1 / 6, 0, -0.5 + (i + 1) / 12, -0.5 + (i + 0.5) / 6);
      else if (key === 'spiral') { cy(g, steel, 0.06, 0.06, 1); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 1.5, st = bx(g, body, 0.42, 0.06, 0.2, Math.cos(a) * 0.27, -0.5 + (i + 1) / 8 * 1.0 - 0.04, Math.sin(a) * 0.27); st.rotation.y = -a; } }
      else if (key === 'ramp' || key === 'slide') { const o = bx(g, body, 0.92, 0.07, 1.414, 0, 0, 0); o.rotation.x = -Math.PI / 4; if (key === 'slide') { for (const x of [-0.46, 0.46]) { const w = bx(g, mat('#ffffff'), 0.04, 0.12, 1.414, x, 0.05, 0); w.rotation.x = -Math.PI / 4; } } else { bx(g, mat('#00000030'), 0.9, 0.001, 0.001); } }
      else if (key === 'escalator') { const o = bx(g, mat('#555'), 0.9, 0.07, 1.414, 0, 0, 0); o.rotation.x = -Math.PI / 4; for (let i = 0; i < 9; i++) { const s = bx(g, mat('#c9c9c9'), 0.84, 0.02, 0.07, 0, 0.04, -0.62 + i * 0.155); s.position.set(0, -0.5 + (i + 0.5) / 9 + 0.04, -0.5 + (i + 0.5) / 9); s.rotation.x = 0; } for (const x of [-0.46, 0.46]) { const r = bx(g, steel, 0.03, 0.05, 1.414, x, 0.3, 0); r.rotation.x = -Math.PI / 4; } }
      if (key === 'stairs' || key === 'spiral') { for (const x of [-0.47, 0.47]) { const r = bx(g, steel, 0.03, 0.03, 1.414, x, 0.35, 0); r.rotation.x = -Math.PI / 4; r.visible = key === 'stairs'; } }
    } else if (p.kind === 'climb') {
      if (key === 'ladder') { for (const x of [-0.18, 0.18]) bx(g, body, 0.05, 1, 0.05, x, 0, 0.4); for (let i = 0; i < 5; i++) bx(g, body, 0.36, 0.04, 0.04, 0, -0.4 + i * 0.2, 0.4); }
      else if (key === 'rope') { for (const x of [-0.16, 0.16]) bx(g, mat('#d8c9a0'), 0.025, 1, 0.025, x, 0, 0.4); for (let i = 0; i < 6; i++) bx(g, wood, 0.32, 0.04, 0.05, 0, -0.42 + i * 0.17, 0.4); }
      else if (key === 'pole') { cy(g, body, 0.04, 0.04, 1, 0, 0, 0.2); }
      else { const gl = key === 'glasslift' ? mat('#9fe0ff', { transparent: true, opacity: 0.35 }) : mat('#d9d9d9', { metalness: 0.6 }); for (const x of [-0.46, 0.46]) for (const z of [-0.46, 0.46]) bx(g, steel, 0.06, 1, 0.06, x, 0, z); bx(g, mat('#00000033'), 0.9, 0.02, 0.9, 0, -0.49); bx(g, key === 'glasslift' ? gl : mat(c, { metalness: 0.6 }), 0.94, 1, 0.04, 0, 0, -0.46); if (key === 'glasslift') { bx(g, gl, 0.04, 1, 0.9, -0.46); bx(g, gl, 0.04, 1, 0.9, 0.46); } else { bx(g, mat(c, { metalness: 0.6 }), 0.04, 1, 0.9, -0.46); bx(g, mat(c, { metalness: 0.6 }), 0.04, 1, 0.9, 0.46); } bx(g, mat('#444'), 0.3, 0.12, 0.02, 0, 0.1, -0.43); bx(g, lampMat(), 0.12, 0.04, 0.02, 0, 0.28, -0.43); }
    } else prop(g, key, c, body, dark, wood, steel, W, white);
    return g;
  }

  function prop(g, key, c, body, dark, wood, steel, W, white) {
    const F = -0.5, M = (col, o) => mat(col, o);
    switch (key) {
      case 'bed': bx(g, wood, 0.8, 0.14, 0.95, 0, F + 0.17); bx(g, body, 0.74, 0.12, 0.7, 0, F + 0.3, -0.07); bx(g, white, 0.6, 0.07, 0.2, 0, F + 0.39, 0.3); bx(g, wood, 0.8, 0.36, 0.06, 0, F + 0.3, -0.46); break;
      case 'sofa': bx(g, body, 0.9, 0.22, 0.5, 0, F + 0.2, 0.1); bx(g, body, 0.9, 0.34, 0.14, 0, F + 0.35, -0.28); bx(g, body, 0.12, 0.3, 0.5, -0.45, F + 0.28, 0.1); bx(g, body, 0.12, 0.3, 0.5, 0.45, F + 0.28, 0.1); break;
      case 'table': bx(g, body, 0.8, 0.07, 0.8, 0, F + 0.4); for (const x of [-0.35, 0.35]) for (const z of [-0.35, 0.35]) bx(g, body, 0.07, 0.4, 0.07, x, F + 0.2, z); cy(g, M('#ffffff'), 0.08, 0.06, 0.1, 0, F + 0.49); break;
      case 'chair': bx(g, body, 0.34, 0.05, 0.34, 0, F + 0.3); bx(g, body, 0.34, 0.34, 0.05, 0, F + 0.5, -0.15); for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) bx(g, body, 0.04, 0.3, 0.04, x, F + 0.15, z); break;
      case 'desk': bx(g, body, 0.9, 0.06, 0.5, 0, F + 0.4); bx(g, body, 0.25, 0.4, 0.46, -0.32, F + 0.2); bx(g, body, 0.06, 0.4, 0.46, 0.4, F + 0.2); bx(g, M('#2a2a2a'), 0.3, 0.2, 0.04, 0.1, F + 0.55, -0.1); break;
      case 'pc': bx(g, M('#c9c9c9'), 0.8, 0.05, 0.5, 0, F + 0.4); bx(g, dark, 0.34, 0.22, 0.03, 0, F + 0.55, -0.1); bx(g, M('#5fbaff', { emissive: '#2a6fb0', emissiveIntensity: 0.6 }), 0.3, 0.18, 0.01, 0, F + 0.55, -0.085); bx(g, white, 0.3, 0.02, 0.12, 0, F + 0.43, 0.1); break;
      case 'shelf': bx(g, body, 0.9, 0.9, 0.3, 0, F + 0.45, -0.3); for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) bx(g, M(COLS[(i * 6 + k * 3) % COLS.length]), 0.1, 0.18, 0.2, -0.36 + k * 0.14, F + 0.15 + i * 0.22, -0.26); break;
      case 'stock': bx(g, body, 0.9, 0.8, 0.3, 0, F + 0.4, -0.3); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) bx(g, M(COLS[(i * 5 + k * 2 + 5) % COLS.length]), 0.16, 0.14, 0.2, -0.3 + k * 0.2, F + 0.2 + i * 0.25, -0.26); break;
      case 'tv': bx(g, body, 0.9, 0.35, 0.3, 0, F + 0.17, -0.2); bx(g, dark, 0.7, 0.4, 0.05, 0, F + 0.6, -0.2); bx(g, M('#7fd4ff', { emissive: '#2a6fb0', emissiveIntensity: 0.5 }), 0.64, 0.34, 0.01, 0, F + 0.6, -0.17); break;
      case 'counter': bx(g, body, 0.95, 0.42, 0.45, 0, F + 0.21); bx(g, M('#555555'), 1, 0.05, 0.5, 0, F + 0.44); break;
      case 'cash': bx(g, M('#6b7280'), 0.9, 0.4, 0.4, 0, F + 0.2); bx(g, dark, 0.3, 0.2, 0.25, 0.1, F + 0.5); bx(g, M('#7fd4ff'), 0.2, 0.1, 0.01, 0.1, F + 0.55, 0.13); break;
      case 'fridge': bx(g, body, 0.55, 0.95, 0.55, 0, F + 0.47); bx(g, M('#999'), 0.02, 0.3, 0.02, 0.22, F + 0.6, 0.28); bx(g, M('#00000040'), 0.5, 0.01, 0.02, 0, F + 0.55, 0.28); break;
      case 'bath': bx(g, body, 0.9, 0.3, 0.5, 0, F + 0.15); bx(g, M('#9fe0ff', { transparent: true, opacity: 0.8 }), 0.78, 0.02, 0.38, 0, F + 0.29); cy(g, steel, 0.025, 0.025, 0.25, -0.38, F + 0.4); break;
      case 'piano': bx(g, body, 0.9, 0.55, 0.45, 0, F + 0.3, -0.1); bx(g, white, 0.8, 0.04, 0.2, 0, F + 0.42, 0.18); bx(g, body, 0.9, 0.55, 0.06, 0, F + 0.55, -0.3); break;
      case 'wardrobe': bx(g, body, 0.8, 0.95, 0.4, 0, F + 0.47, -0.25); bx(g, M('#00000030'), 0.01, 0.9, 0.02, 0, F + 0.47, -0.04); break;
      case 'plant': cy(g, M('#b5533c'), 0.16, 0.12, 0.24, 0, F + 0.12); sp(g, body, 0.24, 0, F + 0.46, 0, 1, 1.1, 1); sp(g, M('#3fbf6f'), 0.14, 0.1, F + 0.65, 0.05); break;
      case 'lamp': cy(g, steel, 0.015, 0.015, 0.8, 0, F + 0.4); cy(g, steel, 0.1, 0.1, 0.02, 0, F + 0.01); { const s = cy(g, body, 0.1, 0.16, 0.2, 0, F + 0.85); s.material = M(c, { emissive: c, emissiveIntensity: 0.15 }); s.userData.lamp = 1; } break;
      case 'rug': bx(g, body, 0.92, 0.02, 0.92, 0, F + 0.14); bx(g, white, 0.6, 0.025, 0.6, 0, F + 0.14); break;
      case 'tree': cy(g, wood, 0.07, 0.1, 0.5, 0, F + 0.25); sp(g, body, 0.34, 0, F + 0.7, 0, 1, 1.1, 1); sp(g, body, 0.24, 0.18, F + 0.55, 0.1); break;
      case 'pine': cy(g, wood, 0.05, 0.07, 0.2, 0, F + 0.1); for (let i = 0; i < 3; i++) cy(g, body, 0.04, 0.34 - i * 0.07, 0.34, 0, F + 0.3 + i * 0.22, 0, 8); break;
      case 'bush': sp(g, body, 0.3, 0, F + 0.22, 0, 1.2, 0.8, 1.2); sp(g, body, 0.2, 0.2, F + 0.3, 0.1); break;
      case 'hedge': bx(g, body, 0.96, 0.5, 0.4, 0, F + 0.25); break;
      case 'flowers': bx(g, M('#7a4a28'), 0.9, 0.12, 0.9, 0, F + 0.06); for (let i = 0; i < 9; i++) sp(g, M(COLS[(i * 7 + 6) % COLS.length]), 0.07, -0.3 + (i % 3) * 0.3, F + 0.2, -0.3 + Math.floor(i / 3) * 0.3); break;
      case 'fountain': cy(g, M('#c9c9c9'), 0.45, 0.45, 0.14, 0, F + 0.07); cy(g, M('#7fd4ff', { transparent: true, opacity: 0.8 }), 0.4, 0.4, 0.02, 0, F + 0.15); cy(g, M('#c9c9c9'), 0.06, 0.06, 0.5, 0, F + 0.3); cy(g, M('#c9c9c9'), 0.22, 0.1, 0.08, 0, F + 0.55); break;
      case 'car': bx(g, body, 0.5, 0.2, 0.95, 0, F + 0.2); bx(g, body, 0.44, 0.18, 0.5, 0, F + 0.38, -0.05); bx(g, W, 0.46, 0.14, 0.46, 0, F + 0.38, -0.05); for (const x of [-0.26, 0.26]) for (const z of [-0.3, 0.3]) { const w = cy(g, dark, 0.1, 0.1, 0.08, x, F + 0.1, z); w.rotation.z = Math.PI / 2; } break;
      case 'bench': bx(g, body, 0.8, 0.05, 0.3, 0, F + 0.28); bx(g, body, 0.8, 0.25, 0.04, 0, F + 0.45, -0.14); for (const x of [-0.34, 0.34]) bx(g, dark, 0.05, 0.28, 0.28, x, F + 0.14); break;
      case 'streetlamp': cy(g, dark, 0.03, 0.04, 0.95, 0, F + 0.47); bx(g, lampMat(), 0.16, 0.12, 0.16, 0, F + 0.97); bx(g, dark, 0.2, 0.04, 0.2, 0, F + 1.04); break;
      case 'mailbox': cy(g, dark, 0.025, 0.025, 0.4, 0, F + 0.2); bx(g, body, 0.2, 0.18, 0.3, 0, F + 0.46); break;
      case 'statue': bx(g, M('#9a9a9a'), 0.4, 0.3, 0.4, 0, F + 0.15); cy(g, body, 0.1, 0.14, 0.4, 0, F + 0.5); sp(g, body, 0.11, 0, F + 0.78); break;
      case 'bbq': sp(g, body, 0.2, 0, F + 0.4, 0, 1, 0.8, 1); for (const x of [-0.12, 0.12]) cy(g, dark, 0.015, 0.015, 0.25, x, F + 0.12, 0.05); break;
      case 'swing': for (const x of [-0.4, 0.4]) { bx(g, body, 0.05, 0.9, 0.05, x, F + 0.45); } bx(g, body, 0.9, 0.05, 0.05, 0, F + 0.9); for (const x of [-0.1, 0.1]) bx(g, dark, 0.01, 0.55, 0.01, x, F + 0.62); bx(g, wood, 0.3, 0.03, 0.15, 0, F + 0.33); break;
      case 'awning': { const a = bx(g, body, 1, 0.05, 0.6, 0, 0.12, 0.2); a.rotation.x = 0.35; bx(g, white, 1, 0.1, 0.02, 0, -0.02, 0.5).visible = false; } break;
      case 'railing': bx(g, body, 1, 0.04, 0.04, 0, F + 0.45, 0.46); bx(g, body, 1, 0.04, 0.04, 0, F + 0.25, 0.46); for (let i = -2; i <= 2; i++) bx(g, body, 0.04, 0.45, 0.04, i * 0.2, F + 0.22, 0.46); break;
      case 'antenna': cy(g, steel, 0.02, 0.03, 0.9, 0, F + 0.45); bx(g, steel, 0.4, 0.02, 0.02, 0, F + 0.8); bx(g, steel, 0.3, 0.02, 0.02, 0, F + 0.65); bx(g, M('#ff3b3b', { emissive: '#ff0000', emissiveIntensity: 0.6 }), 0.05, 0.05, 0.05, 0, F + 0.92); break;
      case 'dish': cy(g, steel, 0.03, 0.03, 0.3, 0, F + 0.15); { const d = new T.Mesh(geo('dish', () => new T.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4)), mat(c, { side: T.DoubleSide })); d.position.set(0, F + 0.4, 0); d.rotation.x = 1.2; g.add(d); } break;
      case 'ac': bx(g, body, 0.6, 0.4, 0.4, 0, F + 0.2); cy(g, M('#555'), 0.14, 0.14, 0.02, 0, F + 0.2, 0.21).rotation.x = Math.PI / 2; break;
      case 'flag': cy(g, steel, 0.02, 0.02, 1, 0, 0); bx(g, body, 0.45, 0.28, 0.02, 0.24, 0.3, 0); break;
      case 'lights': for (let i = 0; i < 9; i++) sp(g, M(COLS[(i * 3 + 7) % COLS.length], { emissive: COLS[(i * 3 + 7) % COLS.length], emissiveIntensity: 0.5 }), 0.035, -0.45 + i * 0.1125, 0.42 - Math.sin(i / 8 * Math.PI) * 0.12, 0.45); break;
      case 'planter': bx(g, wood, 0.8, 0.12, 0.2, 0, F + 0.16, 0.42); for (let i = 0; i < 5; i++) sp(g, body, 0.07, -0.32 + i * 0.16, F + 0.28, 0.42); break;
      default:
        if (P[key].text) {
          const tt = new T.MeshStandardMaterial({ map: signTex(P[key].text, c), color: c, roughness: 0.6 });
          bx(g, dark, 0.96, 0.4, 0.06, 0, 0.1, 0.44); const f = new T.Mesh(geo('plane' + key, () => new T.PlaneGeometry(0.9, 0.34)), tt); f.position.set(0, 0.1, 0.475); g.add(f);
        } else bx(g, body, 0.6, 0.6, 0.6);
    }
  }

  const CSS = `
  body:has(#screen-homegame.active) #chat-bubble,body:has(#screen-homegame.active) #chat-panel{display:none}
  #screen-homegame{position:fixed;inset:0;padding:0;overflow:hidden;background:#8fd0ff;color:#fff;user-select:none;font-family:inherit}
  .hm-home{position:absolute;inset:0;display:flex;flex-direction:column;background:linear-gradient(#4aa8ff,#bfe6ff 60%,#8ed26b 60%)}
  .hm-bar{display:flex;justify-content:space-between;align-items:center;padding:12px 18px;background:rgba(10,25,50,.85);gap:10px}
  .hm-bar b{font-size:22px;letter-spacing:2px}
  #screen-homegame button{font-family:inherit;color:#fff;cursor:pointer;border:2px solid transparent;border-radius:10px;background:#24405c;padding:7px 14px;font-weight:700;font-size:13px}
  #screen-homegame button.on{border-color:#ffd23f;background:#365f87}
  #screen-homegame button.hm-quit{background:#fff;color:#222;border-color:#222;font-weight:900;padding:8px 20px}
  .hm-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center}
  .hm-logo{font-size:clamp(44px,12vw,110px);font-weight:900;font-style:italic;color:#fff;text-shadow:0 6px 0 #1f6fd1,0 12px 26px rgba(0,0,0,.35);line-height:1}
  #screen-homegame button.hm-play{font-size:32px;padding:16px 64px;border:3px solid #fff;border-radius:16px;background:linear-gradient(#35d06a,#168a3e);box-shadow:0 6px 0 rgba(0,0,0,.25)}
  #hm-view,#hm-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
  #hm-ui{position:absolute;inset:0;display:flex;flex-direction:column;pointer-events:none}
  #hm-ui>*{pointer-events:auto}#hm-ui>.hm-main{pointer-events:none}
  .hm-main{flex:1;min-height:0;display:flex;justify-content:space-between;pointer-events:none}.hm-main>*{pointer-events:auto}
  .hm-side{width:292px;margin:8px;background:rgba(8,20,34,.88);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:7px;min-height:0;box-sizing:border-box}
  .hm-tabs{display:flex;flex-wrap:wrap;gap:4px}.hm-tabs button{font-size:11px!important;padding:4px 7px!important}
  .hm-pal{display:flex;flex-wrap:wrap;gap:3px}.hm-pal i{width:20px;height:20px;border-radius:5px;border:2px solid #fff3;cursor:pointer}.hm-pal i.on{border-color:#fff;transform:scale(1.15)}
  .hm-parts{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;gap:5px;align-content:start}
  #screen-homegame .hm-parts button{text-align:left;font-size:11px;padding:6px 5px}.hm-parts i{display:block;height:8px;border-radius:3px;margin-bottom:3px}
  .hm-right{width:150px;margin:8px;display:flex;flex-direction:column;gap:6px;align-self:flex-start}
  .hm-right button{padding:8px!important}
  .hm-tip{position:absolute;left:0;right:0;bottom:6px;text-align:center;font-size:12px;text-shadow:0 1px 4px #000;pointer-events:none!important}
  .hm-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(8,20,34,.94);border-radius:16px;padding:18px;text-align:center;max-width:90vw}
  @media(max-width:760px){.hm-side{width:190px}.hm-parts{grid-template-columns:1fr}.hm-right{width:110px}}`;

  const HOMEGAME = {
    state: 'off', blocks: null, sel: 'brick', cat: 'Walls', col: null, rot: 0, tool: 'place', keys: {}, hist: [],

    open() {
      const me = document.getElementById('display-username').textContent.trim();
      if (me) postSystemMsg(me + ' JOINED HOME');
      this.cleanup(); showScreen('homegame');
      if (!document.getElementById('hm-css')) { const st = document.createElement('style'); st.id = 'hm-css'; st.textContent = CSS; document.head.appendChild(st); }
      this.homePage();
    },
    homePage() {
      this.cleanup(); this.state = 'home';
      document.getElementById('screen-homegame').innerHTML =
        '<div class="hm-home"><div class="hm-bar"><b>🏠 HOME</b><button class="hm-quit" onclick="HOMEGAME.quit()">QUIT</button></div>' +
        '<div class="hm-center"><div class="hm-logo">HOME</div><div style="font-size:18px;text-shadow:0 2px 6px #0006">Design a house, shop, office or skyscraper — then walk around in it!</div>' +
        '<button class="hm-play" onclick="HOMEGAME.design()">🏗️ DESIGN</button>' +
        '<svg width="260" height="120" viewBox="0 0 260 120"><rect x="30" y="60" width="90" height="60" fill="#e8c27a"/><path d="M20 62 75 18 130 62Z" fill="#c0394d"/><rect x="62" y="82" width="26" height="38" fill="#8b4a2b"/><rect x="38" y="72" width="18" height="16" fill="#9fe0ff"/><rect x="146" y="30" width="46" height="90" fill="#8fb3d9"/><g fill="#d6efff"><rect x="152" y="38" width="12" height="10"/><rect x="172" y="38" width="12" height="10"/><rect x="152" y="58" width="12" height="10"/><rect x="172" y="58" width="12" height="10"/><rect x="152" y="78" width="12" height="10"/><rect x="172" y="78" width="12" height="10"/></g><rect x="206" y="64" width="40" height="56" fill="#ffd23f"/><rect x="204" y="58" width="44" height="8" fill="#e63946"/></svg></div></div>';
    },
    quit() { this.cleanup(); showScreen('game'); },
    esc() { if (this.state === 'home' || this.state === 'off') this.quit(); else if (this.state === 'walk') this.stopWalk(); else this.homePage(); },
    cleanup() {
      cancelAnimationFrame(this._raf);
      if (this._off) { this._off(); this._off = null; }
      [geos, mats, texs].forEach(o => { for (const k in o) { const v = o[k]; if (v && v.dispose) v.dispose(); delete o[k]; } });
      if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
      this.renderer = this.scene = null; this.keys = {}; this.state = 'off';
    },

    design() {
      const s = document.getElementById('screen-homegame');
      s.innerHTML = '<div class="hm-home"><div class="hm-bar"><b>🏠 HOME</b><button class="hm-quit" onclick="HOMEGAME.homePage()">BACK</button></div><div class="hm-center"><div style="font-size:24px;font-weight:800">Loading the building site…</div></div></div>';
      const fail = () => { s.querySelector('.hm-center').innerHTML = 'Couldn\'t start the 3D engine.<br><button onclick="HOMEGAME.homePage()">BACK</button>'; };
      const go = () => { T = window.THREE; if (this.state !== 'home' && this.state !== 'off') return; try { this._init(); } catch (e) { console.error(e); fail(); } };
      this.state = 'loading';
      if (window.THREE) return go();
      const sc = document.createElement('script'); sc.src = THREE_URL; sc.onload = () => { this.state = 'home'; go(); }; sc.onerror = () => { sc.remove(); fail(); };
      document.head.appendChild(sc);
    },

    _init() {
      this.cleanup();
      T.ColorManagement.legacyMode = false;
      if (!this.blocks) {
        try { const a = JSON.parse(localStorage.getItem('pg_home_design')); if (a && a.length) this.blocks = new Map(a.filter(e => P[e[1].t])); } catch (e) {}
        if (!this.blocks) this.blocks = TEMPLATES.cottage2 ? TEMPLATES.cottage2() : this._tpl('cottage');
      }
      document.getElementById('screen-homegame').innerHTML = '<div id="hm-view"></div><div id="hm-ui"></div>';
      const view = document.getElementById('hm-view');
      const r = this.renderer = new T.WebGLRenderer({ antialias: true });
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(view.clientWidth || innerWidth, view.clientHeight || innerHeight, false);
      r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; view.appendChild(r.domElement);
      this.camera = new T.PerspectiveCamera(55, (view.clientWidth || innerWidth) / (view.clientHeight || innerHeight), 0.03, 400);
      this._bind(r.domElement);
      this._scene(); this.toDesign();
      let last = performance.now();
      const loop = now => {
        if (!this.renderer) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        try { this._step(dt); this.renderer.render(this.scene, this.camera); } catch (e) { console.error(e); }
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    },
    _tpl(k) { const m = TEMPLATES[k](); m.forEach(v => { if (!v.c) v.c = P[v.t].c; }); return m; },

    _scene() {
      const sc = this.scene = new T.Scene();
      this.hemi = new T.HemisphereLight(0xffffff, 0x6a7a55, 0.75); sc.add(this.hemi);
      this.sun = new T.DirectionalLight(0xfff1d8, 1.25); this.sun.position.set(14, 26, 10); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
      const c = this.sun.shadow.camera; c.left = c.bottom = -20; c.right = c.top = 20; c.near = 1; c.far = 80; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04; sc.add(this.sun);
      const ground = this.ground = new T.Mesh(new T.CircleGeometry(75, 48), mat('#4f9f44', { roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5 - 0.001; ground.receiveShadow = true; sc.add(ground);
      const lines = [];
      for (let x = GX0 - 0.5; x <= GX1 + 1.5; x++) lines.push(x, -0.495, GZ0 - 0.5, x, -0.495, GZ1 + 0.5);
      for (let z = GZ0 - 0.5; z <= GZ1 + 1.5; z++) lines.push(GX0 - 0.5, -0.495, z, GX1 + 0.5, -0.495, z);
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
      this.gridLines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 })); sc.add(this.gridLines);
      this.group = new T.Group(); sc.add(this.group); this.ghost = new T.Group(); sc.add(this.ghost);
      this.lights = [];
      this._sky();
      this._redraw();
    },
    _sky() {
      const sc = this.scene, col = night ? '#0b1233' : '#8fd0ff';
      sc.background = new T.Color(col); sc.fog = new T.Fog(col, 35, 110);
      this.hemi.intensity = night ? 0.18 : 0.75; this.sun.intensity = night ? 0.25 : 1.25; this.sun.color.set(night ? 0x8899ff : 0xfff1d8);
      winMat().emissiveIntensity = night ? 0.9 : 0; lampMat().emissiveIntensity = night ? 1.2 : 0.25;
      this.lights.forEach(l => l.removeFromParent()); this.lights = [];
      if (night) {
        let n = 0;
        this.blocks.forEach((v, k) => { if (n < 12 && /lamp|streetlamp|lights|signshop|signopen|signcafe|signhotel|signhome|window|shopfront|glassdoor/.test(v.t) && (v.t.length > 6 || n < 8)) { const [x, y, z] = k.split(',').map(parseFloat), l = new T.PointLight(0xffd79a, 0.9, 9); l.position.set(x, y, z); sc.add(l); this.lights.push(l); n++; } });
      }
    },
    toggleNight() { night = !night; this._sky(); this._ui(); },

    _redraw() {
      this.group.clear(); this.cells = [];
      this.blocks.forEach((v, k) => {
        const m = build(v.t, v.c || P[v.t].c), [x, y, z] = k.split(',').map(parseFloat);
        m.position.set(x, y, z); m.rotation.y = v.r * Math.PI / 2; m.userData.cell = k;
        m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        this.group.add(m); this.cells.push(m);
      });
      this._sky();
    },
    _save() { try { localStorage.setItem('pg_home_design', JSON.stringify([...this.blocks])); } catch (e) {} },
    _snap() { this.hist.push(JSON.stringify([...this.blocks])); if (this.hist.length > 40) this.hist.shift(); },
    undo() { if (!this.hist.length) return; this.blocks = new Map(JSON.parse(this.hist.pop())); this._redraw(); this._save(); this._ui(); },

    /* ═════ design mode ═════ */
    toDesign() {
      this.state = 'design'; this.yaw = 0.8; this.pitch = 0.55; this.dist = 24; this.tgt = new T.Vector3(0, 1.5, 0); this.keys = {};
      this.group.visible = true; this.ground.visible = true; this.gridLines.visible = true; if (this.me) this.me.visible = false;
      this._ui();
    },
    _ui() {
      const ui = document.getElementById('hm-ui'); if (!ui) return;
      if (this.state === 'walk') {
        ui.innerHTML = '<div class="hm-bar"><b>🚶 WALKING IN YOUR BUILDING</b><span><button onclick="HOMEGAME.toggleNight()">' + (night ? '☀️ Day' : '🌙 Night') + '</button> <button class="hm-quit" onclick="HOMEGAME.stopWalk()">BACK TO DESIGN</button></span></div><div class="hm-tip">W A S D walk · drag to look (or ← →) · Space jump · Shift run · W on a ladder or lift climbs it · S climbs down · Esc to design</div>';
        return;
      }
      const old = ui.querySelector('.hm-parts'), scroll = old ? old.scrollTop : 0;
      ui.innerHTML = '<div class="hm-bar"><b>🏠 HOME · DESIGN</b><span><button class="hm-quit" onclick="HOMEGAME.homePage()">QUIT</button></span></div><div class="hm-main"><div class="hm-side"><div class="hm-tabs">' +
        CATS.map(c => '<button class="' + (c === this.cat ? 'on' : '') + '" onclick="HOMEGAME.setCat(\'' + c + '\')">' + c + '</button>').join('') + '</div><div class="hm-pal"><i title="Original colour" class="' + (!this.col ? 'on' : '') + '" style="background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)" onclick="HOMEGAME.setCol(null)"></i>' +
        COLS.map(c => '<i class="' + (this.col === c ? 'on' : '') + '" style="background:' + c + '" onclick="HOMEGAME.setCol(\'' + c + '\')"></i>').join('') + '</div><div class="hm-parts">' +
        Object.values(P).filter(p => p.cat === this.cat).map(p => '<button class="' + (p.key === this.sel && this.tool === 'place' ? 'on' : '') + '" onclick="HOMEGAME.pick(\'' + p.key + '\')"><i style="background:' + p.c + '"></i>' + p.name + '</button>').join('') +
        '</div></div><div class="hm-right">' +
        '<button class="hm-quit" style="background:linear-gradient(#35d06a,#168a3e)!important;color:#fff!important;border-color:#fff!important" onclick="HOMEGAME.walk()">🚶 WALK INSIDE</button>' +
        '<button class="' + (this.tool === 'erase' ? 'on' : '') + '" onclick="HOMEGAME.setTool(\'erase\')">🧽 Eraser</button><button class="' + (this.tool === 'paint' ? 'on' : '') + '" onclick="HOMEGAME.setTool(\'paint\')">🖌️ Paint</button>' +
        '<button onclick="HOMEGAME.rotate()">🔄 Rotate (R)</button><button onclick="HOMEGAME.undo()">↩️ Undo (Z)</button><button onclick="HOMEGAME.toggleNight()">' + (night ? '☀️ Day' : '🌙 Night') + '</button>' +
        '<button onclick="HOMEGAME.templates()">📐 Examples</button><button onclick="HOMEGAME.clear()">🗑️ Clear all</button>' +
        '<div style="font-size:12px;background:rgba(8,20,34,.8);border-radius:10px;padding:8px" id="hm-count"></div></div></div>' +
        '<div class="hm-tip">Click to place · Right-click to remove · Drag to look · Scroll to zoom · Stack up to 9 storeys · Rotate stairs, doors &amp; roofs with R</div>';
      ui.querySelector('.hm-parts').scrollTop = scroll;
      let floors = 0; const ys = new Set(); this.blocks.forEach((v, k) => { if (P[v.t].kind === 'floor') ys.add(k.split(',')[1]); }); floors = ys.size;
      document.getElementById('hm-count').innerHTML = '🧱 ' + this.blocks.size + ' pieces<br>🏢 ' + (floors || 0) + ' floor level' + (floors === 1 ? '' : 's');
    },
    setCat(c) { this.cat = c; this._ui(); },
    setCol(c) { this.col = c; this._ghostKey = ''; this._ui(); },
    pick(k) { this.sel = k; this.tool = 'place'; this._ghostKey = ''; this._ui(); },
    setTool(t) { this.tool = this.tool === t ? 'place' : t; this._ghostKey = ''; this._ui(); },
    rotate() { this.rot = (this.rot + 1) % 4; this._ghostKey = ''; this._ghost(); },
    clear() { this._snap(); this.blocks = new Map(); this._redraw(); this._save(); this._ui(); },
    templates() {
      const ui = document.getElementById('hm-ui');
      const old = document.getElementById('hm-tpl'); if (old) return old.remove();
      const d = document.createElement('div'); d.id = 'hm-tpl'; d.className = 'hm-card';
      d.innerHTML = '<h3 style="margin:0 0 6px">📐 Start from an example</h3><p style="margin:0 0 10px;font-size:12px;opacity:.8">This replaces what you have now (Undo brings it back).</p>' +
        [['cottage', '🏡 Cosy Cottage'], ['shop', '🏪 Corner Shop'], ['office', '🏢 Glass Office Tower'], ['villa', '🏖️ Modern Villa'], ['tower', '🗼 Stone Tower']].map(([k, n]) => '<button style="margin:4px" onclick="HOMEGAME.useTpl(\'' + k + '\')">' + n + '</button>').join('') +
        '<br><button style="margin-top:10px" onclick="document.getElementById(\'hm-tpl\').remove()">Cancel</button>';
      ui.appendChild(d);
    },
    useTpl(k) { this._snap(); this.blocks = this._tpl(k); this._redraw(); this._save(); const d = document.getElementById('hm-tpl'); if (d) d.remove(); this._ui(); },

    _bind(cv) {
      let down = null;
      const kd = e => {
        if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
        this.keys[e.code] = true;
        if (this.state === 'design' && !e.repeat) { if (e.code === 'KeyR') this.rotate(); if (e.code === 'KeyZ') this.undo(); if (e.code === 'KeyX') this.setTool('erase'); }
      };
      const ku = e => { this.keys[e.code] = false; };
      const pd = e => { down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, btn: e.button }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
      const pm = e => {
        if (down) {
          if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
          if (down.moved) { this.yaw -= (e.clientX - down.lx) * 0.006; this.pitch = clamp(this.pitch + (e.clientY - down.ly) * (this.state === 'walk' ? -0.005 : 0.005), this.state === 'walk' ? -1.4 : 0.06, this.state === 'walk' ? 1.4 : 1.5); }
          down.lx = e.clientX; down.ly = e.clientY;
        }
        if (this.state === 'design') { this._mouse = { x: e.clientX, y: e.clientY }; this._ghost(); }
      };
      const pu = e => { if (down && !down.moved && this.state === 'design') { this._mouse = { x: e.clientX, y: e.clientY }; this._click(down.btn === 2); } down = null; };
      const wheel = e => { e.preventDefault(); if (this.state === 'design') this.dist = clamp(this.dist * (e.deltaY > 0 ? 1.1 : 0.9), 5, 70); };
      const menu = e => e.preventDefault(), blur = () => { this.keys = {}; down = null; };
      const resize = () => { const w = cv.parentElement.clientWidth, h = cv.parentElement.clientHeight; if (!w) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); window.addEventListener('blur', blur); window.addEventListener('resize', resize);
      cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', blur); cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('contextmenu', menu);
      this._off = () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); window.removeEventListener('resize', resize); };
    },

    _aim() {
      if (!this._mouse) return null;
      const b = this.renderer.domElement.getBoundingClientRect(), rc = new T.Raycaster();
      this.camera.updateMatrixWorld(); this.scene.updateMatrixWorld();
      rc.setFromCamera(new T.Vector2((this._mouse.x - b.left) / b.width * 2 - 1, -(this._mouse.y - b.top) / b.height * 2 + 1), this.camera);
      const hit = rc.intersectObjects([...this.cells, this.ground], true).find(h => h.object.visible);
      if (!hit) return null;
      let o = hit.object; while (o && !o.userData.cell) o = o.parent;
      let x, y, z;
      if (o) {
        const c = o.userData.cell.split(',').map(parseFloat), n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), q = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], i = q.indexOf(Math.max(...q));
        const nn = c.slice(); nn[i] += Math.sign(n.getComponent(i)) || 1; [x, y, z] = nn;
        if (P[this.blocks.get(o.userData.cell).t].kind === 'floor' && i === 1 && n.y > 0) { y = c[1]; if (P[this.sel].kind === 'floor') { x = Math.round(hit.point.x); z = Math.round(hit.point.z); } }   // floors are thin: build on top of them in the same cell
      } else { x = Math.round(hit.point.x); y = 0; z = Math.round(hit.point.z); }
      const free = !this.blocks.has(keyOf(x, y, z, this.sel));
      const ok = x >= GX0 && x <= GX1 && z >= GZ0 && z <= GZ1 && y >= 0 && y < HY;
      return { hit: o ? o.userData.cell : null, x, y, z, ok, free };
    },
    _ghost() {
      const a = this._aim(), g = this.ghost;
      const mode = this.tool, valid = a && (mode === 'place' ? a.ok && a.free || (a.ok && !a.free && false) : !!a.hit);
      if (!valid) { g.visible = false; return; }
      const key = mode + this.sel + this.col + this.rot;
      if (key !== this._ghostKey) {
        this._ghostKey = key; g.clear();
        if (mode === 'place') {
          const m = build(this.sel, this.col || P[this.sel].c); m.rotation.y = this.rot * Math.PI / 2;
          m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.6; } }); g.add(m);
        } else bx(g, mat(mode === 'erase' ? '#ff2222' : '#ffffff', { transparent: true, opacity: 0.4 }), 1.06, 1.06, 1.06);
      }
      g.visible = true;
      if (mode === 'place') g.position.set(a.x, a.y, a.z); else g.position.set(...a.hit.split(',').map(parseFloat));
    },
    _click(right) {
      const a = this._aim(); if (!a) return;
      if (right || this.tool === 'erase') { if (!a.hit) return; this._snap(); this.blocks.delete(a.hit); }
      else if (this.tool === 'paint') { if (!a.hit) return; const v = this.blocks.get(a.hit); this._snap(); v.c = this.col || P[v.t].c; }
      else { if (!a.ok) return; this._snap(); this.blocks.set(keyOf(a.x, a.y, a.z, this.sel), { t: this.sel, c: this.col || P[this.sel].c, r: this.rot }); }
      this._redraw(); this._save(); this._ui(); this._ghostKey = ''; this._ghost();
    },

    /* ═════ walk inside ═════ */
    walk() {
      if (!this.blocks.size) return;
      this.state = 'walk'; this.hist = this.hist || []; this.gridLines.visible = false; this.ghost.visible = false; this.keys = {};
      this.pl = { x: 0, z: GZ1 + 2.5, y: -0.5, vy: 0, yaw: 0, ground: true };
      this.yaw = 0; this.pitch = 0;
      this._ui();
    },
    stopWalk() { this.gridLines.visible = true; this.toDesign(); },
    _cell(x, y, z) { return this.blocks.get(x + ',' + y + ',' + z); },
    _floor(x, y, z) { return this.blocks.get(x + ',' + y + ',' + z + 'f'); },
    _ground(x, z, feet) {
      const ci = Math.round(x), ck = Math.round(z); let best = -0.5;
      const take = top => { if (top <= feet + 0.32 && top > best) best = top; };
      for (let y = 0; y < HY; y++) {
        const b = y - 0.5;
        if (this._floor(ci, y, ck)) take(b + FT);
        const e = this._cell(ci, y, ck); if (!e) continue;
        const p = P[e.t];
        if (p.kind === 'solid') take(b + p.h);
        else if (p.kind === 'ramp') { const a = e.r * Math.PI / 2; take(b + clamp((x - ci) * Math.sin(a) + (z - ck) * Math.cos(a) + 0.5, 0, 1)); }
        else if (p.kind === 'climb') { take(b + FT); if (!this._cell(ci, y + 1, ck) || P[this._cell(ci, y + 1, ck).t].kind !== 'climb') take(y + 0.5); }
      }
      return best;
    },
    _blocked(x, z, feet) {
      const r = 0.17, lo = feet + 0.3, hi = feet + 0.7;
      for (let ci = Math.round(x - r); ci <= Math.round(x + r); ci++) for (let ck = Math.round(z - r); ck <= Math.round(z + r); ck++) {
        const nx = clamp(x, ci - 0.5, ci + 0.5), nz = clamp(z, ck - 0.5, ck + 0.5);
        if (Math.hypot(x - nx, z - nz) >= r) continue;
        for (let y = 0; y < HY; y++) { const e = this._cell(ci, y, ck); if (!e) continue; const p = P[e.t]; if (p.kind !== 'solid') continue; if (lo < y - 0.5 + p.h && hi > y - 0.5) return true; }
      }
      return false;
    },
    _walkStep(dt) {
      const p = this.pl, k = this.keys, run = k.ShiftLeft || k.ShiftRight ? 1.7 : 1;
      if (k.ArrowLeft) this.yaw += 1.9 * dt; if (k.ArrowRight) this.yaw -= 1.9 * dt;
      const f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
      const sy = Math.sin(this.yaw), cy2 = Math.cos(this.yaw), speed = 2.3 * run * dt;
      const ci = Math.round(p.x), ck = Math.round(p.z), ly = Math.floor(p.y + 0.5 + 1e-4);
      const isC = e => e && P[e.t].kind === 'climb';
      const inC = isC(this._cell(ci, ly, ck)), belowC = isC(this._cell(ci, ly - 1, ck));
      if ((f > 0 && inC) || (f < 0 && (inC || belowC))) p.climb = true; else if (!(p.climb && inC)) p.climb = false;
      if (p.climb) {
        const lift = ['elevator', 'glasslift'].includes((this._cell(ci, ly, ck) || this._cell(ci, ly - 1, ck) || {}).t);
        p.y += f * (lift ? 2.6 : 1.8) * dt; p.vy = 0; p.ground = false;
      }
      let mx = -sy * f + cy2 * s, mz = -cy2 * f - sy * s; const n = Math.hypot(mx, mz) || 1;
      if (p.climb) { mx = cy2 * s; mz = -sy * s; }
      if ((p.climb ? s : f || s)) {
        const dx = mx / (p.climb ? 1 : n) * speed, dz = mz / (p.climb ? 1 : n) * speed;
        if (!this._blocked(p.x + dx, p.z, p.y)) p.x += dx; if (!this._blocked(p.x, p.z + dz, p.y)) p.z += dz;
      }
      p.x = clamp(p.x, -40, 40); p.z = clamp(p.z, -40, 40);
      const g = this._ground(p.x, p.z, p.y);
      if (!p.climb) {
        if (k.Space && p.ground) { p.vy = 5.2; p.ground = false; }
        if (p.ground && g > p.y && g - p.y <= 0.34) p.y = g;
        p.vy -= 14 * dt; p.y += p.vy * dt;
        if (p.y <= g) { p.y = g; p.vy = 0; p.ground = true; } else if (p.y > g + 0.03) p.ground = false;
        if (p.y < -3) { p.x = 0; p.z = GZ1 + 2.5; p.y = -0.5; p.vy = 0; }
      }
    },

    _step(dt) {
      const c = this.camera;
      if (this.state === 'design') {
        const h = Math.cos(this.pitch) * this.dist, t = this.tgt;
        c.position.set(t.x - Math.sin(this.yaw) * h, t.y + Math.sin(this.pitch) * this.dist, t.z - Math.cos(this.yaw) * h); c.lookAt(t);
      } else if (this.state === 'walk') {
        this._walkStep(dt);
        const p = this.pl; c.position.set(p.x, p.y + 0.66, p.z);
        c.rotation.set(0, 0, 0); c.rotation.order = 'YXZ'; c.rotation.y = this.yaw; c.rotation.x = this.pitch;
      }
    },
  };
  window.HOMEGAME = HOMEGAME;
})();
