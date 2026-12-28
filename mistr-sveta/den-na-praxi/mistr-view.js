(function () {
  'use strict';
  const appBase = new URL('./', location.href);
  if (window.self !== window.top) {
    const direct = new URL('aplikace.html', appBase);
    direct.search = location.search;
    direct.hash = location.hash;
    location.replace(direct.href);
    return;
  }
  function start() {
    const frame = document.getElementById('mistr-preview');
    const stage = document.querySelector('.preview-stage');
    const status = document.getElementById('preview-status');
    const looks = Array.from(document.querySelectorAll('button[data-look]'));
    const devices = Array.from(document.querySelectorAll('button[data-device]'));
    const pageFiles = { '': 'aplikace.html', 'profil-oboru': 'profil-oboru.html', 'archiv': 'archiv.html' };
    const filePages = Object.fromEntries(Object.entries(pageFiles).map(([key, file]) => [new URL(file, appBase).pathname, key]));
    const copy = {
      cs: { original: 'Původní', friendly: 'Oblé rohy', desktop: 'Počítač', phone: 'Telefon', subtitle: 'Akademie hotelnictví a cestovního ruchu · Plzeň', lookGroup: 'Vzhled aplikace', deviceGroup: 'Velikost zobrazení', originalStatus: 'Zapnut původní vzhled.', friendlyStatus: 'Zapnut vzhled s oblými rohy.', desktopStatus: 'Zapnuto zobrazení na počítači.', phoneStatus: 'Zapnuto zobrazení telefonu.' },
      sk: { original: 'Pôvodný', friendly: 'Oblé rohy', desktop: 'Počítač', phone: 'Telefón', subtitle: 'Akademie hotelnictví a cestovního ruchu · Plzeň', lookGroup: 'Vzhľad aplikácie', deviceGroup: 'Veľkosť zobrazenia', originalStatus: 'Zapnutý pôvodný vzhľad.', friendlyStatus: 'Zapnutý vzhľad s oblými rohmi.', desktopStatus: 'Zapnuté zobrazenie na počítači.', phoneStatus: 'Zapnuté zobrazenie telefónu.' }
    };
    let look = 'friendly';
    let device = 'desktop';
    let language = 'cs';
    let currentChild = '';
    try { if (localStorage.getItem('mistr-sveta.ui.look.v1') === 'original') look = 'original'; } catch (_) {}
    try { if (sessionStorage.getItem('mistr-sveta.ui.device.v1') === 'phone') device = 'phone'; } catch (_) {}
    const initialParams = new URLSearchParams(location.search);
    if (initialParams.has('mobil') || initialParams.get('nahled') === 'telefon') device = 'phone';

    function send(message) { frame.contentWindow?.postMessage(message, location.origin); }
    function sendLook() { send({ type: 'mistr-view-look', value: look }); }
    function updateLabels() {
      const text = copy[language];
      document.documentElement.lang = language;
      document.querySelector('.preview-title span').textContent = text.subtitle;
      document.querySelector('.preview-choice').setAttribute('aria-label', text.lookGroup);
      document.querySelector('.preview-devices').setAttribute('aria-label', text.deviceGroup);
      looks.forEach(button => { button.textContent = text[button.dataset.look]; });
      devices.forEach(button => {
        button.querySelector('span').textContent = text[button.dataset.device];
        button.title = text[button.dataset.device];
      });
      frame.title = 'Mistr světa · ' + text[look];
    }
    function setLook(value, announce) {
      look = value === 'original' ? 'original' : 'friendly';
      try { localStorage.setItem('mistr-sveta.ui.look.v1', look); } catch (_) {}
      looks.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.look === look)));
      updateLabels();
      sendLook();
      if (announce) status.textContent = copy[language][look + 'Status'];
    }
    function setDevice(value, announce) {
      device = value === 'phone' ? 'phone' : 'desktop';
      try { sessionStorage.setItem('mistr-sveta.ui.device.v1', device); } catch (_) {}
      stage.dataset.device = device;
      devices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.device === device)));
      if (announce) status.textContent = copy[language][device + 'Status'];
    }
    function requestedChild() {
      const params = new URLSearchParams(location.search);
      const page = params.get('page') || '';
      params.delete('page');
      const url = new URL(Object.hasOwn(pageFiles, page) ? pageFiles[page] : pageFiles[''], appBase);
      url.search = params.toString();
      url.hash = location.hash;
      return url;
    }
    function navigateFromAddress() {
      const next = requestedChild();
      if (currentChild) {
        const current = new URL(currentChild);
        if (next.pathname === current.pathname && next.search === current.search) {
          if (next.hash !== current.hash) send({ type: 'mistr-view-navigate', hash: next.hash });
          return;
        }
      }
      currentChild = next.href;
      frame.src = next.href;
    }
    function mirrorRoute(data) {
      if (!Object.hasOwn(filePages, data.pathname) || typeof data.search !== 'string' || typeof data.hash !== 'string') return;
      const child = new URL(data.pathname, location.origin);
      child.search = data.search;
      child.hash = data.hash;
      currentChild = child.href;
      const address = new URL(location.href);
      address.search = child.search;
      const page = filePages[child.pathname];
      if (page) address.searchParams.set('page', page);
      else address.searchParams.delete('page');
      address.hash = child.hash;
      if (address.href !== location.href) history.replaceState(history.state, '', address.href);
      if (data.language === 'cs' || data.language === 'sk') {
        language = data.language;
        updateLabels();
      }
    }
    looks.forEach(button => button.addEventListener('click', () => setLook(button.dataset.look, true)));
    devices.forEach(button => button.addEventListener('click', () => setDevice(button.dataset.device, true)));
    frame.addEventListener('load', sendLook);
    window.addEventListener('hashchange', navigateFromAddress);
    window.addEventListener('popstate', navigateFromAddress);
    window.addEventListener('storage', event => {
      if (event.key === 'mistr-sveta.ui.look.v1') setLook(event.newValue, false);
    });
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow || !event.data) return;
      if (event.data.type === 'mistr-view-ready') sendLook();
      if (event.data.type === 'mistr-view-route') mirrorRoute(event.data);
    });
    setLook(look, false);
    setDevice(device, false);
    navigateFromAddress();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
