/* OBBY FORT — 3D parkour course. Loaded with the page; Three.js is fetched the first time you play. */
(() => {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  const GRAVITY = 28, JUMP_V = 10, WALK = 6, SPRINT = 9, PAD_V = 17;
  const HALF = 0.32, HEIGHT = 1.78, STEP_UP = 0.35, DT = 1 / 120, KILL_Y = -9;

  // 15 skins: same hero model, different fits (optional: tone, hair, hat 'cap'|'beanie'|'none', shades:false)
  const OUTFITS = {
    street:   { label: 'Vice Street', jacket: '#1d1f24', shirt: '#f2f0ea', pants: '#34496b', shoe: '#f4f4f4', sole: '#c4412f', cap: '#b3202c', accent: '#d8a531' },
    sunset:   { label: 'Sunset Club', jacket: '#e0559a', shirt: '#1b1b22', pants: '#e8dfcc', shoe: '#16161a', sole: '#f4f4f4', cap: '#12a4a8', accent: '#e7e7ec' },
    tactical: { label: 'Fort Ops', jacket: '#4a5538', shirt: '#24271f', pants: '#2b2d31', shoe: '#5d4630', sole: '#1c1a17', cap: '#2f3626', accent: '#9aa0a6' },
    neon:     { label: 'Neon Racer', jacket: '#6a2cff', shirt: '#0e0e18', pants: '#12121c', shoe: '#18f0ff', sole: '#ff2bd1', cap: '#ff2bd1', accent: '#18f0ff', tone: '#8a5a43' },
    arctic:   { label: 'Arctic Ranger', jacket: '#e9f1f7', shirt: '#2c4a68', pants: '#3b4a5e', shoe: '#8a5a35', sole: '#e9e9e9', cap: '#2c6fb0', accent: '#cfd8e0', hat: 'beanie', tone: '#e0b08c', hair: '#6b4a2a' },
    gold:     { label: 'Gold Rush', jacket: '#caa24a', shirt: '#17140e', pants: '#1c1c20', shoe: '#17140e', sole: '#e8c46a', cap: '#17140e', accent: '#fff2b8', tone: '#6d4632' },
    ninja:    { label: 'Crimson Ninja', jacket: '#7a1020', shirt: '#101012', pants: '#15151a', shoe: '#101012', sole: '#7a1020', cap: '#101012', accent: '#c4c9d0', hat: 'none', shades: false, hair: '#0d0d10' },
    scout:    { label: 'Forest Scout', jacket: '#2f6b3a', shirt: '#e8e0c0', pants: '#6b5a3a', shoe: '#4a3320', sole: '#1e1e1e', cap: '#6b5a3a', accent: '#d8c27a', tone: '#c99370', hair: '#3a2410' },
    diver:    { label: 'Ocean Diver', jacket: '#0b7da0', shirt: '#0a1a24', pants: '#10222c', shoe: '#ffb100', sole: '#0a1a24', cap: '#ffb100', accent: '#ffffff', tone: '#a06b4a' },
    royal:    { label: 'Royal Velvet', jacket: '#4a1d6e', shirt: '#f2e6c8', pants: '#1a1a22', shoe: '#2a1a10', sole: '#d8a531', cap: '#4a1d6e', accent: '#d8a531', hat: 'none', shades: false, hair: '#2a160c', tone: '#d2a07c' },
    candy:    { label: 'Candy Pop', jacket: '#ff8fc7', shirt: '#ffffff', pants: '#8fe3ff', shoe: '#ffffff', sole: '#ff5aa5', cap: '#ffe45e', accent: '#ff5aa5', hat: 'beanie', shades: false, tone: '#e8b896', hair: '#ff6fb1' },
    nomad:    { label: 'Desert Nomad', jacket: '#b98a52', shirt: '#efe2c4', pants: '#5b4a36', shoe: '#3a2a1a', sole: '#222222', cap: '#efe2c4', accent: '#c2a24a', tone: '#a9724e' },
    midnight: { label: 'Midnight Racer', jacket: '#14161c', shirt: '#e11d2e', pants: '#14161c', shoe: '#e11d2e', sole: '#f4f4f4', cap: '#14161c', accent: '#e11d2e', tone: '#704a37' },
    volt:     { label: 'Volt Runner', jacket: '#e9e000', shirt: '#101114', pants: '#202228', shoe: '#e9e000', sole: '#101114', cap: '#101114', accent: '#ffffff', hat: 'beanie', tone: '#c58a63' },
    chrome:   { label: 'Chrome Phantom', jacket: '#c9ced6', shirt: '#2a2d33', pants: '#1b1d22', shoe: '#c9ced6', sole: '#2a2d33', cap: '#c9ced6', accent: '#7fe9ff', hat: 'none', hair: '#d9dde3', tone: '#b9825f' },
  };

  /* Four worlds. Each re-skins the materials, sky, lighting, scenery, fort and has its own course layout. */
  const THEMES = {
    city: {
      label: 'Cityscape Original', blurb: 'Neon skyline at sunset', course: 'city', best: 'pg_obby_best',
      preview: 'linear-gradient(180deg,#1c2c6b,#a2478a 55%,#ff8a50)',
      sky: { hor: [1.0, 0.5, 0.3], mid: [0.55, 0.28, 0.55], top: [0.08, 0.17, 0.42], sun: [1.0, 0.72, 0.38], dir: [-0.45, 0.32, -0.83] },
      fog: [0xe9a88a, 60, 300], hemi: [0xbfd4ff, 0x6b4a3a, 0.75], sunL: [0xffd2a1, 2.1], exposure: 1.05,
      mats: { concrete: ['#b9b3aa'], wood: ['#9a6a3e'], steel: ['#8e98a3'], hazard: ['#f2b705', '#17171a'], stone: ['#a8977d', 'rgba(40,30,20,0.45)'], red: '#d42f2f', glow: '#35e0ff', pad: '#19e3c2', flag: '#8b93a1' },
      fort: { roof: 'cone', roofMat: 'red', wall: 'stone', tower: 'stone' }, scenery: 'city',
    },
    candy: {
      label: 'Candyland', blurb: 'Sugar sky, lollipop forests', course: 'candy', best: 'pg_obby_best_candy',
      preview: 'linear-gradient(180deg,#7fd6ff,#ffc2e6 55%,#ff8fc7)',
      sky: { hor: [1.0, 0.78, 0.86], mid: [0.82, 0.62, 0.95], top: [0.36, 0.7, 1.0], sun: [1.0, 0.95, 0.7], dir: [0.4, 0.4, -0.82] },
      fog: [0xf6bfe0, 50, 280], hemi: [0xffe0f4, 0xb36a9a, 0.95], sunL: [0xfff1d6, 2.0], exposure: 1.1,
      mats: { concrete: ['#ffb6d5', 'sprinkles'], wood: ['#6a3f2a', 'wafer'], steel: ['#7fd6ff', 'candy'], hazard: ['#ff5aa5', '#ffffff'], stone: ['#c98a52', 'rgba(255,245,230,0.9)'], red: '#ff3d7a', glow: '#ff7ad9', pad: '#a6ff4d', flag: '#cdb8d6' },
      fort: { roof: 'cone', roofMat: 'red', wall: 'stone', tower: 'concrete' }, scenery: 'candy',
    },
    desert: {
      label: 'Desert', blurb: 'Ancient ruins under a blazing sun', course: 'desert', best: 'pg_obby_best_desert',
      preview: 'linear-gradient(180deg,#3d86d6,#f2c27a 60%,#d98a3d)',
      sky: { hor: [1.0, 0.82, 0.55], mid: [0.9, 0.72, 0.55], top: [0.18, 0.46, 0.85], sun: [1.0, 0.92, 0.7], dir: [0.3, 0.62, -0.72] },
      fog: [0xeccf9e, 70, 330], hemi: [0xdbe8ff, 0xb98a52, 0.8], sunL: [0xfff0c8, 2.6], exposure: 1.1,
      mats: { concrete: ['#d9b27a'], wood: ['#8a5a32'], steel: ['#b9803c'], hazard: ['#d2551c', '#241812'], stone: ['#caa978', 'rgba(70,45,20,0.5)'], red: '#b3221d', glow: '#ffb347', pad: '#3fe0b0', flag: '#bba98a' },
      fort: { roof: 'pyr', roofMat: 'gold', wall: 'stone', tower: 'stone' }, scenery: 'desert',
    },
    sea: {
      label: 'Underwater Adventure', blurb: 'Coral reefs and a sunken temple', course: 'sea', best: 'pg_obby_best_sea',
      preview: 'linear-gradient(180deg,#7fe8ff,#1796c4 50%,#05304f)',
      sky: { hor: [0.1, 0.55, 0.7], mid: [0.05, 0.42, 0.62], top: [0.35, 0.95, 1.0], sun: [0.8, 1.0, 1.0], dir: [0.1, 0.9, -0.3] },
      fog: [0x0b5f80, 8, 150], hemi: [0x8feaff, 0x0a3a50, 0.9], sunL: [0xcff8ff, 1.7], exposure: 1.05,
      mats: { concrete: ['#4f9fa0', 'coral'], wood: ['#5a4a38'], steel: ['#5f8896'], hazard: ['#f2b705', '#17171a'], stone: ['#6f9a8a', 'rgba(20,50,40,0.55)', 'moss'], red: '#ff5a7a', glow: '#3fffe0', pad: '#ffe45e', flag: '#9fc4c8' },
      fort: { roof: 'dome', roofMat: 'gold', wall: 'stone', tower: 'stone' }, scenery: 'sea',
    },
  };

  let T = null; // THREE

  const OBBY = {
    OUTFITS, THEMES, outfit: 'street', themeKey: 'city', th: THEMES.city, anim: [],
    running: false, state: 'menu',             // menu | play | won
    solids: [], spinners: [], checkpoints: [], path: [],
    p: null, input: { mx: 0, mz: 0, jump: false, sprint: false },
    keys: {}, yaw: 0, pitch: 0.34, camDist: 7.2,
    time: 0, falls: 0, cp: 0, clock: 0,
    scene: null, camera: null, renderer: null, _raf: null, _ac: null,

    /* ═════ open / close ═════ */
    open() {
      try {
        const o = localStorage.getItem('pg_obby_skin'), t = localStorage.getItem('pg_obby_theme');
        if (o && OUTFITS[o]) this.outfit = o;
        if (t && THEMES[t]) this.themeKey = t;
      } catch (e) {}
      if (!document.getElementById('obby-extra-css')) {
        const st = document.createElement('style'); st.id = 'obby-extra-css';
        st.textContent = '.obby-overlay{justify-content:flex-start}.obby-overlay>:first-child{margin-top:auto}' +
          '.obby-maps{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}' +
          '.obby-map{width:122px;height:62px;border-radius:14px;border:2px solid rgba(255,255,255,.25);color:#fff;font-weight:900;font-size:10.5px;letter-spacing:1px;cursor:pointer;display:flex;align-items:flex-end;justify-content:center;padding:8px;text-shadow:0 2px 6px #000;text-transform:uppercase}' +
          '.obby-map.active{border-color:#ffd27a;box-shadow:0 0 0 3px rgba(255,210,122,.4)}' +
          '.obby-outfits{max-width:860px}.obby-outfit{padding:8px 12px}.obby-outfit b{font-size:12px}';
        document.head.appendChild(st);
      }
      const me = document.getElementById('display-username').textContent.trim();
      if (me) postSystemMsg(me + ' JOINED OBBY FORT');
      showScreen('obby');
      this._menu('loading');
      this._loadThree().then(() => {
        if (!document.getElementById('screen-obby').classList.contains('active')) return;
        try { this._init(); } catch (e) { console.error(e); this._menu('error'); }
      }).catch(() => this._menu('error'));
    },

    _loadThree() {
      if (window.THREE) { T = window.THREE; return Promise.resolve(); }
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = THREE_URL;
        s.onload = () => { T = window.THREE; resolve(); };
        s.onerror = () => { s.remove(); reject(new Error('three.js failed to load')); };
        document.head.appendChild(s);
      });
    },

    quit() {
      this.cleanup();
      showScreen('game');
    },

    cleanup() {
      this.running = false;
      cancelAnimationFrame(this._raf);
      if (this._off) { this._off(); this._off = null; }
      if (this.scene) {
        this.scene.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
          mats.forEach(m => { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); });
        });
      }
      if (this._env) { this._env.dispose(); this._env = null; }
      if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
      this.scene = this.camera = this.renderer = this.hero = null;
      this.keys = {};
    },

    /* ═════ setup ═════ */
    _init() {
      this.cleanup();
      this.th = THEMES[this.themeKey] || THEMES.city;
      this.anim = [];
      const view = document.getElementById('obby-view');
      T.ColorManagement.legacyMode = false;
      const r = this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.setSize(view.clientWidth || innerWidth, view.clientHeight || innerHeight);
      r.outputEncoding = T.sRGBEncoding;
      r.toneMapping = T.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.05;
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFSoftShadowMap;
      view.appendChild(r.domElement);

      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(62, r.domElement.clientWidth / r.domElement.clientHeight, 0.1, 900);

      this._materials();
      this._environment();
      this._buildCourse();
      this._buildScenery();
      this.hero = this._buildHero(OUTFITS[this.outfit]);
      this.scene.add(this.hero.root);

      this._bind();
      this.reset();
      this.state = 'menu';
      this._menu('start');
      this.running = true;
      let last = performance.now(), acc = 0;
      const loop = now => {
        if (!this.running) return;
        acc += Math.min(0.1, (now - last) / 1000); last = now;
        while (acc >= DT) { this._readInput(); this.step(DT, this.input); acc -= DT; }
        this._draw();
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    },

    _bind() {
      const canvas = this.renderer.domElement;
      const typing = e => e.target && /INPUT|TEXTAREA/.test(e.target.tagName);
      const down = e => {
        if (typing(e)) return;
        const k = e.code;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
        if (k === 'Space' && !e.repeat) this.jumpPressed();
        if (k === 'KeyR' && this.state === 'play') this.respawn(true);
        this.keys[k] = true;
      };
      const up = e => { this.keys[e.code] = false; };
      let drag = null;
      const pd = e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); };
      const pm = e => {
        if (!drag) return;
        this.yaw -= (e.clientX - drag.x) * 0.006;
        this.pitch = Math.max(0.05, Math.min(1.1, this.pitch + (e.clientY - drag.y) * 0.004));
        drag = { x: e.clientX, y: e.clientY };
      };
      const pu = () => { drag = null; };
      const wheel = e => { e.preventDefault(); this.camDist = Math.max(4, Math.min(13, this.camDist + e.deltaY * 0.006)); };
      const blur = () => { this.keys = {}; };
      const resize = () => {
        const v = document.getElementById('obby-view');
        if (!this.renderer || !v.clientWidth) return;
        this.renderer.setSize(v.clientWidth, v.clientHeight);
        this.camera.aspect = v.clientWidth / v.clientHeight;
        this.camera.updateProjectionMatrix();
      };
      document.addEventListener('keydown', down); document.addEventListener('keyup', up);
      window.addEventListener('blur', blur); window.addEventListener('resize', resize);
      canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointermove', pm);
      canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu);
      canvas.addEventListener('wheel', wheel, { passive: false });
      this._off = () => {
        document.removeEventListener('keydown', down); document.removeEventListener('keyup', up);
        window.removeEventListener('blur', blur); window.removeEventListener('resize', resize);
      };
    },

    _readInput() {
      const k = this.keys;
      const f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      const s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
      if (k.KeyQ) this.yaw += 1.8 * DT;
      if (k.KeyE) this.yaw -= 1.8 * DT;
      const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      let mx = s * cos - f * sin, mz = -s * sin - f * cos;
      const len = Math.hypot(mx, mz);
      if (len > 1) { mx /= len; mz /= len; }
      this.input.mx = mx; this.input.mz = mz;
      this.input.sprint = !!(k.ShiftLeft || k.ShiftRight);
      this.input.jump = !!k.Space;
    },

    jumpPressed() { if (this.p) this.p.buffer = 0.13; },

    /* ═════ menus / HUD ═════ */
    _menu(kind) {
      const o = document.getElementById('obby-overlay');
      this._menuKind = kind;
      const best = this._best();
      if (kind === 'none') { o.classList.remove('visible'); return; }
      o.classList.add('visible');
      const quit = '<button class="btn-quit-solid" onclick="OBBY.quit()">Quit</button>';
      if (kind === 'loading') o.innerHTML = '<div class="obby-title">OBBY FORT</div><div class="obby-sub">Loading the 3D course...</div>';
      else if (kind === 'error') o.innerHTML = '<div class="obby-title">OBBY FORT</div><div class="obby-sub">The 3D game could not start. Check your internet connection and that your browser supports WebGL.</div>' + quit;
      else if (kind === 'start') {
        const th = this.th;
        o.innerHTML = '<div class="obby-title">OBBY FORT</div><div class="obby-sub">' + th.blurb + ' — parkour across the course and capture the fort.</div>' +
          '<div class="obby-label">Choose your world</div><div class="obby-maps">' +
          Object.entries(THEMES).map(([k, t]) => '<button class="obby-map' + (k === this.themeKey ? ' active' : '') + '" style="background:' + t.preview + '" onclick="OBBY.setTheme(\'' + k + '\')">' + t.label + '</button>').join('') +
          '</div><div class="obby-keys"><span><b>SPACE</b> jump</span><span><b>W A S D</b> move</span><span><b>SHIFT</b> sprint</span><span><b>Drag / Q E</b> look</span><span><b>R</b> checkpoint</span></div>' +
          (best ? '<div class="obby-sub">Your best on ' + th.label + ': ' + this._fmt(best) + '</div>' : '') +
          '<div class="lose-buttons"><button class="btn-play-again" onclick="OBBY.start()">PLAY</button><button class="btn-play-again" onclick="OBBY._menu(\'skins\')">SKINS</button>' + quit + '</div>';
      } else if (kind === 'skins') {
        o.innerHTML = '<div class="obby-title">SKINS</div><div class="obby-sub">Wearing: <b>' + OUTFITS[this.outfit].label + '</b> — pick any of the ' + Object.keys(OUTFITS).length + '</div>' +
          '<div class="obby-outfits">' +
          Object.entries(OUTFITS).map(([k, f]) => '<button class="obby-outfit' + (k === this.outfit ? ' active' : '') + '" onclick="OBBY.setOutfit(\'' + k + '\')">' +
            '<span style="background:' + f.jacket + '"></span><span style="background:' + f.pants + '"></span><span style="background:' + f.cap + '"></span><b>' + f.label + '</b></button>').join('') +
          '</div><div class="lose-buttons"><button class="btn-play-again" onclick="OBBY._menu(\'start\')">DONE</button></div>';
      } else {
        o.innerHTML = '<div class="obby-title">FORT CAPTURED!</div><div class="obby-sub">' + this.th.label + ' &middot; Time ' + this._fmt(this.time) + ' &middot; Falls ' + this.falls +
          (best ? ' &middot; Best ' + this._fmt(best) : '') + '</div><div class="lose-buttons"><button class="btn-play-again" onclick="OBBY.start()">Play Again</button><button class="btn-play-again" onclick="OBBY.toMenu()">Worlds &amp; skins</button>' + quit + '</div>';
      }
    },

    setTheme(k) {
      if (!THEMES[k] || k === this.themeKey) return;
      this.themeKey = k;
      try { localStorage.setItem('pg_obby_theme', k); } catch (e) {}
      this._menu('loading');
      setTimeout(() => { if (document.getElementById('screen-obby').classList.contains('active')) { try { this._init(); } catch (e) { console.error(e); this._menu('error'); } } }, 40);
    },

    toMenu() { this.state = 'menu'; this.reset(); this.state = 'menu'; this._menu('start'); },

    setOutfit(k) {
      this.outfit = k;
      try { localStorage.setItem('pg_obby_skin', k); } catch (e) {}
      if (!this.hero) return;
      const old = this.hero.root;
      this.scene.remove(old);
      old.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      this.hero = this._buildHero(OUTFITS[k]);
      this.scene.add(this.hero.root);
      this._menu(this._menuKind === 'skins' ? 'skins' : 'start');
    },

    start() {
      this.reset();
      this.state = 'play';
      this._menu('none');
      if (document.activeElement) document.activeElement.blur();
      this._toast('Go! Each flag you reach saves your progress.');
    },

    _best() { try { return Number(localStorage.getItem(this.th.best)) || 0; } catch (e) { return 0; } },
    _fmt(t) { return Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0'); },
    _toast(msg) {
      const el = document.getElementById('obby-toast');
      el.textContent = msg; el.classList.add('show');
      clearTimeout(this._toastT);
      this._toastT = setTimeout(() => el.classList.remove('show'), 2600);
    },

    _beep(freq, dur, type, to) {
      try {
        const ac = this._ac || (this._ac = new (window.AudioContext || window.webkitAudioContext)());
        if (ac.state === 'suspended') ac.resume();
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, ac.currentTime);
        if (to) o.frequency.exponentialRampToValueAtTime(to, ac.currentTime + dur);
        g.gain.setValueAtTime(0.09, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
        o.connect(g); g.connect(ac.destination);
        o.start(); o.stop(ac.currentTime + dur);
      } catch (e) {}
    },

    /* ═════ textures & materials ═════ */
    _tex(draw, repeat) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      draw(c.getContext('2d'), 256);
      const t = new T.CanvasTexture(c);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.encoding = T.sRGBEncoding;
      t.anisotropy = 8;
      if (repeat) t.repeat.set(repeat, repeat);
      return t;
    },

    _noise(g, s, base, spread, n) {
      g.fillStyle = base; g.fillRect(0, 0, s, s);
      for (let i = 0; i < n; i++) {
        const v = Math.random() < 0.5 ? 0 : 255;
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + Math.random() * spread + ')';
        g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 1 + Math.random() * 3);
      }
    },

    _materials() {
      const m = this.th.mats, rnd = Math.random;
      const concrete = (g, s) => {
        this._noise(g, s, m.concrete[0], 0.12, 5000);
        if (m.concrete[1] === 'sprinkles') {
          const cols = ['#ff4f9a', '#ffe45e', '#5ad2ff', '#7dff7a', '#ffffff', '#b57bff'];
          for (let i = 0; i < 150; i++) { g.save(); g.translate(rnd() * s, rnd() * s); g.rotate(rnd() * 6.28); g.fillStyle = cols[(rnd() * cols.length) | 0]; g.fillRect(-5, -1.6, 10, 3.2); g.restore(); }
        } else if (m.concrete[1] === 'coral') {
          for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '255,120,150' : '30,70,80') + ',' + (0.1 + rnd() * 0.22) + ')'; g.beginPath(); g.arc(rnd() * s, rnd() * s, 3 + rnd() * 14, 0, 6.28); g.fill(); }
        }
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; g.strokeRect(1, 1, s - 2, s - 2);
      };
      const wood = (g, s) => {
        this._noise(g, s, m.wood[0], 0.1, 2500);
        if (m.wood[1] === 'wafer') {
          g.fillStyle = 'rgba(30,12,4,0.55)';
          for (let i = 0; i <= s; i += 32) { g.fillRect(i, 0, 3, s); g.fillRect(0, i, s, 3); }
          return;
        }
        for (let y = 0; y < s; y += 42) {
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, s, 3);
          for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(60,30,10,0.22)'; g.fillRect(rnd() * s, y + 6 + rnd() * 30, 40 + rnd() * 90, 1.5); }
        }
      };
      const steel = (g, s) => {
        this._noise(g, s, m.steel[0], 0.08, 2500);
        if (m.steel[1] === 'candy') {
          g.fillStyle = 'rgba(255,255,255,0.7)';
          for (let x = -s; x < s * 2; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 20, 0); g.lineTo(x + 20 - s, s); g.lineTo(x - s, s); g.fill(); }
          return;
        }
        g.fillStyle = 'rgba(255,255,255,0.18)';
        for (let y = 16; y < s; y += 32) for (let x = (y / 32) % 2 ? 16 : 32; x < s; x += 32) g.fillRect(x - 7, y - 2, 14, 4);
      };
      const hazard = (g, s) => {
        g.fillStyle = m.hazard[0]; g.fillRect(0, 0, s, s); g.fillStyle = m.hazard[1];
        for (let x = -s; x < s * 2; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 32 - s, s); g.lineTo(x - s, s); g.fill(); }
      };
      const stone = (g, s) => {
        this._noise(g, s, m.stone[0], 0.16, 5000);
        g.fillStyle = m.stone[1];
        for (let row = 0; row < 8; row++) {
          g.fillRect(0, row * 32, s, 3);
          for (let x = (row % 2) * 32; x < s; x += 64) g.fillRect(x, row * 32, 3, 32);
        }
        if (m.stone[2] === 'moss') for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(60,160,90,' + (0.12 + rnd() * 0.22) + ')'; g.beginPath(); g.arc(rnd() * s, rnd() * s, 4 + rnd() * 16, 0, 6.28); g.fill(); }
      };
      const std = (o) => new T.MeshStandardMaterial(o);
      const candy = m.steel[1] === 'candy';
      this.M = {
        concrete: std({ map: this._tex(concrete), roughness: m.concrete[1] === 'sprinkles' ? 0.5 : 0.9 }),
        wood: std({ map: this._tex(wood), roughness: 0.75 }),
        steel: std({ map: this._tex(steel), roughness: candy ? 0.15 : 0.38, metalness: candy ? 0.05 : 0.75 }),
        hazard: std({ map: this._tex(hazard), roughness: 0.55 }),
        stone: std({ map: this._tex(stone), roughness: 0.95 }),
        red: std({ color: m.red, roughness: 0.35, metalness: 0.4 }),
        gold: std({ color: '#e8b84a', roughness: 0.25, metalness: 1 }),
        pad: std({ color: m.pad, emissive: m.pad, emissiveIntensity: 0.55, roughness: 0.4 }),
        glow: std({ color: '#ffffff', emissive: m.glow, emissiveIntensity: 1.2 }),
      };
    },

    _environment() {
      const th = this.th, S = th.sky;
      const sunDir = new T.Vector3(S.dir[0], S.dir[1], S.dir[2]).normalize();
      const v3 = a => new T.Vector3(a[0], a[1], a[2]);
      const skyMat = new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false, fog: false,
        uniforms: { sun: { value: sunDir }, cHor: { value: v3(S.hor) }, cMid: { value: v3(S.mid) }, cTop: { value: v3(S.top) }, cSun: { value: v3(S.sun) } },
        vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `varying vec3 d; uniform vec3 sun, cHor, cMid, cTop, cSun;
          void main(){
            float h = clamp(d.y, 0.0, 1.0);
            vec3 col = mix(cHor, cMid, smoothstep(0.0,0.22,h));
            col = mix(col, cTop, smoothstep(0.18,0.75,h));
            float s = max(dot(d, sun), 0.0);
            col += cSun * (pow(s, 900.0) * 6.0 + pow(s, 14.0) * 0.45);
            gl_FragColor = vec4(col, 1.0);
          }`,
      });
      const sky = new T.Mesh(new T.SphereGeometry(500, 32, 16), skyMat);
      this.sky = sky;
      // reflections for metal, shoes and glasses come from the sky itself
      const pm = new T.PMREMGenerator(this.renderer);
      const tmp = new T.Scene(); tmp.add(sky);
      this._env = pm.fromScene(tmp, 0, 1, 900);
      pm.dispose();
      this.scene.environment = this._env.texture;
      this.scene.add(sky);
      this.scene.fog = new T.Fog(th.fog[0], th.fog[1], th.fog[2]);
      this.renderer.toneMappingExposure = th.exposure;

      this.scene.add(new T.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]));
      const sun = this.sun = new T.DirectionalLight(th.sunL[0], th.sunL[1]);
      this.sunOffset = new T.Vector3(sunDir.x * 40, 20 + sunDir.y * 28, sunDir.z * 18);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 });
      sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
      this.scene.add(sun, sun.target);
    },

    /* ═════ course ═════ */
    _boxGeo(w, h, d) {
      // scale UVs so textures keep a constant real-world size on every box
      const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
        const i = f * 4 + v;
        uv.setXY(i, uv.getX(i) * dims[f][0] / 3, uv.getY(i) * dims[f][1] / 3);
      }
      return g;
    },

    // a solid box whose TOP face is at y
    _solid(x, y, z, w, h, d, mat, extra) {
      const mesh = new T.Mesh(this._boxGeo(w, h, d), mat);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.set(x, y - h / 2, z);
      this.scene.add(mesh);
      const s = Object.assign({ x, y, z, w, h, d, mesh, on: true, dx: 0, dy: 0, dz: 0, bx: x, by: y, bz: z }, extra || {});
      this.solids.push(s);
      return s;
    },

    _buildCourse() {
      this.solids = []; this.spinners = []; this.checkpoints = []; this.path = []; this.flags = []; this.pads = [];
      const M = this.M;
      let cur = { x: 0, y: 0, z: 4 };           // centre-x, top height and far edge of the last platform
      const plat = (o) => {
        const w = o.w || 3, d = o.d || 3, h = o.h || 0.7;
        const x = cur.x + (o.dx || 0), y = cur.y + (o.dy || 0), z = cur.z - (o.gap || 0) - d / 2;
        const s = this._solid(x, y, z, w, h, d, o.mat || M.concrete, o.extra);
        cur = { x, y, z: z - d / 2 };
        this.path.push(s);
        if (!o.noTrim) this._trim(s);
        return s;
      };
      const checkpoint = (gap, dx, dy, warn) => {
        const s = plat({ gap, dx, dy, w: 6, d: 6, h: 1, mat: M.stone });
        s.cp = this.checkpoints.length;
        this.checkpoints.push(s);
        this._flag(s.x - 2.5, s.y, s.z - 2.4, s.cp);
        if (warn) { s.warn = true; this._sign(s.x + 2.3, s.y, s.z - 2.2, 'TRICKY!'); }
        return s;
      };
      const P = { plat, checkpoint, M, setY: y => { cur.y = y; } };
      const yard = this['_course_' + this.th.course](P);
      this._buildFort(yard);
      this.killY = Math.min.apply(null, this.solids.map(q => q.by)) - 9;     // courses may descend, so the void sits below the lowest platform
    },

    // the original course
    _course_city({ plat, checkpoint, M, setY }) {
      checkpoint(0, 0, 0);
      // 1: warm up
      plat({ gap: 2, w: 4 });
      plat({ gap: 2.4, w: 4, dy: 0.5, mat: M.wood });
      plat({ gap: 2.7, w: 3.5, dy: 0.5 });
      plat({ gap: 3, w: 3.5, dy: 0.4, mat: M.wood });
      // 2: stepping stones
      [2.2, -4.4, 4.4, -4.4, 4.4, -2.2].forEach((dx, i) => plat({ gap: 1.7, dx, dy: 0.3, w: 2.2, d: 2.2, h: 3 + i * 0.4, mat: M.stone }));
      checkpoint(2, 0, 0.3);
      // 3: balance beams
      plat({ gap: 1.4, w: 0.9, d: 9, h: 0.4, mat: M.steel, noTrim: true });
      plat({ gap: 1.8, dx: 2, dy: 0.4, w: 0.7, d: 8, h: 0.4, mat: M.wood, noTrim: true });
      plat({ gap: 1.8, dx: -2, dy: 0.4, w: 0.6, d: 7, h: 0.4, mat: M.steel, noTrim: true });
      checkpoint(1.8, 0, 0.3);
      // 4: moving platforms + lift
      [0, 1, 2].forEach(i => plat({ gap: 2.2, w: 3.2, d: 3.2, h: 0.5, mat: M.steel, extra: { move: { axis: 'x', amp: 3, speed: 0.95 + i * 0.18, phase: i * 2.1 } } }));
      plat({ gap: 2, w: 3.5, d: 3.5, mat: M.concrete });
      const lift = plat({ gap: 1.2, w: 3.2, d: 3.2, h: 0.5, mat: M.hazard, extra: { move: { axis: 'y', amp: 2.5, speed: 0.8, phase: -Math.PI / 2, offset: 2.5 } } });
      setY(lift.by + 5);
      checkpoint(1.6, 0, 0);
      // 5: spinning bars
      const arena = plat({ gap: 1.8, w: 8, d: 20, h: 0.8, mat: M.wood });
      this._spinner(arena.x, arena.y, arena.z + 4.5, 3.8, 1.5);
      this._spinner(arena.x, arena.y, arena.z - 4.5, 3.8, -1.9);
      checkpoint(2.2, 0, 0);
      // 6: crumbling tiles
      [1.5, -3, 3, -3, 3, -1.5].forEach(dx => plat({ gap: 1.6, dx, dy: 0.25, w: 2.6, d: 2.6, h: 0.35, mat: M.hazard, noTrim: true, extra: { crumble: { t: 0, state: 'idle' } } }));
      checkpoint(1.9, 0, 0.2);
      // 7: launch pad up to the roof
      const base = plat({ gap: 1.8, w: 5, d: 5, mat: M.steel });
      this.padRef = this._solid(base.x, base.y + 0.18, base.z - 0.9, 2.4, 0.18, 2.4, M.pad, { pad: true }); this.pads.push(this.padRef);
      plat({ gap: 2.6, w: 5, d: 5, dy: 4.2, mat: M.concrete });
      checkpoint(2.5, 0, 0, true);
      // 8: sprint gaps (hold SHIFT)
      plat({ gap: 4.6, w: 4, d: 5, mat: M.hazard, extra: { sprint: true } });
      plat({ gap: 4.4, w: 4.4, d: 5, mat: M.hazard, extra: { sprint: true } });
      // 9: ledge climb
      [1.8, -3.6, 3.6, -3.6, 1.8].forEach(dx => plat({ gap: 1.2, dx, dy: 1.15, w: 2.8, d: 2.2, h: 0.5, mat: M.stone }));
      checkpoint(1.5, 0, 1);
      // the bridge and the fort
      plat({ gap: 2.5, w: 2.4, d: 4, mat: M.wood });
      plat({ gap: 2.5, w: 2.4, d: 4, dy: 0.4, mat: M.wood });
      return plat({ gap: 2.4, w: 20, d: 22, h: 6, mat: M.stone, noTrim: true });
    },

    // helper shared by the courses with launch pads: pad base + pad + the landing platform
    _padStage(plat, M, up, landW) {
      const base = plat({ gap: 1.8, w: 5, d: 5, mat: M.steel });
      const pad = this._solid(base.x, base.y + 0.18, base.z - 0.9, 2.4, 0.18, 2.4, M.pad, { pad: true });
      (this.pads = this.pads || []).push(pad); this.padRef = pad;
      return plat({ gap: 2.6, w: landW || 5, d: landW || 5, dy: up, mat: M.concrete });
    },

    // CANDYLAND "Sugar Rush": sliding sweets, a double launch-pad ladder to the sky, three canes, high lollipops
    _course_candy({ plat, checkpoint, M, setY }) {
      checkpoint(0, 0, 0);
      // sliding sweets: a conveyor of moving candy, faster each time
      [0, 1, 2].forEach(i => plat({ gap: 2.2, w: 3.4, d: 3.4, h: 0.5, mat: i % 2 ? M.steel : M.wood, extra: { move: { axis: 'x', amp: 3.2, speed: 0.9 + i * 0.2, phase: i * 1.9 } } }));
      plat({ gap: 2, w: 3.6, d: 3.6, mat: M.concrete });
      [3, 4, 5].forEach(i => plat({ gap: 2.2, w: 3.2, d: 3.2, h: 0.5, mat: i % 2 ? M.steel : M.wood, extra: { move: { axis: 'x', amp: 3.4, speed: 0.9 + i * 0.2, phase: i * 1.4 } } }));
      checkpoint(2.2, 0, 0);
      // double launch pad ladder up to the cotton-candy sky
      this._padStage(plat, M, 4.2);
      this._padStage(plat, M, 4.2);
      checkpoint(2.2, 0, 0);
      // candy-cane gauntlet: three spinning canes
      const arena = plat({ gap: 1.8, w: 8, d: 32, h: 0.8, mat: M.wood });
      this._spinner(arena.x, arena.y, arena.z + 10, 3.8, 1.3);
      this._spinner(arena.x, arena.y, arena.z, 3.8, -1.6);
      this._spinner(arena.x, arena.y, arena.z - 10, 3.8, 1.9);
      checkpoint(2.2, 0, 0);
      // cookie crumbles
      [1.5, -3, 3, -3, 3, -3, 1.5].forEach(dx => plat({ gap: 1.6, dx, dy: 0.2, w: 2.6, d: 2.6, h: 0.35, mat: M.stone, noTrim: true, extra: { crumble: { t: 0, state: 'idle' } } }));
      checkpoint(1.9, 0, 0.2);
      // tall lollipop stones, zig-zag
      [2.4, -4.8, 4.8, -4.8, 4.8, -4.8, 2.4].forEach((dx, i) => plat({ gap: 1.6, dx, dy: 0.3, w: 2.2, d: 2.2, h: 4 + i * 0.3, mat: i % 2 ? M.steel : M.stone }));
      checkpoint(2, 0, 0.3, true);
      plat({ gap: 4.6, w: 4, d: 5, mat: M.hazard, extra: { sprint: true } });
      plat({ gap: 4.4, w: 4.4, d: 5, mat: M.hazard, extra: { sprint: true } });
      [1.8, -3.6, 3.6, -3.6, 3.6, -1.8].forEach(dx => plat({ gap: 1.2, dx, dy: 1.15, w: 2.8, d: 2.2, h: 0.5, mat: M.steel }));
      checkpoint(1.5, 0, 1);
      plat({ gap: 2.5, w: 2.4, d: 4, mat: M.wood });
      plat({ gap: 2.5, w: 2.4, d: 4, dy: 0.4, mat: M.wood });
      return plat({ gap: 2.4, w: 20, d: 22, h: 6, mat: M.stone, noTrim: true });
    },

    // DESERT "Temple Run": no launch pads, all footwork — pillar fields, tightropes, two blade halls, long sprints, a steep pyramid
    _course_desert({ plat, checkpoint, M, setY }) {
      checkpoint(0, 0, 0);
      plat({ gap: 2.4, w: 5, d: 5, dy: 0.3 });
      plat({ gap: 3, w: 4.5, d: 4.5, dy: 0.4, mat: M.stone });
      // ancient pillar field, rising
      [2.4, -4.8, 4.8, -4.8, 4.8, -4.8, 4.8, -2.4].forEach((dx, i) => plat({ gap: 1.8, dx, dy: 0.45, w: 2.4, d: 2.4, h: 4 + i * 0.5, mat: M.stone }));
      checkpoint(2, 0, 0.3);
      // tightropes over the pit
      plat({ gap: 1.4, w: 0.7, d: 11, h: 0.3, mat: M.wood, noTrim: true });
      plat({ gap: 1.8, dx: 2.4, dy: 0.3, w: 0.65, d: 10, h: 0.3, mat: M.wood, noTrim: true });
      plat({ gap: 1.8, dx: -2.4, dy: 0.3, w: 0.6, d: 10, h: 0.3, mat: M.steel, noTrim: true });
      plat({ gap: 1.8, dx: 2.4, dy: 0.3, w: 0.6, d: 9, h: 0.3, mat: M.wood, noTrim: true });
      checkpoint(1.8, 0, 0.3);
      // first blade hall
      const a1 = plat({ gap: 1.8, w: 8, d: 20, h: 0.8, mat: M.wood });
      this._spinner(a1.x, a1.y, a1.z + 4.5, 3.8, 1.5);
      this._spinner(a1.x, a1.y, a1.z - 4.5, 3.8, -1.9);
      checkpoint(2.2, 0, 0);
      // long crumbling sand bridge
      [1.5, -2.8, 2.8, -2.8, 2.8, -2.8, 2.8, -2.8, 2.8, -1.5].forEach(dx => plat({ gap: 1.6, dx, dy: 0.1, w: 2.4, d: 2.4, h: 0.35, mat: M.concrete, noTrim: true, extra: { crumble: { t: 0, state: 'idle' } } }));
      checkpoint(1.9, 0, 0.2);
      // two sand elevators
      const l1 = plat({ gap: 1.2, w: 3.2, d: 3.2, h: 0.5, mat: M.hazard, extra: { move: { axis: 'y', amp: 2.5, speed: 0.8, phase: -Math.PI / 2, offset: 2.5 } } });
      setY(l1.by + 5);
      plat({ gap: 1.6, w: 4, d: 4, mat: M.stone });
      const l2 = plat({ gap: 1.2, w: 3.2, d: 3.2, h: 0.5, mat: M.hazard, extra: { move: { axis: 'y', amp: 2.5, speed: 0.7, phase: -Math.PI / 2, offset: 2.5 } } });
      setY(l2.by + 5);
      checkpoint(1.6, 0, 0);
      // second blade hall: faster
      const a2 = plat({ gap: 1.8, w: 8, d: 20, h: 0.8, mat: M.wood });
      this._spinner(a2.x, a2.y, a2.z + 4.5, 3.8, -1.5);
      this._spinner(a2.x, a2.y, a2.z - 4.5, 3.8, 1.9);
      checkpoint(2.2, 0, 0, true);
      // three long sprint jumps
      plat({ gap: 4.6, w: 4, d: 5, mat: M.hazard, extra: { sprint: true } });
      plat({ gap: 4.4, w: 4.4, d: 5, mat: M.hazard, extra: { sprint: true } });
      plat({ gap: 4.6, w: 4.4, d: 5, mat: M.hazard, extra: { sprint: true } });
      // steep pyramid
      [1.2, -2.4, 2.4, -2.4, 2.4, -2.4, 2.4, -1.2].forEach(dx => plat({ gap: 1.1, dx, dy: 1.2, w: 3, d: 2.4, h: 0.6, mat: M.stone }));
      checkpoint(1.5, 0, 1);
      plat({ gap: 2.5, w: 2.4, d: 4, mat: M.wood });
      plat({ gap: 2.5, w: 2.4, d: 4, dy: 0.4, mat: M.wood });
      return plat({ gap: 2.4, w: 20, d: 22, h: 6, mat: M.stone, noTrim: true });
    },

    // UNDERWATER "Deep Dive": sink down the reef, drift through the deep, then rise back up to the temple
    _course_sea({ plat, checkpoint, M, setY }) {
      checkpoint(0, 0, 0);
      // down the reef staircase
      [0, 1, 2, 3, 4, 5].forEach(i => plat({ gap: 2.4 + (i % 2) * 0.4, dx: (i % 2 ? 1.6 : -1.6) * (i ? 1 : 0), dy: -1.5, w: 3.4 - i * 0.1, d: 3.4, mat: i % 2 ? M.stone : M.concrete }));
      checkpoint(2, 0, -1);
      // jellyfish bounce: drifting platforms
      [0, 1, 2].forEach(i => plat({ gap: 2.2, w: 3.2, d: 3.2, h: 0.5, mat: M.steel, extra: { move: { axis: 'x', amp: 3.2, speed: 1.1 + i * 0.22, phase: i * 2.3 } } }));
      plat({ gap: 2, w: 3.5, d: 3.5, mat: M.stone });
      checkpoint(1.8, 0, 0.2);
      // rusty pipes
      plat({ gap: 1.4, w: 0.9, d: 9, h: 0.4, mat: M.steel, noTrim: true });
      plat({ gap: 1.8, dx: 2.2, dy: 0.4, w: 0.7, d: 8, h: 0.4, mat: M.steel, noTrim: true });
      plat({ gap: 1.8, dx: -2.2, dy: 0.4, w: 0.6, d: 7, h: 0.4, mat: M.wood, noTrim: true });
      plat({ gap: 1.8, dx: 2.2, dy: 0.4, w: 0.6, d: 7, h: 0.4, mat: M.steel, noTrim: true });
      checkpoint(1.8, 0, 0.3);
      // sea-urchin pit: three spinners
      const arena = plat({ gap: 1.8, w: 8, d: 32, h: 0.8, mat: M.stone });
      this._spinner(arena.x, arena.y, arena.z + 10, 3.6, 1.2);
      this._spinner(arena.x, arena.y, arena.z, 3.6, -1.4);
      this._spinner(arena.x, arena.y, arena.z - 10, 3.6, 1.6);
      checkpoint(2.2, 0, 0);
      // rotting shipwreck planks
      [1.5, -3, 3, -3, 3, -3, 1.5].forEach(dx => plat({ gap: 1.6, dx, dy: 0.25, w: 2.6, d: 2.6, h: 0.35, mat: M.wood, noTrim: true, extra: { crumble: { t: 0, state: 'idle' } } }));
      checkpoint(1.9, 0, 0.2);
      // bubble elevators back up
      const lift = plat({ gap: 1.4, w: 3.2, d: 3.2, h: 0.5, mat: M.hazard, extra: { move: { axis: 'y', amp: 2.2, speed: 0.9, phase: -Math.PI / 2, offset: 2.2 } } });
      setY(lift.by + 4.4);
      plat({ gap: 1.5, w: 4, d: 4, mat: M.concrete });
      const lift2 = plat({ gap: 1.4, w: 3.2, d: 3.2, h: 0.5, mat: M.hazard, extra: { move: { axis: 'y', amp: 2.2, speed: 0.75, phase: -Math.PI / 2, offset: 2.2 } } });
      setY(lift2.by + 4.4);
      checkpoint(1.6, 0, 0);
      this._padStage(plat, M, 4.2);
      checkpoint(2.5, 0, 0, true);
      plat({ gap: 4.6, w: 4, d: 5, mat: M.hazard, extra: { sprint: true } });
      plat({ gap: 4.4, w: 4.4, d: 5, mat: M.hazard, extra: { sprint: true } });
      [1.8, -3.6, 3.6, -3.6, 1.8].forEach(dx => plat({ gap: 1.2, dx, dy: 1.15, w: 2.8, d: 2.2, h: 0.5, mat: M.stone }));
      checkpoint(1.5, 0, 1);
      plat({ gap: 2.5, w: 2.4, d: 4, mat: M.wood });
      plat({ gap: 2.5, w: 2.4, d: 4, dy: 0.4, mat: M.wood });
      return plat({ gap: 2.4, w: 20, d: 22, h: 6, mat: M.stone, noTrim: true });
    },

    // big warning sign on posts: hazard-striped board with glowing lettering
    _sign(x, y, z, text) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = '#16120a'; g.fillRect(0, 0, 1024, 512);
      g.fillStyle = '#ffc400';
      for (let i = -8; i < 24; i++) { g.save(); g.translate(i * 70, 0); g.transform(1, 0, -0.9, 1, 0, 0); g.fillRect(0, 0, 34, 60); g.fillRect(0, 452, 34, 60); g.restore(); }
      g.fillStyle = '#ffc400'; g.fillRect(24, 64, 976, 384);
      g.fillStyle = '#16120a'; g.fillRect(40, 80, 944, 352);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 210px "Arial Black", Impact, sans-serif';
      g.shadowColor = '#ff9d00'; g.shadowBlur = 40; g.fillStyle = '#ffd23f';
      g.fillText(text, 512, 232);
      g.shadowBlur = 0; g.font = '800 54px Arial'; g.fillStyle = '#ff5a3c';
      g.fillText('⚠  SPRINT GAPS AHEAD  ⚠', 512, 376);
      const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
      const grp = new T.Group();
      const postM = this.M.steel;
      for (const px of [-1.35, 1.35]) { const p = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 2.4, 10), postM); p.position.set(px, 1.2, 0); p.castShadow = true; grp.add(p); }
      const board = new T.Mesh(new T.BoxGeometry(3.2, 1.6, 0.12), new T.MeshStandardMaterial({ color: '#2a2418', roughness: 0.6 }));
      board.position.y = 2.1; board.castShadow = true; grp.add(board);
      const face = new T.Mesh(new T.PlaneGeometry(3.1, 1.55), new T.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.5 }));
      face.position.set(0, 2.1, 0.07); grp.add(face);
      grp.position.set(x, y, z); grp.rotation.y = -0.18;
      this.scene.add(grp);
      return grp;
    },

    _trim(s) {
      const t = new T.Mesh(new T.BoxGeometry(s.w + 0.04, 0.09, 0.09), this.M.glow);
      t.position.set(0, s.h / 2 - 0.08, s.d / 2 + 0.02);
      s.mesh.add(t);
    },

    _flag(x, y, z, idx) {
      const g = new T.Group();
      const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.6, 10), this.M.steel);
      pole.position.y = 1.3;
      const cloth = new T.Mesh(new T.PlaneGeometry(1.2, 0.7, 12, 1), new T.MeshStandardMaterial({ color: '#8b93a1', side: T.DoubleSide, roughness: 0.8 }));
      cloth.position.set(0.62, 2.2, 0);
      pole.castShadow = cloth.castShadow = true;
      g.add(pole, cloth); g.position.set(x, y, z);
      this.scene.add(g);
      this.flags[idx] = cloth;
    },

    _spinner(x, y, z, len, speed) {
      const g = new T.Group(); g.position.set(x, y, z);
      const hub = new T.Mesh(new T.CylinderGeometry(0.45, 0.55, 1.1, 20), this.M.steel);
      hub.position.y = 0.55;
      const bar = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, len * 2, 16), this.M.red);
      bar.rotation.z = Math.PI / 2; bar.position.y = 0.6;
      hub.castShadow = bar.castShadow = true;
      g.add(hub, bar);
      this.scene.add(g);
      this.spinners.push({ x, y, z, len, speed, a: 0, g });
    },

    _buildFort(yard) {
      const M = this.M, y = yard.y, cx = yard.x, cz = yard.z, F = this.th.fort;
      const wallM = M[F.wall], towerM = M[F.tower], roofM = M[F.roofMat];
      const near = cz + 11, far = cz - 11;
      const wall = (x, z, w, d, h) => {
        this._solid(x, y + h, z, w, h, d, wallM);
        const along = w > d, n = Math.floor((along ? w : d) / 1.6);
        for (let i = 0; i < n; i++) {
          const off = -((along ? w : d) / 2) + 0.8 + i * 1.6;
          const m = new T.Mesh(this._boxGeo(0.8, 0.7, 0.8), wallM);
          m.position.set(x + (along ? off : 0), y + h + 0.35, z + (along ? 0 : off));
          m.castShadow = true; this.scene.add(m);
        }
      };
      wall(cx - 9.4, cz, 1.2, 22, 4); wall(cx + 9.4, cz, 1.2, 22, 4); wall(cx, far + 0.6, 17.6, 1.2, 5);
      wall(cx - 5.9, near - 0.6, 5.8, 1.2, 4); wall(cx + 5.9, near - 0.6, 5.8, 1.2, 4);
      const arch = new T.Mesh(this._boxGeo(6.2, 1.2, 1.3), wallM);
      arch.position.set(cx, y + 4.4, near - 0.6); arch.castShadow = true; this.scene.add(arch);
      [[-9.4, near - 0.6], [9.4, near - 0.6], [-9.4, far + 0.6], [9.4, far + 0.6]].forEach(([dx, z]) => {
        const tower = new T.Mesh(new T.CylinderGeometry(1.7, 1.95, 8, 20), towerM);
        tower.position.set(cx + dx, y + 4, z);
        let roof;
        if (F.roof === 'pyr') { roof = new T.Mesh(new T.ConeGeometry(2.7, 3.4, 4), roofM); roof.rotation.y = Math.PI / 4; roof.position.set(cx + dx, y + 9.7, z); }
        else if (F.roof === 'dome') { roof = new T.Mesh(new T.SphereGeometry(2.2, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), roofM); roof.scale.y = 1.25; roof.position.set(cx + dx, y + 8, z); }
        else { roof = new T.Mesh(new T.ConeGeometry(2.3, 2.8, 20), roofM); roof.position.set(cx + dx, y + 9.4, z); }
        tower.castShadow = roof.castShadow = true;
        this.scene.add(tower, roof);
        if (this.th.scenery === 'candy') { const cherry = new T.Mesh(new T.SphereGeometry(0.5, 16, 12), new T.MeshStandardMaterial({ color: '#d4122e', roughness: 0.25 })); cherry.position.set(cx + dx, y + 11.1, z); this.scene.add(cherry); }
      });
      // the flag you are here to capture
      const dais = this._solid(cx, y + 0.3, cz - 5, 4, 0.3, 4, wallM);
      const pole = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 6, 12), M.gold);
      pole.position.set(cx, y + 3.3, cz - 5);
      const cloth = new T.Mesh(new T.PlaneGeometry(2.6, 1.5, 16, 1), new T.MeshStandardMaterial({ color: '#ffb21e', emissive: '#7a4a00', side: T.DoubleSide }));
      cloth.position.set(cx + 1.35, y + 5.4, cz - 5);
      pole.castShadow = cloth.castShadow = true;
      this.scene.add(pole, cloth);
      this.goal = { x: cx, y: dais.y, z: cz - 5 };
      this.goalFlag = cloth;
    },

    /* ═════ scenery ═════ */
    _rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; },
    _std(color, o) { return new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.7 }, o || {})); },
    _add(geo, mat, x, y, z, parent, shadow) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (shadow) m.castShadow = true; (parent || this.scene).add(m); return m; },
    _floor(fn, y, rough, metal, repeat) {
      const tex = this._tex(fn, repeat || 60);
      const m = new T.Mesh(new T.PlaneGeometry(1200, 1200), new T.MeshStandardMaterial({ map: tex, roughness: rough, metalness: metal || 0 }));
      m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; this.scene.add(m);
      return tex;
    },
    // drifting particles around the player (bubbles, sugar sparkle, dust)
    _motes(color, size, count, vy, opacity) {
      const pos = new Float32Array(count * 3), R = 26;
      for (let i = 0; i < count; i++) { pos[i * 3] = (Math.random() - 0.5) * R * 2; pos[i * 3 + 1] = (Math.random() - 0.5) * R; pos[i * 3 + 2] = (Math.random() - 0.5) * R * 2; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
      const pts = new T.Points(g, new T.PointsMaterial({ color, size, transparent: true, opacity: opacity || 0.7, depthWrite: false, sizeAttenuation: true }));
      pts.frustumCulled = false; this.scene.add(pts);
      this.anim.push((t, dt) => {
        const p = this.p; if (!p) return;
        const a = g.attributes.position;
        for (let i = 0; i < count; i++) {
          let x = a.getX(i), y = a.getY(i) + vy * dt, z = a.getZ(i);
          if (y > p.y + R / 2) y -= R; else if (y < p.y - R / 2) y += R;
          if (Math.abs(x - p.x) > R) x += (x < p.x ? 1 : -1) * R * 2;
          if (Math.abs(z - p.z) > R) z += (z < p.z ? 1 : -1) * R * 2;
          a.setXYZ(i, x + Math.sin(t + i) * 0.003, y, z);
        }
        a.needsUpdate = true;
      });
      this.scene.userData.motesInit = true;
    },

    _buildScenery() {
      this.anim = []; this.water = null;
      const fn = this['_scene_' + this.th.scenery];
      fn.call(this);
      // seed particles near the start
      if (this.scene.userData.motesInit) this.anim.forEach(f => f(0, 0));
    },

    _palms(cx, cy, cz) {
      const trunk = new T.MeshStandardMaterial({ color: '#7a5a3a', roughness: 1 });
      const leaf = new T.MeshStandardMaterial({ color: '#2f7d45', roughness: 0.8, side: T.DoubleSide });
      [[-6.5, 7], [6.5, 7], [-6.5, -1], [6.5, -1]].forEach(([dx, dz]) => {
        const g = new T.Group();
        const t = new T.Mesh(new T.CylinderGeometry(0.16, 0.3, 4.4, 9), trunk);
        t.position.y = 2.2; t.castShadow = true; g.add(t);
        for (let i = 0; i < 8; i++) {
          const geo = new T.PlaneGeometry(0.75, 2.6, 1, 6), pos = geo.attributes.position;
          for (let v = 0; v < pos.count; v++) {
            const along = (pos.getY(v) + 1.3) / 2.6;
            pos.setXYZ(v, pos.getX(v) * (1 - along * 0.85), along * 2.4, -along * along * 1.3);
          }
          geo.computeVertexNormals();
          const f = new T.Mesh(geo, leaf);
          f.position.y = 4.35; f.rotation.set(-1.05, i * Math.PI / 4, 0, 'YXZ');
          f.castShadow = true; g.add(f);
        }
        g.position.set(cx + dx, cy - 0.3, cz + 5 + dz);
        this.scene.add(g);
      });
    },

    /* ── Cityscape ── */
    _scene_city() {
      const water = this._tex((g, s) => {
        g.fillStyle = '#12405c'; g.fillRect(0, 0, s, s);
        for (let i = 0; i < 700; i++) {
          g.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '255,190,150' : '5,20,40') + ',' + Math.random() * 0.22 + ')';
          g.beginPath(); const x = Math.random() * s, y = Math.random() * s;
          g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 3, x + 18, y); g.stroke();
        }
      }, 60);
      this.water = water;
      const sea = new T.Mesh(new T.PlaneGeometry(1200, 1200), new T.MeshStandardMaterial({ map: water, roughness: 0.16, metalness: 0.55 }));
      sea.rotation.x = -Math.PI / 2; sea.position.y = -14; sea.receiveShadow = true;
      this.scene.add(sea);
      // city skyline on both sides of the bay
      const win = this._tex((g, s) => {
        g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
        for (let y = 8; y < s; y += 22) for (let x = 8; x < s; x += 20) if (Math.random() < 0.42) {
          g.fillStyle = Math.random() < 0.75 ? '#ffcf7a' : '#8fd8ff'; g.fillRect(x, y, 11, 13);
        }
      });
      const mats = ['#2b3149', '#3a2f45', '#24394a'].map(c => new T.MeshStandardMaterial({ color: c, emissive: '#ffffff', emissiveMap: win, emissiveIntensity: 0.75, roughness: 0.3, metalness: 0.6 }));
      const rnd = this._rng(7), end = this.goal.z;
      for (let i = 0; i < 90; i++) {
        const side = i % 2 ? 1 : -1;
        const w = 8 + rnd() * 12, h = 18 + rnd() * 62;
        const b = new T.Mesh(new T.BoxGeometry(w, h, w), mats[i % 3]);
        b.position.set(side * (65 + rnd() * 110), -14 + h / 2, 40 - rnd() * (40 - end + 110));
        this.scene.add(b);
      }
      this._palms(this.goal.x, this.goal.y, this.goal.z);
    },

    /* ── Candyland ── */
    _scene_candy() {
      const rnd = this._rng(21), end = this.goal.z, Z = () => 60 - rnd() * (60 - end + 160), X = (a, b) => (rnd() < 0.5 ? -1 : 1) * (a + rnd() * b);
      this.water = this._floor((g, s) => {
        g.fillStyle = '#f58fb7'; g.fillRect(0, 0, s, s);
        for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(255,' + (200 + rnd() * 55 | 0) + ',230,' + (0.1 + rnd() * 0.25) + ')'; g.lineWidth = 2; g.beginPath(); const x = rnd() * s, y = rnd() * s; g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 5, x + 28, y); g.stroke(); }
      }, -14, 0.18, 0.1);
      // spiral lollipop faces
      const palette = [['#ff4f9a', '#ffffff'], ['#5ad2ff', '#ffffff'], ['#ffd23f', '#ff7a1a'], ['#8dff6b', '#ffffff'], ['#b57bff', '#ffd9ff'], ['#ff6a3d', '#ffe9a8']];
      const swirl = palette.map(([a, b]) => new T.MeshStandardMaterial({ roughness: 0.25, map: this._tex((g, s) => {
        g.fillStyle = a; g.fillRect(0, 0, s, s); g.translate(s / 2, s / 2);
        for (let i = 0; i < 8; i++) { g.fillStyle = b; g.beginPath(); g.moveTo(0, 0); for (let r = 0; r <= s * 0.72; r += 6) g.lineTo(Math.cos(i * 0.785 + r * 0.045) * r, Math.sin(i * 0.785 + r * 0.045) * r); g.closePath(); g.fill(); }
      }) }));
      const white = this._std('#ffffff', { roughness: 0.4 });
      for (let i = 0; i < 34; i++) {
        const gp = new T.Group(), r = 5 + rnd() * 9, h = 14 + rnd() * 26, m = swirl[i % 6];
        this._add(new T.CylinderGeometry(0.7, 0.7, h, 10), white, 0, h / 2, 0, gp);
        const disc = this._add(new T.CylinderGeometry(r, r, 1, 36), [white, m, m], 0, h + r * 0.55, 0, gp);
        disc.rotation.x = Math.PI / 2; disc.rotation.z = rnd() * 0.5 - 0.25;
        gp.position.set(X(22, 150), -14, Z()); gp.rotation.y = rnd() * 0.8 - 0.4;
        this.scene.add(gp);
      }
      // candy canes
      const stripe = this._tex((g, s) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); g.fillStyle = '#ff2d55'; for (let x = -s; x < s * 2; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 32 - s, s); g.lineTo(x - s, s); g.fill(); } }, 1);
      stripe.repeat.set(10, 1);
      const caneMat = new T.MeshStandardMaterial({ map: stripe, roughness: 0.3 });
      for (let i = 0; i < 16; i++) {
        const h = 12 + rnd() * 18, pts = [];
        for (let k = 0; k <= 8; k++) pts.push(new T.Vector3(0, h * k / 8, 0));
        const hr = h * 0.22; for (let k = 1; k <= 10; k++) { const th = Math.PI - Math.PI * k / 10; pts.push(new T.Vector3(hr + hr * Math.cos(th), h + hr * Math.sin(th), 0)); }
        const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.9, 10, false), caneMat);
        tube.position.set(X(24, 140), -14, Z()); tube.rotation.y = rnd() * 6.28; tube.castShadow = false;
        this.scene.add(tube);
      }
      // gumdrop hills, ice-cream cones
      const gum = ['#ff5aa5', '#7fe0ff', '#ffd23f', '#8dff6b', '#c58bff', '#ff9a52'];
      for (let i = 0; i < 28; i++) {
        const r = 8 + rnd() * 24, m = this._std(gum[i % 6], { roughness: 0.2 });
        const d = this._add(new T.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), m, X(40, 190), -14, Z());
        d.scale.y = 0.8 + rnd() * 0.7;
        if (i % 3 === 0) this._add(new T.SphereGeometry(r * 0.1, 10, 8), white, d.position.x, -14 + r * d.scale.y, d.position.z);
      }
      const cone = this._std('#d9a35f', { roughness: 0.9 });
      for (let i = 0; i < 10; i++) {
        const gp = new T.Group(), h = 18 + rnd() * 14;
        const c = this._add(new T.ConeGeometry(5.5, h, 20), cone, 0, h / 2, 0, gp); c.rotation.x = Math.PI;
        const col = [this._std('#ff9ec7', { roughness: 0.3 }), this._std('#a8ffd9', { roughness: 0.3 }), this._std('#fff2c4', { roughness: 0.3 })];
        this._add(new T.SphereGeometry(6.2, 20, 14), col[i % 3], 0, h + 3, 0, gp);
        this._add(new T.SphereGeometry(4.6, 18, 12), col[(i + 1) % 3], 0, h + 8.4, 0, gp);
        this._add(new T.SphereGeometry(0.9, 10, 8), this._std('#d4122e', { roughness: 0.25 }), 0, h + 13.2, 0, gp);
        gp.position.set(X(30, 150), -14, Z()); this.scene.add(gp);
      }
      // cotton-candy clouds
      const cloud = [this._std('#ffffff', { emissive: '#ffd6ee', emissiveIntensity: 0.35, roughness: 1 }), this._std('#ffd6ee', { emissive: '#ffb3dc', emissiveIntensity: 0.3, roughness: 1 }), this._std('#d9f1ff', { emissive: '#a6dcff', emissiveIntensity: 0.3, roughness: 1 })];
      const clouds = [];
      for (let i = 0; i < 26; i++) {
        const gp = new T.Group(), n = 4 + (rnd() * 4 | 0);
        for (let k = 0; k < n; k++) { const s = this._add(new T.SphereGeometry(7 + rnd() * 7, 14, 10), cloud[i % 3], (k - n / 2) * 8 + rnd() * 4, rnd() * 4, rnd() * 6, gp); s.scale.y = 0.65; }
        gp.position.set(X(20, 220), 40 + rnd() * 70, Z()); this.scene.add(gp); clouds.push(gp);
      }
      this.anim.push((t) => clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.05 + i) * 0.01; }));
      // rainbow beyond the castle
      ['#ff3b3b', '#ff9a2e', '#ffe14a', '#4cd964', '#3aa0ff', '#8e5bff'].forEach((c, i) => {
        const r = this._add(new T.TorusGeometry(120 - i * 4.2, 2.3, 10, 80, Math.PI), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.6 }), this.goal.x, -16, end - 190);
        r.rotation.x = 0;
      });
      this._motes('#fff4fb', 0.22, 160, 0.25, 0.8);
    },

    /* ── Desert ── */
    _scene_desert() {
      const rnd = this._rng(33), end = this.goal.z, Z = () => 60 - rnd() * (60 - end + 160), X = (a, b) => (rnd() < 0.5 ? -1 : 1) * (a + rnd() * b);
      this._floor((g, s) => {
        g.fillStyle = '#d8b06f'; g.fillRect(0, 0, s, s);
        for (let i = 0; i < 500; i++) { g.strokeStyle = 'rgba(' + (rnd() < 0.5 ? '120,80,30' : '255,235,190') + ',' + (0.05 + rnd() * 0.16) + ')'; g.lineWidth = 1.5; g.beginPath(); const x = rnd() * s, y = rnd() * s; g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 4, x + 22, y); g.stroke(); }
      }, -14, 0.95);
      const sand = this._std('#dcb578', { roughness: 1 }), sandDark = this._std('#c89a5c', { roughness: 1 });
      for (let i = 0; i < 46; i++) { const r = 14 + rnd() * 40, d = this._add(new T.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), i % 3 ? sand : sandDark, X(30, 220), -14, Z()); d.scale.set(1 + rnd() * 1.2, 0.28 + rnd() * 0.3, 1 + rnd()); d.rotation.y = rnd() * 3; }
      // pyramids and obelisks
      const stone = new T.MeshStandardMaterial({ map: this.M.stone.map, color: '#e4c79a', roughness: 0.95 });
      for (let i = 0; i < 9; i++) { const s = 30 + rnd() * 50, p = this._add(new T.ConeGeometry(s, s * 0.9, 4), stone, X(60, 190), -14 + s * 0.45, Z()); p.rotation.y = Math.PI / 4 + rnd() * 0.2; }
      const gold = this._std('#f2c14e', { roughness: 0.25, metalness: 1 });
      for (let i = 0; i < 12; i++) { const h = 18 + rnd() * 18, gp = new T.Group(); this._add(new T.CylinderGeometry(1.0, 2.0, h, 4), stone, 0, h / 2, 0, gp, true).rotation.y = Math.PI / 4; this._add(new T.ConeGeometry(1.05, 2.2, 4), gold, 0, h + 1.1, 0, gp).rotation.y = Math.PI / 4; gp.position.set(X(18, 90), -14, Z()); this.scene.add(gp); }
      // banded mesas
      const band = this._tex((g, s) => { const c = ['#b5502f', '#c9703f', '#a3432a', '#d98a52', '#8f3a24']; for (let y = 0; y < s; y += 16) { g.fillStyle = c[(y / 16 + (rnd() * 2 | 0)) % c.length]; g.fillRect(0, y, s, 16); } }, 1);
      const mesaM = new T.MeshStandardMaterial({ map: band, roughness: 1 });
      for (let i = 0; i < 18; i++) { const r = 8 + rnd() * 14, h = 22 + rnd() * 34; this._add(new T.CylinderGeometry(r * 0.8, r, h, 16), mesaM, X(50, 200), -14 + h / 2, Z()); }
      // cacti + broken columns beside the course
      const green = this._std('#3d8f4f', { roughness: 0.8 });
      for (let i = 0; i < 34; i++) { const gp = new T.Group(), h = 4 + rnd() * 5; this._add(new T.CylinderGeometry(0.55, 0.65, h, 10), green, 0, h / 2, 0, gp); [-1, 1].forEach(s => { if (rnd() < 0.7) { this._add(new T.CylinderGeometry(0.34, 0.34, 1.8, 8), green, s * 1.1, h * 0.55, 0, gp); this._add(new T.CylinderGeometry(0.34, 0.34, 1.1 + rnd(), 8), green, s * 1.62, h * 0.55 + 0.9, 0, gp); } }); gp.position.set(X(12, 120), -14, Z()); this.scene.add(gp); }
      for (let i = 0; i < 26; i++) { const h = 8 + rnd() * 16; const c = this._add(new T.CylinderGeometry(1.5, 1.7, h, 14), stone, X(16, 40), -14 + h / 2, 30 - rnd() * (30 - end + 40), null, true); c.rotation.z = (rnd() - 0.5) * 0.12; this._add(new T.BoxGeometry(4, 1, 4), stone, c.position.x, -14 + h + 0.5, c.position.z); }
      // desert dust in the wind
      this._motes('#f6dba8', 0.2, 220, 0.0, 0.5);
      this._palms(this.goal.x, this.goal.y, this.goal.z);
    },

    /* ── Underwater ── */
    _scene_sea() {
      const rnd = this._rng(55), end = this.goal.z, Z = () => 60 - rnd() * (60 - end + 140), X = (a, b) => (rnd() < 0.5 ? -1 : 1) * (a + rnd() * b);
      const floorY = -36;
      this._floor((g, s) => {
        g.fillStyle = '#3d7f86'; g.fillRect(0, 0, s, s);
        for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '255,255,230' : '10,40,50') + ',' + (0.04 + rnd() * 0.1) + ')'; g.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 5, 2 + rnd() * 3); }
      }, floorY, 1);
      // tall rock towers with corals on top
      const rock = this._std('#4b7076', { roughness: 1 });
      for (let i = 0; i < 26; i++) { const r = 4 + rnd() * 6, h = 30 + rnd() * 70; const t = this._add(new T.CylinderGeometry(r * 0.7, r, h, 12), rock, X(24, 130), floorY + h / 2, Z()); t.rotation.z = (rnd() - 0.5) * 0.1; }
      // coral clusters
      const cc = ['#ff6f91', '#ff9a3c', '#b57bff', '#ffd23f', '#3fd8ff', '#ff5ad1'].map(c => this._std(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.25 }));
      for (let i = 0; i < 90; i++) {
        const gp = new T.Group(), m = cc[i % 6], n = 3 + (rnd() * 4 | 0);
        for (let k = 0; k < n; k++) { const h = 2 + rnd() * 6, b = this._add(new T.ConeGeometry(0.5 + rnd() * 0.8, h, 7), m, (rnd() - 0.5) * 3, h / 2, (rnd() - 0.5) * 3, gp); b.rotation.set((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4); if (i % 2) this._add(new T.SphereGeometry(0.7, 10, 8), m, b.position.x, h, b.position.z, gp); }
        gp.position.set(X(10, 140), floorY + (i % 5 === 0 ? 0 : 0), Z()); this.scene.add(gp);
      }
      // swaying kelp
      const kelpTex = this._tex((g, s) => { g.fillStyle = '#2f9a56'; g.fillRect(0, 0, s, s); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < s; y += 16) g.fillRect(0, y, s, 2); }, 1);
      const kelpM = new T.MeshStandardMaterial({ map: kelpTex, side: T.DoubleSide, roughness: 0.8 });
      const kelp = [];
      for (let i = 0; i < 38; i++) {
        const h = 16 + rnd() * 22, geo = new T.PlaneGeometry(1.8, h, 1, 12);
        const m = new T.Mesh(geo, kelpM); m.position.set(X(10, 110), floorY + h / 2, Z()); m.rotation.y = rnd() * 3;
        this.scene.add(m); kelp.push({ m, base: Array.from(geo.attributes.position.array), ph: rnd() * 6, h });
      }
      this.anim.push((t) => kelp.forEach(k => { const a = k.m.geometry.attributes.position; for (let v = 0; v < a.count; v++) { const y = k.base[v * 3 + 1] + k.h / 2; a.setX(v, k.base[v * 3] + Math.sin(t * 0.9 + k.ph + y * 0.18) * y * 0.06); } a.needsUpdate = true; }));
      // light shafts from the surface
      const shaft = new T.MeshBasicMaterial({ color: '#bff6ff', transparent: true, opacity: 0.07, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
      for (let i = 0; i < 16; i++) { const s = this._add(new T.CylinderGeometry(3 + rnd() * 3, 12 + rnd() * 8, 150, 16, 1, true), shaft, X(8, 110), 40, Z()); s.rotation.z = 0.18 + rnd() * 0.12; }
      // fish schools
      const fishCols = ['#ff9a3c', '#ffd23f', '#6fe0ff', '#ff6f91'];
      const schools = [];
      for (let i = 0; i < 9; i++) {
        const gp = new T.Group(), fm = this._std(fishCols[i % 4], { roughness: 0.4, emissive: fishCols[i % 4], emissiveIntensity: 0.2 }), fish = [];
        for (let k = 0; k < 12; k++) { const f = this._add(new T.ConeGeometry(0.28, 1.1, 6), fm, 0, 0, 0, gp); f.rotation.z = -Math.PI / 2; fish.push({ f, ox: (rnd() - 0.5) * 7, oy: (rnd() - 0.5) * 4, oz: (rnd() - 0.5) * 7, ph: rnd() * 6 }); }
        this.scene.add(gp); schools.push({ gp, fish, cx: X(14, 70), cy: -4 + rnd() * 36, cz: Z(), r: 8 + rnd() * 14, sp: (0.25 + rnd() * 0.3) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * 6 });
      }
      this.anim.push((t) => schools.forEach(s => { const a = t * s.sp + s.ph; s.gp.position.set(s.cx + Math.cos(a) * s.r, s.cy + Math.sin(t * 0.4 + s.ph) * 2, s.cz + Math.sin(a) * s.r); s.gp.rotation.y = -a + (s.sp > 0 ? 0 : Math.PI); s.fish.forEach(f => { f.f.position.set(f.ox + Math.sin(t * 2 + f.ph) * 0.5, f.oy, f.oz); }); }));
      // jellyfish
      const jelly = [];
      for (let i = 0; i < 16; i++) {
        const c = ['#ff7ad9', '#7af0ff', '#b9a0ff'][i % 3], gp = new T.Group();
        const bell = this._add(new T.SphereGeometry(1.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, transparent: true, opacity: 0.72, roughness: 0.3 }), 0, 0, 0, gp);
        for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; this._add(new T.CylinderGeometry(0.06, 0.03, 4.5, 6), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6 }), Math.cos(a) * 1.1, -2.2, Math.sin(a) * 1.1, gp); }
        const s = 0.8 + rnd() * 1.4; gp.scale.set(s, s, s);
        gp.position.set(X(10, 80), -6 + rnd() * 50, Z()); this.scene.add(gp); jelly.push({ gp, y: gp.position.y, ph: rnd() * 6 });
      }
      this.anim.push((t) => jelly.forEach(j => { j.gp.position.y = j.y + Math.sin(t * 0.7 + j.ph) * 2.2; j.gp.children[0].scale.y = 1 + Math.sin(t * 2.2 + j.ph) * 0.12; }));
      // a sunken ship and a gliding whale
      const wood = this._std('#4a3a2c', { roughness: 1 });
      for (let i = 0; i < 2; i++) {
        const gp = new T.Group();
        const hull = this._add(new T.BoxGeometry(10, 6, 34), wood, 0, 3, 0, gp); hull.scale.set(1, 1, 1);
        this._add(new T.BoxGeometry(8, 1, 28), this._std('#5b4a3a'), 0, 6.4, 0, gp);
        this._add(new T.CylinderGeometry(0.4, 0.5, 26, 8), wood, 0, 18, -4, gp).rotation.z = 0.15;
        this._add(new T.CylinderGeometry(0.4, 0.5, 20, 8), wood, 0, 15, 8, gp).rotation.z = -0.3;
        gp.position.set(i ? 52 : -58, floorY + 1, -90 - i * 90); gp.rotation.set(0.12, 0.7 + i, 0.25);
        this.scene.add(gp);
      }
      const whale = new T.Group(), wm = this._std('#35566a', { roughness: 0.6 });
      this._add(new T.SphereGeometry(1, 24, 16), wm, 0, 0, 0, whale).scale.set(5, 4, 16);
      const tail = this._add(new T.ConeGeometry(2, 9, 6), wm, 0, 0, 17, whale); tail.rotation.x = Math.PI / 2; tail.scale.set(3, 1, 0.6);
      this._add(new T.SphereGeometry(0.4, 8, 8), this._std('#ffffff'), 2.6, 0.8, -12, whale);
      whale.position.set(-130, 26, 0); this.scene.add(whale);
      this.anim.push((t) => { const z = ((t * 3.2) % 520) - 160; whale.position.z = -z + 80; whale.rotation.y = Math.PI; whale.position.y = 26 + Math.sin(t * 0.3) * 3; whale.children[1].rotation.x = Math.PI / 2 + Math.sin(t * 1.2) * 0.25; });
      // bubbles
      this._motes('#d8fbff', 0.28, 240, 1.2, 0.75);
    },

    /* ═════ the character ═════ */
    _buildHero(f) {
      const std = (color, rough, metal, map) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal || 0, map: map || null });
      const weave = (a) => this._tex((g, s) => {
        this._noise(g, s, '#ffffff', 0.14, 4000);
        g.strokeStyle = 'rgba(0,0,0,' + a + ')';
        for (let i = -s; i < s; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); }
      }, 2);
      const tone = f.tone || '#b9825f', toneD = '#' + new T.Color(tone).multiplyScalar(0.72).getHexString();
      const skin = std(tone, 0.55), skinDark = std(toneD, 0.6), hair = std(f.hair || '#1d130d', 0.85);
      const jacket = std(f.jacket, 0.62, 0.05, weave(0.07)), pants = std(f.pants, 0.9, 0, weave(0.2));
      const shirt = std(f.shirt, 0.85), shoe = std(f.shoe, 0.4), sole = std(f.sole, 0.7), cap = std(f.cap, 0.7);
      const accent = std(f.accent, 0.22, 1), black = std('#0b0b0d', 0.06, 0.85), white = std('#f5f1ea', 0.35), lip = std('#8a4a42', 0.45);

      const mesh = (geo, mat, parent, x, y, z) => {
        const m = new T.Mesh(geo, mat);
        m.position.set(x || 0, y || 0, z || 0);
        m.castShadow = true; m.receiveShadow = true;
        parent.add(m); return m;
      };
      const joint = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
      // tapered limb hanging down from its joint
      const limb = (parent, rTop, rBot, len, mat) => {
        mesh(new T.CylinderGeometry(rTop, rBot, len, 18, 1, true), mat, parent, 0, -len / 2, 0);
        mesh(new T.SphereGeometry(rTop, 18, 12), mat, parent, 0, 0, 0);
        mesh(new T.SphereGeometry(rBot, 18, 12), mat, parent, 0, -len, 0);
      };
      const ball = (r, mat, parent, x, y, z, sx, sy, sz) => { const m = mesh(new T.SphereGeometry(r, 24, 18), mat, parent, x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; };
      const lathe = (pts, mat, parent, sz) => {
        const m = mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 32), mat, parent);
        m.scale.z = sz; return m;
      };

      const root = new T.Group();          // feet on the ground, facing +z
      const body = joint(root, 0, 0, 0);
      const hips = joint(body, 0, 0.94, 0);
      lathe([[0.001, -0.11], [0.12, -0.09], [0.175, 0], [0.165, 0.09], [0.001, 0.1]], pants, hips, 0.7);
      const belt = mesh(new T.TorusGeometry(0.163, 0.022, 10, 36), black, hips, 0, 0.085, 0);
      belt.rotation.x = Math.PI / 2; belt.scale.y = 0.7;
      mesh(new T.BoxGeometry(0.07, 0.045, 0.02), accent, hips, 0, 0.085, 0.122);

      const spine = joint(hips, 0, 0.08, 0);
      lathe([[0.001, 0], [0.15, 0.01], [0.158, 0.12], [0.2, 0.3], [0.222, 0.4], [0.19, 0.47], [0.085, 0.52], [0.001, 0.525]], jacket, spine, 0.66);
      // open jacket: shirt panel, zip edges, collar, chain, pocket
      const panel = mesh(new T.CylinderGeometry(0.205, 0.158, 0.46, 24, 1, true, -0.34, 0.68), shirt, spine, 0, 0.25, 0);
      panel.scale.z = 0.72;
      [-1, 1].forEach(s => {
        const zip = mesh(new T.BoxGeometry(0.014, 0.44, 0.014), accent, spine, s * 0.062, 0.24, 0.128);
        zip.rotation.set(0.07, 0, -s * 0.05);
        const lapel = mesh(new T.BoxGeometry(0.06, 0.14, 0.025), jacket, spine, s * 0.085, 0.43, 0.128);
        lapel.rotation.set(-0.35, s * 0.25, -s * 0.5);
        mesh(new T.BoxGeometry(0.085, 0.012, 0.02), black, spine, s * 0.115, 0.17, 0.103);
      });
      const hem = mesh(new T.TorusGeometry(0.152, 0.026, 10, 36), jacket, spine, 0, 0.025, 0);
      hem.rotation.x = Math.PI / 2; hem.scale.y = 0.68;
      const chain = mesh(new T.TorusGeometry(0.085, 0.008, 8, 40), accent, spine, 0, 0.455, 0.075);
      chain.rotation.x = 1.15;
      ball(0.025, accent, spine, 0, 0.39, 0.152, 1, 1.2, 0.5);

      const neck = joint(spine, 0, 0.5, 0);
      mesh(new T.CylinderGeometry(0.052, 0.062, 0.11, 18), skin, neck, 0, 0.045, 0);
      const collar = mesh(new T.TorusGeometry(0.067, 0.022, 10, 28), jacket, neck, 0, 0.012, 0);
      collar.rotation.x = Math.PI / 2;

      const head = joint(neck, 0, 0.19, 0.005);
      ball(0.108, skin, head, 0, 0.012, 0, 0.94, 1.1, 1);
      ball(0.075, skin, head, 0, -0.052, 0.024, 0.98, 0.82, 0.98);      // jaw
      ball(0.078, skinDark, head, 0, -0.06, 0.022, 0.9, 0.62, 0.9);     // stubble shadow
      [-1, 1].forEach(s => {
        ball(0.016, white, head, s * 0.037, 0.022, 0.092, 1.1, 0.7, 0.6);
        ball(0.007, black, head, s * 0.037, 0.022, 0.102, 1, 1, 0.5);
        const brow = mesh(new T.BoxGeometry(0.044, 0.009, 0.012), hair, head, s * 0.038, 0.05, 0.1);
        brow.rotation.z = s * 0.1;
        ball(0.026, skin, head, s * 0.103, 0.004, -0.004, 0.45, 1.1, 0.75);
        // sunglasses
        if (f.shades !== false) {
          const lens = mesh(new T.CylinderGeometry(0.029, 0.029, 0.006, 24), black, head, s * 0.039, 0.021, 0.115);
          lens.rotation.x = Math.PI / 2; lens.scale.x = 1.22;
          const rim = mesh(new T.TorusGeometry(0.029, 0.0032, 8, 28), accent, head, s * 0.039, 0.021, 0.118);
          rim.scale.x = 1.22;
          const earArm = mesh(new T.BoxGeometry(0.005, 0.006, 0.11), accent, head, s * 0.1, 0.027, 0.058);
          earArm.rotation.y = s * 0.12;
        }
      });
      if (f.shades !== false) mesh(new T.BoxGeometry(0.02, 0.005, 0.005), accent, head, 0, 0.028, 0.12);
      const nose = mesh(new T.CylinderGeometry(0.006, 0.018, 0.052, 12), skin, head, 0, -0.008, 0.108);
      nose.rotation.x = -0.28;
      ball(0.016, skin, head, 0, -0.032, 0.11, 1.15, 0.7, 0.8);
      ball(0.024, lip, head, 0, -0.062, 0.096, 1.2, 0.28, 0.5);
      // hair + cap
      const back = mesh(new T.SphereGeometry(0.112, 28, 18, Math.PI * 0.86, Math.PI * 1.28, 0.35, 1.7), hair, head, 0, 0.012, -0.003);
      back.scale.set(0.97, 1.09, 1.03);
      const hat = f.hat || 'cap';
      if (hat === 'cap') {
        const dome = mesh(new T.SphereGeometry(0.117, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), cap, head, 0, 0.032, -0.004);
        dome.scale.set(1, 1.02, 1.06); dome.rotation.x = -0.1;
        const brim = mesh(new T.CylinderGeometry(0.083, 0.083, 0.01, 28, 1, false, -Math.PI / 2, Math.PI), cap, head, 0, 0.074, 0.088);
        brim.rotation.x = 0.12;
        ball(0.012, accent, head, 0, 0.157, -0.018);
      } else if (hat === 'beanie') {
        const dome = mesh(new T.SphereGeometry(0.123, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), cap, head, 0, 0.03, -0.004);
        dome.scale.set(1, 1.05, 1.06);
        const cuff = mesh(new T.TorusGeometry(0.116, 0.02, 10, 36), accent, head, 0, 0.07, -0.004);
        cuff.rotation.x = Math.PI / 2; cuff.scale.y = 1.06;
        ball(0.026, accent, head, 0, 0.168, -0.004);
      } else {
        const top = mesh(new T.SphereGeometry(0.116, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.47), hair, head, 0, 0.03, -0.004);
        top.scale.set(1, 1.06, 1.06); top.rotation.x = -0.1;
        const fringe = mesh(new T.BoxGeometry(0.15, 0.03, 0.03), hair, head, 0, 0.09, 0.085);
        fringe.rotation.x = 0.4;
      }

      const arm = s => {
        const shoulder = joint(spine, s * 0.232, 0.41, 0);
        ball(0.078, jacket, shoulder, -s * 0.012, -0.005, 0, 1, 0.95, 0.9);
        shoulder.rotation.z = s * 0.1;
        limb(shoulder, 0.066, 0.05, 0.29, jacket);
        const elbow = joint(shoulder, 0, -0.29, 0);
        limb(elbow, 0.052, 0.036, 0.24, jacket);
        mesh(new T.CylinderGeometry(0.042, 0.042, 0.04, 18), black, elbow, 0, -0.225, 0);
        const hand = joint(elbow, 0, -0.27, 0);
        if (s < 0) mesh(new T.CylinderGeometry(0.035, 0.035, 0.028, 18), accent, hand, 0, 0.018, 0);
        ball(0.038, skin, hand, 0, -0.032, 0, 0.62, 1.15, 0.95);
        for (let i = 0; i < 4; i++) {
          const finger = mesh(new T.CylinderGeometry(0.0095, 0.0075, 0.055, 8), skin, hand, 0, -0.083, -0.024 + i * 0.017);
          finger.rotation.z = -s * 0.15;
        }
        const thumb = mesh(new T.CylinderGeometry(0.012, 0.009, 0.05, 8), skin, hand, -s * 0.008, -0.04, 0.038);
        thumb.rotation.x = -0.7;
        return { shoulder, elbow };
      };
      const leg = s => {
        const hip = joint(hips, s * 0.093, -0.02, 0);
        limb(hip, 0.089, 0.063, 0.43, pants);
        mesh(new T.BoxGeometry(0.02, 0.13, 0.11), pants, hip, s * 0.075, -0.24, 0);   // cargo pocket
        const knee = joint(hip, 0, -0.43, 0);
        limb(knee, 0.065, 0.05, 0.38, pants);
        const foot = joint(knee, 0, -0.41, 0);
        mesh(new T.CylinderGeometry(0.052, 0.058, 0.07, 18), shoe, foot, 0, 0.005, 0);
        ball(0.066, shoe, foot, 0, -0.033, 0.028, 0.92, 0.72, 1.55);
        ball(0.052, shoe, foot, 0, -0.045, 0.1, 1.05, 0.65, 1.15);
        const base = mesh(new T.CylinderGeometry(0.066, 0.066, 0.032, 24), sole, foot, 0, -0.065, 0.04);
        base.scale.z = 1.9;
        for (let i = 0; i < 3; i++) mesh(new T.BoxGeometry(0.055, 0.006, 0.01), white, foot, 0, 0.012 - i * 0.012, 0.062 + i * 0.026);
        return { hip, knee, foot };
      };
      return { root, body, hips, spine, neck, head, arms: [arm(-1), arm(1)], legs: [leg(-1), leg(1)], phase: 0, squash: 0 };
    },

    /* ═════ simulation ═════ */
    reset() {
      this.time = 0; this.falls = 0; this.cp = 0; this.clock = 0; this.yaw = 0; this.pitch = 0.34;
      this.solids.forEach(s => { if (s.crumble) this._restore(s); });
      this._moveWorld(0);
      this.flags.forEach((f, i) => f.material.color.set(i === 0 ? '#22d36b' : '#8b93a1'));
      this.respawn(false);
    },

    respawn(countFall) {
      const c = this.checkpoints[this.cp];
      if (countFall) { this.falls++; this._beep(220, 0.35, 'sawtooth', 70); }
      this.p = { x: c.x, y: c.y, z: c.z + 1, vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, ground: c, coyote: 0, buffer: 0, face: Math.PI, stun: 0, hit: 0 };
      this.solids.forEach(s => { if (s.crumble) this._restore(s); });
      this.yaw = 0;
      this._camSnap = true;
    },

    _restore(s) {
      s.crumble.state = 'idle'; s.crumble.t = 0; s.on = true; s.y = s.by;
      s.mesh.visible = true; s.mesh.position.set(s.bx, s.by - s.h / 2, s.bz);
    },

    _moveWorld(dt) {
      for (const s of this.solids) {
        s.dx = s.dy = s.dz = 0;
        if (s.move) {
          const m = s.move, off = (m.offset || 0) + Math.sin(this.clock * m.speed + m.phase) * m.amp;
          if (m.axis === 'x') { const nx = s.bx + off; s.dx = nx - s.x; s.x = nx; s.mesh.position.x = nx; }
          else { const ny = s.by + off; s.dy = ny - s.y; s.y = ny; s.mesh.position.y = ny - s.h / 2; }
        }
        const c = s.crumble;
        if (c && c.state !== 'idle') {
          c.t += dt;
          if (c.state === 'shake') {
            s.mesh.position.x = s.bx + Math.sin(c.t * 70) * 0.05;
            if (c.t > 0.65) { c.state = 'fall'; c.t = 0; s.on = false; }
          } else {
            s.mesh.position.y = s.by - s.h / 2 - c.t * c.t * 14;
            if (c.t > 1.4) s.mesh.visible = false;
            if (c.t > 3) this._restore(s);
          }
        }
      }
      for (const sp of this.spinners) { sp.a = (this.clock * sp.speed) % (Math.PI * 2); sp.g.rotation.y = sp.a; }
    },

    _overlap(s, x, y, z) {
      return s.on && Math.abs(x - s.x) < s.w / 2 + HALF && Math.abs(z - s.z) < s.d / 2 + HALF && y < s.y - 0.001 && y + HEIGHT > s.y - s.h + 0.001;
    },

    step(dt, input) {
      const p = this.p;
      if (!p) return;
      this.clock += dt;
      this._moveWorld(dt);
      const playing = this.state === 'play';
      if (playing) this.time += dt;
      const mx = playing ? input.mx : 0, mz = playing ? input.mz : 0;

      // ride moving platforms
      const g = p.ground;
      if (g && g.on) { p.x += g.dx; p.z += g.dz; p.y = g.y; }

      const speed = input.sprint ? SPRINT : WALK;
      const accel = p.ground ? 16 : 9;
      const k = Math.min(1, accel * dt);
      if (p.stun > 0) p.stun -= dt;
      else { p.vx += (mx * speed - p.vx) * k; p.vz += (mz * speed - p.vz) * k; }
      if (mx || mz) p.face = Math.atan2(mx, mz);

      p.coyote = p.ground ? 0.11 : Math.max(0, p.coyote - dt);
      p.buffer = Math.max(0, p.buffer - dt);
      if (playing && p.buffer > 0 && p.coyote > 0) {
        p.vy = JUMP_V; p.ground = null; p.coyote = 0; p.buffer = 0;
        this._beep(330, 0.14, 'triangle', 620);
      }

      // horizontal movement, one axis at a time
      for (const axis of ['x', 'z']) {
        p[axis] += (axis === 'x' ? p.vx : p.vz) * dt;
        for (const s of this.solids) {
          if (!this._overlap(s, p.x, p.y, p.z)) continue;
          if (s.y - p.y <= STEP_UP) { p.y = s.y; continue; }
          const half = (axis === 'x' ? s.w : s.d) / 2 + HALF;
          p[axis] = p[axis] < s[axis] ? s[axis] - half : s[axis] + half;
          if (axis === 'x') p.vx = 0; else p.vz = 0;
        }
      }

      // vertical
      const prevY = p.y;
      if (!p.ground) p.vy -= GRAVITY * dt;
      p.y += p.vy * dt;
      let landed = null;
      if (p.vy <= 0) {
        const reach = p.ground ? 0.12 : 0;
        for (const s of this.solids) {
          if (!s.on || Math.abs(p.x - s.x) >= s.w / 2 + HALF * 0.8 || Math.abs(p.z - s.z) >= s.d / 2 + HALF * 0.8) continue;
          const wasAbove = prevY >= s.y - s.dy - 0.06;
          if (wasAbove && p.y <= s.y + reach && (!landed || s.y > landed.y)) landed = s;
        }
      } else {
        for (const s of this.solids) {
          if (this._overlap(s, p.x, p.y, p.z) && prevY + HEIGHT <= s.y - s.h + 0.08) { p.y = s.y - s.h - HEIGHT; p.vy = 0; }
        }
      }
      if (landed) {
        if (!p.ground && p.vy < -6 && this.hero) this.hero.squash = Math.min(1, -p.vy / 18);
        p.y = landed.y; p.vy = 0; p.ground = landed;
      } else p.ground = null;

      // special surfaces
      const on = p.ground;
      if (on) {
        if (on.pad) { p.vy = PAD_V; p.ground = null; p.coyote = 0; this._beep(200, 0.45, 'square', 900); }
        if (on.crumble && on.crumble.state === 'idle') on.crumble.state = 'shake';
        if (playing && on.cp !== undefined && on.cp > this.cp) {
          this.cp = on.cp;
          this.flags[on.cp].material.color.set('#22d36b');
          this._toast('Checkpoint ' + on.cp + ' of ' + (this.checkpoints.length - 1) + (on.warn ? ' · Sprint gaps ahead: hold SHIFT!' : ''));
          this._beep(660, 0.3, 'sine', 1320);
        }
      }

      // spinning bars knock you away
      p.hit = Math.max(0, p.hit - dt);
      for (const sp of this.spinners) {
        const barY = sp.y + 0.6;
        if (p.hit > 0 || p.y > barY + 0.15 || p.y + HEIGHT < barY - 0.15) continue;
        const ux = Math.cos(sp.a), uz = -Math.sin(sp.a), rx = p.x - sp.x, rz = p.z - sp.z;
        const along = Math.max(-sp.len, Math.min(sp.len, rx * ux + rz * uz));
        if (Math.hypot(rx - ux * along, rz - uz * along) > HALF + 0.17) continue;
        const dir = Math.sign(sp.speed) * (Math.sign(along) || 1);
        p.vx = -Math.sin(sp.a) * dir * 11; p.vz = -Math.cos(sp.a) * dir * 11; p.vy = 6.5;
        p.ground = null; p.stun = 0.4; p.hit = 0.6;
        this._beep(150, 0.25, 'sawtooth', 60);
      }

      if (p.y < this.killY) { this.respawn(playing); return; }

      if (playing && this.goal && Math.hypot(p.x - this.goal.x, p.z - this.goal.z) < 1.9 && Math.abs(p.y - this.goal.y) < 1) this._win();
    },

    _win() {
      this.state = 'won';
      const best = this._best();
      if (!best || this.time < best) { try { localStorage.setItem(this.th.best, this.time.toFixed(2)); } catch (e) {} }
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._beep(f, 0.3), i * 130));
      const me = document.getElementById('display-username').textContent.trim();
      if (me) postSystemMsg(me + ' CAPTURED THE FORT IN OBBY FORT (' + this._fmt(this.time) + ')');
      this._menu('won');
    },

    /* ═════ rendering ═════ */
    _animate(dt) {
      const h = this.hero, p = this.p;
      h.root.position.set(p.x, p.y, p.z);
      let turn = p.face - h.root.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      h.root.rotation.y += turn * Math.min(1, dt * 14);
      const sp = Math.hypot(p.vx, p.vz), air = !p.ground, run = Math.min(1, sp / WALK);
      h.phase += dt * (3 + sp * 1.35);
      const t = performance.now() / 1000;
      const ease = (obj, key, v) => { obj.rotation[key] += (v - obj.rotation[key]) * Math.min(1, dt * 18); };
      [-1, 1].forEach((s, i) => {
        const leg = h.legs[i], arm = h.arms[i], swing = Math.sin(h.phase + (i ? Math.PI : 0));
        if (air) {
          const up = p.vy > 0;
          ease(leg.hip, 'x', i ? (up ? -1.0 : -0.5) : (up ? -0.15 : -0.3));
          ease(leg.knee, 'x', i ? 1.4 : 0.75);
          ease(arm.shoulder, 'x', up ? (i ? -0.5 : -1.9) : -0.4);
          ease(arm.shoulder, 'z', s * (up ? 0.4 : 1.15));
          ease(arm.elbow, 'x', -0.7);
        } else {
          ease(leg.hip, 'x', swing * 0.85 * run - 0.1 * run);
          ease(leg.knee, 'x', Math.max(0, Math.sin(h.phase + (i ? Math.PI : 0) + 1.7)) * 1.35 * run + 0.04);
          ease(arm.shoulder, 'x', -swing * 0.8 * run);
          ease(arm.shoulder, 'z', s * (0.1 + Math.sin(t * 1.6) * 0.012));
          ease(arm.elbow, 'x', -0.18 - 1.0 * run);
        }
        ease(leg.foot, 'x', air ? 0.3 : 0);
      });
      h.squash = Math.max(0, h.squash - dt * 4);
      h.body.position.y = (air ? 0 : Math.abs(Math.cos(h.phase)) * 0.055 * run - 0.02 * run) - h.squash * 0.12;
      h.body.scale.y = 1 - h.squash * 0.07 + (run < 0.05 && !air ? Math.sin(t * 2.2) * 0.004 : 0);
      ease(h.spine, 'x', air ? 0.12 : 0.2 * run);
      h.spine.rotation.y = air ? 0 : Math.sin(h.phase) * 0.14 * run;
      h.head.rotation.x = -h.spine.rotation.x * 0.7;
      h.head.rotation.y = run < 0.05 && !air ? Math.sin(t * 0.5) * 0.25 : 0;
    },

    _draw() {
      const now = performance.now(), dt = Math.min(0.05, (now - (this._drawT || now)) / 1000);
      this._drawT = now;
      const p = this.p;
      this._animate(dt || DT);

      // third-person camera
      const dist = this.camDist, cp = Math.cos(this.pitch);
      const tx = p.x, ty = p.y + 1.35, tz = p.z;
      const want = new T.Vector3(tx + Math.sin(this.yaw) * cp * dist, ty + Math.sin(this.pitch) * dist, tz + Math.cos(this.yaw) * cp * dist);
      if (this.state === 'menu') want.set(tx + Math.sin(now / 2600) * 0.9, p.y + 1.25, tz - 4.4);
      if (this._camSnap) { this.camera.position.copy(want); this._camSnap = false; }
      else this.camera.position.lerp(want, Math.min(1, dt * (this.state === 'menu' ? 3 : 12)));
      this.camera.lookAt(tx, this.state === 'menu' ? p.y + 0.15 : ty, tz);
      if (this.state === 'menu') this.hero.root.rotation.y = Math.PI;

      this.sun.position.set(p.x, p.y, p.z).add(this.sunOffset);
      this.sun.target.position.set(p.x, p.y, p.z);
      this.sky.position.copy(this.camera.position);
      if (this.water) this.water.offset.set((now / 90000) % 1, (now / 60000) % 1);
      const tt = now / 1000; for (const f of this.anim) f(tt, dt || DT);
      const wave = (cloth, w) => {
        const a = cloth.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) { const u = a.getX(i) / w + 0.5; a.setZ(i, Math.sin(u * 6 - now / 180) * 0.12 * u); }
        a.needsUpdate = true;
      };
      this.flags.forEach(f => wave(f, 1.2));
      if (this.goalFlag) wave(this.goalFlag, 2.6);

      document.getElementById('obby-time').textContent = this._fmt(this.time);
      document.getElementById('obby-cp').textContent = this.cp + ' / ' + (this.checkpoints.length - 1);
      document.getElementById('obby-falls').textContent = this.falls;
      this.renderer.render(this.scene, this.camera);
    },
  };

  window.OBBY = OBBY;
})();
