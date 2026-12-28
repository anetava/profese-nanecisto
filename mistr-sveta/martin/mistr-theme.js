(function () {
  'use strict';
  const embedded = window.parent !== window;
  let look = 'friendly';
  let notifyQueued = false;
  try { if (localStorage.getItem('mistr-sveta.martin.ui.look.v1') === 'original') look = 'original'; } catch (_) {}
  function apply(value) {
    look = value === 'original' ? 'original' : 'friendly';
    document.documentElement.dataset.mistrLook = look;
    document.querySelectorAll('iframe').forEach(frame => frame.contentWindow?.postMessage({ type: 'mistr-view-look', value: look }, location.origin));
  }
  function notifyRoute() {
    if (!embedded || notifyQueued) return;
    notifyQueued = true;
    queueMicrotask(() => {
      notifyQueued = false;
      window.parent.postMessage({ type: 'mistr-view-route', pathname: location.pathname, search: location.search, hash: location.hash, language: document.documentElement.lang }, location.origin);
    });
  }
  function navigateHash(hash) {
    if (typeof hash !== 'string' || (hash && !hash.startsWith('#')) || hash.length > 1024 || hash === location.hash) return;
    const oldURL = location.href;
    history.replaceState(history.state, '', location.pathname + location.search + hash);
    if (!hash) document.querySelector('[data-do="home"]')?.click();
    else window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }));
    notifyRoute();
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || !event.data) return;
    if (event.source === window.parent && embedded) {
      if (event.data.type === 'mistr-view-look' && ['original', 'friendly'].includes(event.data.value)) apply(event.data.value);
      if (event.data.type === 'mistr-view-navigate') navigateHash(event.data.hash);
    }
    if (event.data.type === 'mistr-view-ready') {
      const child = Array.from(document.querySelectorAll('iframe')).find(frame => frame.contentWindow === event.source);
      child?.contentWindow?.postMessage({ type: 'mistr-view-look', value: look }, location.origin);
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === 'mistr-sveta.martin.ui.look.v1') apply(event.newValue);
  });
  if (embedded) {
    for (const method of ['pushState', 'replaceState']) {
      const original = history[method];
      history[method] = function () {
        const result = original.apply(this, arguments);
        notifyRoute();
        return result;
      };
    }
    window.addEventListener('hashchange', notifyRoute);
    window.addEventListener('popstate', notifyRoute);
    new MutationObserver(notifyRoute).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    document.addEventListener('DOMContentLoaded', () => {
      window.parent.postMessage({ type: 'mistr-view-ready' }, location.origin);
      notifyRoute();
    }, { once: true });
  }
  apply(look);
})();
