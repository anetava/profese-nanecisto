'use strict';
/* Local fictional presentation, never authentication. */
(() => {
  const cleanURL = input => {
    const url = new URL(input);
    for (const key of [...url.searchParams.keys()]) if (/^utm_/i.test(key)) url.searchParams.delete(key);
    return url;
  };
  const url = cleanURL(location.href);
  const active = url.searchParams.get('demo') === '1';
  const page = (raw, role) => { if (!active) return raw; if (raw === 'umisteni') return role === 'student' ? 'skola' : 'ivp'; if (role !== 'student' && /^(podpora|nacvik|adaptio|ss|kurzy)(\/|$)/.test(raw)) return 'ivp'; return raw; };
  const required = new Set(['ivp','group','guided','micro','continuous','reflection']);
  const records = rows => rows.filter(r => ['submitted','confirmed'].includes(r.status) && required.has(r.moduleId) && !r.tool && !r.isRetry);
  window.IVP_PRESENTATION = active;
  window.IVP_PRESENTATION_TOOLS = Object.freeze({cleanURL, page, records, key:'atelier-praxe-upv.presentation.v1'});
  if (url.href !== location.href) {
    try { history.replaceState(history.state, '', url.pathname + url.search + url.hash); } catch {}
  }
})();
