/* GUNNY GUN GUN — the homepage, the PLAY screen, the side menu and settings (sensitivity and keys). Loaded after gunny-wardrobe.js. */
(() => {
  // id, what it says in settings, the key it has to start with
  const ACTIONS = [
    ['forward', 'Move forward', 'KeyW'], ['back', 'Move back', 'KeyS'], ['left', 'Move left', 'KeyA'], ['right', 'Move right', 'KeyD'],
    ['jump', 'Jump', 'Space'], ['sprint', 'Sprint', 'ShiftLeft'], ['sneak', 'Sneak', 'KeyC'], ['reload', 'Reload', 'KeyR'], ['aim', 'Aim on / off', 'KeyE'],
    ['use', 'Open / pick up', 'KeyF'], ['drop', 'Drop weapon', 'KeyQ'], ['board', 'Scoreboard', 'Tab'],
    ['thumbs', 'Emote: Thumbs Up', 'KeyB'], ['wave', 'Emote: Wave Dance', 'KeyZ'], ['curtsey', 'Emote: Curtsey', 'KeyX'], ['backflip', 'Emote: Backflip', 'KeyV'],
    ['spin', 'Emote: Royal Spin (VIP+)', 'KeyG'], ['roar', 'Emote: ROAR (VIP+)', 'KeyT'],
  ];
  // these already do something else (or belong to the browser), so they can't be picked
  const RESERVED = /^(Escape|Enter|NumpadEnter|Digit[1-4]|Arrow|Meta|Control|Alt|ContextMenu|F\d)/;
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const nice = code => ({ Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', Tab: 'Tab', CapsLock: 'Caps Lock', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\' })[code] || code.replace(/^(Key|Digit)/, '');

  const load = () => {
    const b = {}; ACTIONS.forEach(([id, , def]) => { b[id] = def; });
    try {
      const saved = JSON.parse(localStorage.getItem('gunnyKeys')) || {};
      // an action added since they last saved takes its usual key, or a spare one if they already use it
      const used = new Set(Object.values(saved));
      ACTIONS.forEach(([id, , def]) => { if (saved[id]) return; const key = [def, 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'KeyM', 'KeyN'].find(k => !used.has(k)); saved[id] = key; used.add(key); });
      const picked = ACTIONS.map(a => saved[a[0]]);
      if (new Set(picked).size === picked.length && picked.every(c => typeof c === 'string' && !RESERVED.test(c))) ACTIONS.forEach(([id]) => { b[id] = saved[id]; });
    } catch (e) {}
    return b;
  };

  const style = `
  #screen-gunny button.gg-play{font-size:clamp(34px,7vw,56px);padding:22px clamp(56px,14vw,120px);border-radius:22px;background:linear-gradient(#ffd23f,#ff8a00 45%,#e11d48);border:3px solid #fff6;box-shadow:0 10px 30px #e11d4888;letter-spacing:3px}
  #screen-gunny button.gg-play:hover{transform:scale(1.04)}
  #screen-gunny button.gg-ic{position:absolute;top:14px;width:54px;height:54px;padding:0;font-size:26px;z-index:2}
  .gg-shade{position:absolute;inset:0;background:#0008;opacity:0;pointer-events:none;transition:opacity .25s;z-index:3}
  .gg-side{position:absolute;top:0;bottom:0;left:0;width:min(280px,80vw);background:#0b1020;border-right:2px solid #ffffff22;padding:16px;display:flex;flex-direction:column;gap:12px;transform:translateX(-105%);visibility:hidden;transition:transform .25s,visibility .25s;z-index:4;overflow-y:auto;pointer-events:auto}
  .gg-open .gg-shade{opacity:1;pointer-events:auto}.gg-open .gg-side{transform:none;visibility:visible}
  .gg-keys{display:grid;grid-template-columns:1fr auto;gap:8px 16px;align-items:center;text-align:left;width:min(420px,96%)}
  #screen-gunny .gg-keys button{min-width:120px;padding:7px 12px}#screen-gunny .gg-keys button.wait{background:#f97316;border-color:#fff}`;

  Object.assign(GUNNY, {
    binds: load(),
    keyName(id) { return nice(this.binds[id]); },
    // turns the key you pressed into the one the game listens for, so any action can live on any key
    _canon(code) {
      for (const [id, , def] of ACTIONS) if (this.binds[id] === code) return def;
      if (ACTIONS.some(a => a[2] === code)) return null;                        // its action has moved elsewhere
      if (code === 'ShiftRight' && this.binds.sprint !== 'ShiftLeft') return null;
      return code;
    },
    _setKey(id, code) {
      if (RESERVED.test(code)) return false;
      const other = ACTIONS.find(a => a[0] !== id && this.binds[a[0]] === code);
      if (other) this.binds[other[0]] = this.binds[id];                          // swap, so two actions never share a key
      this.binds[id] = code;
      try { localStorage.setItem('gunnyKeys', JSON.stringify(this.binds)); } catch (e) {}
      return true;
    },
    resetKeys() {
      try { localStorage.removeItem('gunnyKeys'); } catch (e) {}
      this.binds = load(); this._stopRebind(); this._keyRows();
    },

    /* ═════ pages ═════ */
    _page(name) {
      this._stopRebind(); this._stopParties(); this.page = name; this.inShop = this.inWardrobe = this.inGuide = false;
      if (!document.getElementById('gg-css2')) { const s = document.createElement('style'); s.id = 'gg-css2'; s.textContent = style; document.head.appendChild(s); }
    },
    menu(msg) {
      this.leave(); this.state = 'menu'; this._page('home');
      let saved = 1; try { saved = localStorage.getItem('gunnySens') || 1; } catch (e) {}
      this.sens = Math.min(3, Math.max(0.2, +saved || 1));
      const item = (call, label) => '<button onclick="GUNNY.side(false);GUNNY.' + call + '()">' + label + '</button>';
      this._ui('<div class="gg-menu"><div class="gg-logo">GUNNY<br>GUN GUN</div><div>HARDCORE: one life. Loot, hide, find the Legendary. Last one standing wins.</div>' +
        (msg ? '<div style="color:#ff8a8a;font-weight:800">' + esc(msg) + '</div>' : '') +
        '<div style="font-weight:900;font-size:20px">🪙 <span id="gg-coins">' + (this.wallet ? this.wallet.coins : '…') + '</span> coins</div>' +
        '<div id="gg-santa" style="display:flex;flex-direction:column;align-items:center;gap:4px"></div><button class="gg-play" onclick="GUNNY.playPage()">▶ PLAY</button><div id="gg-custom"></div><button onclick="GUNNY.quit()">QUIT</button></div>' +
        '<button class="gg-ic" style="left:14px" title="Menu" aria-label="Menu" onclick="GUNNY.side(true)">☰</button>' +
        '<button class="gg-ic" style="right:14px" title="Settings" aria-label="Settings" onclick="GUNNY.settings()">⚙️</button>' +
        '<div class="gg-shade" onclick="GUNNY.side(false)"></div><div class="gg-side"><button onclick="GUNNY.side(false)">✕ CLOSE</button>' +
        item('shop', '🛒 SKIN SHOP') + item('vipShop', '👑 VIP SHOP') + item('wardrobe', '👕 WARDROBE') + item('guide', '📖 WEAPON GUIDE') + '</div>');
      this.side(false);
      this._customButton(); this._santaBanner();
    },
    side(open) { const ui = document.getElementById('gg-ui'); if (ui) ui.classList.toggle('gg-open', !!open); },
    playPage(msg) {
      this.leave(); this.state = 'menu'; this._page('play'); this.side(false);
      setTimeout(() => this._partyPanel(), 0);
      this._ui('<div class="gg-menu"><div class="gg-logo" style="font-size:48px">PLAY</div>' +
        (msg ? '<div style="color:#ff8a8a;font-weight:800">' + esc(msg) + '</div>' : '') +
        '<button class="gg-big" onclick="GUNNY.host()">🎉 HOST A CLUB</button><div id="gg-pubhost"></div><div style="font-weight:800">or join a friend\'s club</div>' +
        '<div><input id="gg-code" maxlength="4" inputmode="numeric" placeholder="Club code" autocomplete="off" style="width:130px;text-align:center" onkeydown="if(event.key===\'Enter\')GUNNY.join()"> <button onclick="GUNNY.join()">JOIN CLUB</button></div>' +
        '<div class="gg-box" style="width:min(420px,96%)"><div style="font-weight:900;margin-bottom:8px">🌐 PUBLIC PARTIES</div><div id="gg-parties" style="display:flex;flex-direction:column;gap:8px">Loading…</div></div><button onclick="GUNNY.menu()">BACK</button></div>');
    },
    async settings() {
      await this.walletReady;
      this._page('settings'); this.side(false);
      const w = this.wallet, worn = Object.values(w.wear).map(k => (GUNNY_WARDROBE.item(k) || {}).name).filter(Boolean);
      this._ui('<div class="gg-menu gg-shop"><div class="gg-logo" style="font-size:40px">SETTINGS</div><button onclick="GUNNY.menu()">BACK</button>' +
        '<canvas id="gg-look" width="520" height="520" style="width:240px;height:240px;flex:none"></canvas>' +
        '<div style="font-weight:800">Wearing: ' + esc(GUNNY_SKINS.get(w.skin).name) + (worn.length ? ' · ' + esc(worn.join(', ')) : '') + '</div>' +
        '<div style="font-weight:800">🖱 Mouse sensitivity: <span id="gg-sensv">' + this.sens.toFixed(1) + '</span><br><input type="range" min="0.2" max="3" step="0.1" value="' + this.sens + '" oninput="GUNNY.setSens(this.value)" style="width:240px;pointer-events:auto"></div>' +
        '<h3 style="margin:8px 0 0">⌨️ KEYBINDS</h3><div>Click a key, then press the new one. Esc cancels.</div><div class="gg-keys" id="gg-keys"></div>' +
        '<div style="opacity:.75;font-size:13px">Left-click attacks, right-click aims or picks up, 1–4 pick weapons and Enter chats. These stay the same.</div>' +
        '<button onclick="GUNNY.resetKeys()">RESET KEYS</button>' + this._textureSettings() + '</div>');
      this._keyRows();
      if (!window.THREE) {
        try { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = this.threeUrl; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); }); }
        catch (e) { return; }                                                    // no avatar, but the settings still work
      }
      if (this.page === 'settings' && this.state === 'menu') { this._preview(); this.showGun(); }
    },
    _keyRows(waiting, note) {
      const box = document.getElementById('gg-keys'); if (!box) return;
      box.innerHTML = ACTIONS.map(([id, label]) => '<span>' + label + '</span><button' + (waiting === id ? ' class="wait"' : '') + ' onclick="GUNNY.rebind(\'' + id + '\')">' + (waiting === id ? (note || 'Press a key…') : esc(this.keyName(id))) + '</button>').join('');
    },
    rebind(id) {
      this._stopRebind(); this._keyRows(id);
      this._rebinding = e => {
        e.preventDefault(); e.stopPropagation();
        if (e.code !== 'Escape' && !this._setKey(id, e.code)) return this._keyRows(id, 'Taken, try another');
        this._stopRebind(); this._keyRows();
      };
      document.addEventListener('keydown', this._rebinding, true);
    },
    _stopRebind() { if (this._rebinding) document.removeEventListener('keydown', this._rebinding, true); this._rebinding = null; },
  });
})();
