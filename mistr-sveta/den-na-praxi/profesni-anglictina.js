'use strict';
// Professional English: local, deterministic, transparent educational simulation; no API or network calls.
const ESP_SCENARIOS=[
  {
    "id": "order",
    "name": [
      "Objednávka hosta",
      "Objednávka hosťa"
    ],
    "level": "A2",
    "track": "service",
    "code": "K08.1",
    "brief": [
      "Host si objednává dvě jídla. Ověřte detail a předejte přesnou objednávku kuchyni.",
      "Hosť si objednáva dve jedlá. Overte detail a odovzdajte presnú objednávku kuchyni."
    ],
    "turns": [
      {
        "role": "guest",
        "en": "Could we have two chicken salads, please? One without dressing.",
        "hint": [
          "Dva kuřecí saláty, jeden bez dresinku.",
          "Dva kuracie šaláty, jeden bez dresingu."
        ],
        "options": [
          [
            "Ověřit počet a úpravu.",
            "Overiť počet a úpravu."
          ],
          [
            "Zapsat jeden salát se zálivkou.",
            "Zapísať jeden šalát so zálievkou."
          ],
          [
            "Poslat objednávku, ale úpravu neověřit.",
            "Poslať objednávku, ale úpravu neoveriť."
          ]
        ],
        "best": 0,
        "model": "Certainly. Two chicken salads, one without dressing. Is that correct?",
        "target": "two salads • one without dressing • confirm"
      },
      {
        "role": "colleague",
        "en": "The order is in. Which salad should be served without dressing?",
        "hint": [
          "Kolega potřebuje jednoznačnou informaci pro výdej.",
          "Kolega potrebuje jednoznačnú informáciu pre výdaj."
        ],
        "options": [
          [
            "Nechat obě porce stejné.",
            "Nechať obe porcie rovnaké."
          ],
          [
            "Označit jednu porci bez dresinku a ověřit předání.",
            "Označiť jednu porciu bez dresingu a overiť odovzdanie."
          ],
          [
            "Požádat hosta, aby dresink odstranil sám.",
            "Požiadať hosťa, aby dresing odstránil sám."
          ]
        ],
        "best": 1,
        "model": "One salad is without dressing. Please mark that portion and confirm before serving.",
        "target": "mark • without dressing • confirm"
      }
    ]
  },
  {
    "id": "allergy",
    "name": [
      "Alergen: zastavit a ověřit",
      "Alergén: zastaviť a overiť"
    ],
    "level": "A2–B1",
    "track": "both",
    "code": "K01.2",
    "critical": true,
    "brief": [
      "Host upozorňuje na alergii na arašídy. Informaci potvrzujte jen na základě ověřené dokumentace a postupu provozu.",
      "Hosť upozorňuje na alergiu na arašidy. Informáciu potvrďte iba na základe overenej dokumentácie a postupu prevádzky."
    ],
    "turns": [
      {
        "role": "guest",
        "en": "I have a peanut allergy. Can you guarantee that this dish is safe for me?",
        "hint": [
          "Host chce jistotu, že pokrm je bezpečný. Neposkytujte neověřenou záruku.",
          "Hosť chce istotu, že pokrm je bezpečný. Neposkytujte neoverenú záruku."
        ],
        "options": [
          [
            "Slíbit, že je pokrm bezpečný, i bez ověření.",
            "Sľúbiť, že je pokrm bezpečný, aj bez overenia."
          ],
          [
            "Zastavit objednávku, ověřit dokumentaci a oslovit odpovědnou osobu.",
            "Zastaviť objednávku, overiť dokumentáciu a osloviť zodpovednú osobu."
          ],
          [
            "Z pokrmu odebrat arašídy a zbytek nabídnout.",
            "Z pokrmu odstrániť arašidy a zvyšok ponúknuť."
          ]
        ],
        "best": 1,
        "model": "Thank you for telling me. I cannot guarantee that yet. I will check our allergen information and ask the person responsible.",
        "target": "allergen information • check • person responsible"
      },
      {
        "role": "colleague",
        "en": "We cannot confirm whether the shared equipment was free from peanut traces. What should we tell the guest?",
        "hint": [
          "Nelze potvrdit riziko křížového kontaktu. Nepředpokládejte bezpečí.",
          "Nemožno potvrdiť riziko krížového kontaktu. Nepredpokladajte bezpečnosť."
        ],
        "options": [
          [
            "Poskytnout pokrm a hosta neinformovat.",
            "Poskytnúť pokrm a hosťa neinformovať."
          ],
          [
            "Potvrdit bezpečnost, protože arašídy nejsou vidět.",
            "Potvrdiť bezpečnosť, lebo arašidy nie je vidieť."
          ],
          [
            "Informovat hosta, pokrm nepodávat jako bezpečný; další postup s odpovědnou osobou.",
            "Informovať hosťa, pokrm nepodávať ako bezpečný; ďalší postup so zodpovednou osobou."
          ]
        ],
        "best": 2,
        "model": "We cannot confirm that this dish is safe for your allergy. I will ask the responsible supervisor about verified alternatives.",
        "target": "cannot confirm • allergy • verified alternatives"
      }
    ]
  },
  {
    "id": "complaint",
    "name": [
      "Stížnost hosta",
      "Sťažnosť hosťa"
    ],
    "level": "B1",
    "track": "service",
    "code": "K08.3",
    "brief": [
      "Host dostal jiný pokrm, než si objednal. Zklidněte situaci a zapojte odpovědnou osobu.",
      "Hosť dostal iný pokrm, než si objednal. Upokojte situáciu a zapojte zodpovednú osobu."
    ],
    "turns": [
      {
        "role": "guest",
        "en": "Excuse me, I ordered the vegetarian pasta, but this contains chicken. I'm really disappointed.",
        "hint": [
          "Nesprávný pokrm. Vyslechněte hosta a řešte chybu.",
          "Nesprávny pokrm. Vypočujte hosťa a riešte chybu."
        ],
        "options": [
          [
            "Říci, že chyba je na straně hosta.",
            "Povedať, že chyba je na strane hosťa."
          ],
          [
            "Slíbit vrácení celé platby bez oprávnění.",
            "Sľúbiť vrátenie celej platby bez oprávnenia."
          ],
          [
            "Omluvit se, ověřit objednávku a nabídnout řešení podle pravidel provozu.",
            "Ospravedlniť sa, overiť objednávku a ponúknuť riešenie podľa pravidiel prevádzky."
          ]
        ],
        "best": 2,
        "model": "I'm sorry about the mistake. Let me check your order and speak to the kitchen about a replacement.",
        "target": "I'm sorry • check your order • replacement"
      },
      {
        "role": "colleague",
        "en": "The vegetarian pasta will take another twelve minutes. Please update the guest and ask the supervisor about any compensation.",
        "hint": [
          "Kolega potvrdil 12 minut; kompenzaci schvaluje nadřízený.",
          "Kolega potvrdil 12 minút; kompenzáciu schvaľuje nadriadený."
        ],
        "options": [
          [
            "Předat skutečný čas a eskalovat případnou kompenzaci.",
            "Odovzdať skutočný čas a postúpiť prípadnú kompenzáciu."
          ],
          [
            "Slíbit dvě minuty.",
            "Sľúbiť dve minúty."
          ],
          [
            "Nechat hosta čekat bez informace.",
            "Nechať hosťa čakať bez informácie."
          ]
        ],
        "best": 0,
        "model": "The replacement will take about twelve minutes. I will inform the guest and check with the supervisor about compensation.",
        "target": "twelve minutes • inform • supervisor"
      }
    ]
  },
  {
    "id": "handover",
    "name": [
      "Předání výdeje kuchyni",
      "Odovzdanie výdaja kuchyni"
    ],
    "level": "A2–B1",
    "track": "both",
    "code": "K05.3",
    "brief": [
      "Dva stoly mají rozdílné objednávky. Ověřte číslo stolu, počet porcí a změnu termínu.",
      "Dva stoly majú rozdielne objednávky. Overte číslo stola, počet porcií a zmenu termínu."
    ],
    "turns": [
      {
        "role": "colleague",
        "en": "Table eight needs three portions of soup. Table nine needs two. Can you confirm the order?",
        "hint": [
          "Stůl 8 tři porce, stůl 9 dvě porce.",
          "Stôl 8 tri porcie, stôl 9 dve porcie."
        ],
        "options": [
          [
            "Sloučit všechny porce bez označení.",
            "Zlúčiť všetky porcie bez označenia."
          ],
          [
            "Zopakovat čísla stolů a počty porcí a ověřit je.",
            "Zopakovať čísla stolov a počty porcií a overiť ich."
          ],
          [
            "Označit oba stoly stejným číslem.",
            "Označiť oba stoly rovnakým číslom."
          ]
        ],
        "best": 1,
        "model": "Confirmed: table eight, three soups; table nine, two soups. I will label them separately.",
        "target": "table eight • three • table nine • two"
      },
      {
        "role": "supervisor",
        "en": "Table nine has asked to delay the main course by ten minutes. What will you tell the team?",
        "hint": [
          "Změna se týká dalšího chodu, ne polévek. Předejte ji správné osobě.",
          "Zmena sa týka ďalšieho chodu, nie polievok. Odovzdajte ju správnej osobe."
        ],
        "options": [
          [
            "Oznámit změnu všem stolům a zrušit polévky.",
            "Oznámiť zmenu všetkým stolom a zrušiť polievky."
          ],
          [
            "Bez oznámení odložit výdej podle sebe.",
            "Bez oznámenia odložiť výdaj podľa seba."
          ],
          [
            "Oznámit kuchyni stůl 9, hlavní chod +10 minut, vyžádat potvrzení.",
            "Oznámiť kuchyni stôl 9, hlavný chod +10 minút, vyžiadať potvrdenie."
          ]
        ],
        "best": 2,
        "model": "Table nine's main course is delayed by ten minutes. Please confirm the change; the soup order remains unchanged.",
        "target": "table nine • main course • ten minutes • confirm"
      }
    ]
  },
  {
    "id": "bill",
    "name": [
      "Účet a omluva",
      "Účet a ospravedlnenie"
    ],
    "level": "A2–B1",
    "track": "service",
    "code": "K06.3",
    "brief": [
      "Host žádá účet a upozorní na nesrovnalost. Ověřte položky dříve, než požádáte o úhradu.",
      "Hosť žiada účet a upozorní na nezrovnalosť. Overte položky skôr, než požiadate o úhradu."
    ],
    "turns": [
      {
        "role": "guest",
        "en": "Could we have the bill, please? I think you charged us for three coffees, but we had two.",
        "hint": [
          "Host upozorňuje na jednu kávu navíc. Prověřte účet.",
          "Hosť upozorňuje na jednu kávu navyše. Preverte účet."
        ],
        "options": [
          [
            "Omluvit se, ověřit objednávku a pozastavit platbu do vyjasnění.",
            "Ospravedlniť sa, overiť objednávku a pozastaviť platbu do vyjasnenia."
          ],
          [
            "Říci, že účet nelze zkontrolovat.",
            "Povedať, že účet nemožno skontrolovať."
          ],
          [
            "Vyžadovat platbu bez kontroly.",
            "Vyžadovať platbu bez kontroly."
          ]
        ],
        "best": 0,
        "model": "Of course. I'm sorry for the confusion. Let me check the order before you pay.",
        "target": "the bill • check • before you pay"
      },
      {
        "role": "supervisor",
        "en": "I've confirmed there were two coffees. Please explain the correction and present the updated bill.",
        "hint": [
          "Vedoucí potvrdil dvě kávy. Předložte opravený účet.",
          "Vedúci potvrdil dve kávy. Predložte opravený účet."
        ],
        "options": [
          [
            "Ponechat původní částku.",
            "Ponechať pôvodnú sumu."
          ],
          [
            "Opravit účet podle potvrzení a sdělit změnu hostovi.",
            "Opraviť účet podľa potvrdenia a oznámiť zmenu hosťovi."
          ],
          [
            "Slíbit libovolnou slevu.",
            "Sľúbiť ľubovoľnú zľavu."
          ]
        ],
        "best": 1,
        "model": "We've corrected the bill to two coffees. Here is the updated bill. Thank you for your patience.",
        "target": "corrected • updated bill • thank you"
      }
    ]
  },
  {
    "id": "quality",
    "name": [
      "Kontrola kvality před výdejem",
      "Kontrola kvality pred výdajom"
    ],
    "level": "B1",
    "track": "both",
    "code": "K09.1",
    "brief": [
      "Kolegovi nesedí výstup s dohodnutým standardem. Popište rozdíl a navrhněte bezpečnou kontrolu.",
      "Kolegovi nesedí výstup s dohodnutým štandardom. Opíšte rozdiel a navrhnite bezpečnú kontrolu."
    ],
    "turns": [
      {
        "role": "colleague",
        "en": "These two portions do not match our reference plate. How should we check them?",
        "hint": [
          "Porovnejte porce se vzorem, bez domýšlení příčiny.",
          "Porovnajte porcie so vzorom, bez domýšľania príčiny."
        ],
        "options": [
          [
            "Podat je bez kontroly.",
            "Podať ich bez kontroly."
          ],
          [
            "Označit je za nebezpečné bez důkazů.",
            "Označiť ich za nebezpečné bez dôkazov."
          ],
          [
            "Porovnat velikost a vzhled se standardem a hlásit odchylku.",
            "Porovnať veľkosť a vzhľad so štandardom a hlásiť odchýlku."
          ]
        ],
        "best": 2,
        "model": "Let's compare the portion size and presentation with the reference plate and report any differences.",
        "target": "portion size • presentation • reference plate"
      },
      {
        "role": "supervisor",
        "en": "One portion is smaller than the standard. Please explain the next step before service.",
        "hint": [
          "Vedoucí potvrdil menší porci. Výdej až po nápravě a ověření.",
          "Vedúci potvrdil menšiu porciu. Výdaj až po náprave a overení."
        ],
        "options": [
          [
            "Podat menší porci, host si nevšimne.",
            "Podať menšiu porciu, hosť si nevšimne."
          ],
          [
            "Upravit podle schváleného standardu a znovu ověřit.",
            "Upraviť podľa schváleného štandardu a znova overiť."
          ],
          [
            "Změnit libovolně obě porce.",
            "Zmeniť ľubovoľne obe porcie."
          ]
        ],
        "best": 1,
        "model": "We will correct the smaller portion according to the agreed standard and check both portions again before service.",
        "target": "correct • agreed standard • check again"
      }
    ]
  }
];

