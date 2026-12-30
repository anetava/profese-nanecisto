/* Majster sveta · Martin. Program data is supplied by martin-data.js. */
(() => {
  'use strict';

  const DATA = window.MARTIN_DATA;
  const root = document.querySelector('#app');
  if (!root) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  if (!DATA || !Array.isArray(DATA.programs) || !DATA.programs.length) {
    root.innerHTML = '<main class="shell main"><h1>Údaje odborov sa nenačítali.</h1><p>Obnovte stránku. Vaše uložené záznamy zostávajú v tomto prehliadači.</p></main>';
    return;
  }
  const PREFIX = 'mistr-sveta.martin.v1.';
  const programs = DATA.programs;
  const programById = id => programs.find(p => p.id === id);
  const params = new URLSearchParams(location.search);
  const storageRead = key => { try { return localStorage.getItem(PREFIX + key); } catch { return null; } };
  const initialId = params.get('odbor') || params.get('program') || storageRead('selected-program');
  let program = programById(initialId) || programs[0];
  let role = 'student', view = 'path', openSkillId = '', menuFilter = 'all', mapGoal = false;
  let scenarioId = '', selectedPracticeId = '', portfolioFilter = '', diaryFilter = '', diaryOnlyReflection = false;
  let dictionaryFilter = '', dictionaryKind = 'all', taskSpeech = null, monthOffset = 0, modalKind = '', editingDate = '', recording = null, recordingRequest = false;
  let toastTimer, saveTimer, pendingStorage = false, importCandidate = null, invalidRaw = null, storageProblem = '', mediaBusy = false;
  let guide = null, reflectionStudio = null, reflectionStoryId = '', importAudioAssets = [];
  let skillsLibraryOpen = false, recordingSection = '', recordingRequestToken = 0;
  const preparationSteps = new Map(), mediaPanels = new Set();
  let preparationTopicId = '', preparationSkillId = '', preparationSearch = '', preparationHelp = false, journeyStage = 'preparation', journeyRecordId = '';
  const cached = new Map(), storageIssues = new Map(), storedVersions = new Map();
  const dateStamp = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const now = () => new Date().toISOString();
  const uid = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  const normalize = value => String(value || '').toLocaleLowerCase('sk').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value + 'T12:00:00').getTime()) && dateStamp(new Date(value + 'T12:00:00')) === value;
  const dateLabel = value => validDate(value) ? new Intl.DateTimeFormat('sk-SK', {day:'numeric', month:'long', year:'numeric'}).format(new Date(value + 'T12:00:00')) : '';
  const schoolYear = value => Number(value.slice(0, 4)) - (Number(value.slice(5, 7)) < 9 ? 1 : 0);
  let planYear = schoolYear(dateStamp());
  const safeURL = value => {
    const text = String(value || '');
    if (/^(?:https?:\/\/|(?:\.\.?\/)?[a-zA-Z0-9_])/.test(text) && !/^(?:javascript|data|vbscript):/i.test(text)) return text;
    return '';
  };
  const imageURL = value => safeURL(value) || 'photos/table.webp';
  const skill = id => program.competencies.find(c => c.id === id);
  const dictionaryEntries = () => window.MartinGlossary?.forProgram(program) || (program.dictionary || []).map(entry => ({...entry,kind:'profile'}));
  const area = id => program.areas.find(a => a.id === id);
  const photoFor = (...sources) => {
    const source = sources.find(item => safeURL(item?.photo));
    return {src:imageURL(source?.photo),alt:typeof source?.photoAlt === 'string' ? source.photoAlt : ''};
  };
  const programPhoto = () => photoFor(program,...program.areas);
  const areaPhoto = a => photoFor(a,program,...program.areas);
  const competencyPhoto = c => window.MartinSkillPhotos?.photoFor(c,program) || photoFor(c,area(c?.areaId),program,...program.areas);
  const scenarioPhoto = s => photoFor(s,...(s.competencyIds || []).flatMap(id => {
    const c = skill(id); return [c,area(c?.areaId)];
  }),program,...program.areas);
  const checksFor = c => Array.isArray(c?.checks) && c.checks.length ? c.checks : ['Vysvetlím zadanie.', 'Predvediem dohodnutý postup.', 'Vyhodnotím výsledok s pedagógom.'];
  const tasksFor = c => Array.isArray(c?.tasks) && c.tasks.length === 3 ? c.tasks : ['Vyskúšam úlohu podľa ukážky a s podporou pedagóga.', 'Samostatne predvediem dohodnutú úlohu.', 'Vysvetlím svoj postup, vyhodnotím výsledok a navrhnem zlepšenie.'];
  const levelNames = ['S ukážkou a podporou', 'Samostatne', 'Vysvetliť a zlepšiť'];
  const statusLabels = {preparation:'Príprava', practice:'Na praxi', reflection:'Reflexia', pending:'Čaká na posúdenie', returned:'Na doplnenie', approved:'Lokálne potvrdené'};
  const stages = ['preparation', 'practice', 'reflection', 'pending', 'approved'];
  const viewHashes = {path:'moja-cesta', day:'zmena', preparation:'priprava', journey:'krok-praxe', planner:'planovac', journal:'dennik', reflectionStudio:'reflexia', portfolio:'portfolio', career:'karierna-mapa', dictionary:'slovnik', english:'anglictina', profile:'profil-odboru', teacher:'pedagog', leader:'vedenie'};
  const button = (action, label, value = '', cls = 'button', attrs = '') => '<button type="button" class="' + esc(cls) + '" data-ms-action="' + esc(action) + '" data-value="' + esc(value) + '" ' + attrs + '>' + esc(label) + '</button>';
  const linkButton = (page, label, cls = 'button') => button('go', label, page, cls);
  const title = (kicker, heading, body = '') => '<header class="page-title"><span class="ey">' + esc(kicker) + '</span><h1>' + esc(heading) + '</h1>' + (body ? '<p>' + esc(body) + '</p>' : '') + '</header>';
  const img = (src, alt = '', cls = '') => '<img src="' + esc(imageURL(src)) + '" alt="' + esc(alt) + '"' + (cls ? ' class="' + esc(cls) + '"' : '') + ' loading="lazy" decoding="async">';
  const photo = (meta, cls = '') => img(meta.src,meta.alt,cls);

  let dialog = document.querySelector('#picker');
  if (!dialog) { dialog = document.createElement('dialog'); dialog.id = 'picker'; document.body.append(dialog); }
  let message = document.querySelector('#message');
  if (!message) { message = document.createElement('div'); message.id = 'message'; message.setAttribute('role', 'status'); document.body.append(message); }
  message.setAttribute('aria-live', 'polite');
  function tell(text) { message.textContent = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { message.textContent = ''; }, 6500); }
  function guard(condition, text) { if (!condition) { tell(text || 'Tento krok teraz nie je dostupný.'); return false; } return true; }
  function notRecording() { return guard(!recording && !recordingRequest && !mediaBusy && !reflectionStudio?.busy(), mediaBusy ? 'Počkajte na dokončenie spracovania alebo obnovy zápisov.' : 'Najskôr dokončite alebo zrušte nahrávanie či diktovanie.'); }
  function emptyRecord(p) {
    return {version:2, programId:p.id, programCode:p.code, sourceHash:p.source.sha256 || '', student:{id:'student', name:'Môj profil', year:''}, activePracticeId:'', practices:[], calendar:{}, favourites:[], goal:'', careerNote:'', scenarios:{}, dailyReflections:{}, guidedReflections:{}, revision:0, updatedAt:''};
  }
  const recordKey = id => 'program.' + id + '.student';
  function loadRecord(p) {
    invalidRaw = storageIssues.get(p.id)?.raw || null; storageProblem = storageIssues.get(p.id)?.message || '';
    if (cached.has(p.id)) return cached.get(p.id);
    const raw = storageRead(recordKey(p.id));
    storedVersions.set(p.id,raw);
    if (raw) {
      try { const result = validateRecord(JSON.parse(raw), p); cached.set(p.id, result); return result; }
      catch { invalidRaw = raw; storageProblem = 'Uložené údaje majú inú alebo poškodenú štruktúru. Pôvodný záznam neprepisujeme. Najskôr si ho stiahnite v nastaveniach profilu.'; storageIssues.set(p.id,{raw,message:storageProblem}); }
    }
    const result = emptyRecord(p); cached.set(p.id, result); return result;
  }
  let model = loadRecord(program);
  function persist(immediate = false) {
    model.updatedAt = now(); model.revision = Number(model.revision || 0) + 1; cached.set(program.id, model);
    clearTimeout(saveTimer);
    pendingStorage = true;
    const write = () => {
      if (invalidRaw) { pendingStorage = false; updateSaveLabel(); return; }
      try {
        const current = localStorage.getItem(PREFIX + recordKey(program.id));
        if (storedVersions.has(program.id) && current !== storedVersions.get(program.id)) {
          storageProblem = 'Údaje tohto odboru sa zmenili v inej karte. Váš zápis zostáva v pamäti tejto karty; stiahnite si zálohu pred obnovením stránky.';
          storageIssues.set(program.id,{message:storageProblem}); pendingStorage = false; updateSaveLabel(); return;
        }
        const raw = JSON.stringify(model); localStorage.setItem(PREFIX + recordKey(program.id),raw); storedVersions.set(program.id,raw); storageProblem = ''; storageIssues.delete(program.id); pendingStorage = false;
      }
      catch { storageProblem = 'Záznam je zatiaľ iba v pamäti tejto karty. Úložisko prehliadača nie je dostupné alebo je plné; stiahnite si zálohu.'; storageIssues.set(program.id,{message:storageProblem}); pendingStorage = false; }
      updateSaveLabel();
    };
    if (immediate) write(); else saveTimer = setTimeout(write, 180);
    updateSaveLabel();
  }
  function flush() { if (pendingStorage) persist(true); }
  function updateSaveLabel() {
    const el = document.querySelector('#martin-save-state');
    if (el) el.textContent = storageProblem || (storageIssues.size ? 'Niektoré odbory majú neuložené zmeny. Stiahnite si ich zálohu.' : pendingStorage ? 'Ukladám zápis…' : 'Zápisy v tomto prehliadači');
    const notice = document.querySelector('#martin-storage-notice'), content = storageNotice();
    if (notice) { if (content) notice.outerHTML = content; else notice.remove(); }
    else if (content) document.querySelector('#workspace')?.insertAdjacentHTML('afterbegin',content);
  }
  function storageNotice() {
    const issues = [...storageIssues.entries()].filter(([id]) => programById(id) && cached.has(id));
    if (!issues.length) return '';
    return '<section id="martin-storage-notice" class="warning" role="status"><h2>Zabezpečte si neuložené záznamy</h2><p>Prepnutie odboru tieto záznamy neodstráni. Kým nie sú uložené v prehliadači, pred zatvorením alebo obnovením stránky si stiahnite zálohu príslušného odboru.</p><ul>' + issues.map(([id,issue]) => '<li><strong>' + esc(programById(id).code + ' · ' + programById(id).title) + '</strong><p>' + esc(issue.message) + '</p>' + button('export-cached','Stiahnuť zálohu tohto odboru',id,'button') + '</li>').join('') + '</ul></section>';
  }
  function activePractice() {
    return model.practices.find(p => p.id === (selectedPracticeId || model.activePracticeId)) || [...model.practices].reverse().find(p => p.status !== 'approved') || model.practices.at(-1) || null;
  }
  function resumePractice() {
    const editable = p => p && ['preparation','practice','reflection','returned'].includes(p.status);
    const selected = model.practices.find(p => p.id === (selectedPracticeId || model.activePracticeId));
    return (editable(selected) ? selected : null) || [...model.practices].reverse().find(editable) || [...model.practices].reverse().find(p => p.status === 'pending') || null;
  }
  const journeyPractice = () => model.practices.find(p => p.id === journeyRecordId) || null;
  function unfinishedForSkill(id) {
    const records = [...model.practices].reverse().filter(p => p.competencyId === id);
    return records.find(p => ['preparation','practice','reflection','returned'].includes(p.status)) || records.find(p => p.status === 'pending') || null;
  }
  function practiceTopics() {
    return window.MartinPracticeTopics?.[program.id] || program.areas.map(a => ({id:a.id,title:a.title,description:a.intro || '',photo:a.photo,photoAlt:a.photoAlt,learnerPrompt:'Overte si s vyučujúcim, ktorú úlohu budete dnes nacvičovať.',competencyIds:program.competencies.filter(c => c.areaId === a.id).map(c => c.id)}));
  }
  const topicForSkill = id => practiceTopics().find(t => t.competencyIds.includes(id));
  function openPreparation(topicId = '', skillId = '') {
    if (!notRecording()) return;
    preparationTopicId = practiceTopics().some(t => t.id === topicId) ? topicId : '';
    preparationSkillId = skill(skillId) ? skillId : '';
    if (preparationSkillId) preparationTopicId = topicForSkill(preparationSkillId)?.id || '';
    preparationSearch = ''; preparationHelp = false;
    go('preparation');
  }
  function nextPracticeHint(p) {
    if (!p) return {text:'Vyberte činnosť, ktorú máte dnes zadanú. Potom si zvolíte jednu konkrétnu úlohu.',selector:'.ms-topic-card'};
    if (p.status === 'preparation') {
      const missing = p.preparation.checks.findIndex(value => !value);
      if (missing >= 0) return {text:['Najprv si potvrďte, že poznáte dnešné zadanie. Ak ho ešte nemáte, spýtajte sa vyučujúceho.','Prejdite si s vyučujúcim bezpečný postup na pracovisku. Potom potvrďte druhý bod.','Overte si pomôcky a koho požiadate o pomoc. Potom potvrďte tretí bod.'][missing],selector:'[data-ms-precheck="' + missing + '"]'};
      if (!p.preparation.note.trim() && !p.preparation.audio) return {text:'Zapíšte jednou vetou, čo chcete dnes zvládnuť. Môžete to aj nahrať hlasom.',selector:'[data-ms-note="preparation.note"]'};
      return {text:'Príprava je vyplnená. Tlačidlom Začať prax otvoríte vlastný zápis z práce.',selector:'[data-ms-action="practice-next"]'};
    }
    if (p.status === 'practice') return p.work.note.trim() || p.work.audio || p.work.photo
      ? {text:'Máte zachytený postreh alebo doklad. Po skončení úlohy prejdite k reflexii.',selector:'[data-ms-action="practice-next"]'}
      : {text:'Zachyťte, čo ste skutočne robili: krátkou poznámkou, hlasom alebo fotografiou vlastnej práce.',selector:'[data-ms-note="work.note"]'};
    if (p.status === 'reflection' || p.status === 'returned') {
      if (!guidedComplete(p) && !legacyReflected(p)) return {text:'Otvorte päť krátkych otázok. Na každú môžete odpovedať hlasom, písomne alebo výberom.',selector:'[data-ms-action="practice-reflection"]'};
      return {text:p.status === 'returned' ? 'Porovnajte doplnenie so spätnou väzbou. Keď je hotové, záznam znova odovzdajte na posúdenie.' : 'Reflexia je zachytená. Keď vystihuje Vašu prácu, pripravte výkon na posúdenie.',selector:'[data-ms-action="practice-submit"]'};
    }
    return {text:p.status === 'pending' ? 'Zápis čaká na posúdenie. Môžete si ho prezrieť alebo pripraviť ďalšiu úlohu.' : 'Doklad práce nájdete v portfóliu. Môžete si vybrať ďalšiu úlohu.',selector:'#martin-practice'};
  }
  function journeyContext() {
    const reflection = view === 'reflectionStudio' ? model.guidedReflections[reflectionStoryId] : null;
    const p = view === 'reflectionStudio' ? model.practices.find(item => item.id === reflection?.practiceId) || null : view === 'journey' ? journeyPractice() : view === 'day' ? activePractice() : resumePractice() || activePractice();
    return {view,programTitle:program.title,practice:p,skillTitle:p ? skill(p.competencyId)?.title || '' : '',selectedTopicTitle:practiceTopics().find(t => t.id === preparationTopicId)?.title || '',selectedSkillTitle:skill(preparationSkillId)?.title || '',journeyStage,hasUnfinished:!!resumePractice(),expanded:false,nextHint:nextPracticeHint(p).text};
  }
  function studentLayout(body) {
    const context = journeyContext();
    const map = window.MartinWayfinding?.render(context) || '';
    return '<div class="ms-focus-layout ms-vivid-layout' + (view === 'path' ? ' is-home' : '') + '">' + map + '<div class="ms-student-content ms-focus-content"><div class="ms-page-content">' + body + '</div></div></div>';
  }
  function updateJourney() {
    const hint = document.querySelector('#ms-current-hint');
    if (hint && view === 'day') { const next = nextPracticeHint(activePractice()).text; if (hint.textContent !== next) hint.textContent = next; }
    const old = root.querySelector('.ms-journey');
    if (!old || !window.MartinWayfinding) return;
    const expanded = !!old.querySelector('details')?.open;
    old.outerHTML = window.MartinWayfinding.render({...journeyContext(),expanded});
  }
  function focusPracticeStep(p) {
    if (p?.status === 'preparation') {
      const missing = p.preparation.checks.findIndex(value => !value);
      preparationSteps.set(p.id,missing < 0 ? 3 : missing);
      render();
    }
    const target = document.querySelector(p?.status === 'preparation' ? '#ms-prep-question' : nextPracticeHint(p).selector);
    target?.focus({preventScroll:true}); target?.scrollIntoView({block:'center'});
  }
  function continueJourney() {
    if (!notRecording()) return;
    if (view === 'reflectionStudio') { const target = document.querySelector('#ms-reflection-question-title'); target?.focus({preventScroll:true}); target?.scrollIntoView({block:'start'}); return; }
    if (view === 'preparation') {
      const target = document.querySelector(preparationSkillId ? '#ms-start-confirm' : '.ms-task-card, .ms-topic-card') || document.querySelector('#martin-prepare-search');
      target?.focus({preventScroll:true}); target?.scrollIntoView({block:'center'}); return;
    }
    const p = view === 'journey' ? journeyPractice() : view === 'day' ? activePractice() : resumePractice();
    if (!p) { openPreparation(preparationTopicId,preparationSkillId); return; }
    if (p.status === 'approved') { go('portfolio'); return; }
    selectedPracticeId = p.id; go('day');
    focusPracticeStep(p);
  }
  function openJourneyStep(target) {
    if (!notRecording() || !['choice','preparation','practice','reflection','review'].includes(target)) return;
    if (target === 'choice') { openPreparation(); return; }
    if (view === 'reflectionStudio' && target === 'reflection') { continueJourney(); return; }
    const p = view === 'preparation' ? null : journeyContext().practice;
    if (p) selectedPracticeId = p.id;
    const actual = p?.status === 'returned' ? 'reflection' : ['pending','approved'].includes(p?.status) ? 'review' : p?.status;
    if (actual === target) { if (p.status === 'approved') go('portfolio'); else { go('day'); continueJourney(); } return; }
    journeyStage = target; journeyRecordId = p?.id || ''; go('journey');
  }
  const approved = id => model.practices.filter(p => p.status === 'approved' && (!id || p.competencyId === id));
  const maxLevel = id => Math.max(0, ...approved(id).map(p => p.level));
  const stageEditable = practice => role === 'student' && practice && !['pending','approved'].includes(practice.status);
  const currentName = () => model.student.name || 'Môj profil';

  function nav() {
    const entries = [['path','Moja cesta'],['day','Moja prax'],['planner','Plánovač'],['journal','Denník'],['portfolio','Portfólio'],['career','Kariérna mapa'],['dictionary','Slovník'],['english','Angličtina v praxi']];
    return '<header class="bar studio-header ms-focus-bar"><div class="shell bar-inner"><button type="button" class="wordmark" data-ms-action="go" data-value="path"><span>MAJSTER SVETA<span aria-hidden="true">.</span></span><small>' + esc(program.title) + ' · Martin</small></button><nav class="ms-vivid-nav" aria-label="Rýchla navigácia">' + [['path','Moja cesta'],['day','Prax'],['journal','Denník'],['portfolio','Portfólio'],['dictionary','Slovník']].map(([id,label]) => button('go',label,id,'nav-link',view === id ? 'aria-current="page"' : '')).join('') + '</nav><details class="ms-app-menu"><summary>Menu</summary><div class="ms-app-menu-panel"><nav id="primary-menu" aria-label="Hlavná navigácia">' + entries.map(([id,label]) => button('go',label,id,'nav-link',view === id ? 'aria-current="page"' : '')).join('') + '</nav><div class="bar-tools">' + button('profile-edit','Môj profil a záloha','','profile-btn','aria-haspopup="dialog"') + button('role',role === 'student' ? 'Pohľad: žiak' : role === 'teacher' ? 'Pohľad: pedagóg · ukážka' : 'Pohľad: vedenie · ukážka','','text-link','aria-haspopup="dialog"') + '</div><div class="martin-context"><label for="martin-program">Môj odbor<select id="martin-program" aria-label="Odbor">' + programs.map(p => '<option value="' + esc(p.id) + '"' + (p.id === program.id ? ' selected' : '') + '>' + esc(p.code + ' · ' + p.title) + '</option>').join('') + '</select></label><small>' + esc(DATA.school.shortName || DATA.school.name) + ' · Martin</small></div></div></details></div></header>';
  }
  function footer() {
    return '<footer class="shell footer"><span id="martin-save-state">' + esc(storageProblem || 'Zápisy v tomto prehliadači') + '</span><div>' + linkButton('profile','Profil absolventa','text-link') + ' · <a class="text-link" href="podklady/index.html" target="_blank" rel="noopener">Obsah a zdroje</a> · ' + button('profile-edit','Môj profil a záloha','','text-link') + '</div></footer>';
  }
  function sourceRefs(c) {
    return '<details class="menu-detail-fold source-reference"><summary>Pôvodné znenie a zdroj</summary><p><strong>' + esc(program.code + ' · ' + program.title) + '</strong></p>' +
      (c.sourceRefs || []).map(ref => '<blockquote><p>' + esc(ref.quote || c.requirement || '') + '</p></blockquote><p><small>' + esc([ref.filename || program.source.filename, ref.section, ref.sourceItemId].filter(Boolean).join(' · ')) + '</small></p>').join('') +
      (!(c.sourceRefs || []).length && c.requirement ? '<blockquote><p>' + esc(c.requirement) + '</p></blockquote>' : '') + '<p><a href="' + esc(safeURL(program.source.url)) + '" target="_blank" rel="noopener">Otvoriť dodaný podklad · ' + esc(program.source.filename) + '</a></p></details>';
  }
  function levelList(c, target = 1) {
    const confirmed = maxLevel(c.id);
    return '<ol class="menu-levels">' + tasksFor(c).map((text,i) => '<li data-state="' + (i < confirmed ? 'done' : i + 1 === target ? 'current' : 'next') + '"><strong>Úroveň ' + (i + 1) + ' · ' + esc(levelNames[i]) + '</strong><p>' + esc(text) + '</p></li>').join('') + '</ol>';
  }
  function skillBody(c) {
    const level = Math.min(3,maxLevel(c.id) + 1), liked = model.favourites.includes(c.id);
    const existing = unfinishedForSkill(c.id);
    return '<div class="menu-body"><section class="skill-guide">' + photo(competencyPhoto(c)) + '<div><h3>Čo presne zvládnem</h3><p>' + esc(c.requirement || c.title) + '</p><h3>Na čo mi to je?</h3><p>' + esc(c.why || '') + '</p><h3>Ako na to</h3><ol>' + (c.steps || []).map(step => '<li>' + esc(step) + '</li>').join('') + '</ol></div></section><div class="menu-target"><span class="ey">Výsledok z profilu absolventa</span><h3>' + esc(c.title) + '</h3>' + (c.outcomes || []).map(text => '<p>' + esc(text) + '</p>').join('') + '</div><div class="menu-actions">' + button('start-practice',existing ? 'Pokračovať v nácviku' : 'Začať nácvik',c.id,'button primary') + button('favourite',liked ? '★ V obľúbených' : '☆ Pridať do obľúbených',c.id,'button','aria-pressed="' + liked + '"') + button('set-goal',model.goal === c.id ? 'Môj osobný cieľ' : 'Nastaviť ako osobný cieľ',c.id,'button') + '</div><details class="menu-detail-fold"><summary>Úrovne nácviku a pozorovanie pedagóga</summary><p>Tri úrovne sú metodika tejto aplikácie. Nie sú to ročníky štúdia ani klasifikačné stupne.</p>' + levelList(c,level) + '<h3>Čo pri nácviku sledujeme</h3><ul>' + checksFor(c).map(v => '<li>' + esc(v) + '</li>').join('') + '</ul><p><b>Doklad práce</b> · ' + esc(c.evidence || 'Zápis o predvedenej práci a spätná väzba pedagóga.') + '</p></details>' + sourceRefs(c) + (approved(c.id).length ? '<div class="menu-evidence"><b>V portfóliu · úroveň ' + maxLevel(c.id) + '/3</b><p>Lokálny záznam posúdenia v tomto prehliadači.</p>' + button('portfolio-skill','Otvoriť doklady práce',c.id,'text-link') + '</div>' : '') + '</div>';
  }
  function skillRow(c) {
    const current = unfinishedForSkill(c.id);
    const level = maxLevel(c.id), tone = current ? current.status === 'returned' ? 'revision' : current.status === 'pending' ? 'pending' : 'current' : level ? 'approved' : 'neutral';
    const label = current ? statusLabels[current.status] : level ? 'Úroveň ' + level + '/3' : 'Na nácvik';
    const expanded = openSkillId === c.id;
    return '<details class="menu-item" name="martin-competency-menu" data-code="' + esc(c.id) + '" data-level="' + level + '"' + (expanded ? ' open' : '') + '><summary><span class="menu-item-title"><strong class="menu-item-name">' + esc(c.title) + '</strong><small class="skill-official">' + esc(c.requirement || '') + '</small><span class="menu-item-caption">' + esc(c.why || '') + '</span></span><span class="menu-item-status" data-tone="' + tone + '">' + esc(label) + (level ? '<i class="row-level level-' + level + '" aria-hidden="true"></i>' : '') + '</span><span class="menu-plus" aria-hidden="true"></span></summary>' + (expanded ? skillBody(c) : '') + '</details>';
  }
  function badgeArea(a) {
    const labels = {
      'COOK-D1':['Moje remeslo','chef'], 'COOK-D2':['Komunikácia','chat'],
      'COOK-D3':['Digitálne nástroje','digital'], 'COOK-D4':['Ekonomika','business'],
      'COOK-D5':['Profesionalita','team'], 'COOK-D6':['Udržateľnosť','leaf'], 'COOK-KEY':['Kľúčové zručnosti','star'],
      'SERVICE-D1':['Umenie obsluhy','service'], 'SERVICE-D2':['Komunikácia','chat'],
      'SERVICE-D3':['Digitálne nástroje','digital'], 'SERVICE-D4':['Ekonomika','business'],
      'SERVICE-D5':['Profesijný rast','team'], 'SERVICE-D6':['Udržateľnosť','leaf'], 'SERVICE-KEY':['Kľúčové zručnosti','star'],
      'ha-prevadzka':['Hotelová prevádzka','hotel'], 'ha-gastronomia':['Gastro a služby','service'],
      'ha-komunikacia':['Komunikácia a jazyky','chat'], 'ha-ekonomika':['Ekonomika','business'],
      'ha-digital':['Digitálna prevádzka','digital'], 'ha-cestovny-ruch':['Cestovný ruch','compass'],
      'ha-profesionalita':['Tím a profesionalita','team'], 'ha-bezpecnost':['Bezpečná prax','shield'],
      'ha-klucove':['Kľúčové zručnosti','star']
    };
    const [label,icon] = labels[a.id] || [a.title,'star'];
    return {label,icon};
  }
  function badgeIcon(name) {
    // Illustrated professions, drawn locally: no remote images and no data-based unlock.
    const common = '<circle cx="76" cy="21" r="13" fill="#FFE3A6"/><path d="M9 78c17-16 30-10 43-2s30 10 41-4v18H9Z" fill="#DAF6EC"/>';
    const scenes = {
      hotel:'<rect x="25" y="23" width="50" height="57" rx="8" fill="#FFC4CE" stroke="#18594E" stroke-width="2.5"/><path d="M38 23V13h25v10" fill="#FFE3A6" stroke="#18594E" stroke-width="2.5"/><rect x="43" y="60" width="15" height="20" rx="3" fill="#FFF5ED"/><rect x="33" y="34" width="10" height="10" rx="2" fill="#FFF5ED"/><rect x="55" y="34" width="10" height="10" rx="2" fill="#FFF5ED"/><rect x="33" y="48" width="10" height="9" rx="2" fill="#FFF5ED"/><rect x="55" y="48" width="10" height="9" rx="2" fill="#FFF5ED"/><path d="M22 80h56" stroke="#18594E" stroke-width="3" stroke-linecap="round"/>',
      chef:'<path d="M29 56c-19-9-13-29 1-30c3-17 26-18 33-4c18-4 23 19 9 28v21H29Z" fill="#FFF4E8" stroke="#18594E" stroke-width="3" stroke-linejoin="round"/><path d="M29 58h43M29 72h43M43 40v16m15-16v16" stroke="#18594E" stroke-width="2.5" stroke-linecap="round"/><path d="M73 18c4-5 11-2 10 5c-1 6-7 9-10 13c-3-4-10-7-10-13c0-7 8-10 10-5Z" fill="#F92D8A"/>',
      service:'<ellipse cx="50" cy="71" rx="34" ry="5" fill="#19BDB1"/><path d="M20 66a30 30 0 0 1 60 0Z" fill="#FFB5CF" stroke="#18594E" stroke-width="3"/><path d="M50 32v8M42 31h16" stroke="#18594E" stroke-width="3" stroke-linecap="round"/><path d="M17 72h66" stroke="#18594E" stroke-width="3" stroke-linecap="round"/><path d="M60 26c5-7 11-6 14 2" stroke="#F92D8A" stroke-width="4" fill="none" stroke-linecap="round"/>',
      chat:'<path d="M19 30q0-9 10-9h44q9 0 9 9v30q0 8-10 8H44L30 79v-11Q19 67 19 58Z" fill="#B5EAE1" stroke="#18594E" stroke-width="3" stroke-linejoin="round"/><rect x="30" y="31" width="42" height="8" rx="4" fill="#FFF5ED"/><rect x="30" y="46" width="33" height="7" rx="3.5" fill="#FFF5ED"/><circle cx="76" cy="21" r="12" fill="#F92D8A"/><path d="M72 21h8m-4-4v8" stroke="#FFF5ED" stroke-width="3" stroke-linecap="round"/>',
      digital:'<rect x="18" y="22" width="64" height="49" rx="7" fill="#B7EAE1" stroke="#18594E" stroke-width="3"/><rect x="25" y="29" width="50" height="33" rx="3" fill="#FFF9F2"/><path d="M13 74h74l-7 8H20Z" fill="#F7A5C5" stroke="#18594E" stroke-width="2.5" stroke-linejoin="round"/><path d="M40 43l-7 5l7 5m20-10l7 5l-7 5" fill="none" stroke="#F92D8A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="m55 37-8 22" stroke="#18594E" stroke-width="3" stroke-linecap="round"/>',
      business:'<rect x="20" y="27" width="60" height="51" rx="7" fill="#FFF4E8" stroke="#18594E" stroke-width="3"/><path d="M31 66V52m13 14V41m13 25V35" stroke="#20BDB1" stroke-width="9" stroke-linecap="round"/><circle cx="73" cy="25" r="14" fill="#FFD47C" stroke="#18594E" stroke-width="2.5"/><path d="M68 20h8a4 4 0 0 1 0 8h-7a4 4 0 1 0 0 8h8M73 16v24" stroke="#18594E" stroke-width="2.5" fill="none"/>',
      compass:'<rect x="27" y="38" width="47" height="41" rx="8" fill="#F9B8D0" stroke="#18594E" stroke-width="3"/><path d="M41 38v-7q0-8 9-8t9 8v7" fill="none" stroke="#18594E" stroke-width="3"/><path d="M39 54h23m-23 10h23" stroke="#FFF5EC" stroke-width="4" stroke-linecap="round"/><circle cx="73" cy="20" r="13" fill="#FFD77A"/><path d="M16 42q-6-9 0-19m3 13q1-13 9-17" stroke="#16C7B4" stroke-width="4" stroke-linecap="round" fill="none"/>',
      team:'<circle cx="49" cy="31" r="13" fill="#FFCEAA" stroke="#18594E" stroke-width="2.5"/><circle cx="27" cy="39" r="10" fill="#FFDABF" stroke="#18594E" stroke-width="2.5"/><circle cx="71" cy="39" r="10" fill="#FFDABF" stroke="#18594E" stroke-width="2.5"/><path d="M14 76V66c0-10 8-16 18-16h38c10 0 18 7 18 16v10Z" fill="#15BFAF" stroke="#18594E" stroke-width="3"/><path d="M31 77V61c0-10 7-16 18-16s18 6 18 16v16Z" fill="#F9AEC9" stroke="#18594E" stroke-width="3"/>',
      leaf:'<path d="M47 80C34 57 37 33 60 18" stroke="#18594E" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M45 51C21 53 12 38 20 24c17-1 30 6 25 27Z" fill="#67D6B2" stroke="#18594E" stroke-width="2.5"/><path d="M51 40C49 19 63 13 80 20c0 16-9 28-29 20Z" fill="#1AC2AF" stroke="#18594E" stroke-width="2.5"/><path d="M48 66C28 70 21 62 22 49c14-1 23 4 26 17Z" fill="#FFD789" stroke="#18594E" stroke-width="2.5"/>',
      shield:'<path d="M50 14 79 25v24c0 19-17 29-29 35c-12-6-29-16-29-35V25Z" fill="#B9EEE0" stroke="#18594E" stroke-width="3"/><path d="M33 49 45 61 68 35" fill="none" stroke="#F22684" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 14 79 25" stroke="#20CBB9" stroke-width="5"/>',
      star:'<path d="M29 30h43v15q0 18-21 20-22-2-22-20Z" fill="#FFD480" stroke="#18594E" stroke-width="3"/><path d="M29 35H16q0 18 15 18m41-18h13q0 18-15 18" fill="none" stroke="#18594E" stroke-width="3"/><path d="M50 65v12M36 80h28" stroke="#18594E" stroke-width="4" stroke-linecap="round"/><path d="m51 27 5 10 12 2-9 9 2 12-10-6-10 6 2-12-9-9 12-2Z" fill="#F92D8A" stroke="#FFF8EE" stroke-width="2"/>'
    };
    return '<svg class="ms-badge-icon" viewBox="0 0 100 100" fill="none" aria-hidden="true" focusable="false">' + common + (scenes[name] || scenes.star) + '</svg>';
  }
  function skillMap() {
    const reflected = new Set(growthStats().representedSkillIds);
    const states = new Map(program.competencies.map(c => {
      const level = maxLevel(c.id), hasReflection = reflected.has(c.id), current = unfinishedForSkill(c.id);
      const state = level === 3 ? 'earned' : level > 0 ? 'started' : hasReflection ? 'reflected' : current ? 'started' : 'empty';
      const status = level === 3 ? 'Získaný · úroveň 3/3' : level ? 'Úroveň ' + level + '/3' : hasReflection ? 'S reflexiou' : current ? (current.status === 'reflection' ? 'Rozpracovaná reflexia' : statusLabels[current.status]) : 'Začnite nácvikom';
      return [c.id,{level,hasReflection,current,state,status}];
    }));
    const completed = [...states.values()].filter(item => item.level === 3).length;
    const reflectionDot = '<span class="ms-reflection-dot" aria-hidden="true"></span>';
    const groups = program.areas.map(a => {
      const skills = program.competencies.filter(c => c.areaId === a.id);
      if (!skills.length) return '';
      const meta = badgeArea(a), icon = badgeIcon(meta.icon), values = skills.map(c => states.get(c.id));
      const earned = values.filter(item => item.level === 3).length;
      const hasReflection = values.some(item => item.hasReflection);
      const confirmedLevels = values.reduce((total,item) => total + item.level,0);
      const state = earned === skills.length ? 'earned' : confirmedLevels > 0 ? 'started' : hasReflection ? 'reflected' : values.some(item => item.current) ? 'started' : 'empty';
      const progress = mapGoal ? 100 : Math.round(confirmedLevels / (skills.length * 3) * 10000) / 100;
      const ring = '<svg class="ms-emblem-ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle class="ms-emblem-ring-track" cx="50" cy="50" r="45" pathLength="100"></circle><circle class="ms-emblem-ring-progress" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="' + progress + ' 100"></circle></svg>';
      const skillBadges = skills.map(c => {
        const item = states.get(c.id);
        const status = mapGoal ? 'Náhľad cieľa · úroveň 3/3' : item.status;
        const reflectionLabel = !mapGoal && item.hasReflection && item.level > 0 ? ' · S reflexiou' : '';
        const skillImage = esc(imageURL(competencyPhoto(c).src));
        const visual = '<span class="ms-skill-photo" aria-hidden="true"><img src="' + skillImage + '" class="ms-skill-photo-base" alt="" loading="lazy" decoding="async"><img src="' + skillImage + '" class="ms-skill-photo-colour" alt="" loading="lazy" decoding="async"></span>';
        return '<li data-level="' + item.level + '" data-badge-state="' + item.state + '"><button type="button" class="map-skill-link ms-skill-badge" data-ms-action="skill" data-value="' + esc(c.id) + '"><span class="ms-skill-emblem" aria-hidden="true">' + visual + (!mapGoal && item.hasReflection ? reflectionDot : '') + '</span><span class="ms-skill-copy"><strong>' + esc(c.title) + '</strong><span class="ms-skill-status">' + esc(status + reflectionLabel) + '</span></span><span class="ms-skill-level" aria-hidden="true">' + [1,2,3].map(level => '<i data-filled="' + (mapGoal || item.level >= level) + '"></i>').join('') + '</span></button></li>';
      }).join('');
      return '<details class="map-group" name="martin-badge-areas" data-chapter="' + esc(a.id) + '" data-badge-state="' + state + '"><summary><span class="ms-area-emblem" aria-hidden="true">' + ring + icon + (!mapGoal && hasReflection ? reflectionDot : '') + '</span><span class="map-group-name">' + esc(meta.label) + '</span><span class="ms-area-status">' + (mapGoal ? skills.length + ' z ' + skills.length + ' v cieli' : earned + ' z ' + skills.length + ' získaných') + '</span><span class="ms-badge-explore" aria-hidden="true">Pozrieť zručnosti <span>↗</span></span><span class="map-caret" aria-hidden="true">⌄</span></summary>' + (meta.label === a.title ? '' : '<h3 class="ms-badge-area-heading">' + esc(a.title) + '</h3>') + '<ul class="ms-badge-skills">' + skillBadges + '</ul></details>';
    }).join('');
    return '<section class="skill-map ms-badge-map' + (mapGoal ? ' preview-map' : '') + '" aria-labelledby="map-title"><div class="map-switch" role="group" aria-label="Porovnať odznaky">' + button('map-mode','Moja práca dnes','now','map-mode','aria-pressed="' + !mapGoal + '"') + button('map-mode','Môj cieľ','goal','map-mode','aria-pressed="' + mapGoal + '"') + '</div><div class="map-heading"><div><h2 id="map-title">' + (mapGoal ? 'Moja budúca zbierka' : 'Moje odznaky') + '</h2><p>' + (mapGoal ? 'Ukážka Vašej budúcej zbierky. Získané výsledky sa tým nemenia.' : 'Objavujte svoje profesijné zručnosti. Každá oblasť ukrýva konkrétne úlohy a dosiahnuté výsledky.') + '</p></div><div class="map-count"><strong>' + (mapGoal ? program.competencies.length : completed) + '<span> / ' + program.competencies.length + '</span></strong><small>' + (mapGoal ? 'ukážka cieľa' : 'získaných odznakov') + '</small></div></div><div class="map-groups">' + groups + '</div><div class="ms-badge-legend"><span><i class="ms-legend-reflection" aria-hidden="true"></i>Vlastná reflexia</span><span><i class="ms-legend-level" aria-hidden="true"></i>Potvrdené úrovne nácviku</span><small>Získaný odznak = potvrdená úroveň 3.</small></div><p>' + linkButton('profile','Celý profil absolventa · ' + program.code + ' →','map-recorded') + '</p></section>';
  }
  function skillShelf() {
    const known = program.competencies.filter(c => maxLevel(c.id)), favourites = program.competencies.filter(c => model.favourites.includes(c.id));
    const list = (items,empty) => items.length ? items.map(c => button('skill',c.title + (maxLevel(c.id) ? ' · ' + maxLevel(c.id) + '/3' : ''),c.id,'button')).join(' ') : '<p>' + empty + '</p>';
    return '<section class="skill-shelf"><details><summary>Čo už dokážem · ' + known.length + '</summary><p>Úroveň s lokálnym záznamom posúdenia.</p>' + list(known,'Prvá zručnosť pribudne po posúdení vlastnej práce.') + '</details><details><summary>★ Moje obľúbené · ' + favourites.length + '</summary>' + list(favourites,'Otvorte zručnosť a zvoľte Pridať do obľúbených.') + '</details></section>';
  }
  function scenarioInvitation() {
    const scenarios = program.scenarios || [];
    const scenario = scenarios.find(s => !model.scenarios[s.id]?.saved) || scenarios[0];
    if (!scenario) return '';
    return '<section class="table-invite">' + photo(scenarioPhoto(scenario)) + '<div><span class="ticket-kicker">Nácvik pred praxou · ' + esc(program.title) + '</span><h2>' + esc(scenario.title) + '</h2></div>' + button('scenario',model.scenarios[scenario.id] ? 'Pokračovať v situácii →' : 'Vyskúšať situáciu →',scenario.id,'ticket-primary') + '</section>';
  }
  function passportIntro() {
    const current = resumePractice(), nextSkill = current && skill(current.competencyId);
    const known = program.competencies.filter(c => maxLevel(c.id)).length;
    return '<header class="menu-hero passport-cover"><div class="passport-identity"><span class="passport-kicker">Moje portfólio · Martin</span><h1>' + esc(currentName()) + '</h1><p class="passport-profession">' + esc(program.title) + ' <span>·</span> ' + esc(program.code) + (model.student.year ? ' · ' + esc(model.student.year) + '. ročník' : '') + '</p><p class="passport-goal">' + esc(program.goal || 'Krok za krokom k práci, ktorú viem predviesť a vysvetliť.') + '</p><p class="passport-target">V mojom lístku je ' + program.competencies.length + ' zručností na nácvik podľa profilu absolventa. Svoju prácu už viem doložiť pri ' + known + ' z nich.</p>' + linkButton('portfolio','Čo už môžem ukázať →','passport-link') + '</div><figure class="passport-photo">' + photo(programPhoto()) + '<figcaption>' + linkButton('career','Moja budúca práca →','future-link') + '</figcaption></figure></header><section class="next-shift"><div><span class="passport-kicker">' + esc(current ? dateLabel(current.day) + ' · ' + statusLabels[current.status] : 'Môj ďalší krok') + '</span><h2>' + esc(nextSkill ? nextSkill.title : 'Vyberiem si, čo si dnes vyskúšam.') + '</h2><p>' + esc(nextSkill ? tasksFor(nextSkill)[current.level - 1] : 'Vyberiem činnosť podľa zadania. Sprievodca mi ukáže úlohu, prípravu a ďalší krok.') + '</p></div>' + (current ? linkButton('day','Otvoriť moju zmenu →','button primary') : button('preparation-home','Vybrať dnešnú činnosť →','','button primary')) + '</section>' + scenarioInvitation() + (model.goal && skill(model.goal) ? '<section class="personal-goal"><div><span class="passport-kicker">Môj osobný cieľ</span><h2>' + esc(skill(model.goal).title) + '</h2></div><div class="personal-goal-actions">' + button('skill','Otvoriť cieľ',model.goal,'button') + button('clear-goal','Odstrániť cieľ','','text-link') + '</div></section>' : '');
  }
  function acceptsSkill(c) {
    if (menuFilter === 'confirmed') return maxLevel(c.id) > 0;
    if (menuFilter === 'professional' || menuFilter === 'key') return area(c.areaId)?.kind === menuFilter;
    return true;
  }
  function moduleOverview() {
    return '<div class="module-grid">' + program.areas.map(a => '<details><summary>' + esc(a.title) + '</summary><p>' + esc(a.intro || '') + '</p>' + ((a.subjects || []).length ? '<h3>Predmety uvedené v podklade</h3><ul>' + a.subjects.map(text => '<li>' + esc(text) + '</li>').join('') + '</ul>' : '') + ((a.verification || []).length ? '<h3>Overovanie uvedené v podklade</h3><ul>' + a.verification.map(text => '<li>' + esc(text) + '</li>').join('') + '</ul>' : '') + program.competencies.filter(c => c.areaId === a.id).map(c => button('skill',c.title + ' →',c.id,'text-link')).join(' ') + '</details>').join('') + '</div>';
  }
  function growthStats() {
    return window.MartinReflectionModel.summarize({program,topics:practiceTopics(),stories:model.guidedReflections,practices:model.practices});
  }
  function avatarFigure(fill) {
    const profession = program.id === '6445-h' ? 'chef' : program.id === '6444-h' ? 'waiter' : 'hotel';
    const image = '<img src="photos/reflection-characters.png?v=20261228-martin7" alt="" decoding="async">';
    return '<div class="ms-growth-figure" data-profession="' + profession + '" data-fill="' + Math.max(0,Math.min(6,fill)) + '" aria-hidden="true"><div class="ms-growth-base">' + image + '</div><div class="ms-growth-colour">' + image + '</div></div>';
  }
  function avatarGoalButton() {
    return '<button type="button" class="ms-avatar-goal-button" data-ms-action="avatar-goal" aria-haspopup="dialog" aria-controls="picker"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="4"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3"></path></svg><span>Môj cieľ</span></button>';
  }
  function growthPreview() {
    const stats = growthStats();
    return '<div class="ms-vivid-growth-preview">' + avatarFigure(stats.coveredTopics) + '<div class="ms-vivid-growth-caption"><strong>' + stats.coveredTopics + ' zo ' + stats.totalTopics + '</strong><small>oblastí s vlastnou reflexiou</small>' + avatarGoalButton() + '</div></div>';
  }
  function showAvatarGoal() {
    if (!guard(role === 'student') || !notRecording()) return;
    const stats = growthStats();
    openModal('avatar-goal','Môj cieľ','<section class="ms-avatar-goal"><div class="ms-avatar-goal-head"><span class="ey">' + esc(program.title) + '</span><p>Takto môže vyzerať Vaša postava. Každá nová skúsenosť jej pridáva farbu.</p></div><div class="ms-avatar-goal-grid"><section class="ms-avatar-goal-panel is-current"><h3>Teraz</h3>' + avatarFigure(stats.coveredTopics) + '<p><strong>' + stats.coveredTopics + ' zo ' + stats.totalTopics + ' oblastí</strong><span>Vlastné skúsenosti</span></p></section><section class="ms-avatar-goal-panel is-target"><h3>Môj cieľ</h3>' + avatarFigure(6) + '<p><strong>Postava v plných farbách</strong></p></section></div><p class="ms-avatar-goal-note">Postavu vyfarbujú dokončené reflexie k jednotlivým oblastiam. Praktické zručnosti posudzuje vyučujúci.</p><div class="ms-avatar-goal-actions">' + button('modal-close','Pokračovať','','button primary') + '</div></section>');
  }
  function practiceCompanion() {
    return '<aside class="ms-vivid-companion" aria-label="Môj pokrok"><span class="ey">Môj posun · ' + esc(program.title) + '</span>' + growthPreview() + '<h2>Každá skúsenosť sa počíta.</h2><p>Dokončené reflexie vyfarbujú Vašu postavu. K svojim skúsenostiam sa môžete kedykoľvek vrátiť.</p>' + linkButton('portfolio','Pozrieť môj pokrok →','text-link') + '</aside>';
  }
  function vividHero(heading,kicker,description,picture,caption) {
    return '<header class="ms-vivid-task-hero"><div class="ms-vivid-task-copy"><span class="ey">' + esc(kicker) + '</span><h1>' + esc(heading) + '</h1><p>' + esc(description || '') + '</p></div><figure>' + photo(picture) + '<figcaption>' + esc(caption || program.title) + '</figcaption></figure></header>';
  }
  function vividCard(kicker,heading,description,visual,action,extra = '') {
    return '<article class="ms-vivid-card ' + extra + '"><div class="ms-vivid-card-visual">' + visual + '</div><div class="ms-vivid-card-copy"><span class="ey">' + esc(kicker) + '</span><h2>' + esc(heading) + '</h2><p>' + esc(description) + '</p>' + action + '</div></article>';
  }

  function pocketIcon(name) {
    const paths = {
      book:'<path d="M12 5c-3-2-7-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-2-1-6-1-9 1Z"/><path d="M12 5v15M6 8h3M15 8h3M6 12h3M15 12h3"/>',
      calendar:'<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M7 3v4M17 3v4M3 10h18M7 14h2M12 14h2M7 17h2"/>',
      compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>',
      profile:'<path d="m3 8 9-4 9 4-9 4-9-4ZM6 10v6c4 3 8 3 12 0v-6M21 8v7"/>',
      speaker:'<path d="M11 4 5 9H2v6h3l6 5V4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.book) + '</svg>';
  }
  function pocketTools() {
    const tools = [
      ['dictionary','book','Slovník','Keď nerozumiem pojmu'],
      ['planner','calendar','Plánovač','Čo ma čaká na praxi'],
      ['career','compass','Kariérna mapa','Kam ma posúva môj odbor'],
      ['profile','profile','Môj odbor','Čo sa postupne naučím']
    ];
    return '<section class="ms-pocket-tools" aria-labelledby="ms-pocket-title"><header><h2 id="ms-pocket-title">Po ruke na praxi</h2><span>Malé pomôcky. Kedykoľvek ich potrebujete.</span></header><div class="ms-pocket-grid">' + tools.map(([page,icon,heading,description]) => '<button type="button" class="ms-pocket-tool" data-ms-action="go" data-value="' + page + '"><span class="ms-pocket-icon">' + pocketIcon(icon) + '</span><strong>' + heading + '</strong><small>' + description + '</small><span class="ms-pocket-arrow" aria-hidden="true">↗</span></button>').join('') + '</div></section>';
  }
  function practiceHelp() {
    return '<section class="ms-practice-help" aria-label="Malá pomoc na prax"><h2>Malá pomoc, keď treba</h2><details><summary>Ako sa z praxe stane moje portfólio?</summary><ol><li>Vyberte si úlohu a prejdite si prípravu.</li><li>Pri ukážke sledujte postup a dohodnuté kritériá. Potom zachyťte svoju prácu.</li><li>Dokončite krátku reflexiu. Hneď ju nájdete v portfóliu.</li><li>Výkon môžete pripraviť na posúdenie a získať spätnú väzbu.</li></ol><div class="actions">' + linkButton('day','Moja prax','button') + linkButton('portfolio','Moje portfólio','button') + '</div></details><details><summary>Kedy získam odznak?</summary><p>Vlastná reflexia zachytáva skúsenosť a postupne vyfarbuje postavu. Odznak zručnosti sa odomkne až pri potvrdení úrovne 3 v posúdení výkonu.</p><p class="ms-help-note">V tejto ukážke sa posúdenie ukladá v tomto prehliadači; nejde o školskú klasifikáciu.</p>' + linkButton('portfolio','Pozrieť moje odznaky →','text-link') + '</details><details><summary>Neviem, čo mám teraz otvoriť.</summary><p>Kámo Vás nasmeruje. Napíšte alebo povedzte napríklad „Idem na prax“, „Idem z praxe“ alebo „Otvor slovník“.</p>' + button('guide-open','Opýtať sa Káma','','button') + '</details></section>';
  }

  function pathPage() {
    const groups = program.areas.map(a => {
      const skills = program.competencies.filter(c => c.areaId === a.id && acceptsSkill(c));
      if (!skills.length) return '';
      return '<details class="chapter-tile" data-area="' + esc(a.id) + '"' + (skills.some(c => c.id === openSkillId) ? ' open' : '') + '><summary>' + photo(areaPhoto(a)) + '<span><strong>' + esc(a.title) + '</strong><small>Počet zručností · ' + skills.length + '</small></span></summary><section class="menu-section" data-chapter="' + esc(a.id) + '"><header class="menu-section-head">' + photo(areaPhoto(a),'menu-section-image') + '<h2>' + esc(a.title) + '</h2><small>' + skills.length + '</small></header>' + (a.intro ? '<p class="martin-area-intro">' + esc(a.intro) + '</p>' : '') + '<div class="menu-rows">' + skills.map(skillRow).join('') + '</div></section></details>';
    }).join('');
    const current = resumePractice(), currentSkill = current && skill(current.competencyId);
    const firstPicture = currentSkill ? competencyPhoto(currentSkill) : programPhoto();
    const scenarios = program.scenarios || [], freshScenarios = scenarios.filter(item => !model.scenarios[item.id]?.saved);
    const scenario = freshScenarios.find(item => scenarioPhoto(item).src !== firstPicture.src) || freshScenarios[0] || scenarios.find(item => scenarioPhoto(item).src !== firstPicture.src) || scenarios[0];
    const first = vividCard(current ? 'Pokračujeme · ' + statusLabels[current.status] : 'Vaša profesia v praxi',currentSkill ? currentSkill.title : 'Moja dnešná úloha',current ? 'Pokračujte tam, kde ste skončili.' : 'Vyberte činnosť podľa zadania.',photo(firstPicture),current ? button('resume-practice',current.status === 'pending' ? 'Pozrieť zápis' : 'Pokračovať',current.id,'button primary') : button('preparation-home','Vybrať úlohu','','button primary'));
    const second = scenario ? vividCard('Nanečisto. S istotou.',scenario.title,'Vyskúšajte si rozhodnutie z praxe.',photo(scenarioPhoto(scenario)),button('scenario','Vyskúšať situáciu',scenario.id,'button')) : '';
    const third = vividCard('Váš príbeh a pokrok','Takto rastiem.','Moje skúsenosti a reflexie na jednom mieste.',growthPreview(),linkButton('portfolio','Moje portfólio','button'),'is-growth');
    const home = '<section class="ms-vivid-home">' + (guide?.homeMarkup() || '<h1>Čo dnes spolu zvládneme?</h1>' + button('guide-open','Napísať alebo povedať pokyn','','button primary')) + '<div class="ms-vivid-showcase">' + first + second + third + '</div></section>';
    const library = '<div class="menu-page">' + skillShelf() + skillMap() + '<div class="menu-controls" id="martin-skills"><h2>Môj lístok zručností</h2><div class="menu-filters" role="group" aria-label="Zobraziť zručnosti">' + [['all','Všetko'],['professional','Odborné'],['key','Kľúčové'],['confirmed','Potvrdené']].map(([value,label]) => button('filter-skills',label,value,'choice','aria-pressed="' + (menuFilter === value) + '"')).join('') + '</div></div><div class="chapter-grid">' + (groups || '<p>Zatiaľ tu nie je zručnosť s lokálnym potvrdením.</p>') + '</div><details class="menu-detail-fold menu-program"><summary>Profil absolventa a oblasti prípravy</summary><p>' + esc(program.profile.intro || '') + '</p>' + moduleOverview() + linkButton('profile','Otvoriť celé pôvodné znenie a zdroje →','text-link') + '</details></div>';
    return home + '<section class="me-entry"><div><span class="ey">Odborné situácie · EN</span><h2>Angličtina v praxi.</h2><p>Rozhovor s hosťom, tímová spolupráca a dve samostatné spätné väzby.</p></div>' + linkButton('english','Otvoriť odbornú angličtinu','button primary') + '</section>' + pocketTools() + '<details class="ms-skill-library"' + (skillsLibraryOpen || openSkillId || menuFilter !== 'all' ? ' open' : '') + '><summary>Všetky moje zručnosti a profil odboru</summary>' + library + '</details>';

  }

  function findPreparationSkills(query) {
    const stop = new Set(['na','do','pri','som','idem','budem','chcem','prosim','potrebujem','najdi','robit','ukaz','mi']);
    const tokens = normalize(query).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(t => t.length > 1 && !stop.has(t)).map(t => t.replace(/(?:ami|och|om|ov|ia|ie|iu|ou|a|u|y|e|i)$/,''));
    if (!tokens.length) return [];
    return program.competencies.map(c => {
      const titleText = normalize(c.title), haystack = normalize([c.title,c.requirement,c.why,...(c.steps || [])].join(' '));
      const matches = tokens.filter(t => haystack.includes(t)).length;
      return {c,score:matches === tokens.length ? 1 + tokens.filter(t => titleText.includes(t)).length * 5 : 0};
    }).filter(row => row.score).sort((a,b) => b.score - a.score).map(row => row.c);
  }
  function preparationResults() {
    const topic = practiceTopics().find(t => t.id === preparationTopicId);
    if (!preparationSearch.trim() && !topic) return '<div class="ms-topic-grid">' + practiceTopics().map(t => '<button type="button" class="ms-topic-card" data-ms-action="prepare-topic" data-value="' + esc(t.id) + '">' + photo({src:t.photo,alt:t.photoAlt}) + '<span class="ey">' + t.competencyIds.length + ' možností</span><h2>' + esc(t.title) + '</h2><p>' + esc(t.description) + '</p><span class="ms-card-action">Vybrať činnosť</span></button>').join('') + '</div>';
    const skills = preparationSearch.trim() ? findPreparationSkills(preparationSearch).filter(c => !topic || topic.competencyIds.includes(c.id)) : topic.competencyIds.map(skill).filter(Boolean);
    const heading = preparationSearch.trim() ? (topic ? topic.title + ' · výsledky hľadania' : 'Úlohy podľa Vášho zadania') : topic.title;
    const hint = preparationSearch.trim() ? 'Vyberte úlohu, ktorá zodpovedá tomu, čo Vám zadali.' : topic.learnerPrompt;
    return '<div class="ms-topic-heading">' + button('preparation-home','Všetky činnosti','','text-link') + '<h2>' + esc(heading) + '</h2><p>' + esc(hint || '') + '</p></div><p id="ms-prep-result-count" class="meta" role="status">' + (skills.length ? 'Možnosti · ' + skills.length : 'Takúto úlohu sa nepodarilo nájsť.') + '</p>' + (skills.length ? '<div class="ms-task-grid">' + skills.map(c => '<button type="button" class="ms-task-card" data-ms-action="prepare-skill" data-value="' + esc(c.id) + '"><span class="ey">' + esc(topicForSkill(c.id)?.title || 'Úloha na praxi') + '</span><h3>' + esc(c.title) + '</h3><p>' + esc(c.why || tasksFor(c)[0]) + '</p><span class="ms-card-action">Pozrieť úlohu a prípravu</span></button>').join('') + '</div>' : '<div class="ms-help-card"><h3>Skúsime to jednoduchšie</h3><p>Použite jedno slovo zo zadania, napríklad „rezervácia“, „hygiena“ alebo „cena“. Môžete sa vrátiť aj k činnostiam.</p>' + button('preparation-home','Vybrať činnosť','','button primary') + '</div>');
  }
  function preparationHelpMarkup() {
    const scenario = (program.scenarios || [])[0];
    return '<details class="ms-inline-help" id="ms-prep-help"' + (preparationHelp ? ' open' : '') + '><summary>Neviem, čo si vybrať</summary><p>Spýtajte sa učiteľa alebo inštruktora: čo budem dnes robiť a čo mám na konci vedieť ukázať?</p><p>Potom vyberte zodpovedajúcu činnosť. Môžete aj napísať zadanie pomocníkovi.</p>' + button('guide-open','Pomôcť nájsť zadanie','','button') + (scenario ? '<details><summary>Najprv si chcem vyskúšať modelovú situáciu</summary><p>' + esc(scenario.title) + '</p>' + button('scenario','Otvoriť cvičnú situáciu',scenario.id,'button') + '</details>' : '') + '</details>';
  }
  function preparationPage() {
    const selected = skill(preparationSkillId), topic = topicForSkill(preparationSkillId);
    if (selected) {
      const existing = unfinishedForSkill(selected.id), level = existing?.level || Math.min(3,maxLevel(selected.id) + 1);
      return '<article class="ms-vivid-practice">' + vividHero(selected.title,'Vybraná úloha · ' + (topic?.title || program.title),tasksFor(selected)[level-1],competencyPhoto(selected),program.title) + '<div class="ms-vivid-workspace"><section class="ms-vivid-working"><span class="ey">Váš ďalší krok</span><h2>Máte túto úlohu zadanú?</h2><p>Pripravíme sa na ňu krok za krokom. Váš cieľ a postrehy zostanú pri tejto úlohe.</p><div class="ms-focus-actions">' + button('start-practice',existing ? (existing.status === 'pending' ? 'Prezrieť odovzdaný zápis' : 'Pokračovať v tejto úlohe') : 'Začať prípravu →',selected.id,'button primary','id="ms-start-confirm"') + button('prepare-topic','Vybrať inú úlohu',topic?.id || '','text-link') + '</div><details class="ms-task-details"><summary>Postup, pomôcky a kritériá</summary><ol>' + (selected.steps || []).map(line => '<li>' + esc(line) + '</li>').join('') + '</ol><p>' + esc(topic?.learnerPrompt || 'S vyučujúcim si potvrďte zadanie, pomôcky a bezpečný postup.') + '</p><p>' + esc(selected.evidence || '') + '</p><ul>' + checksFor(selected).map(line => '<li>' + esc(line) + '</li>').join('') + '</ul>' + sourceRefs(selected) + '</details>' + (existing ? '<p class="meta">Zápis z ' + esc(dateLabel(existing.day)) + ' · ' + esc(statusLabels[existing.status]) + '.</p>' : '') + '</section>' + practiceCompanion() + '</div></article>';
    }
    const current = resumePractice(), planned = model.calendar[dateStamp()];
    const contextCards = (current || planned) && !preparationTopicId && !preparationSearch.trim() ? '<details class="ms-task-details"><summary>' + (current ? 'Mám rozpracovanú úlohu' : 'Mám naplánovanú prax') + '</summary>' + (current ? '<p>' + esc(skill(current.competencyId).title) + '</p>' + button('resume-practice','Pokračovať v rozpracovanej úlohe',current.id,'button') : '<p>' + esc(planned.title) + '</p>' + button('plan-edit','Otvoriť môj plán',dateStamp(),'button')) + '</details>' : '';

    return '<header class="ms-start-header"><span class="ey">Začiatok praxe · ' + esc(program.title) + '</span><h1>' + (preparationTopicId ? 'Vyberte jednu úlohu' : 'Čo budete dnes robiť?') + '</h1><p>' + (preparationTopicId ? 'Otvorte úlohu podľa zadania. Uvidíte postup aj to, čo si pripraviť.' : 'Vyberte činnosť, ktorú máte zadanú. Potom Vám ukážem úlohy a pomôžem s prípravou.') + '</p></header>' + contextCards + '<div class="ms-start-tools"><label for="martin-prepare-search">' + (preparationTopicId ? 'Vyhľadať úlohu v tejto činnosti' : 'Poznáte slovo zo zadania?') + '</label><input id="martin-prepare-search" type="search" maxlength="160" placeholder="Napríklad rezervácia, hygiena alebo cena" aria-controls="ms-prep-results" value="' + esc(preparationSearch) + '"></div><section id="ms-prep-results" aria-label="Činnosti a úlohy na výber">' + preparationResults() + '</section>' + preparationHelpMarkup();
  }
  function journeyPage() {
    const p = journeyPractice(), labels = {preparation:'Príprava pred praxou',practice:'Zápis počas praxe',reflection:'Čo si z praxe odnášam',review:'Posúdenie a portfólio'};
    const descriptions = {
      preparation:'Potvrdíte si zadanie a bezpečný postup. Jednou vetou si zapíšete, čo chcete zvládnuť.',
      practice:'Zachytíte, čo ste skutočne robili. Môžete pridať vlastný postreh, fotografiu alebo hlasový záznam.',
      reflection:'Po práci sa vrátite k cieľu. Zapíšete, čo sa podarilo, čo chcete zlepšiť a čo skúsite nabudúce.',
      review:'Dokončený zápis pripravíte na posúdenie. Po lokálnom potvrdení nájdete doklad práce v portfóliu.'
    };
    let saved = '';
    if (p && journeyStage === 'preparation' && (p.preparation.note || p.preparation.audio || p.preparation.checks.some(Boolean))) saved = '<h3>Vaša uložená príprava</h3><p>' + esc(p.preparation.note || (p.preparation.audio ? 'Cieľ je zachytený hlasom.' : 'Vlastný cieľ ešte nie je zapísaný.')) + '</p><ul>' + ['Poznám cieľ a zadanie.','Prešiel/prešla som si bezpečný postup.','Mám pomôcky a viem si vypýtať pomoc.'].map((s,i) => '<li>' + (p.preparation.checks[i] ? '✓ ' : '○ ') + esc(s) + '</li>').join('') + '</ul>' + mediaMarkup({audio:p.preparation.audio});
    if (p && journeyStage === 'practice' && (p.work.note || p.work.audio || p.work.photo)) saved = '<h3>Váš zápis z práce</h3><p>' + esc(p.work.note || 'Priebeh práce je zachytený priloženým dokladom.') + '</p>' + mediaMarkup(p.work);
    if (p && journeyStage === 'reflection' && (p.reflection.success || p.reflection.next || p.reflection.audio)) saved = '<h3>Vaša reflexia</h3><p>' + esc(p.reflection.success) + '</p><p>' + esc(p.reflection.next) + '</p>' + mediaMarkup({audio:p.reflection.audio});
    if (p && journeyStage === 'review' && p.reviews.length) saved = reviewRead(p);
    return '<header class="ms-start-header"><span class="ey">Mapa praxe · prehľad kroku</span><h1>' + esc(labels[journeyStage]) + '</h1><p>' + esc(descriptions[journeyStage]) + '</p></header><div class="ms-context-cards"><section class="ms-help-card"><h2>' + (saved ? 'Čo už máte uložené' : 'Čo tu bude nasledovať') + '</h2>' + (saved || '<p>Tento krok zatiaľ nemá vlastný zápis. Aplikácia Vás k nemu privedie po dokončení predchádzajúcich krokov.</p>') + '</section><section class="ms-help-card"><span class="ey">Váš ďalší krok</span><h2>' + esc(p ? statusLabels[p.status] : 'Vybrať dnešnú úlohu') + '</h2><p>' + esc(nextPracticeHint(p).text) + '</p>' + button(p ? 'journey-current' : 'preparation-home',p ? (p.status === 'approved' ? 'Pozrieť portfólio' : p.status === 'pending' ? 'Prezrieť odovzdaný zápis' : 'Pokračovať v rozpracovanom kroku') : 'Vybrať činnosť','','button primary') + (p ? button('preparation-home','Pripraviť ďalšiu úlohu','','text-link') : '') + '</section></div>';
  }

  function openAfterPracticeReflection() {
    if (role !== 'student' || !notRecording()) return false;
    const today = dateStamp(), opened = view === 'reflectionStudio' ? model.guidedReflections[reflectionStoryId] : null;
    if (opened?.day === today) { reflectionStudio.openExisting(opened.id); return true; }
    const eligible = model.practices.filter(p => p.day === today && (['reflection','returned'].includes(p.status) || p.status === 'practice' && !!(p.work.note.trim() || p.work.audio || p.work.photo)));
    const explicit = ['day','journey'].includes(view) ? eligible.find(p => p.id === (view === 'journey' ? journeyRecordId : selectedPracticeId)) : null;
    const target = explicit || eligible.slice().sort((a,b) => String(b.updatedAt || b.id).localeCompare(String(a.updatedAt || a.id)))[0];
    if (target) { selectedPracticeId = target.id; reflectionStudio.open(target.day,target.id); return true; }
    const id = 'day:' + today, existing = !!model.guidedReflections[id];
    reflectionStudio.open(today);
    if (!existing && model.guidedReflections[id]) { model.guidedReflections[id].sourceType = 'practice'; persist(true); render(); }
    return true;
  }

  function runGuideAction(action) {
    if (!notRecording()) return false;
    if (role !== 'student') { tell('Sprievodca je dostupný v pohľade žiaka.'); return false; }
    const id = action.targetId;
    if (action.intent === 'reflection') return openAfterPracticeReflection();
    if (action.intent === 'program') { if (!programById(id)) return false; if (id === program.id) go('path'); else switchProgram(id); return true; }
    if (action.intent === 'skill') {
      if (id) { if (!skill(id)) return false; openPreparation('',id); }
      else openPreparation();
      return true;
    }
    if (action.intent === 'scenario') { if (!(program.scenarios || []).some(s => s.id === id)) return false; scenarioId = id; go('scenario'); return true; }
    if (action.intent === 'profile' && id === 'student') { editProfile(); return true; }
    if (action.intent === 'day' || action.intent === 'preparation') {
      const current = resumePractice();
      if (!current || action.intent === 'preparation' && (['reflection','returned','pending'].includes(current.status) || guidedComplete(current))) openPreparation();
      else {
        selectedPracticeId = current.id;
        if (action.intent === 'day' || current.status === 'preparation') go('day');
        else { journeyStage = 'preparation'; journeyRecordId = current.id; go('journey'); }
      }
      return true;
    }
    if (['path','journal','planner','portfolio','career','dictionary','profile'].includes(action.intent)) {
      if (action.intent === 'dictionary') { dictionaryFilter = String(action.searchTerm || '').slice(0,200); dictionaryKind = 'all'; }
      go(action.intent);
      if (action.intent === 'dictionary' && dictionaryFilter) {
        const exact = [...root.querySelectorAll('.field-terms > details')].find(el => normalize(el.querySelector('summary')?.textContent).trim() === normalize(dictionaryFilter).trim());
        if (exact) { exact.open = true; exact.querySelector('summary')?.focus({preventScroll:true}); exact.scrollIntoView({block:'center'}); }
      }
      return true;
    }
    return false;
  }

  function mediaMarkup(note) {
    if (!note) return '';
    return (note.photo ? '<figure class="sample-evidence"><img class="evidence-img" src="' + esc(note.photo) + '" alt="Vlastný doklad práce"><figcaption>' + esc(note.evidenceLabel || 'Vlastný doklad práce') + '</figcaption></figure>' : '') + (note.audio ? '<audio controls preload="none" src="' + esc(note.audio) + '">Váš prehliadač nepodporuje prehrávanie zvuku.</audio>' : '');
  }
  function recordingControls(section, note) {
    const on = recording?.section === section, pending = recordingRequest && recordingSection === section;
    return '<div class="media-buttons">' + button(on ? 'record-stop' : 'record-start',on ? 'Zastaviť a uložiť hlas' : pending ? 'Čakám na mikrofón…' : 'Nahrať hlas · najviac 30 s',section,'button small',(recording && !on || recordingRequest) ? 'disabled' : '') + (pending ? button('record-cancel-request','Zrušiť čakanie','','text-link') : '') + (note.audio ? button('audio-remove','Odobrať nahrávku',section,'text-link') : '') + '</div>' + mediaMarkup({audio:note.audio});
  }
  function noteRead(practice) {
    const pieces = [
      ['Príprava',practice.preparation.note,practice.preparation],
      ['Priebeh práce',practice.work.note,practice.work],
      ['Čo sa podarilo',practice.reflection.success,practice.reflection],
      ['Čo zmením',practice.reflection.improve,null],
      ['Môj ďalší krok',practice.reflection.next,null]
    ];
    const own = pieces.filter(([,text,media]) => text || media?.audio || media?.photo).map(([label,text,media]) => '<div class="entry"><div class="entry-label">' + esc(label) + '</div>' + (text ? '<p>' + esc(text) + '</p>' : '') + mediaMarkup(media) + '</div>').join('');
    const guided = model.guidedReflections['practice:' + practice.id];
    return own + (guided && reflectionStudio ? reflectionStudio.storyRead(guided) : '') || '<p>Prvý vlastný zápis ešte len pribudne.</p>';
  }
  function reviewRead(practice) {
    return practice.reviews.map(review => '<div class="entry review"><b>' + (review.result === 'approved' ? 'Lokálne potvrdenie' : 'Vrátené na doplnenie') + '</b><p>' + esc(review.comment) + '</p><small>' + esc(review.reviewer) + ' · ' + esc(dateLabel(review.date)) + ' · ukážka postupu bez overenia identity</small></div>').join('');
  }
  function writingHelp(section) {
    const prompts = {
      preparation:['Stačí jedna konkrétna veta o dnešnej úlohe.','Dnes sa naučím…','Pri postupe si skontrolujem…','Ak si nebudem istý/istá, požiadam o pomoc…'],
      work:['Zachyťte skutočný priebeh práce. Stačí krátky postreh.','Mojou úlohou bolo…','Postupoval/a som takto…','Overil/a som si… / Pomoc som potreboval/a pri…'],
      reflection:['Vráťte sa k svojmu cieľu. Pomenujte výsledok a jeden ďalší krok.','Podarilo sa mi… Viem to ukázať na…','Ešte si potrebujem precvičiť…','Nabudúce skúsim konkrétne…']
    };
    const [intro,...lines] = prompts[section];
    return '<details class="ms-inline-help ms-writing-help"><summary>Neviete, ako začať zápis?</summary><p>' + esc(intro) + '</p><ul>' + lines.map(line => '<li>' + esc(line) + '</li>').join('') + '</ul><p>Doplňte vlastnú skúsenosť. Nemusíte písať dlhý text.</p></details>';
  }
  function preparationStepFor(p) {
    if (!preparationSteps.has(p.id)) {
      const first = p.preparation.checks.findIndex(value => !value);
      preparationSteps.set(p.id,first < 0 ? 3 : first);
    }
    return preparationSteps.get(p.id);
  }
  function preparationStepMove(direction) {
    const p = activePractice();
    if (!guard(stageEditable(p) && p.status === 'preparation') || !notRecording()) return;
    const step = preparationStepFor(p);
    if (direction === 'next' && step < 3 && !guard(p.preparation.checks[step],'Najprv si tento bod overte a potvrďte ho. Ak neviete, požiadajte učiteľa alebo inštruktora o pomoc.')) return;
    if (direction === 'next' && step === 3) { practiceStage('practice'); return; }
    preparationSteps.set(p.id,Math.max(0,Math.min(3,step + (direction === 'next' ? 1 : -1))));
    render(); const target = document.querySelector('#ms-prep-question'); target?.focus({preventScroll:true}); target?.scrollIntoView({block:'center'});
  }
  function stopTaskReading() {
    if (!taskSpeech) return;
    taskSpeech.onend = taskSpeech.onerror = null;
    taskSpeech = null;
    window.speechSynthesis?.cancel();
    root.querySelectorAll('[data-ms-action="read-task"]').forEach(el => { el.setAttribute('aria-pressed','false'); el.textContent = 'Vypočuť zadanie'; });
  }
  function readTask(id, control) {
    if (!notRecording()) return;
    if (taskSpeech) { stopTaskReading(); return; }
    const p = model.practices.find(item => item.id === id), c = p && skill(p.competencyId);
    if (!c || !window.speechSynthesis || !window.SpeechSynthesisUtterance) { tell('Hlasové čítanie nie je dostupné. Zadanie zostáva napísané na obrazovke.'); return; }
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance([c.title,tasksFor(c)[p.level-1],'Postup.',...(c.steps || []),'Čo pri nácviku sledujeme.',...checksFor(c)].join(' '));
    speech.lang = 'sk-SK'; speech.rate = .92;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => /^sk(?:-|_)/i.test(v.lang) && v.localService) || voices.find(v => /^sk(?:-|_)/i.test(v.lang));
    if (voice) speech.voice = voice;
    const finish = () => { if (taskSpeech !== speech) return; taskSpeech = null; if (control?.isConnected) { control.setAttribute('aria-pressed','false'); control.textContent = 'Vypočuť zadanie'; } };
    speech.onend = finish;
    speech.onerror = event => { finish(); if (!['canceled','interrupted'].includes(event.error)) tell('Hlasové čítanie nie je teraz dostupné. Zadanie zostáva napísané na obrazovke.'); };
    taskSpeech = speech;
    control.setAttribute('aria-pressed','true'); control.textContent = 'Zastaviť čítanie';
    try { window.speechSynthesis.speak(speech); } catch { finish(); tell('Hlasové čítanie nie je teraz dostupné. Zadanie zostáva napísané na obrazovke.'); }
  }
  function taskDetails(p) {
    const c = skill(p.competencyId);
    return '<details class="ms-task-details"><summary>Zadanie, postup a kritériá</summary><div class="ms-task-details-body">' + (window.speechSynthesis && window.SpeechSynthesisUtterance ? '<div class="ms-read-task"><span aria-hidden="true">' + pocketIcon('speaker') + '</span>' + button('read-task','Vypočuť zadanie',p.id,'text-link','aria-pressed="false"') + '</div>' : '') + '<p>' + esc(tasksFor(c)[p.level-1]) + '</p><h3>Ako postupovať</h3><ol>' + (c.steps || []).map(line => '<li>' + esc(line) + '</li>').join('') + '</ol><h3>Čo pri nácviku sledujeme</h3><ul>' + checksFor(c).map(line => '<li>' + esc(line) + '</li>').join('') + '</ul><p>' + esc(c.evidence || '') + '</p><small>Úroveň nácviku ' + p.level + '/3 · ' + esc(dateLabel(p.day)) + '</small>' + sourceRefs(c) + '</div></details>';
  }
  function practiceForm(p) {
    const editable = stageEditable(p), disabled = editable ? '' : ' disabled';
    if (['pending','approved'].includes(p.status)) return '<div class="ms-work-flow"><h2>' + (p.status === 'pending' ? 'Zápis je pripravený na posúdenie.' : 'Doklad práce je v portfóliu.') + '</h2><p>' + (p.status === 'pending' ? 'Teraz si môžete pozrieť svoj zápis. Posúdenie výkonu je ďalší krok.' : 'K výsledku máte aj spätnú väzbu.') + '</p><div class="ms-focus-actions">' + linkButton('portfolio','Moje portfólio','button primary') + '</div><details class="ms-task-details"><summary>Pozrieť celý záznam a spätnú väzbu</summary>' + noteRead(p) + reviewRead(p) + '</details>' + (p.status === 'pending' ? '<details class="ms-task-details"><summary>Ukážka posúdenia pedagógom</summary><p>Ide o lokálnu ukážku bez overenia identity a bez odoslania škole.</p>' + button('role-teacher','Otvoriť ukážku pedagóga',p.id,'button') + '</details>' : '') + '</div>';
    if (p.status === 'preparation') {
      const step = preparationStepFor(p);
      const questions = ['Poznáte dnešné zadanie?','Poznáte bezpečný postup?','Máte pripravené pomôcky?','Čo chcete dnes zvládnuť?'];
      const hints = [tasksFor(skill(p.competencyId))[p.level-1],'Prejdite si postup s učiteľom alebo inštruktorom. Ak niečomu nerozumiete, spýtajte sa.','Overte si pomôcky aj to, koho požiadate o pomoc.','Stačí jedna konkrétna veta o Vašom dnešnom cieli.'];
      const labels = ['Poznám cieľ a rozumiem svojmu zadaniu.','S pedagógom som si prešiel/prešla bezpečný postup.','Mám pomôcky a viem, kedy si vypýtať pomoc.'];
      const activeAudio = mediaPanels.has(p.id + ':preparation') || (recording?.section === 'preparation') || (recordingRequest && recordingSection === 'preparation');
      const field = step < 3 ? '<label class="check"><input type="checkbox" data-ms-precheck="' + step + '"' + (p.preparation.checks[step] ? ' checked' : '') + disabled + '> ' + esc(labels[step]) + '</label>' : '<label class="ms-focus-label">Môj dnešný cieľ<textarea data-ms-note="preparation.note" maxlength="6000" placeholder="Dnes chcem zvládnuť…"' + disabled + '>' + esc(p.preparation.note) + '</textarea></label><details class="ms-work-evidence" data-ms-media-panel="preparation"' + (activeAudio ? ' open' : '') + '><summary>' + (p.preparation.audio ? 'Môj cieľ mám aj nahraný' : 'Radšej odpoviem hlasom') + '</summary>' + recordingControls('preparation',p.preparation) + '</details>';
      return '<section class="ms-preparation-flow"><div class="ms-focus-step"><span>Príprava · krok ' + (step+1) + ' zo 4</span><progress max="4" value="' + step + '" aria-label="Priebeh prípravy"></progress></div><h2 id="ms-prep-question" tabindex="-1">' + questions[step] + '</h2><p>' + esc(hints[step]) + '</p>' + field + '<div class="ms-focus-actions">' + (step ? button('prep-back','Späť','','text-link') : '') + (step === 3 ? button('practice-next','Začať prax →','practice','button primary',disabled) : button('prep-next','Pokračovať →','','button primary',disabled)) + '</div>' + (step < 3 ? '<details class="ms-inline-help"><summary>Tento bod si ešte neviem potvrdiť</summary><p>Je v poriadku zastaviť sa. Požiadajte učiteľa alebo inštruktora o vysvetlenie, ukážku alebo potrebné pomôcky. Potom sa vráťte k tomuto bodu.</p></details>' : writingHelp('preparation')) + '</section>';
    }
    if (p.status === 'practice') {
      const activeAudio = mediaPanels.has(p.id + ':work') || (recording?.section === 'work') || (recordingRequest && recordingSection === 'work') || mediaBusy;
      return '<section class="ms-work-flow"><h2>Čo ste pri práci urobili alebo zistili?</h2><p>Stačí krátky postreh. Zápis môžete počas práce dopĺňať.</p><label class="ms-focus-label">Môj postreh<textarea data-ms-note="work.note" maxlength="6000" placeholder="Robím… Všimol/všimla som si…"' + disabled + '>' + esc(p.work.note) + '</textarea></label><details class="ms-work-evidence" data-ms-media-panel="work"' + (activeAudio ? ' open' : '') + '><summary>' + ((p.work.audio || p.work.photo) ? 'Moje nahrávky a fotografie' : 'Pridať hlas alebo fotografiu') + '</summary>' + recordingControls('work',p.work) + '<label class="file-pick">Pripojiť fotografiu vlastnej práce<input type="file" data-ms-photo accept="image/jpeg,image/png,image/webp"' + disabled + '></label><small>Fotografujte vlastnú prácu bez osobných údajov hostí.</small>' + mediaMarkup({photo:p.work.photo,evidenceLabel:p.work.evidenceLabel}) + (p.work.photo ? button('photo-remove','Odobrať fotografiu','','text-link') : '') + '<label>Čo doklad ukazuje<input type="text" data-ms-note="work.evidenceLabel" maxlength="300" value="' + esc(p.work.evidenceLabel) + '"' + disabled + '></label></details><div class="ms-focus-actions">' + button('practice-next','Mám hotovo · prejsť k reflexii →','reflection','button primary',disabled) + '</div>' + writingHelp('work') + '<details class="ms-task-details"><summary>Môj cieľ a príprava</summary><p>' + esc(p.preparation.note) + '</p>' + mediaMarkup({audio:p.preparation.audio}) + button('practice-stage','Doplniť prípravu','preparation','text-link') + '</details></section>';
    }
    const guided = model.guidedReflections['practice:' + p.id], done = guidedComplete(p) || legacyReflected(p);
    return '<section class="ms-work-flow">' + (p.status === 'returned' ? '<div class="ms-focus-feedback"><h2>Čo treba doplniť</h2>' + reviewRead(p) + '</div>' : '') + '<h2>' + (done ? 'Reflexiu už máte zachytenú.' : 'Čo si vezmete z dnešnej praxe?') + '</h2><p>' + (done ? 'Môžete si ju prečítať a pripraviť výkon na posúdenie.' : 'Prejdeme päť krátkych otázok. Odpovedať môžete hlasom, písomne alebo výberom.') + '</p><div class="ms-focus-actions">' + (done ? button('practice-submit','Pripraviť výkon na posúdenie →','','button primary',disabled) + button('practice-reflection','Pozrieť alebo upraviť reflexiu',p.id,'text-link',disabled) : button('practice-reflection',guided ? 'Pokračovať v reflexii →' : 'Začať reflexiu →',p.id,'button primary',disabled)) + '</div><details class="ms-task-details"><summary>Pozrieť doterajšie zápisy</summary>' + noteRead(p) + button('practice-stage','Doplniť priebeh práce','practice','text-link') + '</details></section>';
  }
  function dayPage() {
    const p = activePractice();
    if (!p) return preparationPage();
    const c = skill(p.competencyId);
    const others = model.practices.filter(item => item.id !== p.id);
    return '<article class="ms-vivid-practice">' + vividHero(c.title,statusLabels[p.status] + ' · ' + program.title,p.status === 'preparation' ? 'Najprv si overíme zadanie. Potom príde Váš vlastný cieľ.' : p.status === 'practice' ? 'Zachyťte svoj postreh z práce. Po dokončení spolu prejdeme reflexiu.' : 'Vaša skúsenosť patrí k tomu, čo už viete o svojej práci povedať.',competencyPhoto(c),program.title) + '<div class="ms-vivid-workspace"><section class="ms-vivid-working" id="martin-practice" tabindex="-1">' + practiceForm(p) + taskDetails(p) + (others.length ? '<details class="ms-task-details"><summary>Moje ostatné zápisy · ' + others.length + '</summary>' + [...others].reverse().map(item => button('open-practice',dateLabel(item.day) + ' · ' + skill(item.competencyId).title + ' · ' + statusLabels[item.status],item.id,'button')).join(' ') + '</details>' : '') + '</section>' + practiceCompanion() + '</div></article>';
  }
  function scenarioPage() {
    const scenario = (program.scenarios || []).find(s => s.id === scenarioId);
    if (!scenario) return pathPage();
    const result = model.scenarios[scenario.id], picked = result?.choice, choice = Number.isInteger(picked) ? scenario.choices[picked] : null;
    return linkButton('path','← Späť k mojej ceste','back') + '<div class="exercise-title"><span class="shift-kicker">Nácvik situácie · aplikačná aktivita</span><h1>' + esc(scenario.title) + '</h1></div><div class="exercise-layout martin-scenario"><figure>' + photo(scenarioPhoto(scenario)) + '<figcaption class="exercise-skill"><span class="ey">' + esc(program.code) + '</span><b>' + esc(scenario.photoCaption || scenario.title) + '</b></figcaption></figure><section><p class="scenario">' + esc(scenario.context) + '</p><h2>' + esc(scenario.prompt) + '</h2><div class="exercise-choices">' + (scenario.choices || []).map((answer,i) => '<button type="button" class="exercise-choice" data-answer-state="' + (picked === i ? (answer.correct ? 'right' : 'retry') : 'neutral') + '" data-ms-action="scenario-choice" data-value="' + i + '" aria-pressed="' + (picked === i) + '"><span aria-hidden="true">' + String.fromCharCode(65 + i) + '</span>' + esc(answer.label) + '</button>').join('') + '</div>' + (choice ? '<div class="answer-reply ' + (choice.correct ? 'right' : 'retry') + '" role="status"><b>' + (choice.correct ? 'Správny postup' : 'Tento postup treba upraviť') + '</b><p>' + esc(choice.feedback) + '</p></div><label>Čo si z toho vezmem na prax<textarea data-ms-scenario-note maxlength="3000">' + esc(result.note || '') + '</textarea></label>' + button('scenario-save','Uložiť nácvik do denníka','','button primary') : '') + '<details><summary>Súvisiace výsledky</summary>' + (scenario.competencyIds || []).filter(id => skill(id)).map(id => button('skill',skill(id).title + ' →',id,'text-link')).join(' ') + '<p>Vyriešenie situácie samo osebe nepotvrdzuje praktickú úroveň.</p></details></section></div>';
  }

  function plannerPage() {
    const upcoming = Object.keys(model.calendar).filter(d => d >= dateStamp()).sort(), next = upcoming[0];
    const months = Array.from({length:12},(_,i) => {
      const first = new Date(planYear,8 + i,1,12), days = new Date(planYear,9 + i,0,12).getDate(), start = (first.getDay() + 6) % 7;
      const label = first.toLocaleDateString('sk-SK',{month:'long',year:'numeric'}), monthPrefix = dateStamp(first).slice(0,7);
      return '<details class="cal-month"' + (dateStamp().startsWith(monthPrefix) ? ' open' : '') + '><summary>' + esc(label) + '</summary><div class="cal-grid">' + ['Po','Ut','St','Št','Pi','So','Ne'].map(day => '<small>' + day + '</small>').join('') + '<i></i>'.repeat(start) + Array.from({length:days},(_,n) => {
        const day = dateStamp(new Date(planYear,8 + i,n + 1,12)), entry = model.calendar[day];
        return '<button type="button" data-ms-action="plan-edit" data-value="' + day + '"' + (entry ? ' class="booked" draggable="true" data-ms-drag-day="' + day + '"' : '') + ' aria-label="' + esc(dateLabel(day) + (entry ? ' · ' + entry.title : ' · pridať prax')) + '">' + (n + 1) + (entry ? '<span>' + esc(entry.title) + '</span>' : '') + '</button>';
      }).join('') + '</div></details>';
    }).join('');
    return '<section class="shift-spot"><div><small>' + esc(currentName()) + ' · Plánovač praxe</small><h1>Moja ďalšia zmena</h1><h2>' + esc(next ? dateLabel(next) + ' · ' + model.calendar[next].title : 'Zatiaľ bez termínu') + '</h2>' + button('plan-edit',next ? 'Otvoriť najbližšiu prax' : 'Pridať prax',next || dateStamp(),'button primary') + ' ' + linkButton('dictionary','Slovník na prax','button') + '</div>' + photo(programPhoto()) + '</section><div class="shift-ribbon">' + upcoming.slice(1,4).map(day => button('plan-edit',dateLabel(day) + ' · ' + model.calendar[day].title,day,'button')).join('') + '</div><details class="season-plan"><summary>Celý školský rok · plánovať alebo upraviť prax</summary><label>Školský rok <select id="martin-plan-year">' + Array.from(new Set([planYear - 1,planYear,planYear + 1,...Object.keys(model.calendar).map(schoolYear)])).sort().map(year => '<option value="' + year + '"' + (year === planYear ? ' selected' : '') + '>' + year + ' / ' + (year + 1) + '</option>').join('') + '</select></label><p>Vyberte mesiac a deň. Kalendár začína prázdny; termíny zadávate podľa vlastného rozvrhu praxe. Zmenu termínu upravíte v otvorenom zápise alebo potiahnutím na voľný deň.</p><div class="cal-year">' + months + '</div></details>' + skillShelf();
  }
  function journalEntries() {
    const days = new Map();
    const add = (day,item) => { if (!days.has(day)) days.set(day,[]); days.get(day).push(item); };
    for (const p of model.practices) {
      const c = skill(p.competencyId);
      add(p.day,{title:c.title,body:'<p class="meta">Úroveň ' + p.level + '/3 · ' + esc(statusLabels[p.status]) + '</p>' + noteRead(p) + reviewRead(p) + button('open-practice','Otvoriť záznam',p.id,'text-link'),reflected:!!(p.reflection.success || p.reflection.audio || guidedComplete(p))});
    }
    for (const [day,e] of Object.entries(model.calendar)) add(day,{title:e.title,body:'<p>' + esc([e.place,e.note].filter(Boolean).join(' · ')) + '</p>' + (e.competencyId && skill(e.competencyId) ? '<p>' + esc(skill(e.competencyId).title) + '</p>' : '') + button('plan-edit','Upraviť plán praxe',day,'text-link'),reflected:false});
    for (const [id,result] of Object.entries(model.scenarios)) {
      const s = (program.scenarios || []).find(s => s.id === id);
      if (s) for (const attempt of result.attempts || []) add(attempt.day,{title:'Nácvik · ' + s.title,body:'<p>' + esc(s.choices[attempt.choice]?.label || '') + '</p><p>' + esc(attempt.note || '') + '</p><small>Uložený pokus · nácvik situácie bez potvrdenia praktickej úrovne.</small>',reflected:!!attempt.note});
    }
    for (const [day,note] of Object.entries(model.dailyReflections)) if (note.trim()) add(day,{title:'Moja denná reflexia',body:'<p>' + esc(note) + '</p>',reflected:true});
    for (const story of Object.values(model.guidedReflections)) if (!story.practiceId) add(story.day,{title:(story.status === 'complete' ? 'Dokončená reflexia' : 'Rozpracovaná reflexia') + (story.competencyId ? ' · ' + skill(story.competencyId).title : ''),body:reflectionStudio.storyRead(story),reflected:story.status === 'complete'});
    return days;
  }
  function journalPage() {
    const days = journalEntries();
    const cards = [...days.entries()].sort(([a],[b]) => b.localeCompare(a)).map(([day,entries]) => '<details class="journal-day" data-date="' + day + '" data-reflected="' + entries.some(e => e.reflected) + '"><summary><span><strong>' + esc(dateLabel(day)) + '</strong><span>' + esc(entries.map(e => e.title).join(' · ')) + '</span></span></summary>' + entries.map(e => '<article><h3>' + esc(e.title) + '</h3>' + e.body + '</article>').join('') + button('day-reflection','Moja denná reflexia',day,'button') + '</details>').join('');
    return '<section class="ms-journal-focus ms-vivid-journal">' + vividHero('Môj denník','Moja práca · ' + program.title,'Vaše postrehy, skúsenosti a reflexie. Všetko, k čomu sa oplatí vrátiť.',programPhoto(),program.title) + '<div class="ms-focus-actions">' + button('reflection-today','Zachytiť dnešný posun','','button primary') + '</div><details class="ms-task-details"' + (diaryFilter || diaryOnlyReflection ? ' open' : '') + '><summary>Vyhľadať zápis v denníku</summary><div class="diary-tools"><label>Nájsť v denníku<input type="search" id="martin-diary-find" placeholder="Dátum, zručnosť alebo slovo" value="' + esc(diaryFilter) + '"></label><label><input type="checkbox" id="martin-diary-reflected"' + (diaryOnlyReflection ? ' checked' : '') + '> Iba dni s reflexiou</label><span id="martin-diary-count" role="status"></span></div></details><section class="journal-days"><h2>Moje dni · ' + days.size + '</h2>' + (cards || '<p>Prvý zápis si môžete vytvoriť tlačidlom vyššie.</p>') + '<p id="martin-diary-empty" hidden>Tomuto vyhľadávaniu nezodpovedá žiadny deň.</p></section><details class="ms-task-details no-print"><summary>Tlač a záloha denníka</summary><div class="actions">' + button('print','Tlač / uložiť PDF','','button') + button('export','Stiahnuť zálohu','','button') + '</div></details></section>';

  }
  function portfolioPage() {
    const records = approved(portfolioFilter || undefined).slice().reverse();
    return '<div class="my-portfolio"><header class="evidence-title"><span class="passport-kicker">Moje portfólio</span><h1>' + esc(currentName()) + '</h1><p>' + esc(program.code + ' · ' + program.title) + '</p></header>' + reflectionStudio.portfolioMarkup(skillMap()) + '<section class="market-value"><div><span class="passport-kicker">Moje posúdené výkony</span><h2>Práca a spätná väzba pedagóga</h2><p>Každý doklad spája výsledok z profilu absolventa, vlastný zápis a lokálne posúdenie nácviku.</p></div><p>Potvrdenia sú uložené v tomto prehliadači. Ukážka neoveruje identitu pedagóga a nenahrádza školskú klasifikáciu.</p></section><h2 class="evidence-heading">Moje doložené práce · ' + records.length + '</h2><div class="actions no-print">' + button('print','Tlač / uložiť PDF','','button primary') + button('export','Stiahnuť záznamy','','button') + (portfolioFilter ? button('portfolio-all','Zobraziť všetky práce','','button') : '') + '</div><div class="portfolio-list">' + (records.length ? records.map(p => {
      const c = skill(p.competencyId), last = p.reviews.at(-1);
      return '<article class="portfolio-entry" data-code="' + esc(c.id) + '"><div class="ey">' + esc(dateLabel(p.day)) + ' · úroveň ' + p.level + '/3</div><h2>' + esc(c.title) + '</h2><p>' + esc(tasksFor(c)[p.level - 1]) + '</p><p class="teacher-note">' + esc(last.comment) + '</p><small>' + esc(last.reviewer) + ' · lokálne posúdenie bez overenia identity</small>' + mediaMarkup(p.work) + '<details><summary>Kritériá, reflexia a priebeh práce</summary><ul>' + checksFor(c).map(text => '<li>' + esc(text) + '</li>').join('') + '</ul>' + noteRead(p) + reviewRead(p) + '</details>' + sourceRefs(c) + '</article>';
    }).join('') : '<p>Žiadna práca ešte nemá lokálne potvrdené posúdenie. Zápisy z rozpracovanej praxe zostávajú v denníku.</p>') + '</div></div>';
  }
  function careerPage() {
    return '<section class="career-atlas"><div class="atlas-copy"><small>' + esc(currentName()) + ' / Kariérna mapa</small><h1>Kam mierim</h1><p>' + esc(program.goal || '') + '</p><div class="atlas-stops">' + (program.career || []).map((item,i) => '<details name="martin-career-stop"' + (i === 0 ? ' open' : '') + '><summary><i aria-hidden="true"></i><b>' + esc(item.title) + '</b><span aria-hidden="true">＋</span></summary><article><p>' + esc(item.description) + '</p>' + (item.competencyIds || []).filter(id => skill(id)).map(id => button('set-goal',skill(id).title + ' →',id,'atlas-link')).join(' ') + '</article></details>').join('') + '</div></div><figure>' + photo(programPhoto()) + '<figcaption>' + esc(program.title) + '</figcaption></figure></section><section class="career-panel"><h2>Môj vlastný cieľ</h2><label>Akú prácu by som chcel/a zvládnuť?<textarea data-ms-career-note maxlength="3000">' + esc(model.careerNote) + '</textarea></label><p>Cieľ si môžem spojiť s konkrétnou zručnosťou z mojej mapy.</p>' + (model.goal && skill(model.goal) ? button('skill',skill(model.goal).title,model.goal,'button primary') : linkButton('path','Vybrať zručnosť','button primary')) + '</section>' + skillMap();
  }
  function dictionaryPage() {
    const entries = dictionaryEntries();
    const terms = entries.map(entry => {
      const sources = (entry.sources || []).filter(source => safeURL(source.url));
      const linked = (entry.competencyIds || []).filter(id => skill(id));
      return '<details data-dictionary-kind="' + esc(entry.kind) + '"><summary>' + esc(entry.term) + '</summary><div class="ms-term-body"><span class="ms-term-kind">' + (entry.kind === 'gastro' ? 'Gastro pojmy · doplnkový slovník' : 'Slovník · ' + esc(program.title)) + '</span><p>' + esc(entry.definition) + '</p>' + (entry.example ? '<div class="ms-term-example"><strong>Na praxi</strong><p>' + esc(entry.example) + '</p></div>' : '') + (linked.length ? '<div class="ms-term-skills">' + linked.map(id => button('skill',skill(id).title + ' →',id,'text-link')).join('') + '</div>' : '') + (sources.length ? '<div class="ms-term-sources"><span>Zdroj vysvetlenia</span>' + sources.map(source => '<a href="' + esc(safeURL(source.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(source.label) + ' ↗</a>').join('') + '</div>' : '') + '</div></details>';
    }).join('');
    return '<section class="ms-dictionary"><header class="ms-dictionary-hero"><div class="ms-dictionary-copy"><span class="ey">' + esc(program.title) + '</span><h1>Slovník<br>zo zmeny</h1><p>Počuli ste nový pojem? Nájdite ho a pozrite si, ako sa používa v praxi.</p></div><div class="ms-dictionary-citrus" aria-hidden="true"><img src="gastro-znak.svg" alt=""></div></header><div class="ms-dictionary-tools"><label for="martin-dictionary-find">Nájsť pojem</label><div class="ms-dictionary-search"><span aria-hidden="true">' + pocketIcon('book') + '</span><input type="search" id="martin-dictionary-find" value="' + esc(dictionaryFilter) + '" placeholder="Napríklad rezervácia, julienne, menu…" autocomplete="off" aria-describedby="martin-dictionary-count"></div><div class="ms-dictionary-filter" role="group" aria-label="Ktoré pojmy zobraziť">' + [['all','Všetko'],['profile','Môj odbor'],['gastro','Gastro pojmy']].map(([value,label]) => button('filter-dictionary',label,value,'ms-term-filter','aria-pressed="' + (dictionaryKind === value) + '"')).join('') + '<span id="martin-dictionary-count" role="status" aria-live="polite"></span></div><p class="ms-dictionary-note">Pojmy Vášho odboru a doplnkový gastro slovník. Otvorte heslo a objavte viac.</p></div><div class="field-terms">' + terms + '</div><div id="martin-dictionary-empty" class="ms-dictionary-empty" hidden><h2>Tento pojem tu zatiaľ nie je.</h2><p>Skúste kratšie slovo alebo zobrazte všetky pojmy. Kámo Vám pomôže nájsť ďalšiu časť aplikácie.</p><div class="actions">' + button('dictionary-reset','Zobraziť všetky pojmy','','button') + button('guide-open','Otvoriť Káma','','button') + '</div></div>' + practiceHelp() + '</section>';
  }
  function profilePage() {
    const p = program.profile;
    return title(program.code,program.title,'Profil absolventa z dodaného školského podkladu.') + '<section class="menu-detail-fold"><h2>' + esc(DATA.school.name) + '</h2><p>' + esc(DATA.school.address || '') + '</p><p>' + esc(DATA.sourceNotice || '') + '</p><p><a href="' + esc(safeURL(program.source.url)) + '" target="_blank" rel="noopener">Otvoriť pôvodný podklad · ' + esc(program.source.filename) + '</a></p></section><section class="menu-detail-fold"><h2>Charakteristika absolventa</h2><p>' + esc(p.intro || '') + '</p></section><section class="menu-detail-fold"><h2>Oblasti prípravy</h2><p>Otvorte oblasť, jej predmety a overovanie alebo prejdite ku konkrétnej zručnosti.</p>' + moduleOverview() + '</section><section class="menu-detail-fold"><h2>Všeobecné a kľúčové výsledky</h2><ul>' + (p.generalOutcomes || []).map(text => '<li>' + esc(text) + '</li>').join('') + '</ul></section><section class="menu-detail-fold"><h2>Odborné výsledky</h2><p>' + esc(p.professionalIntro || '') + '</p><ul>' + (p.professionalOutcomes || []).map(text => '<li>' + esc(text) + '</li>').join('') + '</ul></section><section class="menu-detail-fold"><h2>Ako pracovať s mapou</h2><p>Požiadavky z dodaného profilu sú prepojené na ' + program.competencies.length + ' kariet v ' + program.areas.length + ' oblastiach. Vysvetlenia, scenáre, tri úrovne nácviku a kritériá pozorovania sú autorská metodika aplikácie; pôvodné znenie je na každej karte oddelené v časti Pôvodné znenie a zdroj.</p><p>Z podkladu nevyvodzujeme dĺžku štúdia ani rozdelenie výsledkov do ročníkov, ak tam nie sú uvedené.</p>' + linkButton('path','Späť k mojej mape','button primary') + '</section>';
  }

  function teacherPage() {
    const pending = model.practices.filter(p => p.status === 'pending'), selected = model.practices.find(p => p.id === selectedPracticeId && p.status === 'pending') || pending[0];
    let body = '<p>Žiadna práca teraz nečaká na posúdenie. Žiak najskôr dokončí prípravu, prax a reflexiu.</p>';
    if (selected) {
      selectedPracticeId = selected.id;
      const c = skill(selected.competencyId), draft = selected.teacherDraft;
      body = '<div class="inspect-grid"><div class="inspect-main"><span class="ey">' + esc(dateLabel(selected.day)) + ' · úroveň ' + selected.level + '/3</span><h2>' + esc(c.title) + '</h2><p>' + esc(tasksFor(c)[selected.level - 1]) + '</p><details open><summary>Denník a sebareflexia</summary>' + noteRead(selected) + '</details>' + reviewRead(selected) + '<form id="martin-review-form" class="review-form"><h2>Pozorovanie výkonu</h2><p>Zaškrtnite iba to, čo ste pri práci priamo pozorovali. Tieto kritériá patria k nácviku v aplikácii.</p>' + checksFor(c).map((text,i) => '<label class="check"><input type="checkbox" data-ms-teacher-check="' + i + '"' + (draft.checks[i] ? ' checked' : '') + '> ' + esc(text) + '</label>').join('') + '<label class="check"><input type="checkbox" data-ms-teacher-safe' + (draft.safe ? ' checked' : '') + '> Overil/a som bezpečný a primeraný postup.</label><label>Meno hodnotiaceho<input data-ms-review-field="name" maxlength="80" value="' + esc(draft.name) + '"></label><label>Konkrétna spätná väzba<textarea data-ms-review-field="comment" maxlength="3000">' + esc(draft.comment) + '</textarea></label><div class="actions">' + button('review-approve','Lokálne potvrdiť úroveň ' + selected.level,selected.id,'button primary') + button('review-return','Vrátiť na doplnenie',selected.id,'button') + '</div></form>' + sourceRefs(c) + '</div><aside>' + photo(competencyPhoto(c),'side-img') + '<h2>Čakajúce práce · ' + pending.length + '</h2>' + pending.map(p => button('review-select',skill(p.competencyId).title + ' · ' + dateLabel(p.day),p.id,'button')).join(' ') + '</aside></div>';
    }
    return title(program.title,'Pohľad pedagóga','Lokálna ukážka pracovného postupu pre aktuálny profil. Bez prihlásenia a bez overenia identity; záznam sa neposiela škole.') + body;
  }
  function leaderPage() {
    const pending = model.practices.filter(p => p.status === 'pending').length;
    return title(program.title,'Prehľad praxe','Lokálny prehľad aktuálneho profilu a odboru. Nie je to centrálna evidencia triedy alebo školy.') + '<div class="stats"><div><b>' + model.practices.length + '</b><span>Záznamov praxe</span></div><div><b>' + pending + '</b><span>Čaká na posúdenie</span></div><div><b>' + approved().length + '</b><span>Lokálne potvrdených výkonov</span></div></div><div class="table-scroll"><table><thead><tr><th>Oblasť</th><th>Výsledky v mape</th><th>Rozpracované</th><th>S potvrdenou úrovňou</th></tr></thead><tbody>' + program.areas.map(a => { const ids = program.competencies.filter(c => c.areaId === a.id).map(c => c.id); return '<tr><th>' + esc(a.title) + '</th><td>' + ids.length + '</td><td>' + model.practices.filter(p => ids.includes(p.competencyId) && p.status !== 'approved').length + '</td><td>' + ids.filter(id => maxLevel(id)).length + '</td></tr>'; }).join('') + '</tbody></table></div><div class="actions">' + linkButton('journal','Otvoriť denník','button') + button('export','Stiahnuť záznamy','','button') + button('print','Tlač / uložiť PDF','','button') + '</div>';
  }

  function render(scroll = false) {
    stopTaskReading();
    document.documentElement.lang = 'sk';
    document.title = 'Majster sveta · ' + program.title + ' · Martin';
    const pages = {path:pathPage,day:dayPage,preparation:preparationPage,journey:journeyPage,planner:plannerPage,journal:journalPage,reflectionStudio:() => reflectionStudio.render(),portfolio:portfolioPage,career:careerPage,dictionary:dictionaryPage,english:() => window.MartinEnglish ? window.MartinEnglish.render(program) : '<p>Modul angličtiny sa nenačítal. Obnovte stránku.</p>',profile:profilePage,scenario:scenarioPage,teacher:teacherPage,leader:leaderPage};
    if (!pages[view]) view = 'path';
    if (view === 'day' && !activePractice()) view = 'preparation';
    const body = pages[view]();
    window.MartinAvatar?.clear(root);
    root.innerHTML = nav() + '<main class="shell main" id="workspace" tabindex="-1">' + storageNotice() + ((role !== 'student' && !['teacher','leader'].includes(view)) ? '<p class="callout">Prezeráte si údaje ako ' + (role === 'teacher' ? 'pedagóg' : 'vedenie') + ' v lokálnej ukážke. ' + button('role-student','Prepnúť na žiaka','','text-link') + '</p>' : '') + (role === 'student' ? studentLayout(body) : body) + '</main>' + footer();
    applyDiaryFilter(); applyDictionaryFilter();
    window.MartinAvatar?.hydrate(root);
    window.MartinLinkPreviews?.enhance(root, program.id);
    guide?.sync();
    reflectionStudio?.hydrate(root)?.catch?.(() => tell('Niektorú nahrávku sa nepodarilo načítať. Textové odpovede zostávajú dostupné.'));
    if (scroll) { window.scrollTo({top:0,behavior:'auto'}); document.querySelector('#workspace')?.focus({preventScroll:true}); }
  }

  function routeURL() {
    const url = new URL(location.href);
    url.searchParams.set('odbor',program.id); url.searchParams.delete('program'); url.searchParams.set('lang','sk');
    url.hash = view === 'reflectionStudio' && reflectionStoryId ? 'reflexia/' + encodeURIComponent(reflectionStoryId) : view === 'scenario' && scenarioId ? 'situacia-' + encodeURIComponent(scenarioId) : view === 'path' && openSkillId ? 'zrucnost-' + encodeURIComponent(openSkillId) : view === 'preparation' && preparationSearch.trim() ? 'priprava/hladat/' + (preparationTopicId || 'vsetko') + '/' + encodeURIComponent(preparationSearch.trim()) : view === 'preparation' && preparationSkillId ? 'priprava/uloha/' + encodeURIComponent(preparationSkillId) : view === 'preparation' && preparationTopicId ? 'priprava/cinnost/' + encodeURIComponent(preparationTopicId) : view === 'day' && activePractice() ? 'zmena/' + encodeURIComponent(activePractice().id) : view === 'journey' ? 'krok/' + journeyStage + (journeyRecordId ? '/' + encodeURIComponent(journeyRecordId) : '') : viewHashes[view] || 'moja-cesta';
    return url;
  }
  function writeRoute(replace = false) { history[replace ? 'replaceState' : 'pushState'](null,'',routeURL()); }
  function go(page, options = {}) {
    if (!notRecording()) return;
    flush(); reflectionStudio?.cancelSpeech();
    if (page === 'teacher' && role !== 'teacher') role = 'teacher';
    if (page === 'leader' && role !== 'leader') role = 'leader';
    view = page === 'day' && !activePractice() ? 'preparation' : page;
    if (view !== 'path') openSkillId = '';
    if (view !== 'portfolio') portfolioFilter = '';
    writeRoute(!!options.replace); render(options.scroll !== false);
  }
  function switchProgram(id, route = true) {
    const selected = programById(id);
    if (!selected || selected === program) return;
    if (!notRecording()) { const select = document.querySelector('#martin-program'); if (select) select.value = program.id; return; }
    flush();
    if (dialog.open) dialog.close();
    reflectionStudio?.cancelSpeech(); window.MartinReflectionMedia.releaseURLs(); reflectionStoryId = '';
    program = selected; model = loadRecord(program); preparationSteps.clear(); mediaPanels.clear(); skillsLibraryOpen = false; role = 'student'; view = 'path'; openSkillId = ''; scenarioId = ''; selectedPracticeId = ''; menuFilter = 'all'; mapGoal = false; portfolioFilter = ''; diaryFilter = ''; diaryOnlyReflection = false; dictionaryFilter = ''; dictionaryKind = 'all';
    preparationTopicId = ''; preparationSkillId = ''; preparationSearch = ''; preparationHelp = false; journeyStage = 'preparation'; journeyRecordId = '';
    try { localStorage.setItem(PREFIX + 'selected-program',program.id); } catch { /* Personal progress is stored separately. */ }
    if (route) writeRoute();
    render(true);
  }
  function openSkill(id) {
    if (!guard(skill(id),'Táto zručnosť nepatrí do zvoleného odboru.') || !notRecording()) return;
    flush(); openSkillId = id; menuFilter = 'all'; view = 'path'; writeRoute(); render();
    const row = [...root.querySelectorAll('.menu-item')].find(el => el.dataset.code === id);
    row?.querySelector('summary')?.focus({preventScroll:true}); row?.scrollIntoView({block:'start'});
  }
  function startPractice(id) {
    if (!guard(role === 'student','Najskôr prepnite pohľad na žiaka.') || !guard(skill(id),'Zručnosť sa v tomto odbore nenašla.') || !notRecording()) return;
    const existing = unfinishedForSkill(id);
    if (existing) { selectedPracticeId = existing.id; model.activePracticeId = existing.id; persist(true); go('day'); focusPracticeStep(existing); return; }
    const c = skill(id), practice = {
      id:uid(), competencyId:id, level:Math.min(3,maxLevel(id) + 1), day:dateStamp(), status:'preparation', createdAt:now(), updatedAt:now(),
      preparation:{checks:[false,false,false],note:'',audio:''}, work:{note:'',photo:'',audio:'',evidenceLabel:''}, reflection:{success:'',improve:'',next:'',selfLevel:'',audio:''},
      teacherDraft:{checks:checksFor(c).map(() => false),safe:false,name:'',comment:''}, reviews:[]
    };
    model.practices.push(practice); model.activePracticeId = practice.id; selectedPracticeId = practice.id; persist(true); go('day'); focusPracticeStep(practice);
    tell('Nácvik je založený. Vlastné zápisy sa priebežne ukladajú.');
  }
  function legacyReflected(p) { return !!((p.reflection.success.trim() || p.reflection.audio) && p.reflection.next.trim() && p.reflection.selfLevel); }
  function guidedComplete(p,record = model) {
    const story = record.guidedReflections?.['practice:' + p.id];
    return !!(story?.status === 'complete' && window.MartinReflectionModel.completion(story.answers).complete);
  }
  function practiceStage(target, submit = false) {
    const p = activePractice();
    if (!guard(stageEditable(p),'Odovzdaný alebo potvrdený záznam teraz nemožno upravovať.') || !notRecording()) return;
    if (target === 'practice' || submit) {
      if (!guard(p.preparation.checks.every(Boolean) && (p.preparation.note.trim() || p.preparation.audio),'Dokončite body prípravy a zaznamenajte svoj cieľ textom alebo hlasom.')) { if (p.status === 'preparation') focusPracticeStep(p); return; }
    }
    if (target === 'reflection' || submit) {
      if (!guard(p.work.note.trim() || p.work.audio || p.work.photo,'Najskôr zachyťte postreh alebo doklad vlastnej práce.')) return;
    }
    if (submit) {
      if (!guard(legacyReflected(p) || guidedComplete(p),'Dokončite päť otázok reflexie a uložte ich do portfólia.')) return;
      p.status = 'pending'; p.teacherDraft = {checks:checksFor(skill(p.competencyId)).map(() => false),safe:false,name:'',comment:''};
    } else p.status = target;
    p.updatedAt = now(); persist(true);
    if (target === 'reflection' && !submit) { reflectionStudio.open(p.day,p.id); return; }
    render(); document.querySelector('#martin-practice')?.scrollIntoView({block:'start'});
    if (submit) tell('Zápis čaká na skúšobné lokálne posúdenie.');
  }
  function reviewPractice(id, result) {
    const p = model.practices.find(item => item.id === id);
    if (!guard(role === 'teacher' && p?.status === 'pending','Táto práca teraz nečaká na posúdenie pedagógom.') || !notRecording()) return;
    const draft = p.teacherDraft;
    if (!guard(draft.name.trim() && draft.comment.trim(),'Doplňte meno hodnotiaceho a konkrétnu spätnú väzbu.')) return;
    if (result === 'approved' && !guard(draft.safe && draft.checks.length === checksFor(skill(p.competencyId)).length && draft.checks.every(Boolean),'Potvrdenie vyžaduje pozorovanie všetkých uvedených kritérií a bezpečného postupu.')) return;
    if (result === 'approved' && !guard(p.level <= maxLevel(p.competencyId) + 1,'Najskôr musí byť doložená predchádzajúca úroveň tejto zručnosti.')) return;
    p.reviews.push({id:uid(),date:dateStamp(),reviewedAt:now(),reviewer:draft.name.trim(),comment:draft.comment.trim(),result,checks:draft.checks.slice(),safe:draft.safe,localDemo:true});
    p.status = result === 'approved' ? 'approved' : 'returned'; p.updatedAt = now(); persist(true); render();
    tell(result === 'approved' ? 'Skúšobné lokálne potvrdenie pribudlo v portfóliu.' : 'Práca bola vrátená na doplnenie. Pôvodné zápisy a komentár zostávajú v denníku.');
  }
  function openModal(kind, heading, body) {
    if (!notRecording()) return;
    window.MartinAvatar?.clear(dialog);
    flush(); modalKind = kind;
    if (kind === 'avatar-goal') dialog.setAttribute('class','ms-avatar-goal-dialog');
    else dialog.removeAttribute('class');
    dialog.innerHTML = '<div class="modal-head"><h2 id="martin-dialog-title">' + esc(heading) + '</h2>' + button('modal-close','×','','close','aria-label="Zavrieť okno"') + '</div>' + body;
    dialog.setAttribute('aria-labelledby','martin-dialog-title');
    window.MartinAvatar?.hydrate(dialog);
    if (!dialog.open) dialog.showModal();
  }
  function editProfile() {
    openModal('profile','Môj profil a záloha','<p>' + esc(program.code + ' · ' + program.title) + '</p><form id="martin-profile-form"><label>Meno alebo prezývka<input name="name" required maxlength="80" value="' + esc(currentName()) + '"></label><label>Môj ročník · voliteľné<input name="year" type="number" min="1" max="10" inputmode="numeric" value="' + esc(model.student.year) + '"></label><p>Ročník slúži iba na označenie vášho profilu. Aplikácia nerozdeľuje výsledky do ročníkov bez údajov v školskom podklade.</p><button type="submit" class="button primary">Uložiť profil</button></form><hr><h3>Záznamy tohto odboru</h3><p>Záloha obsahuje iba aktuálny odbor a jeho miestne záznamy. Pri prepnutí odboru sa vaše údaje nemiešajú.</p><div class="actions">' + button('export','Stiahnuť zálohu','','button') + '</div><label class="file-pick">Obnoviť vlastnú zálohu<input id="martin-import-file" type="file" accept="application/json,.json"></label>' + (invalidRaw ? '<p class="warning">Pôvodný uložený záznam je chránený pred prepísaním.</p>' + button('export-invalid','Stiahnuť pôvodné nečitateľné údaje','','button') : '') + '<p><small>Skúšobné hodnotenia majú aj v zálohe označenie bez overenia identity.</small></p>');
  }
  function roleDialog() {
    openModal('roles','Vybrať pohľad','<p>Všetky pohľady pracujú s týmto profilom a týmto odborom v jednom prehliadači. Skúšobné hodnotenie nemá prihlásenie ani overenú identitu pedagóga.</p><div class="role-options">' + button('role-student','Žiak','','button') + button('role-teacher','Pedagóg · skúšobné hodnotenie','','button') + button('role-leader','Vedenie · lokálny prehľad','','button') + '</div>');
  }
  function editPlan(day) {
    if (!guard(role === 'student','Plán praxe upravíte v pohľade žiaka.') || !guard(validDate(day),'Vyberte platný dátum.') || !notRecording()) return;
    editingDate = day;
    const entry = model.calendar[day] || {title:'Odborná prax',place:'',note:'',competencyId:''};
    openModal('plan',dateLabel(day),'<form id="martin-plan-form"><label>Dátum praxe<input type="date" name="day" required value="' + esc(day) + '"></label><label>Názov praxe<input name="title" required maxlength="140" value="' + esc(entry.title) + '"></label><label>Pracovisko alebo miesto<input name="place" maxlength="180" value="' + esc(entry.place) + '"></label><label>Súvisiaca zručnosť<select name="competencyId"><option value="">Bez konkrétnej zručnosti</option>' + program.competencies.map(c => '<option value="' + esc(c.id) + '"' + (c.id === entry.competencyId ? ' selected' : '') + '>' + esc(c.title) + '</option>').join('') + '</select></label><label>Vlastná poznámka<textarea name="note" maxlength="6000">' + esc(entry.note) + '</textarea></label><p id="martin-plan-error" role="alert"></p><div class="actions"><button type="submit" class="button primary">Uložiť do kalendára a denníka</button>' + button('modal-close','Zavrieť','','button') + '</div></form>' + (model.calendar[day] ? '<details><summary>Odstrániť tento plánovaný termín</summary><p>Odstráni sa len plán. Záznamy vykonanej praxe a reflexia v denníku zostanú uložené.</p>' + button('plan-delete','Odstrániť plánovaný termín',day,'button') + '</details>' : ''));
  }
  function editReflection(day) {
    if (!guard(role === 'student','Reflexiu upravíte v pohľade žiaka.') || !guard(validDate(day),'Vyberte platný dátum.') || !notRecording()) return;
    if (dialog.open) dialog.close();
    reflectionStudio.open(day);
  }
  function exportEnvelope(record = model, p = program) {
    return {format:'majster-sveta-martin',version:2,exportedAt:now(),school:DATA.school.name,programId:p.id,programCode:p.code,programTitle:p.title,source:{filename:p.source.filename,sha256:p.source.sha256 || ''},assessmentMode:'local-demo-unverified-identity',assessmentNotice:'Skúšobné lokálne hodnotenia bez overenia identity; nejde o autentifikované potvrdenie školy ani školskú klasifikáciu.',record};
  }
  function download(value, filename, mime = 'application/json') {
    const blob = new Blob([typeof value === 'string' ? value : JSON.stringify(value,null,2)],{type:mime}), url = URL.createObjectURL(blob), anchor = document.createElement('a');
    anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url),2000);
  }
  async function completeExport(record = model, p = program) {
    const snapshot = JSON.parse(JSON.stringify(record));
    const envelope = {...exportEnvelope(snapshot,p),audioAssets:await window.MartinReflectionMedia.exportAssets(snapshot)};
    if (new Blob([JSON.stringify(envelope,null,2)]).size > 50 * 1024 * 1024) throw new Error('Úplná záloha presahuje 50 MB. Zápisy zostávajú v zariadení; čiastočnú zálohu nevytvárame.');
    return envelope;
  }
  async function exportRecords(id = '') {
    if (!notRecording()) return;
    flush();
    const p = programById(id) || program, record = cached.get(p.id) || model;
    mediaBusy = true; guide?.sync();
    try { download(await completeExport(record,p),'majster-sveta-martin-' + p.id + '-' + dateStamp() + '.json'); tell('Záloha obsahuje zápisy aj hlasové odpovede.'); }
    catch (error) { tell(error.message || 'Úplnú zálohu sa nepodarilo pripraviť. Zápisy zostávajú zachované.'); }
    finally { mediaBusy = false; guide?.sync(); }
  }
  async function importFile(file) {
    if (!file || !notRecording()) return;
    const p = program;
    mediaBusy = true; importCandidate = null; importAudioAssets = []; guide?.sync();
    try {
      if (file.size > 50 * 1024 * 1024) throw new Error('Záloha je príliš veľká. Maximálna veľkosť je 50 MB.');
      const envelope = JSON.parse(await file.text());
      if (!envelope || envelope.format !== 'majster-sveta-martin' || ![1,2].includes(envelope.version)) throw new Error('Tento súbor nie je podporovaná záloha aplikácie Majster sveta · Martin.');
      if (envelope.programId !== p.id || envelope.programCode !== p.code) throw new Error('Záloha patrí do iného odboru. Najskôr prepnite na príslušný odbor.');
      if (envelope.assessmentMode !== 'local-demo-unverified-identity') throw new Error('V zálohe chýba označenie skúšobného lokálneho hodnotenia.');
      if ((envelope.source?.sha256 || '') !== (p.source.sha256 || '')) throw new Error('Záloha vznikla s inou verziou podkladu. Bez kontroly výsledkov ju nemožno zlúčiť.');
      const candidate = validateRecord(envelope.record,p), assets = envelope.audioAssets || [];
      await window.MartinReflectionMedia.validateAssets(p.id,assets,candidate);
      if (program !== p) throw new Error('Zvolený odbor sa zmenil. Zálohu otvorte znova.');
      importCandidate = candidate; importAudioAssets = assets; mediaBusy = false;
      openModal('import','Obnoviť záznamy tohto odboru?','<p><b>' + esc(p.code + ' · ' + p.title) + '</b></p><p>Profil v zálohe: ' + esc(candidate.student.name) + '. Záznamy praxe: ' + candidate.practices.length + '. Vedené reflexie: ' + Object.keys(candidate.guidedReflections).length + '. Hlasové odpovede: ' + assets.length + '.</p><p>Po obnovení záloha nahradí aktuálne údaje iba tohto odboru. Najskôr sa stiahne úplná záloha súčasného profilu aj s hlasovými odpoveďami.</p><p>Importované hodnotenia zostanú skúšobnými lokálnymi záznamami bez overenia identity.</p><div class="actions">' + button('import-confirm','Stiahnuť súčasnú zálohu a obnoviť','','button primary') + button('modal-close','Ponechať súčasné údaje','','button') + '</div>');
    } catch (error) { importCandidate = null; importAudioAssets = []; tell(error instanceof SyntaxError ? 'Súbor neobsahuje platný JSON. Nič sa nezmenilo.' : error.message); }
    finally { mediaBusy = false; guide?.sync(); }
  }
  async function confirmImport() {
    if (!importCandidate || importCandidate.programId !== program.id || !notRecording()) return;
    const candidate = importCandidate, assets = importAudioAssets, p = program;
    mediaBusy = true; guide?.sync();
    try {
      const backup = await completeExport(model,p);
      await window.MartinReflectionMedia.validateAssets(p.id,assets,candidate);
      download(backup,'majster-sveta-martin-' + p.id + '-pred-obnovou-' + dateStamp() + '.json');
      if (invalidRaw) download(invalidRaw,'majster-sveta-martin-' + p.id + '-povodne-udaje.json');
      await window.MartinReflectionMedia.importAssets(p.id,assets,candidate);
      if (program !== p) throw new Error('Zvolený odbor sa zmenil. Pôvodný profil zostáva zachovaný.');
      window.MartinReflectionMedia.releaseURLs();
      model = candidate; importCandidate = null; importAudioAssets = []; invalidRaw = null; storageProblem = ''; storageIssues.delete(p.id); storedVersions.set(p.id,storageRead(recordKey(p.id))); cached.set(p.id,model); selectedPracticeId = ''; reflectionStoryId = ''; persist(true);
      mediaBusy = false; dialog.close(); go('path'); tell(storageProblem || 'Záloha tohto odboru je obnovená vrátane hlasových odpovedí.');
    } catch (error) { tell(error.message || 'Obnovu sa nepodarilo dokončiť. Pôvodný profil zostáva zachovaný.'); }
    finally { mediaBusy = false; guide?.sync(); }
  }

  function validateRecord(input, p) {
    const fail = text => { throw new Error(text || 'Záloha obsahuje neplatný záznam. Nič sa nezmenilo.'); };
    const obj = value => value && typeof value === 'object' && !Array.isArray(value);
    const text = (value,max = 6000) => { if (typeof value !== 'string' || value.length > max) fail(); return value; };
    const list = (value,max = 5000) => { if (!Array.isArray(value) || value.length > max) fail(); return value; };
    const bools = (value,length) => { if (!Array.isArray(value) || value.length !== length || value.some(v => typeof v !== 'boolean')) fail(); return value.slice(); };
    const id = value => { const result = text(value,180); if (!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]*$/.test(result)) fail(); return result; };
    const datetime = value => { const result = text(value,40); if (result && (Number.isNaN(Date.parse(result)) || !/^\d{4}-\d{2}-\d{2}T/.test(result))) fail(); return result; };
    const day = value => { if (!validDate(value)) fail(); return value; };
    const media = (value,type) => {
      const result = text(value,1900000);
      if (!result) return '';
      const regex = type === 'image' ? /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/ : /^data:audio\/(?:webm|ogg|mp4|mpeg|wav)(?:;codecs=[a-zA-Z0-9.,-]+)?;base64,[A-Za-z0-9+/=\r\n]+$/;
      if (!regex.test(result)) fail('Záloha obsahuje nepodporovaný mediálny doklad.');
      return result;
    };
    const find = value => { const c = p.competencies.find(item => item.id === value); if (!c) fail('Záznam odkazuje na zručnosť mimo zvoleného odboru.'); return c; };
    if (!obj(input) || ![1,2].includes(input.version) || input.programId !== p.id || input.programCode !== p.code || !obj(input.student)) fail('Záloha nepatrí do zvoleného odboru alebo má inú verziu.');
    if (input.sourceHash !== (p.source.sha256 || '')) fail('Záznam patrí k inej verzii zdrojového profilu. Pôvodné údaje zostávajú zachované.');
    if (input.student.id !== 'student') fail();
    const year = String(input.student.year ?? '');
    if (year && (!/^\d{1,2}$/.test(year) || Number(year) < 1 || Number(year) > 10)) fail();
    const result = emptyRecord(p);
    result.student = {id:'student',name:text(input.student.name,80),year};
    if (!result.student.name.trim()) fail();
    const seen = new Set();
    result.practices = list(input.practices).map(item => {
      if (!obj(item) || !obj(item.preparation) || !obj(item.work) || !obj(item.reflection) || !obj(item.teacherDraft)) fail();
      const c = find(item.competencyId), practiceId = id(item.id), length = checksFor(c).length;
      if (seen.has(practiceId)) fail(); seen.add(practiceId);
      if (![1,2,3].includes(item.level) || !Object.hasOwn(statusLabels,item.status)) fail();
      const parsed = {id:practiceId,competencyId:c.id,level:item.level,day:day(item.day),status:item.status,createdAt:datetime(item.createdAt),updatedAt:datetime(item.updatedAt),
        preparation:{checks:bools(item.preparation.checks,3),note:text(item.preparation.note),audio:media(item.preparation.audio,'audio')},
        work:{note:text(item.work.note),photo:media(item.work.photo,'image'),audio:media(item.work.audio,'audio'),evidenceLabel:text(item.work.evidenceLabel,300)},
        reflection:{success:text(item.reflection.success),improve:text(item.reflection.improve),next:text(item.reflection.next),selfLevel:text(item.reflection.selfLevel,1),audio:media(item.reflection.audio,'audio')},
        teacherDraft:{checks:bools(item.teacherDraft.checks,length),safe:item.teacherDraft.safe,name:text(item.teacherDraft.name,80),comment:text(item.teacherDraft.comment,3000)},reviews:[]};
      if (typeof parsed.teacherDraft.safe !== 'boolean' || !['','1','2','3'].includes(parsed.reflection.selfLevel)) fail();
      parsed.reviews = list(item.reviews,200).map(review => {
        if (!obj(review) || !['approved','returned'].includes(review.result) || review.localDemo !== true || typeof review.safe !== 'boolean') fail('Hodnotenie nemá platné označenie skúšobného lokálneho záznamu.');
        const r = {id:id(review.id),date:day(review.date),reviewedAt:datetime(review.reviewedAt),reviewer:text(review.reviewer,80),comment:text(review.comment,3000),result:review.result,checks:bools(review.checks,length),safe:review.safe,localDemo:true};
        if (!r.reviewer.trim() || !r.comment.trim() || !r.reviewedAt || (r.result === 'approved' && (!r.safe || !r.checks.every(Boolean)))) fail();
        return r;
      });
      if (!parsed.createdAt || !parsed.updatedAt) fail();
      const prepared = parsed.preparation.checks.every(Boolean) && !!(parsed.preparation.note.trim() || parsed.preparation.audio);
      const documented = !!(parsed.work.note.trim() || parsed.work.audio || parsed.work.photo);
      if (parsed.status !== 'preparation' && !prepared) fail('Pokročilý stav nácviku nemá dokončenú prípravu.');
      if (['reflection','pending','returned','approved'].includes(parsed.status) && !documented) fail('Záznam nemá doklad alebo postreh z vykonanej práce.');
      if (parsed.reviews.some((r,i) => r.result === 'approved' && (parsed.status !== 'approved' || i !== parsed.reviews.length - 1))) fail('Potvrdenie musí byť posledným hodnotením ukončeného výkonu.');
      if (parsed.status === 'approved' && parsed.reviews.at(-1)?.result !== 'approved') fail('Potvrdený výkon nemá zodpovedajúci záznam skúšobného posúdenia.');
      if (parsed.status === 'returned' && parsed.reviews.at(-1)?.result !== 'returned') fail();
      return parsed;
    });
    result.guidedReflections = window.MartinReflectionValidation.validateStories(input.guidedReflections,p,result.practices);
    for (const practice of result.practices) {
      const story = result.guidedReflections['practice:' + practice.id];
      const previouslyCompletedReturn = practice.status === 'returned' && !!story?.completedAt;
      if (['pending','returned','approved'].includes(practice.status) && !legacyReflected(practice) && !guidedComplete(practice,result) && !previouslyCompletedReturn) fail('Odovzdanému výkonu chýba dokončená reflexia a ďalší krok.');
    }
    const attained = new Map();
    const confirmations = result.practices.filter(item => item.status === 'approved').sort((a,b) => Date.parse(a.reviews.at(-1).reviewedAt) - Date.parse(b.reviews.at(-1).reviewedAt) || a.level - b.level);
    for (const practice of confirmations) {
      const previous = attained.get(practice.competencyId) || 0;
      if (practice.level > previous + 1) fail('Potvrdené úrovne nenadväzujú. Pred úrovňou 2 alebo 3 musí byť doložená predchádzajúca úroveň.');
      attained.set(practice.competencyId,Math.max(previous,practice.level));
    }
    for (const practice of result.practices) if (practice.level > (attained.get(practice.competencyId) || 0) + 1) fail('Rozpracovaný nácvik preskakuje nedoloženú predchádzajúcu úroveň.');
    result.activePracticeId = text(input.activePracticeId,180);
    if (result.activePracticeId && !seen.has(result.activePracticeId)) fail();
    if (!obj(input.calendar) || Object.keys(input.calendar).length > 5000) fail();
    result.calendar = {};
    for (const [key,e] of Object.entries(input.calendar)) {
      day(key); if (!obj(e)) fail(); if (e.competencyId) find(e.competencyId);
      result.calendar[key] = {title:text(e.title,140),place:text(e.place,180),note:text(e.note),competencyId:text(e.competencyId,180)};
      if (!result.calendar[key].title.trim()) fail();
    }
    result.favourites = [...new Set(list(input.favourites,p.competencies.length).map(value => find(value).id))];
    result.goal = text(input.goal,180); if (result.goal) find(result.goal);
    result.careerNote = text(input.careerNote,3000);
    if (!obj(input.scenarios) || Object.keys(input.scenarios).length > (p.scenarios || []).length) fail();
    result.scenarios = {};
    for (const [key,value] of Object.entries(input.scenarios)) {
      const s = (p.scenarios || []).find(item => item.id === key);
      if (!s || !obj(value) || !Number.isInteger(value.choice) || !s.choices[value.choice] || typeof value.saved !== 'boolean') fail();
      const attemptIds = new Set();
      const attempts = list(value.attempts,5000).map(attempt => {
        if (!obj(attempt) || !Number.isInteger(attempt.choice) || !s.choices[attempt.choice]) fail();
        const parsed = {id:id(attempt.id),choice:attempt.choice,note:text(attempt.note,3000),day:day(attempt.day)};
        if (attemptIds.has(parsed.id)) fail(); attemptIds.add(parsed.id); return parsed;
      });
      const parsed = {choice:value.choice,note:text(value.note,3000),day:day(value.day),saved:value.saved,attempts};
      if (parsed.saved && (!attempts.length || attempts.at(-1).choice !== parsed.choice || attempts.at(-1).note !== parsed.note || attempts.at(-1).day !== parsed.day)) fail('Uložený nácvik nemá zodpovedajúci nemenný pokus v histórii.');
      result.scenarios[key] = parsed;
    }
    if (!obj(input.dailyReflections) || Object.keys(input.dailyReflections).length > 5000) fail();
    result.dailyReflections = {};
    for (const [key,value] of Object.entries(input.dailyReflections)) { day(key); result.dailyReflections[key] = text(value); }
    if (!Number.isSafeInteger(input.revision) || input.revision < 0) fail();
    result.revision = input.revision; result.updatedAt = datetime(input.updatedAt);
    return result;
  }

  function applyDiaryFilter() {
    if (view !== 'journal') return;
    const words = normalize(diaryFilter).trim().split(/\s+/).filter(Boolean); let count = 0;
    root.querySelectorAll('.journal-day').forEach(el => { const text = normalize(el.dataset.date + ' ' + el.textContent); el.hidden = (diaryOnlyReflection && el.dataset.reflected !== 'true') || !words.every(word => text.includes(word)); if (!el.hidden) count++; });
    const counter = document.querySelector('#martin-diary-count'); if (counter) counter.textContent = 'Zobrazené dni · ' + count;
    const empty = document.querySelector('#martin-diary-empty'); if (empty) empty.hidden = count > 0 || !journalEntries().size;
  }
  function applyDictionaryFilter() {
    if (view !== 'dictionary') return;
    let count = 0;
    const words = normalize(dictionaryFilter).trim().split(/\s+/).filter(Boolean);
    root.querySelectorAll('.field-terms > details').forEach(el => {
      const matchesKind = dictionaryKind === 'all' || el.dataset.dictionaryKind === dictionaryKind;
      el.hidden = !matchesKind || !words.every(word => normalize(el.textContent).includes(word));
      if (!el.hidden) count++;
    });
    root.querySelectorAll('[data-ms-action="filter-dictionary"]').forEach(el => el.setAttribute('aria-pressed',String(el.dataset.value === dictionaryKind)));
    const counter = document.querySelector('#martin-dictionary-count'); if (counter) counter.textContent = 'Zobrazené pojmy · ' + count;
    const empty = document.querySelector('#martin-dictionary-empty'); if (empty) empty.hidden = count > 0;
  }
  async function photoUpload(file) {
    const p = activePractice();
    if (!file || !guard(stageEditable(p)) || !notRecording()) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) { tell('Vyberte fotografiu JPEG, PNG alebo WebP do 12 MB.'); return; }
    mediaBusy = true; const contextId = program.id;
    try {
      const picture = await createImageBitmap(file), scale = Math.min(1,1400 / Math.max(picture.width,picture.height)), canvas = document.createElement('canvas');
      canvas.width = Math.max(1,Math.round(picture.width * scale)); canvas.height = Math.max(1,Math.round(picture.height * scale));
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error(); ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(picture,0,0,canvas.width,canvas.height); picture.close();
      const encoded = canvas.toDataURL('image/jpeg',0.82);
      if (encoded.length > 1900000) throw new Error('Fotografia je po spracovaní príliš veľká. Vyberte menšiu fotografiu.');
      if (program.id !== contextId) throw new Error();
      p.work.photo = encoded; p.updatedAt = now(); persist(true); render(); tell(storageProblem || 'Fotografia vlastnej práce je pripojená.');
    } catch (error) { tell(error.message || 'Fotografiu sa nepodarilo spracovať. Textový zápis zostáva uložený.'); }
    finally { mediaBusy = false; }
  }
  async function startRecording(section) {
    const p = activePractice();
    if (!guard(stageEditable(p)) || !['preparation','work','reflection'].includes(section) || !notRecording()) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { tell('Tento prehliadač nepodporuje hlasový záznam. Použite textový zápis.'); return; }
    const requestToken = ++recordingRequestToken, contextId = program.id;
    recordingRequest = true; recordingSection = section; mediaPanels.add(p.id + ':' + section); render();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (requestToken !== recordingRequestToken || program.id !== contextId || !model.practices.includes(p)) { stream.getTracks().forEach(track => track.stop()); return; }
      const type = ['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(mime => MediaRecorder.isTypeSupported(mime));
      const recorder = new MediaRecorder(stream,type ? {mimeType:type} : undefined), chunks = [];
      recording = {recorder,stream,section,practiceId:p.id,timer:null}; recordingRequest = false;
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = async () => {
        clearTimeout(recording?.timer); stream.getTracks().forEach(track => track.stop()); recording = null; mediaBusy = true;
        try {
          const blob = new Blob(chunks,{type:recorder.mimeType || 'audio/webm'});
          const dataURL = await new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
          if (typeof dataURL !== 'string' || dataURL.length > 1900000 || contextId !== program.id) throw new Error();
          p[section].audio = dataURL; p.updatedAt = now(); persist(true); tell(storageProblem || 'Hlasový záznam je uložený.');
        } catch { tell('Nahrávku sa nepodarilo uložiť. Textový zápis zostáva zachovaný.'); }
        finally { mediaBusy = false; render(); }
      };
      recorder.onerror = () => { tell('Nahrávanie sa prerušilo. Skúste textový zápis.'); if (recorder.state !== 'inactive') recorder.stop(); };
      recorder.start(); recording.timer = setTimeout(() => { if (recorder.state !== 'inactive') recorder.stop(); },30000); render(); tell('Nahrávam hlas. Po 30 sekundách sa nahrávka automaticky uloží.');
    } catch { stream?.getTracks().forEach(track => track.stop()); if (requestToken !== recordingRequestToken) return; recording = null; recordingRequest = false; recordingSection = ''; render(); tell('Mikrofón nie je dostupný. Môžete pokračovať textovým zápisom.'); }
  }

  const actions = {
    'guide-open':() => { stopTaskReading(); guide?.open(); },
    'filter-dictionary':value => { if (!['all','profile','gastro'].includes(value)) return; dictionaryKind = value; applyDictionaryFilter(); },
    'dictionary-reset':() => { dictionaryFilter = ''; dictionaryKind = 'all'; const input = document.querySelector('#martin-dictionary-find'); if (input) { input.value = ''; input.focus(); } applyDictionaryFilter(); },
    'read-task':readTask,
    'avatar-goal':showAvatarGoal,
    'preparation-home':() => openPreparation(),
    'prepare-topic':value => openPreparation(value),
    'prepare-skill':value => { if (guard(skill(value),'Táto úloha nie je v aktuálnom odbore.')) openPreparation('',value); },
    'prepare-help':() => { preparationHelp = true; const help = document.querySelector('#ms-prep-help'); if (help) { help.open = true; help.querySelector('summary')?.focus({preventScroll:true}); help.scrollIntoView({block:'center'}); } },
    'resume-practice':value => { const p = model.practices.find(item => item.id === value); if (!p || !notRecording()) return; selectedPracticeId = p.id; go('day'); },
    'journey-current':continueJourney,
    'journey-step':openJourneyStep,
    'go':value => { if (value === 'day' && role === 'student') { const current = resumePractice(); if (current) { selectedPracticeId = current.id; go('day'); } else openPreparation(); } else go(value); },
    'nav-toggle':(_value,el) => el.setAttribute('aria-expanded',String(el.getAttribute('aria-expanded') !== 'true')),
    'browse-skills':() => { skillsLibraryOpen = true; render(); document.querySelector('#martin-skills')?.scrollIntoView({block:'start'}); document.querySelector('.chapter-tile > summary')?.focus({preventScroll:true}); },
    'skill':openSkill,
    'filter-skills':value => { if (!['all','professional','key','confirmed'].includes(value)) return; menuFilter = value; openSkillId = ''; skillsLibraryOpen = true; render(); document.querySelector('#martin-skills')?.scrollIntoView({block:'start'}); },
    'map-mode':value => { if (!['now','goal'].includes(value)) return; const opened = [...root.querySelectorAll('.map-group[open]')].map(el => el.dataset.chapter); mapGoal = value === 'goal'; const map = root.querySelector('.skill-map'); if (map) { map.outerHTML = skillMap(); root.querySelectorAll('.map-group').forEach(el => { if (opened.includes(el.dataset.chapter)) el.open = true; }); root.querySelector('.map-mode[aria-pressed="true"]')?.focus({preventScroll:true}); } },
    'favourite':value => { if (!guard(role === 'student') || !skill(value)) return; model.favourites = model.favourites.includes(value) ? model.favourites.filter(id => id !== value) : [...model.favourites,value]; persist(); render(); },
    'set-goal':value => { if (!guard(role === 'student','Osobný cieľ nastavíte v pohľade žiaka.') || !skill(value)) return; model.goal = value; persist(); tell('Osobný cieľ je uložený na vašej úvodnej stránke.'); if (view === 'career') render(); },
    'clear-goal':() => { if (!guard(role === 'student')) return; model.goal = ''; persist(); render(); },
    'start-practice':startPractice,
    'open-practice':value => { const p = model.practices.find(item => item.id === value); if (!p || !notRecording()) return; selectedPracticeId = value; model.activePracticeId = value; persist(); go('day'); },
    'focus-practice':() => { document.querySelector('#martin-practice')?.focus({preventScroll:true}); document.querySelector('#martin-practice')?.scrollIntoView({block:'start'}); },
    'prep-next':() => preparationStepMove('next'),
    'prep-back':() => preparationStepMove('back'),
    'practice-next':value => practiceStage(value),
    'practice-stage':value => { if (['preparation','practice','reflection'].includes(value)) practiceStage(value); },
    'practice-submit':() => practiceStage('pending',true),
    'practice-reflection':value => { const p = model.practices.find(item => item.id === value); if (p && notRecording()) reflectionStudio.open(p.day,p.id); },
    'submit-reflected-practice':value => { const p = model.practices.find(item => item.id === value); if (!p || !notRecording() || !guard(role === 'student' && ['practice','reflection','returned'].includes(p.status))) return; selectedPracticeId = p.id; practiceStage('pending',true); if (p.status === 'pending') go('day'); },
    'portfolio-skill':value => { if (!skill(value)) return; portfolioFilter = value; go('portfolio'); },
    'portfolio-all':() => { portfolioFilter = ''; render(); },
    'role':roleDialog,
    'role-student':() => { if (!notRecording()) return; if (dialog.open) dialog.close(); role = 'student'; go('path'); },
    'role-teacher':value => { if (!notRecording()) return; if (dialog.open) dialog.close(); role = 'teacher'; selectedPracticeId = value || ''; go('teacher'); },
    'role-leader':() => { if (!notRecording()) return; if (dialog.open) dialog.close(); role = 'leader'; go('leader'); },
    'review-select':value => { if (role !== 'teacher') return; selectedPracticeId = value; render(); },
    'review-approve':value => reviewPractice(value,'approved'),
    'review-return':value => reviewPractice(value,'returned'),
    'profile-edit':editProfile,
    'modal-close':() => { if (notRecording()) dialog.close(); },
    'plan-edit':editPlan,
    'plan-delete':value => { if (!guard(role === 'student') || !validDate(value)) return; delete model.calendar[value]; persist(true); dialog.close(); render(); tell('Plánovaný termín je odstránený. Záznamy vykonanej praxe zostali zachované.'); },
    'day-reflection':editReflection,
    'reflection-today':openAfterPracticeReflection,
    'scenario':value => { if (!(program.scenarios || []).some(s => s.id === value)) return; scenarioId = value; go('scenario'); },
    'scenario-choice':value => {
      if (!guard(role === 'student')) return; const s = (program.scenarios || []).find(item => item.id === scenarioId), choice = Number(value); if (!s || !Number.isInteger(choice) || !s.choices[choice]) return;
      const previous = model.scenarios[s.id];
      model.scenarios[s.id] = {choice,note:previous?.saved ? '' : previous?.note || '',day:dateStamp(),saved:false,attempts:previous?.attempts || []}; persist(); render();
    },
    'scenario-save':() => { const r = model.scenarios[scenarioId]; if (!guard(role === 'student') || !r) return; if (r.saved) { tell('Tento pokus je už uložený v denníku.'); return; } r.day = dateStamp(); r.attempts.push({id:uid(),choice:r.choice,note:r.note,day:r.day}); r.saved = true; persist(true); tell('Pokus je uložený do denníka. Ďalší nácvik ho už neprepíše. Praktická úroveň sa tým nepotvrdzuje.'); },
    'record-start':startRecording,
    'record-stop':() => { if (recording?.recorder.state === 'recording') recording.recorder.stop(); },
    'record-cancel-request':() => { if (!recordingRequest) return; ++recordingRequestToken; recordingRequest = false; recordingSection = ''; render(); tell('Čakanie na mikrofón je zrušené. Môžete pokračovať písaním.'); },
    'audio-remove':value => { const p = activePractice(); if (!guard(stageEditable(p)) || !['preparation','work','reflection'].includes(value) || !notRecording()) return; p[value].audio = ''; persist(); render(); },
    'photo-remove':() => { const p = activePractice(); if (!guard(stageEditable(p)) || !notRecording()) return; p.work.photo = ''; persist(); render(); },
    'print':() => { if (notRecording()) { flush(); window.print(); } },
    'export':exportRecords,
    'export-cached':exportRecords,
    'export-invalid':() => { if (invalidRaw) download(invalidRaw,'majster-sveta-martin-' + program.id + '-povodne-udaje.json'); },
    'import-confirm':confirmImport
  };

  document.addEventListener('click',event => {
    const el = event.target.closest('[data-ms-action]'); if (!el || el.disabled) return;
    if (el.dataset.msAction.startsWith('rf-')) { event.preventDefault(); Promise.resolve(reflectionStudio.action(el.dataset.msAction,el.dataset.value || '')).catch(() => tell('Odpoveď sa nepodarilo spracovať. Predchádzajúci zápis zostáva zachovaný.')); return; }
    const action = actions[el.dataset.msAction]; if (!action) return;
    event.preventDefault();
    if (!['record-stop','record-cancel-request'].includes(el.dataset.msAction) && !notRecording()) return;
    try { const result = action(el.dataset.value || '',el); if (result?.catch) result.catch(() => tell('Krok sa nepodarilo dokončiť. Vaše uložené záznamy zostávajú zachované.')); }
    catch (error) { console.error('Majster sveta:',error); tell('Krok sa nepodarilo dokončiť. Uložené záznamy zostávajú zachované.'); }
  });
  document.addEventListener('toggle',event => {
    const row = event.target;
    if (row.dataset?.msMediaPanel && row.isConnected) { const p = activePractice(), section = row.dataset.msMediaPanel; if (p) { if (!row.open && (recording?.section === section || recordingRequest && recordingSection === section)) { row.open = true; return; } const key = p.id + ':' + section; if (row.open) mediaPanels.add(key); else mediaPanels.delete(key); } return; }
    if (row.matches?.('.ms-skill-library') && row.isConnected) { skillsLibraryOpen = row.open; return; }
    if (!row.matches?.('.menu-item') || !row.isConnected) return;
    if (row.open) { const c = skill(row.dataset.code); if (!c) return; openSkillId = c.id; if (!row.querySelector('.menu-body')) row.insertAdjacentHTML('beforeend',skillBody(c)); }
    else { if (openSkillId === row.dataset.code) openSkillId = ''; row.querySelector('.menu-body')?.remove(); }
  },true);
  document.addEventListener('input',event => {
    const el = event.target;
    if (el.hasAttribute('data-rf-text')) { reflectionStudio.input(el); return; }
    if (el.id === 'martin-prepare-search') {
      preparationSearch = el.value.slice(0,160);
      const results = document.querySelector('#ms-prep-results');
      if (results) results.innerHTML = preparationResults();
      writeRoute(true);
      return;
    }
    if (el.id === 'martin-diary-find') { diaryFilter = el.value; applyDiaryFilter(); return; }
    if (el.id === 'martin-diary-reflected') { diaryOnlyReflection = el.checked; applyDiaryFilter(); return; }
    if (el.id === 'martin-dictionary-find') { dictionaryFilter = el.value; applyDictionaryFilter(); return; }
    if (el.hasAttribute('data-ms-career-note') && role === 'student') { model.careerNote = el.value.slice(0,3000); persist(); return; }
    if (el.hasAttribute('data-ms-daily-reflection') && role === 'student' && validDate(editingDate)) { model.dailyReflections[editingDate] = el.value.slice(0,6000); persist(); return; }
    if (el.hasAttribute('data-ms-scenario-note') && role === 'student' && model.scenarios[scenarioId]) { model.scenarios[scenarioId].note = el.value.slice(0,3000); model.scenarios[scenarioId].saved = false; persist(); return; }
    const p = activePractice();
    if (el.hasAttribute('data-ms-note') && stageEditable(p)) {
      const allowed = ['preparation.note','work.note','work.evidenceLabel','reflection.success','reflection.improve','reflection.next','reflection.selfLevel'];
      if (!allowed.includes(el.dataset.msNote)) return;
      const [group,key] = el.dataset.msNote.split('.'); p[group][key] = el.value.slice(0,key === 'evidenceLabel' ? 300 : key === 'selfLevel' ? 1 : 6000); p.updatedAt = now(); persist(); updateJourney(); return;
    }
    if (el.hasAttribute('data-ms-review-field') && role === 'teacher' && p?.status === 'pending' && ['name','comment'].includes(el.dataset.msReviewField)) {
      p.teacherDraft[el.dataset.msReviewField] = el.value.slice(0,el.dataset.msReviewField === 'name' ? 80 : 3000); persist();
    }
  });
  document.addEventListener('change',event => {
    const el = event.target;
    if (['ms-reflection-skill','ms-reflection-source'].includes(el.id)) { reflectionStudio.change(el); return; }
    if (el.id === 'martin-program') { switchProgram(el.value); return; }
    if (el.id === 'martin-plan-year') { const value = Number(el.value); if (Number.isInteger(value) && value >= 1900 && value <= 2200) { planYear = value; render(); } return; }
    if (el.id === 'martin-import-file') { importFile(el.files?.[0]); return; }
    if (el.hasAttribute('data-ms-photo')) { photoUpload(el.files?.[0]); return; }
    const p = activePractice();
    if (el.hasAttribute('data-ms-precheck') && stageEditable(p)) { const index = Number(el.dataset.msPrecheck); if (index >= 0 && index < 3) { p.preparation.checks[index] = el.checked; persist(); updateJourney(); } }
    if (el.hasAttribute('data-ms-teacher-check') && role === 'teacher' && p?.status === 'pending') { const index = Number(el.dataset.msTeacherCheck); if (Number.isInteger(index) && index >= 0 && index < p.teacherDraft.checks.length) { p.teacherDraft.checks[index] = el.checked; persist(); } }
    if (el.hasAttribute('data-ms-teacher-safe') && role === 'teacher' && p?.status === 'pending') { p.teacherDraft.safe = el.checked; persist(); }
  });
  document.addEventListener('submit',event => {
    const form = event.target;
    if (!['martin-profile-form','martin-plan-form','martin-reflection-form','martin-review-form'].includes(form.id)) return;
    event.preventDefault(); if (!notRecording()) return;
    const fields = new FormData(form);
    if (form.id === 'martin-profile-form') {
      const name = String(fields.get('name') || '').trim(), year = String(fields.get('year') || '');
      if (!guard(name && name.length <= 80 && (!year || Number.isInteger(Number(year)) && Number(year) >= 1 && Number(year) <= 10),'Vyplňte meno a prípadne platný ročník.')) return;
      model.student.name = name; model.student.year = year; persist(true); dialog.close(); render(); tell('Profil tohto odboru je uložený.');
    }
    if (form.id === 'martin-plan-form' && role === 'student') {
      const day = String(fields.get('day') || ''), name = String(fields.get('title') || '').trim(), competencyId = String(fields.get('competencyId') || '');
      const error = document.querySelector('#martin-plan-error');
      if (!validDate(day) || !name || name.length > 140 || (competencyId && !skill(competencyId))) { if (error) error.textContent = 'Vyplňte platný dátum a názov praxe.'; return; }
      if (day !== editingDate && model.calendar[day]) { if (error) error.textContent = 'Tento deň už má plán. Vyberte voľný deň alebo upravte pôvodný zápis.'; return; }
      delete model.calendar[editingDate]; model.calendar[day] = {title:name,place:String(fields.get('place') || '').slice(0,180),note:String(fields.get('note') || '').slice(0,6000),competencyId};
      planYear = schoolYear(day); persist(true); dialog.close(); render(); tell('Prax je uložená v kalendári a denníku.');
    }
    if (form.id === 'martin-reflection-form' && role === 'student' && validDate(editingDate)) { model.dailyReflections[editingDate] = String(fields.get('reflection') || '').slice(0,6000); persist(true); dialog.close(); render(); tell('Denná reflexia je uložená.'); }
  });
  dialog.addEventListener('cancel',event => { if (!notRecording()) event.preventDefault(); });
  dialog.addEventListener('close',() => { window.MartinAvatar?.clear(dialog); flush(); dialog.removeAttribute('class'); modalKind = ''; importCandidate = null; importAudioAssets = []; if (view === 'journal') render(); });
  let draggedDay = '';
  document.addEventListener('dragstart',event => { draggedDay = role === 'student' ? event.target.closest('[data-ms-drag-day]')?.dataset.msDragDay || '' : ''; if (draggedDay) event.dataTransfer.setData('text/plain',draggedDay); });
  document.addEventListener('dragend',() => { draggedDay = ''; });
  document.addEventListener('dragover',event => { if (draggedDay && event.target.closest('[data-ms-action="plan-edit"]')) event.preventDefault(); });
  document.addEventListener('drop',event => {
    const to = event.target.closest('[data-ms-action="plan-edit"]')?.dataset.value, from = draggedDay; draggedDay = '';
    if (!from || !to || from === to || role !== 'student' || !model.calendar[from] || !validDate(to)) return;
    event.preventDefault(); if (model.calendar[to]) { tell('Cieľový deň už má plán. Termín sa nezmenil.'); return; }
    model.calendar[to] = model.calendar[from]; delete model.calendar[from]; persist(true); render(); tell('Plánovaná prax je presunutá na ' + dateLabel(to) + '. Záznamy vykonanej práce zostali pri pôvodnom dni.');
  });
  let printDetails = [];
  window.addEventListener('beforeprint',() => { printDetails = [...root.querySelectorAll('details')].filter(el => !el.open); printDetails.forEach(el => { el.open = true; }); });
  window.addEventListener('afterprint',() => { printDetails.forEach(el => { if (el.isConnected) el.open = false; }); printDetails = []; });
  window.addEventListener('beforeunload',event => { flush(); if (recording || recordingRequest || mediaBusy || reflectionStudio?.busy() || storageIssues.size) { event.preventDefault(); event.returnValue = ''; } });
  window.addEventListener('pagehide',() => { flush(); ++recordingRequestToken; recordingRequest = false; recordingSection = ''; });
  document.addEventListener('visibilitychange',() => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('storage',event => {
    if (event.key !== PREFIX + recordKey(program.id) || event.newValue === storedVersions.get(program.id)) return;
    if (pendingStorage || recording || recordingRequest || mediaBusy || reflectionStudio?.busy() || dialog.open || storageProblem) { tell('Údaje sa zmenili v ďalšej karte. Pred obnovením stránky si stiahnite zálohu rozpracovaného zápisu.'); return; }
    try { if (!event.newValue) return; const next = validateRecord(JSON.parse(event.newValue),program); model = next; cached.set(program.id,model); storedVersions.set(program.id,event.newValue); render(); tell('Načítali sa zmeny uložené v ďalšej karte.'); }
    catch { tell('Zmeny z druhej karty sa nepodarilo overiť. Váš otvorený záznam zostáva zachovaný.'); }
  });
  function readRoute() {
    const search = new URLSearchParams(location.search), programId = search.get('odbor') || search.get('program');
    if (programId && programId !== program.id && programById(programId)) switchProgram(programId,false);
    let hash; try { hash = decodeURIComponent(location.hash.slice(1)); } catch { hash = ''; }
    reflectionStudio?.cancelSpeech(); reflectionStoryId = '';
    openSkillId = ''; scenarioId = ''; preparationTopicId = ''; preparationSkillId = ''; preparationSearch = ''; preparationHelp = false; journeyRecordId = ''; journeyStage = 'preparation';
    const route = Object.entries(viewHashes).find(([,value]) => value === hash);
    if (hash.startsWith('reflexia/') && model.guidedReflections[hash.slice('reflexia/'.length)]) { view = 'reflectionStudio'; reflectionStoryId = hash.slice('reflexia/'.length); }
    else if (hash.startsWith('zrucnost-') && skill(hash.slice(9))) { view = 'path'; openSkillId = hash.slice(9); menuFilter = 'all'; }
    else if (hash.startsWith('situacia-') && (program.scenarios || []).some(s => s.id === hash.slice(9))) { view = 'scenario'; scenarioId = hash.slice(9); }
    else if (hash.startsWith('priprava/hladat/')) { view = 'preparation'; const parts = hash.split('/'); preparationTopicId = practiceTopics().some(t => t.id === parts[2]) ? parts[2] : ''; preparationSearch = parts.slice(3).join('/').slice(0,160); }
    else if (hash.startsWith('priprava/uloha/') && skill(hash.slice('priprava/uloha/'.length))) { view = 'preparation'; preparationSkillId = hash.slice('priprava/uloha/'.length); preparationTopicId = topicForSkill(preparationSkillId)?.id || ''; }
    else if (hash.startsWith('priprava/cinnost/') && practiceTopics().some(t => t.id === hash.slice('priprava/cinnost/'.length))) { view = 'preparation'; preparationTopicId = hash.slice('priprava/cinnost/'.length); }
    else if (hash.startsWith('zmena/') && model.practices.some(p => p.id === hash.slice('zmena/'.length))) { view = 'day'; selectedPracticeId = hash.slice('zmena/'.length); }
    else if (hash.startsWith('krok/') && ['preparation','practice','reflection','review'].includes(hash.split('/')[1])) { view = 'journey'; journeyStage = hash.split('/')[1]; journeyRecordId = model.practices.some(p => p.id === hash.split('/')[2]) ? hash.split('/')[2] : ''; }
    else view = route ? route[0] : 'path';
    if (view === 'teacher') role = 'teacher'; else if (view === 'leader') role = 'leader';
    render();
  }
  window.addEventListener('hashchange',() => { if (notRecording()) { flush(); readRoute(); } else writeRoute(true); });
  window.addEventListener('popstate',() => { if (notRecording()) { flush(); readRoute(); } else writeRoute(true); });
  reflectionStudio = window.MartinReflectionStudio.create({
    getContext:() => ({program,model,storyId:reflectionStoryId,role}),
    externalBusy:() => !!(recording || recordingRequest || mediaBusy),
    save:immediate => { persist(immediate); return !storageProblem && !invalidRaw; },
    companion:practiceCompanion,
    goalButton:avatarGoalButton,
    render:() => render(), tell, today:dateStamp,
    openStory:id => { reflectionStoryId = id; go('reflectionStudio'); }
  });
  if (window.MartinGuide?.create) guide = window.MartinGuide.create({
    getContext:() => ({program:{...program,dictionary:dictionaryEntries()},programs,role,view,hasActivePractice:!!resumePractice(),activeStage:resumePractice()?.status || '',recording:!!(recording || recordingRequest || mediaBusy || reflectionStudio?.busy())}),
    navigate:runGuideAction,
    beforeInteract:() => { stopTaskReading(); reflectionStudio?.cancelSpeech(); }
  });
  document.addEventListener('keydown',event => { if (event.key === 'Escape') { const menu = document.querySelector('.ms-app-menu[open]'); if (menu) { menu.open = false; menu.querySelector('summary')?.focus(); } } });
  readRoute(); writeRoute(true);
})();
