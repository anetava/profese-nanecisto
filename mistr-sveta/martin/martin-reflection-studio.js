/* Guided reflection UI. Personal answers stay in the current local school profile. */
(() => {
  'use strict';
  const Model = window.MartinReflectionModel;
  const Media = window.MartinReflectionMedia;
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ids = ['activity','success','challenge','next','assessment'];
  const now = () => new Date().toISOString();
  const dateLabel = day => new Date(day + 'T12:00:00').toLocaleDateString('sk-SK',{day:'numeric',month:'long',year:'numeric'});
  const button = (action,label,value = '',cls = 'button',attrs = '') => '<button type="button" class="' + cls + '" data-ms-action="' + action + '" data-value="' + esc(value) + '" ' + attrs + '>' + esc(label) + '</button>';
  const blankAnswer = () => ({text:'',choice:'',audioId:'',audioMime:'',audioSeconds:0});
  const validDay = value => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return Number.isFinite(date.getTime()) && [date.getUTCFullYear(),String(date.getUTCMonth()+1).padStart(2,'0'),String(date.getUTCDate()).padStart(2,'0')].join('-') === value;
  };
  const audio = (answer,label = 'Hlasová odpoveď') => answer?.audioId ? '<div class="ms-reflection-audio"><span>' + esc(label) + '</span><audio controls preload="none" data-rf-audio="' + esc(answer.audioId) + '" aria-label="' + esc(label) + '"></audio></div>' : '';
  const topicsFor = program => window.MartinPracticeTopics?.[program.id] || [];

  function create(options) {
    let mode = 'voice', selectedTopic = '', activeRecorder = null, microphonePending = false, processing = false;
    let recognition = null, recognitionToken = 0, microphoneToken = 0, dictationSession = null, lastSaved = true, lastOpenedId = '';
    const ctx = () => options.getContext();
    const story = () => ctx().model.guidedReflections?.[ctx().storyId] || null;
    const busy = () => !!(activeRecorder || microphonePending || processing || recognition);
    const locked = s => !!(s?.practiceId && ['pending','approved'].includes(ctx().model.practices.find(p => p.id === s.practiceId)?.status));
    function guard() {
      if (busy() || options.externalBusy?.()) { options.tell('Najskôr zastavte a uložte nahrávanie alebo diktovanie.'); return false; }
      if (ctx().role !== 'student') { options.tell('Vlastnú reflexiu otvoríte v pohľade žiaka.'); return false; }
      return true;
    }
    function editable() { const s = story(); return !!s && !locked(s) && ctx().role === 'student'; }
    function answering() { return editable() && story().status === 'draft'; }
    function questions(s = story()) {
      const {program,model} = ctx(), p = s?.practiceId ? model.practices.find(p => p.id === s.practiceId) : null;
      return Model.buildQuestions({program,competencyId:s?.competencyId || '',level:p?.level || 1,originalGoal:p?.preparation.note || ''});
    }
    function save(immediate = false) { const s = story(); if (s) s.updatedAt = now(); lastSaved = options.save(immediate) !== false; return lastSaved; }
    function refresh(focus = false) {
      options.render();
      if (focus) { const el = document.querySelector('#ms-reflection-question-title'); el?.focus({preventScroll:true}); el?.scrollIntoView({block:'start'}); }
    }
    function setStep(index) {
      if (!guard() || !answering() || !Number.isInteger(index) || index < 0 || index > 5) return;
      story().step = index; save(true); refresh(true);
    }
    function open(day,practiceId = '') {
      if (!guard()) return;
      if (!validDay(day)) { options.tell('Vyberte platný dátum reflexie.'); return; }
      const {program,model} = ctx(), p = practiceId ? model.practices.find(p => p.id === practiceId && p.day === day) : null;
      if (practiceId && !p) { options.tell('Tento záznam nepatrí do otvoreného dňa a odboru.'); return; }
      const id = p ? 'practice:' + p.id : 'day:' + day;
      model.guidedReflections ||= {};
      if (!model.guidedReflections[id]) {
        if (p && ['pending','approved'].includes(p.status)) { options.tell('Odovzdaný výkon má uloženú pôvodnú reflexiu v denníku. K dnešnému dňu môžete pridať novú samostatnú reflexiu.'); return; }
        const answers = Object.fromEntries(ids.map(key => [key,blankAnswer()]));
        if (p) {
          answers.activity.text = p.work.note;
          answers.success.text = p.reflection.success;
          answers.challenge.text = p.reflection.improve;
          answers.next.text = p.reflection.next;
          answers.assessment.choice = ({'1':'supported','2':'independent','3':'explained'})[p.reflection.selfLevel] || '';
        }
        model.guidedReflections[id] = {id,day,practiceId:p?.id || '',competencyId:p?.competencyId || '',sourceType:p ? 'practice' : 'general',status:'draft',step:0,createdAt:now(),updatedAt:now(),completedAt:'',answers};
      }
      mode = 'voice'; selectedTopic = ''; lastOpenedId = id; lastSaved = options.save(true) !== false;
      options.openStory(id);
    }
    function openExisting(id) {
      if (!guard() || !ctx().model.guidedReflections?.[id]) return;
      if (lastOpenedId !== id) { mode = 'voice'; selectedTopic = ''; }
      lastOpenedId = id; options.openStory(id);
    }
    function summaryMarkup(s,withEdits = false) {
      return '<div class="ms-reflection-summary">' + questions(s).steps.map((q,index) => {
        const a = s.answers[q.id], text = Model.answerText(q.id,a);
        return '<div><h3>' + esc(q.title) + '</h3>' + (text ? '<p class="ms-reflection-verbatim">' + esc(text) + '</p>' : '') + audio(a,q.title + ' · hlasová odpoveď') + (!text && !a.audioId ? '<p>Ešte bez odpovede.</p>' : '') + (withEdits ? button('rf-step','Upraviť odpoveď',index,'text-link') : '') + '</div>';
      }).join('') + '</div>';
    }
    function growthMarkup() {
      const {program,model} = ctx(), topics = topicsFor(program), stats = Model.summarize({program,topics,stories:model.guidedReflections,practices:model.practices});
      const profession = program.id === '6445-h' ? 'chef' : program.id === '6444-h' ? 'waiter' : 'hotel';
      const image = '<img src="photos/reflection-characters.png?v=20261228-martin7" alt="" decoding="async">';
      return '<aside class="ms-growth-card" aria-label="Môj pokrok v portfóliu"><div class="ms-growth-figure" data-profession="' + profession + '" data-fill="' + Math.min(6,stats.coveredTopics) + '" aria-hidden="true"><div class="ms-growth-base">' + image + '</div><div class="ms-growth-colour">' + image + '</div></div><div class="ms-growth-copy"><span class="ey">Moja postava · ' + esc(program.title) + '</span><h2>Vidím svoj posun</h2>' + (options.goalButton ? options.goalButton() : '') + '<strong class="ms-growth-total">' + stats.coveredTopics + ' zo ' + stats.totalTopics + ' oblastí</strong><progress max="' + Math.max(1,stats.totalTopics) + '" value="' + stats.coveredTopics + '" aria-label="Oblasti s dokončenou vlastnou reflexiou"></progress><p>Postavu vyfarbujú oblasti, ku ktorým už máte vlastnú dokončenú reflexiu.</p><div class="ms-growth-counts"><span><b>' + stats.completed + '</b> reflexií</span><span><b>' + stats.representedSkills + '</b> zručností s reflexiou</span><span><b>' + stats.confirmedSkills + '</b> zručností s lokálnym posúdením</span></div></div><details class="ms-growth-topics"><summary>Čo už mám zachytené</summary><ul>' + topics.map(t => {
        const n = t.competencyIds.filter(id => stats.representedSkillIds.includes(id)).length;
        return '<li data-state="' + (n ? 'started' : 'empty') + '"><span class="ms-growth-topic-mark">' + (n ? '✓' : '○') + '</span><span><strong>' + esc(t.title) + '</strong><small>' + n + ' z ' + t.competencyIds.length + ' zručností s reflexiou</small></span></li>';
      }).join('') + '</ul></details>' + (stats.badges.length ? '<div class="ms-reflection-badges" aria-label="Moje míľniky">' + stats.badges.map(b => '<span class="ms-reflection-badge" title="' + esc(b.description) + '">' + esc(b.title) + '</span>').join('') + '</div>' : '') + '<p class="ms-growth-note">Vyfarbenie ukazuje pokrytie skúseností. Potvrdené praktické úrovne nájdete osobitne v portfóliu.</p></aside>';
    }
    function contextMarkup(s) {
      const {program,model} = ctx(), c = program.competencies.find(c => c.id === s.competencyId);
      const origin = {practice:'Prax / praktický nácvik',simulation:'Modelová situácia',learning:'Učenie a príprava',general:'Vlastná skúsenosť'}[s.sourceType];
      let html = '<div class="ms-reflection-context"><span class="ey">' + esc(dateLabel(s.day)) + ' · ' + esc(origin) + '</span><strong>' + esc(c?.title || 'Reflexia dňa · zručnosť môžete priradiť') + '</strong>';
      if (!s.practiceId && !locked(s) && s.status === 'draft') {
        const topics = topicsFor(program), topic = topics.find(t => t.id === selectedTopic);
        html += '<details class="ms-reflection-linker"><summary>' + (c ? 'Zmeniť súvisiacu zručnosť' : 'Priradiť zručnosť a vyfarbovať postavu') + '</summary><p>Vyberte činnosť, ktorej sa táto skúsenosť týka.</p><div class="ms-reflection-topic-choices">' + topics.map(t => button('rf-topic',t.title,t.id,'button','aria-pressed="' + (t.id === selectedTopic) + '"')).join('') + '</div>' + (topic ? '<label>Konkrétna zručnosť<select id="ms-reflection-skill"><option value="">Vyberte zručnosť</option>' + topic.competencyIds.map(id => program.competencies.find(c => c.id === id)).filter(Boolean).map(c => '<option value="' + esc(c.id) + '"' + (c.id === s.competencyId ? ' selected' : '') + '>' + esc(c.title) + '</option>').join('') + '</select></label>' : '') + '<label>Kde vznikla skúsenosť?<select id="ms-reflection-source">' + Object.entries({general:'Vlastná skúsenosť',practice:'Prax / praktický nácvik',simulation:'Modelová situácia',learning:'Učenie a príprava'}).map(([id,label]) => '<option value="' + id + '"' + (s.sourceType === id ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label><p class="meta">Reflexiu môžete uložiť aj bez priradenej zručnosti a doplniť ju neskôr.</p></details>';
      }
      const p = s.practiceId ? model.practices.find(p => p.id === s.practiceId) : null;
      if (p?.preparation?.note) html += '<details><summary>Môj cieľ pred praxou</summary><p>' + esc(p.preparation.note) + '</p></details>';
      if (!s.practiceId && model.dailyReflections[s.day]?.trim()) html += '<details><summary>Pôvodná poznámka k tomuto dňu</summary><p class="ms-reflection-verbatim">' + esc(model.dailyReflections[s.day]) + '</p></details>';
      if (p?.reflection?.audio) html += '<details><summary>Pôvodná hlasová reflexia</summary><audio controls preload="none" src="' + esc(p.reflection.audio) + '"></audio><p>Pôvodná nahrávka zostáva zachovaná. Nové otázky majú vlastné odpovede.</p></details>';
      return html + '</div>';
    }
    function questionMarkup(s,q) {
      const a = s.answers[q.id], on = activeRecorder?.stepId === q.id, rec = activeRecorder;
      const count = Model.completion(s.answers), captured = count.steps[q.id], waiting = busy(), disabled = waiting ? ' disabled' : '';
      const recordClass = 'ms-reflection-record' + ((captured && !on) || microphonePending || processing ? ' is-secondary' : '');
      const nextClass = !waiting && (mode !== 'voice' || captured) ? 'button primary' : 'button';
      let support = '';
      let body = '<div class="ms-reflection-mode" role="group" aria-label="Ako chcem odpovedať">' + [['voice','Hlasom'],['text','Písomne'],['choice','Výber']].map(([id,label]) => button('rf-mode',label,id,'button','aria-pressed="' + (mode === id) + '"' + disabled)).join('') + '</div>';
      if (mode === 'voice') {
        body += '<div class="ms-reflection-voice"><p>Stačí krátka odpoveď. Počas nahrávania si môžete dať pauzu.</p>' + (on ? button('rf-stop','Zastaviť a uložiť odpoveď','','ms-reflection-record','aria-pressed="true"') + '<div class="actions">' + button('rf-pause',rec.paused ? 'Pokračovať v nahrávaní' : 'Dať si pauzu','','button') + button('rf-cancel-record','Zrušiť túto nahrávku','','text-link') + '</div>' : button('rf-record',microphonePending ? 'Čakám na mikrofón…' : processing ? 'Ukladám odpoveď…' : a.audioId ? 'Nahrať novú odpoveď' : 'Nahrať moju odpoveď','',recordClass,'aria-pressed="false"' + disabled)) + '<p id="ms-reflection-voice-status" class="ms-reflection-voice-status" role="status">' + (on ? 'Nahrávam…' : 'Mikrofón sa zapne až po stlačení tlačidla. Najviac 60 sekúnd.') + '</p>' + audio(a,q.title + ' · moja nahrávka') + (a.audioId ? button('rf-remove-audio','Odobrať nahrávku',q.id,'text-link',disabled) : '') + '</div>';
        if (microphonePending) body += '<div class="actions">' + button('rf-cancel-microphone','Zrušiť čakanie a odpovedať písomne','','button primary') + '</div><p class="meta">Doterajšie odpovede zostanú zachované.</p>';
      } else if (mode === 'text') {
        body += '<div class="ms-reflection-input"><label for="ms-reflection-text">Moja odpoveď</label><textarea id="ms-reflection-text" data-rf-text="' + q.id + '" maxlength="6000" placeholder="' + esc(q.starters[0]) + '"' + (recognition ? ' readonly' : '') + '>' + esc(a.text) + '</textarea></div>';
        if (window.SpeechRecognition || window.webkitSpeechRecognition) {
          const dictate = '<p class="meta">Prepis zabezpečuje prehliadač; môže zvuk odoslať svojej službe. Text si pred dokončením skontrolujte.</p><div class="actions">' + button(recognition ? 'rf-dictation-stop' : 'rf-dictation',recognition ? 'Ukončiť diktovanie' : 'Nadiktovať text','','button primary',waiting && !recognition ? 'disabled' : '') + '</div><p id="ms-reflection-dictation-status" role="status">' + (recognition ? 'Počúvam…' : '') + '</p>';
          if (recognition) body += '<div class="ms-reflection-dictation is-active">' + dictate + '</div>';
          else support += '<details class="ms-reflection-dictation"><summary>Nadiktovať namiesto písania</summary>' + dictate + '</details>';
        }
      } else {
        body += '<p>Vyberte, čo vystihuje Vašu skúsenosť.</p><div class="ms-reflection-choices">' + q.choices.map(c => button('rf-choice',c.label,c.id,'ms-reflection-choice','aria-pressed="' + (a.choice === c.id) + '"')).join('') + '</div>' + button('rf-mode','Doplniť vlastnými slovami','text','text-link');
      }
      support += '<details class="ms-reflection-hint"><summary>Pomôžte mi rozbehnúť odpoveď</summary><p>Môžete začať jednou z viet a doplniť ju svojou skúsenosťou:</p><ul>' + q.starters.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' + (q.id === 'success' && questions(s).context.criteria.length ? '<p>Pri tejto úlohe si môžete všimnúť:</p><ul>' + questions(s).context.criteria.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '') + '</details>';
      const text = Model.answerText(q.id,a);
      if ((mode !== 'text' && text) || (mode !== 'voice' && a.audioId)) support += '<details class="ms-reflection-answer-preview"><summary>Moja doterajšia odpoveď</summary>' + (text ? '<p class="ms-reflection-verbatim">' + esc(text) + '</p>' : '') + audio(a) + '</details>';
      return '<section class="ms-reflection-question"><span class="ey">Otázka ' + (s.step + 1) + ' z 5</span><h1 id="ms-reflection-question-title" tabindex="-1">' + esc(q.question) + '</h1>' + (window.speechSynthesis ? button('rf-read','Prečítať otázku','','text-link',disabled) : '') + body + '<p id="ms-reflection-feedback" class="ms-reflection-feedback" role="status">' + (captured ? 'Odpoveď je zachytená. Môžete pokračovať.' : 'Stačí krátka vlastná odpoveď alebo výber možnosti.') + '</p><div class="ms-reflection-actions">' + (s.step ? button('rf-step','Predchádzajúca otázka',s.step-1,'text-link',disabled) : '') + button('rf-next',s.step === 4 ? 'Skontrolovať reflexiu' : 'Ďalšia otázka →','',nextClass,waiting || !captured ? 'disabled' : '') + '</div>' + support + '</section>';
    }
    function finishMarkup(s,review = false) {
      const {program} = ctx(), c = program.competencies.find(c => c.id === s.competencyId);
      const isLocked = locked(s), complete = s.status === 'complete';
      if (isLocked && !complete) return '<section class="ms-reflection-finish"><span class="ey">Rozpracovaná reflexia k odovzdanému výkonu</span><h1 id="ms-reflection-question-title" tabindex="-1">Uložené odpovede si môžete prezrieť.</h1><p>Výkon už bol odovzdaný na posúdenie. Táto reflexia pri ňom zostala rozpracovaná a teraz je dostupná na čítanie. Ďalšiu skúsenosť môžete zachytiť v samostatnej reflexii dňa.</p>' + summaryMarkup(s) + '<div class="ms-reflection-actions">' + button('go','Späť do denníka','journal','button primary') + button('day-reflection','Otvoriť samostatnú reflexiu dňa',s.day,'text-link') + '</div></section>';
      return '<section class="ms-reflection-finish"><div class="ms-reflection-finish-mark" aria-hidden="true">' + (complete ? '✓' : '5') + '</div><span class="ey">' + (complete ? (lastSaved ? 'Moja reflexia je v portfóliu' : 'Reflexia je zatiaľ v tejto karte') : 'Moja skúsenosť v piatich odpovediach') + '</span><h1 id="ms-reflection-question-title" tabindex="-1">' + (complete ? 'Tento posun už viete ukázať.' : 'Takto vyzerá Vaša reflexia.') + '</h1><p>' + (complete ? 'Máte zachytené, čomu ste sa venovali, čo ste zistili a čo skúsite nabudúce.' : 'Prejdite si svoje odpovede. Potom ich jedným tlačidlom uložíte do portfólia.') + '</p>' + (c ? '<div class="ms-reflection-finish-highlight"><span>Súvisiaca zručnosť</span><strong>' + esc(c.title) + '</strong></div>' : '<p>Táto reflexia zatiaľ nemá priradenú zručnosť. Môžete ju priradiť pri úprave a prepojiť ju s postavou.</p>') + (complete ? '<details class="ms-reflection-saved-answers"><summary>Pozrieť uložené odpovede</summary>' + summaryMarkup(s) + '</details>' : summaryMarkup(s,review && !isLocked)) + '<div class="ms-reflection-actions">' + (complete ? button('go','Pozrieť moje portfólio','portfolio','button primary') + (!isLocked ? button('rf-edit','Upraviť reflexiu','','text-link') : '') + (s.practiceId && !isLocked ? button('submit-reflected-practice','Pripraviť výkon na posúdenie',s.practiceId,'button') : '') : button('rf-finish','Uložiť reflexiu do portfólia','','button primary') + button('rf-step','Späť k otázkam',0,'text-link')) + '</div>' + (complete ? '<p class="meta">Vlastná reflexia je súčasťou portfólia. Posúdenie praktického výkonu zostáva samostatným krokom.</p>' : '') + '</section>';
    }
    function foldedSupport(s,q,withProgress = true) {
      const complete = Model.completion(s.answers);
      const context = '<details class="ms-reflection-fold" id="ms-reflection-context-fold"><summary>' + (s.practiceId ? 'Moja úloha a cieľ' : 'Deň a súvisiaca zručnosť') + '</summary>' + contextMarkup(s) + '</details>';
      if (!withProgress) return '<div class="ms-reflection-secondary">' + context + '</div>';
      const stepper = '<ol class="ms-reflection-steps" aria-label="Priebeh reflexie">' + q.steps.map((step,i) => '<li data-state="' + (s.status !== 'complete' && s.step === i ? 'current' : complete.steps[step.id] ? 'done' : 'next') + '"><button type="button" data-ms-action="rf-step" data-value="' + i + '"' + (busy() || locked(s) || s.status === 'complete' ? ' disabled' : s.step === i ? ' aria-current="step"' : '') + '><span aria-hidden="true">' + (complete.steps[step.id] ? '✓' : i+1) + '</span><small>' + esc(step.title) + '</small></button></li>').join('') + '</ol>';
      return '<div class="ms-reflection-secondary">' + context + '<details class="ms-reflection-fold" id="ms-reflection-progress-fold"><summary>Moje odpovede a pokrok</summary>' + stepper + '<p class="meta">Hlasové odpovede zostávajú v zariadení. Stiahnutá záloha obsahuje aj nahrávky.</p></details></div>';
    }
    function render() {
      const s = story();
      if (!s) return '<header class="ms-reflection-heading"><h1>Moja reflexia</h1><p>Otvorte deň v denníku alebo reflexiu ku konkrétnej praxi.</p></header>' + button('go','Otvoriť denník','journal','button primary');
      const q = questions(s), complete = s.status === 'complete';
      const saveNote = '<p class="ms-reflection-save-note">Vaše odpovede sa priebežne ukladajú v tomto prehliadači.</p>';
      if (complete) return '<section class="ms-reflection ms-reflection-complete">' + growthMarkup() + '<div class="ms-reflection-main">' + finishMarkup(s) + foldedSupport(s,q,false) + saveNote + '</div></section>';
      const review = locked(s) || s.step === 5;
      return '<section class="ms-reflection ms-reflection-vivid ms-reflection-focused' + (review ? ' ms-reflection-review' : '') + '">' + (options.companion ? options.companion() : growthMarkup()) + '<div class="ms-reflection-main">' + (review ? finishMarkup(s,!locked(s)) : questionMarkup(s,q.steps[s.step])) + foldedSupport(s,q) + saveNote + '</div></section>';
    }
    function portfolioMarkup(extraMarkup = '') {
      const {program,model} = ctx(), entries = Object.values(model.guidedReflections || {}).filter(s => s.status === 'complete' && Model.completion(s.answers).complete).sort((a,b) => b.day.localeCompare(a.day) || b.completedAt.localeCompare(a.completedAt));
      const main = '<div class="ms-portfolio-workspace"><div class="ms-portfolio-reflections"><header class="ms-reflection-heading"><span class="ey">Moje skúsenosti</span><h2>Čo o svojej práci už viem povedať</h2><p>Vlastné reflexie sa tu objavia hneď po dokončení. Ku každej sa môžete vrátiť a vypočuť si svoju odpoveď.</p></header>' + (entries.length ? '<div class="ms-reflection-portfolio">' + entries.map(s => '<article class="ms-reflection-entry" id="reflection-' + esc(s.id) + '"><header><span class="ey">' + esc(dateLabel(s.day)) + ' · vlastná reflexia</span><h3>' + esc(program.competencies.find(c => c.id === s.competencyId)?.title || 'Moja skúsenosť z tohto dňa') + '</h3><small>' + esc({practice:'Prax / praktický nácvik',simulation:'Modelová situácia',learning:'Učenie a príprava',general:'Vlastná skúsenosť'}[s.sourceType]) + '</small></header><div class="ms-reflection-entry-body"><strong>Môj ďalší krok</strong><p class="ms-reflection-verbatim">' + esc(Model.answerText('next',s.answers.next) || 'Zachytený v hlasovej odpovedi.') + '</p>' + audio(s.answers.next,'Môj ďalší krok · hlasová odpoveď') + '<details><summary>Všetkých päť odpovedí</summary>' + summaryMarkup(s) + '</details></div><footer>' + button('rf-open','Otvoriť reflexiu',s.id,'button') + '<span>Vlastné hodnotenie skúsenosti</span></footer></article>').join('') + '</div>' : '<section class="ms-help-card"><h3>Prvý posun si môžete zachytiť už dnes.</h3><p>Sprievodca sa Vás opýta na prácu, výsledok a ďalší krok. Stačia krátke odpovede.</p>' + button('day-reflection','Vytvoriť dnešnú reflexiu',options.today(),'button primary') + '</section>') + '</div>' + extraMarkup + '</div>';
      return '<section class="ms-reflection ms-reflection-portfolio-section">' + growthMarkup() + main + '</section>';
    }
    function storyRead(s) { return '<div class="ms-reflection-read"><h3>Vedená reflexia · ' + (s.status === 'complete' ? 'dokončená' : 'rozpracovaná') + '</h3>' + summaryMarkup(s) + (ctx().role === 'student' ? button('rf-open','Otvoriť reflexiu',s.id,'text-link') : '') + '</div>'; }
    function speakQuestion() {
      if (!guard() || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
      const s = story(); if (!s || s.step > 4) return;
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(questions(s).steps[s.step].question);
      speech.lang = 'sk-SK'; speech.rate = .92;
      const voice = window.speechSynthesis.getVoices().find(v => /^sk(?:-|_)/i.test(v.lang)); if (voice) speech.voice = voice;
      speech.onerror = () => options.tell('Otázka zostáva napísaná na obrazovke. Hlasové čítanie nie je teraz dostupné.');
      window.speechSynthesis.speak(speech);
    }
    function sameStory(target) { const c = ctx(); return c.program.id === target.programId && c.storyId === target.storyId && c.model.guidedReflections?.[target.storyId] === target.story; }
    function sameTarget(target) { return sameStory(target) && ids[target.story.step] === target.stepId && target.story.answers[target.stepId] === target.answer; }
    function cancelMicrophone(silent = false) {
      if (!microphonePending) return;
      ++microphoneToken; microphonePending = false;
      if (!silent) { mode = 'text'; options.tell('Čakanie na mikrofón je zrušené. Môžete odpovedať písomne alebo výberom.'); refresh(); }
    }
    function recorderStatus() {
      const r = activeRecorder, el = document.querySelector('#ms-reflection-voice-status'); if (!r || !el) return;
      const elapsed = Math.max(0,Date.now() - r.started - r.pausedTotal - (r.paused ? Date.now() - r.pauseAt : 0));
      el.textContent = (r.paused ? 'Pauza · ' : 'Nahrávam · ') + Math.floor(elapsed/1000) + ' / 60 s. ' + (r.paused ? 'Môžete pokračovať alebo odpoveď uložiť.' : 'Hovorte vlastným tempom.');
      if (elapsed >= 60000 || Date.now() - r.started >= 180000) stopRecording(false);
    }
    async function recordAnswer() {
      if (!guard() || !answering()) return;
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || typeof Media?.put !== 'function') { options.tell('Nahrávanie tento prehliadač nepodporuje. Môžete odpovedať textom alebo výberom.'); mode = 'text'; refresh(); return; }
      window.speechSynthesis?.cancel();
      const s = story(), stepId = ids[s.step], target = {programId:ctx().program.id,storyId:s.id,story:s,stepId,answer:s.answers[stepId]};
      if (!stepId) return;
      const requestToken = ++microphoneToken;
      microphonePending = true; refresh(); let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
        if (requestToken !== microphoneToken) { stream.getTracks().forEach(track => track.stop()); return; }
        if (!sameTarget(target) || !answering()) throw new Error('Záznam sa medzitým zmenil. Skúste odpoveď nahrať znova.');
        const mime = ['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm'].find(t => MediaRecorder.isTypeSupported(t));
        const recorder = new MediaRecorder(stream,{...(mime ? {mimeType:mime} : {}),audioBitsPerSecond:24000});
        const r = {...target,recorder,stream,chunks:[],size:0,started:Date.now(),paused:false,pausedTotal:0,pauseAt:0,cancelled:false,tooLarge:false,timer:null};
        activeRecorder = r; microphonePending = false;
        recorder.ondataavailable = event => { if (activeRecorder !== r || !event.data?.size) return; r.chunks.push(event.data); r.size += event.data.size; if (r.size > 2*1024*1024) { r.tooLarge = true; stopRecording(false); } };
        recorder.onerror = () => { if (activeRecorder !== r) return; options.tell('Nahrávanie sa prerušilo. Skúste krátku odpoveď znova alebo zvoľte text.'); r.cancelled = true; stopRecording(true); };
        recorder.onstop = async () => {
          clearInterval(r.timer); r.stream.getTracks().forEach(track => track.stop());
          if (activeRecorder !== r) return;
          activeRecorder = null; processing = true;
          try {
            if (r.cancelled) { options.tell('Nová nahrávka je zrušená. Predchádzajúca odpoveď zostáva zachovaná.'); return; }
            if (r.tooLarge) throw new Error('Nahrávka je príliš veľká. Skúste kratšiu odpoveď.');
            if (!sameTarget(r) || !answering()) throw new Error('Cieľ nahrávky sa zmenil. Pôvodný zápis zostáva zachovaný.');
            const blob = new Blob(r.chunks,{type:recorder.mimeType || mime || 'audio/webm'});
            if (blob.size < 50) throw new Error('Nahrávka je prázdna. Skúste to znova alebo odpovedzte textom.');
            const seconds = Math.min(60,Math.max(0,(Date.now()-r.started-r.pausedTotal-(r.paused ? Date.now()-r.pauseAt : 0))/1000));
            const stored = await Media.put(r.programId,blob,{seconds});
            if (!sameTarget(r) || !answering()) throw new Error('Nahrávku sa nepodarilo pripojiť k otvorenej odpovedi.');
            Object.assign(r.answer,stored); save(true); options.tell(lastSaved ? 'Hlasová odpoveď je uložená. Môžete si ju vypočuť alebo pokračovať.' : 'Nahrávka je zachytená, ale zápis sa nepodarilo uložiť. Stiahnite si zálohu.');
          } catch (error) { options.tell(error.message || 'Nahrávku sa nepodarilo uložiť. Textové odpovede zostávajú zachované.'); }
          finally { processing = false; if (sameTarget(r)) refresh(); }
        };
        recorder.start(1000); r.timer = setInterval(recorderStatus,500); refresh(); recorderStatus();
      } catch (error) {
        stream?.getTracks().forEach(t => t.stop());
        if (requestToken !== microphoneToken) return;
        microphonePending = false; activeRecorder = null;
        options.tell(error.name === 'NotAllowedError' ? 'Mikrofón nebol povolený. Môžete odpovedať písomne alebo výberom.' : error.message || 'Mikrofón nie je dostupný.'); mode = 'text'; refresh();
      }
    }
    function stopRecording(cancel = false) {
      const r = activeRecorder; if (!r) return;
      r.cancelled ||= cancel;
      if (r.recorder.state !== 'inactive') r.recorder.stop();
    }
    function pauseRecording() {
      const r = activeRecorder; if (!r) return;
      try { if (r.paused) { r.recorder.resume(); r.pausedTotal += Date.now()-r.pauseAt; r.paused = false; } else { r.recorder.pause(); r.pauseAt = Date.now(); r.paused = true; } refresh(); recorderStatus(); }
      catch { options.tell('Pauza v tomto prehliadači nie je dostupná. Odpoveď môžete zastaviť a uložiť.'); }
    }
    function updateTextFeedback() {
      const s = story(); if (!s) return;
      const complete = Model.completion(s.answers), el = document.querySelector('#ms-reflection-feedback');
      const feedback = complete.steps[ids[s.step]] ? 'Odpoveď je zachytená. Môžete pokračovať.' : 'Stačí krátka vlastná odpoveď alebo výber možnosti.';
      if (el && el.textContent !== feedback) el.textContent = feedback;
      const next = document.querySelector('[data-ms-action="rf-next"]'), captured = !!complete.steps[ids[s.step]];
      if (next) { next.disabled = busy() || !captured; next.className = !busy() && (mode !== 'voice' || captured) ? 'button primary' : 'button'; }
    }
    function startDictation() {
      if (!guard() || !answering()) return;
      const Speech = window.SpeechRecognition || window.webkitSpeechRecognition; if (!Speech) return;
      window.speechSynthesis?.cancel();
      const s = story(), key = ids[s.step]; if (!key) return;
      const target = {programId:ctx().program.id,storyId:s.id,story:s,stepId:key,answer:s.answers[key]}, initial = s.answers[key].text;
      const token = ++recognitionToken, recognizer = new Speech(), accepted = new Map();
      recognition = recognizer; recognizer.lang = 'sk-SK'; recognizer.continuous = true; recognizer.interimResults = true;
      let timer = null, stopTimer = null, stopping = false;
      const current = () => token === recognitionToken && recognition === recognizer;
      function finishRecognition(render = true) {
        clearTimeout(timer); clearTimeout(stopTimer);
        if (!current()) return;
        recognition = null; dictationSession = null; ++recognitionToken;
        if (sameTarget(target) && answering()) { save(true); if (render) refresh(); }
      }
      function abortRecognition(render = true) {
        if (!current()) return;
        finishRecognition(render);
        try { recognizer.abort(); } catch { /* Already ended; accepted text is retained. */ }
      }
      function requestStop() {
        if (!current() || stopping) return;
        stopping = true;
        try { recognizer.stop(); }
        catch { abortRecognition(); return; }
        // A failed speech service must not leave the student's text read-only.
        if (current()) stopTimer = setTimeout(() => abortRecognition(),2500);
      }
      dictationSession = {stop:requestStop,abort:abortRecognition};
      recognizer.onresult = event => {
        if (!current() || !sameTarget(target) || !answering()) return;
        let interim = '';
        for (let i = 0; i < event.results.length; i++) { const item = event.results[i], text = String(item[0]?.transcript || '').trim(); if (item.isFinal) accepted.set(i,text); else interim += text + ' '; }
        const speechText = [...accepted.entries()].sort((a,b) => a[0]-b[0]).map(([,text]) => text).join(' ');
        target.answer.text = [initial,speechText].filter(Boolean).join(initial ? '\n' : '').slice(0,6000);
        save(); const field = document.querySelector('#ms-reflection-text'); if (field) field.value = target.answer.text;
        const status = document.querySelector('#ms-reflection-dictation-status'); if (status) status.textContent = interim || 'Prepisujem Vašu odpoveď…'; updateTextFeedback();
      };
      recognizer.onerror = event => {
        if (!current()) return;
        options.tell(event.error === 'not-allowed' ? 'Diktovanie nemá povolený mikrofón. Text môžete napísať alebo uložiť hlasovú nahrávku.' : 'Diktovanie sa prerušilo. Zachytený text si môžete upraviť.');
        abortRecognition();
      };
      recognizer.onend = () => finishRecognition();
      try { recognizer.start(); if (current()) { timer = setTimeout(requestStop,60000); refresh(); } }
      catch { abortRecognition(); options.tell('Diktovanie nie je dostupné. Text môžete napísať.'); }
    }
    async function finish() {
      if (!guard() || !answering()) return;
      const s = story(), complete = Model.completion(s.answers);
      if (!complete.complete) { s.step = ids.indexOf(complete.firstMissing); options.tell('Ešte chýba odpoveď na túto otázku. Môžete hovoriť, písať alebo vybrať možnosť.'); save(); refresh(true); return; }
      const target = {programId:ctx().program.id,storyId:s.id,story:s};
      let missingAudioStep = -1;
      processing = true;
      try {
        for (const [index,key] of ids.entries()) {
          const a = s.answers[key];
          if (!a.audioId) continue;
          try {
            const clip = await Media.get(target.programId,a.audioId);
            if (!clip) throw new Error('Táto hlasová odpoveď v zariadení chýba. Môžete ju obnoviť zo zálohy, nahrať znova alebo odobrať nahrávku a odpovedať textom či výberom.');
          } catch (error) { missingAudioStep = index; throw error; }
          if (!sameStory(target) || !answering()) throw new Error('Otvorený záznam sa zmenil. Reflexiu dokončite v jej pôvodnom dni a odbore.');
        }
        if (!sameStory(target) || !answering()) throw new Error('Otvorený záznam sa zmenil. Reflexiu dokončite v jej pôvodnom dni a odbore.');
        s.status = 'complete'; s.step = 5; s.completedAt ||= now(); save(true);
        options.tell(lastSaved ? 'Reflexia pribudla do Vášho portfólia.' : 'Reflexia je v pamäti tejto karty. Pred zatvorením si stiahnite zálohu.');
      } catch (error) {
        if (missingAudioStep >= 0 && sameStory(target) && answering()) { s.step = missingAudioStep; mode = 'voice'; save(true); }
        options.tell(error.message || 'Jedna hlasová odpoveď nie je dostupná. Nahrajte ju znova alebo ju nahraďte textom.');
      }
      finally { processing = false; if (sameStory(target)) refresh(true); }
    }
    function action(name,value) {
      if (name === 'rf-open') return openExisting(value);
      if (name === 'rf-record') return recordAnswer();
      if (name === 'rf-cancel-microphone') return cancelMicrophone();
      if (name === 'rf-stop') return stopRecording();
      if (name === 'rf-cancel-record') return stopRecording(true);
      if (name === 'rf-pause') return pauseRecording();
      if (name === 'rf-dictation') return startDictation();
      if (name === 'rf-dictation-stop') { dictationSession?.stop(); return; }
      if (name === 'rf-read') return speakQuestion();
      if (name === 'rf-finish') return finish();
      if (!guard() || !editable()) return;
      const s = story();
      if (name === 'rf-edit') { if (s.status === 'complete') { s.status = 'draft'; s.step = 0; save(true); refresh(true); } return; }
      if (s.status !== 'draft') return;
      if (name === 'rf-mode' && ['voice','text','choice'].includes(value)) { mode = value; refresh(); return; }
      if (name === 'rf-step') return setStep(Number(value));
      if (name === 'rf-next') {
        if (!Model.completion(s.answers).steps[ids[s.step]]) { options.tell('Najskôr zachyťte odpoveď hlasom, textom alebo výberom možnosti.'); return; }
        return setStep(Math.min(5,s.step+1));
      }
      if (name === 'rf-choice') {
        const q = questions(s).steps[s.step]; if (!q?.choices.some(c => c.id === value)) return;
        s.answers[q.id].choice = s.answers[q.id].choice === value ? '' : value; save(true); refresh(); return;
      }
      if (name === 'rf-remove-audio' && ids.includes(value)) { Object.assign(s.answers[value],{audioId:'',audioMime:'',audioSeconds:0}); save(true); refresh(); return; }
      if (name === 'rf-topic' && topicsFor(ctx().program).some(t => t.id === value) && !s.practiceId) {
        selectedTopic = value; refresh();
        const context = document.querySelector('#ms-reflection-context-fold'), detail = document.querySelector('.ms-reflection-linker');
        if (context) context.open = true;
        if (detail) detail.open = true;
        return;
      }
    }
    function input(el) {
      if (!answering() || busy()) return false;
      const s = story();
      if (el.dataset.rfText && ids.includes(el.dataset.rfText)) { s.answers[el.dataset.rfText].text = el.value.slice(0,6000); save(); updateTextFeedback(); return true; }
      return false;
    }
    function change(el) {
      if (!guard() || !answering()) return false;
      const s = story();
      if (el.id === 'ms-reflection-skill' && !s.practiceId && (!el.value || ctx().program.competencies.some(c => c.id === el.value))) { s.competencyId = el.value; save(true); refresh(); return true; }
      if (el.id === 'ms-reflection-source' && !s.practiceId && ['practice','simulation','learning','general'].includes(el.value)) { s.sourceType = el.value; save(true); refresh(); return true; }
      return false;
    }
    function cancelSpeech() { window.speechSynthesis?.cancel(); }
    window.addEventListener('pagehide',() => { cancelSpeech(); cancelMicrophone(true); dictationSession?.abort(false); if (activeRecorder) stopRecording(false); Media?.releaseURLs(); });
    return Object.freeze({open,openExisting,render,growthMarkup,portfolioMarkup,storyRead,action,input,change,busy,cancelSpeech,hydrate:root => Media?.hydrate(root,ctx().program.id)});
  }
  window.MartinReflectionStudio = Object.freeze({create});
})();
