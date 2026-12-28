/* Local navigation UI. Speech transcription is provided by the user's browser. */
(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const lineIcon = (content,classes) => '<svg class="' + classes + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + content + '</svg>';
  const quick = [
    ['Idem na prax','Idem na prax','<rect x="3" y="7" width="18" height="14" rx="2"></rect><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c5 3 13 3 18 0M12 12v4"></path>'],
    ['Idem z praxe','Idem z praxe','<path d="M9 5H5v14h14v-4M13 3l8 8M9 15l3-1 9-9-2-2-9 9-1 3Z"></path>'],
    ['Môj pokrok','Ukáž môj pokrok','<path d="M4 20V4M4 20h16M8 15l4-5 4 2 5-7M17 5h4v4"></path>']
  ];
  const microphoneIcon = lineIcon('<rect x="9" y="3" width="6" height="12" rx="3"></rect><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3M8 22h8"></path>','ms-guide-action-icon ms-guide-mic-icon');
  const submitIcon = lineIcon('<path d="M5 12h14M13 6l6 6-6 6"></path>','ms-guide-action-icon');

  function create({getContext,navigate,beforeInteract = () => {}}) {
    let query = '', candidates = [], message = '', listening = false, recognition = null, speechToken = 0, speechTimer = null;
    let lastProgram = getContext().program.id, returnFocus = null;
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    const voiceSupported = typeof Speech === 'function' && window.isSecureContext;
    const dialog = document.createElement('dialog');
    dialog.id = 'martin-guide-dialog'; dialog.className = 'ms-guide-dialog';
    dialog.setAttribute('aria-labelledby','martin-guide-title');
    document.body.append(dialog);
    const launcher = document.createElement('button');
    launcher.type = 'button'; launcher.className = 'ms-guide-launcher ms-kamo-launcher'; launcher.id = 'martin-guide-launcher';
    launcher.setAttribute('aria-haspopup','dialog'); launcher.setAttribute('aria-controls',dialog.id);
    launcher.setAttribute('aria-label','Kámo – pomocník pri praxi');
    launcher.setAttribute('title','Otvoriť Káma');
    launcher.innerHTML = '<img src="gastro-znak.svg" alt=""><span class="ms-kamo-launcher-copy"><strong>Kámo</strong><small>Pomôžem Vám</small></span>';
    document.body.append(launcher);

    function shortcuts(withDictionary = false) {
      const dictionary = withDictionary ? '<button type="button" class="ms-guide-dictionary-shortcut" data-guide-query="Otvor slovník">' + lineIcon('<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1ZM12 5v15"></path>','ms-guide-shortcut-icon') + '<span>Slovník na prax</span></button>' : '';
      return '<div class="ms-guide-quick-heading">Alebo rovno vyberte:</div><div class="ms-guide-shortcuts" aria-label="Rýchle otvorenie">' + quick.map(([label,text,icon]) => '<button type="button" data-guide-query="' + escape(text) + '">' + lineIcon(icon,'ms-guide-shortcut-icon') + '<span>' + escape(label) + '</span></button>').join('') + '</div>' + dictionary;
    }
    function formMarkup(place) {
      const id = 'martin-guide-' + place + '-query', voiceLabel = listening ? 'Počúvam · Zastaviť' : 'Povedať pokyn';
      const voiceInfo = voiceSupported
        ? '<details class="ms-guide-voice-info"><summary>Ako funguje hlas?</summary><p class="ms-guide-voice-note" id="' + id + '-voice">Mikrofón sa zapne až po stlačení Povedať pokyn. Prepis zabezpečuje prehliadač; môže zvuk odoslať svojej službe. Rozpoznaný pokyn otvorí príslušnú stránku.</p></details>'
        : '<p class="ms-guide-voice-note ms-guide-voice-unavailable" id="' + id + '-voice">Hlasové zadávanie tu nie je dostupné. Pokyn môžete napísať.</p>';
      return '<form class="ms-guide-form ms-guide-composer ms-kamo-composer" data-guide-form><label class="ms-guide-input-label" for="' + id + '">Napíšte alebo povedzte, čo chcete urobiť.</label><input type="text" class="ms-guide-query-input" id="' + id + '" data-guide-input value="' + escape(query) + '" maxlength="240" autocomplete="off" enterkeyhint="go" placeholder="Idem z praxe…"><div class="ms-guide-actions"><button type="button" class="ms-guide-voice" data-guide-voice aria-label="' + voiceLabel + '" title="' + voiceLabel + '" aria-pressed="' + listening + '" aria-describedby="' + id + '-voice"' + (voiceSupported ? '' : ' disabled') + '>' + microphoneIcon + '<span class="ms-guide-icon-label" data-guide-voice-label>' + voiceLabel + '</span></button><button type="submit" class="ms-guide-submit" aria-label="Odoslať pokyn" title="Odoslať pokyn">' + submitIcon + '<span class="ms-guide-icon-label">Odoslať pokyn</span></button></div>' + voiceInfo + '<p class="ms-guide-status" data-guide-status role="status" aria-live="polite"></p></form>';
    }
    function homeMarkup() {
      if (getContext().role !== 'student') return '';
      return '<section class="ms-guide-home ms-guide-home-vivid ms-kamo-home" aria-labelledby="martin-guide-home-title"><div class="ms-guide-intro"><img src="gastro-znak.svg" alt=""><div><span class="ey">Kámo · Váš sprievodca praxou</span><h1 id="martin-guide-home-title">Čo dnes spolu zvládneme?</h1><p>Napíšte alebo povedzte, čo potrebujete.</p></div></div>' + formMarkup('home') + shortcuts() + '</section>';
    }
    function dialogMarkup() {
      return '<header class="ms-guide-dialog-head"><div class="ms-guide-dialog-brand ms-kamo-brand"><img src="gastro-znak.svg" alt=""><div><h2 id="martin-guide-title">Kámo je tu pre Vás</h2><p class="ms-guide-dialog-prompt">Otvorím Vám prípravu, denník alebo slovník.</p></div></div><button type="button" data-guide-close aria-label="Zavrieť Káma">×</button></header>' + formMarkup('dialog') + '<div class="ms-guide-results" aria-live="polite"' + (message || candidates.length ? '' : ' hidden') + '>' + (message ? '<p>' + escape(message) + '</p>' : '') + (candidates.length ? '<ul>' + candidates.map((item,index) => '<li><button type="button" data-guide-choice="' + index + '"><strong>' + escape(item.label) + '</strong>' + (item.description ? '<span>' + escape(item.description) + '</span>' : '') + '</button></li>').join('') + '</ul>' : '') + '</div>' + shortcuts(true);
    }
    function status(text) {
      document.querySelectorAll('[data-guide-status]').forEach(el => { el.textContent = text; });
      document.querySelectorAll('[data-guide-voice]').forEach(el => { const text = listening ? 'Počúvam · Zastaviť' : 'Povedať pokyn', label = el.querySelector('[data-guide-voice-label]'); if (label) label.textContent = text; else el.textContent = text; el.setAttribute('aria-pressed',String(listening)); el.setAttribute('aria-label',text); el.setAttribute('title',text); });
    }
    function open() {
      if (getContext().role !== 'student') return;
      beforeInteract();
      if (!dialog.open) returnFocus = document.activeElement;
      dialog.innerHTML = dialogMarkup();
      if (!dialog.open) dialog.showModal();
      dialog.querySelector('[data-guide-input]')?.focus();
    }
    function stopVoice() {
      speechToken++; clearTimeout(speechTimer); speechTimer = null;
      const previous = recognition; recognition = null; listening = false;
      if (previous) { try { previous.abort(); } catch { /* Already stopped. */ } }
      status('');
    }
    function close() {
      stopVoice();
      if (dialog.open) dialog.close();
      if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    }
    function choose(action) {
      const previousQuery = query, previousCandidates = candidates;
      stopVoice();
      if (dialog.open) dialog.close();
      query = ''; candidates = []; message = '';
      let moved;
      try { moved = navigate(action); } catch { moved = false; }
      if (moved === false) {
        query = previousQuery; candidates = previousCandidates;
        document.querySelectorAll('[data-guide-input]').forEach(el => { el.value = query; });
        message = 'Tento krok sa teraz nepodarilo otvoriť. Váš pokyn zostal zachovaný. Skúste ho znova alebo zvoľte inú možnosť.'; open();
      }
    }
    function submit(text) {
      stopVoice(); query = String(text || '').slice(0,240);
      if (!query.trim()) { candidates = []; message = 'Čo chcete otvoriť? Môžete použiť aj tlačidlá nižšie.'; open(); return; }
      const resolver = window.MartinNavigator;
      if (!resolver?.resolve) { candidates = []; message = 'Vyhľadávanie sa nenačítalo. Použite menu alebo obnovte stránku. Váš pokyn zostal zachovaný.'; open(); return; }
      let result;
      try { result = resolver.resolve(query,getContext()); }
      catch { candidates = []; message = 'Pokyn sa nepodarilo vyhľadať. Zostal zachovaný; môžete ho upraviť alebo použiť menu.'; open(); return; }
      if (!result.needsChoice && result.intent !== 'none' && result.intent !== 'help' && result.confidence === 'high') { choose(result); return; }
      candidates = Array.isArray(result.candidates) ? result.candidates.slice(0,5) : [];
      message = result.message || (candidates.length ? 'Ktorú z týchto možností chcete otvoriť?' : 'Skúste názov stránky alebo zručnosti, napríklad denník, príprava či rezervácia.');
      open();
    }
    function startVoice() {
      if (getContext().role !== 'student') return;
      if (listening) { stopVoice(); status('Počúvanie je zastavené. Môžete pokračovať písaním.'); return; }
      if (!voiceSupported) { status('Pokyn môžete napísať.'); return; }
      if (getContext().recording) { status('Najprv ukončite hlasový záznam v denníku alebo reflexii.'); return; }
      beforeInteract();
      const token = ++speechToken, programId = getContext().program.id;
      let heard = '', failed = false;
      try {
        const rec = new Speech(); recognition = rec; listening = true;
        rec.lang = 'sk-SK'; rec.continuous = false; rec.interimResults = true; rec.maxAlternatives = 1;
        rec.onstart = () => { if (token === speechToken && programId === getContext().program.id) status('Počúvam Vás. Povedzte napríklad: Idem z praxe.'); };
        rec.onresult = event => {
          if (token !== speechToken || programId !== getContext().program.id) return;
          let draft = ''; heard = '';
          for (let i=0;i<event.results.length;i++) { draft += event.results[i][0].transcript + ' '; if (event.results[i].isFinal) heard += event.results[i][0].transcript + ' '; }
          query = draft.trim().slice(0,240);
          document.querySelectorAll('[data-guide-input]').forEach(el => { el.value = query; });
          status('Počujem: ' + query);
        };
        rec.onerror = event => {
          if (token !== speechToken) return;
          failed = true;
          const errors = {'not-allowed':'Mikrofón nebol povolený. Pokyn môžete napísať.','service-not-allowed':'Hlasová služba tu nie je dostupná. Pokyn môžete napísať.','audio-capture':'Mikrofón nie je dostupný. Pokyn môžete napísať.','network':'Hlasová služba sa nepripojila. Skúste textové zadanie.','language-not-supported':'Prehliadač nepodporuje rozpoznávanie slovenčiny. Pokyn môžete napísať.','no-speech':'Nič sa nerozpoznalo. Skúste hovoriť znova alebo napíšte pokyn.'};
          stopVoice(); status(errors[event.error] || 'Hlas sa nepodarilo rozpoznať. Pokyn môžete napísať.');
        };
        rec.onspeechend = () => { if (token === speechToken) { try { rec.stop(); } catch { /* Already stopped. */ } } };
        rec.onend = () => {
          if (token !== speechToken) return;
          clearTimeout(speechTimer); speechTimer = null; recognition = null; listening = false; speechToken++;
          if (programId !== getContext().program.id) return;
          if (!failed && heard.trim()) submit(heard.trim());
          else if (!failed) status('Nič sa nerozpoznalo. Skúste hovoriť znova alebo napíšte pokyn.');
        };
        status('Zapínam mikrofón…'); rec.start();
        if (token === speechToken && recognition === rec) speechTimer = setTimeout(() => { if (token === speechToken) { stopVoice(); status('Počúvanie sa ukončilo. Pokyn môžete napísať alebo skúsiť znova.'); } },18000);
      } catch { stopVoice(); status('Hlasové zadávanie sa nespustilo. Pokyn môžete napísať.'); }
    }
    function sync() {
      const context = getContext(); launcher.hidden = context.role !== 'student';
      if (listening || recognition) stopVoice();
      if (context.program.id !== lastProgram) { lastProgram = context.program.id; stopVoice(); query = ''; candidates = []; message = ''; if (dialog.open) dialog.close(); }
      if (context.role !== 'student' && dialog.open) close();
    }
    launcher.addEventListener('click',open);
    dialog.addEventListener('cancel',stopVoice); dialog.addEventListener('close',stopVoice);
    document.addEventListener('submit',event => {
      if (!event.target.matches('[data-guide-form]')) return;
      event.preventDefault(); submit(event.target.querySelector('[data-guide-input]')?.value);
    });
    document.addEventListener('input',event => { if (event.target.matches('[data-guide-input]')) { if (listening || recognition) stopVoice(); query = event.target.value.slice(0,240); } });
    document.addEventListener('keydown',event => {
      if (!event.target.matches('[data-guide-input]') || event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      if (!event.shiftKey && !event.repeat) submit(event.target.value);
    });
    document.addEventListener('click',event => {
      const el = event.target.closest('[data-guide-query],[data-guide-choice],[data-guide-close],[data-guide-voice]');
      if (!el || el.disabled) return;
      if (el.hasAttribute('data-guide-query')) submit(el.dataset.guideQuery);
      else if (el.hasAttribute('data-guide-choice')) { const item = candidates[Number(el.dataset.guideChoice)]; if (item) choose(item); }
      else if (el.hasAttribute('data-guide-close')) close();
      else startVoice();
    });
    document.addEventListener('visibilitychange',() => { if (document.visibilityState === 'hidden') stopVoice(); });
    window.addEventListener('pagehide',stopVoice);
    return {homeMarkup,open,close,sync};
  }
  window.MartinGuide = {create};
})();
