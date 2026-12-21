/* GUNNY GUN GUN — VIP and VIP Plus: nametags, public clubs and gun textures. Loaded after gunny-menu.js. */
(() => {
  const TIERS = [null,
    { name: 'Standard VIP', price: 8000, party: 9, badge: '⭐ VIP', perks: ['Your own two-colour nametag gradient', 'Top of the TAB leaderboard', 'Host public clubs for up to 9 players (bots welcome)'] },
    { name: 'VIP Plus', price: 9000, party: 18, badge: '👑 VIP+', perks: ['Everything in Standard VIP', '14 themed nametags', 'Above everyone on the TAB leaderboard, VIPs included', 'Host public clubs for up to 18 players', 'The Royal Spin emote, plus ROAR while you wear a dinosaur', '5 textures for every weapon (pick them in ⚙️ Settings)'] },
  ];
  // nametag themes: name, the two icons, background colours, lettering
  const TAGS = {
    panda: ['Panda', '🐼', '🎋', '#f8fafc', '#cbd5e1', '#111111'],
    bamboo: ['Bamboo Grove', '🎋', '🐼', '#14532d', '#65a30d', '#f7fee7'],
    dino: ['Dinosaur', '🦖', '🦕', '#3f6212', '#a3e635', '#111111'],
    fossil: ['Fossil', '🦴', '🦖', '#78552f', '#d6b98c', '#1c1208'],
    octopus: ['Ocean Octopus', '🐙', '🌊', '#1e3a8a', '#7c3aed', '#e0f2fe'],
    shark: ['Shark Attack', '🦈', '🌊', '#0c4a6e', '#64748b', '#ffffff'],
    reef: ['Coral Reef', '🐠', '🐚', '#0891b2', '#fb7185', '#ffffff'],
    parrot: ['Parrot', '🦜', '🌴', '#dc2626', '#16a34a', '#fef9c3'],
    flamingo: ['Flamingo', '🦩', '🦩', '#db2777', '#fda4af', '#ffffff'],
    owl: ['Night Owl', '🦉', '🌙', '#1e1b4b', '#4338ca', '#fde68a'],
    dragon: ['Dragon', '🐉', '🔥', '#7f1d1d', '#ea580c', '#fef08a'],
    galaxy: ['Galaxy', '🌌', '✨', '#0b0a2a', '#7e22ce', '#f5d0fe'],
    fire: ['Inferno', '🔥', '🔥', '#991b1b', '#facc15', '#ffffff'],
    ice: ['Frozen', '❄️', '🐧', '#e0f2fe', '#38bdf8', '#082f49'],
  };
  const TEXTURES = { panda: 'Panda', scales: 'Dino Scales', ocean: 'Ocean Wave', galaxy: 'Galaxy', flame: 'Flame' };
  const HEX = /^#[0-9a-f]{6}$/i;
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // other players send these, so only known values get through
  function clean(v) {
    if (!v || (v.t !== 1 && v.t !== 2)) return null;
    const out = { t: v.t, c1: HEX.test(v.c1) ? v.c1 : '#ffd23f', c2: HEX.test(v.c2) ? v.c2 : '#f472b6', tag: v.t === 2 && own(TAGS, v.tag) ? v.tag : '', x: {} };
    if (v.t === 2) for (const k in v.x || {}) if (own(TEXTURES, v.x[k])) out.x[k] = v.x[k];
    return out;
  }

  /* ═════ nametags ═════ */
  function tagCanvas(name, vip) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 80; const g = c.getContext('2d'), v = clean(vip), tag = v && TAGS[v.tag];
    const label = tag ? tag[1] + ' ' + name + ' ' + tag[2] : (v ? (v.t === 2 ? '👑 ' : '⭐ ') : '') + name;
    let size = 38; do { g.font = 'bold ' + size + 'px Arial'; } while (g.measureText(label).width > 470 && --size > 18);
    const w = g.measureText(label).width, x0 = 256 - w / 2;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const shade = (a, b) => { const f = g.createLinearGradient(x0, 0, x0 + w, 0); f.addColorStop(0, a); f.addColorStop(1, b); return f; };
    if (tag) {
      g.fillStyle = shade(tag[3], tag[4]); g.strokeStyle = '#000'; g.lineWidth = 4;
      g.beginPath(); const l = x0 - 18, r = x0 + w + 18; g.moveTo(l + 30, 8); g.arcTo(r, 8, r, 72, 30); g.arcTo(r, 72, l, 72, 30); g.arcTo(l, 72, l, 8, 30); g.arcTo(l, 8, r, 8, 30); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = tag[5]; g.fillText(label, 256, 42);
    } else {
      g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(label, 256, 42);
      g.fillStyle = v ? shade(v.c1, v.c2) : '#fff'; g.fillText(label, 256, 42);
    }
    return c;
  }
  // the same look in the lobby and the scoreboard
  function nameHtml(name, vip) {
    const v = clean(vip);
    if (!v) return esc(name);
    const t = TAGS[v.tag];
    if (t) return '<span style="display:inline-block;padding:1px 9px;border-radius:12px;font-weight:900;background:linear-gradient(90deg,' + t[3] + ',' + t[4] + ');color:' + t[5] + '">' + t[1] + ' ' + esc(name) + ' ' + t[2] + '</span>';
    return (v.t === 2 ? '👑 ' : '⭐ ') + '<span style="font-weight:900;background:linear-gradient(90deg,' + v.c1 + ',' + v.c2 + ');-webkit-background-clip:text;background-clip:text;color:transparent">' + esc(name) + '</span>';
  }

  /* ═════ gun textures ═════ */
  const canvases = {}, textures = {};
  function pattern(key) {
    if (canvases[key]) return canvases[key];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;          // the same pattern for everybody
    const fill = col => { g.fillStyle = col; g.fillRect(0, 0, 128, 128); };
    const dot = (col, x, y, rx, ry = rx, a = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.3); g.fill(); };
    if (key === 'panda') { fill('#f4f4f0'); for (let i = 0; i < 14; i++) dot('#111114', rnd() * 128, rnd() * 128, 10 + rnd() * 14, 8 + rnd() * 10, rnd() * 3); }
    if (key === 'scales') { fill('#2f6b1f'); for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) { dot('#14350d', x * 16 + (y % 2) * 8, y * 14, 10); dot(rnd() > 0.2 ? '#6fbf3a' : '#c9e85a', x * 16 + (y % 2) * 8, y * 14 - 2, 8); } }
    if (key === 'ocean') { fill('#0b3d6e'); g.lineWidth = 6; for (let y = 6; y < 140; y += 18) { g.strokeStyle = y % 36 === 6 ? '#22d3ee' : '#60a5fa'; g.beginPath(); for (let x = 0; x <= 128; x += 4) g.lineTo(x, y + Math.sin(x / 128 * Math.PI * 4) * 6); g.stroke(); } for (let i = 0; i < 20; i++) dot('#e0f2fe', rnd() * 128, rnd() * 128, 1.5 + rnd() * 2); }
    if (key === 'galaxy') { fill('#150a33'); for (let i = 0; i < 12; i++) { const x = rnd() * 128, y = rnd() * 128, r = 20 + rnd() * 30, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, i % 2 ? '#c026d3cc' : '#2563ebcc'); f.addColorStop(1, '#00000000'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); } for (let i = 0; i < 70; i++) dot('#fff', rnd() * 128, rnd() * 128, rnd() * 1.6); }
    if (key === 'flame') { fill('#2a0a05'); for (const [col, h] of [['#b91c1c', 100], ['#f97316', 72], ['#fde047', 42]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 128); for (let x = 0; x <= 128; x += 16) { g.quadraticCurveTo(x - 10, 128 - h * 0.3, x - 4 + rnd() * 8, 128 - h * (0.6 + rnd() * 0.4)); g.quadraticCurveTo(x + 4, 128 - h * 0.3, x + 8, 128 - h * 0.25); } g.lineTo(128, 128); g.fill(); } }
    return (canvases[key] = c);
  }
  // wraps the pattern round the bright parts of a weapon; grips and barrels stay dark
  function paint(T, group, key) {
    if (!own(TEXTURES, key)) return;
    const tex = textures[key] || (textures[key] = (() => { const t = new T.CanvasTexture(pattern(key)); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; return t; })());
    const extruded = textures[key + 'x'] || (textures[key + 'x'] = (() => { const t = tex.clone(); t.repeat.set(4, 4); t.needsUpdate = true; return t; })());
    group.traverse(o => {
      const m = o.material; if (!m || !m.color) return;
      const h = m.color.getHex(); if ((h >> 16) + (h >> 8 & 255) + (h & 255) < 160) return;
      const s = o.material = m.clone(); s.color.set('#ffffff'); s.metalness = 0.25; s.roughness = 0.45; s.map = o.geometry.type === 'ExtrudeGeometry' ? extruded : tex;
      s.emissive.set('#ffffff'); s.emissiveMap = s.map; s.emissiveIntensity = 0.18;
    });
  }

  window.GUNNY_VIP = { tiers: TIERS, tags: TAGS, textures: TEXTURES, clean, tagCanvas, nameHtml, paint };

  Object.assign(GUNNY, {
    _tier() { return (this.wallet && this.wallet.vip) || 0; },
    // what goes to the other players
    _vip() {
      const w = this.wallet; if (!w || !w.vip) return null;
      return clean({ t: w.vip, c1: w.vipCols[0], c2: w.vipCols[1], tag: w.vipTag, x: w.tex });
    },
    _myTex(key) { return this._tier() === 2 ? this.wallet.tex[key] : ''; },
    _nameHtml(id) { return nameHtml(this._name(id), this.players[id] && this.players[id].v); },
    _rank(id) { const v = clean(this.players[id] && this.players[id].v); return v ? v.t : 0; },

    /* ═════ the VIP shop, opened from the side menu ═════ */
    async vipShop() {
      await this.walletReady;
      if (this.state !== 'menu') return;
      this._page('vip');
      this._ui('<div class="gg-menu gg-shop"><div class="gg-logo" style="font-size:40px">VIP SHOP</div><div style="font-weight:900;font-size:18px">🪙 <span id="gg-vcoins"></span> coins <button onclick="GUNNY.menu()">BACK</button></div>' +
        '<div id="gg-vipbody" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:10px"></div></div>');
      this._vipBody();
    },
    _vipBody() {
      const box = document.getElementById('gg-vipbody'); if (!box) return;
      document.getElementById('gg-vcoins').textContent = this.wallet.coins;
      box.innerHTML = this._vipPanel();
    },
    _vipPanel() {
      const w = this.wallet;
      const tiers = [1, 2].map(n => {
        const t = TIERS[n];
        return '<div class="gg-box" style="max-width:300px;text-align:left"><h3 style="margin:0 0 6px">' + t.badge + ' · ' + t.name + '</h3><ul style="margin:0 0 10px;padding-left:18px">' + t.perks.map(p => '<li>' + p + '</li>').join('') + '</ul>' +
          (w.vip >= n ? '<b>✅ ' + (w.vip === n ? 'YOURS' : 'INCLUDED') + '</b>' : '<button onclick="GUNNY.buyVip(' + n + ')"' + (w.coins < t.price ? ' disabled' : '') + '>🪙 ' + t.price + '</button>') + '</div>';
      }).join('');
      let h = '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:stretch">' + tiers + '</div>';
      if (!w.vip) return h;
      h += '<h3 style="margin:8px 0 0">YOUR NAMETAG</h3><img id="gg-tagshow" alt="Your nametag" style="width:min(420px,96%)" src="' + tagCanvas(this.name, this._vip()).toDataURL() + '">' +
        '<div style="font-weight:800">Gradient colours ' + [0, 1].map(i => '<input type="color" aria-label="Nametag colour ' + (i + 1) + '" value="' + w.vipCols[i] + '" style="width:64px;height:42px;padding:2px;vertical-align:middle" oninput="GUNNY.vipColour(' + i + ',this.value)" onchange="GUNNY.vipColour(' + i + ',this.value,true)">').join(' ') + '</div>';
      if (w.vip === 2) h += '<div>Or pick a themed nametag:</div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:760px">' +
        [['', ['My gradient']]].concat(Object.entries(TAGS)).map(([k, t]) => '<button onclick="GUNNY.vipStyle(\'' + k + '\')" style="' + (k ? 'background:linear-gradient(90deg,' + t[3] + ',' + t[4] + ');color:' + t[5] + ';' : '') + (w.vipTag === k ? 'border-color:#fff;outline:3px solid #ffd23f' : '') + '">' + (k ? t[1] + ' ' : '') + t[0] + '</button>').join('') + '</div>';
      return h;
    },
    buyVip(n) {
      const w = this.wallet, t = TIERS[n];
      if (!w || !t || w.vip >= n || w.coins < t.price) return;
      w.coins -= t.price; w.vip = n; this.saveWallet(); this._vipBody(); this._sound(880, 0.5, 'triangle', 0.18);
    },
    vipColour(i, col, done) {
      const w = this.wallet; if (!w || !w.vip || !HEX.test(col)) return;
      w.vipCols[i] = col; w.vipTag = '';
      const img = document.getElementById('gg-tagshow'); if (img) img.src = tagCanvas(this.name, this._vip()).toDataURL();
      if (done) { this.saveWallet(); this._vipBody(); }               // redraw only once the picker has closed
    },
    vipStyle(k) { const w = this.wallet; if (!w || w.vip !== 2 || (k && !own(TAGS, k))) return; w.vipTag = k; this.saveWallet(); this._vipBody(); },

    /* ═════ gun textures, on the settings page ═════ */
    _textureSettings() {
      if (this._tier() < 2) return '<div style="opacity:.75">🎨 Custom gun textures come with 👑 VIP Plus (☰ Menu → VIP Shop).</div>';
      return '<h3 style="margin:8px 0 0">🎨 GUN TEXTURES</h3><div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:min(640px,96%)">' +
        // stays on screen while you scroll the list, so you can always see what you picked
        '<div style="position:sticky;top:-12px;z-index:1;width:100%;text-align:center;background:#0b1020;border:1px solid #ffffff33;border-radius:14px;padding:6px"><img id="gg-gunshow" alt="" style="width:min(320px,100%);aspect-ratio:2/1;display:block;margin:0 auto"><div id="gg-gunname" style="font-weight:900" aria-live="polite">Loading…</div></div>' +
        '<div id="gg-tex" style="display:flex;flex-direction:column;gap:8px;width:100%">' + this._textureRows() + '</div></div>';
    },
    // the big picture of the weapon being customised
    showGun(key) {
      const img = document.getElementById('gg-gunshow'), hit = this.weaponList.find(x => x[0] === (key || this.texShow || 'pistol'));
      if (!img || !hit || !window.THREE) return;
      this.texShow = hit[0];
      const tex = this.wallet.tex[hit[0]] || '';
      try { img.src = this._shootGuns([hit[0]], () => tex)[hit[0]]; } catch (e) { console.error(e); }
      img.alt = hit[1]; document.getElementById('gg-gunname').textContent = hit[1] + ' · ' + (TEXTURES[tex] || 'Original');
    },
    _textureRows() {
      return this.weaponList.map(([key, name]) => '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center"><button title="Look at the ' + name + '" onclick="GUNNY.showGun(\'' + key + '\')" style="width:150px;padding:6px 4px;font-size:13px">👁 ' + name + '</button>' +
        [''].concat(Object.keys(TEXTURES)).map(t => {
          const on = (this.wallet.tex[key] || '') === t, label = t ? TEXTURES[t] : 'Original';
          return '<button title="' + label + '" aria-label="' + name + ': ' + label + '" aria-pressed="' + on + '" onclick="GUNNY.setTexture(\'' + key + '\',\'' + t + '\')" style="width:44px;height:32px;padding:0;background:' + (t ? 'url(' + pattern(t).toDataURL() + ') center/cover' : '#4b5563') + ';border:3px solid ' + (on ? '#ffd23f' : '#ffffff33') + '">' + (t ? '' : '✖') + '</button>';
        }).join('') + '<span style="width:90px;font-size:13px;text-align:left">' + (TEXTURES[this.wallet.tex[key]] || 'Original') + '</span></div>').join('');
    },
    setTexture(key, t) {
      const w = this.wallet; if (this._tier() < 2 || (t && !own(TEXTURES, t)) || !this.weaponList.some(x => x[0] === key)) return;
      if (t) w.tex[key] = t; else delete w.tex[key];
      this.saveWallet(); const box = document.getElementById('gg-tex'); if (box) box.innerHTML = this._textureRows();
      this.showGun(key);
    },

    /* ═════ public clubs ═════ */
    // keeps this host's club in the public list
    _listParty(playing) {
      if (!this.isHost || !this.isPublic || !this.ref) return;
      this.partyPlaying = this.partyPlaying || !!playing;
      this.listing.set({ h: this.name, id: this.id, n: Object.keys(this.players).length || 1, max: this.max, play: this.partyPlaying, t: Date.now() });
    },
    _unlistParty() {
      if (this.listing) {
        this._announceEnd(this.code, this.id, this.name);   // before the listing goes, so it is only ever announced once
        this.listing.onDisconnect().cancel(); this.listing.remove(); this.listing = null;
      }
      this.isPublic = this.partyPlaying = false;
    },
    // notices in the main PandaGames chat (plain text, no emojis)
    _announceStart() { if (!this.offline && typeof postSystemMsg === 'function') postSystemMsg(this.name + ' IS HOSTING A PUBLIC CLUB'); },
    // whoever gets here first posts it. Every online player watches for clubs disappearing, so it still happens if the host just closes the tab.
    _announceEnd(code, id, name) {
      if (this.offline || typeof postSystemMsg !== 'function' || typeof getDb !== 'function') return;
      const db = getDb(); if (!db || !code || !id) return;
      db.ref('announced/' + code + '_' + id).transaction(c => (c ? undefined : true))
        .then(r => { if (r && r.committed) postSystemMsg("THE PUBLIC CLUB HOSTED BY " + name + " WAS DISBANDED"); }).catch(() => {});
    },
    _stopParties() { if (this.partyRef) { this.partyRef.off('value', this._partyCb); this.partyRef = null; } },
    _watchParties() {
      this._stopParties();
      const ref = this.partyRef = this._db().ref('gunny/public');
      ref.on('value', this._partyCb = s => {
        const box = document.getElementById('gg-parties'); if (!box || this.partyRef !== ref) return;
        const list = Object.entries(s.val() || {}).filter(([code, p]) => /^\d{4}$/.test(code) && p && p.h && Date.now() - p.t < 6 * 3600e3).sort((a, b) => b[1].t - a[1].t).slice(0, 12);
        box.innerHTML = list.length ? list.map(([code, p]) => {
          const n = +p.n || 1, max = Math.min(18, +p.max || 9);
          return '<div style="display:flex;gap:12px;align-items:center;justify-content:space-between"><span><b>' + esc(p.h) + '</b> · ' + n + '/' + max + (p.play ? ' · in a match' : '') + '</span><button onclick="GUNNY.join(\'' + code + '\')"' + (n >= max ? ' disabled' : '') + '>' + (n >= max ? 'FULL' : 'JOIN') + '</button></div>';
        }).join('') : '<div style="opacity:.75">No public clubs right now.</div>';
      });
    },
    async _partyPanel() {
      await this.walletReady;
      const host = document.getElementById('gg-pubhost'); if (!host) return;
      const t = this._tier();
      host.innerHTML = t ? '<button class="gg-big" onclick="GUNNY.host(true)">🌐 HOST A PUBLIC CLUB</button><div style="font-size:13px;opacity:.8">Anyone can join · up to ' + TIERS[t].party + ' players</div>' : '<div style="opacity:.75">Hosting public clubs comes with ⭐ VIP (☰ Menu → VIP Shop).</div>';
      this._watchParties();
    },
  });
})();
