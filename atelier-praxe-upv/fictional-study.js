'use strict';
// Additive fixtures for the opt-in local presentation only. Never authentication.
window.FICTIONAL_STUDY = (() => {
  const people = [{id:'katka',name:'Katka',stage:'guided'},{id:'vzor',name:'Robin · vyplněný VZOR',stage:'reflection'}];
  const school = 'Modelová SOŠ Dílna · fiktivní obor technické práce';
  const identity = 'Robin · FIKTIVNÍ VZOR';
  const label = 'VZOR · smyšlený průběh, nikoli doklad absolvování';
  const empty = () => ({records:[],events:[],reflections:[],retries:[],sheets:{},prep:{status:'draft'}});
  const date = (month,day) => month+'-'+String(day).padStart(2,'0');
  const row = (practice,n,day,title,values) => ({id:'vzor-'+practice+'-'+n,practiceId:practice,title:'VZOR · '+title,date:day,status:'submitted',competencyReview:{},values:{f6:identity,f7:school,f8:day+' · modelová skupina T1',...values}});
  const table = (index,rows,start=1) => Object.fromEntries(rows.flatMap((cells,r)=>cells.map((v,c)=>['f'+index+'_'+(r+start)+'_'+c,v])));
  const subjects = [
    ['Volba měřidla','vybere měřidlo pro toleranci 0,1 mm a zdůvodní volbu','posuvné měřítko, pravítko a dvě karty s tolerancí','zaměnil rozsah měřidla s jeho rozlišením','porovnal požadovanou toleranci se stupnicí'],
    ['Čtení výkresu','najde tři kóty a přiřadí je k hranám modelu','výkres jednoduchého hranolu a plastový model','přiřadil výšku k šířce v jiném pohledu','otočil model a označil odpovídající hranu'],
    ['Převody jednotek','převede 0,8 cm na milimetry a ověří výsledek odhadem','měřítko a kartičky s jednotkami','přesunul desetinnou čárku opačným směrem','porovnal vypočtený rozměr s centimetrovou stupnicí'],
    ['Tolerance rozměru','rozhodne, zda rozměr leží v zadaném intervalu','tři modelové protokoly měření','považoval horní mez za jmenovitý rozměr','vyznačil dolní a horní mez na číselné ose'],
    ['Vlastnosti materiálů','vybere materiál podle dvou uvedených požadavků','bezpečné vzorky dřeva, plastu a kovu','volil materiál jen podle vzhledu','porovnal hmotnost a požadovanou odolnost'],
    ['Pořadí pracovních operací','seřadí pět kroků přípravy polotovaru a vysvětlí návaznost','obrázkové karty postupu','zařadil kontrolu rozměru až po nevratném kroku','vložil kontrolní bod před další operaci'],
    ['Kontrola kvality','najde odchylku podle dvou kritérií a navrhne další kontrolu','fotografie tří výrobků a kontrolní list','označil estetickou odlišnost jako rozměrovou vadu','oddělil vzhled od měřitelného požadavku'],
    ['Bezpečné pracoviště','rozpozná tři rizika na modelové fotografii a navrhne nápravu','fotografie pracoviště bez osob a karty pravidel','přehlédl překážku v průchodu','zkontroloval pracovní plochu i přístupovou cestu'],
    ['Zápis výsledku měření','zapíše hodnotu, jednotku a použitý přístroj','vzor protokolu a modelové naměřené hodnoty','zapsal číslo bez jednotky','doplnil jednotku a identifikaci typu měřidla'],
    ['Zdůvodnění pracovního postupu','porovná dva postupy a doloží výhodu vybraného','dva popisy postupu a kritéria kvality','zaměnil rychlost za jediné kritérium správnosti','zohlednil také přesnost a bezpečnost'],
    ['Praktické měření hranolu','změří tři rozměry modelu a zopakuje kontrolní měření','plastový hranol a posuvné měřítko','přiložil čelisti šikmo k ploše','srovnal čelisti a měření zopakoval'],
    ['Praktické orýsování','vyznačí na kartonu dvě rovnoběžné čáry ve vzdálenosti 20 mm','karton, tužka, pravítko a úhelník','měřil druhý rozměr od jiné výchozí hrany','zvolil společnou základnu a ověřil rozteč'],
    ['Vzájemná kontrola','posoudí anonymní protokol podle tří kritérií a navrhne opravu','dva modelové protokoly a hodnoticí karta','hodnotil osobu místo konkrétního zápisu','popsal chybějící jednotku a navrhl její doplnění'],
    ['Přenos do nového úkolu','samostatně zvolí postup kontroly jiného modelu a vysvětlí jej','nový model a zadání bez předepsaného postupu','opakoval předchozí postup bez kontroly nových požadavků','nejprve pojmenoval změněnou toleranci a poté zvolil měřidlo']
  ];
  function observation(practice,index) {
    const [topic,goal,equipment,error,correction]=subjects[index];
    const day=date(practice==='group'?'2025-11':'2026-04',2+index);
    const practical=index>=10, type=practical?'Odborný výcvik':'Teoretická výuka';
    return row(practice,index+1,day,(practice==='group'?'Skupinový':'Řízený')+' náslech '+(index+1)+' · '+topic,{
      f8:day+' · Modelový učitel A (smyšlená role)',f9:'T1 · 12 modelových žáků',f10:topic+' · '+(practical?'praktické činnosti':'technologie'),f11:type,
      f12:['Individuální','Ve dvojicích nebo skupinách'],f13:'Žák '+goal+'. Před použitím pomůcek zkontroluje pracovní plochu a respektuje dohodnutý postup.',
      ...table(16,[['0–5 min','Představil úkol: '+goal+'.','Dvojice odhadly řešení a sdělily, co už znají.','Odpovídá odhad dosavadní zkušenosti?'],['5–12 min','Ukázal pomůcku: '+equipment+'. Pojmenoval kritérium úspěchu.','Žáci popsali první krok vlastními slovy.','Rozumějí cíli, nebo pouze opakují zadání?'],['12–20 min','Ponechal dvojice samostatně řešit úkol.','Žák A '+error+'; ostatní pokračovali.','Jakou otázkou odhalit příčinu chyby?'],['20–25 min','Zeptal se: podle čeho rozhodujete? Ukázal pouze sporný krok.','Žák A '+correction+'.','Zvládne další pokus bez pomoci?'],['25–35 min','Zadal obdobný úkol s jiným vzorkem.','Deset z dvanácti splnilo kritérium samostatně, dva s nápovědou.','Který krok vyžadoval nápovědu?'],['35–40 min','Nechal dvojice porovnat postupy podle kritérií.','Dvojice uvedly konkrétní rozdíl a navrhly opravu.','Zpětná vazba se týká práce, ne osoby?'],['40–43 min','Předložil krátký individuální kontrolní úkol.','Každý zaznamenal postup a důvod volby.','Je doloženo individuální porozumění?'],['43–45 min','Shrnul dva důležité kroky a zadal další nácvik.','Dva žáci pojmenovali místo, kde potřebují podporu.','Jak učitel využije odpovědi v další hodině?']],2),
      f20:['Cíl byl žákům srozumitelný'],f21:['Učitel ověřil porozumění','Žák dostal prostor k opravě'],f22:['Příklad z praxe','Otázka nebo problém'],f23:['Žáci sami řešili úkol','Učitel přizpůsobil podporu'],
      f24:'Fiktivní situace, oblasti 1–4: v 12.–20. minutě žák A '+error+'. Po otázce a dílčí podpoře '+correction+'. Cíl byl ověřen dalším samostatným pokusem, nikoli pouze souhlasným kývnutím.',
      f26:['Demonstrace či instruktáž','Samostatná pracovní činnost','Ověřování nebo zkoušení'],f27:'Cíl vyžadoval, aby žák '+goal+'. Krátká demonstrace objasnila kritický krok; následný individuální úkol umožnil odlišit napodobení od samostatného rozhodnutí.',
      f28:['Nástroj, materiál nebo model','Pracovní list nebo učebnice'],f29:'Použité prostředky: '+equipment+'. Žáci s jejich pomocí porovnali vlastní řešení s kritériem a opravili konkrétní chybu; nešlo pouze o ilustraci výkladu.',
      f30:['Podmínky podporovaly soustředění','Byla patrná podpora různých potřeb žáků'],f31:'MODEL ROZHOVORU: učitel vysvětlil, že po chybě nepředává celé řešení. Nabídne otázku a sleduje nový pokus. Moje původní domněnka, že mlčení znamená nezájem, nebyla podložená. Dva žáci potřebovali delší čas.',
      f32:'Převezmu otázku „Podle čeho jste se rozhodl/a?“ a nechám žáka provést další úkol bez mé nápovědy. Zapíšu, který krok zvládl sám. Jde o modelový plán, nikoli o skutečné zjištění.',
      fObs20:'0.–5. minuta: žáci přeformulovali cíl.',fObs21:'20.–25. minuta: žák opravil svůj postup.',fObs22:'5.–12. minuta: zadání využilo model z praxe.',fObs23:'25.–35. minuta: dva žáci dostali dílčí podporu.',fObs26:'Demonstrace následovaná samostatným úkolem.',fObs28:'Porovnání vlastního výsledku s pomůckou.',fObs30:'Volný průchod a prostor pro samostatnou práci.'
    });
  }
  function lesson(index,final=false){
    const [topic,goal,equipment,error,correction]=subjects[index%subjects.length];
    const day=date('2027-04',final?30:5+index);
    return row('continuous',final?'final':index+1,day,(final?'Závěrečný samostatný výstup':'Vlastní výuka '+(index+1))+' · '+topic,{
      f9:(final?'Samostatný závěrečný výstup':'Výstup '+(index+1))+'. Technologie a praktické činnosti, 45 minut. Téma: '+topic+'. Navazuji na předchozí práci s kritérii přesnosti; nové je samostatné zdůvodnění volby.',
      f10:'Žák '+goal+'. Úspěch ověřím individuálním řešením nového zadání a slovním zdůvodněním. Bezpečné zacházení s pomůckami je podmínkou práce.',
      f11:['Názorná ukázka a společný první krok','Samostatná práce s průběžným ověřením','Navazující náročnější úkol pro rychlejší žáky'],
      ...table(12,[['Úvod','0–8 min: představím cíl a nechám porovnat dvě řešení.','Dvojice zvolí řešení a zdůvodní odhad.','Zapíšu důvody volby, nepovažuji odhad za zvládnutí.'],['Hlavní část','8–35 min: krátká ukázka kritického kroku, pak samostatná práce; podporu odstupňuji otázkou.','Každý provede úkol: '+goal+'. Rychlejší vysvětlí alternativu.','Kontrolní list: kritérium, výsledek, potřebná nápověda.'],['Závěr','35–45 min: zadám nový příklad bez nápovědy, shrnu a domluvím další pokus.','Individuálně řeší a vysvětlí postup.','10 z 12 splnilo cíl samostatně; 2 potřebovali dílčí podporu — modelová data.']]),
      f13:'Připravím: '+equipment+'. Před zahájením ověřím stav pomůcek, volnou plochu a průchod. Žáci pracují pouze s pomůckami určenými učitelem, bez samostatné obsluhy strojů. Při nejistotě činnost přeruší a obrátí se na učitele.',
      f14:final?'MODEL: závěrečnou přípravu zpracovávám samostatně. Organizaci a bezpečnost ověřím se školou; komise sleduje cíl, jednání žáků a zdůvodnění mých rozhodnutí. Žádné skutečné hodnocení komise není vytvořeno.':'MODEL DOMLUVY: před hodinou projdeme cíl a bezpečnost. Učitel sleduje, zda otázkou vracím žákovi rozhodování. Po hodině v 10 minutách porovnáme kontrolní list a průběh podpory.',
      f16:'Část žáků potřebuje navazující nácvik',
      f18:'Fiktivní kontrolní list k výstupu '+(final?'Z':index+1)+': v 18. minutě žák A '+error+'. V samostatném kontrolním úkolu uspělo 10 z 12 modelových žáků. U dvou zaznamenávám konkrétní nápovědu; netvrdím jejich úplnou samostatnost.',
      f19:'V modelové hodině žák A '+error+'. Neopravil/a jsem úkol za něj; požádal/a jsem ho o zdůvodnění a ukázal/a jen místo rozhodnutí. Poté '+correction+'. Druhý pokus se podařil, ale přenos do odlišného úkolu musím ještě ověřit.',
      f21:'FIKTIVNÍ UKÁZKA ZPĚTNÉ VAZBY: ponechte po otázce delší čas, nesdělujte hned odpověď. Ve skutečné praxi se toto pole vyplňuje až po rozhovoru; nejde o posudek skutečného učitele.',
      f23:'V příštím modelovém úkolu po otázce vyčkám nejméně pět sekund a nabídnu nový vzorek. Sleduji první samostatný krok a zdůvodnění. Pokud žák znovu potřebuje stejnou nápovědu, upravím ukázku a zaznamenám omezení závěru.'
    });
  }
  function create(id){
    if(id==='katka')return empty();
    if(id!=='vzor')return null;
    const entry=empty();
    entry.prep={status:'draft',primary:'technika',backup:'remesla',focus:'FIKTIVNÍ VZOR: sledovat podporu samostatnosti od náslechu k vlastní výuce. Skutečné přijetí na školu ani souhlas nevznikl.'};
    entry.sheets.ivp=[row('ivp',1,'2025-04-14','1. ročník · Mapa školy a první pozorování',{
      f10:'Fiktivní škola: https://skola.example.invalid; vedení: vedeni@example.invalid. Adresy jsou záměrně nefunkční, nejde o skutečnou školu.',
      f11:'Modelový obor technické práce. Ukázkový ŠVP: část měření a kontrola kvality; v reálné praxi ověřím aktuální ŠVP na webu konkrétní školy.',
      f12:['Ve školní dílně nebo odborné učebně'],f13:'Teorie a praktický nácvik se průběžně střídají',
      f14:'Po vysvětlení tolerance žáci v modelové dílně vybírali mezi pravítkem a posuvným měřítkem. Volbu museli zdůvodnit podle požadované přesnosti; návaznost spočívala v použití principu, ne v pouhém pojmenování nástroje.',
      ...table(16,[['Učitel ukázal požadovanou toleranci a dvě měřidla.','Žáci zvolili měřidlo a sdělili důvod.'],['Učitel požádal o druhý pokus s jiným rozměrem.','Dva žáci po otázce opravili volbu; jejich samostatnost v novém úkolu nebyla ověřena.']]),
      f18:'FIKTIVNÍ POZOROVÁNÍ: viděl/a jsem změnu volby po otázce. Vykládám si ji jako dílčí porozumění vztahu tolerance a rozlišení. Neznám však předchozí zkušenost žáků a z jedné situace nemohu hodnotit celou výuku.',
      f21:'MODEL DISKUSE: jak odlišit zopakování ukázky od porozumění? Odnáším si návrh zadat nový příklad bez nápovědy a zapisovat skutečný krok žáka. Do dalšího náslechu připravím sloupce pozorování a vlastní interpretace.'
    })];
    entry.sheets['arch-naslechu']=['group','guided'].flatMap(p=>subjects.slice(0,12).map((_,i)=>observation(p,i)));
    entry.sheets.micro=[1,2].map(n=>row('micro',n,date('2026-11',n===1?10:17),'3. ročník · Mikrovýstup '+n+' · Přesné měření',{
      f9:'Po pětiminutové instruktáži účastník samostatně změří šířku plastového hranolu, zapíše jednotku a vysvětlí volbu měřidla. Úspěch: správné přiložení čelistí, čtení stupnice a kontrolní měření.',
      f10:'Předvedením prvního kroku účastníkem',f11:'Účastníci znají milimetr a desetinný zápis. Na začátku je požádám o ukázání 10 mm na pravítku; podle odpovědi upravím tempo.',
      f12:'Každá dvojice má plastový hranol, měřítko a kontrolní kartu. Ověřím stav pomůcek, čistou plochu a bezpečné předávání. Nepoužíváme stroje ani ostré polotovary.',f13:'Dvojice se střídají v provedení a kontrole',
      f16:'Za pět minut změříte šířku hranolu, zapíšete výsledek s jednotkou a vysvětlíte, proč tomuto měření věříte.',
      ...table(17,[['Úvod','0:00–0:40: řeknu cíl a zjistím zkušenost.','Ukážou 10 mm a popíšou první krok.','Podle odpovědi upravím výchozí vysvětlení.'],['Ukázka','0:40–1:40: předvedu přiložení čelistí a přečtení stupnice.','Sledují kritické místo a pojmenují je.','Požádám o ukázání místa kontaktu.'],['Samostatný pokus','1:40–4:10: sleduji dvojice, zasahuji jen otázkou.','Změří, zapíší a vymění role.','Kontroluji zápis a opakované měření.'],['Závěr','4:10–5:00: zadám jiný rozměr a shrnu.','Každý vysvětlí volbu a omezení měření.','Zachytím, zda potřeboval nápovědu.']]),
      f18:['Nechám jej popsat, kde si není jistý','Ukážu jen obtížný krok a vrátím mu činnost'],f19:'Jak by se změnil výsledek, kdyby čelisti nebyly kolmo k měřené ploše? Ukažte, jak to ověříte.',
      f20:'Modelový pozorovatel sleduje dobu, kterou nechávám účastníkovi na odpověď, a zda mu činnost nepřebírám.',f22:n===1?['Potřebovali opakovat ukázku']:['Začali samostatně správným krokem'],
      f24:n===1?'Fiktivní poznámka 2:10: dvě dvojice čekaly na další pokyn, protože jsem ukázal/a příliš mnoho kroků najednou. Nemám skutečné video; čas je součástí modelového scénáře.':'Fiktivní poznámka 2:10: po rozdělení ukázky na přiložení a čtení všechny tři dvojice zahájily práci. U jedné bylo nutné připomenout zápis jednotky. Jde o modelový druhý pokus.',
      f26:'MODEL ROZBORU: zkrátit první instrukci, oddělit ukázku od práce účastníka a sledovat odpověď před dalším vysvětlováním. Nejde o skutečný posudek.',
      f28:n===1?'Ve druhém pokusu rozdělím ukázku na dva kroky a po každém nechám účastníka krok zopakovat. Zaznamenám první samostatný pohyb a počet potřebných nápověd.':'Příště použiji nový tvar vzorku. Ověřím, zda účastník zvolí správné místo měření bez kopírování předchozího příkladu.'
    }));
    entry.sheets.continuous=[...subjects.map((_,i)=>lesson(i)),lesson(0,true)];
    entry.sheets.reflection=[row('reflection',1,'2027-05-07','3. ročník · Závěrečné zhodnocení celého studia',{
      f12:'FIKTIVNÍ VZOR. V prvním ročníku (Mapa školy, 14. 4. 2025) jsem rozlišoval/a popis a domněnku. Při skupinovém náslechu 1 (2. 11. 2025, Volba měřidla) učitel po chybě položil otázku, místo aby sdělil řešení. Při řízeném náslechu 1 (2. 4. 2026) jsem už sledoval/a nový samostatný pokus. Viditelná oprava ještě nedokazuje přenos dovednosti.',
      f13:'Ve vzorovém mikrovýstupu 1 (10. 11. 2026) byla instrukce příliš dlouhá. Ve druhém (17. 11.) jsem ji rozdělil/a. Ve vlastní výuce 1 (5. 4. 2027) jsem zařadil/a nové zadání bez pomoci a zaznamenal/a i dva žáky potřebující podporu. Závěrečný výstup (30. 4.) ukazuje, jak samostatně odůvodnit plán; neobsahuje skutečné rozhodnutí komise.',
      f15:['Předem vymezuji výsledek, který lze pozorovat','Více sleduji práci žáků než vlastní výkon','Své hodnocení opírám o konkrétní podklady'],
      f16:'Dříve jsem úspěch spojoval/a s dokončením výkladu. Nyní porovnávám zamýšlený cíl s konkrétním jednáním žáka. Z náslechu jsem převzal/a otázku na důvod volby, v mikrovýstupu ji zkrátil/a a ve vlastní výuce doplnil/a novým úkolem. Modelový kontrolní list rozlišuje samostatné řešení a řešení s podporou; neslučuji je do tvrzení, že všichni umějí všechno.',
      f18:'Chybí mi doklad dlouhodobého zapamatování a přenosu do jiného oboru. V další skutečné praxi bych po týdnu zadal/a nový úkol a se souhlasem školy zachytil/a anonymní výsledky. Tato ukázka žádný skutečný výkon ani kompetenci neprokazuje.',
      f21:'V navazující hodině použiji jeden nový model bez předepsaného postupu. Nechám žáky rozhodnout a vysvětlit kritérium. Zaznamenám první krok, důvod volby a nápovědu. Pokud bude podpora stále nutná, neuzavřu dovednost jako samostatnou a domluvím další nácvik.',
      f22:'FIKTIVNÍ PODNĚT Z ROZBORU: propojte každé tvrzení s konkrétním archem a rozlišujte své rozhodnutí od jeho domnělého účinku. Skutečný komentář vyučujícího musí doplnit až proběhlý rozhovor.',
      f23:'V modelu dokládám schopnost plánovat pozorovatelný cíl a upravit instrukci podle reakce žáka (mikrovýstupy 1 a 2). Potřebuji podporu při ověřování přenosu a při plánování práce pro různou míru samostatnosti. Portfolio nabízí 43 archů a šest blokových reflexí; nenahrazuje docházku, předepsaný rozsah textu, Moodle ani zápočet.'
    })];
    const phases=['ivp','group','guided','micro','continuous','reflection'];
    for(const phase of phases){
      const sheet=Object.values(entry.sheets).flat().find(r=>r.practiceId===phase),at=sheet.date+'T12:00:00.000Z';
      const snapshot={topic:'VZOR · Co si odnáším z bloku '+phase,sourceId:sheet.id,activityId:'',observation:sheet.values[{ivp:"f18",group:"f24",guided:"f24",micro:"f24",continuous:"f18",reflection:"f12"}[phase]],meaning:'FIKTIVNÍ REFLEXE: posuzuji vztah cíle, vlastní činnosti a pozorované reakce. Jeden úspěšný pokus nestačí k závěru o trvalé kompetenci. Doklad je uveden v připojeném vzorovém archu.',next:sheet.values[{ivp:"f21",group:"f32",guided:"f32",micro:"f28",continuous:"f23",reflection:"f21"}[phase]]};
      entry.reflections.push({...snapshot,id:'rf-vzor-'+phase,blockId:phase,date:sheet.date,updatedAt:at,status:'submitted',revision:1,history:[{type:'submitted',at,author:'student',revision:1,...snapshot}]});
      entry.events.push({id:'plan-vzor-'+phase,date:sheet.date,moduleId:phase,title:'VZOR · '+sheet.title});
    }
    return entry;
  }
  // Model-only assessment examples. Never infer approval from document count.
  const modelReviews={
    '2.1':['2.1.4','partial','Cíl je v přípravě formulovaný jako činnost žáka a úvod hodiny jej sděluje. Doklad však nezachycuje, jak každý žák cíl vlastními slovy vysvětlil.'],
    '2.4':['2.4.3','demonstrated','Záznam zachycuje chybný krok, otázku učitele a následující opravu. Podpora reaguje na konkrétní potřebu; samostatný přenos zůstává k ověření.'],
    '2.5':['2.5.1','demonstrated','Student odlišuje popis situace od interpretace a z rozboru odvozuje konkrétní změnu dalšího pokusu. Posuzuje se tento rozbor, nikoli zvládnutí celé kompetence.'],
    '5.1':['5.1.1','partial','Arch obsahuje podnět ze společného rozboru a změnu vlastního pohledu. Neobsahuje úplný doklad vzájemného pozorování výuky.'],
    '6.1':['6.1.2','partial','Srovnání dřívější a pozdější zkušenosti vede k rozvojovému cíli. Dlouhodobé systematické naplňování tohoto cíle ještě není doloženo.']
  };
  function upgrade(entry){
    if(!window.IVP_PRESENTATION||window.IVP_ROSTER||!entry||!window.SHEETS||!window.COMPETENCY)return;
    const baseline=create('vzor'), original=Object.values(baseline.sheets).flat();
    entry.selfAssessments ||= [];
    for(const [sheet,rows] of Object.entries(entry.sheets||{}))for(const raw of rows){
      const seed=original.find(x=>x.id===raw.id);
      // Do not overwrite any user-edited example or human assessment.
      if(!seed||JSON.stringify(raw.values)!==JSON.stringify(seed.values)||raw.title!==seed.title||raw.date!==seed.date||!['submitted','confirmed'].includes(raw.status))continue;
      if(Object.values(raw.competencyReview||{}).some(x=>!x.modelExample))continue;
      const record=SHEETS.portfolio({sheets:{[sheet]:[raw]}})[0];
      const links=COMPETENCY.reviewable(record).filter(l=>modelReviews[l.code]);
      if(!links.length)continue;
      raw.status='confirmed';record.status='confirmed';raw.competencyReview ||= {};
      for(const link of links){
        const [indicatorId,verdict,explanation]=modelReviews[link.code];
        raw.competencyReview[link.code]={modelExample:true,indicatorId,verdict,reviewerRole:'ivp',reviewedAt:raw.date+'T15:00:00.000Z',evidenceSignature:COMPETENCY.signature(record,link),note:'FIKTIVNÍ VZOR POSOUZENÍ — '+explanation+' Podklad: '+link.sourceField+'. '+link.excerpt.slice(0,240)};
        if(!entry.selfAssessments.some(a=>a.recordId===record.id&&a.code===link.code))entry.selfAssessments.push({recordId:record.id,practice:record.practiceId||record.moduleId,code:link.code,recordTitle:record.title,recordDate:record.date,signature:COMPETENCY.signature(record,link),level:verdict==='partial'?'Zkouším s podporou':'Reflektuji a dále rozvíjím',reason:'FIKTIVNÍ SEBEHODNOCENÍ: '+explanation+' Opírám se o část „'+link.sourceField+'“ tohoto archu. Další krok: ověřím změnu v novém samostatném úkolu a porovnám potřebnou podporu.',createdAt:raw.date+'T16:00:00.000Z'});
      }
    }
  }
  function finalDraft(){return {student:[identity],school:[school],class:['FIKTIVNÍ VZOR · technické práce, T1'],mentor:['Modelový učitel A · smyšlená role'],period:['FIKTIVNÍ cesta 2025–2027 · vlastní výuka duben 2027'],evidence:['Záznamy náslechů','Přípravy a vlastní výstupy','Rozbory s cvičným učitelem','Reflexe a další pokus'],documents:['FIKTIVNÍ VZOR: 43 archů a 6 reflexí. Srovnávám Mapu školy (14. 4. 2025), Mikrovýstupy 1 a 2 (10. a 17. 11. 2026), Vlastní výuku 1 (5. 4. 2027) a Závěrečné zhodnocení (7. 5. 2027). Modelové posouzení KRAAU je u konkrétních archů.'],progress:['Srozumitelně zadávám úkol','Ověřuji učení na práci žáků','Přizpůsobuji podporu žákovi','Používám zpětnou vazbu v další hodině'],example:['FIKTIVNÍ VZOR: první mikrovýstup obsahoval příliš dlouhou instrukci. Ve druhém jsem ukázku rozdělil/a na přiložení měřidla a čtení stupnice. Dvojice zahájily práci samostatně, jedna potřebovala připomenout jednotku. Při vlastní výuce následoval nový úkol; deset z dvanácti modelových žáků uspělo bez nápovědy. Neprokazuje to dlouhodobý přenos ani zvládnutí všech kompetencí.'],next:['Zkrátím ukázku a ověřím samostatný pokus'],plan:['FIKTIVNÍ VZOR: v nové hodině předložím jiný tvar a toleranci. Zaznamenám první krok, vysvětlení volby a nápovědu. Po týdnu ověřím přenos novým zadáním. Výsledek společně rozeberu s provázejícím učitelem. Toto není skutečný posudek ani zápočet.']};}
  function notice(id){
    if(id==='katka')return '<aside class="panel"><strong>Katka · pracovní profil</strong><p>Zápisy se ukládají jen v tomto prohlížeči. Používejte smyšlené údaje a portfolio si stahujte. Vyplněné ukázky otevřete v přepínači profilů jako „Robin · vyplněný VZOR“.</p></aside>';
    if(id==='vzor')return '<aside class="panel"><strong>'+label+'</strong><p>Modelová cesta 1.–3. ročníkem: mapa školy, 12 skupinových a 12 řízených náslechů, dva mikrovýstupy, 14 výukových jednotek a závěrečný výstup, souhrnné zhodnocení a šest reflexí. Jména, data, pozorování i komentáře jsou smyšlené. Mapa KRAAU obsahuje označené modelové posouzení konkrétních dokladů a vlastní sebehodnocení. Nejde o skutečné potvrzení kompetencí ani zápočet. U praxe rozbalte „Uložené archy“; všechny záznamy najdete také v Portfoliu.</p></aside>';
    return '';
  }
  return {people,create,notice,upgrade,finalDraft};
})();
