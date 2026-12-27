/* "Get the app": installs PandaGames with its own icon and window, on phones and computers. */
(() => {
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.error(e)));
  const inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let offer = null;   // the browser's own install prompt, when it has one
  const button = () => document.getElementById('app-install'), help = () => document.getElementById('app-help');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
  addEventListener('appinstalled', () => { offer = null; if (button()) button().hidden = true; if (help()) help().textContent = 'PandaGames is installed. Look for the panda icon.'; });
  window.APP = {
    async install() {
      if (offer) { const o = offer; offer = null; o.prompt(); await o.userChoice; return; }
      const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      help().textContent = ios ? 'On iPhone or iPad: open this page in Safari, tap the Share button, then "Add to Home Screen".'
        : /Android/.test(ua) ? 'Open your browser menu (the three dots), then "Install app" or "Add to Home screen".'
        : 'In Chrome or Edge, click the install icon at the right of the address bar, or open the menu and choose "Install PandaGames".';
    },
  };
  if (inApp && button()) button().hidden = true;
})();
