/* Local navigation UI. Speech transcription is provided by the user's browser. */
(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const quick = [['Idem na prax','Idem na prax'],['Otvoriť denník','otvor mi denník'],['Ukázať prípravu','ukáž mi prípravu'],['Nájsť zručnosť','chcem nájsť zručnosť']];

  function create({getContext,navigate}) {
    let query = '', candidates = [], message = '', listening = false, recognition = null, speechToken = 0, speechTimer = null;
    let lastProgram = getContext().program.id, returnFocus = null;
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    const voiceSupported = typeof Speech === 'function' && window.isSecureContext;
    const dialog = document.createElement('dialog');
    dialog.id = 'martin-guide-dialog'; dialog.className = 'ms-guide-dialog';
    dialog.setAttribute('aria-labelledby','martin-guide-title');
    document.body.append(dialog);
    const launcher = document.createElement('button');
    launcher.type = 'button'; launcher.className = 'ms-guide-launcher'; launcher.id = 'martin-guide-launcher';
    launcher.setAttribute('aria-haspopup','dialog'); launcher.setAttribute('aria-controls',dialog.id);
    launcher.innerHTML = '<img src="gastro-znak.svg" alt=""><span>Pomôž mi nájsť</span>';
    document.body.append(launcher);

    function shortcuts() {
      return '<div class="ms-guide-shortcuts" aria-label="Rýchle otvorenie">' + quick.map(([label,text]) => '<button type="button" data-guide-query="' + escape(text) + '">' + escape(label) + '</button>').join('') + '</div>';
    }
    function formMarkup(place) {
      const id = 'martin-guide-' + place + '-query';
      return '<form class="ms-guide-form" data-guide-form><label for="' + id + '">Čo potrebuješ?<input id="' + id + '" data-guide-input type="search" maxlength="240" autocomplete="off" placeholder="Napríklad: otvor mi denník" value="' + escape(query) + '"></label><div class="ms-guide-actions"><button type="submit" class="ms-guide-submit">Poďme na to</button><button type="button" class="ms-guide-voice" data-guide-voice aria-describedby="' + id + '-voice"' + (voiceSupported ? '' : ' disabled') + '>' + (listening ? 'Zastaviť počúvanie' : 'Hovoriť') + '</button></div><p class="ms-guide-voice-note" id="' + id + '-voice">' + (voiceSupported ? 'Hlas prepisuje prehliadač; môže ho odoslať svojej službe. Mikrofón sa zapne až po stlačení Hovoriť.' : 'Hlasové zadávanie tu nie je dostupné. Napíš pokyn alebo použi diktovanie klávesnice.') + '</p><p class="ms-guide-status" data-guide-status role="status" aria-live="polite"></p></form>';
    }
    function homeMarkup() {
      if (getContext().role !== 'student') return '';
      return '<section class="ms-guide-home" aria-labelledby="martin-guide-home-title"><div class="ms-guide-intro"><img src="gastro-znak.svg" alt=""><div><span class="ey">Kamoš na praxi</span><h2 id="martin-guide-home-title">Ahoj! Čo dnes potrebuješ?</h2><p>Napíš, kam chceš ísť alebo čo chceš nájsť. Pomôžem ti otvoriť správne miesto.</p></div></div>' + formMarkup('home') + shortcuts() + '</section>';
    }
    function dialogMarkup() {
      return '<header class="ms-guide-dialog-head"><div><span class="ey">Kamoš na praxi</span><h2 id="martin-guide-title">Kam ťa mám vziať?</h2></div><button type="button" data-guide-close aria-label="Zavrieť pomocníka">×</button></header><p class="ms-guide-context">' + escape(getContext().program.title) + ' · hľadám v tvojom odbore</p>' + formMarkup('dialog') + '<div class="ms-guide-results" aria-live="polite"><p>' + escape(message || 'Napíš napríklad „otvor denník“, „ukáž prípravu“ alebo názov zručnosti.') + '</p>' + (candidates.length ? '<ul>' + candidates.map((item,index) => '<li><button type="button" data-guide-choice="' + index + '"><strong>' + escape(item.label) + '</strong>' + (item.description ? '<span>' + escape(item.description) + '</span>' : '') + '</button></li>').join('') + '</ul>' : '') + '</div>' + shortcuts();
    }
    function status(text) {
      document.querySelectorAll('[data-guide-status]').forEach(el => { el.textContent = text; });
      document.querySelectorAll('[data-guide-voice]').forEach(el => { el.textContent = listening ? 'Zastaviť počúvanie' : 'Hovoriť'; el.setAttribute('aria-pressed',String(listening)); });
    }
    function open() {
      if (getContext().role !== 'student') return;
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
      stopVoice();
      if (dialog.open) dialog.close();
      query = ''; candidates = []; message = '';
      const moved = navigate(action);
      if (moved === false) { message = 'Tento krok sa teraz nepodarilo otvoriť. Skús konkrétnu stránku alebo zručnosť.'; open(); }
    }
    function submit(text) {
      stopVoice(); query = String(text || '').trim().slice(0,240);
      if (!query) { candidates = []; message = 'Čo chceš otvoriť? Môžeš použiť aj tlačidlá nižšie.'; open(); return; }
      const resolver = window.MartinNavigator;
      if (!resolver?.resolve) { candidates = []; message = 'Vyhľadávanie sa nenačítalo. Použi horné menu alebo obnov stránku.'; open(); return; }
      const result = resolver.resolve(query,getContext());
      if (!result.needsChoice && result.intent !== 'none' && result.intent !== 'help' && result.confidence === 'high') { choose(result); return; }
      candidates = Array.isArray(result.candidates) ? result.candidates.slice(0,5) : [];
      message = result.message || (candidates.length ? 'Ktorú z týchto možností chceš otvoriť?' : 'Skús názov stránky alebo zručnosti, napríklad denník, príprava či rezervácia.');
      open();
    }
    function startVoice() {
      if (listening) { stopVoice(); status('Počúvanie je zastavené. Môžeš pokračovať písaním.'); return; }
      if (!voiceSupported) { status('Použi textové zadanie alebo diktovanie klávesnice.'); return; }
      if (getContext().recording) { status('Najprv ukonči hlasový záznam v denníku.'); return; }
      const token = ++speechToken, programId = getContext().program.id;
      let heard = '', failed = false;
      try {
        const rec = new Speech(); recognition = rec; listening = true;
        rec.lang = 'sk-SK'; rec.continuous = false; rec.interimResults = true; rec.maxAlternatives = 1;
        rec.onstart = () => { if (token === speechToken) status('Počúvam. Povedz napríklad: otvor mi denník.'); };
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
          const errors = {'not-allowed':'Mikrofón nebol povolený. Pokyn môžeš napísať.','service-not-allowed':'Hlasová služba tu nie je dostupná. Pokyn môžeš napísať.','audio-capture':'Mikrofón nie je dostupný. Pokyn môžeš napísať.','network':'Hlasová služba sa nepripojila. Skús textové zadanie.','language-not-supported':'Prehliadač nepodporuje rozpoznávanie slovenčiny. Pokyn môžeš napísať.','no-speech':'Nič sa nerozpoznalo. Skús hovoriť znova alebo napíš pokyn.'};
          listening = false; status(errors[event.error] || 'Hlas sa nepodarilo rozpoznať. Pokyn môžeš napísať.');
        };
        rec.onspeechend = () => { if (token === speechToken) { try { rec.stop(); } catch { /* Already stopped. */ } } };
        rec.onend = () => {
          if (token !== speechToken) return;
          clearTimeout(speechTimer); recognition = null; listening = false;
          if (programId !== getContext().program.id) return;
          if (!failed && heard.trim()) submit(heard);
          else if (!failed) status('Nič sa nerozpoznalo. Skús hovoriť znova alebo napíš pokyn.');
        };
        status('Zapínam mikrofón…'); rec.start();
        speechTimer = setTimeout(() => { if (token === speechToken) { stopVoice(); status('Počúvanie sa ukončilo. Pokyn môžeš napísať alebo skúsiť znova.'); } },18000);
      } catch { stopVoice(); status('Hlasové zadávanie sa nespustilo. Pokyn môžeš napísať.'); }
    }
    function sync() {
      const context = getContext(); launcher.hidden = context.role !== 'student';
      if (listening) stopVoice();
      if (context.program.id !== lastProgram) { lastProgram = context.program.id; stopVoice(); query = ''; candidates = []; message = ''; if (dialog.open) dialog.close(); }
      if (context.role !== 'student' && dialog.open) close();
    }
    launcher.addEventListener('click',open);
    dialog.addEventListener('cancel',stopVoice); dialog.addEventListener('close',stopVoice);
    document.addEventListener('submit',event => {
      if (!event.target.matches('[data-guide-form]')) return;
      event.preventDefault(); submit(event.target.querySelector('[data-guide-input]')?.value);
    });
    document.addEventListener('input',event => { if (event.target.matches('[data-guide-input]')) query = event.target.value.slice(0,240); });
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
