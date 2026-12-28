/* Pure student orientation markup. Navigation actions are handled by martin-app.js. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const steps = [
    {id:'choice', title:'Vybrať úlohu', next:'Podľa dnešného zadania'},
    {id:'preparation', title:'Pripraviť sa', next:'Cieľ a bezpečný postup'},
    {id:'practice', title:'Na praxi', next:'Vlastná práca a postreh'},
    {id:'reflection', title:'Zhodnotiť prax', next:'Čo sa podarilo a čo ďalej'},
    {id:'review', title:'Posúdenie a doklad', next:'Spätná väzba a portfólio'}
  ];
  const stageIndex = {preparation:1, practice:2, reflection:3, returned:3, pending:4, approved:4};
  const statusLabels = {preparation:'Príprava', practice:'Na praxi', reflection:'Reflexia', returned:'Na doplnenie', pending:'Čaká na posúdenie', approved:'Lokálne potvrdené'};
  const pages = {reflectionStudio:'Reflexia krok za krokom',path:'Moja cesta', planner:'Plánovač praxe', journal:'Denník praxe', portfolio:'Moje portfólio', career:'Kariérna mapa', dictionary:'Slovník', profile:'Profil odboru', scenario:'Modelová situácia'};

  function location(context = {}) {
    if (context.view === 'preparation') {
      if (context.selectedSkillTitle) return 'Vybraná úloha';
      if (context.selectedTopicTitle) return 'Výber konkrétnej úlohy';
      return 'Začiatok praxe';
    }
    if (context.view === 'journey') return ({choice:'Začiatok praxe', preparation:'Prehľad prípravy', practice:'Prehľad práce na praxi', reflection:'Prehľad reflexie', review:'Prehľad posúdenia'})[context.journeyStage] || 'Prehľad môjho zápisu';
    if (context.view === 'day') return ({preparation:'Príprava na prax', practice:'Zápis z praxe', reflection:'Reflexia po praxi', returned:'Doplnenie zápisu', pending:'Zápis na posúdenie', approved:'Dokončený nácvik'})[context.practice?.status] || 'Začiatok praxe';
    return pages[context.view] || 'Moja cesta';
  }

  function button(action, label, value = '', className = '') {
    return '<button type="button"' + (className ? ' class="' + esc(className) + '"' : '') + ' data-ms-action="' + esc(action) + '" data-value="' + esc(value) + '">' + esc(label) + '</button>';
  }

  function shortDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    return match ? Number(match[3]) + '. ' + Number(match[2]) + '. ' + match[1] : '';
  }

  function practiceTip(status) {
    switch (status) {
      case 'preparation': return {text:'Zapíšte svoj cieľ a prejdite tri body prípravy. Potom môžete pokračovať na prax.', label:'Prejsť k príprave', action:'journey-current'};
      case 'practice': return {text:'Zapíšte, čo ste skutočne robili. Môžete pridať vlastný postreh alebo doklad práce.', label:'Zachytiť priebeh práce', action:'journey-current'};
      case 'reflection': return {text:'Doplňte, čo sa podarilo, čo skúsite nabudúce a ako hodnotíte svoj výkon.', label:'Doplniť reflexiu', action:'journey-current'};
      case 'returned': return {text:'Prečítajte si spätnú väzbu. Doplňte požadované časti a potom zápis znova odovzdajte.', label:'Otvoriť pripomienky', action:'journey-current'};
      case 'pending': return {text:'Zápis je pripravený na posúdenie. Môžete si prezrieť, čo ste odovzdali.', label:'Pozrieť odovzdaný zápis', action:'journey-current'};
      case 'approved': return {text:'Doklad práce nájdete v portfóliu spolu so spätnou väzbou.', label:'Pozrieť môj doklad', action:'go', value:'portfolio'};
      default: return {text:'Vyberte činnosť, ktorej sa budete na praxi venovať. Potom si zvolíte jednu konkrétnu úlohu.', label:'Vybrať dnešnú činnosť', action:'preparation-home'};
    }
  }

  function tip(context) {
    const status = context.practice?.status;
    if (context.view === 'reflectionStudio') return {text:'Venujte sa vždy jednej otázke. Stačí krátka hlasová odpoveď, vlastné slová alebo výber. Dokončenú reflexiu nájdete v portfóliu.',label:'Môj denník',action:'go',value:'journal'};
    if (context.view === 'preparation') {
      if (context.selectedSkillTitle) return {text:'Prečítajte si zadanie a postup. Ak úloha zodpovedá Vašej dnešnej praxi, môžete začať prípravu.', label:'Pozrieť vybranú úlohu', action:'journey-current'};
      if (context.selectedTopicTitle) return {text:'Z tejto oblasti vyberte jednu úlohu podľa zadania na pracovisku. Pri výbere si môžete prečítať jej vysvetlenie.', label:'Vybrať jednu úlohu', action:'journey-current'};
      return {text:'Vyberte oblasť podľa dnešného zadania. Ak si nie ste istí, použite kartu s pomocou pri výbere.', label:'Vybrať dnešnú činnosť', action:'journey-current'};
    }
    if (context.view === 'day') {
      const current = practiceTip(status);
      if (['preparation','practice','reflection','returned'].includes(status) && typeof context.nextHint === 'string' && context.nextHint.trim()) current.text = context.nextHint.trim();
      return current;
    }
    if (context.view === 'journey') return {
      text:context.practice ? 'Toto je náhľad vybraného kroku. K svojmu zápisu sa môžete vrátiť tlačidlom nižšie.' : 'Tu vidíte, čo Vás pri nácviku čaká. Začnite výberom svojej prvej úlohy.',
      label:context.practice ? (['pending','approved'].includes(status) ? 'Späť k môjmu zápisu' : 'Späť k rozpracovanému kroku') : 'Vybrať prvú úlohu',
      action:context.practice ? 'journey-current' : 'preparation-home'
    };
    if (context.view === 'planner') return {text:'Naplánujte prax podľa svojho rozvrhu. Keď viete, čo Vás čaká, vyberte si úlohu na prípravu.', label:'Vybrať úlohu na prax', action:'preparation-home'};
    if (context.view === 'portfolio') return {text:'Tu vidíte vlastné dokončené reflexie aj samostatne posúdené výkony. Rozpracované zápisy zostávajú v denníku.', label:'Otvoriť môj denník', action:'go', value:'journal'};
    if (context.view === 'profile') return {text:'Profil ukazuje, čo sa vo Vašom odbore učíte. Začať môžete jednou konkrétnou zručnosťou.', label:'Pozrieť moje zručnosti', action:'go', value:'path'};
    if (context.view === 'career') return {text:'Spojte svoj cieľ s konkrétnou zručnosťou a vyberte si najbližší nácvik.', label:'Vybrať úlohu na prax', action:'preparation-home'};
    if (context.view === 'dictionary') return {text:'Otvorte pojem a prečítajte si vysvetlenie. Potom sa môžete vrátiť ku svojej úlohe.', label:context.hasUnfinished ? 'Späť k mojej praxi' : 'Vybrať úlohu na prax', action:context.hasUnfinished ? 'journey-current' : 'preparation-home'};
    if (context.view === 'scenario') return {text:'Vyberte odpoveď a prečítajte si spätnú väzbu. Zapíšte si, čo využijete pri skutočnej práci.', label:context.hasUnfinished ? 'Pokračovať v mojej praxi' : 'Vybrať úlohu na prax', action:context.hasUnfinished ? 'journey-current' : 'preparation-home'};
    if (context.view === 'journal') return {text:'Otvorte konkrétny deň a pozrite si svoj zápis. Na ďalší nácvik sa vrátite tlačidlom nižšie.', label:context.hasUnfinished ? 'Pokračovať v mojej praxi' : 'Vybrať ďalšiu úlohu', action:context.hasUnfinished ? 'journey-current' : 'preparation-home'};
    if (context.hasUnfinished) return practiceTip(status);
    return {text:status === 'approved' ? 'Posledný doklad máte uložený. Podľa nového zadania si môžete vybrať ďalšiu úlohu.' : 'Začnite tým, čo Vás čaká na praxi. Vyberiete si oblasť a potom jednu konkrétnu úlohu.', label:'Idem na prax', action:'preparation-home'};
  }

  function currentPageStep(context, processIndex) {
    if (context.view === 'preparation') return 0;
    if (context.view === 'reflectionStudio') return 3;
    if (context.view === 'day') return processIndex;
    if (context.view === 'journey') {
      const index = steps.findIndex(step => step.id === context.journeyStage);
      return index >= 0 ? index : null;
    }
    return null;
  }

  function record(context, choosing) {
    if (context.view === 'reflectionStudio' && !context.practice) return '<div class="ms-journey-record"><small>Moja reflexia dňa</small><p>Päť otázok o vlastnej skúsenosti</p></div>';
    if (choosing) {
      const selected = context.selectedSkillTitle || context.selectedTopicTitle || context.programTitle;
      return '<div class="ms-journey-record"><small>Prvý krok · výber úlohy</small>' + (selected ? '<p>' + esc(selected) + '</p>' : '') + '</div>';
    }
    if (!context.practice) return '<div class="ms-journey-record"><small>Zatiaľ bez rozpracovanej úlohy</small></div>';
    const status = context.practice.status;
    const label = status === 'approved' ? 'Doklad z predchádzajúceho nácviku' : status === 'pending' ? 'Zápis čakajúci na posúdenie' : 'Rozpracovaná úloha';
    const date = shortDate(context.practice.day);
    return '<div class="ms-journey-record"><small>' + label + '</small>' + (context.skillTitle ? '<p>' + esc(context.skillTitle) + '</p>' : '') + '<small>' + esc([date,statusLabels[status]].filter(Boolean).join(' · ')) + '</small></div>';
  }

  function stepHint(step, index, state, context, choosing, activePageStep) {
    if (choosing) return index === 0 ? (context.selectedSkillTitle ? 'Úloha je vybraná · ešte nezačatá' : context.selectedTopicTitle ? 'Vyberte jednu konkrétnu úlohu' : 'Začnite podľa zadania') : step.next;
    if (context.view === 'reflectionStudio' && !context.practice && index === 3) return 'Moja reflexia dňa';
    if (context.view === 'journey' && activePageStep === index) return 'Práve si prezeráte tento krok';
    if (state === 'done') return index === 4 ? 'Doklad je v portfóliu' : 'Uložené v zápise';
    if (state === 'current') {
      if (context.practice?.status === 'returned') return 'Doplňte podľa spätnej väzby';
      if (context.practice?.status === 'pending') return 'Čaká na posúdenie';
      return index === 0 ? 'Začnite tu' : 'Rozpracovaný krok';
    }
    return step.next;
  }

  function render(context = {}) {
    const choosing = context.view === 'preparation';
    const status = context.practice?.status;
    const progress = choosing ? 0 : (stageIndex[status] ?? 0);
    const complete = !choosing && status === 'approved';
    const independentReflection = context.view === 'reflectionStudio' && !context.practice;
    const activePageStep = currentPageStep(context,progress);
    const next = tip(context);
    const list = steps.map((step,index) => {
      const state = independentReflection ? (index === 3 ? 'current' : 'next') : complete || index < progress ? 'done' : index === progress ? 'current' : 'next';
      const marker = state === 'done' ? '✓' : String(index + 1);
      const isViewed = activePageStep === index;
      return '<li data-state="' + state + '"' + (isViewed ? ' data-viewed="true"' : '') + '><button type="button" data-ms-action="journey-step" data-value="' + step.id + '"' + (isViewed ? ' aria-current="step"' : '') + '><span class="ms-step-marker" aria-hidden="true">' + marker + '</span><span><strong>' + step.title + '</strong><small>' + esc(stepHint(step,index,state,context,choosing,activePageStep)) + '</small></span></button></li>';
    }).join('');
    return '<aside class="ms-journey" aria-label="Orientácia v praxi"><details class="ms-journey-panel"' + (context.expanded ? ' open' : '') + '><summary><span class="ms-journey-kicker">Moja mapa praxe</span><strong>' + esc(location(context)) + '</strong><span>Mapa a ďalší krok</span></summary><div class="ms-journey-body">' + record(context,choosing) + '<ol class="ms-journey-steps" aria-label="Kroky môjho nácviku">' + list + '</ol><div class="ms-journey-tip"><b>Teraz stačí</b><p>' + esc(next.text) + '</p>' + button(next.action,next.label,next.value || '','button primary') + '</div><nav class="ms-journey-links" aria-label="Užitočné miesta">' + button('go','Denník','journal') + button('go','Plánovač','planner') + button('guide-open','Pomoc') + '</nav></div></details></aside>';
  }

  window.MartinWayfinding = Object.freeze({render,location});
})();
