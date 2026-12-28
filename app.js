/* The PandaGames app: installs the site with its own icon and window, on phones and computers.
   Offered once in a pop-up when someone logs on, and any time from INSTALL on the top bar. */
(() => {
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.error(e)));
  const inApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const el = id => document.getElementById(id);
  const showButton = () => { const b = el('app-install'); if (b) b.hidden = inApp(); };

  const css = document.createElement('style');
  css.textContent = `
#app-ad { position: fixed; inset: 0; z-index: 500; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(0,0,0,.78); }
#app-ad > div { width: min(360px, 100%); background: #141414; border: 2px solid #444; border-radius: 20px; padding: 24px 20px; text-align: center; color: #fff; }
#app-ad img { width: 84px; height: 84px; border-radius: 20px; }
#app-ad h2 { margin: 12px 0 6px; font-size: 21px; }
#app-ad p { margin: 0 0 6px; font-size: 14px; line-height: 1.5; color: #bbb; }
#app-ad > div { max-height: 100%; overflow-y: auto; }
#app-help { overflow: hidden; max-height: 0; opacity: 0; text-align: left; font-size: 14px; line-height: 1.5; transition: max-height .35s ease, opacity .35s ease; }
#app-help.open { max-height: 420px; opacity: 1; margin-top: 14px; }
#app-help b { display: block; text-align: center; margin-bottom: 6px; }
#app-help ol { margin: 0; padding: 10px 12px 10px 30px; background: #1f1f1f; border-radius: 12px; }
#app-help li { margin: 4px 0; }
@media (prefers-reduced-motion: reduce) { #app-help { transition: none; } }
#app-ad button { display: block; width: 100%; margin-top: 10px; padding: 12px; border-radius: 30px; font-size: 15px; font-weight: 800; cursor: pointer; background: transparent; color: #fff; border: 2px solid #444; }
#app-ad button.app-go { background: #fff; color: #000; border-color: #fff; }
.btn-install { background: #fff; color: #000; border: 0; border-radius: 20px; padding: 6px 14px; font-size: 12px; font-weight: 900; letter-spacing: 1px; cursor: pointer; }
.btn-install[hidden] { display: none; }
@media (max-width: 900px) {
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
      '<div id="app-help" aria-live="polite"></div><button class="app-go" onclick="APP.install()">INSTALL</button><button onclick="APP.close()">NOT NOW</button></div>';
    document.body.appendChild(ad);
    ad.querySelector('.app-go').focus();
  };

  // (index.html keeps the browser's install offer in window.pgOffer)
  addEventListener('beforeinstallprompt', showButton);
  addEventListener('appinstalled', () => { window.pgOffer = null; close(); const b = el('app-install'); if (b) b.hidden = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // the offer can arrive a moment after the page does, so give it a few seconds
  const waitForOffer = () => new Promise(done => {
    const until = Date.now() + 3500, look = () => (window.pgOffer || Date.now() > until ? done() : setTimeout(look, 100));
    look();
  });

  // step-by-step instructions for the device in front of them
  const steps = () => {
    const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) return ['On iPhone or iPad', ['Open PandaGames in <strong>Safari</strong>.', 'Tap the <strong>Share</strong> button (the square with an arrow).', 'Scroll down and tap <strong>Add to Home Screen</strong>.', 'Tap <strong>Add</strong>.']];
    if (/Android/.test(ua)) return ['On Android', ['Tap the <strong>three dots</strong> at the top of your browser.', 'Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.', 'Tap <strong>Install</strong>.']];
    if (/Firefox/.test(ua)) return ['Firefox on a computer cannot install apps', ['Open PandaGames in <strong>Chrome</strong> or <strong>Edge</strong>.', 'Press <strong>INSTALL</strong> there.']];
    if (/Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return ['On a Mac in Safari', ['Click <strong>File</strong> at the top of the screen.', 'Click <strong>Add to Dock</strong>.', 'Click <strong>Add</strong>.']];
    return ['On a computer (Chrome or Edge)', ['Look at the right-hand end of the <strong>address bar</strong> and click the <strong>install icon</strong>.', 'No icon? Open the browser menu (<strong>three dots</strong>).', 'Chrome: <strong>Cast, save and share</strong>, then <strong>Install page as app</strong>. Edge: <strong>Apps</strong>, then <strong>Install this site as an app</strong>.', 'Click <strong>Install</strong>.']];
  };
  const showSteps = () => {
    const [title, list] = steps(), box = el('app-help');
    box.innerHTML = '<b>' + title + '</b><ol>' + list.map(t => '<li>' + t + '</li>').join('') + '</ol>' +
      '<b style="margin-top:8px;font-weight:600;color:#bbb">If a box popped up, just press Install. Already installed? Open it from the panda controller icon.</b>';
    box.classList.add('open');
    const later = el('app-ad').querySelector('button:not(.app-go)'); if (later) later.textContent = 'CLOSE';
  };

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
    // drops the instructions down, and opens the browser's own download box as well where it has one
    async install() {
      if (!el('app-ad')) popup();
      showSteps();
      const box = () => { const o = window.pgOffer; window.pgOffer = null; o.prompt(); };
      if (window.pgOffer) return box();
      if ('onbeforeinstallprompt' in window) { await waitForOffer(); if (el('app-ad') && window.pgOffer) box(); }
    },
  };
})();
