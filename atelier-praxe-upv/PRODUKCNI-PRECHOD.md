# Přechod Ateliéru UPV na zabezpečený provoz
Pracovní technický záznam, 1. 12. 2026. Nejde o schválení ostrého provozu ani o náhradu metodik.
## Stav
- Veřejné GitHub Pages zůstává ukázkou s fiktivními údaji. Lokální přepínač profilů není autentizace; localStorage není serverové oddělení rolí. Nezavádět skutečné osobní údaje před schválením IVP a DPO.
- Základní revize 295b26673225beef990b1fa08b769f223464290f. Browser acceptance PR 15 ověřuje místní organizační tok, nikoli izolaci mezi zařízeními.
- Import skutečného seznamu a obnova pracovních záloh musejí být od ukázky oddělené; staré lokální úložiště se automaticky nemigruje ani nemaže.
## Cílové oddělení oprávnění
| Role | Organizační přístup |
|---|---|
| Student IVP | Vlastní žádosti, odpovědi a portfolio; vlastní rozpracované podklady a soukromé nástroje |
| Koordinátor IVP | Přidělený rozsah studentů; vrácení a předání žádostí, odpovědi škol; jen metodikou určené předané podklady |
| Zástupce cvičné školy | Žádost výslovně předaná jeho škole, rozhodnutí a vlastní přijaté žádosti; ne alternativní škola před předáním |
| Cvičný učitel | Výslovně přidělený student po přijetí a jen nezbytné sdílené doklady dle metodiky |
Nezavádět samostatnou akademickou roli do organizačního toku. Případná oprávnění k náhledu ověřit zvlášť podle metodik, nikoli jako záměnu za koordinátora. Vazba na konkrétního učitele v produkci musí být identitou a přidělením, nikoli pouhým členstvím ve škole.
## Pořadí realizace
1. Schválit správcovství a datový tok, autentizaci (ideálně institucionální), retenční politiku a právní i technické podmínky. Neaktivovat placené služby bez souhlasu.
2. Připravit samostatný soukromý repozitář pro produkční část stejného Ateliéru; zachovat původní veřejný demo repozitář a adresu. Před kopírováním prověřit historii, dokumenty, artefakty a tajné údaje. Nepřenášet uživatelské lokální zálohy, klíče ani osobní údaje. Frontend dodaný prohlížeči nebude tajný. Nepublikovat citlivou serverovou konfiguraci.
3. V neveřejné části implementovat serverové ověření identity a přiřazení rolí, explicitní seznam povolených akcí a transakční přechody žádosti (včetně odmítnutí, náhradní volby a opakovaného výběru). ID studenta, školy, učitele a role ověřit na serveru, nikdy nepřebírat z přepínače nebo URL. Zabránit paralelnímu potvrzení a přepsání novějšího stavu.
4. EU infrastruktura (preferovaně Google Cloud/Firebase, konkrétní umístění a náklady ověřit před zřízením); výchozí zákaz přístupu. Oddělit organizační údaje, soukromé koncepty, předané výstupy a přílohy; soukromé poznámky a dobrovolné nástroje nepřenášet do přehledů škol. Evidovat pouze nezbytná data, ne identifikovatelné údaje žáků. Logy bez textů reflexí a příloh.
5. Ověřit s fiktivními účty na oddělených relacích a zařízeních: cizí student/škola/učitel, pokus změnit identitu v požadavku, neplatný přechod, souběh rozhodnutí, zamítnutá žádost, revokace přístupu, nepředaný koncept, soukromá příloha, záloha/obnova a zátěž pro 200–300 studentů. Žádné skutečné údaje.
6. Teprve po schválení IVP/DPO a úspěchu bezpečnostních i metodických testů nasadit neutrální nebo institucionální URL. Žádný nákup domény ani změna DNS bez souhlasu.