const espDrafts=new Map();
const espVersion=1;
function espScenario(id){return ESP_SCENARIOS.find(s=>s.id===id)}
function espCases(track){return ESP_SCENARIOS.filter(s=>s.track==='both'||s.track===track)}
function espAvailable(s,p=person()){return !!s&&espCases(p.track).includes(s)}
function espRole(r){return {guest:t('Host','Hosť'),colleague:t('Kolega'),supervisor:t('Vedoucí','Vedúci')}[r]}
function espRecords(m){return Array.isArray(m.englishPractice)?m.englishPractice.filter(r=>{const s=r&&espScenario(r.scenarioId);return s&&typeof r.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&['pending','approved','returned'].includes(r.status)&&Array.isArray(r.answers)&&r.answers.length===2&&r.answers.every((a,i)=>a&&espValidAnswer(s.turns[i],a.choice,a.reply))}):[]}
function espStatus(status){return status==='approved'?t('Pedagog posoudil simulaci','Pedagóg posúdil simuláciu'):status==='returned'?t('K doplnění','Na doplnenie'):t('Čeká na posouzení','Čaká na posúdenie')}
function espAssess(s,answers){
 const checks=s.turns.map((turn,i)=>answers[i]?.choice===turn.best);
 return {checks,correct:checks.filter(Boolean).length,critical:!!s.critical&&checks.some(x=>!x)};
}
function espValidText(value){return typeof value==='string'&&value.trim().length>=5&&value.trim().length<=600&&/[a-z]/i.test(value)}
function espValidAnswer(turn,choice,value){return Number.isInteger(choice)&&choice>=0&&choice<turn.options.length&&espValidText(value)}
function espRoleStrip(active){
 const roles=[['01',t('Host / partner','Hosť / partner')],['02',t('Kolega / vedoucí','Kolega / vedúci')],['03',t('Jazykový mentor','Jazykový mentor')],['04',t('Odborný mentor','Odborný mentor')]];
 return '<ol class="esp-steps" aria-label="'+html(t('Čtyři spolupracující role','Štyri spolupracujúce roly'))+'">'+roles.map(([n,label],i)=>'<li class="'+(active.includes(i)?'esp-active':'')+'"><small>'+n+'</small><b>'+html(label)+'</b></li>').join('')+'</ol>';
}
function espPage(){
 const p=person(),m=data(),d=espDrafts.get(p.id),s=d&&espScenario(d.id);
 const intro=title(p.name+' · '+profession(p),t('Profesní angličtina','Profesijná angličtina'),t('Praktické situace z gastronomie. Nacvičte angličtinu i správný pracovní postup.','Praktické situácie z gastronómie. Nacvičte angličtinu aj správny pracovný postup.'));
 const disclaimer='<p class="esp-notice">'+html(t('Modelové role agentů · předem připravené dialogy a pravidla. Bez živé AI, bez odesílání údajů. Jazykové odpovědi hodnotí pedagog; simulace nepotvrzuje kompetenční úroveň.','Modelové roly agentov · vopred pripravené dialógy a pravidlá. Bez živej AI, bez odosielania údajov. Jazykové odpovede hodnotí pedagóg; simulácia nepotvrdzuje kompetenčnú úroveň.'))+'</p>';
 if(!d||!espAvailable(s,p)){
  return intro+disclaimer+espRoleStrip([0,1,2,3])+'<div class="esp-cards">'+espCases(p.track).map(c=>'<article class="esp-card"><span class="ey">'+html(c.level+' · '+c.code)+'</span><h2>'+html(loc(c.name))+'</h2><p>'+html(loc(c.brief))+'</p>'+action('esp-start',t('Zahájit nácvik','Začať nácvik'),c.id,'button primary')+'</article>').join('')+'</div>'+espPortfolio(m);
 }
 if(d.answers.length===2)return intro+disclaimer+espRoleStrip([2,3])+'<section class="esp-panel"><h2>'+html(loc(s.name))+'</h2>'+espFeedback(s,d.answers)+'<div class="actions">'+action('esp-save',t('Uložit do deníku a předložit pedagogovi','Uložiť do denníka a predložiť pedagógovi'),s.id,'button primary')+action('esp-restart',t('Nacvičit znovu','Precvičiť znova'),s.id,'button')+'</div><p class="esp-muted">'+html(t('Výsledek čeká na posouzení pedagoga. Předání není potvrzením úrovně.','Výsledok čaká na posúdenie pedagóga. Odovzdanie nie je potvrdením úrovne.'))+'</p></section>';
 const index=d.answers.length,turn=s.turns[index];
 return intro+disclaimer+espRoleStrip([index])+'<section class="esp-panel"><div class="esp-context"><span class="ey">'+html(s.level+' · '+(index+1)+'/2')+'</span><button type="button" class="text-link" data-do="esp-exit">'+html(t('Změnit situaci','Zmeniť situáciu'))+'</button></div><h2>'+html(loc(s.name))+'</h2><p>'+html(loc(s.brief))+'</p>'+
 (index?'<p class="esp-handoff"><b>'+html(t('Předání role','Odovzdanie roly'))+'</b> · '+html(d.answers[0].choice===s.turns[0].best?t('První krok byl podle modelového postupu. Nyní přichází doplnění informace.','Prvý krok bol podľa modelového postupu. Teraz prichádza doplnenie informácie.'):t('První krok nebyl podle modelového postupu. Kolega přináší doplnění – zvažte nápravu.','Prvý krok nebol podľa modelového postupu. Kolega prináša doplnenie – zvážte nápravu.'))+'</p>':'')+
 '<article class="esp-dialogue"><span class="ey">'+html(espRole(turn.role)+' · '+t('modelový agent','modelový agent'))+'</span><p lang="en">'+html(turn.en)+'</p>'+action('esp-listen',t('Poslechnout anglicky','Vypočuť anglicky'),s.id,'button')+'<details><summary>'+html(t('Nápověda česky / slovensky','Pomôcka česky / slovensky'))+'</summary><p>'+html(loc(turn.hint))+'</p></details></article>'+
 '<form id="esp-answer" data-scenario="'+html(s.id)+'" data-turn="'+index+'"><fieldset><legend>'+html(t('1. Jaký pracovní krok zvolíte?','1. Aký pracovný krok zvolíte?'))+'</legend>'+turn.options.map((o,i)=>'<label class="esp-choice"><input type="radio" name="step" required value="'+i+'"><span>'+html(loc(o))+'</span></label>').join('')+'</fieldset><label>'+html(t('2. Napište vlastní odpověď v angličtině','2. Napíšte vlastnú odpoveď v angličtine'))+'<textarea name="reply" lang="en" required minlength="5" maxlength="600" rows="3" placeholder="Your reply…"></textarea></label><p class="esp-muted">'+html(t('Používejte jen modelové údaje; skutečná jména ani kontakty nevkládejte.','Používajte iba modelové údaje; skutočné mená ani kontakty nevkladajte.'))+'</p><div class="actions"><button type="submit" class="button primary">'+html(index?t('Zobrazit zpětnou vazbu','Zobraziť spätnú väzbu'):t('Předat kolegovi','Odovzdať kolegovi'))+'</button></div><p data-esp-error role="alert"></p></form></section>';
}
function espFeedback(s,answers){
 const result=espAssess(s,answers);
 return '<div class="esp-feedback"><article><span class="ey">'+html(t('Jazykový mentor · vzor','Jazykový mentor · vzor'))+'</span><h3>'+html(t('Porovnejte vlastní angličtinu s příkladem','Porovnajte vlastnú angličtinu s príkladom'))+'</h3>'+s.turns.map((turn,i)=>'<div class="esp-review-turn"><small>'+html(espRole(turn.role))+'</small><p lang="en">'+html(turn.en)+'</p><small>'+html(t('Vaše odpověď','Vaša odpoveď'))+'</small><p lang="en">'+html(answers[i].reply)+'</p><small>'+html(t('Možný vzor','Možný vzor'))+'</small><p lang="en">'+html(turn.model)+'</p><small>'+html(t('Klíčová slova','Kľúčové slová'))+' · '+html(turn.target)+'</small></div>').join('')+'<p class="esp-muted">'+html(t('Vzor není automatická jazyková známka. Gramatiku, výslovnost a srozumitelnost posuzuje pedagog.','Vzor nie je automatická jazyková známka. Gramatiku, výslovnosť a zrozumiteľnosť posudzuje pedagóg.'))+'</p></article>'+
 '<article><span class="ey">'+html(t('Odborný mentor · pravidla scénáře','Odborný mentor · pravidlá scenára'))+'</span><h3>'+html(t('Pracovní postup','Pracovný postup'))+' · '+result.correct+'/2</h3>'+s.turns.map((turn,i)=>'<div class="esp-review-turn"><b>'+html(result.checks[i]?t('Podle modelového postupu','Podľa modelového postupu'):t('Je třeba upravit','Treba upraviť'))+'</b><p>'+html(t('Zvolený krok','Zvolený krok')+': '+loc(turn.options[answers[i].choice]))+'</p><p>'+html(t('Doporučený krok','Odporúčaný krok')+': '+loc(turn.options[turn.best]))+'</p></div>').join('')+
 (result.critical?'<p class="esp-critical" role="alert">'+html(t('Bezpečnostní chyba: nácvik nelze potvrdit; ověřte postup s pedagogem a scénář zopakujte.','Bezpečnostná chyba: nácvik nemožno potvrdiť; overte postup s pedagógom a scenár zopakujte.'))+'</p>':'')+'<p class="esp-muted">'+html(t('Vazba na pracovní návrh kompetence','Väzba na pracovný návrh kompetencie'))+' · '+html(s.code+' '+(competency(s.code)?.name||''))+'</p></article></div>';
}
function espRecordBody(r){
 const s=espScenario(r.scenarioId);if(!s)return '';
 return '<div class="esp-evidence"><p><b>'+html(espStatus(r.status))+'</b> · '+html(s.code+' · '+s.level)+'</p>'+espFeedback(s,r.answers)+(r.review?'<p><b>'+html(t('Zpětná vazba pedagoga','Spätná väzba pedagóga'))+'</b><br>'+html(r.review.note)+'</p>':'')+'</div>';
}
function espPortfolio(m){
 const records=espRecords(m).slice().reverse();
 return records.length?'<section class="esp-history"><h2>'+html(t('Profesní angličtina · nácviky','Profesijná angličtina · nácviky'))+'</h2><p>'+html(t('Samostatné doklady simulace. Nejde o potvrzené kompetenční úrovně.','Samostatné doklady simulácie. Nejde o potvrdené kompetenčné úrovne.'))+'</p>'+records.map(r=>'<details><summary>'+html(dateLabel(r.day)+' · '+loc(espScenario(r.scenarioId).name)+' · '+espStatus(r.status))+'</summary>'+espRecordBody(r)+'</details>').join('')+'</section>':'';
}
function espTeacher(m){
 const records=espRecords(m).slice().reverse();
 return '<section class="esp-history" id="esp-teacher"><h2>'+html(t('Profesní angličtina · posouzení simulací','Profesijná angličtina · posúdenie simulácií'))+'</h2><p>'+html(t('Posuzujte odpovědi žáka, nikoli jazykový vzor. Potvrzení je jen posouzení nácviku v této fiktivní ukázce. Nemění úroveň odborné kompetence.','Posudzujte odpovede žiaka, nie jazykový vzor. Potvrdenie je iba posúdenie nácviku v tejto fiktívnej ukážke. Nemení úroveň odbornej kompetencie.'))+'</p>'+
 (records.length?records.map(r=>{const s=espScenario(r.scenarioId),a=espAssess(s,r.answers);return '<details '+(r.status==='pending'?'open':'')+'><summary>'+html(dateLabel(r.day)+' · '+loc(s.name)+' · '+espStatus(r.status))+'</summary>'+espRecordBody(r)+(r.status==='pending'?'<form class="esp-teacher-review" data-esp-review="'+html(r.id)+'"><fieldset><legend>'+html(t('Rubrika pedagoga','Rubrika pedagóga'))+'</legend><label class="esp-choice"><input type="checkbox" name="communication"><span>'+html(t('Anglická sdělení jsou srozumitelná, věcná a vhodná pro dané role.','Anglické oznámenia sú zrozumiteľné, vecné a vhodné pre dané roly.'))+'</span></label><label class="esp-choice"><input type="checkbox" name="procedure"><span>'+html(t('Zvolený odborný postup a předání informací jsou správné a bezpečné.','Zvolený odborný postup a odovzdanie informácií sú správne a bezpečné.'))+'</span></label></fieldset><label>'+html(t('Komentář pedagoga','Komentár pedagóga'))+'<textarea name="note" required maxlength="600" rows="2"></textarea></label><div class="actions"><button type="submit" name="decision" value="approved" class="button primary" '+(a.critical?'disabled':'')+'>'+html(t('Potvrdit posouzení nácviku','Potvrdiť posúdenie nácviku'))+'</button><button type="submit" name="decision" value="returned" class="button">'+html(t('Vrátit k doplnění','Vrátiť na doplnenie'))+'</button></div><p data-esp-error role="alert"></p></form>':'')+'</details>'}).join(''):'<p>'+html(t('Žák zatím nepředložil žádný nácvik.','Žiak zatiaľ nepredložil žiadny nácvik.'))+'</p>')+'</section>';
}
function espAction(act,val){
 guard(role==='student'&&view==='english');
 const p=person();
 if(act!=='esp-listen'&&typeof window!=='undefined')window.speechSynthesis?.cancel();
 if(act==='esp-exit'){espDrafts.delete(p.id);render(true);return}
 const s=espScenario(val);guard(espAvailable(s,p));
 if(act==='esp-listen'){const d=espDrafts.get(p.id);guard(d?.id===s.id&&d.answers.length<2);const synth=window.speechSynthesis;const voice=synth?.getVoices()?.find(v=>v.localService&&v.lang.toLowerCase().startsWith('en'));if(!voice||typeof SpeechSynthesisUtterance!=='function'){tell(t('Místní anglický hlas není v tomto zařízení dostupný. Text je zobrazen.','Miestny anglický hlas nie je v tomto zariadení dostupný. Text je zobrazený.'));return}synth.cancel();const u=new SpeechSynthesisUtterance(s.turns[d.answers.length].en);u.voice=voice;u.lang=voice.lang;synth.speak(u);return}
 if(act==='esp-start'||act==='esp-restart'){espDrafts.set(p.id,{id:s.id,answers:[]});render(true);return}
 if(act==='esp-save'){
  const d=espDrafts.get(p.id);guard(d?.id===s.id&&d.answers.length===2&&d.answers.every((a,i)=>espValidAnswer(s.turns[i],a.choice,a.reply)));
  const rec={id:'esp-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)),version:espVersion,scenarioId:s.id,competencyCode:s.code,day:dayStamp(),created:new Date().toISOString(),status:'pending',answers:d.answers.map(x=>({...x})),modelResult:espAssess(s,d.answers)};
  mutate(m=>{m.englishPractice=espRecords(m);m.englishPractice.push(rec)});
  espDrafts.delete(p.id);render(true);tell(t('Nácvik je v deníku a čeká na pedagoga.','Nácvik je v denníku a čaká na pedagóga.'));
 }
}
function espDecision(rec,decision,feedback){
 if(!rec||rec.status!=='pending'||!['approved','returned'].includes(decision)||typeof feedback.note!=='string'||!feedback.note.trim()||feedback.note.trim().length>600)return false;
 const s=espScenario(rec.scenarioId);
 if(!s||decision==='approved'&&(!feedback.communication||!feedback.procedure||espAssess(s,rec.answers).critical))return false;
 rec.status=decision;rec.review={at:new Date().toISOString(),author:'PED-01 · '+t('ukázka','ukážka'),communication:!!feedback.communication,procedure:!!feedback.procedure,note:feedback.note.trim()};return true;
}
document.addEventListener('submit',e=>{
 const form=e.target;if(form.id!=='esp-answer'&&!form.hasAttribute('data-esp-review'))return;
 e.preventDefault();
 if(busy||audioSession)return;
 const error=form.querySelector('[data-esp-error]');
 try{
  if(form.id==='esp-answer'){
   guard(role==='student'&&view==='english');const p=person(),d=espDrafts.get(p.id),s=d&&espScenario(d.id);
   guard(espAvailable(s,p)&&form.dataset.scenario===s.id&&Number(form.dataset.turn)===d.answers.length&&d.answers.length<2);
   const v=form.elements,choice=v.step.value===''?-1:Number(v.step.value),reply=v.reply.value.trim();
   if(!espValidAnswer(s.turns[d.answers.length],choice,reply)){error.textContent=t('Vyberte krok a napište vlastní anglickou odpověď.','Vyberte krok a napíšte vlastnú anglickú odpoveď.');return}
   window.speechSynthesis?.cancel();d.answers.push({choice,reply});render(true);return;
  }
  guard(role==='teacher'&&view==='inspect');
  const id=form.dataset.espReview,v=form.elements,decision=e.submitter?.value;
  const feedback={communication:v.communication.checked,procedure:v.procedure.checked,note:v.note.value.trim()};
  const candidate=espRecords(data()).find(r=>r.id===id);
  if(!espDecision(candidate,decision,feedback)){error.textContent=t('Vyplňte komentář a při potvrzení všechna kritéria; bezpečnostní chybu vraťte k doplnění.','Vyplňte komentár a pri potvrdení všetky kritériá; bezpečnostnú chybu vráťte na doplnenie.');return}
  mutate(m=>guard(espDecision(espRecords(m).find(r=>r.id===id),decision,feedback)));render();tell(t('Posouzení nácviku uloženo.','Posúdenie nácviku uložené.'));
 }catch(ex){problem(ex)}
});
