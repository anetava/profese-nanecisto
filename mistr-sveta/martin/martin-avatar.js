/* Temporary colour exploration. The saved progress layer is never changed. */
(() => {
  'use strict';
  const initialized = new WeakMap(), active = new Set();
  const spots = [[50,17],[50,38],[50,57],[50,76],[50,92]];
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));

  function reset(state) {
    clearTimeout(state.timer); state.timer = null;
    state.figure.classList.remove('is-revealing');
    state.pointerId = null; state.pointerFocus = false; state.linger = false; state.mode = '';
    active.delete(state);
  }
  function clear(root = document) {
    for (const state of [...active]) {
      if (root === document || root === state.figure || root?.contains?.(state.figure) || !state.figure.isConnected) reset(state);
    }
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
    control.setAttribute('aria-description','Prejdite myšou po postave alebo sa jej dotknite. Šípkami posúvate farebný náhľad, Enterom meníte miesto a klávesom Escape náhľad skryjete. Ukážka nemení Váš pokrok.');
    figure.removeAttribute('aria-hidden');
    figure.classList.add('ms-avatar-interactive');
    figure.append(reveal,control);
    const state = {figure,control,x:50,y:38,spot:1,mode:'',pointerId:null,pointerFocus:false,linger:false,timer:null};
    initialized.set(figure,state);

    function show(x,y,mode) {
      clearTimeout(state.timer); state.timer = null; state.linger = false;
      const rect = figure.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      state.x = clamp(x,0,100); state.y = clamp(y,0,100); state.mode = mode;
      figure.style.setProperty('--ms-reveal-x',state.x + '%');
      figure.style.setProperty('--ms-reveal-y',state.y + '%');
      figure.style.setProperty('--ms-reveal-radius',clamp(rect.width * .36,25,52) + 'px');
      figure.classList.add('is-revealing'); active.add(state);
    }
    function atPointer(event,mode) {
      const rect = figure.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      show((event.clientX - rect.left) / rect.width * 100,(event.clientY - rect.top) / rect.height * 100,mode);
    }
    function nextSpot() {
      state.spot = (state.spot + 1) % spots.length;
      show(...spots[state.spot],'keyboard');
    }
    control.addEventListener('pointerenter',event => {
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') atPointer(event,'pointer');
    });
    control.addEventListener('pointermove',event => {
      if (event.pointerType === 'touch' || event.pointerType === 'pen') {
        if (state.pointerId === event.pointerId) atPointer(event,'touch');
      } else atPointer(event,'pointer');
    });
    control.addEventListener('pointerdown',event => {
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
      state.pointerFocus = true;
      const touch = event.pointerType === 'touch' || event.pointerType === 'pen';
      state.pointerId = touch ? event.pointerId : null;
      atPointer(event,touch ? 'touch' : 'pointer');
    });
    control.addEventListener('pointerup',event => {
      state.pointerFocus = false;
      if (state.mode !== 'touch' || state.pointerId !== event.pointerId) return;
      state.pointerId = null; state.linger = true;
      clearTimeout(state.timer); state.timer = setTimeout(() => reset(state),1200);
    });
    control.addEventListener('pointerleave',event => {
      if ((event.pointerType === 'touch' || event.pointerType === 'pen') && state.linger) return;
      reset(state);
    });
    control.addEventListener('pointercancel',() => reset(state));
    control.addEventListener('focus',() => { if (!state.pointerFocus) show(state.x,state.y,'keyboard'); });
    control.addEventListener('blur',() => reset(state));
    control.addEventListener('keydown',event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const moves = {ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]};
      if (moves[event.key]) {
        event.preventDefault();
        show(state.x + moves[event.key][0],state.y + moves[event.key][1],'keyboard');
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); if (!event.repeat) nextSpot();
      } else if (event.key === 'Escape') {
        event.preventDefault(); event.stopPropagation(); reset(state);
      }
    });
    control.addEventListener('click',event => {
      // Assistive technology may activate a button without a preceding key event.
      if (event.detail === 0 && !event.pointerType) nextSpot();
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
  window.addEventListener('blur',() => clear());
  window.MartinAvatar = Object.freeze({hydrate,clear});
})();