## Záznam ověření – 1. 12. 2026
- V izolovaném lokálním prototypu organizačního serveru ověřeno 24/24 programových testů (15 doménových, 9 nových integračních s testovacími dvojníky). Zahrnují ověření hranice identity, změnu rozsahu účtu, odmítnutí a náhradní volbu školy, souběh rozhodnutí a rollback při neúspěšném zápisu.
- Adaptér rozhraní pro Firebase Admin SDK zatím ověřen pouze testovacími dvojníky; skutečné SDK, emulátor, cloudová databáze a přihlašovací tokeny nebyly testovány. Nejde o produkční autentizaci ani nasazení.
- Produkční zdrojový kód ponechán mimo tento veřejný repozitář. Samostatný soukromý repozitář pro produkční část Ateliéru nebyl nalezen; použité rozhraní GitHubu umožňuje zápis do existujících repozitářů, nikoli vytvoření nového. Nevyužívat repozitář jiné aplikace.
- Další ověření: databázová pravidla s výchozím zákazem přímého přístupu klientů, skutečný emulátor a oddělené relace, vazba na konkrétní praxi, serverová vrstva pro seznamy a soubory, metodicky potvrzené projekce a auditní události. Až po schválení IVP/DPO skutečný provoz.

## Ověření HTTP vrstvy – 1. 12. 2026, 15:43 CET
- V izolovaném serverovém prototypu doplněna HTTP vrstva pro vytvoření, čtení a změnu žádosti, omezení velikosti JSON, zákaz cizího originu, bezpečné chybové odpovědi a zákaz ukládání odpovědí do cache. Projekce cvičného učitele již neobsahuje poznámky rozhodnutí školy.
- Lokální Node.js testy: 32/32, z toho 7 nových skutečných HTTP testů přes loopback s oddělenými fiktivními bearer identitami a paměťovou transakční náhradou, 1 nový doménový test. Ověřen průchod odmítnutí–náhradní volba–přijetí–přiřazení učitele, izolace, revokace a souběh rozhodnutí. Nejde o skutečné přihlášení ani oddělená zařízení.
- Připraveny návrhy Firestore a Storage pravidel s úplným zákazem přímého klientského přístupu pro samostatný projekt Ateliéru. SDK a emulátor nejsou ověřeny: npm registry nebylo dostupné (DNS EAI_AGAIN). Pravidla nejsou nasazena. Serverový kód ponechán mimo veřejný GitHub; soukromý repozitář stále nebyl nalezen. Žádné skutečné údaje ani placená infrastruktura.
- Následuje ověření skutečného SDK/emulátoru, IAM a tokenů, limity na gateway, seznamy a vazba na konkrétní praxi; dále soukromé soubory, metodický audit a zátěžové testy. Veřejná ukázka není dotčena.

## Ověření serverových seznamů – 1. 12. 2026
- V neveřejném lokálním prototypu doplněny stránkované seznamy žádostí podle aktivního účtu a jeho aktuálních oprávnění. Přehledy vracejí omezené údaje; role školy a učitele nevidí náhradní volbu ani soukromé poznámky. Každý výsledek má druhou serverovou kontrolu oprávnění. Klient nemůže rozšířit rozsah vlastním filtrem ani kurzorem.
- 40/40 testů Node.js (8 nových, včetně místního HTTP a testovacího dvojníku Firestore). Ověřeno oddělení studentů, škol a učitelů, nepředané koncepty, odvolání oprávnění, odmítnutí cizího záznamu a stránkování. Modelový rozsah koordinátora 300 ID byl rozdělen do omezených skupin, nejde o zátěžový test.
- Návrh databázových indexů není nasazen. Skutečné SDK a emulátor stále nelze ověřit, registry npm vrací DNS EAI_AGAIN. Kód zůstal mimo veřejnou větev. Veřejná ukázka, její design a organizační tok beze změny. Bez placených služeb a osobních údajů.
- Další konkrétní krok: vazba žádosti na konkrétní praxi a kontrola duplicit podle metodiky; poté zabezpečené výstupy a přílohy. Před nasazením nutné soukromé úložiště zdrojového kódu, ověření skutečné identity, databáze, indexů a pravidel, test zátěže, metodický audit a souhlas IVP/DPO.


