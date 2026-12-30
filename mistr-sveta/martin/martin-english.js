/* Odborná angličtina · lokálna výuková simulácia bez AI API. */
(() => {
  'use strict';
  const cases = {
  "6445-h": [
    {
      "id": "allergen",
      "title": "Alergén v objednávke",
      "level": "A2–B1",
      "context": "Pri výdaji sa kolega pýta na zloženie pokrmu pre hosťa s alergiou. V cvičnej situácii zloženie nie je potvrdené.",
      "skills": [
        "COOK-D1-C05",
        "COOK-D2-C01",
        "COOK-D2-C03",
        "COOK-K-B"
      ],
      "words": [
        [
          "allergy",
          "alergia"
        ],
        [
          "ingredient card",
          "karta zloženia"
        ],
        [
          "check with the chef",
          "overiť u šéfkuchára"
        ],
        [
          "hold the order",
          "pozastaviť objednávku"
        ]
      ],
      "turns": [
        {
          "role": "Hosť",
          "prompt": "I have a nut allergy. Is this dish safe for me?",
          "options": [
            {
              "text": "Yes, it should be fine. It looks safe.",
              "lang": true,
              "work": false,
              "lf": "Veta je prirodzená, ale význam je príliš istý.",
              "wf": "Odhad z názvu alebo vzhľadu pokrmu nestačí. Informáciu overte."
            },
            {
              "text": "Wait chef check, I no know.",
              "lang": false,
              "work": true,
              "lf": "Skúste: I don't know yet. I'll check with the chef.",
              "wf": "Zvolili ste overenie u zodpovednej osoby; hosť potrebuje jasné vysvetlenie."
            },
            {
              "text": "I cannot confirm that yet. I will check the ingredient card with the chef.",
              "lang": true,
              "work": true,
              "lf": "Zdvorilá, zrozumiteľná odpoveď; bezpečne vyjadruje neistotu.",
              "wf": "Neprisľúbili ste bezpečnosť bez overenia."
            }
          ]
        },
        {
          "role": "Kolega v kuchyni",
          "prompt": "The ingredient card is not clear. Shall I serve it now?",
          "warning": "The guest still needs a verified answer before we serve. What should we do?",
          "options": [
            {
              "text": "No serve. Ask chef.",
              "lang": false,
              "work": true,
              "lf": "Skúste: Please don't serve it yet. Ask the chef.",
              "wf": "Správny bezpečný postup, ale spresnite ho pre kolegu."
            },
            {
              "text": "Please hold the order. Let's ask the chef to confirm the ingredients.",
              "lang": true,
              "work": true,
              "lf": "Jasná zdvorilá žiadosť a spoločný ďalší krok.",
              "wf": "Pozastavili ste výdaj a odovzdali neistotu zodpovednej osobe."
            },
            {
              "text": "Just serve it; I think the guest will be fine.",
              "lang": true,
              "work": false,
              "lf": "Gramaticky zrozumiteľné; formulácia je nevhodná v tomto kontexte.",
              "wf": "Neoverenú informáciu nesmiete zameniť za potvrdenie."
            }
          ]
        }
      ]
    },
    {
      "id": "delay",
      "title": "Výdaj jedla sa oneskorí",
      "level": "A2–B1",
      "context": "Pri spoločnom obede sa jeden pokrm pripravuje dlhšie. Obsluhe treba včas odovzdať presnú informáciu.",
      "skills": [
        "COOK-D1-C06",
        "COOK-D2-C01",
        "COOK-D2-C03",
        "COOK-K-B"
      ],
      "words": [
        [
          "delay",
          "oneskorenie"
        ],
        [
          "estimate",
          "odhad"
        ],
        [
          "ready",
          "hotový"
        ],
        [
          "update",
          "nová informácia"
        ]
      ],
      "turns": [
        {
          "role": "Kolega z obsluhy",
          "prompt": "Table four is asking for their main courses. Are all four ready?",
          "options": [
            {
              "text": "Three are ready. The fourth needs about five more minutes. I'll keep you updated.",
              "lang": true,
              "work": true,
              "lf": "Zrozumiteľné počty a časový odhad.",
              "wf": "Obsluha dostala konkrétnu informáciu a prisľúbenú aktualizáciu."
            },
            {
              "text": "Yes, everything is ready.",
              "lang": true,
              "work": false,
              "lf": "Veta je správna, ale nezodpovedá situácii.",
              "wf": "Vytvára nepresné očakávania hosťa."
            },
            {
              "text": "Three ready, fourth five minutes more.",
              "lang": false,
              "work": true,
              "lf": "Skúste: Three are ready; the fourth needs five more minutes.",
              "wf": "Podali ste dôležité fakty; doplňte dohodu o aktualizácii."
            }
          ]
        },
        {
          "role": "Hosť",
          "prompt": "I appreciate the update. Will we all eat together?",
          "warning": "We received conflicting information about our meals. Can you clarify?",
          "options": [
            {
              "text": "Yes, exactly in five minutes, guaranteed.",
              "lang": true,
              "work": false,
              "lf": "Zrozumiteľné, no príliš kategorické.",
              "wf": "Neoverený odhad nie je garantovaný termín."
            },
            {
              "text": "Sorry, I talk to service now.",
              "lang": false,
              "work": true,
              "lf": "Skúste: I'm sorry. I'll talk to the service team now.",
              "wf": "Správne zapájate obsluhu, aby hosť dostal overenú informáciu."
            },
            {
              "text": "I'm sorry for the delay. I'll coordinate with the service team so we can confirm the next step.",
              "lang": true,
              "work": true,
              "lf": "Prirodzené ospravedlnenie a presné vymedzenie ďalšieho kroku.",
              "wf": "Nesľubujete neoverený čas a koordinujete ďalší postup s obsluhou."
            }
          ]
        }
      ]
    }
  ],
  "6444-h": [
    {
      "id": "order",
      "title": "Objednávka zo stola v angličtine",
      "level": "A2–B1",
      "context": "Hosť objednáva polievku a vodu. Chce vedieť, či polievka obsahuje mlieko; schválené podklady nemáte pri sebe.",
      "skills": [
        "SERVICE-D1-C01",
        "SERVICE-D2-C01",
        "SERVICE-D1-C05",
        "SERVICE-K-B"
      ],
      "words": [
        [
          "order",
          "objednávka"
        ],
        [
          "still water",
          "neperlivá voda"
        ],
        [
          "contains milk",
          "obsahuje mlieko"
        ],
        [
          "confirm",
          "potvrdiť"
        ]
      ],
      "turns": [
        {
          "role": "Hosť",
          "prompt": "I'd like the soup and still water, please. Does the soup contain milk?",
          "options": [
            {
              "text": "Soup water. Wait milk check.",
              "lang": false,
              "work": true,
              "lf": "Skúste: Soup and still water. I'll check whether it contains milk.",
              "wf": "Správne odkladáte potvrdenie zloženia."
            },
            {
              "text": "Of course. I'll confirm the ingredients with the kitchen before I place your order.",
              "lang": true,
              "work": true,
              "lf": "Prirodzené prijatie objednávky a vysvetlenie ďalšieho kroku.",
              "wf": "Presne evidujete požiadavku a overíte zloženie."
            },
            {
              "text": "Sure, it doesn't contain milk.",
              "lang": true,
              "work": false,
              "lf": "Gramaticky správna veta; neoverený obsah je problém.",
              "wf": "Bez potvrdenia nie je možné tvrdiť, že mlieko neobsahuje."
            }
          ]
        },
        {
          "role": "Kolega v kuchyni",
          "prompt": "The guest is waiting for an answer. What exactly should we verify?",
          "warning": "Before confirming the order, can you tell me what the guest needs checked?",
          "options": [
            {
              "text": "Please check the approved ingredient information for milk and let me know before we serve.",
              "lang": true,
              "work": true,
              "lf": "Jasne formulovaná žiadosť s pracovnou terminológiou.",
              "wf": "Overenie smeruje k určenému podkladu; výdaj počká."
            },
            {
              "text": "Just send the soup to the table.",
              "lang": true,
              "work": false,
              "lf": "Veta je zrozumiteľná, ale vecne chybná.",
              "wf": "Požiadavka hosťa zostáva nevyriešená."
            },
            {
              "text": "Check milk before serve please.",
              "lang": false,
              "work": true,
              "lf": "Skúste: Please check for milk before we serve.",
              "wf": "Správne požadujete overenie pred výdajom."
            }
          ]
        }
      ]
    },
    {
      "id": "complaint",
      "title": "Hosť reklamuje účet",
      "level": "B1",
      "context": "Hosť namieta jednu položku na účte. Úprava účtu musí vychádzať z overeného záznamu a schválenia oprávnenej osoby.",
      "skills": [
        "SERVICE-D2-C01",
        "SERVICE-D2-C03",
        "SERVICE-P-04",
        "SERVICE-K-B"
      ],
      "words": [
        [
          "bill",
          "účet"
        ],
        [
          "charge",
          "účtovaná položka"
        ],
        [
          "receipt",
          "doklad"
        ],
        [
          "verify",
          "overiť"
        ]
      ],
      "turns": [
        {
          "role": "Hosť",
          "prompt": "Excuse me, I think we've been charged for an extra coffee.",
          "options": [
            {
              "text": "You are wrong. The bill is correct.",
              "lang": true,
              "work": false,
              "lf": "Vety sú zrozumiteľné, tón je nevhodný pri reklamácii.",
              "wf": "Odmietli ste reklamáciu pred overením."
            },
            {
              "text": "Sorry, I check bill now.",
              "lang": false,
              "work": true,
              "lf": "Skúste: I'm sorry. I'll check the bill now.",
              "wf": "Uznali ste požiadavku a začnete kontrolu."
            },
            {
              "text": "I'm sorry about that. Let me check your order and the bill.",
              "lang": true,
              "work": true,
              "lf": "Prirodzené a profesionálne vyjadrenie.",
              "wf": "Overíte doklady bez okamžitého neoprávneného zásahu."
            }
          ]
        },
        {
          "role": "Vedúci zmeny",
          "prompt": "The receipt and order differ. Have you changed anything in the till?",
          "warning": "The guest still disputes the bill. Let's check the transaction first.",
          "options": [
            {
              "text": "No change. Need your approval.",
              "lang": false,
              "work": true,
              "lf": "Skúste: I haven't changed anything. I need your approval.",
              "wf": "Dodržali ste hranicu oprávnenia."
            },
            {
              "text": "No, I haven't. I've recorded the discrepancy and need your approval before any correction.",
              "lang": true,
              "work": true,
              "lf": "Správne vyjadrujete uskutočnený a neuskutočnený krok.",
              "wf": "Rozlišujete podklad, oprávnenie a následnú opravu."
            },
            {
              "text": "I deleted the charge without checking.",
              "lang": true,
              "work": false,
              "lf": "Veta je zrozumiteľná, ale popisuje nesprávny postup.",
              "wf": "Zmena účtu bez schválenia by prepísala podklad."
            }
          ]
        }
      ]
    }
  ],
  "6323-k": [
    {
      "id": "checkin",
      "title": "Hotelová recepcia: prekrývajúce sa rezervácie",
      "level": "A2–B1",
      "context": "Cvičný systém zobrazuje fiktívnu kolíziu dvoch rezervácií na tú istú izbu. Hosť čaká.",
      "skills": [
        "ha-p03-01",
        "ha-p03-04",
        "ha-p05-04",
        "ha-p01-03"
      ],
      "words": [
        [
          "reservation",
          "rezervácia"
        ],
        [
          "room availability",
          "dostupnosť izby"
        ],
        [
          "confirmation",
          "potvrdenie"
        ],
        [
          "check-in",
          "príchod a registrácia"
        ]
      ],
      "turns": [
        {
          "role": "Hosť",
          "prompt": "Hello. I have a reservation for tonight. Can I check in now?",
          "options": [
            {
              "text": "Welcome. May I check the reservation and room availability before I confirm your room?",
              "lang": true,
              "work": true,
              "lf": "Zdvorilý pozdrav a formulácia kontrolného kroku.",
              "wf": "Najprv overíte rezerváciu a dostupnosť."
            },
            {
              "text": "Yes, your room is definitely ready.",
              "lang": true,
              "work": false,
              "lf": "Veta je správna, no obsah je zatiaľ neoverený.",
              "wf": "Izbu nemožno potvrdiť pri nevyriešenej kolízii."
            },
            {
              "text": "Hello, reservation I check now.",
              "lang": false,
              "work": true,
              "lf": "Skúste: Hello. I'll check your reservation now.",
              "wf": "Správne overujete stav pred potvrdením."
            }
          ]
        },
        {
          "role": "Vedúci recepcie",
          "prompt": "There are two bookings for the same room. What information have you verified?",
          "warning": "We cannot promise a room until the booking conflict is resolved. What is your next step?",
          "options": [
            {
              "text": "I'll cancel one booking without checking.",
              "lang": true,
              "work": false,
              "lf": "Zdanie istoty nezodpovedá zadaniu.",
              "wf": "Neoprávnené zrušenie môže poškodiť dohodnutú službu."
            },
            {
              "text": "Two bookings. You check another room?",
              "lang": false,
              "work": true,
              "lf": "Skúste: There are two bookings. Could you check another room?",
              "wf": "Správne predkladáte neistotu vedúcemu; uveďte aj overené podklady."
            },
            {
              "text": "I've checked both booking records. I'll keep them unchanged and ask you to confirm the available alternative.",
              "lang": true,
              "work": true,
              "lf": "Zrozumiteľné odovzdanie overeného stavu.",
              "wf": "Zachovávate záznamy a žiadate oprávnenú osobu o ďalší krok."
            }
          ]
        }
      ]
    },
    {
      "id": "hotel-offer",
      "title": "Pobytový balík a kapacita",
      "level": "B1",
      "context": "Hosť chce wellness ako súčasť pobytu. Cvičný katalóg uvádza potrebu rezervácie a nepotvrdenú kapacitu.",
      "skills": [
        "ha-p03-04",
        "ha-p06-01",
        "ha-p05-03",
        "ha-p06-03"
      ],
      "words": [
        [
          "package",
          "pobytový balík"
        ],
        [
          "subject to availability",
          "podľa dostupnosti"
        ],
        [
          "advance booking",
          "rezervácia vopred"
        ],
        [
          "included",
          "zahrnuté"
        ]
      ],
      "turns": [
        {
          "role": "Hosť",
          "prompt": "Does the weekend package include unlimited spa access?",
          "options": [
            {
              "text": "Spa need reservation. I check.",
              "lang": false,
              "work": true,
              "lf": "Skúste: The spa requires a reservation. I'll check availability.",
              "wf": "Správne identifikujete obmedzenie."
            },
            {
              "text": "The spa requires advance booking. I'll check availability and explain what the package includes.",
              "lang": true,
              "work": true,
              "lf": "Profesijná terminológia a presné podmienky.",
              "wf": "Nesľubujete neobmedzenú službu; overíte dostupnosť."
            },
            {
              "text": "Yes, unlimited access is included.",
              "lang": true,
              "work": false,
              "lf": "Veta je prirodzená, ale nepravdivá v zadanom modeli.",
              "wf": "Ponuka nesmie sľubovať viac, než potvrdzuje katalóg."
            }
          ]
        },
        {
          "role": "Kolega z wellness",
          "prompt": "Saturday is fully booked. Sunday afternoon may be available, but not confirmed. How do you respond?",
          "warning": "We must correct the offer. Saturday is fully booked; Sunday is still unconfirmed.",
          "options": [
            {
              "text": "I'll explain that Saturday is unavailable and that I can offer Sunday only after confirmation.",
              "lang": true,
              "work": true,
              "lf": "Správne rozlišujete nedostupnosť a nepotvrdenú možnosť.",
              "wf": "Hosť dostane pravdivé podmienky, nie falošnú rezerváciu."
            },
            {
              "text": "I'll confirm Sunday now so we don't lose the customer.",
              "lang": true,
              "work": false,
              "lf": "Zrozumiteľný, ale problematický sľub.",
              "wf": "Potvrdenie musí vychádzať z reálnej dostupnosti."
            },
            {
              "text": "Saturday no. Sunday maybe, I confirm later.",
              "lang": false,
              "work": true,
              "lf": "Skúste: Saturday is unavailable. I'll confirm Sunday later.",
              "wf": "Správne označujete neistotu a odkladáte potvrdenie."
            }
          ]
        }
      ]
    }
  ]
};
  const states = new Map(), programs = new Map();
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const def = p => ({caseId:cases[p.id][0].id,answers:[]});
  function stateFor(p) { if(!states.has(p.id))states.set(p.id,def(p)); return states.get(p.id); }
  function model(p) {
    const s=stateFor(p), c=cases[p.id].find(entry=>entry.id===s.caseId)||cases[p.id][0];
    const records=s.answers.map((index,t)=>({turn:c.turns[t],answer:c.turns[t].options[index]}));
    return {s,c,records,step:records.length,finished:records.length===c.turns.length};
  }
  function action(label,kind,value='',classes='button',extra='') {
    return '<button type="button" class="'+esc(classes)+'" data-english-action="'+esc(kind)+'" data-english-value="'+esc(value)+'" '+extra+'>'+esc(label)+'</button>';
  }
  function markup(p) {
    if(!cases[p.id])return '<p>Pre tento odbor zatiaľ nie sú pripravené úlohy.</p>';
    programs.set(p.id,p);
    const {s,c,records,step,finished}=model(p);
    const selected=c.turns[step];
    const list=cases[p.id].map(x=>'<option value="'+esc(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+esc(x.title)+'</option>').join('');
    const turns=records.map((r,j)=>'<article class="me-transcript-row"><p class="me-speaker">'+esc(r.turn.role)+' · modelová replika '+(j+1)+'</p><p lang="en">'+esc(j>0&&!records[j-1].answer.work?r.turn.warning:r.turn.prompt)+'</p><p class="me-own" lang="en"><b>Vaša odpoveď:</b> '+esc(r.answer.text)+'</p></article>').join('');
    const vocab='<details class="me-vocab"><summary>Slovník k situácii</summary><dl>'+c.words.map(([en,sk])=>'<dt lang="en">'+esc(en)+'</dt><dd>'+esc(sk)+'</dd>').join('')+'</dl></details>';
    const skills=c.skills.map(id=>p.competencies.find(x=>x.id===id)).filter(Boolean).map(x=>'<button type="button" class="button me-skill" data-ms-action="skill" data-value="'+esc(x.id)+'">'+esc(x.title)+' →</button>').join('');
    let body;
    if(finished) {
      const language=records.filter(r=>r.answer.lang).length, work=records.filter(r=>r.answer.work).length;
      const cards=(label,n,key,flag)=>'<div class="me-review"><h3>'+esc(label)+'</h3><span class="me-count">'+n+' / '+records.length+'</span><ol>'+records.map(r=>'<li class="'+(r.answer[flag]?'me-pass':'me-grow')+'">'+esc(r.answer[key])+'</li>').join('')+'</ol></div>';
      body='<section class="me-results" aria-labelledby="me-result"><h2 id="me-result" tabindex="-1">Spätná väzba dvoch hodnotiteľov</h2><p>Oddelene hodnotíme zvolenú anglickú formuláciu a odborný postup. Hodnotenie je modelové, podľa vopred pripravených odpovedí; nejde o posúdenie výslovnosti ani jazykovej úrovne.</p><div class="me-reviews">'+cards('Jazykový hodnotiteľ',language,'lf','lang')+cards('Odborný hodnotiteľ',work,'wf','work')+'</div><p class="me-note"><strong>Ďalší krok:</strong> Povedzte vlastnými slovami, ako by ste situáciu vyriešili. Skúste si ju s pedagógom alebo spolužiakom. Len pedagóg môže potvrdiť odbornú úroveň; tento nácvik nemení portfólio ani odznaky.</p><div class="me-actions">'+action('Stiahnuť modelový záznam','download')+action('Precvičiť znova','reset','','button primary')+'</div></section>';
    } else {
      const line=step>0&&!records[step-1].answer.work?selected.warning:selected.prompt;
      body='<section class="me-turn" aria-labelledby="me-turn-title"><span class="me-speaker">'+esc(selected.role)+' · rozhovor '+(step+1)+'/'+c.turns.length+'</span><h2 id="me-turn-title" tabindex="-1" lang="en">'+esc(line)+'</h2><div class="me-actions">'+action('Vypočuť anglickú repliku','listen')+'</div><p>Vyberte odpoveď, ktorá je jazykovo zrozumiteľná a odborne zodpovedná.</p><div class="me-choices" role="group" aria-label="Anglické odpovede">'+selected.options.map((x,j)=>'<button type="button" class="me-choice" lang="en" data-english-action="answer" data-english-value="'+j+'"><span>'+String.fromCharCode(65+j)+'</span>'+esc(x.text)+'</button>').join('')+'</div></section>';
    }
    return '<header class="me-head"><span class="ey">'+esc(p.code+' · '+p.title)+'</span><h1>Angličtina v praxi.</h1><p>Trénujte reálne pracovné situácie: hosť, kolega alebo vedúci, jazykový hodnotiteľ a odborný hodnotiteľ.</p><span class="me-tag">MODELOVÝ NÁCVIK · bez živého AI</span></header><div class="me-roles" aria-label="Modelové roly"><span>01 Hosť</span><span>02 Kolega / vedúci</span><span>03 Jazykový hodnotiteľ</span><span>04 Odborný hodnotiteľ</span></div><section class="me-context"><label for="me-case"><strong>Vyberte si situáciu</strong></label><select id="me-case" data-english-action="case">'+list+'</select><p><strong>'+esc(c.title)+'</strong> <span class="me-tag">'+esc(c.level)+' · orientačná náročnosť</span></p><p>'+esc(c.context)+'</p>'+vocab+'</section><p id="me-status" role="status" aria-live="polite">Postup: '+step+' z '+c.turns.length+' replík</p>'+turns+body+'<section class="me-links"><h2>Súvisiace zručnosti odboru</h2><p>Výber vychádza z dodaného profilu absolventa. Anglické situácie sú didaktickým návrhom, nie citáciou školského hodnotenia.</p><div class="me-actions">'+skills+'</div></section>';
  }
  function render(p) {
    return '<section class="me-module" data-english-program="'+esc(p.id)+'">'+markup(p)+'</section>';
  }
  function refresh(el,p,focus=true) {
    if(window.speechSynthesis)window.speechSynthesis.cancel();
    el.innerHTML=markup(p);
    if(focus)el.querySelector('#me-result,#me-turn-title')?.focus({preventScroll:true});
  }
  function current(event) {
    const target=event.target.closest?.('[data-english-action]');
    if(!target)return null;
    const container=target.closest('[data-english-program]'), p=programs.get(container?.dataset.englishProgram);
    return p&&cases[p.id]?{target,container,p}:null;
  }
  document.addEventListener('change',event=>{
    const v=current(event); if(!v||v.target.dataset.englishAction!=='case')return;
    if(!cases[v.p.id].some(c=>c.id===v.target.value))return;
    states.set(v.p.id,{caseId:v.target.value,answers:[]});refresh(v.container,v.p,false);v.container.querySelector('#me-case')?.focus();
  });
  document.addEventListener('click',event=>{
    const v=current(event);if(!v||v.target.disabled)return;
    const {target,container,p}=v,{s,c,step,finished,records}=model(p), kind=target.dataset.englishAction;
    if(kind==='answer'&&!finished){
      const idx=Number(target.dataset.englishValue);
      if(!Number.isInteger(idx)||!c.turns[step].options[idx])return;
      s.answers.push(idx);refresh(container,p);
    }else if(kind==='reset'){s.answers=[];refresh(container,p);}
    else if(kind==='listen'&&!finished){
      if(window.speechSynthesis&&window.SpeechSynthesisUtterance){
        const line=step>0&&!records[step-1].answer.work?c.turns[step].warning:c.turns[step].prompt;
        window.speechSynthesis.cancel();const u=new window.SpeechSynthesisUtterance(line);u.lang='en-GB';u.rate=.88;window.speechSynthesis.speak(u);
      }else container.querySelector('#me-status').textContent='Hlasové čítanie nie je dostupné. Použite písanú repliku.';
    }else if(kind==='download'&&finished){
      const lines=['MAJSTER SVETA · Odborná angličtina · modelový záznam',p.code+' '+p.title,c.title,'Nie je školské hodnotenie ani dôkaz dosiahnutej kompetencie.',''];
      records.forEach((r,j)=>lines.push(r.turn.role+': '+(j>0&&!records[j-1].answer.work?r.turn.warning:r.turn.prompt),'Odpoveď: '+r.answer.text,'Jazyk: '+r.answer.lf,'Odborný postup: '+r.answer.wf,''));
      const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='majster-sveta-anglictina-'+c.id+'.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  });
  window.MartinEnglish=Object.freeze({render,cases});
})();