/* Local navigation and current-program search. No storage, network or record edits. */
(function (global) {
  'use strict';

  const PROGRAMS = [
    {targetId:'6445-h', label:'6445 H · Kuchár, kuchárka', pattern:/\b(?:6445\s*h?|kuchar(?:ka|ky|ku|a|ov|om)?|kucharka)\b/},
    {targetId:'6444-h', label:'6444 H · Čašník, servírka', pattern:/\b(?:6444\s*h?|casnik(?:a|ov|om)?|cisnik(?:a|ov|em)?|servirk(?:a|y|u))\b/},
    {targetId:'6323-k', label:'6323 K · Hotelová akadémia', pattern:/\b(?:6323\s*k?|hotelov(?:a\s+akademia|u\s+akademiu|ej\s+akademie|ka|ku|ke|ky))\b/}
  ];
  const LABELS = {
    journal:'Denník praxe', preparation:'Príprava pred praxou', day:'Moja zmena', reflection:'Moja reflexia',
    planner:'Plánovač praxe', portfolio:'Moje portfólio', dictionary:'Slovník',
    career:'Kariérna mapa', profile:'Profil odboru', skill:'Mapa zručností',
    scenario:'Modelové situácie', program:'Výber odboru', help:'Pomoc so sprievodcom'
  };
  const STOP = new Set(('a aj ani ale alebo anebo i ci co čo cim do k ku na nad o od po pod pre pri pred s sa si so u v ve vo z za ze zo ' +
    'ten ta to tie tej tento tato toto tomu tym ako jak kde kam ktory ktora ktore aky aka ake je su som sme si ste byt jsem jsme se mam mame mate ' +
    'ja my vy ty mi mne ma moj moja moje moju mojho svoj svoja svoje svojho prosim pekne ta vas mi to mi ' +
    'chcem chcel chcelby chcela chci chtel chtela potrebujem potrebuju potreboval rada rad ' +
    'otvor otvorit otvori otvarat otvaraj otevri otevrit ukaz ukazat ukazte zobraz zobrazit pozri pozriet ' +
    'najdi najst vyhladaj vyhladat vyhledat hladaj hladam hledam hladat vyhladavanie vyhladavani ' +
    'pomoz pomoct pomoci pomoc najdem ' +
    'teraz terazka dnes zajtra zitra prosim len iba radsej radeji potom nieco neco daj dostat prejst ist jit ' +
    'temu tema temy karty karta kartu zrucnost zrucnosti zrucnostami kompetencia kompetencie kompetenciu ' +
    'situacia situaciu situacie scenar scenare cvicenie cvicenia nacvik ukazku ukazka ukazky ' +
    'robit delat robi robiť').split(/\s+/));
  const GENERIC = new Set(['praca','prac','prevadz','odborn','model','zaklad','hotel','sluzb','postup','priprava']);
  const negative = /\b(?:nechcem|nechci|nechceme|nepotrebujem|nepotrebuju|nemusis|nesmies|nesmis|neotvaraj|neotvarat|neotvor|neotvirej|neotevirej|neotevirat|neukaz|neukazuj|nezobrazuj|nechod|nikam|nie|ne|nezelam)\b/;
  const mutation = /\b(?:vymaz|vymazat|zmaz|zmazat|smaz|smazat|odstran|odstranit|zrus|zrusit|uloz|ulozit|potvrd|potvrdit|schval|schvalit|ohodnot|ohodnotit|odosli|posli|odesli|prepis|prepisat)\b/;
  const indexCache = new WeakMap();

  function normalize(value) {
    return String(value == null ? '' : value).toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
  }
  function fold(value) {
    return String(value == null ? '' : value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  }
  function base(extra) {
    return Object.assign({
      intent:'none', targetId:null, confidence:'low', needsChoice:false,
      message:'Napíšte stránku alebo tému, ktorú chcete nájsť.',
      candidates:[], requiresPractice:false, searchTerm:''
    }, extra || {});
  }
  function candidate(intent, targetId, label, description) {
    return {intent:intent, targetId:targetId || null, label:label || LABELS[intent] || '',
      description:description || ''};
  }
  function availablePrograms(context) {
    if (!Array.isArray(context.programs) || !context.programs.length) return PROGRAMS;
    return PROGRAMS.filter(item => context.programs.some(program => program && program.id === item.targetId))
      .map(item => {
        const program = context.programs.find(p => p.id === item.targetId);
        return Object.assign({},item,{label:[program.code,program.title].filter(Boolean).join(' · ') || item.label});
      });
  }
  function route(intent, context, targetId, searchTerm) {
    const personal = intent === 'profile' && targetId === 'student';
    const label = personal ? 'Môj profil' : LABELS[intent];
    const requiresPractice = intent === 'preparation' && !context.hasActivePractice;
    return base({
      intent:intent, targetId:targetId || null, confidence:'high', searchTerm:searchTerm || '',
      requiresPractice:requiresPractice,
      message:intent === 'help' ? 'Napíšte napríklad „Idem na prax“, „Idem z praxe“, „Otvorte denník“ alebo názov zručnosti.' : requiresPractice
        ? 'Vyberte činnosť podľa zadania. Potom otvoríme prípravu.'
        : 'Otvorím: ' + label + (searchTerm ? ' · ' + searchTerm : '') + '.'
    });
  }
  function choose(items, message) {
    const seen = new Set();
    const choices = items.filter(item => {
      const key = item.intent + ':' + (item.targetId || '');
      if (seen.has(key)) return false;
      seen.add(key); return true;
    }).slice(0,5);
    return base({needsChoice:choices.length > 0, confidence:'medium', candidates:choices,
      message:message || 'Môže ísť o viac možností. Vyberte, čo chcete otvoriť.'});
  }
  function clauses(query) {
    const text = fold(query).replace(/[.!?;:,\n]+/g,'|')
      .replace(/\b(?:ale|radsej|radeji|namiesto)\b/g,'|')
      .replace(/\ba\s+(?=(?:chcem|chci|otvor|otevri|ukaz|zobraz|najdi|nechcem|nechci|neukaz|neotvaraj|nie)\b)/g,'|');
    const all = [];
    let pendingNegative = false;
    text.split('|').forEach(part => {
      const clean = normalize(part);
      if (!clean) return;
      if (/^(?:nie|ne|nechcem|nechci|neotvaraj|neotvor|neotvirej|neotevirej|neukazuj|nezobrazuj)$/.test(clean)) {
        all.push(clean); pendingNegative = true; return;
      }
      if (pendingNegative) {
        if (/\b(?:otvor|otevri|ukaz|zobraz|chcem|chci|potrebujem|potrebuju|vyhladaj|najdi)\b/.test(clean)) {
          pendingNegative = false;
        } else {
          all.push('nie ' + clean);
          if (terms(clean).length) pendingNegative = false;
          return;
        }
      }
      const no = clean.indexOf(' nie ');
      if (no >= 0 && !clean.endsWith(' nie')) {
        all.push(clean.slice(0,no));
        all.push(clean.slice(no + 1));
      } else {
        all.push(clean);
      }
    });
    return {positive:all.filter(part => !negative.test(part)), denied:all.filter(part => negative.test(part)),
      hadNegative:all.some(part => negative.test(part)),
      noNavigation:/\b(?:neotvaraj|neotvor|neotvirej|neotevirej|neukazuj|nezobrazuj)\s+(?:mi\s+)?(?:nic|nicomu|ziadnu|ziadne)\b|\bnechcem\s+(?:nikam|nic\s+otvarat)\b/.test(normalize(query))};
  }
  function stem(token) {
    const families = [
      [/^(?:rezerv|booking)/,'rezervacia'], [/^(?:izb|izieb)$|^(?:izba|izby|izbu|izbe|izbou|izbam|izbach|izbami|pokoj|pokoje|pokoju|pokoji|room)$/,'izba'],
      [/^pokladn/,'pokladnica'], [/^objednav/,'objednavka'], [/^ubytov/,'ubytovanie'],
      [/^(?:uzavier|uzaver)/,'uzavierka'], [/^(?:ucten|ucet|uctov|zuctov|vyuctov)/,'ucet'],
      [/^(?:reklamac|staznost|stiznost)/,'reklamacia'], [/^kalkul/,'kalkulacia'],
      [/^normov/,'normovanie'], [/^komunik/,'komunikacia'], [/^hygien/,'hygiena'],
      [/^bezpecn/,'bezpecnost'], [/^(?:cistot|cisten|uklid)/,'cistota'],
      [/^kuchyn/,'kuchyna'], [/^(?:jedal|jideln|jedl|jidl|pokrm)/,'jedlo'],
      [/^napoj/,'napoj'], [/^(?:surovin|ingredien)/,'surovina'], [/^zlozen|^slozen/,'zlozenie'],
      [/^(?:financ|financn)/,'financie'], [/^ekonom/,'ekonomika'], [/^podnik/,'podnikanie'],
      [/^marketing/,'marketing'], [/^destinac/,'destinacia'], [/^regional/,'region'],
      [/^odpad/,'odpad'], [/^udrzat/,'udrzatelnost'], [/^digital/,'digital'],
      [/^prezentac/,'prezentacia'], [/^tabul/,'tabulka'], [/^udaj/,'udaje'],
      [/^osobn/,'osobne'], [/^ucetn/,'ucet'], [/^faktur/,'faktura'],
      [/^host(?:ia|i|a|om|ovi|ov|ami|och|u|e|em)?$/,'host'],
      [/^tym|^tim(?:ov|u|e|om|y|och)?$/,'tim'], [/^prac/,'praca'],
      [/^prevadz/,'prevadz'], [/^hotel/,'hotel'], [/^sluz/,'sluzb'],
      [/^odborn/,'odborn'], [/^model/,'model'], [/^zaklad/,'zaklad'],
      [/^priprav/,'priprava'], [/^(?:varenie|vareni|varit|varim|uvarit)$/,'priprava']
    ];
    for (const pair of families) if (pair[0].test(token)) return pair[1];
    const shortened = token.replace(/(?:neho|nych|nymi|neho|ami|emi|ovi|och|osti|stvo|stva|ou|ia|ie|iu|ii|ov|om|ky|ka|ku|ke|ny|na|ne)$/,'');
    return shortened.length >= 4 ? shortened : token;
  }
  function terms(text) {
    return Array.from(new Set(normalize(text).split(' ').filter(token => token && !STOP.has(token))
      .map(stem).filter(Boolean)));
  }
  function searchable(value) {
    const text = normalize(value);
    return {text:text, tokens:new Set(terms(text))};
  }
  function makeIndex(program) {
    if (!program || typeof program !== 'object') return [];
    if (indexCache.has(program)) return indexCache.get(program);
    const areas = new Map((Array.isArray(program.areas) ? program.areas : []).map(a => [a.id,a]));
    const entries = [];
    (Array.isArray(program.competencies) ? program.competencies : []).forEach(c => {
      if (!c || !c.id || !c.title) return;
      const group = areas.get(c.areaId);
      entries.push({
        intent:'skill', targetId:String(c.id), label:String(c.title),
        description:group && group.title ? 'Zručnosť · ' + group.title : 'Zručnosť',
        fields:[{value:searchable(c.title),weight:8},
          {value:searchable(c.requirement || ''),weight:6},
          {value:searchable(group && group.title || ''),weight:2}]
      });
    });
    (Array.isArray(program.scenarios) ? program.scenarios : []).forEach(s => {
      if (!s || !s.id || !s.title) return;
      entries.push({
        intent:'scenario', targetId:String(s.id), label:String(s.title),
        description:'Modelová situácia',
        fields:[{value:searchable(s.title),weight:8},
          {value:searchable(s.context || ''),weight:4}]
      });
    });
    indexCache.set(program,entries);
    return entries;
  }
  function search(text, program, type) {
    const wanted = terms(text);
    if (!wanted.length || wanted.every(word => GENERIC.has(word))) {
      return base({message:'Spresnite tému, napríklad rezervácia izby, pokladnica alebo hygiena.'});
    }
    const rawPhrase = normalize(text).split(' ').filter(word => word && !STOP.has(word)).join(' ');
    const matches = [];
    makeIndex(program).filter(entry => !type || entry.intent === type).forEach(entry => {
      let total = 0, covered = 0, specificHit = false;
      wanted.forEach(term => {
        let weight = 0;
        entry.fields.forEach(field => {
          if (field.value.tokens.has(term)) {
            weight = Math.max(weight,field.weight);
          }
        });
        if (weight) {
          covered++; total += weight;
          if (!GENERIC.has(term)) specificHit = true;
        }
      });
      if (!specificHit || !covered || covered / wanted.length < 0.5) return;
      const exactTitle = rawPhrase.length >= 3 && entry.fields[0].value.text === rawPhrase;
      const phraseInTitle = rawPhrase.length >= 4 && entry.fields[0].value.text.includes(rawPhrase);
      total += covered === wanted.length ? 6 : 0;
      total += exactTitle ? 20 : phraseInTitle ? 8 : 0;
      matches.push({entry:entry, score:total, coverage:covered / wanted.length, exactTitle:exactTitle});
    });
    matches.sort((a,b) => b.score - a.score || b.coverage - a.coverage ||
      a.entry.label.localeCompare(b.entry.label,'sk'));
    if (!matches.length) return base({
      message:'V aktuálnom odbore som túto tému nenašiel. Skúste kratší názov zručnosti alebo zmeňte odbor.',
      searchTerm:text
    });
    const top = matches[0];
    const relevant = matches.filter(item => item.score >= Math.max(6, top.score * 0.4)).slice(0,5);
    const clear = top.coverage === 1 && (relevant.length === 1 ||
      (top.exactTitle && top.score >= (matches[1] && matches[1].score || 0) + 10));
    if (clear) return base({
      intent:top.entry.intent, targetId:top.entry.targetId, confidence:'high',
      message:'Otvorím ' + (top.entry.intent === 'scenario' ? 'modelovú situáciu' : 'zručnosť') +
        ': ' + top.entry.label + '.',
      candidates:[candidate(top.entry.intent,top.entry.targetId,top.entry.label,top.entry.description)],
      searchTerm:text
    });
    return Object.assign(choose(relevant.map(item => candidate(item.entry.intent,item.entry.targetId,
      item.entry.label,item.entry.description)), 'Našiel som súvisiace možnosti v tomto odbore. Ktorú chcete otvoriť?'),
      {searchTerm:text});
  }
  function isReflectionRequest(text) {
    text = normalize(text);
    // A named learning item stays a content search, even if its title mentions reflection.
    if (/\b(?:zrucnost[a-z]*|kompetenci[a-z]*|situaci[a-z]*|scenar[a-z]*)\b/.test(text)) return false;
    if (/^(?:(?:moja|moju|dnesna|dnesnu|vlastna|vlastnu)\s+)?(?:reflexia|reflexiu|sebareflexia|sebareflexiu)(?:\s+(?:z|po)\s+prax(?:e|i))?$/.test(text)) return true;
    if (/\b(?:chcem|potrebujem|otvor(?:it|te)?|ukaz(?:at|te)?|zobraz(?:it|te)?|najdi|vyhladaj|zacat|zacni|prejst)\s+(?:(?:mi|si|moju|dnesnu|vlastnu|na|s|so)\s+)*(?:reflexi[au]|sebareflexiu)\b/.test(text)) return true;
    return /\b(?:zhodnotit|zreflektovat|vyhodnotit)\s+(?:si\s+)?(?:(?:dnesnu|moju|svoju|uplynulu)\s+)?(?:prax|sluzbu|zmenu)\b/.test(text);
  }
  function practicePhases(text) {
    const found = [];
    if (/\b(?:idem|ideme|jdem|jdu|jdeme|ist|jit|nastupujem|zacinam|chystam sa|chystame sa)\s+(?:(?:prave|teraz|dnes)\s+)?na\s+prax(?:i)?\b/.test(text)) found.push('preparation');
    if (/\b(?:idem|ideme|vraciam sa|vraciame sa|vratil som sa|vratila som sa|prichadzam)\s+(?:(?:prave|teraz)\s+)?z\s+prax(?:e|i)\b/.test(text) ||
      /\b(?:som|sme)\s+(?:(?:uz|prave|teraz)\s+)?po\s+(?:praxi|praxe|sluzbe|zmene)\b/.test(text) ||
      /\b(?:skoncil[ai]?|dokoncil[ai]?|ukoncil[ai]?)\s+(?:(?:som|sme)\s+)?(?:(?:uz|prave|teraz)\s+)?(?:(?:dnesnu|svoju|moju)\s+)?(?:prax|sluzbu|zmenu)\b/.test(text) ||
      /\b(?:koncim|koncime)\s+(?:(?:dnesnu|svoju|moju)\s+)?(?:prax|sluzbu|zmenu)\b/.test(text) ||
      /\b(?:mam|mame)\s+(?:uz\s+)?prax\s+za\s+sebou\b/.test(text)) found.push('reflection');
    if (/\b(?:som|sme|jsem|jsme)\s+(?:(?:uz|prave|teraz)\s+)?na\s+prax(?:i)?\b/.test(text)) found.push('day');
    return found;
  }
  function reflectionDestination(context, query) {
    const text = normalize(query);
    if (/\b(?:vcera|predvcerom|zajtra|pozajtra|minuly|minulu|minuleho|pondelka|utorka|stredy|stvrtka|piatka|soboty|nedele)\b/.test(text) || /\b\d{1,4}[./-]\d{1,2}(?:[./-]\d{1,4})?\b/.test(query)) {
      return choose([candidate('journal',null,'Vybrať deň v denníku'),candidate('reflection',null,'Dnešná reflexia')],
        'Pre konkrétny deň otvorte denník, alebo zvoľte dnešnú reflexiu.');
    }
    return route('reflection',context);
  }
  function isPreparation(text) {
    if (/\b(?:skoncil[ai]?|dokoncil[ai]?|ukoncil[ai]?)\b.*\bpripravu\b/.test(text)) return false;
    if (/\b(?:pred praxou|pred praxi|pred zmenou|priprava na prax|pripravu na prax|pripravit na prax|pripravit sa na prax)\b/.test(text)) return true;
    if (!/\bpriprav(?:a|u|y|e|ou)\b/.test(text)) return false;
    const otherPages = /\b(?:denn?i(?:k[a-z]*|c[a-z]*)|portfoli[a-z]*|planovac[a-z]*|kalendar[a-z]*|slovnik[a-z]*|profil[a-z]*|karier[a-z]*)\b/g;
    const goingToPractice = /\b(?:idem|ideme|jdem|jdu|jdeme|nastupujem|zacinam)\s+(?:teraz\s+)?na\s+prax(?:i)?\b/g;
    const remaining = terms(text.replace(otherPages,' ').replace(goingToPractice,' '))
      .filter(term => term !== 'priprava' && term !== 'praca');
    return remaining.length === 0;
  }
  function explicitDestinations(text) {
    const found = [];
    const add = (intent,targetId) => found.push(candidate(intent,targetId));
    if (/\bdenn?i(?:k[a-z]*|c[a-z]*)\b|\bmoje zapisky\b/.test(text)) add('journal');
    if (/\b(?:kalendar[a-z]*|planovac[a-z]*|rozvrh[a-z]*)\b|\bplan praxe\b|\b(?:moj|dnesny|tyzdenny|mesacny)\s+plan\b/.test(text) ||
      terms(text).join(' ') === 'plan') add('planner');
    if (/\bportfoli[a-z]*\b|\b(?:moje|mojich|moju)\s+(?:doklady|dokladov|fotky|hotove prace)\b|\bdoklady (?:prace|z praxe)\b/.test(text)) add('portfolio');
    if (/\b(?:moj|vlastny)\s+pokrok\b|\b(?:ukaz|ukazte|zobraz|zobrazte|otvor|otvorte)(?:\s+mi)?\s+pokrok\b/.test(text)) add('portfolio');
    if (/\bslovnik[a-z]*|slovnicek[a-z]*|glosar[a-z]*\b/.test(text)) add('dictionary');
    if (/\bkarier[a-z]*\b|\bkam mierim\b|\bco po skole\b|\b(?:buduca|budouci)\s+prac[a-z]*\b|\bpracovne uplatnenie\b/.test(text)) add('career');
    if (/\b(?:moj|moje|mojeho)\s+(?:profil[a-z]*|ucet)\b|\b(?:zmenit|upravit|zmen|uprav)\s+(?:meno|prezyvku)\b/.test(text)) add('profile','student');
    else if (/\bprofil(?:u|om)?\b|\bsvp\b|\bskolsky (?:vzdelavaci )?program\b/.test(text)) add('profile');
    if (isPreparation(text)) add('preparation');
    if (isReflectionRequest(text)) add('reflection');
    return found;
  }
  function resolveInner(query, context) {
    const parts = clauses(query);
    const text = parts.positive.join(' ');
    if (!text) return base({
      message:parts.hadNegative ? 'Rozumiem, tento pokyn nevykonám. Napíšte, čo chcete otvoriť namiesto toho.'
        : 'Napíšte napríklad „Idem na prax“, „Idem z praxe“, „Otvorte denník“ alebo názov zručnosti.'
    });
    if (mutation.test(text)) return base({
      message:'Viem Vám otvoriť stránky a nájsť zručnosti. Záznamy neukladám, nemažem ani nepotvrdzujem. Napíšte, čo chcete otvoriť.'
    });
    const programCommand = /\b(?:prepni|prepnite|prepnut|zmen|zmenit|zmenit|vyber|vybrat|prejdi)\b.*\b(?:odbor|program|kuchar|casnik|cisnik|servirk|hotelov|6445|6444|6323)/.test(text) ||
      /\b(?:iny|jiny|zmenit|vyber)\s+odbor\b/.test(text);
    const offeredPrograms = availablePrograms(context);
    const programMatches = offeredPrograms.filter(p => p.pattern.test(text));
    let programRemainder = text;
    programMatches.forEach(p => { programRemainder = programRemainder.replace(new RegExp(p.pattern.source,'g'),' '); });
    const onlyProgramName = programMatches.length > 0 &&
      !/\b(?:praca|pracuje|robi|robit|zrucnost|zrucnosti|situacia|scenar|ako|co)\b/.test(text) &&
      !terms(programRemainder).filter(term => !/^(?:odbor|program)$/.test(term)).length;
    if (programCommand || onlyProgramName) {
      if (programMatches.length === 1) return base({
        intent:'program', targetId:programMatches[0].targetId, confidence:'high',
        message:'Otvorím odbor: ' + programMatches[0].label + '.'
      });
      return choose((programMatches.length ? programMatches : offeredPrograms).map(p =>
        candidate('program',p.targetId,p.label,'Odbor')), 'Ktorý odbor chcete otvoriť?');
    }
    const targets = Array.from(new Map(parts.positive.flatMap(explicitDestinations)
      .map(target => [target.intent + ':' + (target.targetId || ''),target])).values());
    if (targets.length > 1) return choose(targets);
    if (targets.length === 1) {
      const target = targets[0];
      if (target.intent === 'dictionary') {
        const wanted = terms(text.replace(/\b(?:slovnik[a-z]*|slovnicek[a-z]*|glosar[a-z]*)\b/g,' '));
        const entries = context.program && Array.isArray(context.program.dictionary) ? context.program.dictionary : [];
        const entry = entries.find(item => wanted.length && wanted.every(term => terms(item.term).includes(term)));
        return route('dictionary',context,null,entry ? String(entry.term) : '');
      }
      if (target.intent === 'reflection') return reflectionDestination(context,query);
      return route(target.intent,context,target.targetId);
    }
    if (/\b(?:co znamena|co je|vysvetli pojem|vyznam pojmu)\b/.test(text)) {
      const term = text.replace(/^.*?\b(?:co znamena|co je|vysvetli pojem|vyznam pojmu)\b/,'').trim();
      const entries = context.program && Array.isArray(context.program.dictionary) ? context.program.dictionary : [];
      const found = entries.filter(entry => {
        const key = normalize(entry.term);
        return key === term || (term.length >= 3 && key.includes(term));
      });
      if (found.length === 1) return route('dictionary',context,null,String(found[0].term));
      if (term) return search(term,context.program);
    }
    const explicitScenario = /\b(?:situaci[a-z]*|scenar[a-z]*)\b/.test(text);
    const explicitSkill = /\b(?:zrucnost[a-z]*|kompetenci[a-z]*)\b/.test(text);
    if (explicitScenario && !terms(text).length) {
      return choose((context.program && context.program.scenarios || []).map(s =>
        candidate('scenario',s.id,s.title,'Modelová situácia')), 'Vyberte si modelovú situáciu.');
    }
    if (explicitSkill && !terms(text).length) return route('skill',context);
    if (!explicitScenario && !explicitSkill) {
      const entries = context.program && Array.isArray(context.program.dictionary) ? context.program.dictionary : [];
      const wanted = terms(text);
      const exact = entries.find(entry => {
        const name = terms(entry.term);
        return wanted.length > 0 && wanted.length === name.length && wanted.every((word,index) => word === name[index]);
      });
      if (exact) return route('dictionary',context,null,String(exact.term));
    }
    const searchParts = parts.positive.filter(part => /\b(?:najdi|najst|vyhladaj|vyhladajte|vyhladat|hladaj|hladam)\b/.test(part));
    if (searchParts.length) return search(searchParts.join(' '),context.program,explicitScenario ? 'scenario' : explicitSkill ? 'skill' : null);
    if (!explicitScenario && !explicitSkill) {
      const phases = [...new Set(parts.positive.flatMap(practicePhases))];
      if (phases.length > 1) return choose(phases.map(intent => candidate(intent)), 'Chcete sa pripraviť, pokračovať v práci alebo sa vrátiť k tomu, čo ste zažili?');
      if (phases.length === 1) return phases[0] === 'reflection' ? reflectionDestination(context,query) : route(phases[0],context);
    }
    const dayQuestion = text.replace(/\b(?:neviem|nevim|prosim|povedz mi|povedz|ukaz mi)\b/g,'').replace(/\s+/g,' ').trim();
    if (/\b(?:moja|moju|dnesna|dnesnu)\s+zmen[a-z]*\b|\b(?:idem|ideme|jdem|jdu|jdeme|nastupujem|zacinam)\s+(?:teraz\s+)?na\s+prax(?:i)?\b/.test(text) ||
      /^(?:(?:uz|teraz)\s+)?(?:som|sme|jsem|jsme)(?:\s+teraz)?\s+na\s+prax(?:i)?(?:\s+teraz)?$/.test(text) ||
      /^(?:(?:pomoc|pomoz(?:\s+mi)?|chcem|potrebujem|prosim|potrebuju|chci)\s+)?(?:zacat|zacit|zacnem|zacinam|zaciname)\s+(?:s\s+)?prax(?:ou|i)?$/.test(text) ||
      /^(?:co\s+mam\s+(?:dnes\s+)?(?:robit|delat)|co\s+ma\s+dnes\s+caka)(?:\s+na\s+praxi)?$/.test(dayQuestion) ||
      /\b(?:zapisat|zapisovat|zapisem|zaznamenat|zaznamenam|zapsat|zapsat si)\b.*\bprax[a-z]*\b/.test(text) ||
      /\bzapis (?:z )?praxe\b/.test(text) ||
      /^(?:prax|dnesna prax|moj dnesny ciel)$/.test(text)) return route('day',context);
    if (/^(?:pomoc|napoveda|neviem|nevim|co vies|co dokazes|ako to funguje|jak to funguje|kde som|stracam sa)$/.test(text) ||
      /\bco (?:mozem|muze[m]?) (?:povedat|napisat|rict)\b/.test(text)) return route('help',context);
    return search(text,context.program,explicitScenario ? 'scenario' : explicitSkill ? 'skill' : null);
  }
  function resolve(query, options) {
    const context = options && typeof options === 'object' ? options : {};
    if (typeof query !== 'string' || !query.trim()) return base();
    if (query.length > 600) return base({message:'Skúste kratší pokyn: názov stránky alebo niekoľko slov o téme.'});
    const result = resolveInner(query,context), parsed = clauses(query);
    const contradictory = result.intent !== 'none' && parsed.denied.some(part => {
      const clean = part.replace(new RegExp(negative.source,'g'),' ');
      if (explicitDestinations(clean).some(target => target.intent === result.intent && target.targetId === result.targetId)) return true;
      if (practicePhases(clean).includes(result.intent)) return true;
      if (result.intent === 'program') return PROGRAMS.some(item => item.targetId === result.targetId && item.pattern.test(clean));
      if (result.intent === 'skill' || result.intent === 'scenario') {
        const deniedTerms = terms(clean).filter(term => !GENERIC.has(term));
        const askedTerms = terms(result.searchTerm).filter(term => !GENERIC.has(term));
        return deniedTerms.length > 0 && askedTerms.length > 0 && askedTerms.every(term => deniedTerms.includes(term));
      }
      return false;
    });
    if ((parsed.noNavigation || contradictory) && result.intent !== 'none') {
      const label = result.intent === 'program'
        ? (PROGRAMS.find(p => p.targetId === result.targetId) || {}).label
        : result.candidates[0] && result.candidates[0].label || LABELS[result.intent];
      const option = Object.assign(candidate(result.intent,result.targetId,label),{searchTerm:result.searchTerm});
      return Object.assign(choose([option],contradictory
        ? 'Nie je mi jasné, či to chcete otvoriť. Vyberte možnosť alebo napíšte iný cieľ.'
        : 'Stránku neotvorím automaticky. Ak budete chcieť, môžete si ju vybrať.'),{searchTerm:result.searchTerm});
    }
    return result;
  }
  global.MartinNavigator = Object.freeze({version:1, resolve:resolve});
})(typeof window !== 'undefined' ? window : globalThis);