## Ověření vazby na konkrétní praxi – 1. 12. 2026
- V neveřejném prototypu serverového jádra V5 doplněna neměnná vazba žádosti na akademický rok, kód předmětu a konkrétní schválený výskyt praxe. Založení je možné pouze pro výslovně přidělený výskyt v účtu studenta; opakované založení stejné žádosti se odmítne. Náhradní volba po odmítnutí pokračuje v téže žádosti. Samotné zahrnutí šesti kódů v prototypu neznamená povinný výběr školy u všech bloků; přesnou politiku přidělování a opakování musí potvrdit metodiky IVP.
- 49/49 lokálních testů Node.js, z toho 40 regresních a devět nových. Ověřeno 12 souběžných pokusů o stejnou žádost v paměťové transakční náhradě a dva skutečné lokální HTTP požadavky (jedna úspěšná tvorba). Dále nepovolený výskyt, oddělení studentů a praxí, neměnnost vazby při odmítnutí, náhradní volbě, přijetí a přiřazení učitele. Skutečné Firestore transakce ani přihlášení nejsou ověřeny; opakovaný pokus o dostupnost npm skončil EAI_AGAIN.
- Kontrakt prototypu API změněn: založení vyžaduje identifikátor schváleného výskytu praxe. Starší modelová data by vyžadovala ověřené párování a deduplikaci. Žádná skutečná data nebyla migrována. Veřejný klient není připojen k tomuto API a nebyl změněn; serverový kód ponechán mimo veřejný GitHub. Bez placených služeb a osobních údajů.
- Další konkrétní funkční celek: bezpečné ukládání a předávání dokumentů oddělené od soukromých konceptů, vazba na konkrétní praxi, omezení velikosti/formátu souborů a oprávnění k jejich stažení. Cloudová integrace, pravidla, metodický audit a schválení IVP/DPO nadále otevřené.


## Ověření soukromých dokumentů a odevzdání – 1. 12. 2026
- V neveřejném prototypu V6 doplněna samostatná dokumentová služba s vazbou na schválený výskyt praxe (nezávisle na výběru školy), vlastníka, datum, stav koncept/odevzdáno a návrh kompetencí KRAAU s vlastním zdůvodněním. Kódy odpovídají současnému katalogu aplikace; původní obecný ani oborový rámec nebyl v tomto kroku znovu auditován. Nejde o potvrzení kompetence.
- Koncept je soukromý. Po výslovném odevzdání s kontrolou verze a prohlášením o nepřítomnosti identifikovatelných údajů žáků je přístupný studentovi a koordinátorovi pouze s výslovným rozsahem studenta i praxe. Škola a cvičný učitel nemají automatický přístup k dokumentům; případné sdílení podle metodiky musí být výslovně schváleno. Každé čtení a stažení znovu kontroluje oprávnění. Přijímány modelové PDF/JPEG/PNG do 5 MiB, základní signatury a kontrola integrity; prohlášení ani signatura nenahrazuje anonymizaci, úplnou validaci a kontrolu škodlivého obsahu.
- Ověřeno 59/59 testů Node.js (49 regresních + 10 nových), včetně skutečného HTTP loopback nahrání, odevzdání a stažení, izolace konceptu, revokace rozsahu, odmítnutí cizího přístupu, poškozených dat, neplatného formátu a souběžného odevzdání. Syntetické soubory a paměťová transakční náhrada, nikoli produkční storage, autentizace či zátěž. Serverový kód ponechán mimo veřejný GitHub; veřejná ukázka není připojena a nebyla změněna.
- Další konkrétní celek: soukromé objektové úložiště s karanténou, oddělená metadata a generace objektů, idempotentní finalizace, oprávněné seznamy dokladů, audit a retence; poté integrace klienta a testy skutečného SDK/emulátoru. Žádné skutečné údaje ani placená služba. Schválení IVP/DPO a metodický audit zůstávají podmínkami ostrého provozu.


