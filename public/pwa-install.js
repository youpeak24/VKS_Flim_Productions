/*
 * "Install app" prompt. No dependencies. Loaded from index.html:
 *   <script src="/pwa-install.js" defer data-name="..." data-color="#..." data-icon="/..."></script>
 *
 * Browsers only open their own install dialog after a tap, so this shows a sheet automatically
 * and the visitor taps once:
 *   - Android Chrome / Edge / Samsung: one-tap Install (menu steps if the browser holds it back)
 *   - iPhone / iPad: Add to Home Screen steps (Apple has no install API)
 *   - Instagram, Facebook etc. in-app browsers: "open in Chrome / Safari" (they cannot install)
 *   - Desktop: only when the browser says the site can be installed
 * Never shown inside the installed app or on admin pages. "Not now" hides it until the next visit.
 */
(function () {
  'use strict';

  var script = document.currentScript;
  if (!script || window.__pwaInstall || window.top !== window.self) return;
  window.__pwaInstall = true;

  var NAME = script.getAttribute('data-name') || document.title;
  var COLOR = script.getAttribute('data-color') || '#111827';
  var ICON = script.getAttribute('data-icon') || '/apple-touch-icon.png';
  var SKIP = /^\/(admin|shell-private)(\/|$)/i;
  var DISMISSED = 'pwa-install-dismissed';
  var INSTALLED = 'pwa-install-done';

  if ('serviceWorker' in navigator && window.isSecureContext) {
    var register = function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register);
  }

  function read(store, key) {
    try { return window[store].getItem(key); } catch (e) { return null; }
  }
  function write(store, key, value) {
    try {
      if (value === null) window[store].removeItem(key);
      else window[store].setItem(key, value);
    } catch (e) { /* storage blocked: the prompt still works */ }
  }

  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  var inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|LinkedInApp|Snapchat|Twitter|; wv\)/i.test(ua) ||
    (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua));

  function standalone() {
    return navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }
  if (standalone()) return;

  var deferred = null;   // the browser's beforeinstallprompt event, once it arrives
  var due = false;       // true once it is time to show the sheet
  var closed = read('sessionStorage', DISMISSED) === '1';
  var message = '';      // replaces the body after install / copy
  var host = null, root = null;

  function mode() {
    if (deferred) return 'native';
    if (read('localStorage', INSTALLED) === '1') return null;
    if (inApp && (ios || android)) return 'inapp';
    if (ios) return 'ios';
    if (android) return 'android';
    return null;
  }

  function dismiss() {
    closed = true;
    write('sessionStorage', DISMISSED, '1');
    render();
  }

  function install() {
    var event = deferred;
    if (!event) return;
    deferred = null; // an event can only be used once
    Promise.resolve()
      .then(function () { return event.prompt(); })
      .then(function () { return event.userChoice; })
      .then(function (choice) {
        if (choice && choice.outcome === 'accepted') done();
        else dismiss();
      })
      .catch(function () { render(); }); // falls back to the menu steps
    render();
  }

  function done() {
    write('localStorage', INSTALLED, '1');
    message = 'Installing… you will find ' + NAME + ' on your home screen.';
    render();
    setTimeout(function () { closed = true; message = ''; render(); }, 4500);
  }

  function copyLink(button) {
    var ok = function () { button.textContent = 'Link copied'; };
    var fail = function () { window.prompt('Copy this link:', location.href); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(ok, fail);
    else fail();
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  var SHARE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M6 11H5v10h14V11h-1"/></svg>';

  function steps(items) {
    var list = el('ol');
    items.forEach(function (html, i) {
      var li = el('li');
      li.appendChild(el('b', 'n', String(i + 1)));
      var t = el('span');
      t.innerHTML = html; // constant strings from this file only
      li.appendChild(t);
      list.appendChild(li);
    });
    return list;
  }

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box}',
    '.card{position:fixed;z-index:2147483647;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));',
    'bottom:calc(12px + env(safe-area-inset-bottom));max-width:420px;margin:0 auto;max-height:calc(100% - 24px);overflow-y:auto;',
    'background:#fff;color:#111827;border:1px solid rgba(0,0,0,.08);border-radius:20px;padding:16px;',
    'box-shadow:0 12px 40px rgba(0,0,0,.22);font:400 14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
    'text-align:left;letter-spacing:normal;text-transform:none;animation:in .35s ease both}',
    '@media (min-width:700px){.card{left:auto;right:20px;bottom:20px;width:380px}}',
    '@keyframes in{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){.card{animation:none}}',
    '.top{display:flex;align-items:center;gap:12px;padding-right:36px}',
    '.icon{width:52px;height:52px;border-radius:13px;object-fit:contain;background:#fff;border:1px solid rgba(0,0,0,.08);flex:none}',
    '.t{font-size:16px;font-weight:700;line-height:1.25}',
    '.s{font-size:13px;color:#4b5563;margin-top:2px}',
    '.x{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:#6b7280;',
    'font-size:26px;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    'ol{list-style:none;margin:14px 0 0;padding:12px;background:#f3f4f6;border-radius:14px;display:grid;gap:10px}',
    'li{display:flex;align-items:flex-start;gap:10px;font-size:13.5px}',
    'li svg{vertical-align:-4px}',
    'strong{font-weight:650}',
    '.n{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:12px;font-weight:700}',
    '.row{display:flex;gap:8px;margin-top:14px}',
    '.btn{min-height:46px;border-radius:999px;border:0;padding:10px 16px;font:600 15px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
    'cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;-webkit-tap-highlight-color:transparent}',
    '.main{flex:1;color:#fff}',
    '.alt{flex:1;background:#f3f4f6;color:#374151}',
    '.btn:focus-visible,.x:focus-visible{outline:2px solid #2563eb;outline-offset:2px}',
    '.msg{margin-top:14px;font-size:14px;color:#374151}'
  ].join('');

  var shown = '';

  function render() {
    if (!document.body) return;
    var m = message ? 'message' : mode();
    var visible = m && due && !closed && !SKIP.test(location.pathname);
    var key = visible ? m + message : '';
    if (key === shown) return;
    shown = key;

    if (!visible) {
      if (host) { host.remove(); host = root = null; }
      return;
    }
    if (!host) {
      host = document.createElement('div');
      host.id = 'pwa-install';
      host.setAttribute('data-lenis-prevent', '');
      root = host.attachShadow({ mode: 'open' });
      document.body.appendChild(host);
    }
    root.textContent = '';

    var style = el('style', '', CSS + '.n,.main{background:' + COLOR + '}');
    var card = el('div', 'card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Install ' + NAME);

    var x = el('button', 'x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    x.onclick = dismiss;
    card.appendChild(x);

    var top = el('div', 'top');
    var img = el('img', 'icon');
    img.src = ICON;
    img.alt = '';
    var text = el('div');
    text.appendChild(el('div', 't', 'Install ' + NAME));
    text.appendChild(el('div', 's', 'Add it to your home screen and open it like an app.'));
    top.appendChild(img);
    top.appendChild(text);
    card.appendChild(top);

    var row = el('div', 'row');
    function button(cls, label, fn) {
      var b = el('button', 'btn ' + cls, label);
      b.type = 'button';
      b.onclick = fn;
      row.appendChild(b);
      return b;
    }

    if (m === 'message') {
      card.appendChild(el('div', 'msg', message));
    } else if (m === 'native') {
      button('main', 'Install app', install);
      button('alt', 'Not now', dismiss);
    } else if (m === 'ios') {
      card.appendChild(steps([
        'Tap the <strong>Share</strong> button ' + SHARE + ' (if you don’t see it, tap <strong>•••</strong> first)',
        'Scroll down and tap <strong>Add to Home Screen</strong>',
        'Tap <strong>Add</strong>'
      ]));
      button('alt', 'Not now', dismiss);
    } else if (m === 'android') {
      card.appendChild(steps([
        'Open your browser menu <strong>⋮</strong> or <strong>☰</strong>',
        'Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>',
        'Confirm with <strong>Install</strong> or <strong>Add</strong>'
      ]));
      button('alt', 'Not now', dismiss);
    } else {
      card.appendChild(steps(android ? [
        'Apps can’t be installed from inside this app’s browser',
        'Tap <strong>Open in Chrome</strong> below, then tap <strong>Install</strong>'
      ] : [
        'Apps can’t be installed from inside this app’s browser',
        'Tap <strong>•••</strong> and choose <strong>Open in Safari</strong> (or copy the link into Safari)',
        'Then tap <strong>Share</strong> ' + SHARE + ' and <strong>Add to Home Screen</strong>'
      ]));
      if (android) {
        var open = el('a', 'btn main', 'Open in Chrome');
        open.href = 'intent://' + location.host + location.pathname + location.search +
          '#Intent;scheme=' + location.protocol.replace(':', '') +
          ';package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(location.href) + ';end';
        row.appendChild(open);
      }
      var copy = button('alt', 'Copy link', function () { copyLink(copy); });
    }
    if (row.firstChild) card.appendChild(row);

    root.appendChild(style);
    root.appendChild(card);
  }

  function showAfter(ms) {
    setTimeout(function () { due = true; render(); }, ms);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    write('localStorage', INSTALLED, null); // the browser offers it, so it is not installed (any more)
    showAfter(600);
    render();
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    done();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && host) dismiss();
  });

  function start() {
    if (ios || android) showAfter(inApp || ios ? 1800 : 3000);
    // Single-page apps change the URL without reloading: keep admin pages clear.
    var path = location.pathname;
    setInterval(function () {
      if (location.pathname !== path) { path = location.pathname; render(); }
    }, 700);
    render();
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
