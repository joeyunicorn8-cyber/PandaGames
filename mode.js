/* OFFLINE / ONLINE mode. The switch is kept on this device and flipping it needs no internet.
   Offline: nothing talks to the database, you go straight in as whoever last logged in here (or as Guest),
   and the games that can't work without the internet are greyed out. */
(() => {
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const chosen = get('pg_mode') === 'offline';
  const offline = chosen || navigator.onLine === false;   // no connection at all: start offline by itself
  window.PG_OFFLINE = offline;
  const NEEDS_NET = '.quizzer-btn, .dpg-btn, .feelings-hub-btn';
  const el = id => document.getElementById(id);

  const css = document.createElement('style');
  css.textContent = `
.btn-mode { border-radius: 20px; padding: 6px 14px; font-size: 12px; font-weight: 900; letter-spacing: 1px; cursor: pointer; background: transparent; color: #4ade80; border: 2px solid #4ade80; white-space: nowrap; }
.btn-mode.off { color: #fbbf24; border-color: #fbbf24; }
#screen-landing .btn-mode { margin-top: 16px; }
html.pg-offline .game-hub :is(${NEEDS_NET}) { opacity: .3; }
#pg-note { position: fixed; left: 50%; bottom: 90px; transform: translateX(-50%); z-index: 600; width: max-content; max-width: 90vw; background: #1c1c1c; color: #fff; border: 2px solid #fbbf24; border-radius: 12px; padding: 10px 16px; font-size: 14px; font-weight: 700; text-align: center; }`;
  document.head.appendChild(css);
  document.documentElement.classList.toggle('pg-offline', offline);

  let timer;
  const note = text => {
    let n = el('pg-note');
    if (!n) { n = document.createElement('div'); n.id = 'pg-note'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
    n.textContent = text; clearTimeout(timer); timer = setTimeout(() => n.remove(), 6000);
  };

  window.MODE = {
    offline,
    // the page restarts in the other mode; it loads from the saved copy, so no internet is needed
    toggle() {
      set('pg_mode', offline ? null : 'offline');
      if (offline) set('pg_resume', '1');
      location.reload();
    },
    // remember who is logged in on this device, until they log out
    remember(username) { if (username !== 'Guest') set('pg_last_user', username); },
    forget() { set('pg_last_user', null); },
  };

  addEventListener('click', e => {
    if (offline && e.target.closest && e.target.closest('.game-hub :is(' + NEEDS_NET + ')')) { e.preventDefault(); e.stopPropagation(); note('That game needs online mode.'); }
  }, true);

  addEventListener('load', () => {
    document.querySelectorAll('.btn-mode').forEach(b => { b.textContent = offline ? 'OFFLINE' : 'ONLINE'; b.classList.toggle('off', offline); b.title = offline ? 'Switch to online mode' : 'Switch to offline mode'; });
    const resume = get('pg_resume') === '1', who = get('pg_last_user');
    set('pg_resume', null);
    if (offline) enterGame(who || 'Guest');
    else if (resume && who) enterGame(who);
    if (offline) note(chosen ? 'Offline mode. Press OFFLINE to go back online.' : 'No internet, so you are in offline mode.');
    else if (navigator.onLine === false) note('Online mode, but there is no connection yet.');
  });
})();