## Ověření kontroly obsahu dokladů – 1. 12. 2026
- V neveřejném prototypu V7 doplněna povinná kontrola obsahu před uložením. Identita a rozsah praxe se kontrolují před skenováním i před zápisem, výsledek je svázán s hashem souboru. Při nedostupnosti, chybě nebo pozitivní detekci se soubor neuloží; starší nezkontrolované doklady nelze odevzdat ani stáhnout. Oprávnění čtyř organizačních rolí nezměněna.
- 69/69 lokálních testů Node.js (59 regresních a 10 nových), včetně HTTP chyb, revokace během kontroly a protokolu ClamAV přes lokální modelový unixový socket. Skutečný antivirový proces, aktuální signatury, Firebase, trvalá karanténa ani cloudové úložiště nejsou ověřeny. Kontrola obsahu nenahrazuje anonymizaci či úplnou validaci formátu.
- Serverový kód ponechán mimo veřejný GitHub, veřejný klient nezměněn. Další krok: soukromé objektové úložiště, atomická finalizace metadat a bezpečné odstranění osiřelých objektů; ověření skutečného skeneru, limitů, autentizace, databázových pravidel a následná integrace klienta. Bez ostrého sběru a placených služeb.


## Ověření odděleného objektového úložiště – 1. 12. 2026
- V neveřejném prototypu V8 přidán port pro soukromé objektové úložiště a samostatná metadata Firestore. Objekt se po kontrole obsahu vytváří mimo opakovatelnou transakci s podmínkou nepřepsání existujícího objektu; následná transakce znovu ověří oprávnění a zapíše metadata s konkrétní generací. Stažení kontroluje oprávnění před a po čtení, generaci a SHA-256. Klient nedostává interní referenci ani veřejnou URL. Při nejistém výsledku commitu se objekt nemaže; může zůstat neveřejný osiřelý objekt. Nejde o distribuovanou atomickou transakci.
- Lokálně ověřeno 78/78 testů Node.js (69 regresních a devět nových), včetně oddělení metadat a souborů, selhání zápisů, revokace během zápisu i čtení, změny generace a integrity, diskové testovací náhrady po opětovném vytvoření služby a dvojníků GCS/Firestore. Skutečné SDK, cloudový bucket, IAM, ClamAV a autentizace nejsou ověřeny. Bez ostrého sběru a placených služeb. Serverový kód ponechán mimo veřejný GitHub, klient nezměněn.
- Další konkrétní krok: trvalý stav finalizace, idempotentní klíč požadavku a bezpečná reconciliace osiřelých objektů s ochrannou lhůtou a transakčním uzavřením možnosti finalizace před mazáním konkrétní generace; automatické mazání není zapnuto. Následně seznam dokladů, portfoliová integrace, retence a obnova, skutečné SDK/emulátor a schválení IVP/DPO. Veřejná ukázka zůstává zachována.


## Ověření bezpečného opakování nahrání – 1. 12. 2026
- V neveřejném prototypu V9 doplněna idempotence nahrání dokumentu při opakovaném požadavku se stejným klíčem, ověřeným účtem, souborem a metadaty. Opakování po ztrátě potvrzení nevyrobí druhý záznam; při selhání metadat lze po nové kontrole obsahu a integrity využít tentýž neveřejný objekt. Změněný obsah nebo metadata se stejným klíčem se odmítnou. Nejde o pokračování přerušeného streamu; znovu se posílá celý soubor. Klient dosud není připojen a starší kontrakt bez klíče není idempotentní.
- Lokálně ověřeno 86/86 testů Node.js (78 regresních a osm nových), včetně dvanácti souběžných opakování, jednoho objektu a jednoho záznamu, ztracené odpovědi po commitu, obnovy po selhání metadat, revokace a oddělení účtů, poškozeného objektu a skutečného HTTP loopback se zachováním stavu odevzdáno. Testovací dvojníky transakcí a bucketu, nikoli skutečný Firestore/GCS, ClamAV nebo produkční autentizace. Serverový kód ponechán mimo veřejný GitHub, veřejný klient nezměněn; žádné skutečné údaje ani placená služba.
- Další konkrétní celek: trvalý stav rezervace/finalizace a bezpečná reconciliace osiřelých objektů s ochrannou lhůtou a transakčním uzavřením možnosti finalizace před mazáním; následně autorizovaný seznam dokladů a integrace portfolia. Automatické mazání není zapnuto. Produkční schválení, soukromé úložiště kódu, ověření skutečného SDK/emulátoru, metodiky a IVP/DPO zůstávají otevřené.


