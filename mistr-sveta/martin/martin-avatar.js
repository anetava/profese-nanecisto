/* Playful colour exploration stays in the current view; earned progress is unchanged. */
(() => {
  'use strict';
  const initialized = new WeakMap(), active = new Set();
  const columns = 9, rows = 13; // At most 117 spatial samples per figure.
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const contact = event => event.pointerType === 'touch' || event.pointerType === 'pen';

  function endStroke(state) { state.stroke = null; state.tap = null; }
  function reset(state) {
    state.points.clear(); state.full = false;
    state.figure.classList.remove('is-revealing','is-fully-revealed');
    endStroke(state); state.blocked = {x:state.x,y:state.y};
    active.delete(state);
  }
  function clear(root = document) {
    for (const state of [...active]) {
      if (root === document || root === state.figure || root?.contains?.(state.figure) || !state.figure.isConnected) reset(state);
    }
  }
  function radiusFor(state) {
    const rect = state.figure.getBoundingClientRect();
    const radius = clamp(rect.width * .36,25,52);
    if (rect.width && rect.height) state.figure.style.setProperty('--ms-reveal-radius',radius + 'px');
    return {rect,radius};
  }
  function bind(figure) {
    if (initialized.has(figure) || Number(figure.dataset.fill) >= 6) return;
    const original = figure.querySelector('.ms-growth-base img');
    if (!original) return;
    const reveal = document.createElement('div');
    reveal.className = 'ms-growth-reveal'; reveal.setAttribute('aria-hidden','true');
    reveal.append(original.cloneNode(false));
    const control = document.createElement('button');
    control.type = 'button'; control.className = 'ms-avatar-explore';
    control.setAttribute('aria-label','Preskúmať farby postavy');
    control.setAttribute('aria-description','Pohybom myši postupne odhalíte farby postavy. Kliknutím náhľad vymažete. Dotykom alebo Enterom prepnete celé vyfarbenie. Šípkami vyfarbujete jednotlivé miesta. Escape náhľad vymaže. Ukážka nemení Váš pokrok.');
    figure.removeAttribute('aria-hidden');
    figure.classList.add('ms-avatar-interactive');
    figure.append(reveal,control);
    const state = {figure,control,x:50,y:38,points:new Map(),full:false,stroke:null,tap:null,blocked:null,ignoreTouchClickUntil:0};
    initialized.set(figure,state);

    function paint(x,y,continuous = false) {
      const {rect,radius} = radiusFor(state);
      if (!rect.width || !rect.height) return;
      x = clamp(x,0,100); y = clamp(y,0,100);
      const previous = continuous && state.stroke ? state.stroke : {x,y};
      const distance = Math.hypot((x - previous.x) * rect.width / 100,(y - previous.y) * rect.height / 100);
      const steps = Math.max(1,Math.ceil(distance / Math.max(6,radius * .45)));
      let changed = false;
      if (!state.full) for (let i=1;i<=steps;i++) {
        const px = previous.x + (x - previous.x) * i / steps, py = previous.y + (y - previous.y) * i / steps;
        const key = clamp(Math.floor(px / 100 * columns),0,columns - 1) + ':' + clamp(Math.floor(py / 100 * rows),0,rows - 1);
        if (!state.points.has(key)) { state.points.set(key,{x:px.toFixed(2),y:py.toFixed(2)}); changed = true; }
      }
      state.x = x; state.y = y; state.stroke = continuous ? {x,y} : null;
      if (changed) figure.style.setProperty('--ms-reveal-mask',[...state.points.values()].map(point => 'radial-gradient(circle var(--ms-reveal-radius,34px) at ' + point.x + '% ' + point.y + '%, #000 50%, #000c 73%, transparent 100%)').join(','));
      if (state.full || state.points.size) { figure.classList.add('is-revealing'); active.add(state); }
    }
    function atPointer(event) {
      const rect = figure.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = clamp((event.clientX - rect.left) / rect.width * 100,0,100), y = clamp((event.clientY - rect.top) / rect.height * 100,0,100);
      if (state.blocked) {
        if (Math.hypot((x - state.blocked.x) * rect.width / 100,(y - state.blocked.y) * rect.height / 100) < 5) return;
        state.blocked = null;
      }
      paint(x,y,true);
    }
    function toggleFull() {
      if (state.full) { reset(state); return; }
      endStroke(state); state.blocked = null; state.full = true;
      figure.classList.add('is-revealing','is-fully-revealed'); active.add(state);
    }
    control.addEventListener('pointerenter',event => {
      state.stroke = null;
      if (!contact(event)) { state.blocked = null; atPointer(event); }
    });
    control.addEventListener('pointermove',event => {
      if (contact(event)) {
        if (state.tap?.id === event.pointerId && Math.hypot(event.clientX - state.tap.x,event.clientY - state.tap.y) > 8) state.tap.moved = true;
      } else atPointer(event);
    });
    control.addEventListener('pointerdown',event => {
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
      state.stroke = null;
      if (contact(event)) {
        state.ignoreTouchClickUntil = Date.now() + 800;
        state.tap = {id:event.pointerId,x:event.clientX,y:event.clientY,time:Date.now(),moved:false};
      } else state.ignoreTouchClickUntil = 0;
    });
    control.addEventListener('pointerup',event => {
      if (!contact(event) || state.tap?.id !== event.pointerId) return;
      const tap = state.tap, rect = figure.getBoundingClientRect(); state.tap = null;
      state.ignoreTouchClickUntil = Date.now() + 800;
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (inside && !tap.moved && Math.hypot(event.clientX - tap.x,event.clientY - tap.y) <= 8 && Date.now() - tap.time <= 500) toggleFull();
    });
    control.addEventListener('pointerleave',() => endStroke(state));
    control.addEventListener('pointercancel',() => endStroke(state));
    control.addEventListener('blur',() => endStroke(state));
    control.addEventListener('keydown',event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const moves = {ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]};
      if (moves[event.key]) {
        event.preventDefault(); state.blocked = null;
        paint(state.x + moves[event.key][0],state.y + moves[event.key][1]);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); if (!event.repeat) toggleFull();
      } else if (event.key === 'Escape') reset(state);
    });
    control.addEventListener('click',event => {
      // A touch tap is handled on pointerup; ignore its compatibility click.
      if (contact(event) || (event.detail > 0 && Date.now() < state.ignoreTouchClickUntil)) return;
      if (event.detail === 0 && !event.pointerType) toggleFull();
      else reset(state);
    });
  }
  function hydrate(root) {
    if (!root?.querySelectorAll) return;
    for (const state of [...active]) if (!state.figure.isConnected) reset(state);
    if (root.matches?.('.ms-growth-figure')) bind(root);
    root.querySelectorAll('.ms-growth-figure').forEach(bind);
  }
  document.addEventListener('visibilitychange',() => { if (document.hidden) clear(); });
  document.addEventListener('close',event => { if (event.target?.tagName === 'DIALOG') clear(event.target); },true);
  window.addEventListener('pagehide',() => clear());
  window.addEventListener('blur',() => { for (const state of active) endStroke(state); });
  window.addEventListener('resize',() => { for (const state of active) if (state.figure.isConnected) radiusFor(state); });
  window.MartinAvatar = Object.freeze({hydrate,clear});
})();
