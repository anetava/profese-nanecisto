/* Pure validation for guided reflections. Legacy dailyReflections remain separate strings. */
(() => {
  'use strict';

  const STEPS = ['activity','success','challenge','next','assessment'];
  const SOURCE_TYPES = new Set(['practice','simulation','learning','general']);
  const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,179}$/;
  const AUDIO_MIME = /^audio\/(?:webm|ogg|mp4|mpeg|wav)(?:;\s*codecs=(?:[A-Za-z0-9.,_-]+|"[A-Za-z0-9.,_ -]+"))?$/i;
  const isObject = value => value !== null && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Object]';
  const fail = message => { throw new Error(message || 'Vedená reflexia obsahuje neplatný údaj. Pôvodné zápisy zostávajú zachované.'); };
  const text = (value, max = 6000) => {
    if (typeof value !== 'string' || value.length > max) fail();
    return value;
  };
  const validDay = value => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return Number.isFinite(date.getTime()) && [date.getUTCFullYear(),String(date.getUTCMonth() + 1).padStart(2,'0'),String(date.getUTCDate()).padStart(2,'0')].join('-') === value;
  };
  const datetime = (value, optional = false) => {
    const result = text(value,40);
    if (!result && optional) return '';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(result) || !validDay(result.slice(0,10)) || !Number.isFinite(Date.parse(result))) fail('Časový údaj vedenej reflexie nie je platný.');
    return result;
  };

  function validateStories(input, program, practices = []) {
    // Version 1 records have no guidedReflections. Do not infer completion from
    // their unrelated legacy dailyReflections strings.
    if (input === undefined) return {};
    if (!isObject(input)) fail('Vedené reflexie musia byť uložené podľa dňa alebo záznamu praxe.');
    const entries = Object.entries(input);
    if (entries.length > 5000) fail('Záloha obsahuje príliš veľa vedených reflexií.');
    if (!entries.length) return {};
    if (!program || !Array.isArray(program.competencies) || !Array.isArray(practices)) fail('Chýba platný odbor alebo záznamy praxe.');
    const model = window.MartinReflectionModel;
    if (typeof model?.buildQuestions !== 'function' || typeof model?.completion !== 'function') fail('Definícia vedenej reflexie sa nenačítala. Obnovte stránku pred načítaním zálohy.');
    const skillIds = new Set(program.competencies.map(item => item.id));
    const records = new Map();
    for (const practice of practices) {
      if (!isObject(practice) || typeof practice.id !== 'string' || !SAFE_ID.test(practice.id) || records.has(practice.id)) fail('Väzbu reflexie na záznam praxe nemožno overiť.');
      records.set(practice.id,practice);
    }
    const usedAudioIds = new Set(), result = {};

    for (const [key, story] of entries) {
      if (!isObject(story) || story.id !== key || !validDay(story.day)) fail('Reflexia má neplatný identifikátor alebo dátum.');
      const dailyKey = key === 'day:' + story.day;
      const practiceMatch = /^practice:([A-Za-z0-9][A-Za-z0-9_.:-]{0,179})$/.exec(key);
      if (!dailyKey && !practiceMatch) fail('Identifikátor reflexie nepatrí k dňu ani k záznamu praxe.');
      const practiceId = text(story.practiceId,180), competencyId = text(story.competencyId,180);
      if (competencyId && !skillIds.has(competencyId)) fail('Reflexia odkazuje na zručnosť mimo zvoleného odboru.');
      if (!SOURCE_TYPES.has(story.sourceType) || !['draft','complete'].includes(story.status)) fail('Reflexia má nepodporovaný typ alebo stav.');
      if (!Number.isInteger(story.step) || story.step < 0 || story.step > 5) fail('Krok vedenej reflexie nie je platný.');

      let practice = null;
      if (practiceMatch) {
        practice = records.get(practiceId);
        if (practiceId !== practiceMatch[1] || !practice || story.day !== practice.day || competencyId !== practice.competencyId || story.sourceType !== 'practice') fail('Reflexia musí zodpovedať tomu istému dňu, zručnosti a záznamu praxe.');
      } else if (practiceId !== '') fail('Denná reflexia nemôže skrývať väzbu na iný záznam praxe.');

      if (!isObject(story.answers)) fail('Reflexii chýbajú odpovede na otázky.');
      const questions = model.buildQuestions({program,competencyId,level:practice?.level || 1,originalGoal:practice?.preparation?.note || ''});
      if (!Array.isArray(questions?.steps) || STEPS.some(step => !questions.steps.some(question => question.id === step && Array.isArray(question.choices)))) fail('Otázky vedenej reflexie sa nepodarilo overiť.');
      const answers = {};
      for (const step of STEPS) {
        const answer = story.answers[step];
        if (!isObject(answer)) fail('Reflexii chýba odpoveď pre jeden z krokov.');
        const parsed = {
          text:text(answer.text),choice:text(answer.choice,180),
          audioId:text(answer.audioId,180),audioMime:text(answer.audioMime,180),
          audioSeconds:answer.audioSeconds
        };
        const choices = questions.steps.find(question => question.id === step).choices;
        if (parsed.choice && !choices.some(choice => choice.id === parsed.choice)) fail('Vybraná odpoveď nepatrí k tejto otázke.');
        if (typeof parsed.audioSeconds !== 'number' || !Number.isFinite(parsed.audioSeconds) || parsed.audioSeconds < 0 || parsed.audioSeconds > 65) fail('Dĺžka hlasovej odpovede nie je platná.');
        if (parsed.audioId) {
          if (!SAFE_ID.test(parsed.audioId) || !AUDIO_MIME.test(parsed.audioMime)) fail('Hlasová odpoveď má neplatný identifikátor alebo formát.');
          if (usedAudioIds.has(parsed.audioId)) fail('Každá hlasová nahrávka musí patriť iba k jednej odpovedi.');
          usedAudioIds.add(parsed.audioId);
        } else if (parsed.audioMime !== '' || parsed.audioSeconds !== 0) fail('Hlasová odpoveď nemá zodpovedajúci identifikátor nahrávky.');
        answers[step] = parsed;
      }

      const parsed = {
        id:key,day:story.day,practiceId,competencyId,sourceType:story.sourceType,
        status:story.status,step:story.step,
        createdAt:datetime(story.createdAt),updatedAt:datetime(story.updatedAt),
        completedAt:datetime(story.completedAt,true),answers
      };
      if (parsed.status === 'complete' && (!parsed.completedAt || model.completion(answers).complete !== true)) fail('Dokončená reflexia musí mať všetky odpovede a čas výslovného dokončenia.');
      // completedAt remains intact for a draft that edits a previously finished
      // story. No practice status, assessment or confirmed level is modified.
      result[key] = parsed;
    }
    return result;
  }

  window.MartinReflectionValidation = Object.freeze({validateStories});
})();
