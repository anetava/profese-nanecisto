/* Questions and factual reflection summaries. No storage, DOM or network access. */
(() => {
  'use strict';

  const STEP_DEFINITIONS = [
    {
      id:'activity',
      title:'Moja práca',
      question:'Čo ste pri tejto úlohe dnes skutočne robili?',
      generalQuestion:'Čomu ste sa dnes venovali a čo ste skutočne robili?',
      starters:['Mojou úlohou bolo…','Najprv som…','Dnes som zatiaľ iba pozoroval/a…'],
      choices:[
        {id:'supported',label:'Pracoval/a som s ukážkou alebo podporou.'},
        {id:'independent',label:'Samostatne som sa venoval/a zadanej práci.'},
        {id:'observed',label:'Pozoroval/a som postup a učil/a som sa z ukážky.'}
      ]
    },
    {
      id:'success',
      title:'Môj výsledok',
      question:'Čo sa Vám podarilo a na čom to viete ukázať?',
      starters:['Podarilo sa mi…','Vidím to na…','Zatiaľ sa mi to nepodarilo, ale zistil/a som…'],
      choices:[
        {id:'task-finished',label:'Dokončil/a som dohodnuté zadanie.'},
        {id:'followed-procedure',label:'Dodržal/a som dohodnutý postup.'},
        {id:'asked-for-help',label:'Včas som požiadal/a o pomoc.'},
        {id:'not-yet',label:'Dnes sa mi to ešte nepodarilo.'}
      ]
    },
    {
      id:'challenge',
      title:'Čo mi pomohlo',
      question:'Čo bolo pre Vás náročné a čo alebo kto Vám pomohol?',
      starters:['Zastavil/a som sa pri…','Pomohlo mi…','Potrebujem si ešte objasniť…'],
      choices:[
        {id:'procedure',label:'Náročné bolo zorientovať sa v pracovnom postupe.'},
        {id:'communication',label:'Náročné bolo porozumieť si pri komunikácii.'},
        {id:'organisation',label:'Náročné bolo zorganizovať si prácu a čas.'},
        {id:'none',label:'Dnes som výraznú ťažkosť nezaznamenal/a.'}
      ]
    },
    {
      id:'next',
      title:'Môj ďalší krok',
      question:'Čo konkrétne skúsite pri ďalšom nácviku a ako spoznáte výsledok?',
      starters:['Nabudúce si najprv…','Konkrétne skúsim…','Zlepšenie spoznám podľa…'],
      choices:[
        {id:'less-support',label:'Zopakujem si dohodnutú úlohu s menšou pomocou.'},
        {id:'verify-procedure',label:'Pred prácou si s vyučujúcim overím postup.'},
        {id:'ask-demonstration',label:'Požiadam o ukážku kroku, ktorému ešte nerozumiem.'}
      ]
    },
    {
      id:'assessment',
      title:'Ako sa vidím',
      question:'Ako by ste opísali svoju samostatnosť pri tejto úlohe?',
      generalQuestion:'Ako by ste opísali svoju samostatnosť pri dnešnej práci alebo učení?',
      starters:['Vychádzam z toho, že…','Samostatne už viem…','Podporu ešte potrebujem pri…'],
      choices:[
        {id:'not-tried',label:'Úlohu som zatiaľ nevykonal/a.'},
        {id:'supported',label:'Pracoval/a som s ukážkou alebo podporou.'},
        {id:'independent',label:'Dohodnutú úlohu som zvládol/a samostatne.'},
        {id:'explained',label:'Viem vysvetliť svoj postup a navrhnúť zlepšenie.'},
        {id:'unsure',label:'Zatiaľ neviem svoj výkon posúdiť.'}
      ]
    }
  ];
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const string = value => typeof value === 'string' ? value : '';
  const answerObject = value => object(value) ? value : {};
  const definition = id => STEP_DEFINITIONS.find(step => step.id === id);
  const choiceFor = (id, value) => definition(id)?.choices.find(choice => choice.id === value);
  // An opaque local reference is not proof that its media still exists. The caller
  // resolves references through its audio store; this pure model never loads media.
  const hasAudio = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,179}$/.test(value);

  function hasOwnText(id, value) {
    const text = string(value).trim();
    if (!text || /^[.\u2026\s]+$/.test(text)) return false;
    // Sentence starters support writing; they do not supply a learner's answer.
    const withoutEnding = text.replace(/[.\u2026\s]+$/g,'');
    return !definition(id)?.starters.some(starter => starter.replace(/[.\u2026\s]+$/g,'') === withoutEnding);
  }

  function buildQuestions({program,competencyId = '',level = 1,originalGoal = ''} = {}) {
    if (!object(program) || !Array.isArray(program.competencies)) throw new TypeError('Chýba platný profil odboru.');
    if (typeof competencyId !== 'string') throw new TypeError('Zručnosť musí mať platný identifikátor.');
    if (![1,2,3].includes(level)) throw new RangeError('Úroveň nácviku musí byť 1, 2 alebo 3.');
    const competency = competencyId ? program.competencies.find(item => item.id === competencyId) : null;
    if (competencyId && !competency) throw new RangeError('Táto zručnosť nepatrí do zvoleného odboru.');
    const context = {
      programId:string(program.id),
      programTitle:string(program.title),
      competencyId:competency?.id || '',
      general:!competency,
      title:competency ? string(competency.title) : 'Denná reflexia',
      level:competency ? level : null,
      task:competency ? string(competency.tasks?.[level - 1]) : '',
      criteria:competency && Array.isArray(competency.checks) ? competency.checks.filter(value => typeof value === 'string').slice() : [],
      evidence:competency ? string(competency.evidence) : '',
      originalGoal:string(originalGoal)
    };
    const steps = STEP_DEFINITIONS.map(step => ({
      id:step.id,
      title:step.title,
      question:!competency && step.generalQuestion ? step.generalQuestion : step.question,
      starters:step.starters.slice(),
      choices:step.choices.map(choice => ({id:choice.id,label:choice.label}))
    }));
    return {context,steps};
  }

  function completion(answers = {}) {
    const input = answerObject(answers), steps = {};
    let answered = 0, firstMissing = '';
    for (const step of STEP_DEFINITIONS) {
      const answer = answerObject(input[step.id]);
      const complete = hasOwnText(step.id,answer.text) || !!choiceFor(step.id,answer.choice) || hasAudio(answer.audioId);
      steps[step.id] = complete;
      if (complete) answered += 1;
      else if (!firstMissing) firstMissing = step.id;
    }
    return {answered,total:STEP_DEFINITIONS.length,complete:answered === STEP_DEFINITIONS.length,firstMissing,steps};
  }

  function answerText(stepId, answer = {}) {
    const input = answerObject(answer), text = string(input.text).trim();
    const label = choiceFor(stepId,input.choice)?.label || '';
    return [text,label && label !== text ? label : ''].filter(Boolean).join('\n');
  }

  function summarize({program,topics = [],stories = {},practices = []} = {}) {
    if (!object(program) || !Array.isArray(program.competencies)) throw new TypeError('Chýba platný profil odboru.');
    const competencyIds = [...new Set(program.competencies.map(item => string(item.id)).filter(Boolean))];
    const allowed = new Set(competencyIds), represented = new Set(), confirmed = new Set();
    const seenStories = new Set();
    const entries = Array.isArray(stories) ? stories : object(stories) ? Object.values(stories) : [];
    let completed = 0, drafts = 0;
    for (const story of entries) {
      if (!object(story) || !string(story.id) || seenStories.has(story.id)) continue;
      if (typeof story.competencyId !== 'string' || (story.competencyId && !allowed.has(story.competencyId))) continue;
      if (!['draft','complete'].includes(story.status)) continue;
      seenStories.add(story.id);
      if (story.status === 'complete' && completion(story.answers).complete) {
        completed += 1;
        if (story.competencyId) represented.add(story.competencyId);
      } else drafts += 1;
    }
    // Practices have already passed the application's record validation. Reflection
    // answers, a selected self-rating and draft reviews never confirm a skill here.
    for (const practice of Array.isArray(practices) ? practices : []) {
      if (object(practice) && practice.status === 'approved' && allowed.has(practice.competencyId)) confirmed.add(practice.competencyId);
    }
    const suppliedTopics = Array.isArray(topics) ? topics : Array.isArray(topics?.[program.id]) ? topics[program.id] : [];
    const uniqueTopics = new Map();
    for (const topic of suppliedTopics) {
      if (!object(topic) || !string(topic.id) || uniqueTopics.has(topic.id) || !Array.isArray(topic.competencyIds)) continue;
      if (topic.competencyIds.some(id => allowed.has(id))) uniqueTopics.set(topic.id,topic);
    }
    const representedSkillIds = competencyIds.filter(id => represented.has(id));
    const confirmedSkillIds = competencyIds.filter(id => confirmed.has(id));
    const coveredTopicIds = [...uniqueTopics.values()].filter(topic => topic.competencyIds.some(id => represented.has(id))).map(topic => topic.id);
    const badges = [];
    if (completed >= 1) badges.push({id:'first-reflection',title:'Prvá dokončená reflexia',description:'Dokončili ste aspoň jednu vlastnú reflexiu.'});
    if (representedSkillIds.length >= 3) badges.push({id:'three-skills',title:'Tri rôzne zručnosti',description:'Dokončili ste reflexie k aspoň trom rôznym zručnostiam.'});
    if (coveredTopicIds.length >= 3) badges.push({id:'three-topics',title:'Tri oblasti praxe',description:'Dokončenými reflexiami ste sa vrátili k práci aspoň v troch oblastiach.'});
    return {
      completed,drafts,
      representedSkills:representedSkillIds.length,representedSkillIds,
      coveredTopics:coveredTopicIds.length,totalTopics:uniqueTopics.size,coveredTopicIds,
      confirmedSkills:confirmedSkillIds.length,confirmedSkillIds,
      badges
    };
  }

  window.MartinReflectionModel = Object.freeze({buildQuestions,completion,answerText,summarize});
})();
