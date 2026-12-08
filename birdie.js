/* LITTLE BIRDIE PLATFORMER — climb 20 levels to the portal and unlock blocky little skins. */
(() => {
  const W = 600, GRAV = 1800, JUMP = 700, RUN = 260, PW = 28, PH = 30, LEVELS = 20;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // skin i unlocks after beating level i. [name, body, belly, beak, extra, extraColour]
  const SKINS = [
    ['Little Birdie', '#ffd93b', '#fff3b0', '#ff8c1a', 'tuft', '#ffb300'],
    ['Bluebird', '#4aa8ff', '#d6edff', '#ffb52e', 'tuft', '#1f6fd1'],
    ['Cherry Chick', '#ff5a6e', '#ffd0d6', '#ffc531', 'bow', '#b3123a'],
    ['Minty', '#5fe0b0', '#dffff1', '#ff9d3b', 'leaf', '#2c9e4b'],
    ['Panda Birdie', '#f7f7f7', '#ffffff', '#ff9d3b', 'panda', '#222222'],
    ['Froggy', '#6fcf3f', '#e4ffc9', '#ff7b54', 'frog', '#3d8c1e'],
    ['Piglet', '#ffa6c1', '#ffd7e4', '#ff6f98', 'ears', '#ff6f98'],
    ['Kitty', '#ffa94d', '#fff1dd', '#ff7096', 'ears', '#d97706'],
    ['Penguin', '#2d3142', '#ffffff', '#ff9f1c', 'none', '#000000'],
    ['Bunny', '#efe6ff', '#ffffff', '#ff8fb1', 'bunny', '#d9c8ff'],
    ['Ducky', '#fff06a', '#fffbd1', '#ff7a00', 'cap', '#2f80ed'],
    ['Owlet', '#9c6b43', '#e8cfa9', '#ffb703', 'owl', '#6d4527'],
    ['Foxy', '#ff7b2e', '#fff5ea', '#3a2418', 'ears', '#7a3410'],
    ['Snowball', '#dff6ff', '#ffffff', '#ff8c42', 'beanie', '#e63946'],
    ['Pirate Parrot', '#2ecc71', '#fff176', '#555555', 'pirate', '#1b1b1b'],
    ['Robo Bird', '#aeb8c4', '#e5ebf2', '#ffd23f', 'antenna', '#ff3b3b'],
    ['Dragonet', '#8e5bd9', '#e2ccff', '#ffcf5a', 'horns', '#ffe29a'],
    ['Astro Chick', '#f4f4f8', '#ffd93b', '#ff8c1a', 'helmet', '#7fd4ff'],
    ['Galaxy Bird', '#3a2a7a', '#8a6dff', '#ffd23f', 'stars', '#ffffff'],
    ['Phoenix', '#ff4d1a', '#ffc53d', '#fff2a8', 'flame', '#ffb000'],
    ['Golden King', '#ffcc29', '#fff0a6', '#e8590c', 'crown', '#fff4b8'],
  ];

  const THEMES = [
    { name: 'Sunny Meadow', sky: ['#5ab8ff', '#d9f3ff'], far: '#9fd68a', near: '#6fbf5a', dirt: '#8a5a34', top: '#5ccf4a', edge: '#3a9e2f' },
    { name: 'Sunset Canyon', sky: ['#3b2a6b', '#ff9a62'], far: '#b5546a', near: '#7d344f', dirt: '#a0522d', top: '#f2a65a', edge: '#c56a2c' },
    { name: 'Snowy Night', sky: ['#071330', '#3b5b92'], far: '#8fa8d0', near: '#5d78a8', dirt: '#46618f', top: '#f4fbff', edge: '#b9d6f2' },
    { name: 'Outer Space', sky: ['#05020f', '#2a0f4a'], far: '#4b2a73', near: '#2e1650', dirt: '#3a3560', top: '#8ef6ff', edge: '#7a5cff' },
  ];

  // build a level out of themed sections; y grows downwards, the ground is at y = 0
  function makeLevel(n) {
    const R = rng(n * 7919 + 11), d = (n - 1) / (LEVELS - 1), rr = (a, b) => a + R() * (b - a);
    const plats = [{ x: 0, y: 0, w: W, type: 'ground', check: true }], bees = [], saws = [];
    let since = 0, dir = R() < 0.5 ? -1 : 1;
    const top = () => plats[plats.length - 1];
    // put a platform `rise` above the last one and `gap` px to the side, bouncing off the walls
    const add = (w, rise, gap, o = {}) => {
      const prev = top();
      w = Math.round(w);
      const place = () => prev.type === 'ground' ? W / 2 - w / 2 + dir * 110 : dir > 0 ? prev.x + prev.w + gap : prev.x - gap - w;
      let x = place();
      if (x < 16 || x + w > W - 16) { dir = -dir; x = place(); }
      const p = Object.assign({ x: clamp(x, 16, W - 16 - w), y: prev.y - Math.round(rise), w, type: 'solid', dir }, o);
      plats.push(p); since++;
      return p;
    };
    const width = () => rr(125, 155) - d * 75, rise = () => rr(72 + d * 18, 92 + d * 26), gap = () => rr(30, 55) + d * 60;
    const SECTIONS = {
      hops() {
        for (let i = 0; i < 3; i++) {
          if (R() < 0.5) dir = -dir;
          const p = add(width(), rise(), gap());
          if (n >= 6 && R() < 0.15 + d * 0.3) { p.w = Math.max(p.w, 120); p.x = clamp(p.x, 16, W - 16 - p.w); p.spike = p.dir > 0 ? p.w - 34 : 8; }
          if (n >= 8 && i && R() < d * 0.35) bees.push({ y: p.y - 52, speed: 70 + d * 80, x: rr(40, W - 40), dir: R() < 0.5 ? -1 : 1 });
        }
      },
      // bounce on a mushroom to reach somewhere far above
      spring() {
        for (let i = 0; i < 2; i++) {
          const p = add(120, 80, 40);
          p.spring = dir > 0 ? p.w - 36 : 6;
          add(Math.max(95, width()), rr(225, 250), 20 + d * 40);
        }
      },
      // platforms sweeping right across the screen
      movers() {
        for (let i = 0; i < 3; i++) {
          const w = Math.round(120 - d * 50);
          add(w, rr(78, 95), 30, { type: 'move', base: (W - w) / 2, amp: 120 + d * 90, speed: (0.9 + d * 0.9) * (i % 2 ? -1 : 1), phase: R() * 6 });
          top().x = top().base;
        }
        add(130, 85, 30);
      },
      // ride the elevator up, then hop off
      lift() {
        for (let i = 0; i < 2; i++) {
          const p = add(105 - d * 30, 65, 45, { type: 'lift', h: rr(190, 250), speed: 1.2 + d * 0.7, phase: R() * 6 });
          p.base = p.y;
          const exit = add(width() + 10, p.h + 62, 45);
          exit.y = p.base - p.h - 62;
        }
      },
      // a quick staircase of tiny blocks
      stairs() {
        const w = 52 - d * 18;
        for (let i = 0; i < 6; i++) add(w, rr(42, 56), 28 + d * 30);
        add(120, 70, 35);
      },
      // run before they crumble
      crumble() {
        for (let i = 0; i < 5; i++) { if (i === 3) dir = -dir; add(95 - d * 35, rr(68, 84), 30 + d * 45, { type: 'crumble' }); }
        add(120, 75, 35);
      },
      // a long bridge patrolled by spinning saws that you have to leap over
      saw() {
        const floor = add(430, 100, 0);
        floor.x = (W - floor.w) / 2;
        const count = n >= 9 ? 2 : 1;
        for (let i = 0; i < count; i++) saws.push({ floor, y: floor.y - 12, speed: (1.3 + d * 1.2) * (i ? -1 : 1), phase: i * 2.4 + R() });
        add(120, 92, 20); 
      },
    };
    // level 1 is a gentle warm-up; new tricks arrive from level 2
    const pool = n === 1 ? ['hops'] : n === 2 ? ['spring', 'movers', 'stairs'] : ['spring', 'movers', 'lift', 'stairs', 'crumble', 'saw'];
    const first = n === 3 ? ['lift', 'saw', 'crumble'] : [];
    const total = n === 1 ? 4 : Math.min(9, 4 + Math.floor(n / 3));
    let bag = [], last = '';
    SECTIONS.hops();
    for (let i = 0; i < total; i++) {
      if (!bag.length) bag = pool.slice().sort(() => R() - 0.5);
      let pick = first[i] || bag.pop();
      if (pick === last && bag.length) pick = bag.pop();
      SECTIONS[pick](); last = pick;
      if (since >= 6 && i < total - 1) { add(150, 80, 35, { check: true }); since = 0; }
    }
    const end = add(170, 85, 35, { last: true });
    return { n, plats, bees, saws, portal: { x: end.x + end.w / 2, y: end.y - 36 }, theme: THEMES[Math.floor((n - 1) / 5)] };
  }

  // blocky bird centred on (0,0), roughly 28×30
  function drawSkin(g, i, t, face, flap) {
    const [, body, belly, beak, extra, c] = SKINS[i];
    const r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    g.save(); g.scale(face, 1);
    r('#00000033', -15, -13, 30, 29);
    r('#ff9d1c', -9, 13, 6, 4); r('#ff9d1c', 4, 13, 6, 4);
    if (extra === 'flame') for (let k = 0; k < 4; k++) r(k % 2 ? '#ffb000' : '#ff6a00', -22 + k * 2, -8 + k * 6 + Math.sin(t * 12 + k) * 2, 9, 5);
    r(body, -14, -14, 28, 28); r('#ffffff40', -14, -14, 28, 4); r('#00000022', -14, 10, 28, 4);
    r(belly, -6, 1, 18, 13);
    r(body, -17, flap ? -7 : 0, 11, 9); r('#00000030', -17, flap ? 0 : 7, 11, 2);
    if (extra === 'panda') { r(c, -2, -11, 9, 11); r(c, 8, -11, 8, 11); r(c, -16, -19, 9, 8); r(c, 7, -19, 9, 8); }
    if (extra === 'owl') { r('#ffffff', -3, -11, 10, 11); r('#ffffff', 8, -11, 9, 11); r(c, -14, -20, 6, 7); r(c, 8, -20, 6, 7); }
    if (extra === 'frog') { r(body, -10, -21, 11, 9); r(body, 4, -21, 11, 9); r('#fff', -7, -19, 6, 5); r('#fff', 7, -19, 6, 5); r('#222', -4, -18, 3, 3); r('#222', 10, -18, 3, 3); }
    const blink = (t % 3.2) < 0.12;
    for (const ex of [1, 10]) { r('#1b1b1b', ex, blink ? -4 : -8, 4, blink ? 2 : 6); if (!blink) r('#fff', ex + 2, -8, 2, 2); }
    r('#ff7aa2aa', -3, 0, 4, 3);
    r(beak, 10, -1, 9, 5); r('#00000030', 10, 4, 7, 2);
    if (extra === 'tuft') { r(c, -3, -20, 4, 7); r(c, 2, -18, 4, 5); }
    else if (extra === 'bow') { r(c, -9, -20, 7, 7); r(c, 1, -20, 7, 7); r('#fff', -2, -18, 3, 3); }
    else if (extra === 'leaf') { r('#2c9e4b', 0, -20, 3, 7); r(c, 2, -23, 10, 5); }
    else if (extra === 'ears') { r(c, -14, -21, 9, 8); r(c, 5, -21, 9, 8); r('#ffd0dc', -11, -18, 3, 5); r('#ffd0dc', 8, -18, 3, 5); }
    else if (extra === 'bunny') { r(body, -10, -32, 7, 19); r(body, 3, -30, 7, 17); r('#ff9fc0', -8, -29, 3, 13); r('#ff9fc0', 5, -27, 3, 11); }
    else if (extra === 'cap') { r(c, -13, -19, 24, 6); r(c, 8, -15, 12, 3); }
    else if (extra === 'beanie') { r(c, -13, -20, 26, 7); r(c, -8, -23, 16, 4); r('#fff', -3, -28, 7, 6); }
    else if (extra === 'pirate') { r(c, -15, -19, 30, 6); r(c, -8, -25, 16, 7); r('#fff', -2, -23, 5, 4); r(c, 9, -10, 7, 7); r(c, -14, -12, 24, 2); }
    else if (extra === 'antenna') { r('#667', -1, -23, 3, 10); r(Math.sin(t * 6) > 0 ? c : '#ffd23f', -3, -27, 7, 6); r('#667', -14, -2, 4, 4); }
    else if (extra === 'horns') { r(c, -11, -22, 5, 9); r(c, 6, -22, 5, 9); r(c, -18, -8, 5, 5); r(c, -18, 3, 5, 5); }
    else if (extra === 'helmet') { g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(-18, -19, 38, 34); r('#7fd4ff33', -18, -19, 38, 34); r('#fff', -14, -16, 8, 3); }
    else if (extra === 'stars') { [[-10, -9], [-5, 7], [5, -18], [-12, 2]].forEach(([x, y], k) => { if (Math.sin(t * 4 + k * 2) > -0.4) r(c, x, y, 3, 3); }); }
    else if (extra === 'flame') { r(c, -6, -22, 5, 9); r('#ff7a00', 1, -26, 5, 13); r('#ffe066', 7, -19, 4, 6); }
    else if (extra === 'crown') { r('#e8a400', -10, -19, 20, 6); for (const x of [-10, -2, 6]) r('#e8a400', x, -25, 4, 7); r('#e63946', -2, -18, 4, 4); }
    g.restore();
  }

  const CSS = `
  body:has(#screen-birdie.active) #chat-bubble,body:has(#screen-birdie.active) #chat-panel{display:none}
  #screen-birdie{position:fixed;inset:0;padding:0;overflow:hidden;background:#5ab8ff;color:#fff;user-select:none;touch-action:none}
  #lb-cv{position:absolute;inset:0;width:100%;height:100%;display:block}
  #lb-ui{position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px}
  #screen-birdie button{pointer-events:auto;cursor:pointer;font-family:inherit;font-weight:900;color:#fff;border:3px solid #fff;border-radius:14px;background:#2f80ed;padding:10px 22px;font-size:16px;box-shadow:0 5px 0 rgba(0,0,0,.25)}
  #screen-birdie button:disabled{opacity:.55;cursor:default}
  .lb-logo{font-size:clamp(34px,8vw,66px);font-weight:900;line-height:1;text-shadow:0 5px 0 #b45309,0 8px 20px rgba(0,0,0,.35);color:#ffe45c}
  #screen-birdie button.lb-play{font-size:34px;padding:16px 70px;background:linear-gradient(#4be07a,#16a34a)}
  .lb-box{pointer-events:auto;background:rgba(10,20,45,.9);border-radius:20px;padding:18px;max-width:min(640px,94vw);max-height:86vh;overflow-y:auto}
  .lb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;width:min(580px,86vw);margin:12px 0}
  #screen-birdie .lb-grid button{padding:6px;font-size:11px;background:#25406e;border-color:#ffffff44}
  #screen-birdie .lb-grid button.on{border-color:#ffe45c;background:#3c68ad}
  .lb-grid canvas{display:block;margin:0 auto 2px}
  .lb-hud{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;font-weight:900;text-shadow:0 2px 5px #000}
  #screen-birdie .lb-hud button{padding:6px 14px;font-size:13px}
  .lb-pad{position:absolute;bottom:18px;left:14px;right:14px;display:none;justify-content:space-between}
  #screen-birdie .lb-pad button{width:76px;height:76px;font-size:30px;background:rgba(0,0,0,.35);margin-right:10px;padding:0}
  @media(pointer:coarse){.lb-pad{display:flex}}`;

  const BIRDIE = {
    state: 'off', keys: {}, level: 1, done: 0, skin: 0,

    open() {
      const me = document.getElementById('display-username').textContent.trim();
      if (me) postSystemMsg(me + ' JOINED LITTLE BIRDIE PLATFORMER');
      this.cleanup();
      try { this.done = clamp(Number(localStorage.getItem('pg_birdie_done')) || 0, 0, LEVELS); this.skin = clamp(Number(localStorage.getItem('pg_birdie_skin')) || 0, 0, this.done); } catch (e) {}
      showScreen('birdie');
      if (!document.getElementById('lb-css')) { const st = document.createElement('style'); st.id = 'lb-css'; st.textContent = CSS; document.head.appendChild(st); }
      document.getElementById('screen-birdie').innerHTML = '<canvas id="lb-cv"></canvas><div id="lb-ui"></div>';
      this.cv = document.getElementById('lb-cv'); this.g = this.cv.getContext('2d');
      const kd = e => {
        if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
        if (['Space', 'ArrowUp', 'KeyW'].includes(e.code) && !e.repeat) this.buffer = 0.12;
        if (e.code === 'KeyR' && this.state === 'play' && !e.repeat) this.start(this.level);
        this.keys[e.code] = true;
      };
      const ku = e => { this.keys[e.code] = false; }, blur = () => { this.keys = {}; };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); window.addEventListener('blur', blur);
      this._off = () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); };
      this.title();
      let last = performance.now();
      const loop = now => {
        const dt = Math.min(0.033, (now - last) / 1000); last = now;
        try { if (this.state === 'play') this.update(dt); this.draw(now / 1000); } catch (e) { console.error(e); }
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    },
    cleanup() { cancelAnimationFrame(this._raf); if (this._off) { this._off(); this._off = null; } this.keys = {}; this.state = 'off'; },
    quit() { this.cleanup(); showScreen('game'); },
    esc() { if (this.state === 'title') this.quit(); else this.title(); },

    _ui(html) { document.getElementById('lb-ui').innerHTML = html; },
    title() {
      this.state = 'title'; this.keys = {};
      this.lv = makeLevel(Math.min(this.done + 1, LEVELS)); this._reset();
      this._ui('<div class="lb-logo">LITTLE BIRDIE<br>PLATFORMER</div><canvas id="lb-hero" width="140" height="130"></canvas>' +
        '<button class="lb-play" onclick="BIRDIE.start()">▶ PLAY</button>' +
        '<div><button onclick="BIRDIE.skins()">🐤 SKINS ' + (this.done + 1) + '/' + SKINS.length + '</button> <button onclick="BIRDIE.levels()">🗺️ LEVELS</button> <button onclick="BIRDIE.quit()">EXIT</button></div>');
      this.hero = document.getElementById('lb-hero');
    },
    skins() {
      this.state = 'menu';
      this._ui('<div class="lb-box"><h2>SKINS</h2><div class="lb-grid">' + SKINS.map((s, i) => '<button class="' + (i === this.skin ? 'on' : '') + '" ' + (i > this.done ? 'disabled' : 'onclick="BIRDIE.wear(' + i + ')"') + '><canvas width="64" height="64" data-skin="' + i + '"></canvas>' + (i > this.done ? '🔒 Beat level ' + i : s[0]) + '</button>').join('') + '</div><button onclick="BIRDIE.title()">BACK</button></div>');
      document.querySelectorAll('[data-skin]').forEach(c => { const g = c.getContext('2d'); g.translate(30, 38); drawSkin(g, +c.dataset.skin, 1, 1, false); });
    },
    wear(i) { this.skin = i; try { localStorage.setItem('pg_birdie_skin', i); } catch (e) {} this.skins(); },
    levels() {
      this.state = 'menu';
      this._ui('<div class="lb-box"><h2>LEVELS</h2><div class="lb-grid">' + Array.from({ length: LEVELS }, (_, i) => '<button ' + (i > this.done ? 'disabled' : 'onclick="BIRDIE.start(' + (i + 1) + ')"') + '>' + (i > this.done ? '🔒 ' : i < this.done ? '✅ ' : '') + 'Level ' + (i + 1) + '<br>' + THEMES[Math.floor(i / 5)].name + '</button>').join('') + '</div><button onclick="BIRDIE.title()">BACK</button></div>');
    },

    start(n) {
      this.level = n || Math.min(this.done + 1, LEVELS);
      this.lv = makeLevel(this.level); this._reset(); this.state = 'play'; this.keys = {}; this.time = 0; this.falls = 0;
      const hold = (k, label) => '<button onpointerdown="BIRDIE.press(\'' + k + '\',true)" onpointerup="BIRDIE.press(\'' + k + '\',false)" onpointerleave="BIRDIE.press(\'' + k + '\',false)" onpointercancel="BIRDIE.press(\'' + k + '\',false)">' + label + '</button>';
      this._ui('<div class="lb-hud"><div id="lb-info"></div><button onclick="BIRDIE.title()">MENU</button></div><div class="lb-pad"><div>' + hold('ArrowLeft', '◀') + hold('ArrowRight', '▶') + '</div>' + hold('Space', '▲') + '</div>');
      if (document.activeElement) document.activeElement.blur();
    },
    press(k, on) { this.keys[k] = on; if (on && k === 'Space') this.buffer = 0.12; },
    _reset() {
      this.p = { x: W / 2 - PW / 2, y: -PH, vx: 0, vy: 0, on: this.lv.plats[0], coyote: 0, face: 1 };
      this.spawn = this.lv.plats[0]; this.cam = 0; this.buffer = 0; this.clock = 0; this.parts = []; this.camSnap = true;
    },
    _die() {
      const s = this.spawn, p = this.p;
      this._burst(p.x + PW / 2, p.y + PH / 2, SKINS[this.skin][1]);
      p.x = s.x + s.w / 2 - PW / 2; p.y = s.y - PH; p.vx = p.vy = 0; p.on = s; p.boost = false; this.falls++; this.buffer = 0; this.camSnap = true;
      this.lv.plats.forEach(q => { q.gone = 0; q.shake = 0; });
    },
    _burst(x, y, col) { for (let i = 0; i < 12; i++) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 240, t: 0.7, col }); },

    update(dt) {
      const p = this.p, k = this.keys, lv = this.lv;
      this.clock += dt; this.time += dt; this.buffer -= dt;
      for (const q of lv.plats) {
        if (q.type === 'move') { const x = q.base + Math.sin(this.clock * q.speed + q.phase) * q.amp; if (p.on === q) p.x += x - q.x; q.x = x; }
        if (q.type === 'lift') { const y = q.base - q.h * (0.5 - 0.5 * Math.cos(this.clock * q.speed + q.phase)); q.dy = y - q.y; if (p.on === q) p.y += q.dy; q.y = y; }
        if (q.shake > 0) { q.shake -= dt; if (q.shake <= 0) { q.gone = 2.5; if (p.on === q) p.on = null; } }
        else if (q.gone > 0) q.gone -= dt;
      }
      const dir = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
      p.vx += clamp(dir * RUN - p.vx, -2200 * dt, 2200 * dt); if (dir) p.face = dir;
      p.coyote = p.on ? 0.1 : p.coyote - dt;
      if (this.buffer > 0 && p.coyote > 0) { p.boost = false; p.vy = -JUMP; p.on = null; p.coyote = 0; this.buffer = 0; }
      const holding = k.Space || k.ArrowUp || k.KeyW;
      p.vy = Math.min(900, p.vy + GRAV * dt * (p.vy < -250 && !holding && !p.boost ? 2.2 : 1));
      const oldFeet = p.y + PH;
      p.x = clamp(p.x + p.vx * dt, 0, W - PW); p.y += p.vy * dt; p.on = null;
      if (p.vy >= 0) for (const q of lv.plats) {      // platforms are solid from above only
        if (q.gone > 0 || p.x + PW <= q.x + 2 || p.x >= q.x + q.w - 2) continue;
        if (oldFeet <= q.y + 1 + Math.abs(q.dy || 0) && p.y + PH >= q.y) {
          p.y = q.y - PH; p.vy = 0; p.on = q;
          if (q.type === 'crumble' && !(q.shake > 0)) q.shake = 0.55;
          if (q.check && this.spawn.y > q.y) { this.spawn = q; this._burst(q.x + q.w / 2, q.y - 20, '#ffe45c'); }
          break;
        }
      }
      const q = p.on;
      if (q && q.spring != null && p.x + PW > q.x + q.spring && p.x < q.x + q.spring + 30) { p.vy = -1080; p.on = null; p.boost = true; p.coyote = 0; q.sprung = this.clock; this._burst(p.x + PW / 2, q.y, '#ff6b81'); }
      if (q && q.spike != null && p.x + PW > q.x + q.spike + 3 && p.x < q.x + q.spike + 23) return this._die();
      for (const w of lv.saws) {
        w.x = w.floor.x + w.floor.w / 2 + Math.sin(this.clock * w.speed + w.phase) * (w.floor.w / 2 - 20);
        if (Math.hypot(p.x + PW / 2 - w.x, p.y + PH / 2 - w.y) < 25) return this._die();
      }
      for (const b of lv.bees) {
        b.x += b.dir * b.speed * dt; if (b.x < 20 || b.x > W - 20) { b.dir = -b.dir; b.x = clamp(b.x, 20, W - 20); }
        if (Math.abs(p.x + PW / 2 - b.x) < 22 && Math.abs(p.y + PH / 2 - b.y) < 20) return this._die();
      }
      if (p.y > this.spawn.y + 330) return this._die();
      for (const f of this.parts) { f.t -= dt; f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
      this.parts = this.parts.filter(f => f.t > 0);
      const info = document.getElementById('lb-info');
      if (info) info.innerHTML = 'LEVEL ' + this.level + '/' + LEVELS + ' · ' + lv.theme.name + '<br>Height ' + Math.round(clamp((p.y + PH) / (lv.portal.y + 36), 0, 1) * 100) + '% · ' + this.time.toFixed(1) + 's · Falls ' + this.falls;
      if (Math.hypot(p.x + PW / 2 - lv.portal.x, p.y + PH / 2 - lv.portal.y) < 30) this.win();
    },
    win() {
      this.state = 'won';
      const fresh = this.level > this.done;
      if (fresh) { this.done = this.level; try { localStorage.setItem('pg_birdie_done', this.done); } catch (e) {} }
      this._ui('<div class="lb-box"><h2>' + (this.level === LEVELS ? '👑 YOU BEAT ALL 20 LEVELS!' : '🌀 LEVEL ' + this.level + ' COMPLETE!') + '</h2><p>' + this.time.toFixed(1) + ' seconds · ' + this.falls + ' falls</p>' +
        (fresh ? '<p>NEW SKIN: <b>' + SKINS[this.level][0] + '</b></p><canvas id="lb-new" width="100" height="90"></canvas><br><button onclick="BIRDIE.useNew()">WEAR IT</button> ' : '') +
        (this.level < LEVELS ? '<button onclick="BIRDIE.start(' + (this.level + 1) + ')">NEXT LEVEL ▶</button> ' : '') + '<button onclick="BIRDIE.title()">MENU</button></div>');
      const c = document.getElementById('lb-new'); if (c) { const g = c.getContext('2d'); g.translate(46, 52); g.scale(1.5, 1.5); drawSkin(g, this.level, 1, 1, false); }
    },
    useNew() { this.skin = this.level; try { localStorage.setItem('pg_birdie_skin', this.skin); } catch (e) {} if (this.level < LEVELS) this.start(this.level + 1); else this.title(); },

    draw(t) {
      const cv = this.cv, g = this.g, dpr = Math.min(devicePixelRatio || 1, 2), cw = cv.clientWidth, ch = cv.clientHeight;
      if (!cw) return;
      if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
      const lv = this.lv, th = lv.theme, ti = THEMES.indexOf(th), p = this.p;
      const scale = Math.min(cw / W, ch / 640), vh = ch / scale, ox = (cw / scale - W) / 2, vw = cw / scale;
      const target = Math.min(p.y - vh * 0.55, 90 - vh);
      if (this.camSnap) { this.cam = target; this.camSnap = false; } else this.cam += (target - this.cam) * 0.12;
      const cam = this.cam;
      g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);

      // backdrop
      const sky = g.createLinearGradient(0, 0, 0, vh); sky.addColorStop(0, th.sky[0]); sky.addColorStop(1, th.sky[1]);
      g.fillStyle = sky; g.fillRect(0, 0, vw, vh);
      const R = rng(ti * 31 + 5);
      if (ti >= 2) for (let i = 0; i < 90; i++) { const x = R() * vw, y = (R() * 1400 - cam * 0.08) % vh; g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); g.fillStyle = '#fff'; g.fillRect(x, (y + vh) % vh, 2, 2); }
      g.globalAlpha = 1;
      const disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      const sx = vw * 0.8, sy = 110 - cam * 0.02;
      if (ti === 3) { disc(sx, sy, 46, '#ff9d6c'); g.strokeStyle = '#ffd9a0'; g.lineWidth = 6; g.beginPath(); g.ellipse(sx, sy, 76, 16, -0.3, 0, 7); g.stroke(); }
      else { disc(sx, sy, 62, '#ffffff22'); disc(sx, sy, 38, ti === 2 ? '#f1f5ff' : ti === 1 ? '#ffd27a' : '#fff3a0'); }
      if (ti < 3) for (let i = 0; i < 7; i++) {
        const x = (R() * (vw + 200) + t * (6 + i)) % (vw + 200) - 100, y = ((R() * 900 - cam * 0.2) % (vh + 100) + vh + 100) % (vh + 100) - 50;
        const col = ti === 0 ? '#ffffffcc' : ti === 1 ? '#ffc4a066' : '#c8d8ff33';
        for (const [dx, dy, r] of [[0, 0, 22], [24, -9, 28], [52, 2, 20]]) disc(x + dx, y + dy, r, col);
      }
      for (const [col, depth, base, amp] of [[th.far, 0.05, 0.72, 90], [th.near, 0.11, 0.86, 60]]) {
        const y0 = vh * base - (cam + vh - 90) * depth;
        g.fillStyle = col; g.beginPath(); g.moveTo(0, vh);
        for (let x = 0; x <= vw + 40; x += 40) g.lineTo(x, y0 + Math.sin(x * 0.011 + depth * 60) * amp * 0.6 + Math.sin(x * 0.029) * amp * 0.4);
        g.lineTo(vw, vh); g.fill();
      }

      g.save(); g.translate(ox, -cam);
      // platforms
      for (const q of lv.plats) {
        if (q.gone > 0 || q.y < cam - 40 || q.y > cam + vh + 40) continue;
        const x = q.x + (q.shake > 0 ? Math.sin(t * 60) * 2 : 0), h = q.type === 'ground' ? 400 : 20;
        const dirt = q.type === 'crumble' ? '#b08968' : q.type === 'move' || q.type === 'lift' ? '#6b7280' : th.dirt;
        const top = q.type === 'crumble' ? '#e6ccb2' : q.type === 'move' ? '#ffd23f' : q.type === 'lift' ? '#4ade80' : q.check && q.y < 0 ? '#ff7ac6' : th.top;
        g.fillStyle = '#00000030'; g.fillRect(x + 5, q.y + 7, q.w, Math.min(h, 20));
        g.fillStyle = dirt; g.fillRect(x, q.y, q.w, h);
        g.fillStyle = '#ffffff22'; for (let i = 8; i < q.w - 8; i += 26) g.fillRect(x + i, q.y + 12 + (i % 3), 8, 4);
        g.fillStyle = top; g.fillRect(x - 2, q.y, q.w + 4, 7);
        g.fillStyle = q.type === 'solid' || q.type === 'ground' ? th.edge : '#00000040'; for (let i = 0; i < q.w; i += 12) g.fillRect(x + i, q.y + 7, 7, 3 + (i % 5));
        g.fillStyle = '#ffffff66'; g.fillRect(x, q.y, q.w, 2);
        if (q.type === 'crumble') { g.fillStyle = '#5e4330'; for (let i = 14; i < q.w - 6; i += 30) { g.fillRect(x + i, q.y + 4, 3, 9); g.fillRect(x + i + 3, q.y + 11, 3, 8); } }
        if (q.spike != null) { g.fillStyle = '#e5e7eb'; for (let i = 0; i < 3; i++) { const sx2 = x + q.spike + i * 9; g.beginPath(); g.moveTo(sx2, q.y); g.lineTo(sx2 + 4.5, q.y - 15); g.lineTo(sx2 + 9, q.y); g.fill(); } }
        if (q.type === 'lift') { g.fillStyle = '#ffffff'; g.beginPath(); const mx = x + q.w / 2; g.moveTo(mx, q.y + 8); g.lineTo(mx + 8, q.y + 17); g.lineTo(mx - 8, q.y + 17); g.fill(); }
        if (q.spring != null) { const mx = x + q.spring, sq = this.clock - q.sprung < 0.2 ? 6 : 0; g.fillStyle = '#fff1d6'; g.fillRect(mx + 9, q.y - 10 + sq, 12, 10 - sq); g.fillStyle = '#ef4466'; g.fillRect(mx, q.y - 20 + sq, 30, 11); g.fillRect(mx + 5, q.y - 25 + sq, 20, 6); g.fillStyle = '#fff'; g.fillRect(mx + 5, q.y - 18 + sq, 5, 5); g.fillRect(mx + 19, q.y - 22 + sq, 5, 5); }
        if (q.check && q.y < 0) { const fx = x + 8, lit = this.spawn.y <= q.y; g.fillStyle = '#fff'; g.fillRect(fx, q.y - 30, 3, 30); g.fillStyle = lit ? '#4ade80' : '#cbd5e1'; g.fillRect(fx + 3, q.y - 30, 15, 10); }
      }
      // portal
      const o = lv.portal;
      g.save(); g.translate(o.x, o.y);
      disc(0, 0, 40 + Math.sin(t * 4) * 3, '#b46bff33');
      ['#7c3aed', '#c026d3', '#38bdf8', '#e0f2fe'].forEach((col, i) => { g.save(); g.rotate(t * (1.5 + i) * (i % 2 ? -1 : 1)); g.fillStyle = col; const s = 52 - i * 13; g.fillRect(-s / 2, -s / 2, s, s); g.restore(); });
      g.restore();
      // saws
      for (const w of lv.saws) {
        if (w.x == null) continue;
        g.save(); g.translate(w.x, w.y); g.rotate(t * 12); g.fillStyle = '#e5e7eb'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 8); g.fillRect(-13, -13, 26, 26); } disc(0, 0, 9, '#64748b'); disc(0, 0, 3, '#e63946'); g.restore();
      }
      // bees
      for (const b of lv.bees) {
        g.fillStyle = '#ffffffbb'; g.fillRect(b.x - 8, b.y - 17 + Math.sin(t * 30) * 2, 14, 8);
        g.fillStyle = '#ffd23f'; g.fillRect(b.x - 13, b.y - 10, 26, 20);
        g.fillStyle = '#222'; g.fillRect(b.x - 5, b.y - 10, 5, 20); g.fillRect(b.x + 4 * b.dir, b.y - 10, 4, 20); g.fillRect(b.x + 9 * b.dir - 1, b.y - 6, 3, 4);
      }
      for (const f of this.parts) { g.fillStyle = f.col; g.globalAlpha = Math.min(1, f.t * 2); g.fillRect(f.x - 3, f.y - 3, 6, 6); }
      g.globalAlpha = 1;
      if (this.state === 'play') { g.save(); g.translate(p.x + PW / 2, p.y + PH / 2 - 1); drawSkin(g, this.skin, t, p.face, !p.on && Math.sin(t * 22) > 0); g.restore(); }
      g.restore();

      if (this.state === 'title' && this.hero) { const h = this.hero.getContext('2d'); h.clearRect(0, 0, 140, 130); h.save(); h.translate(68, 76 + Math.sin(t * 3) * 6); h.scale(2.4, 2.4); drawSkin(h, this.skin, t, 1, Math.sin(t * 10) > 0); h.restore(); }
    },
    _make: makeLevel,
  };
  window.BIRDIE = BIRDIE;
})();