## Ověření autorizovaného seznamu dokladů – 1. 12. 2026
- V neveřejném prototypu V10 přidán stránkovaný HTTP seznam dokladů. Student vidí vlastní koncepty a odevzdané doklady napříč praxemi, případně filtruje konkrétní přidělený výskyt. Koordinátor musí uvést studenta i praxi v povoleném rozsahu a vidí jen odevzdané doklady. Škola a cvičný učitel seznam nedostávají. Každý řádek se znovu kontroluje; projekce neobsahuje binární data, reference úložiště, hash ani údaje kontroly obsahu. Návrh tří indexů Firestore dosud není ověřen v SDK/emulátoru.
- Lokálně 94/94 testů Node.js (86 regresních a osm nových), včetně skutečného HTTP loopback, revokace mezi stránkami, cizího studenta, nepředaného konceptu, neplatného filtru a vadného dotazového dvojníku. Samostatně znovu spuštěny doménové a HTTP testy organizačního toku (24/24, zahrnuté v celkovém počtu); PR 15 a 16 potvrzeny jako sloučené, při zahájení nebylo nalezeno otevřené PR. Prohlížečový tok v tomto kroku znovu spuštěn nebyl.
- Klient portfolia stále není připojen k API. Kód serveru ponechán mimo veřejný GitHub, změna hlavní větve je pouze tento technický záznam. Bez skutečných údajů, placených služeb a změny veřejné ukázky. Další krok: bezpečná reconciliace rezervací a osiřelých objektů (automatické mazání zůstává vypnuté), integrace klienta, skutečné SDK a autentizace; samostatný soukromý repozitář a schválení IVP/DPO nadále otevřené.


## Klientský transport V11 – 1. 12. 2026
- V hlavní větvi přidán skutečný klientský ES modul atelier-api.mjs (commit 7b0ea3699943a9bd31959df6bb67df0ec4cf91d8). Blob 93b941217bb5e89662a4fce62a57e1bc263bc351 odpovídá lokálně testované verzi. Volání organizačního a dokumentového API používají stejný HTTPS origin, ověřený token dodaný externím poskytovatelem, žádné ukládání tokenu ani automatické opakování zápisů. Modul odmítá režim demo=1 a při změně relace zahazuje odpovědi. Přihlášení ani serverové oprávnění nenahrazuje. UI musí při odhlášení klient uzavřít a vyčistit vlastní stav.
- Lokálně prošlo 98/98 Node.js testů, čtyři nové zahrnují skutečný HTTP loopback: odmítnutí první školy, náhradní volbu, přijetí a přiřazení učitele; nahrání, opakování, soukromý koncept, předání, seznam, stažení a revokaci; výměnu relace a síťovou chybu. Testovací účty i databáze jsou fiktivní, nejde o browserové ani cloudové ověření. Před změnou samostatně prošlo 40/40 testů ze souborů placement, service a http.
- Modul zatím není importován v index.html a uživatelské ovládací prvky nejsou přepojeny. Veřejný demo tok a grafika beze změny. Serverový zdroj a integrační testy zůstávají mimo veřejný GitHub. Žádné skutečné údaje, placené služby ani změna domény. Další krok je privátní staging s ověřenou identitou, připojení ovládacích prvků a akceptace ve skutečném prohlížeči; automatické mazání osiřelých objektů dosud vypnuto. Produkční souhlas IVP/DPO a metodický audit zůstávají otevřené.


