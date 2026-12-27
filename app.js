/* The PandaGames app: installs the site with its own icon and window, on phones and computers.
   Offered once in a pop-up when someone logs on, and any time from INSTALL on the top bar. */
(() => {
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.error(e)));
  const inApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let offer = null;   // the browser's own install prompt, when it has one
  const el = id => document.getElementById(id);
  const showButton = () => { const b = el('app-install'); if (b) b.hidden = inApp(); };

  const css = document.createElement('style');
  css.textContent = `
#app-ad { position: fixed; inset: 0; z-index: 500; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(0,0,0,.78); }
#app-ad > div { width: min(360px, 100%); background: #141414; border: 2px solid #444; border-radius: 20px; padding: 24px 20px; text-align: center; color: #fff; }
#app-ad img { width: 84px; height: 84px; border-radius: 20px; }
#app-ad h2 { margin: 12px 0 6px; font-size: 21px; }
#app-ad p { margin: 0 0 6px; font-size: 14px; line-height: 1.5; color: #bbb; }
#app-ad p:empty { display: none; }
#app-ad #app-help { color: #fff; font-weight: 700; }
#app-ad button { display: block; width: 100%; margin-top: 10px; padding: 12px; border-radius: 30px; font-size: 15px; font-weight: 800; cursor: pointer; background: transparent; color: #fff; border: 2px solid #444; }
#app-ad button.app-go { background: #fff; color: #000; border-color: #fff; }
.btn-install { background: #fff; color: #000; border: 0; border-radius: 20px; padding: 6px 14px; font-size: 12px; font-weight: 900; letter-spacing: 1px; cursor: pointer; }
.btn-install[hidden] { display: none; }
@media (max-width: 600px) {
  #screen-game .game-topbar { padding-left: 8px; padding-right: 8px; }
  #screen-game .game-topbar .topbar-username { display: none; }
  #screen-game .game-topbar-brand { font-size: 13px; white-space: nowrap; }
  #screen-game .game-topbar-right { gap: 6px; }
  #screen-game .game-topbar-right button { padding: 6px 9px; font-size: 11px; letter-spacing: 0; white-space: nowrap; }
  #screen-game.is-admin .game-topbar-brand { font-size: 0; }   /* the extra accounts button needs the room */
  #screen-game.is-admin .game-topbar-brand span { font-size: 18px; }
}`;
  document.head.appendChild(css);

  const close = () => { const a = el('app-ad'); if (a) a.remove(); };
  const popup = () => {
    close();
    const ad = document.createElement('div'); ad.id = 'app-ad';
    ad.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="app-title"><img src="icon-192.png?v=3" alt="">' +
      '<h2 id="app-title">Download the PandaGames app</h2><p>Get PandaGames with its own icon and window, on your phone or computer.</p>' +
      '<p id="app-help" aria-live="polite"></p><button class="app-go" onclick="APP.install()">INSTALL</button><button onclick="APP.close()">NOT NOW</button></div>';
    document.body.appendChild(ad);
    ad.querySelector('.app-go').focus();
  };

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; showButton(); });
  addEventListener('appinstalled', () => { offer = null; close(); const b = el('app-install'); if (b) b.hidden = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  window.APP = {
    close,
    // the advert: once for each account on each device, and never inside the app itself
    welcome(username) {
      showButton();
      if (inApp()) return;
      const key = 'pg_app_ad_' + String(username).toLowerCase();
      try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) {}
      popup();
    },
    async install() {
      if (offer) { const o = offer; offer = null; close(); o.prompt(); await o.userChoice; return; }
      // no prompt from this browser: say how to do it by hand
      if (!el('app-ad')) popup();
      const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      el('app-help').textContent = ios ? 'On iPhone or iPad: open this page in Safari, tap the Share button, then "Add to Home Screen".'
        : /Android/.test(ua) ? 'Open your browser menu (the three dots), then "Install app" or "Add to Home screen".'
        : 'In Chrome or Edge, click the install icon at the right of the address bar, or open the menu and choose "Install PandaGames".';
    },
  };
})();
