/* GUNNY GUN GUN — first-person arena shooter with clubs and bots. Maps live in gunny-maps.js; Three.js is fetched on first play. */
(() => {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  let T = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const BOTS = ['HiddenBlue', 'FE4R_ME101', 'gunszbot', 'G0T_SNIPED', 'NoScopeNinja', 'BambooBandit', 'LootGoblin7', 'SilentStorm', 'TurboTaco'];
  const BOT_SKILL = 1.15;   // bots see, react, aim, shoot and run 15% better than they first did
  const GRACE = 5, MAX_PLAYERS = 18;   // seconds at the cornucopia before anyone can be hurt
  const MATCH_SECS = 600, EYE = 1.62, CROUCH_EYE = 1.02, RAD = 0.38, FOV = 88, TOKENS = 3;
  const EXTRA = { med: { name: 'Medkit', type: 'HEALTH +50' }, armor: { name: 'Body Armour', type: 'SHIELD +50' }, token: { name: 'Respawn Token', type: 'ONE EXTRA LIFE' } };
  // what one headshot does, by kind of gun (100 health). Body armour never protects the head.
  const HEAD = { SPRAY: 20, SNIPER: 100, SHOTGUN: 50 };   // 5 · 1 · 2 headshots to kill
  const HEAD_R = 0.26, BLAST_HEAD_RANGE = 25;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  /* type · name · damage · seconds between shots · magazine · reload · spread · range */
  const W = {
    fists: { type: 'MELEE', name: 'Bare Fists', melee: true, dmg: 8, rate: 0.5, range: 2.6 },
    pistol: { type: 'PISTOL', name: 'Starter P9', dmg: 11, rate: 0.28, mag: 12, reload: 1.1, spread: 0.012, range: 90, col: '#444a55', len: 0.34 },
    eagle: { type: 'PISTOL', name: 'Desert Eagle', dmg: 30, rate: 0.42, mag: 7, reload: 1.4, spread: 0.014, range: 110, col: '#c9a227', len: 0.42 },
    viper: { type: 'RIFLE', name: 'AK Viper', dmg: 16, rate: 0.12, mag: 30, reload: 2, spread: 0.022, range: 140, auto: true, col: '#7a4a24', len: 0.85 },
    falcon: { type: 'RIFLE', name: 'M4 Falcon', dmg: 13, rate: 0.09, mag: 30, reload: 1.8, spread: 0.016, range: 140, auto: true, col: '#2f3a2f', len: 0.8 },
    hawk: { type: 'RIFLE', name: 'Burst Hawk', dmg: 19, rate: 0.19, mag: 24, reload: 1.9, spread: 0.01, range: 150, auto: true, col: '#3b4f7a', len: 0.82 },
    longshot: { type: 'SNIPER', name: 'AWP Longshot', dmg: 75, rate: 1.35, mag: 5, reload: 2.8, spread: 0.001, range: 320, col: '#35543a', len: 1.1, scope: 16 },
    needle: { type: 'SNIPER', name: 'Scout Needle', dmg: 48, rate: 0.85, mag: 8, reload: 2.2, spread: 0.002, range: 280, col: '#6b7280', len: 1, scope: 24 },
    hornet: { type: 'SPRAY', name: 'Uzi Hornet', dmg: 8, rate: 0.058, mag: 35, reload: 1.6, spread: 0.05, range: 60, auto: true, col: '#22252c', len: 0.46 },
    swarm: { type: 'SPRAY', name: 'P90 Swarm', dmg: 9, rate: 0.066, mag: 50, reload: 2.4, spread: 0.04, range: 75, auto: true, col: '#475569', len: 0.56 },
    boom: { type: 'SHOTGUN', name: 'Boomstick', dmg: 9, pellets: 9, rate: 0.95, mag: 6, reload: 2.6, spread: 0.075, range: 40, col: '#8b5a2b', len: 0.8 },
    // only in the cornucopia chests
    flint: { type: 'PISTOL', name: 'Old Flintlock', dmg: 35, rate: 0.8, mag: 2, reload: 2.4, spread: 0.015, range: 70, col: '#6b4423', len: 0.5 },
    insta: { type: 'PISTOL', name: 'InstaShot', dmg: 12, rate: 0.2, mag: 20, reload: 2, spread: 0.008, range: 30, col: '#06b6d4', len: 0.55 },
    dagger: { type: 'LEGENDARY · MELEE', name: 'Dunes Dagger', melee: true, legend: true, dmg: 20, rate: 0.28, range: 3 },
    katana: { type: 'LEGENDARY · KATANA', name: 'Skyliner', melee: true, legend: true, dmg: 60, rate: 0.95, range: 4.3, arc: 0.35, knock: 9 },
    shock: { type: 'LEGENDARY · SHOCKWAVE', name: 'Shockwaver', legend: true, wave: true, rate: 20, range: 12, col: '#7c3aed', len: 0.7 },
  };
  const GUNS = ['eagle', 'viper', 'falcon', 'hawk', 'longshot', 'needle', 'hornet', 'swarm', 'boom'];
  const STARTERS = ['flint', 'needle', 'insta'];
  const BOT_RANK = { pistol: 1, flint: 2, insta: 2.5, eagle: 3, hornet: 4, boom: 4, falcon: 5, viper: 5, swarm: 5, hawk: 5, needle: 5.5, longshot: 6 };   // how much a bot wants each gun
  const info = k => EXTRA[k] || W[k];
  const WAVE_SECS = 6, WAVE_R = 12, WAVE_DPS = 50;   // health lost each second you are caught in it

  /* ═════ networking: Firebase, or an in-memory stand-in when it is unavailable ═════ */
  function localDb() {
    const data = {}, subs = [];
    const get = p => p.reduce((o, k) => (o == null ? undefined : o[k]), data);
    const put = (p, v) => { let o = data; for (let i = 0; i < p.length - 1; i++) o = o[p[i]] || (o[p[i]] = {}); if (v === null || v === undefined) delete o[p[p.length - 1]]; else o[p[p.length - 1]] = JSON.parse(JSON.stringify(v)); };
    const snap = (v, key) => ({ key, val: () => (v === undefined ? null : JSON.parse(JSON.stringify(v))), exists: () => v !== undefined });
    const fire = () => subs.slice().forEach(s => {
      const v = get(s.p);
      if (s.ev === 'value') { const j = JSON.stringify(v === undefined ? null : v); if (j !== s.last) { s.last = j; s.cb(snap(v)); } }
      else Object.keys(v || {}).forEach(k => { if (!s.seen.has(k)) { s.seen.add(k); s.cb(snap(v[k], k)); } });
    });
    let n = 0, queued = false; const later = () => { if (!queued) { queued = true; setTimeout(() => { queued = false; fire(); }, 0); } };
    const ref = p => ({
      child: k => ref(p.concat(String(k).split('/'))),
      set: v => { put(p, v); later(); return Promise.resolve(); },
      update: v => { Object.entries(v).forEach(([k, x]) => put(p.concat(k.split('/')), x)); later(); return Promise.resolve(); },
      remove: () => { put(p, null); later(); return Promise.resolve(); },
      push: v => { const k = 'k' + (++n); if (v !== undefined) { put(p.concat(k), v); later(); } return ref(p.concat(k)); },
      once: () => Promise.resolve(snap(get(p))),
      on: (ev, cb) => { subs.push({ p, ev, cb, seen: new Set(), last: undefined }); later(); },
      off: () => { for (let i = subs.length - 1; i >= 0; i--) if (subs[i].p.join('/').startsWith(p.join('/'))) subs.splice(i, 1); },
      transaction: fn => { const v = fn(get(p) === undefined ? null : get(p)); const ok = v !== undefined; if (ok) { put(p, v); later(); } return Promise.resolve({ committed: ok, snapshot: snap(get(p)) }); },
      onDisconnect: () => ({ remove: () => {}, cancel: () => {} }),
    });
    return { ref: s => ref(s.split('/')) };
  }

  const CSS = `
  body:has(#screen-gunny.active) #chat-bubble,body:has(#screen-gunny.active) #chat-panel{display:none}
  #screen-gunny{position:fixed;inset:0;padding:0;overflow:hidden;background:#0a0d16;color:#fff;user-select:none;font-family:inherit}
  #gg-view,#gg-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  #gg-hud,#gg-ui{position:absolute;inset:0;pointer-events:none}
  #screen-gunny button{font-family:inherit;font-weight:900;color:#fff;cursor:pointer;border:2px solid #ffffff33;border-radius:12px;background:#1d2942;padding:11px 20px;font-size:15px;pointer-events:auto}
  #screen-gunny button:hover{border-color:#ffd23f}
  #screen-gunny input{font-family:inherit;pointer-events:auto;border:2px solid #ffffff44;border-radius:10px;background:#0b1020;color:#fff;padding:10px;font-size:16px}
  .gg-menu{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;justify-content:safe center;gap:12px;text-align:center;overflow-y:auto;background:radial-gradient(circle at 50% 20%,#7c2d12dd,#0a0d16f2 70%);pointer-events:auto;padding:12px}
  .gg-logo{font-size:clamp(40px,10vw,100px);font-weight:900;font-style:italic;line-height:1;background:linear-gradient(#fff3a0,#ff8a00 55%,#e11d48);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 14px #000)}
  #screen-gunny button.gg-big{font-size:24px;padding:14px 46px;background:linear-gradient(#ffb020,#e11d48)}
  .gg-box{background:#0b1020cc;border:1px solid #ffffff22;border-radius:16px;padding:16px 26px;min-width:min(360px,90vw)}
  .gg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;width:min(760px,100%);flex:none}
  .gg-skin{background:#0b1020cc;border:2px solid #ffffff22;border-radius:14px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px}
  .gg-tabs{position:relative;display:grid;grid-template-columns:repeat(3,1fr);width:min(440px,96%);background:#0b1020cc;border-radius:14px;padding:4px;flex:none}
  .gg-tabs i{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/3);border-radius:11px;background:#f97316;transition:transform .25s}
  #screen-gunny .gg-tabs button{position:relative;background:none;border:0;padding:10px 2px;font-size:13px}
  .gg-wpn{background:#0b1020cc;border:2px solid #ffffff22;border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:13px}
  .gg-wpn img{width:100%;max-width:240px}.gg-wpn b{font-size:17px}.gg-wpn em{font-style:normal;font-weight:900;font-size:11px;padding:2px 10px;border-radius:20px;background:#ffffff1f;color:#7dd3fc}
  .gg-wpn.leg{border-color:#ffd23f}.gg-wpn.leg em{color:#ff79e1}.gg-wpn p{margin:4px 0;color:#ffd23f;font-weight:700;line-height:1.4}
  .gg-skin.on{border-color:#ffd23f}.gg-skin img{width:100%;max-width:120px}.gg-skin span{padding:8px 0;font-weight:900;color:#ffd23f}
  #screen-gunny .gg-skin button{padding:7px 12px;font-size:13px}#screen-gunny button:disabled{opacity:.45;cursor:default}
  .gg-code{font-size:52px;font-weight:900;letter-spacing:10px;color:#ffd23f}
  .gg-bars{position:absolute;right:16px;bottom:14px;text-align:right;text-shadow:0 2px 4px #000}
  .gg-hp{width:230px;height:16px;background:#0008;border-radius:8px;overflow:hidden;margin:4px 0 0 auto}.gg-hp i{display:block;height:100%;background:linear-gradient(90deg,#ef4444,#22c55e)}
  .gg-wname{font-size:26px;font-weight:900}.gg-wtype{font-size:11px;letter-spacing:3px;color:#ffd23f}.gg-ammo{font-size:36px;font-weight:900}
  .gg-slots{display:flex;gap:6px;justify-content:flex-end;margin:6px 0}.gg-slots span{font-size:11px;padding:5px 8px;border-radius:7px;background:#0009;border:2px solid transparent}.gg-slots span.on{border-color:#ffd23f}
  .gg-cross{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-50%)}
  .gg-cross:before,.gg-cross:after{content:'';position:absolute;background:#fff;box-shadow:0 0 3px #000}.gg-cross:before{left:10px;top:0;width:2px;height:22px}.gg-cross:after{top:10px;left:0;height:2px;width:22px}
  .gg-hit{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:34px;color:#ff3b3b;font-weight:900;text-shadow:0 0 5px #000}
  .gg-scope{position:absolute;inset:0;display:none;background:radial-gradient(circle at center,transparent 0 31vh,#000 31.5vh)}
  .gg-scope::before,.gg-scope::after{content:'';position:absolute;left:50%;top:50%;background:#000c;transform:translate(-50%,-50%)}
  .gg-scope::before{width:62vh;height:1.5px}.gg-scope::after{width:1.5px;height:62vh}
  .gg-cross.ads{width:5px!important;height:5px!important;border-radius:50%;background:#ff2d2d!important;box-shadow:0 0 6px #ff2d2d}
  .gg-cross.ads::before,.gg-cross.ads::after{display:none!important}
  .gg-top{position:absolute;top:10px;left:50%;transform:translateX(-50%);text-align:center;font-weight:900;text-shadow:0 2px 5px #000;white-space:nowrap}
  .gg-feed{position:absolute;top:10px;right:12px;text-align:right;font-size:13px;font-weight:700;text-shadow:0 1px 4px #000}
  .gg-prompt{position:absolute;left:50%;top:60%;transform:translateX(-50%);text-align:center;font-weight:900;text-shadow:0 2px 6px #000;white-space:nowrap}
  .gg-banner{position:absolute;left:50%;top:13%;transform:translateX(-50%);padding:12px 28px;border-radius:14px;font-size:22px;font-weight:900;text-align:center;border:3px solid #fff;background:linear-gradient(90deg,#f0f,#ff8a00,#ffe600,#00e5ff);color:#111;box-shadow:0 0 40px #ffb000;width:max-content;max-width:90vw}
  .gg-chat{position:absolute;left:10px;bottom:10px;width:min(300px,38vw);font-size:12px}
  @media(max-width:900px){.gg-chat{bottom:auto;top:70px;width:min(260px,60vw)}.gg-log{max-height:90px}}
  .gg-log{max-height:150px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;background:#0007;border-radius:10px 10px 0 0;padding:6px 8px;min-height:60px}
  .gg-log div{word-break:break-word}.gg-log div.leg{background:linear-gradient(90deg,#ff00c8,#ff8a00,#ffe600);color:#111;font-weight:900;border-radius:5px;padding:2px 6px;margin:2px 0}
  #screen-gunny .gg-chat input{width:100%;box-sizing:border-box;border-radius:0 0 10px 10px;font-size:13px;padding:7px}
  .gg-spec{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);text-align:center;font-weight:800;text-shadow:0 1px 4px #000;white-space:nowrap}
  .gg-hurt{position:absolute;inset:0;box-shadow:inset 0 0 160px 50px #d00c;opacity:0}
  .gg-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:auto;background:#0b1020f2;border:2px solid #ffd23f;border-radius:16px;padding:18px 24px;text-align:center;min-width:280px;max-width:min(460px,92vw)}
  .gg-card table{width:100%;border-collapse:collapse}.gg-card td{padding:3px 8px;text-align:left}`;

  const GUNNY = {
    state: 'off', offline: false, threeUrl: THREE_URL,

    /* ═════ menus ═════ */
    open() {
      this.cleanup(); showScreen('gunny');
      if (!document.getElementById('gg-css')) { const s = document.createElement('style'); s.id = 'gg-css'; s.textContent = CSS; document.head.appendChild(s); }
      document.getElementById('screen-gunny').innerHTML = '<div id="gg-view"></div><div id="gg-hud"></div><div id="gg-ui"></div>';
      this.name = document.getElementById('display-username').textContent.trim() || 'Player';
      this.id = 'g' + Math.random().toString(36).slice(2, 9);
      this.walletReady = this.loadWallet();
      this.menu();
    },
    _ui(h) { const e = document.getElementById('gg-ui'); if (e) e.innerHTML = h; },

    /* ═════ weapon guide ═════ */
    async guide() {
      await this.walletReady;
      this.inShop = this.inWardrobe = false; this.inGuide = true;
      if (!window.THREE) {
        this._ui('<div class="gg-menu"><div class="gg-logo" style="font-size:40px">WEAPON GUIDE</div><div>Loading…</div></div>');
        try { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = THREE_URL; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); }); }
        catch (e) { return this.menu('Could not load the weapon guide.'); }
      }
      if (!this.inGuide || this.state !== 'menu') return;
      T = window.THREE;
      try { this._gunPhotos(); } catch (e) { console.error(e); }
      // the words are worked out from the weapons themselves, so they can't fall out of date
      const card = key => {
        const w = W[key], head = HEAD[w.type];
        let dmg = w.wave ? 'Damage: ' + WAVE_DPS + ' every second' : w.pellets ? 'Damage: ' + w.dmg + ' per pellet, up to ' + w.dmg * w.pellets + ' a blast' : 'Damage: ' + w.dmg + (w.melee ? ' per hit' : ' per shot');
        if (!w.melee && !w.wave) dmg += '<br>Headshot: ' + (head || w.dmg * 1.5) + (w.pellets ? ' a blast, within ' + BLAST_HEAD_RANGE + ' m' : '');
        const extra = w.wave ? 'Recharges in ' + w.rate + ' s' : w.melee ? 'Reach: ' + w.range + ' m' : 'Shots before reload: ' + w.mag;
        const power = { dagger: 'POWER: very fast stabs, and you run 12% faster while holding it. Found in Desert Oasis.',
          katana: 'POWER: a long sweeping slash that knocks enemies back. Found in Towering Metropolis.',
          shock: 'POWER: a ' + WAVE_R + ' m shockwave that lasts ' + WAVE_SECS + ' seconds. Anyone else caught in it keeps losing health until they get out. Found in Mittenpill\'s Mansion.' }[key];
        return '<div class="gg-wpn' + (w.legend ? ' leg' : '') + '">' + (this.gunShots && this.gunShots[key] ? '<img alt="' + w.name + '" src="' + this.gunShots[key] + '">' : '') + '<b>' + w.name + '</b><em>' + w.type + '</em><div>' + dmg + '</div><div>' + extra + '</div>' + (power ? '<p>' + power + '</p>' : '') + '</div>';
      };
      const group = (title, keys) => '<h3 style="margin:8px 0 0">' + title + '</h3><div class="gg-grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">' + keys.map(card).join('') + '</div>';
      const of = type => Object.keys(W).filter(k => W[k].type === type && k !== 'flint' && k !== 'insta');
      this._ui('<div class="gg-menu gg-shop"><div class="gg-logo" style="font-size:36px">WEAPON GUIDE</div><div>Everyone has 100 health. Body Armour adds a 50 shield, which headshots go straight through.</div><button onclick="GUNNY.menu()">BACK</button>' +
        group('⭐ LEGENDARIES (2 hidden per match)', Object.keys(W).filter(k => W[k].legend)) + group('🎯 SNIPERS', of('SNIPER')) + group('💨 SPRAY', of('SPRAY')) + group('💥 SHOTGUN', of('SHOTGUN')) +
        group('🔫 RIFLES', of('RIFLE')) + group('PISTOLS', of('PISTOL')) + group('CORNUCOPIA WEAPONS', STARTERS) + group('MELEE', of('MELEE')) + '</div>');
    },
    // a side-on picture of every weapon, taken once
    _gunPhotos() { if (!this.gunShots) this.gunShots = this._shootGuns(Object.keys(W)); },
    // pictures of the given weapons, wearing whatever texture texOf says
    _shootGuns(keys, texOf) {
      T = window.THREE;
      const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(400, 200, false); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.8;
      const scene = new T.Scene(); scene.add(new T.HemisphereLight(0xffffff, 0x444466, 0.7));
      for (const [x, y, z, i] of [[4, 3, 1, 0.9], [3, -1, -3, 0.35]]) { const l = new T.DirectionalLight(0xffffff, i); l.position.set(x, y, z); scene.add(l); }
      const shots = {};
      for (const key of keys) {
        const m = this._gunModel(key, texOf && texOf(key));
        if (key === 'dagger' || key === 'katana') m.rotation.set(-1.15, Math.PI / 2, 0);   // flat side on, laid across the picture
        m.traverse(o => { if (o.material && o.material.emissiveIntensity) o.material.emissiveIntensity *= 0.35; });
        m.traverse(o => { if (o.material) o.material.metalness = Math.min(o.material.metalness, 0.4); });   // no sky to reflect here
        scene.add(m); m.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(m), c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
        const half = Math.max(size.z, size.y * 2, 0.3) * 0.58, cam = new T.OrthographicCamera(-half, half, half / 2, -half / 2, 0.1, 20);
        cam.position.set(c.x + 3, c.y + 0.6, c.z - 0.6); cam.lookAt(c);
        r.render(scene, cam); shots[key] = r.domElement.toDataURL(); scene.remove(m);
        m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      }
      r.dispose(); r.forceContextLoss(); return shots;
    },
    setSens(v) {
      this.sens = Math.min(3, Math.max(0.2, +v || 1));
      try { localStorage.setItem('gunnySens', this.sens); } catch (e) {}
      const o = document.getElementById('gg-sensv'); if (o) o.textContent = this.sens.toFixed(1);
    },
    _db() { if (this.offline || typeof getDb !== 'function' || !getDb()) return this._local || (this._local = localDb()); return getDb(); },
    _me() { return { n: this.name, s: this.wallet.skin, w: this._look(), v: this._vip() }; },
    async host(pub) {
      const db = this._db();
      try {
        let code, ref;
        for (let i = 0; i < 8; i++) { code = String(1000 + (Math.random() * 9000 | 0)); ref = db.ref('gunny/' + code); if (!(await ref.once('value')).exists()) break; }
        this.code = code; this.ref = ref; this.isHost = true;
        await this.walletReady;
        this.isPublic = !!(pub && this._tier()); this.max = this.isPublic ? GUNNY_VIP.tiers[this._tier()].party : MAX_PLAYERS;
        await ref.set({ host: this.id, state: 'lobby', max: this.max, players: { [this.id]: this._me() } });
        ref.onDisconnect().remove();
        if (this.isPublic) { this.listing = db.ref('gunny/public/' + code); this.listing.onDisconnect().remove(); this._announceStart(); }
        this._enterRoom();
      } catch (e) { console.error(e); this.playPage('Could not create the club. Check your connection.'); }
    },
    async join(pick) {
      const code = String(pick || document.getElementById('gg-code').value || '').trim(), db = this._db();
      if (!/^\d{4}$/.test(code)) return this.playPage('Type the 4-digit club code.');
      try {
        const ref = db.ref('gunny/' + code), d = (await ref.once('value')).val();
        if (!d || !d.host) { if (pick) db.ref('gunny/public/' + code).remove(); return this.playPage('No club with that code.'); }
        const max = Math.min(MAX_PLAYERS, d.max || MAX_PLAYERS);
        if (Object.keys(d.players || {}).length >= max) return this.playPage('That club is full.');
        this.code = code; this.ref = ref; this.isHost = false; this.max = max;
        await this.walletReady;
        await ref.child('players/' + this.id).set(this._me());
        ref.child('players/' + this.id).onDisconnect().remove(); ref.child('pos/' + this.id).onDisconnect().remove();
        this._enterRoom();
      } catch (e) { console.error(e); this.playPage('Could not join. Check your connection.'); }
    },
    _enterRoom() {
      this.state = 'lobby'; this.players = {}; this.game = 0; this._stopParties();
      this.ref.child('host').on('value', s => { if (!s.val() && this.ref) this.menu('The host closed the club.'); });
      this.ref.child('players').on('value', s => { this.players = s.val() || {}; this._listParty(); if (this.state === 'lobby') this._lobby(); });
      this.ref.child('match').on('value', s => { const m = s.val(); if (m && m.n !== this.game) this._startMatch(m); else if (m && m.over && this.state === 'play') this._showResults(m); });
      this.ref.child('chat').on('child_added', s => { const c = s.val(); this._chat(c.n, c.t, c.k); });
      this._lobby();
    },
    _lobby() {
      const ps = Object.entries(this.players);
      this._ui('<div class="gg-menu"><div class="gg-logo" style="font-size:40px">' + (this.isPublic ? 'PUBLIC CLUB' : 'YOUR CLUB') + '</div><div>' + (this.isPublic ? 'Anyone can join from the PLAY screen, or with this code' : 'Share this code with friends') + '</div><div class="gg-code">' + this.code + '</div><div style="font-weight:800">' + ps.length + ' / ' + this.max + ' players</div><div class="gg-box">' +
        ps.map(([id, p]) => '<div>' + (p.bot ? '🤖 ' : '🎯 ') + this._nameHtml(id) + (id === this.id ? ' (you)' : '') + '</div>').join('') + '</div>' +
        (this.isHost ? '<div>Add bots:<br>' + BOTS.map((b, i) => '<button onclick="GUNNY.toggleBot(' + i + ')">' + (this.players['bot' + i] ? '✅ ' : '➕ ') + b + '</button> ').join('') + '</div><button class="gg-big" onclick="GUNNY.startGame()">▶ START GAME</button>' : '<div>Waiting for the host to start…</div>') +
        '<button onclick="GUNNY.menu()">LEAVE CLUB</button></div>');
    },
    toggleBot(i) { if (!this.isHost) return; const r = this.ref.child('players/bot' + i); if (this.players['bot' + i]) { r.remove(); this.ref.child('pos/bot' + i).remove(); } else if (Object.keys(this.players).length < this.max) r.set({ n: BOTS[i], bot: true }); },
    startGame(map) {
      if (!this.isHost) return;
      const list = GUNNY_MAPS.list, choices = list.filter(m => m.key !== this.lastMap), key = map || choices[(Math.random() * choices.length) | 0].key;
      this.lastMap = key; this._listParty(true);
      this.ref.update({ ev: null, open: null, taken: null, drops: null, pos: null, match: { n: (this.game || 0) + 1, map: key, seed: (Math.random() * 1e9) | 0, ids: Object.keys(this.players).slice(0, this.max) } });
    },

    /* ═════ match setup ═════ */
    _startMatch(m) {
      this.game = m.n; this.state = 'loading';
      this._ui('<div class="gg-menu"><div class="gg-logo" style="font-size:38px">' + esc(GUNNY_MAPS.list.find(x => x.key === m.map).name) + '</div><div>Loading the map…</div></div>');
      const go = () => { T = window.THREE; if (this.game !== m.n || !this.ref) return; setTimeout(() => { if (this.game !== m.n || !this.ref) return; try { this._build(m); } catch (e) { console.error(e); this.menu('Could not start the 3D engine on this device.'); } }, 30); };
      if (window.THREE) return go();
      const s = document.createElement('script'); s.src = THREE_URL; s.onload = go; s.onerror = () => { s.remove(); this.menu('Could not load the 3D library.'); }; document.head.appendChild(s);
    },
    _build(m) {
      this._stopWorld();
      T.ColorManagement.legacyMode = false;
      const view = document.getElementById('gg-view'), w = view.clientWidth || innerWidth, h = view.clientHeight || innerHeight;
      const r = this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6)); r.setSize(w, h, false);
      r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.9; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.autoClear = false;
      view.appendChild(r.domElement);
      const sc = this.scene = new T.Scene();
      const map = this.map = GUNNY_MAPS.build(T, sc, m.map, m.seed, (m.ids || Object.keys(this.players)).length);
      this._environment(map);
      this.camera = new T.PerspectiveCamera(FOV, w / h, 0.08, 1200); this.camera.rotation.order = 'YXZ';
      this.vm = new T.Scene(); this.vmCam = new T.PerspectiveCamera(55, w / h, 0.02, 10);
      this.vm.add(new T.HemisphereLight(0xffffff, 0x444450, 1.1)); const vl = new T.DirectionalLight(0xfff0d0, 1.6); vl.position.set(1, 2, 1.5); this.vm.add(vl); this.vm.environment = sc.environment;
      this.vmRoot = new T.Group(); this.vm.add(this.vmRoot);
      this._plan(m.seed);
      // game state
      this.t = 0; this.ents = {}; this.scores = {}; this.fx = []; this.waves = []; this.keys = {}; this.items = {}; this.takenSet = {}; this.opened = {}; this.over = false; this.earned = 0;
      this.roster = m.ids || Object.keys(this.players); this.glow = false; this.out = {}; this.elim = null; this.specId = null; this.card = false; this.selfAv = null;
      this.me = { id: this.id, n: this.name, hp: 100, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, dead: 0, ground: true, eye: EYE, crouch: false, shield: 0, tokens: 0 };
      this._loadout(); this._respawn(this.me);
      // who stands on which podium: the same shuffle on every screen
      const mix = GUNNY_MAPS.rng(m.seed ^ 0x90d), order = this.roster.map(id => [mix(), id]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
      this._toPodium(this.me, order);
      for (const s of this.map.loose.keys()) if (this.plan.loose[s]) this._addItem('L' + s, this.plan.loose[s], this.map.loose[s]);
      this.plan.legends.forEach((p, i) => this._addItem('G' + i, this.map.def.legend, p));
      this.botBrain = {};
      if (this.isHost) Object.entries(this.players).filter(([, p]) => p.bot).forEach(([id, p], i) => {
        const b = { id, n: p.n, hp: 100, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dead: 0, shield: 0, tokens: 0, w: 'pistol', gun: 'pistol', path: [], cool: 1, think: 0, see: 0 };
        this._respawn(b); this.botBrain[id] = b; this._toPodium(b, order);
        // half of them rush the chests, the rest run for cover
        const chest = map.containers.filter(c => c.arena).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
        if (i % 2 === 0) b.path = [{ x: map.centre.x + Math.sin(chest.angle) * 4.1, z: map.centre.z + Math.cos(chest.angle) * 4.1 }];
        else b.goal = { x: b.x + (b.x - map.centre.x) * 3, z: b.z + (b.z - map.centre.z) * 3 };
      });
      this._hud(); this._bind(r.domElement); this._netOn(m);
      this.state = 'play'; this._ui('');
      this._chat('', 'Map: ' + map.def.name + ' — the Legendary is the ' + W[map.def.legend].name + '!', 'sys');
      this._chat('', 'One life! Grab loot or run. Right-click to open and pick up · ' + this.keyName('drop') + ' drop', 'sys'); this.graceShown = null;
      if (!this.roster.includes(this.id)) { this.me.dead = 1e9; this.inv = ['fists', null, null, null]; this.slot = 0; this._equip(); this.out[this.id] = true; this._eliminated('The match had already started'); }
      let last = performance.now();
      const loop = now => {
        if (!this.renderer) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        try { this._step(dt); this._render(); } catch (e) { console.error(e); }
        this._raf = requestAnimationFrame(loop);
      };
      this._raf = requestAnimationFrame(loop);
    },
    _toPodium(e, order) {
      const p = this.map.pods[order.indexOf(e.id)], c = this.map.centre; if (!p) return;
      e.x = p.x; e.y = p.y; e.z = p.z; e.ground = true; e.yaw = Math.atan2(p.x - c.x, p.z - c.z);   // facing the cornucopia
    },
    // what is hidden where. Same seed, same answer on every screen.
    _plan(seed) {
      const R = GUNNY_MAPS.rng(seed ^ 0x5eed), map = this.map;
      const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
      let pool = [];
      const middle = map.containers.map((c, i) => i).filter(i => map.containers[i].arena);
      for (let tries = 0; tries < 60 && pool.length < 9; tries++) { pool = []; GUNS.filter(g => !STARTERS.includes(g)).forEach(g => { const n = (R() * 4) | 0; for (let i = 0; i < n; i++) pool.push(g); }); }
      const plan = this.plan = { cont: {}, loose: {}, legends: [] };
      // the eight cornucopia chests: 3 Flintlocks, 3 Scout Needles and 2 InstaShots
      const middleGuns = shuffle(['flint', 'flint', 'flint', 'needle', 'needle', 'needle', 'insta', 'insta']);
      middle.forEach((i, n) => { plan.cont[i] = middleGuns[n % middleGuns.length]; });
      const conts = shuffle(map.containers.map((c, i) => i).filter(i => !middle.includes(i))), spots = shuffle(map.legends.concat(map.loose.filter((p, i) => i % 2)));
      // two legendaries: each is either inside a random container or lying somewhere new
      for (let n = 0; n < 2; n++) { if (R() < 0.5 && conts.length) plan.cont[conts.pop()] = map.def.legend; else plan.legends.push(spots.pop()); }
      for (let n = 0; n < TOKENS && conts.length; n++) plan.cont[conts.pop()] = 'token';
      const slots = shuffle(conts.map(i => ['cont', i]).concat(map.loose.map((p, i) => ['loose', i]).filter(([, i]) => !plan.legends.includes(map.loose[i]))));
      slots.forEach(([k, i], n) => { plan[k][i] = pool[n] || (R() < 0.6 ? 'med' : 'armor'); });
    },
    _environment(map) {
      const s = map.sky, sc = this.scene, top = new T.Color(s.top), hor = new T.Color(s.hor);
      const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: top }, hor: { value: hor }, sun: { value: new T.Vector3(0.45, 0.6, 0.3).normalize() } },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sun; varying vec3 vP; void main(){ vec3 d = normalize(vP); vec3 c = mix(hor, top, pow(clamp(d.y,0.0,1.0),0.55)); float s = max(dot(d,sun),0.0); c += vec3(1.0,0.9,0.7)*(pow(s,800.0)*5.0 + pow(s,12.0)*0.25); gl_FragColor = vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
      sc.add(new T.Mesh(new T.SphereGeometry(900, 32, 16), skyMat));
      sc.fog = new T.Fog(hor, s.fog[0], s.fog[1]);
      sc.add(new T.HemisphereLight(s.hemi[0], s.hemi[1], s.hemi[2]));
      const sun = this.sun = new T.DirectionalLight(s.sun, s.sunI); sun.position.set(45, 60, 30); sun.castShadow = !map.indoor; sun.shadow.mapSize.set(2048, 2048);
      const c = sun.shadow.camera; c.left = c.bottom = -45; c.right = c.top = 45; c.near = 1; c.far = 220; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sc.add(sun, sun.target);
      const pm = new T.PMREMGenerator(this.renderer), tmp = new T.Scene(); tmp.add(new T.Mesh(new T.SphereGeometry(100, 32, 16), skyMat));
      if (map.indoor) for (let i = 0; i < 10; i++) { const p = new T.Mesh(new T.SphereGeometry(6, 8, 8), new T.MeshBasicMaterial({ color: '#ffcf8a' })); p.position.set(Math.cos(i) * 60, 30, Math.sin(i) * 60); tmp.add(p); }
      else for (let i = 0; i < 24; i++) { const hh = 8 + (i * 7) % 22, p = new T.Mesh(new T.BoxGeometry(12, hh, 6), new T.MeshBasicMaterial({ color: map.def.key === 'city' ? ['#31466b', '#8a6b4a', '#5a6f8f'][i % 3] : '#b9925c' })); p.position.set(Math.cos(i / 24 * 6.283) * 80, hh / 2 - 6, Math.sin(i / 24 * 6.283) * 80); p.lookAt(0, hh / 2 - 6, 0); tmp.add(p); }
      this._env = pm.fromScene(tmp, 0.03); sc.environment = this._env.texture; pm.dispose();
    },

    /* ═════ weapons, models, items ═════ */
    _gunModel(key, tex) {
      const g = this._gunShape(key); if (tex) GUNNY_VIP.paint(T, g, tex); return g;
    },
    _gunShape(key) {
      const g = new T.Group(), w = W[key], M = (c, m = 0.7, r = 0.35, o) => new T.MeshStandardMaterial(Object.assign({ color: c, metalness: m, roughness: r }, o));
      const box = (mat, sx, sy, sz, x, y, z, p = g) => { const o = new T.Mesh(new T.BoxGeometry(sx, sy, sz), mat); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
      const tube = (mat, rad, len, x, y, z) => { const o = new T.Mesh(new T.CylinderGeometry(rad, rad, len, 12), mat); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; };
      const dark = M('#1b1d22'), steel = M('#c7ced8', 1, 0.18), gold = M('#e8b830', 1, 0.22), wood = M('#6e431f', 0.1, 0.6);
      if (key === 'med') { box(M('#f4f4f4', 0.1, 0.5), 0.4, 0.26, 0.3, 0, 0, 0); box(M('#e11d48', 0, 0.5), 0.22, 0.02, 0.07, 0, 0.14, 0); box(M('#e11d48', 0, 0.5), 0.07, 0.02, 0.22, 0, 0.14, 0); return g; }
      if (key === 'armor') { const v = M('#2563eb', 0.5, 0.35, { emissive: '#1e3a8a' }); box(v, 0.34, 0.36, 0.12, 0, 0, 0); box(v, 0.09, 0.14, 0.12, -0.12, 0.24, 0); box(v, 0.09, 0.14, 0.12, 0.12, 0.24, 0); box(steel, 0.2, 0.05, 0.14, 0, -0.05, 0); return g; }
      if (key === 'token') { const coin = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.05, 28), M('#22c55e', 0.8, 0.25, { emissive: '#16a34a', emissiveIntensity: 0.9 })); coin.rotation.x = Math.PI / 2; g.add(coin); box(M('#ffffff', 0.1, 0.4), 0.2, 0.055, 0.07, 0, 0, 0); box(M('#ffffff', 0.1, 0.4), 0.055, 0.2, 0.07, 0, 0, 0); return g; }
      if (key === 'fists') { const k = this.wallet && this.wallet.skin !== 'recruit' ? GUNNY_SKINS.get(this.wallet.skin) : null, paw = k && k.acc === 'panda'; for (const s of [-1, 1]) { box(M(paw ? k.dark : k ? k.face : '#e0ac86', 0, 0.8), 0.11, 0.11, 0.15, s * 0.3, -0.03, -0.1); box(M(paw ? k.dark : k ? k.suit : '#27324a', 0.1, 0.8), 0.13, 0.13, 0.35, s * 0.32, -0.05, 0.14); } return g; }
      if (key === 'dagger') {
        const sh = new T.Shape(); sh.moveTo(-0.045, 0); sh.quadraticCurveTo(-0.07, 0.2, 0.05, 0.42); sh.quadraticCurveTo(0.03, 0.2, 0.05, 0);
        const blade = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), M('#ffe7a8', 1, 0.12, { emissive: '#a66a00', emissiveIntensity: 0.45 }));
        blade.position.set(0, 0.07, -0.008); g.add(blade); box(gold, 0.17, 0.04, 0.05, 0, 0.06, 0); box(wood, 0.05, 0.15, 0.04, 0, -0.04, 0); box(gold, 0.07, 0.04, 0.05, 0, -0.13, 0); box(M('#22d3ee', 0.3, 0.1, { emissive: '#0891b2' }), 0.03, 0.03, 0.06, 0, 0.06, 0); return g;
      }
      if (key === 'katana') {
        for (let i = 0; i < 10; i++) { const s = box(M('#eef4ff', 1, 0.06, { emissive: '#3b82f6', emissiveIntensity: 0.35 }), 0.04, 0.105, 0.012, -(i * i) * 0.0011, 0.14 + i * 0.1, 0); s.rotation.z = i * 0.022; }
        box(gold, 0.13, 0.025, 0.11, 0, 0.08, 0); box(M('#141414', 0.2, 0.6), 0.05, 0.28, 0.045, 0, -0.08, 0); for (let i = 0; i < 5; i++) box(gold, 0.053, 0.012, 0.048, 0, -0.19 + i * 0.05, 0); return g;
      }
      const L = w.len, body = M(w.col, 0.65, 0.34);
      box(body, 0.075, 0.12, L * 0.62, 0, 0, 0); box(dark, 0.06, 0.03, L * 0.5, 0, 0.07, -0.02);
      tube(dark, w.type === 'SHOTGUN' ? 0.03 : 0.018, L * 0.55, 0, 0.02, -L * 0.52); tube(dark, 0.028, 0.06, 0, 0.02, -L * 0.8);
      box(dark, 0.055, 0.17, 0.075, 0, -0.12, L * 0.16).rotation.x = 0.28;
      if (w.type !== 'PISTOL') { box(w.type === 'SHOTGUN' || key === 'viper' ? wood : body, 0.065, 0.1, L * 0.3, 0, -0.03, L * 0.42); box(dark, 0.07, 0.14, 0.04, 0, -0.04, L * 0.58); box(w.type === 'SHOTGUN' ? wood : dark, 0.08, 0.07, L * 0.26, 0, -0.04, -L * 0.3); }
      if (w.type === 'RIFLE' || w.type === 'SPRAY') box(dark, 0.05, w.type === 'SPRAY' ? 0.26 : 0.2, 0.09, 0, -0.16, -L * 0.04).rotation.x = -0.2;
      if (w.type === 'SNIPER') { tube(dark, 0.042, L * 0.34, 0, 0.14, 0); tube(steel, 0.05, 0.02, 0, 0.14, -L * 0.17); box(dark, 0.02, 0.06, 0.03, 0, 0.09, 0.06); box(dark, 0.02, 0.06, 0.03, 0, 0.09, -0.08); }
      else { box(dark, 0.012, 0.045, 0.02, 0, 0.1, -L * 0.28); box(dark, 0.045, 0.035, 0.02, 0, 0.1, L * 0.18); }
      if (key === 'eagle') box(gold, 0.08, 0.02, L * 0.6, 0, 0.055, 0);
      if (key === 'shock') { const glow = M('#d8b4fe', 0.2, 0.2, { emissive: '#a855f7', emissiveIntensity: 2 }); for (let i = 0; i < 3; i++) { const o = new T.Mesh(new T.TorusGeometry(0.085 - i * 0.012, 0.014, 8, 24), glow); o.position.set(0, 0.02, -L * 0.45 - i * 0.1); g.add(o); } const orb = new T.Mesh(new T.SphereGeometry(0.06, 16, 12), glow); orb.position.set(0, 0.02, -L * 0.82); g.add(orb); }
      return g;
    },
    _label(key) {
      const w = info(key);
      const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
      g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#000'; g.font = 'bold 62px Arial Black, Arial'; g.strokeText(w.name, 256, 70); g.fillStyle = w.legend ? '#ffd23f' : '#fff'; g.fillText(w.name, 256, 70);
      g.font = 'bold 34px Arial'; g.strokeText(w.type, 256, 122); g.fillStyle = w.legend ? '#ff79e1' : '#7dd3fc'; g.fillText(w.type, 256, 122);
      const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
      const s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.scale.set(1.9, 0.6, 1); return s;
    },
    _addItem(id, key, p, ammo) {
      if (this.items[id] || this.takenSet[id]) return;
      const g = new T.Group(), m = this._gunModel(key); m.scale.setScalar(W[key] && W[key].melee ? 1.4 : 1.25); g.add(m);
      if (W[key] && W[key].melee) m.position.y = -0.2;
      const l = this._label(key); l.position.y = 0.75; g.add(l);
      if (W[key] && W[key].legend) { const beam = new T.Mesh(new T.CylinderGeometry(0.28, 0.4, 3.4, 20, 1, true), new T.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); beam.position.y = 1.1; g.add(beam); }
      g.position.set(p.x, p.y + 0.55, p.z); this.scene.add(g);
      this.items[id] = { id, key, g, m, x: p.x, y: p.y, z: p.z, ammo };
    },
    _dropItem(id) { const it = this.items[id]; if (!it) return; this.scene.remove(it.g); delete this.items[id]; },
    _loadout() { this.inv = ['fists', 'pistol', null, null]; this.ammo = [0, W.pistol.mag, 0, 0]; this.slot = 1; this.cool = 0.3; this.waveCool = 0; this.reloading = 0; this.scoped = false; this.aimHeld = false; this._equip(); },
    _equip() {
      if (!this.vmRoot) return;
      this.vmRoot.clear(); this.reloading = 0; this.scoped = false; this.aimToggle = false; this.ads = 0; this.swing = 0;
      const key = this.inv[this.slot] || 'fists', m = this.vmModel = this._gunModel(key, this._myTex(key));
      if (key === 'dagger') { m.position.set(0.24, -0.2, -0.45); m.rotation.set(-0.5, 0, 0.35); }
      else if (key === 'katana') { m.position.set(0.3, -0.34, -0.55); m.rotation.set(-0.6, -0.2, 0.5); }
      else if (key === 'fists') m.position.set(0, -0.24, -0.45);
      else { m.position.set(0.24, -0.24, -0.66 - W[key].len * 0.22); m.scale.setScalar(0.85); }
      this.vmBase = { p: m.position.clone(), r: m.rotation.clone() };
      this.vmRoot.add(m);
      this.flash = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), new T.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      if (!W[key].melee) { this.flash.position.set(0, 0.02, -W[key].len * 0.86); this.flash.scale.set(1, 1, 2.2); m.add(this.flash); }
    },
    _setSlot(i) { if (this.inv[i] && i !== this.slot) { this.slot = i; this.cool = Math.max(this.cool, 0.25); this._equip(); this._sound(300, 0.05, 'square', 0.04); } },

    /* ═════ other players and bots ═════ */
    _avatar(name, bot, skin, wear, vip) {
      const rig = GUNNY_SKINS.body(T, skin, bot ? name : null), { g, legs, arms, head, hold } = rig;
      GUNNY_WARDROBE.shoulders(T, rig); GUNNY_WARDROBE.dress(T, rig, wear);
      const c = GUNNY_VIP.tagCanvas((bot ? '🤖 ' : '') + name, vip);
      const tag = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); tag.material.map.encoding = T.sRGBEncoding; tag.scale.set(2.4, 0.375, 1); tag.position.y = 2.18; g.add(tag);
      g.traverse(o => { if (o.isMesh) o.layers.enable(1); });
      this.scene.add(g);
      return Object.assign(rig, { tag, weapon: null, walk: 0, lx: 0, lz: 0 });
    },
    _trail(p) {
      const blend = { transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false };   // plain blending, so it stays a strong blue even on bright sand
      for (let i = 0; i < 2; i++) {   // glowing blue puffs hanging in the air
        const m = new T.Mesh(new T.SphereGeometry(0.1 + Math.random() * 0.07, 8, 6), new T.MeshBasicMaterial(Object.assign({ color: i ? '#00c8ff' : '#0a3cff' }, blend)));
        m.position.set(p.x + (Math.random() - 0.5) * 0.55, p.y + 0.08 + Math.random() * 0.45, p.z + (Math.random() - 0.5) * 0.55); this.scene.add(m);
        this.fx.push({ o: m, t: 1.5, life: 1.5, grow: -0.5 });
      }
      const r = new T.Mesh(new T.CircleGeometry(0.4, 14), new T.MeshBasicMaterial(Object.assign({ color: '#0b6bff', side: T.DoubleSide }, blend)));   // and a streak on the ground
      r.rotation.x = -Math.PI / 2; r.position.set(p.x, p.y + 0.04, p.z); this.scene.add(r);
      this.fx.push({ o: r, t: 2.2, life: 2.2, grow: -0.3 });
    },
    _syncAvatar(e, dt) {
      const a = e.av || (e.av = this._avatar(e.n, e.bot, e.skin, e.wear, e.vip));
      a.g.rotation.y -= a.spin || 0; a.spin = 0;   // take last frame's emote spin back off
      if (a.weapon !== e.w) { a.weapon = e.w; a.hold.clear(); if (e.w && e.w !== 'fists' && W[e.w]) a.hold.add(this._gunModel(e.w, (GUNNY_VIP.clean(e.vip) || { x: {} }).x[e.w])); }
      const k = e.local ? 1 : Math.min(1, dt * 14);
      const far = Math.hypot(e.x - a.g.position.x, e.z - a.g.position.z) > 6;
      a.g.position.x = far ? e.x : lerp(a.g.position.x, e.x, k); a.g.position.z = far ? e.z : lerp(a.g.position.z, e.z, k); a.g.position.y = lerp(a.g.position.y, e.y, Math.max(k, 0.5));
      let d = e.yaw - a.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); a.g.rotation.y += d * k;
      const moved = Math.hypot(a.g.position.x - a.lx, a.g.position.z - a.lz); a.lx = a.g.position.x; a.lz = a.g.position.z;
      a.walk += Math.min(moved, 0.4) * 3.2;
      const sw = moved > 0.005 ? Math.sin(a.walk) * 0.7 : 0; a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw;
      if (a.trail && moved > 0.008 && !e.dead && this.scene) { a.trailD = (a.trailD || 0) + moved; if (a.trailD > 0.1) { a.trailD = 0; this._trail(a.g.position); } }   // the octopus leaves a blue trail
      a.arms.rotation.x = e.pitch || 0; a.head.rotation.x = (e.pitch || 0) * 0.6;
      a.g.visible = !e.dead; a.g.scale.y = lerp(a.g.scale.y, e.crouch ? 0.7 : 1, Math.min(1, dt * 14));
      if (e.emote === 'roar' && a.emote !== 'roar') this._roar(Math.hypot(e.x - this.me.x, e.z - this.me.z));
      GUNNY_WARDROBE.animate(a, e.emote || '', dt, this.t, moved > 0.005);
    },

    /* ═════ HUD, chat, sound ═════ */
    _hud() {
      document.getElementById('gg-hud').innerHTML = '<div class="gg-hurt" id="gg-hurt"></div><div class="gg-spec" id="gg-spec"></div><div class="gg-scope" id="gg-scope"></div><div class="gg-cross" id="gg-cross"></div><div class="gg-hit" id="gg-hit"></div>' +
        '<div class="gg-top" id="gg-top"></div><div class="gg-feed" id="gg-feed"></div><div class="gg-prompt" id="gg-prompt"></div><div class="gg-banner" id="gg-banner" style="display:none"></div>' +
        '<div class="gg-bars"><div class="gg-wname" id="gg-wname"></div><div class="gg-wtype" id="gg-wtype"></div><div class="gg-ammo" id="gg-ammo"></div><div class="gg-slots" id="gg-slots"></div><div id="gg-extra"></div><div id="gg-hpt"></div><div class="gg-hp"><i id="gg-hp"></i></div></div>' +
        '<div class="gg-chat"><div class="gg-log" id="gg-log"></div><input id="gg-say" maxlength="100" placeholder="Game chat — press Enter to type" autocomplete="off"></div>';
      const i = document.getElementById('gg-say');
      i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const t = i.value.trim(); i.value = ''; i.blur(); if (t && this.ref) this.ref.child('chat').push({ n: this.name, t }); } else if (e.key === 'Escape') { i.value = ''; i.blur(); } });
      (this.chatLog || []).forEach(c => this._chatLine(...c));
    },
    _chat(n, t, k) { (this.chatLog || (this.chatLog = [])).push([n, t, k]); if (this.chatLog.length > 30) this.chatLog.shift(); this._chatLine(n, t, k); },
    _chatLine(n, t, k) {
      const log = document.getElementById('gg-log'); if (!log) return;
      const d = document.createElement('div'); if (k === 'leg') d.className = 'leg';
      d.innerHTML = n ? '<b style="color:#7dd3fc">' + esc(n) + ':</b> ' + esc(t) : '<i>' + esc(t) + '</i>';
      log.appendChild(d); while (log.children.length > 8) log.firstChild.remove();
    },
    _banner(html, secs) { const b = document.getElementById('gg-banner'); if (!b) return; b.innerHTML = html; b.style.display = 'block'; this.bannerT = secs; },
    _feed(t) { const f = document.getElementById('gg-feed'); if (!f) return; const d = document.createElement('div'); d.textContent = t; f.appendChild(d); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => d.remove(), 6000); },
    _sound(freq, dur, type = 'sawtooth', vol = 0.12, noise = false) {
      try {
        const a = this.audio || (this.audio = new (window.AudioContext || window.webkitAudioContext)());
        const t = a.currentTime, g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); g.connect(a.destination);
        if (noise) { if (!this.noiseBuf) { this.noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = a.createBufferSource(), f = a.createBiquadFilter(); s.buffer = this.noiseBuf; f.type = 'lowpass'; f.frequency.value = freq; s.connect(f); f.connect(g); s.start(t); s.stop(t + dur); }
        else { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.4), t + dur); o.connect(g); o.start(t); o.stop(t + dur); }
      } catch (e) {}
    },
    _bang(key, dist = 0) { const v = 0.22 / (1 + dist / 12), t = W[key].type; if (W[key].melee) return this._sound(2400, 0.14, 'sine', v * 0.6, true); this._sound(t === 'SNIPER' ? 900 : t === 'SHOTGUN' ? 700 : t === 'SPRAY' ? 2600 : 1700, t === 'SNIPER' ? 0.5 : t === 'SHOTGUN' ? 0.35 : 0.13, 'square', v, true); },

    /* ═════ input ═════ */
    _bind(cv) {
      const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
      const kd = e => {
        if (typing()) return;
        const code = this._canon(e.code);
        if (e.ctrlKey || e.metaKey) e.preventDefault();   // stop Ctrl+S, Ctrl+D, Ctrl+R and friends
        if (e.code === 'Enter') { e.preventDefault(); if (document.pointerLockElement) document.exitPointerLock(); const i = document.getElementById('gg-say'); if (i) i.focus(); return; }
        if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code) || code !== e.code) e.preventDefault();
        if (!code) return;
        this.keys[code] = true;
        if (e.repeat) return;
        if (/^Digit[1-4]$/.test(code)) this._setSlot(+code.slice(5) - 1);
        if (code === 'KeyR') this._reload();
        if (code === 'KeyE') this.aimToggle = !this.aimToggle;
        if (code === 'KeyF') this._interact();
        if (code === 'KeyQ') this._drop();
        this._emoteKey(code);
        if (this.elim === 'spec' && (code === 'ArrowRight' || code === 'ArrowLeft')) this._nextSpec();
        if (code === 'Tab') this._board(true);
      };
      const ku = e => { const code = this._canon(e.code); if (!code) return; this.keys[code] = false; if (code === 'Tab') this._board(false); };
      let drag = null;
      const md = e => {
        if (typing()) document.activeElement.blur();
        if (this.elim) { if (this.elim === 'spec' && e.button === 0) this._nextSpec(); return; }
        this._fullscreen();
        if (!document.pointerLockElement && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (x) {} }
        if (e.button === 2) { if (this.card || this._aimed()) this._interact(); else { this.aimHeld = true; drag = { x: e.clientX, y: e.clientY }; } } else if (e.button === 0) { this.firing = true; this.clicked = true; drag = { x: e.clientX, y: e.clientY }; }
      };
      const mu = e => { if (e.button === 0) this.firing = false; if (e.button === 2) this.aimHeld = false; if (!e.buttons) drag = null; };
      const mm = e => {
        let dx = 0, dy = 0;
        if (document.pointerLockElement === cv) { dx = e.movementX; dy = e.movementY; } else if (drag) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; }
        const s = 0.0023 * (this.sens || 1) * (this.scoped ? (W[this.inv[this.slot]].scope ? 0.3 : 0.6) : 1);
        this.me.yaw -= dx * s; this.me.pitch = clamp(this.me.pitch - dy * s, -1.45, 1.45);
      };
      const wheel = e => { e.preventDefault(); const d = e.deltaY > 0 ? 1 : -1; for (let k = 1; k <= 4; k++) { const i = (this.slot + d * k + 8) % 4; if (this.inv[i]) { this._setSlot(i); break; } } };
      const guard = e => { if (this.state === 'play') { e.preventDefault(); e.returnValue = ''; } };
      window.addEventListener('beforeunload', guard);
      const ctx = e => e.preventDefault(), blur = () => { this.keys = {}; this.firing = false; this.aimHeld = false; };
      const resize = () => { const v = document.getElementById('gg-view'); if (!this.renderer || !v || !v.clientWidth) return; this.renderer.setSize(v.clientWidth, v.clientHeight, false); for (const c of [this.camera, this.vmCam]) { c.aspect = v.clientWidth / v.clientHeight; c.updateProjectionMatrix(); } };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); document.addEventListener('mouseup', mu); document.addEventListener('mousemove', mm); window.addEventListener('blur', blur); window.addEventListener('resize', resize);
      cv.addEventListener('mousedown', md); cv.addEventListener('contextmenu', ctx); cv.addEventListener('wheel', wheel, { passive: false });
      this._off = () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); document.removeEventListener('mouseup', mu); document.removeEventListener('mousemove', mm); window.removeEventListener('blur', blur); window.removeEventListener('resize', resize); window.removeEventListener('beforeunload', guard); };
    },

    // fullscreen lets the browser hand Ctrl+W to the game instead of closing the tab
    _fullscreen() {
      const el = document.getElementById('screen-gunny');
      if (document.fullscreenElement || !el || !el.requestFullscreen || !navigator.keyboard || !navigator.keyboard.lock) return;
      el.requestFullscreen().then(() => navigator.keyboard.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyC', 'ControlLeft', 'ControlRight'])).catch(() => {});
    },

    /* ═════ network during a match ═════ */
    _netOn(m) {
      const R = this.ref;
      ['ev', 'pos', 'open', 'taken', 'drops'].forEach(k => R.child(k).off());
      R.child('pos').on('value', s => { if (this.game === m.n) this.remote = s.val() || {}; });
      R.child('ev').on('child_added', s => { if (this.game === m.n) this._event(s.val()); });
      R.child('open').on('value', s => { if (this.game === m.n) Object.keys(s.val() || {}).forEach(k => this._opened(k)); });
      R.child('taken').on('value', s => { if (this.game === m.n) Object.keys(s.val() || {}).forEach(k => { this.takenSet[k] = true; this._dropItem(k); }); });
      R.child('drops').on('child_added', s => { const d = s.val(); if (this.game !== m.n) return; this._addItem(s.key, d.w, d, d.a); if (d.body && this.items[s.key]) this.items[s.key].body = true; });
      this.sendT = 0; this.remote = {};
    },
    _send(e) { if (this.ref) this.ref.child('ev').push(e); },
    _publish() {
      const pack = e => ({ n: e.n, bot: !!e.bot, x: +e.x.toFixed(2), y: +e.y.toFixed(2), z: +e.z.toFixed(2), yaw: +e.yaw.toFixed(2), pitch: +(e.pitch || 0).toFixed(2), w: e.w, hp: Math.ceil(e.hp), dead: e.dead > 0 ? 1 : 0, c: e.crouch ? 1 : 0, m: e.emote || '' });
      this.me.w = this.inv[this.slot] || 'fists';
      const all = { [this.id]: pack(this.me) };
      if (this.isHost) Object.values(this.botBrain).forEach(b => { all[b.id] = pack(b); });
      this.ref.child('pos').update(all);
    },
    _event(e) {
      if (e.from === this.id && e.k !== 'kill' && e.k !== 'leg') return;
      const mine = id => id === this.id || (this.isHost && this.botBrain[id]);
      if (e.k === 'hit') { if (mine(e.to)) this._damage(e.to === this.id ? this.me : this.botBrain[e.to], e.d, e.from, e.w, e.kx, e.kz, e.hs); }
      else if (e.k === 'shot') { if (this.isHost && this.botBrain[e.from]) { /* our own bot, already drawn */ } else { this._tracer(e.a, e.b); this._bang(e.w, Math.hypot(e.a[0] - this.me.x, e.a[2] - this.me.z)); } }
      else if (e.k === 'wave') { if (!(this.isHost && this.botBrain[e.from])) this._wave(e.from, e.x, e.y, e.z); }
      else if (e.k === 'leg') { const n = this._name(e.by), w = W[e.w].name; this._chat('', '⭐ ' + n + ' obtained the LEGENDARY ' + w + '!', 'leg'); this._banner('⭐ ' + esc(n) + ' FOUND THE LEGENDARY<br>' + w.toUpperCase() + ' ⭐', 4.5); this._sound(660, 0.5, 'triangle', 0.2); setTimeout(() => this._sound(990, 0.6, 'triangle', 0.2), 160); }
      else if (e.k === 'kill') {
        const by = this.scores[e.by] || (this.scores[e.by] = { k: 0, d: 0 }), to = this.scores[e.to] || (this.scores[e.to] = { k: 0, d: 0 });
        to.d++; if (e.by !== e.to) by.k++;
        if (e.final) { this.out[e.to] = true; this._feed('☠ ' + this._name(e.to) + ' is ELIMINATED'); }
        this._feed(this._name(e.by) + '  ⚔ ' + (W[e.w] ? W[e.w].name : '') + '  ' + this._name(e.to));
        if (e.by === this.id && e.to !== this.id) { this.earn(this.KILL_COINS); this._banner('YOU ELIMINATED ' + esc(this._name(e.to)), 1.6); this._sound(880, 0.2, 'triangle', 0.15); }
      }
    },
    _name(id) { return (this.players[id] && this.players[id].n) || (id === this.id ? this.name : 'Someone'); },
    _finish() {
      this.over = true;
      const table = this.roster.filter(id => this.players[id]).map(id => ({ id, n: this._name(id), k: (this.scores[id] || {}).k || 0, d: (this.scores[id] || {}).d || 0, alive: this.out[id] ? 0 : 1 })).sort((a, b) => b.alive - a.alive || b.k - a.k || a.d - b.d);
      this.ref.child('match').update({ over: true, table });
    },
    _showResults(m) {
      this.state = 'over'; this.firing = false; if ((m.table[0] || {}).id === this.id && this.roster.length > 1) this.earn(this.WIN_COINS); this.elim = null; if (document.pointerLockElement) document.exitPointerLock();
      this._ui('<div class="gg-card"><h2 style="margin:0 0 8px">🏆 ' + esc((m.table[0] || {}).n || '') + ' WINS!</h2><table><tr><td></td><td>Kills</td><td>Deaths</td></tr>' + m.table.map(r => '<tr><td>' + esc(r.n) + '</td><td>' + r.k + '</td><td>' + r.d + '</td></tr>').join('') + '</table><br><div style="font-weight:900;color:#ffd23f">🪙 You earned ' + (this.earned || 0) + ' coins (you have ' + (this.wallet ? this.wallet.coins : 0) + ')</div><br>' +
        (this.isHost ? '<button onclick="GUNNY.startGame()">▶ NEXT MAP</button> ' : '<div>Waiting for the host…</div>') + '<button onclick="GUNNY.menu()">LEAVE CLUB</button></div>');
    },
    _board(on) {
      if (this.state !== 'play') return;
      if (this.elim && this.elim !== 'spec') return;
      if (!on) return this.elim ? this._specUI() : this._ui('');
      this._ui('<div class="gg-card"><h3 style="margin:0">SCOREBOARD · Club ' + this.code + '</h3><table style="white-space:nowrap">' + Object.keys(this.players).sort((a, b) => this._rank(b) - this._rank(a) || ((this.scores[b] || {}).k || 0) - ((this.scores[a] || {}).k || 0)).map(id => '<tr><td>' + this._nameHtml(id) + '</td><td>' + ((this.scores[id] || {}).k || 0) + ' kills</td><td>' + ((this.scores[id] || {}).d || 0) + ' deaths</td></tr>').join('') + '</table></div>');
    },

    /* ═════ collisions & rays ═════ */
    _blocked(x, y, z, r = RAD, h = 1.75) {
      for (const c of this.map.colliders) if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1 && y + h > c.y0 && y + 0.56 < c.y1) return true;
      return false;
    },
    _floor(x, y, z) {
      let f = 0; for (const c of this.map.colliders) if (x + RAD > c.x0 && x - RAD < c.x1 && z + RAD > c.z0 && z - RAD < c.z1 && c.y1 <= y + 0.56 && c.y1 > f) f = c.y1;
      return f;
    },
    _move(e, dx, dz) {
      if (!Number.isFinite(dx) || !Number.isFinite(dz)) return;
      const B = this.map.bound, steps = Math.ceil(Math.hypot(dx, dz) / 0.2) || 1, h = e.crouch ? 1.15 : 1.75;
      for (let i = 0; i < steps; i++) {
        const nx = clamp(e.x + dx / steps, -B, B), nz = clamp(e.z + dz / steps, -B, B);
        if (this._canStand(nx, e.y, e.z, h)) e.x = nx; if (this._canStand(e.x, e.y, nz, h)) e.z = nz;
      }
    },
    // not inside anything, and if this is a step up there is head room on top of it
    _canStand(x, y, z, h) {
      if (this._blocked(x, y, z, RAD, h)) return false;
      const f = this._floor(x, y, z); return f <= y + 0.01 || !this._blocked(x, f, z, RAD, h);
    },
    // safety net: if something does end up inside an object, move to the nearest free spot
    _unstick(e) {
      if (!this._blocked(e.x, e.y, e.z, RAD, 1.15)) return;
      const B = this.map.bound;
      for (let r = 0.1; r <= 2.5; r += 0.1) for (let i = 0; i < 16; i++) {
        const x = clamp(e.x + Math.cos(i / 16 * 6.283) * r, -B, B), z = clamp(e.z + Math.sin(i / 16 * 6.283) * r, -B, B);
        if (!this._blocked(x, e.y, z, RAD, 1.15)) { e.x = x; e.z = z; return; }
      }
      e.y += 0.5;
    },
    // distance along a ray to the first solid thing
    _ray(ox, oy, oz, dx, dy, dz, max) {
      let best = max;
      for (const c of this.map.colliders) {
        let t0 = 0, t1 = best, ok = true;
        for (const [o, d, a, b] of [[ox, dx, c.x0, c.x1], [oy, dy, c.y0, c.y1], [oz, dz, c.z0, c.z1]]) {
          if (Math.abs(d) < 1e-9) { if (o < a || o > b) { ok = false; break; } continue; }
          let p = (a - o) / d, q = (b - o) / d; if (p > q) { const s = p; p = q; q = s; }
          if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) { ok = false; break; }
        }
        if (ok && t0 < best) best = t0;
      }
      if (dy < -1e-6) { const g = -oy / dy; if (g > 0 && g < best) best = g; }
      return best;
    },
    _rayHead(ox, oy, oz, dx, dy, dz, e, max) {
      const vx = e.x - ox, vy = e.y + (e.crouch ? 1.13 : 1.62) - oy, vz = e.z - oz, t = vx * dx + vy * dy + vz * dz;
      const off = vx * vx + vy * vy + vz * vz - t * t;
      if (t < 0 || off > HEAD_R * HEAD_R) return null;
      const hit = t - Math.sqrt(HEAD_R * HEAD_R - off);
      return hit > max ? null : hit;
    },
    _rayBody(ox, oy, oz, dx, dy, dz, e, max, rad = 0.4) {
      const top = this._rayHead(ox, oy, oz, dx, dy, dz, e, max);
      if (top !== null) return { t: top, head: true };
      const fx = ox - e.x, fz = oz - e.z, a = dx * dx + dz * dz, b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - rad * rad, disc = b * b - 4 * a * c;
      if (a < 1e-9 || disc < 0) return null;
      const t = (-b - Math.sqrt(disc)) / (2 * a); if (t < 0 || t > max) return null;
      const h = oy + dy * t - e.y; if (h < 0 || h > (e.crouch ? 1 : 1.45)) return null;
      return { t, head: false };
    },
    _los(a, b) { const ox = a.x, oy = a.y + (a.eye || EYE), oz = a.z, dx = b.x - ox, dy = b.y + (b.crouch ? 0.75 : 1.2) - oy, dz = b.z - oz, d = Math.hypot(dx, dy, dz); return this._ray(ox, oy, oz, dx / d, dy / d, dz / d, d) >= d - 0.3; },

    /* ═════ fighting ═════ */
    _targets(shooter) {
      const list = [];
      if (shooter !== this.id && !this.me.dead) list.push(this.me);
      if (this.isHost) Object.values(this.botBrain).forEach(b => { if (b.id !== shooter && !b.dead) list.push(b); });
      Object.values(this.ents).forEach(e => { if (e.id !== shooter && !e.dead && !(this.isHost && this.botBrain[e.id])) list.push(e); });
      return list;
    },
    _hurt(target, dmg, from, w, kx = 0, kz = 0, hs = false) {
      dmg = Math.round(dmg * 10) / 10;
      if (target === this.me) this._damage(this.me, dmg, from, w, kx, kz, hs);
      else if (this.isHost && this.botBrain[target.id]) this._damage(this.botBrain[target.id], dmg, from, w, kx, kz, hs);
      else this._send({ k: 'hit', from, to: target.id, d: dmg, w, kx, kz, hs });
    },
    _damage(e, dmg, from, w, kx = 0, kz = 0, hs = false) {
      if (e.dead > 0 || this.over || e.safe > 0 || this.t < GRACE) return;
      const soak = hs ? 0 : Math.min(e.shield || 0, dmg); e.shield = (e.shield || 0) - soak; e.hp -= dmg - soak;
      if (kx || kz) this._move(e, kx * 0.16, kz * 0.16);
      if (e === this.me) { this.hurtT = 0.5; this._sound(160, 0.12, 'sine', 0.12); } else if (this.botBrain[e.id]) { e.alert = from; }
      if (e.hp > 0) return;
      const back = e.tokens > 0; if (back) e.tokens--;
      e.hp = 0; e.shield = 0; e.dead = back ? 4 : 1e9;
      this._dropPile(e);
      if (e === this.me) {
        this.scoped = false; this.firing = false;
        if (back) this._banner('ELIMINATED by ' + esc(this._name(from)) + '<br><small>Respawn token used. Back in 4 seconds</small>', 3.8);
        else this._eliminated('Eliminated by ' + this._name(from));
      }
      this._send({ k: 'kill', from: e.id, by: from, to: e.id, w, final: !back });
    },
    // everything a fallen player owned lands in a pile (on a token respawn the spare tokens drop too)
    _dropPile(e) {
      const stuff = e === this.me ? this.inv.map((k, i) => k && k !== 'fists' ? { w: k, a: this.ammo[i] } : null).filter(Boolean) : [e.gun, e.legend].filter(Boolean).map(k => ({ w: k, a: W[k].mag || 0 }));
      if (e !== this.me) { e.w = e.gun = 'pistol'; e.legend = null; e.loot = null; }
      for (let i = 0; i < (e.tokens || 0); i++) stuff.push({ w: 'token', a: 0 });
      e.tokens = 0;
      stuff.forEach((s, i) => this._dropAt(e, s.w, s.a, i / stuff.length * 6.283, 0.9, true));
      if (e === this.me) { this.inv = ['fists', null, null, null]; this.slot = 0; this._equip(); }
    },
    _dropAt(e, w, a, angle, dist, body) {
      let x = e.x + Math.sin(angle) * dist, z = e.z + Math.cos(angle) * dist;
      const d = Math.hypot(x - e.x, z - e.z) || 1;
      if (this._blocked(x, e.y, z, 0.25) || this._ray(e.x, e.y + 0.8, e.z, (x - e.x) / d, 0, (z - e.z) / d, d) < d - 0.05) { x = e.x; z = e.z; }
      this.ref.child('drops').push({ w, a: a || 0, x, y: this._floor(x, e.y, z), z, body: !!body });
    },
    _drop() {
      const k = this.inv[this.slot];
      if (this.state !== 'play' || this.me.dead || this.card || !k || k === 'fists') return;
      this._dropAt(this.me, k, this.ammo[this.slot], this.me.yaw + Math.PI, 1.6);
      this.inv[this.slot] = this.slot === 0 ? 'fists' : null; this.ammo[this.slot] = 0;
      if (this.slot !== 0) this.slot = [1, 2, 3].find(i => this.inv[i]) || 0;
      this._equip(); this.cool = Math.max(this.cool, 0.2); this._sound(250, 0.12, 'square', 0.07);
    },

    /* ═════ eliminated: watch, or wait in the lobby (the match keeps running underneath) ═════ */
    _eliminated(why) {
      this.elim = 'choose'; this.card = false; this.keys = {}; this.firing = false; this.scoped = false;
      if (document.pointerLockElement) document.exitPointerLock();
      this._ui('<div class="gg-card"><h2 style="margin:0 0 6px;color:#ff5a5a">YOU ARE OUT</h2><p>' + esc(why) + '</p><button onclick="GUNNY.spectate()">👁 SPECTATE</button> <button onclick="GUNNY.backToLobby()">BACK TO LOBBY</button></div>');
    },
    spectate() { this.elim = 'spec'; if (!this.specId) this._nextSpec(); this._specUI(); },
    backToLobby() {
      this.elim = 'lobby';
      this._ui('<div class="gg-menu"><div class="gg-logo" style="font-size:40px">CLUB ' + this.code + '</div><div>Match still going. You join the next one.</div><div class="gg-box">' +
        Object.keys(this.players).map(id => '<div>' + esc(this._name(id)) + (this.out[id] ? ' ☠' : ' ✅') + '</div>').join('') + '</div><button onclick="GUNNY.spectate()">👁 SPECTATE</button><button onclick="GUNNY.menu()">LEAVE CLUB</button></div>');
    },
    _specUI() { this._ui('<div style="position:absolute;top:64px;left:50%;transform:translateX(-50%);white-space:nowrap"><button onclick="GUNNY._nextSpec()">NEXT PLAYER</button> <button onclick="GUNNY.backToLobby()">LOBBY</button> <button onclick="GUNNY.menu()">LEAVE</button></div>'); },
    _nextSpec() { const list = Object.values(this.ents).filter(e => !e.dead && !this.out[e.id]); if (!list.length) return; const i = list.findIndex(e => e.id === this.specId); this.specId = list[(i + 1) % list.length].id; },
    _respawn(e) {
      const sp = this.map.spawns, others = [this.me, ...Object.values(this.botBrain || {}), ...Object.values(this.ents || {})].filter(o => o && o !== e);
      const score = p => Math.min(999, ...others.map(o => Math.hypot(o.x - p.x, o.z - p.z))) + Math.random() * 25;
      const p = sp.map(s => [s, score(s)]).sort((a, b) => b[1] - a[1])[0][0];
      e.x = p.x; e.z = p.z; e.y = 0; e.vy = 0; e.hp = 100; e.shield = 0; e.crouch = false; e.dead = 0; e.safe = 1.5; e.yaw = Math.atan2(p.x, p.z); e.pitch = 0; e.path = [];
    },
    _tracer(a, b) {
      const va = new T.Vector3(...a), vb = new T.Vector3(...b), len = va.distanceTo(vb);
      const m = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, len, 5, 1, true), new T.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.sub(va).normalize()); this.scene.add(m);
      this.fx.push({ o: m, t: 0.09, life: 0.09 });
    },
    _puff(x, y, z, color) {
      for (let i = 0; i < 7; i++) {
        const m = new T.Mesh(new T.SphereGeometry(0.045, 5, 4), new T.MeshBasicMaterial({ color, transparent: true })); m.position.set(x, y, z); this.scene.add(m);
        this.fx.push({ o: m, t: 0.45, life: 0.45, v: new T.Vector3((Math.random() - 0.5) * 3, Math.random() * 2.5, (Math.random() - 0.5) * 3) });
      }
    },
    _reload() { const k = this.inv[this.slot], w = W[k]; if (w && w.mag && this.ammo[this.slot] < w.mag && !this.reloading) { this.reloading = w.reload; this.scoped = false; this._sound(500, 0.1, 'square', 0.05); } },
    _attack() {
      const key = this.inv[this.slot], w = W[key], me = this.me;
      if (this.cool > 0 || this.reloading > 0 || me.dead || this.t < GRACE || (w.wave && this.waveCool > 0)) return;
      me.safe = 0;
      const eye = [me.x, me.y + me.eye, me.z]; let fwd = [-Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch)];
      if (w.wave) { this.waveCool = w.rate; this.cool = 0.4; this._wave(this.id, me.x, me.y, me.z); this._send({ k: 'wave', from: this.id, x: me.x, y: me.y, z: me.z }); this.recoil = 1; return; }
      if (w.melee) {
        this.cool = w.rate; this.swing = 0.0001; this._bang(key);
        for (const e of this._targets(this.id)) {
          const dx = e.x - me.x, dz = e.z - me.z, d = Math.hypot(dx, dz);
          if (d > w.range || Math.abs(e.y - me.y) > 2) continue;
          const dot = (dx * -Math.sin(me.yaw) + dz * -Math.cos(me.yaw)) / (d || 1);
          if (dot < (w.arc ?? 0.45) || !this._los(me, e)) continue;
          this._hurt(e, w.dmg, this.id, key, w.knock ? dx / (d || 1) * w.knock : 0, w.knock ? dz / (d || 1) * w.knock : 0);
          this._puff(e.x, e.y + 1.2, e.z, key === 'katana' ? '#8fd0ff' : '#ff3b3b'); this._marker();
        }
        if (key === 'katana') this._slash();
        return;
      }
      if (this.ammo[this.slot] <= 0) { this._reload(); return; }
      this.ammo[this.slot]--; this.cool = w.rate; this.recoil = 1; this._bang(key); if (this.flash) this.flash.material.opacity = 1;
      const spread = w.spread * 0.5 * (this.scoped ? (w.scope ? 0.2 : w.pellets ? 0.65 : 0.4) : w.scope ? 8 : 1) * (this.moving ? 1.3 : 1) * (me.crouch ? 0.6 : 1);
      // aim assist: a shot that is nearly on someone bends onto them
      const onTarget = this._targets(this.id).some(e => this._rayBody(...eye, ...fwd, e, this._ray(...eye, ...fwd, w.range * 1.5), 0.52));
      const snap = !onTarget && this._assist(eye, fwd); if (snap) fwd = snap;
      // a shotgun blast is a headshot when the middle of your aim is on a head
      let blast = null;
      if (w.pellets) {
        let near = this._ray(...eye, ...fwd, BLAST_HEAD_RANGE);
        for (const e of this._targets(this.id)) { const t = this._rayHead(...eye, ...fwd, e, near); if (t !== null) { near = t; blast = e; } }
      }
      let end = null; const totals = new Map();
      for (let p = 0; p < (w.pellets || 1); p++) {
        let [dx, dy, dz] = fwd.map(v => v + (Math.random() - 0.5) * 2 * spread);
        const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
        let dist = this._ray(...eye, dx, dy, dz, w.range * 1.5), hit = null, head = false;
        for (const e of this._targets(this.id)) { const h = this._rayBody(...eye, dx, dy, dz, e, dist, 0.52); if (h) { dist = h.t; hit = e; head = h.head; } }
        end = [eye[0] + dx * dist, eye[1] + dy * dist, eye[2] + dz * dist];
        if (hit) {
          const tot = totals.get(hit) || { d: 0, head: false };
          tot.d += head && !w.pellets ? HEAD[w.type] || w.dmg * 1.5 : w.dmg; tot.head = tot.head || (head && !w.pellets);
          totals.set(hit, tot);
        }
        this._puff(...end, hit ? '#ff3b3b' : '#d9c7a0');
        if (p < 4) { const a = [eye[0] + dx * 0.9 - Math.cos(me.yaw) * -0.18, eye[1] - 0.14 + dy * 0.9, eye[2] + dz * 0.9 - Math.sin(me.yaw) * 0.18]; this._tracer(a, end); }
      }
      if (blast) totals.set(blast, { d: Math.max(HEAD.SHOTGUN, (totals.get(blast) || { d: 0 }).d), head: true });
      totals.forEach((t, e) => { this._hurt(e, t.d, this.id, key, 0, 0, t.head); this._marker(t.head); });
      this._send({ k: 'shot', from: this.id, w: key, a: [eye[0], eye[1] - 0.2, eye[2]], b: end });
      me.pitch = clamp(me.pitch + (w.type === 'SNIPER' || w.type === 'SHOTGUN' ? 0.035 : 0.005) * (this.scoped ? 0.35 : 1), -1.45, 1.45);
    },
    _assist(eye, fwd) {
      let best = null, lim = Math.cos(!this.scoped ? 0.1 : W[this.inv[this.slot]].scope ? 0.035 : 0.07);
      for (const e of this._targets(this.id)) {
        const d = [e.x - eye[0], e.y + (e.crouch ? 0.75 : 1.15) - eye[1], e.z - eye[2]], n = Math.hypot(...d) || 1, u = d.map(v => v / n), dot = u[0] * fwd[0] + u[1] * fwd[1] + u[2] * fwd[2];
        if (dot > lim && this._ray(...eye, ...u, n) >= n - 0.4) { lim = dot; best = u; }
      }
      return best;
    },
    _marker(head) {
      const h = document.getElementById('gg-hit');
      if (h) h.innerHTML = h._v = head ? '<span style="color:#ffd23f">✕<br><small style="font-size:14px">HEADSHOT</small></span>' : '✕';
      this.hitT = head ? 0.45 : 0.15;
      if (head) this._sound(1500, 0.12, 'triangle', 0.14);
    },
    _slash() {
      const me = this.me, m = new T.Mesh(new T.RingGeometry(1.6, 3.6, 40, 1, Math.PI * 0.15, Math.PI * 0.7), new T.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.8, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2 + me.pitch * 0.4, me.yaw, 0.25); m.position.set(me.x, me.y + 1.25, me.z); this.scene.add(m);
      this.fx.push({ o: m, t: 0.28, life: 0.28, grow: 1.4 }); this._sound(1800, 0.35, 'sine', 0.2, true);
    },
    _wave(from, x, y, z) {
      const g = new T.Group(), mat = new T.MeshBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.35, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
      const dome = new T.Mesh(new T.SphereGeometry(1, 40, 18, 0, 6.283, 0, Math.PI / 2), mat); g.add(dome);
      const rings = [0, 1, 2].map(() => { const r = new T.Mesh(new T.TorusGeometry(1, 0.02, 8, 64), mat.clone()); r.rotation.x = Math.PI / 2; g.add(r); return r; });
      g.position.set(x, y + 0.1, z); this.scene.add(g);
      this.waves.push({ from, x, y, z, t: 0, g, dome, rings });
      this._sound(120, 1.6, 'sawtooth', 0.25);
      if (from !== this.id) this._banner('⚠ SHOCKWAVE! GET AWAY!', 2);
    },
    _stepWaves(dt) {
      for (const v of this.waves) {
        v.t += dt; const r = WAVE_R * Math.min(1, v.t / 1.2);
        v.dome.scale.set(r, r * 0.55, r); v.dome.material.opacity = 0.24 + Math.sin(v.t * 18) * 0.08;
        v.rings.forEach((ring, i) => { const k = (v.t * 1.3 + i / 3) % 1; ring.scale.set(r * k, r * k, 1); ring.material.opacity = (1 - k) * 0.9; });
        const victims = [this.me, ...(this.isHost ? Object.values(this.botBrain) : [])];
        for (const e of victims) if (e.id !== v.from && !e.dead && Math.hypot(e.x - v.x, e.z - v.z) < r && Math.abs(e.y - v.y) < 5) this._damage(e, WAVE_DPS * dt, v.from, 'shock');
        if (v.t >= WAVE_SECS) this.scene.remove(v.g);
      }
      this.waves = this.waves.filter(v => v.t < WAVE_SECS);
    },

    /* ═════ looting (right-click) ═════ */
    _aimed() {
      const me = this.me, fx = -Math.sin(me.yaw) * Math.cos(me.pitch), fy = Math.sin(me.pitch), fz = -Math.cos(me.yaw) * Math.cos(me.pitch);
      let best = null, score = 0.45;
      const test = (kind, ref, x, y, z) => {
        const dx = x - me.x, dy = y - (me.y + me.eye), dz = z - me.z, d = Math.hypot(dx, dy, dz);
        if (d > 4) return;
        const dot = (dx * fx + dy * fy + dz * fz) / d, s = dot - d * 0.04;
        if (s > score && this._ray(me.x, me.y + me.eye, me.z, dx / d, dy / d, dz / d, d) > d - 1) { score = s; best = { kind, ref }; }
      };
      Object.values(this.items).forEach(it => test('item', it, it.x, it.y + 0.55, it.z));
      this.map.containers.forEach((c, i) => { if (!c.open) test('cont', i, c.x, c.y + 0.6, c.z); });
      this.map.notes.forEach(n => test('note', n, n.x, n.y, n.z));
      this.map.doors.forEach(d => { if (!d.open) test('door', d, d.x, d.y, d.z); });
      return best;
    },
    _interact() {
      if (this.state !== 'play' || this.me.dead) return;
      if (this.card) return this._closeCard();
      const a = this._aimed(); if (!a) return;
      if (a.kind === 'cont') { this.ref.child('open/c' + a.ref).set(true); this._opened('c' + a.ref); this._sound(220, 0.25, 'square', 0.1); }
      else if (a.kind === 'item') this._pickUp(a.ref);
      else if (a.kind === 'note') this._card('<h3 style="margin:0 0 8px">📜 ' + esc(a.ref.title) + '</h3><p style="line-height:1.5">' + esc(a.ref.text) + '</p><button onclick="GUNNY._closeCard()">CLOSE</button>');
      else {
        this._card('<h3 style="margin:0 0 8px">🔒 You found ' + esc(a.ref.label) + '</h3><p>Enter the 4-digit passcode</p><input id="gg-pass" maxlength="4" inputmode="numeric" style="width:120px;text-align:center;font-size:24px"><br><br><button onclick="GUNNY._tryCode()">UNLOCK</button> <button onclick="GUNNY._closeCard()">CLOSE</button><div id="gg-wrong" style="color:#ff8a8a"></div>');
        this.door = a.ref; const i = document.getElementById('gg-pass');
        i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') this._tryCode(); if (e.key === 'Escape') this._closeCard(); });
        setTimeout(() => i.focus(), 30);
      }
    },
    _card(h) { this.card = true; this.firing = false; this.aimHeld = false; this.keys = {}; if (document.pointerLockElement) document.exitPointerLock(); this._ui('<div class="gg-card">' + h + '</div>'); },
    _closeCard() { this.card = false; this._ui(''); if (this.elim === 'spec') this._specUI(); },
    _tryCode() {
      const d = this.door, v = document.getElementById('gg-pass').value;
      if (v !== d.code) { document.getElementById('gg-wrong').textContent = 'Wrong code…'; this._sound(110, 0.3, 'square', 0.15); return; }
      this.ref.child('open/' + d.id).set(true); this._opened(d.id); this._closeCard();
      this.ref.child('chat').push({ n: '', t: this.name + ' cracked a secret passcode… something opened.' });
    },
    _opened(k) {
      if (this.opened[k]) return; this.opened[k] = true;
      const door = this.map.doors.find(d => d.id === k);
      if (door) { door.open = true; this.map.colliders.splice(this.map.colliders.indexOf(door.col), 1); this.fx.push({ o: door.mesh, t: 2.2, life: 2.2, sink: true }); this._sound(80, 1.4, 'sawtooth', 0.15); return; }
      const i = +k.slice(1), c = this.map.containers[i]; if (!c) return;
      c.open = true;
      if (c.kind === 'chest') c.lid.rotation.x = -1.9; else { c.lid.position.y += 0.05; c.lid.position.z -= 0.6; c.lid.position.x += 0.35; c.lid.rotation.x = -0.5; }
      if (this.plan.cont[i]) this._addItem(k, this.plan.cont[i], { x: c.x, y: c.y + 0.75, z: c.z });
    },
    _pickUp(it) {
      if (it.key === 'med' && this.me.hp >= 100) return this._banner('Health already full', 1);
      const w = W[it.key];
      if (it.key === 'armor' && this.me.shield >= 50) return this._banner('Armour already full', 1);
      if (w && w.legend && (this.inv.includes(it.key))) return this._banner('You already hold this Legendary', 1.2);
      if (this.claiming) return; this.claiming = true;
      this.ref.child('taken/' + it.id).transaction(v => (v ? undefined : this.id)).then(res => {
        this.claiming = false;
        if (!res.committed || !this.scene) return;
        this.takenSet[it.id] = true; this._dropItem(it.id);
        if (it.key === 'armor') { this.me.shield = 50; this._sound(520, 0.2, 'triangle', 0.14); return; }
        if (it.key === 'token') { this.me.tokens++; this._banner('RESPAWN TOKEN! You have ' + this.me.tokens, 2); this._sound(880, 0.3, 'triangle', 0.18); return; }
        if (it.key === 'med') { this.me.hp = Math.min(100, this.me.hp + 50); this._sound(700, 0.2, 'sine', 0.12); return; }
        let slot;
        if (w.melee) slot = 0;
        else {
          slot = [2, 3, 1].find(i => !this.inv[i] || (i === 1 && this.inv[1] === 'pistol'));
          if (slot === undefined) {   // full: swap with the gun in your hands
            slot = this.slot === 0 ? 2 : this.slot; const old = this.inv[slot];
            if (W[old].legend) slot = [1, 2, 3].find(i => !W[this.inv[i]].legend);
            this._dropAt(this.me, this.inv[slot], this.ammo[slot], this.me.yaw + Math.PI, 1.4);
          }
        }
        this.inv[slot] = it.key; this.ammo[slot] = it.ammo ?? (w.mag || 0); this.slot = slot; this._equip(); this._sound(420, 0.15, 'square', 0.09);
        if (w.legend) this._send({ k: 'leg', from: this.id, by: this.id, w: it.key });
      });
    },

    /* ═════ bots (run by the host) ═════ */
    _navGraph() {
      const n = this.map.nav, clear = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), px = -dz / d * 0.45, pz = dx / d * 0.45; return [-1, 0, 1].every(s => this._ray(a.x + px * s, 0.7, a.z + pz * s, dx / d, 0, dz / d, d) >= d - 0.05); };
      const max = this.map.indoor ? 9 : 22;
      this.graph = n.map(() => []);
      for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) if (Math.hypot(n[i].x - n[j].x, n[i].z - n[j].z) < max && clear(n[i], n[j])) { this.graph[i].push(j); this.graph[j].push(i); }
    },
    _path(from, to) {
      if (!this.graph) this._navGraph();
      const n = this.map.nav, near = p => { let b = 0, bd = 1e9; n.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && this.graph[i].length) { bd = d; b = i; } }); return b; };
      const s = near(from), g = near(to), prev = new Map([[s, -1]]), q = [s];
      while (q.length) { const c = q.shift(); if (c === g) break; for (const k of this.graph[c]) if (!prev.has(k)) { prev.set(k, c); q.push(k); } }
      const path = []; for (let c = prev.has(g) ? g : s; c !== -1; c = prev.get(c)) path.unshift(n[c]);
      return path;
    },
    // where a bot with nobody in sight heads next: usually its own corner of the map, sometimes the cornucopia
    _wander(b) {
      const any = a => a[(Math.random() * a.length) | 0], prey = this._targets(b.id), c = this.map.centre;
      // hunt now and then, and much more once only a few are left, so the match still ends
      if (prey.length && Math.random() < (prey.length <= 2 ? 0.7 : 0.1)) return b.dest = any(prey);
      if (Math.random() < 0.2) { const a = Math.random() * 6.283; return b.dest = { x: c.x + Math.sin(a) * 4.6, z: c.z + Math.cos(a) * 4.6 }; }
      // go looting: now and then a fallen player's pile, a legendary lying about, or a chest or better gun nearby
      const near = (x, z) => Math.hypot(x - b.x, z - b.z), tried = b.tried || (b.tried = {});
      const low = Object.values(this.items).filter(i => i.y < 1.1 && !tried[i.id] && this._botWants(b, i.key) && near(i.x, i.z) < 60);
      const go = (id, x, z, extra) => { tried[id] = true; b.loot = Object.assign({ id, x, z }, extra); return b.dest = { x, z }; };
      const bodies = low.filter(i => i.body);
      if (bodies.length && Math.random() < 0.12) { const i = any(bodies); return go(i.id, i.x, i.z, { item: true }); }
      const legend = low.find(i => !i.body && W[i.key].legend);
      if (legend && Math.random() < 0.5) return go(legend.id, legend.x, legend.z, { item: true });
      if (Math.random() < 0.55) {
        const spots = low.filter(i => !i.body).map(i => ({ id: i.id, x: i.x, z: i.z, item: true }))
          .concat(this.map.containers.map((k, n) => ({ id: 'c' + n, x: k.x, z: k.z, n, k })).filter(o => !o.k.open && !o.k.arena && o.k.y < 0.5 && !tried[o.id] && near(o.x, o.z) < 50))
          .sort((p, q) => near(p.x, p.z) - near(q.x, q.z));
        if (spots.length) { const o = any(spots.slice(0, 3)); return go(o.id, o.x, o.z, o.item ? { item: true } : { n: o.n }); }
      }
      // otherwise the emptiest of a handful of places: away from where the other bots are, or are going
      const others = Object.values(this.botBrain).filter(o => o !== b && !o.dead).flatMap(o => o.dest ? [o, o.dest] : [o]);
      let best = null, far = -1;
      for (let i = 0; i < 14; i++) {
        const p = any(this.map.nav), d = Math.min(60, ...others.map(o => Math.hypot(o.x - p.x, o.z - p.z))) + Math.random() * 8;
        if (d > far && Math.hypot(p.x - c.x, p.z - c.z) > 14) { far = d; best = p; }
      }
      return b.dest = best || any(this.map.nav);
    },
    _botWants(b, key) { const w = W[key]; return !!w && (w.legend ? !b.legend : (BOT_RANK[key] || 0) > (BOT_RANK[b.gun] || 0)); },
    _botTake(b, it) {
      this.takenSet[it.id] = true; this.ref.child('taken/' + it.id).set(b.id); this._dropItem(it.id);
      if (!W[it.key].legend) { b.gun = it.key; return; }
      b.legend = it.key; this._send({ k: 'leg', from: b.id, by: b.id, w: it.key });
    },
    _bot(b, dt) {
      b.safe -= dt;
      b.eye = EYE; if (b.dead > 0) { b.dead -= dt; if (b.dead <= 0) this._respawn(b); return; }
      b.cool -= dt; b.think -= dt; b.waveCool = (b.waveCool || 0) - dt;
      {   // bots open the cornucopia chests they reach
        const c = this.map.containers.findIndex(x => x.arena && !x.open && Math.hypot(x.x - b.x, x.z - b.z) < 1.8);
        if (c >= 0) { this.ref.child('open/c' + c).set(true); this._opened('c' + c); b.think = 0; }
      }
      if (b.loot && b.loot.n !== undefined && Math.hypot(b.loot.x - b.x, b.loot.z - b.z) < 1.8) {   // the chest it set out for
        if (!this.map.containers[b.loot.n].open) { this.ref.child('open/c' + b.loot.n).set(true); this._opened('c' + b.loot.n); b.think = 0; }
        b.loot = null; b.path = [];
      }
      let w = W[b.gun];
      if (b.think <= 0) {
        b.think = 0.25 + Math.random() * 0.2;
        let best = null, bd = 55 * BOT_SKILL;
        for (const e of this.t < GRACE ? [] : this._targets(b.id)) { let d = Math.hypot(e.x - b.x, e.z - b.z); if (e.id === b.alert) d *= 0.5; if (d < bd && this._los(b, e)) { bd = d; best = e; } }
        if (best !== b.target) { b.see = 0; b.target = best; }
        const tk = Object.values(this.items).find(i => i.key === 'token' && Math.abs(i.y - b.y) < 1 && Math.hypot(i.x - b.x, i.z - b.z) < 2);
        if (tk) { b.tokens++; this.takenSet[tk.id] = true; this.ref.child('taken/' + tk.id).set(b.id); this._dropItem(tk.id); }
        // a fallen player's things are only picked up if this bot decided to loot that pile
        const it = Object.values(this.items).find(i => this._botWants(b, i.key) && Math.abs(i.y - b.y) < 1 && Math.hypot(i.x - b.x, i.z - b.z) < 2 && (!i.body || (b.loot && b.loot.id === i.id)));
        if (it) { this._botTake(b, it); if (b.loot && b.loot.id === it.id) { b.loot = null; b.path = []; } w = W[b.gun]; }
      }
      let mx = 0, mz = 0, speed = 4.2 * BOT_SKILL;
      const t = b.target;
      b.w = b.gun;
      if (t && !t.dead) {
        b.see += dt; b.loot = null;
        const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz) || 0.01;
        b.yaw = Math.atan2(-dx, -dz); b.pitch = Math.atan2(t.y + (t.crouch ? 0.7 : 1.1) - (b.y + EYE), d);
        const strafe = Math.sin(this.t * 1.7 + b.id.charCodeAt(3)) * 0.9; let push = d > 14 ? 1 : d < 6 ? -0.6 : 0;
        const ready = b.see > 0.55 / BOT_SKILL;
        if (b.legend === 'shock' && ready && d < WAVE_R * 0.8 && b.waveCool <= 0) {
          b.waveCool = W.shock.rate; b.safe = 0; this._wave(b.id, b.x, b.y, b.z); this._send({ k: 'wave', from: b.id, x: b.x, y: b.y, z: b.z });
        }
        const blade = b.legend && W[b.legend].melee && d < 10 ? W[b.legend] : null;   // charge in with a blade when close enough
        if (blade) { b.w = b.legend; push = d > blade.range * 0.7 ? 1.4 : 0; w = blade; }
        mx = dx / d * push - dz / d * strafe; mz = dz / d * push + dx / d * strafe; speed = 3.2 * BOT_SKILL; b.path = []; b.goal = { x: t.x, z: t.z };
        if (blade) {
          if (ready && b.cool <= 0 && d < blade.range && Math.abs(t.y - b.y) < 2) {
            b.cool = Math.max(blade.rate * 1.5, 0.2) / BOT_SKILL; b.safe = 0; this._bang(b.w, Math.hypot(b.x - this.me.x, b.z - this.me.z));
            this._hurt(t, blade.dmg * 0.8, b.id, b.w, blade.knock ? dx / d * blade.knock : 0, blade.knock ? dz / d * blade.knock : 0);
          }
        } else if (ready && b.cool <= 0 && d < w.range) {
          b.cool = (Math.max(w.rate * 2.2, 0.2) + (Math.random() < 0.08 ? 0.8 : 0)) / BOT_SKILL; b.safe = 0;
          const from = [b.x, b.y + 1.4, b.z], miss = Math.random() > clamp(0.62 - d / 130, 0.15, 0.6) * BOT_SKILL;
          const end = [t.x + (miss ? (Math.random() - 0.5) * 2.4 : 0), t.y + (t.crouch ? 0.75 : 1.2) + (miss ? (Math.random() - 0.3) * 1.2 : 0), t.z + (miss ? (Math.random() - 0.5) * 2.4 : 0)];
          this._tracer(from, end); this._bang(b.w, Math.hypot(b.x - this.me.x, b.z - this.me.z)); this._send({ k: 'shot', from: b.id, w: b.w, a: from, b: end });
          if (!miss) this._hurt(t, w.dmg * (w.pellets ? 4 : 1) * 0.6, b.id, b.w);
        }
      } else {
        if (!b.path.length) { const goal = b.goal || this._wander(b); b.goal = null; b.path = this._path(b, goal); }
        const p = b.path[0];
        if (p) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d < 0.8) b.path.shift(); else { mx = dx / d; mz = dz / d; b.yaw = Math.atan2(-dx, -dz); b.pitch = 0; } }
      }
      const ox = b.x, oz = b.z;
      this._unstick(b);
      this._move(b, mx * speed * dt, mz * speed * dt);
      b.y = this._floor(b.x, b.y, b.z);
      if ((mx || mz) && Math.hypot(b.x - ox, b.z - oz) < speed * dt * 0.25) { b.stuck = (b.stuck || 0) + dt; if (b.stuck > 0.7) { b.stuck = 0; b.path = []; b.goal = null; b.x += (Math.random() - 0.5) * 0.2; this._move(b, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2); } } else b.stuck = 0;
    },

    /* ═════ frame ═════ */
    _step(dt) {
      if (this.state !== 'play' && this.state !== 'over') return;
      this.t += dt;
      const me = this.me, k = this.keys, live = this.state === 'play' && !this.card;
      this.cool -= dt; this.waveCool = Math.max(0, (this.waveCool || 0) - dt); me.safe -= dt;
      if (me.dead > 0 && this.state === 'play') { me.dead -= dt; if (me.dead <= 0) { this._respawn(me); this._loadout(); } }
      // aiming: any gun, not while reloading, dead or in a menu
      const gun = W[this.inv[this.slot]];
      this.scoped = !!(live && !me.dead && !this.elim && gun && !gun.melee && !this.reloading && (this.aimHeld || this.aimToggle));
      // movement
      let f = 0, s = 0;
      if (live && !me.dead) { f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0); if (k.ArrowLeft) me.yaw += 2.2 * dt; if (k.ArrowRight) me.yaw -= 2.2 * dt; }
      this.moving = !!(f || s);
      if (!me.dead) this._unstick(me);
      // C sneaks; you stay (or duck) down if something is in the way of your head
      const want = live && !me.dead && !!k.KeyC;
      me.crouch = want || (!me.dead && this._blocked(me.x, me.y, me.z));
      me.eye = lerp(me.eye, me.crouch ? CROUCH_EYE : EYE, Math.min(1, dt * 14));
      const inWater = me.y < 0.2 && this.map.waters.some(w => { const d = Math.hypot(me.x - w.x, me.z - w.z); return d < w.r && !(d < w.dry); });
      const speed = (me.crouch ? 2.8 : k.ShiftLeft || k.ShiftRight ? 8.6 : 5.4) * (inWater ? 0.65 : 1) * (this.scoped ? (gun && gun.scope ? 0.45 : 0.65) : 1) * (this.inv[this.slot] === 'dagger' ? 1.12 : 1);
      if (this.moving) { const n = Math.hypot(f, s), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw); this._move(me, (-sy * f + cy * s) / n * speed * dt, (-cy * f - sy * s) / n * speed * dt); }
      if (live && !me.dead && !me.crouch && k.Space && me.ground) { me.vy = 6.6; me.ground = false; }
      const floor = this._floor(me.x, me.y, me.z);
      me.vy -= 18 * dt; let ny = me.y + me.vy * dt;
      if (me.vy > 0 && this._blocked(me.x, ny, me.z, RAD, me.crouch ? 1.15 : 1.75)) { me.vy = 0; ny = me.y; }
      if (ny <= floor || (me.ground && me.vy <= 0 && me.y - floor < 0.6 && floor - me.y < 0.6)) { ny = floor; me.vy = 0; me.ground = true; } else me.ground = false;
      me.y = ny;
      // weapons
      if (live && this.state === 'play') { const w = W[this.inv[this.slot]]; if (this.clicked || (this.firing && w && w.auto)) this._attack(); }
      this.clicked = false;
      if (this.reloading > 0) { this.reloading -= dt; if (this.reloading <= 0) { this.reloading = 0; this.ammo[this.slot] = W[this.inv[this.slot]].mag; } }
      // others
      if (this.isHost && this.state === 'play') Object.values(this.botBrain).forEach(b => this._bot(b, dt));
      const remote = this.remote || {};
      for (const id in this.ents) if (!this.players[id]) { if (this.ents[id].av) this.scene.remove(this.ents[id].av.g); delete this.ents[id]; }
      for (const id in this.players) {
        if (id === this.id) continue;
        const src = this.isHost && this.botBrain[id] ? this.botBrain[id] : remote[id]; if (!src) continue;
        const e = this.ents[id] || (this.ents[id] = { id, n: this.players[id].n, bot: !!this.players[id].bot });
        Object.assign(e, { x: src.x, y: src.y, z: src.z, yaw: src.yaw, pitch: src.pitch, w: src.w, hp: src.hp, dead: src.dead > 0, local: !!(this.isHost && this.botBrain[id]), crouch: !!src.c, skin: this.players[id].s, wear: this.players[id].w, vip: this.players[id].v, emote: src.m || '' });
        this._syncAvatar(e, dt);
      }
      this._stepWaves(dt);
      const glow = this.state === 'play' && this.roster.length > 1 && this.roster.filter(id => this.players[id] && !this.out[id]).length === 2;
      if (glow && !this.glow) { this._banner('FINAL TWO<br><small>Players now glow through walls!</small>', 4); this._sound(660, 0.6, 'sine', 0.15); }
      this.glow = glow;
      this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 0.08; this._publish(); }
      // match clock (host decides)
      if (this.state === 'play' && this.isHost && !this.over) {
        const standing = this.roster.filter(id => this.players[id] && !this.out[id]);
        if ((this.roster.length > 1 && standing.length <= 1) || this.t > MATCH_SECS) this._finish();
      }
      // effects
      for (const e of this.fx) {
        e.t -= dt;
        if (e.sink) { e.o.position.y -= dt * 1.6; if (e.t <= 0) this.scene.remove(e.o); continue; }
        if (e.v) { e.v.y -= 7 * dt; e.o.position.addScaledVector(e.v, dt); }
        if (e.grow) e.o.scale.multiplyScalar(1 + e.grow * dt);
        e.o.material.opacity = Math.max(0, e.t / e.life);
        if (e.t <= 0) { this.scene.remove(e.o); e.o.geometry.dispose(); e.o.material.dispose(); }
      }
      this.fx = this.fx.filter(e => e.t > 0);
      this.map.anims.forEach(a => a(this.t));
      for (const id in this.items) { const it = this.items[id]; it.m.rotation.y += dt * 1.2; it.g.position.y = it.y + 0.55 + Math.sin(this.t * 2 + it.x) * 0.07; }
      // camera and viewmodel
      const cam = this.camera; cam.position.set(me.x, me.y + (me.dead ? 0.5 : me.eye), me.z); cam.rotation.set(me.pitch, me.yaw, me.dead ? 0.5 : 0);
      if (this.elim) {
        let e = this.ents[this.specId]; if (!e || e.dead) { this._nextSpec(); e = this.ents[this.specId]; }
        if (e && e.av) {
          const p = e.av.g.position, yaw = e.av.g.rotation.y, bx = Math.sin(yaw), bz = Math.cos(yaw), d = Math.max(0.4, this._ray(p.x, p.y + 2, p.z, bx, 0, bz, 3.4) - 0.3);
          cam.position.set(p.x + bx * d, p.y + 2.2, p.z + bz * d); cam.rotation.set(-0.18, yaw, 0);
        }
      }
      const wk = W[this.inv[this.slot]], fov = !this.scoped ? FOV : wk.scope || (wk.type === 'RIFLE' ? 55 : 66);
      if (Math.abs(cam.fov - fov) > 0.1) { cam.fov = lerp(cam.fov, fov, Math.min(1, dt * 16)); cam.updateProjectionMatrix(); }
      this.sun.position.set(me.x + 45, 60, me.z + 30); this.sun.target.position.set(me.x, 0, me.z);
      const m = this.vmModel;
      if (m) {
        this.recoil = Math.max(0, (this.recoil || 0) - dt * 7);
        this.ads = lerp(this.ads || 0, this.scoped ? 1 : 0, Math.min(1, dt * 18));
        const a = this.ads, bob = (this.moving && me.ground ? 1 : 0.15) * (1 - a * 0.85), b = this.vmBase;
        const sightY = this.inv[this.slot] === 'shock' ? -0.15 : -0.122;
        m.position.set(lerp(b.p.x, 0, a) + Math.sin(this.t * 9) * 0.012 * bob, lerp(b.p.y, sightY, a) + Math.abs(Math.cos(this.t * 9)) * 0.012 * bob - (this.reloading > 0 ? 0.18 : 0), b.p.z - a * 0.32 + this.recoil * 0.09 * (1 - a * 0.5));
        m.rotation.set(b.r.x + this.recoil * 0.14 * (1 - a * 0.7) - (this.reloading > 0 ? 0.7 : 0), b.r.y, b.r.z);
        if (this.swing > 0) {
          const key = this.inv[this.slot], dur = key === 'katana' ? 0.5 : 0.24;
          this.swing += dt; const p = Math.min(1, this.swing / dur), a = Math.sin(p * Math.PI);
          if (key === 'katana') { m.position.x -= a * 0.55; m.position.z -= a * 0.15; m.rotation.z += a * 2.2; m.rotation.x -= a * 0.8; } else { m.position.z -= a * 0.28; m.position.x -= a * 0.14; m.rotation.x -= a * 0.7; }
          if (p >= 1) this.swing = 0;
        }
        this.vmRoot.visible = !me.dead && !(this.scoped && gun && gun.scope && this.ads > 0.6);
        if (this.flash && this.flash.material) this.flash.material.opacity = Math.max(0, this.flash.material.opacity - dt * 14);
      }
      this._emoteView(dt, cam);
      this._drawHud(dt);
    },
    _drawHud(dt) {
      const $ = i => document.getElementById(i), me = this.me, key = this.inv[this.slot] || 'fists', w = W[key];
      if (!$('gg-top')) return;
      const set = (i, v) => { const e = $(i); if (e && e._v !== v) { e._v = v; e.innerHTML = v; } };
      set('gg-wname', w.name); set('gg-wtype', w.type);
      set('gg-ammo', w.mag ? (this.reloading > 0 ? 'RELOADING' : this.ammo[this.slot] + ' <small>/ ' + w.mag + '</small>') : w.wave ? (this.waveCool > 0 ? Math.ceil(this.waveCool) + 's' : 'READY') : '');
      set('gg-slots', this.inv.map((k, i) => k ? '<span class="' + (i === this.slot ? 'on' : '') + '">' + (i + 1) + ' · ' + W[k].name + '</span>' : '<span>' + (i + 1) + ' · —</span>').join(''));
      set('gg-hpt', '❤ ' + Math.ceil(me.hp) + (me.shield > 0 ? ' · 🛡 ' + Math.ceil(me.shield) : ''));
      set('gg-extra', '🔄 Respawn tokens: ' + me.tokens + ' · ' + this.keyName('drop') + ' drop' + GUNNY_WARDROBE.emotes.filter(e => this._hasEmote(e)).map(e => ' · ' + this.keyName(e.key) + ' ' + e.icon).join(''));
      document.querySelector('.gg-bars').style.display = $('gg-cross').style.display = this.elim ? 'none' : '';
      const watched = this.elim === 'spec' && this.ents[this.specId];
      set('gg-spec', watched ? '👁 Watching ' + esc(watched.n) + ' · click for next' : ''); $('gg-hp').style.width = me.hp + '%';
      const left = Math.max(0, MATCH_SECS - this.t), mine = (this.scores[this.id] || {}).k || 0, alive = this.roster.filter(id => this.players[id] && !this.out[id]).length;
      set('gg-top', this.map.def.name + '<br>' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') + ' · Alive ' + alive + ' · Kills ' + mine);
      const a = !me.dead && !this.card ? this._aimed() : null;
      set('gg-prompt', !a ? '' : a.kind === 'cont' ? '🖱 Right-click: open the ' + this.map.containers[a.ref].kind : a.kind === 'note' ? '🖱 Right-click: read' : a.kind === 'door' ? '🖱 Right-click: use the keypad' : '🖱 Right-click: pick up<br>' + info(a.ref.key).name + ' <small>(' + info(a.ref.key).type + ')</small>');
      $('gg-scope').style.display = this.scoped && w.scope ? 'block' : 'none';
      $('gg-cross').classList.toggle('ads', this.scoped && !w.scope);
      $('gg-cross').style.visibility = this.scoped && w.scope ? 'hidden' : '';
      this.hurtT = Math.max(0, (this.hurtT || 0) - dt); $('gg-hurt').style.opacity = me.dead ? 0.8 : this.hurtT * 1.8;
      // the grace countdown
      const count = Math.max(0, Math.ceil(GRACE - this.t));
      if (count !== this.graceShown && this.state === 'play') {
        if (count) { this._banner('GRAB LOOT OR RUN! ' + count + '<br><small>PVP is off</small>', 1.5); this._sound(440, 0.15, 'square', 0.08); }
        else if (this.graceShown) { this._banner('⚔ FIGHT! ⚔<br><small>PVP is on</small>', 2); this._sound(880, 0.6, 'square', 0.15); }
        this.graceShown = count;
      }
      this.hitT = (this.hitT || 0) - dt; if (this.hitT <= 0) set('gg-hit', '');
      if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) $('gg-banner').style.display = 'none'; }
    },
    _render() {
      const r = this.renderer; r.clear(); r.render(this.scene, this.camera); if (this.glow) this._outline(); r.clearDepth(); r.render(this.vm, this.vmCam);
    },
    // Minecraft-style glow: draw only the players into a mask, then paint a line around its edge
    _outline() {
      const r = this.renderer, size = r.getDrawingBufferSize(new T.Vector2());
      let o = this.outline;
      if (!o) {
        const target = new T.WebGLRenderTarget(size.x, size.y);
        const mat = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { mask: { value: target.texture }, px: { value: new T.Vector2() } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
          fragmentShader: 'uniform sampler2D mask; uniform vec2 px; varying vec2 vUv; void main(){ float inside = texture2D(mask, vUv).r, near = 0.0, far = 0.0; for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; vec2 d = vec2(cos(a), sin(a)) * px; near = max(near, texture2D(mask, vUv + d * 3.0).r); far = max(far, texture2D(mask, vUv + d * 7.0).r); } if (inside > 0.5) gl_FragColor = vec4(1.0, 0.95, 0.35, 0.18); else if (near > 0.5) gl_FragColor = vec4(1.0, 0.95, 0.35, 1.0); else if (far > 0.5) gl_FragColor = vec4(1.0, 0.8, 0.1, 0.35); else discard; }' });
        const scene = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad);
        o = this.outline = { target, mat, quad, scene, cam: new T.Camera(), white: new T.MeshBasicMaterial({ color: '#ffffff', fog: false }), clear: new T.Color(), size: new T.Vector2() };
      }
      if (!o.size.equals(size)) { o.size.copy(size); o.target.setSize(size.x, size.y); }
      const ratio = r.getPixelRatio(); o.mat.uniforms.px.value.set(ratio / size.x, ratio / size.y);
      r.getClearColor(o.clear); const alpha = r.getClearAlpha(), shadows = r.shadowMap.autoUpdate;
      r.setRenderTarget(o.target); r.setClearColor(0x000000, 0); r.clear(); r.shadowMap.autoUpdate = false;
      this.camera.layers.set(1); this.scene.overrideMaterial = o.white;
      r.render(this.scene, this.camera);
      this.scene.overrideMaterial = null; this.camera.layers.set(0);
      r.setRenderTarget(null); r.setClearColor(o.clear, alpha); r.shadowMap.autoUpdate = shadows;
      r.render(o.scene, o.cam);
    },

    /* ═════ teardown ═════ */
    _stopWorld() {
      if (this.outline) { const o = this.outline; o.target.dispose(); o.mat.dispose(); o.white.dispose(); o.quad.geometry.dispose(); this.outline = null; }
      cancelAnimationFrame(this._raf);
      if (this._off) { this._off(); this._off = null; }
      if (document.pointerLockElement) document.exitPointerLock();
      if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      this.elim = null;
      [this.scene, this.vm].forEach(sc => sc && sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }));
      if (this._env) { this._env.dispose(); this._env = null; }
      if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
      this.renderer = this.scene = this.vm = this.vmRoot = this.vmModel = this.map = this.graph = null;
      this.ents = {}; this.items = {}; this.fx = []; this.waves = []; this.keys = {}; this.card = false; this.firing = false; this.claiming = false;
    },
    leave() {
      this._stopWorld(); this._stopParties(); this._unlistParty();
      if (this.ref) {
        const ref = this.ref; this.ref = null;
        ['host', 'players', 'match', 'chat', 'ev', 'pos', 'open', 'taken', 'drops'].forEach(k => ref.child(k).off());
        ref.onDisconnect().cancel(); ref.child('players/' + this.id).onDisconnect().cancel(); ref.child('pos/' + this.id).onDisconnect().cancel();
        if (this.isHost) ref.remove(); else { ref.child('players/' + this.id).remove(); ref.child('pos/' + this.id).remove(); }
      }
      this.isHost = false; this.game = 0; this.chatLog = []; this.lastMap = null;
      const h = document.getElementById('gg-hud'); if (h) h.innerHTML = '';
    },
    cleanup() { this.leave(); this.state = 'off'; },
    quit() { this.cleanup(); showScreen('game'); },
    esc() {
      if (this.state === 'menu') {   // close the side menu, then step back to the homepage, then leave
        const ui = document.getElementById('gg-ui');
        if (ui && ui.classList.contains('gg-open')) return this.side(false);
        return this.page === 'home' && !this.inShop && !this.inWardrobe && !this.inGuide ? this.quit() : this.menu();
      }
      if (this.state === 'off') return this.quit();
      if (this.state === 'lobby') return this.menu();
      if (this.state === 'play') {
        if (this.elim) return this.elim === 'spec' ? this.backToLobby() : this.spectate();
        if (this.card) return this._closeCard();
        this._card('<h3 style="margin:0 0 6px">Paused · Club ' + this.code + '</h3><p style="font-size:13px">' + ['forward', 'left', 'back', 'right'].map(k => this.keyName(k)).join(' ') + ' move · ' + this.keyName('sprint') + ' sprint · ' + this.keyName('sneak') + ' sneak · ' + this.keyName('jump') + ' jump · ' + this.keyName('drop') + ' drop · Left-click attack · Right-click: hold to aim, or open / pick up what you look at<br>1–4 or scroll: weapons · ' + this.keyName('reload') + ' reload · ' + this.keyName('aim') + ' toggle aim · ' + this.keyName('board') + ' scores · Enter chat</p><button onclick="GUNNY._closeCard()">RESUME</button> <button onclick="GUNNY.menu()">LEAVE CLUB</button>');
      }
    },
  };
  GUNNY.weaponList = Object.keys(W).filter(k => k !== 'fists').map(k => [k, W[k].name]);
  window.GUNNY = GUNNY;
})();