## Oddělení veřejné ukázky od produkčního transportu V12 – 2. 12. 2026
- Výchozí main 640c0e075e73f114728b9cde05083b1da6dc197e, žádné otevřené PR. Klientský modul nově odmítá aktivaci na doménách github.io i bez demo=1, před získáním tokenu (commit d8824f3fda11f18b1f7ea11c1f3a1ad234d6671d, blob c6646b746389d1cdfa9a5afbe29ceb5aaffa06d2 shodný s lokálním testem). Veřejný index modul dosud neimportuje; nejde o nasazenou autentizaci.
- Lokálně 99/99 Node.js testů včetně původních čtyřrolových a dokumentových HTTP toků a nové kontroly veřejné domény. Připraven neveřejný lokální HTTPS fixture a Chromium/Playwright scénář se šesti oddělenými fiktivními relacemi; prohlížeč při první navigaci na loopback odmítl přístup ERR_BLOCKED_BY_ADMINISTRATOR. Žádný nový browserový tok proto není potvrzen, nejde o test existujícího UI. Fixture nesmí být nasazen.
- Další blokující krok: soukromý staging s důvěryhodnou autentizací a připojením skutečných ovládacích prvků, následně browserové ověření. Bez změny veřejné ukázky, osobních údajů, placených služeb a zveřejnění serverového kódu. Metodický audit, skutečné cloudové zabezpečení a schválení IVP/DPO otevřené.


## Ukončení relace klientského transportu V13 – 2. 12. 2026
- Výchozí main d10dae9237bfb4174f9861e432700ca41af5d012; při zahájení bez otevřených PR. Nasazení veřejné ukázky GitHub Pages 46873644197 a předchozí lokální fiktivní browser acceptance 46864480678 hlásí úspěch. Nejde o produkční autorizaci.
- Klientský transport v samostatné větvi nyní při uzavření relace, ztrátě ověřené identity nebo změně účtu ruší rozpracované síťové požadavky a trvale uzavře instanci; kontroluje identitu i při chybě dekódování odpovědi. Zrušení požadavku nevrací zpět již provedenou serverovou operaci. UI při odhlášení stále musí vyčistit vlastní stav; skutečný poskytovatel identity dosud není připojen.
- Přidáno sedm regresních testů s fiktivními identitami a simulovanými odpověďmi, zapojeno do existujícího CI před browser acceptance. Zahrnuje ukončení a ztrátu identity, změnu účtu při dekódování JSON a souboru, obnovu tokenu, zákaz automatického opakování zápisu a odmítnutí veřejné demo domény. Výsledek nové CI se ověří před integrací. Role, metodické dokumenty, veřejná navigace a data nejsou změněny.
- Další krok: ověřit nový CI a integrovat pouze úspěšný výsledek; privátní staging, autentizace, skutečná databáze, metodický audit, vizuální audit PDF a souhlas IVP/DPO zůstávají otevřené. Bez reálných údajů, placených služeb a zveřejnění serverového kódu.


## Integrace V13 – 2. 12. 2026
- PR 20, ověřená hlava 7aaac148ec36179d7d7848655a13a044fae96503, výchozí main d10dae9237bfb4174f9861e432700ca41af5d012. CI 46883932942 / job 143469974179: v logu 7 testů klientské relace, 7 úspěšných, 0 neúspěšných; následný browser acceptance hlásí šest cest, 12 PDF, přepínač profilů, stavové přechody žádostí, mobil a základní navigaci. Jde o fiktivní lokální ukázku, nikoli produkční autentizaci; vizuální audit PDF zůstává otevřený.
- PR sloučeno s kontrolou očekávané hlavy; main po sloučení a62b76d932c637751a8a2ce09f22582d97702257 ověřen. Žádné nové uživatelské údaje, změna produkčních služeb, domény ani viditelnosti repozitáře. Aktualizaci Pages po tomto sloučení zatím nepotvrzujeme.
- V seznamu dostupných repozitářů nebyl nalezen samostatný soukromý repozitář pro produkční část Ateliéru. Nezaměňovat za ivp-stride. Další nezávislý krok: vizuální a obsahová kontrola 12 PDF z artefaktu atelier-fictional-browser-audit; produkční část vyžaduje samostatný soukromý repozitář, skutečné SDK/emulátor a ověřenou identitu, následně schválení IVP/DPO. 
