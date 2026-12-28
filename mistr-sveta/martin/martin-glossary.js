/* Practical terms restored from den-na-praxi/atelier.js, fieldTerms/fieldSources.
 * These Slovak texts and source links are part of the existing application.
 * They supplement, rather than replace, each Martin programme's own glossary.
 */
(function () {
  'use strict';

  const attribution = 'Praktický gastro slovník z pôvodnej aplikácie Mistr světa.';
  const sources = [
    { label: 'Professional Cooking · Mise en place', url: 'https://resources.escoffier.edu/textbooks/gisslen/professional_cooking_07.pdf' },
    { label: 'Professional Cooking · Sauces', url: 'https://resources.escoffier.edu/textbooks/gisslen/professional_cooking_09.pdf' },
    { label: 'Cambridge Dictionary · à la carte', url: 'https://dictionary.cambridge.org/dictionary/english/a-la-carte' },
    { label: 'Cambridge Dictionary · table d’hôte', url: 'https://dictionary.cambridge.org/dictionary/english/table-d-hote' },
    { label: 'Escoffier · Culinary glossary', url: 'https://www.escoffier.edu/blog/culinary-arts/the-essential-glossary-of-cooking-terms-for-the-culinary-arts/' }
  ];
  const gastroTerms = [
    {
      term: 'Mise en place',
      definition: 'Príprava surovín, inventára a pracoviska pred začiatkom práce.',
      example: 'Pred výdajom si rozložte taniere a kliešte v poradí použitia.',
      sources: [sources[0]]
    },
    {
      term: 'Julienne',
      definition: 'Rez na tenké rovnomerné rezančeky.',
      example: 'Položte vedľa seba tri rezančeky mrkvy a porovnajte ich hrúbku.',
      sources: [sources[0]]
    },
    {
      term: 'Chiffonade',
      definition: 'Listy bylín alebo zeleniny nakrájané na tenké pásiky.',
      example: 'Na ozdobenie paradajok pripravte pásiky bazalky.',
      sources: [sources[0]]
    },
    {
      term: 'Roux',
      definition: 'Zápražka pripravená z múky a tuku na zahustenie.',
      example: 'Podľa receptúry zvoľte svetlú alebo tmavšiu zápražku.',
      sources: [sources[1]]
    },
    {
      term: 'Déglacer',
      definition: 'Pridaním tekutiny rozpustiť prípečky zo dna nádoby.',
      example: 'Po opečení mäsa použite vývar ako základ omáčky.',
      sources: [sources[1]]
    },
    {
      term: 'Dashi',
      definition: 'Japonský vývar, často z riasy kombu a sušených rybích vločiek.',
      example: 'Pri polievke miso určte, čo tvorí základ jej chuti.',
      sources: [sources[4]]
    },
    {
      term: 'À la carte',
      definition: 'Hosť si vyberá jednotlivé jedlá, každé má vlastnú cenu.',
      example: 'Hosť chce iba predjedlo. Ukážte mu jeho cenu v ponuke.',
      sources: [sources[2]]
    },
    {
      term: 'Table d’hôte',
      definition: 'Zostavené menu za pevnú cenu s obmedzeným výberom jedál.',
      example: 'Pred objednaním vysvetlite, ktoré chody cena zahŕňa.',
      sources: [sources[3]]
    }
  ];

  function copy(value) {
    if (Array.isArray(value)) return value.map(copy);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item)]));
    }
    return value;
  }

  function termKey(term) {
    return String(term || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function forProgram(program) {
    const result = [];
    const seen = new Set();
    const append = (entry, kind) => {
      const key = termKey(entry.term);
      if (!key || seen.has(key)) return;
      seen.add(key);
      result.push({ ...copy(entry), kind });
    };

    // Keep the programme's wording, order and competency links authoritative.
    const profileTerms = program && Array.isArray(program.dictionary) ? program.dictionary : [];
    profileTerms.forEach(entry => append(entry, 'profile'));
    gastroTerms.forEach(entry => append({
      ...entry,
      competencyIds: [],
      supplemental: true,
      attribution,
      sourceKind: 'original-app'
    }, 'gastro'));
    return result;
  }

  window.MartinGlossary = Object.freeze({ forProgram });
}());
