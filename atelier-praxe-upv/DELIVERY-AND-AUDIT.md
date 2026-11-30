# Ateliér praxí UPV — závazný rozsah a plán auditu

Stav 30. 11. 2026. Existující aplikace v atelier-praxe-upv; výchozí revize 8ca226191599c5cf03f5ada232f003d5037ab53b. Dokument není potvrzení akreditace, právního souladu, bezpečnostního auditu ani dokončení. V repozitáři neukládat osobní údaje.

## Priorita demonstrace
Před prezentací ověřit skutečnou cestu v prohlížeči s výhradně smyšlenými profily: studijní cesta, otevření všech šesti bloků, pracovní list, rozpracování a opětovné otevření, prázdný/vyplněný export, reflexe, portfolio, KRAAU, dobrovolné nástroje a funkční návaznost studenta, koordinátora IVP, zástupce cvičné školy a cvičného učitele. Samostatná role akademika se nepoužívá. Nezobrazovat nedokončené funkce jako hotové. Zachovat stávající vzhled Foxy Studio, ostré rohy, modrou, limetkovou, mátovou, petrolejovou a další čitelné kombinace, bez bordové. Bez přenosu skutečných dat. Ve veřejné adrese nesmí být označení ChatGPT/OpenAI; odstranit reklamní parametry. Demo adresa `?demo=1#studium`; běžný režim zůstává beze změny. Demo není autentifikace ani serverové odevzdání.

## Studijní cesta a obsah
| Blok | Ročník / semestr | Předmět |
| --- | --- | --- |
| 01 | 1 / 2 | VVV173Z Průběžná pedagogická praxe |
| 02 | 2 / 3 | VVV174Z Skupinový náslech |
| 03 | 2 / 4 | VVV175Z Řízená náslechová praxe |
| 04 | 3 / 5 | VVV176Z Microteaching |
| 05 | 3 / 6 | VVV177E Souvislá řízená pedagogická praxe |
| 06 | 3 / 6 | VVV178Z Reflexe pedagogické praxe |

Pro každý blok: ročník, semestr, účel, metodická podpora, elektronický formulář, uložení rozpracovaného, obsahově totožný prázdný a vyplněný export, reflexe a portfolio. Odevzdávání v Ateliéru až po bezpečné produkční implementaci, Moodle prostřednictvím exportu. Papírové doklady PDF/foto s kompetencemi a zdůvodněním. Čeština, vykání, student IVP, žák střední školy; oborově přenositelné příklady. Faktické otázky jednoduché, analytické/didaktické/reflexivní vlastní zdůvodnění a podle potřeby důkaz; oddělit pozorování od interpretace a umožnit nezaznamenanou situaci.

## Audit zdrojů a akceptace
Pro každý arch evidovat: blok, identifikátor otázky, přesné znění, typ (fakt/analýza/didaktika/reflexe), možnosti, nápověda, povinnost vlastního zdůvodnění, zdroj metodiky a strana, UIS, obecný i oborový KRAAU MŠMT, výsledek kontroly, oprava, test. Bez dostupného originálu stav „neověřeno“, nikoli schváleno. Nesoulad metodiky 03 (10 teoretických + 2 praktické) a UIS (4+6) ponechat výslovně otevřený; neprovádět svévolnou změnu. Zdroje v aplikaci je nutné otevřít a skutečně porovnat s položkami; jejich přítomnost sama o sobě není audit.

KRAAU: viditelná mapa; automatické vazby na relevantní doklady, bez automatického hodnocení. Sebehodnocení s datem, praxí, dokladem a zdůvodněním: Seznamuji se / Rozpoznávám a vysvětluji / Zkouším s podporou / Uplatňuji samostatně / Reflektuji a dále rozvíjím. Vlastní škála, odlišná od oficiálních úrovní MŠMT. Nezobrazovat procenta zvládnutí. Koordinátor IVP, zástupce cvičné školy a cvičný učitel mají původní vzájemně navazující úkoly. Škola vyřizuje jen žádosti svého pracoviště; cvičný učitel v ukázce pracuje s potvrzenými studenty své modelové školy. Nezobrazovat rozpracované osobní výstupy, soukromé poznámky ani dobrovolné nástroje neoprávněným osobám. Produkční práva určí metodiky a serverová autorizace. Adaptio a další dobrovolné nástroje oddělit jako Podpora a profesní rozvoj.

## Produkční brány
200–300 studentů; autentifikace, serverová autorizace a izolace uživatelů; minimalizace údajů, bez identifikovatelných údajů žáků; EU hosting (preferovaně Google Cloud/Firebase), exporty, obnova, mobilní a zátěžové testy, dokumentace pro IVP/OIKT/DPO. Soukromý repozitář a serverová citlivá logika; klientský kód nelze úplně skrýt. Nezměnit viditelnost stávajícího repozitáře, nevypnout ukázku, nezapínat placené služby ani ostrý sběr bez schválení. Veřejný repozitář a lokální úložiště nejsou produkční ochrana. Změnu domény/DNS nebo nákup provést pouze po schválení.

## Výchozí zjištění
- Main 8ca226191599 obsahuje sjednocenou historii reflexí; otevřené PR při kontrole: žádné. Přístup k repozitáři je funkční, repozitář veřejný.
- Riziko prezentace: běžný vstup může automaticky načíst dříve importovaný skutečný seznam z lokálního úložiště. Demo vyžaduje samostatný klíč, přeskočení importu a funkční modelové profily.
- Kontroly: syntaktická kontrola změněných skriptů, test URL/izolace režimu/filtru předaných výstupů, kontrola integračních vazeb. Prohlížečové testy, publikace GitHub Pages a audit originálních metodik ještě vyžadují nezávislé ověření.
- Další konkrétní krok: ověřit sdílený náslechový arch pro skupinový a řízený náslech, zachování kontextu praxe při otevření a exportu; poté zbývající archy a KRAAU. Evidovat skutečný výsledek, ne pouze plán.

## 30. 11. 2026 — kontext archů a tisk
- Společný náslechový arch má samostatné skupiny záznamů pro VVV174Z a VVV175Z; starší nezařazené záznamy zůstávají zachované, bez automatického přeřazení. Odkazy z portfolia a metodiky přenášejí kontext praxe.
- Prázdný i vyplněný tisk/PDF se generuje ze stejného elektronického formuláře; aktuální vyplněné hodnoty se předávají do tiskového okna; bez odeslání na server. Statické metodické přílohy zůstávají jako samostatné podklady.
- Historický stav před kritickou opravou rolí: akademický náhled. Tento návrh je zrušen; neobnovovat.
- Testy v JS: syntaktická kontrola 4 skriptů, směrování a izolace obou náslechů i nezařazených archů, shoda názvů polí 5 typů archů se stubem kompetenčních doplňků, prázdné datum, escapování vyplněného textu a filtr akademického náhledu. Skutečný tisk v prohlížeči a úplná uživatelská cesta zatím neověřeny. Metodický nesoulad 03 zůstává otevřený.
- Další krok: prohlížečové ověření zápisu/obnovy, PDF, reflexí a kompetenční mapy, poté doplnit chybějící vlastní sebehodnocení a doklady.

## 30. 11. 2026 — kritická oprava rolí a pracovní archy
- Závazné role: student, koordinátor IVP, zástupce konkrétní cvičné školy, cvičný učitel; původní další metodické role jen dle metodik. Samostatný akademický profil nepatří do procesu. Požadavek je nadřazen starším záznamům.
- Výchozí main pro tento krok: 9b4bd9cd048330f4b0d92a5631be12efacb90a09; otevřené PR při kontrole žádné. Opakovaně ověřena logika volby, postoupení, odmítnutí, náhradní školy, přijetí a rozsahu cvičného učitele na izolovaných skutečných úsecích preparation.js (kontrolní součty shodné s GitHubem). Žádné skutečné údaje.
- Opraveno: odkazy ze studijního portfolia na skupinový a řízený náslech fungují i pro koordinátora a cvičného učitele; při otevření se zachová kontext praxe. Dobrovolné archy nejsou dostupné ve staff portfoliu ani přímou cestou k archu. Rozpracované archy nejsou přístupné jinému profilu přes tento editor. Obnovena pole pro konkrétní příklad v náslechu a chybějící důkaz v závěrečné reflexi. Při přípravě k rozboru kontrolovat vybrané vlastní odpovědi; rozpracovaný arch lze uložit bez nich. Nezaznamenanou situaci lze popsat s vysvětlením, nevyžadovat vymyšlený důkaz.
- Ověření: všech 38 označených pozic odpovídá textovým polím skutečného schématu. Kompletní soubor interactive-sheets.js z vývojové větve (FNV-1a 18d143e5, 20863 UTF-16 znaků) prošel node --check a byl použit v izolovaném Chromium testu. Šest bloků, u každého uložení konceptu, odmítnutí prázdného předání, doplnění a předání k rozboru, znovuotevření z modelového úložiště, oba tiskové výstupy (12 platných PDF), zobrazení pro učitele pouze pro čtení; návratové odkazy a vyloučení soukromých archů. V testu byly modelové otázky, náhrada úložiště a okna tisku a stub kompetenčního rozhraní. Nejde o kompletní test veřejné aplikace ani skutečné serverové úložiště. Přímý přístup z testovacího prohlížeče k veřejné stránce není ověřen; navigace na lokální URL byla blokována. Regresní test s reálnými daty archů přidán do tests/demo-sheet-review.test.cjs.
- Další priorita: skutečná integrovaná cesta reflexe → konkrétní doklad → kompetenční mapa → portfolio, ověření nahrání anonymizovaného papírového výstupu, rozpor metodiky 03/UIS ponechat otevřený. Poté kontrola živé publikace, mobilu a originálních metodik. Bez potvrzení IVP/DPO nezahajovat ostrý sběr.

## 30. 11. 2026 — propojení reflexe a pracovního archu
- Výchozí main: 5d1276a35fe89b65eb70c9ca5f6418c28cc8653f; otevřené PR žádné. Samostatná reflexe nově nabízí uložené elektronické archy odpovídající praxe, nejen starší krátké záznamy. V portfoliu přímý odkaz na navazující reflexi; z reflexe zpět na konkrétní doklad. Koordinátor a cvičný učitel mohou otevřít pouze předaný dostupný podklad oprávněného studenta; u vráceného staršího záznamu zachována poslední předaná verze. Soukromý koncept se nezpřístupní pouhým odkazem z reflexe. Bez zásahu do designu nebo procesu přijetí na školu.
- Ověření v JS: syntaktická kontrola app.js a reflection-flow.js, 8 cílených kontrol výběru zdroje, zpětného odkazu, oddělení praxí a profilů (izolované skutečné funkce s modelovými daty); 19 kontrol původního toku žádosti, odmítnutí, náhradní školy, přijetí, rozsahu školy a učitele a výběru profilu s fiktivními daty. Nejde o kompletní test prohlížeče ani zabezpečení na serveru. Nasazení nutno ověřit zvlášť. Další krok: anonymizovaný papírový doklad PDF/foto, lokální uložení a explicitní vazba KRAAU; integrovaná cesta reflexe/portfolio a mobil.

## 30. 11. 2026 — papírový doklad v prezentačním režimu
- Výchozí main: c0a4bc1d8e8852d8799019e8a83d3d54f99e1d2e; otevřené PR žádné; Pages build and deployment předchozí revize úspěšný (46476596126).
- Přidán výhradně pro demo=1 lokální fiktivní papírový doklad v portfoliu: PDF/JPG/PNG do 512 kB, souhrnný limit 1 MB, ověření hlavičky souboru a povinné potvrzení fiktivnosti, praxe, kompetence, typ zkušenosti a vlastní zdůvodnění. Nejde o antivirovou kontrolu ani anonymizaci obsahu. Příloha je v izolované lokální databázi, stažení samostatně; HTML portfolio obsahuje jen metadata. Koncept je dostupný jen studentovi v rámci modelového UI; výslovné místní předání umožní oprávněnému koordinátorovi a cvičnému učiteli číst doklad. Školní profily přílohy nevidí. Vazba na reflexi, kompetenční mapu a sebehodnocení využívá dosavadní strukturu dokladů. Žádné skutečné údaje, žádný serverový upload.
- Ověření skutečných funkcí v izolovaném JS: 7 skupin kontrol toku žádosti a rozsahu rolí před úpravou; 12 skupin kontrol validace, rozsahu, metadat, KRAAU a zdrojů reflexe, syntaktická kompilace app.js a paper-evidence.js. Regresní test tests/demo-paper-evidence.test.cjs. Testy používají fiktivní bajty hlaviček, nikoli plnohodnotné PDF nebo fotografie; výběr souboru, skutečné uložení a stažení v živém prohlížeči nejsou zatím ověřeny. Lokální profily nejsou bezpečnostní hranice.
- Další krok: ověřit skutečnou publikaci a integrovaný průchod v prohlížeči (včetně mobilu, tisku, nahrání souboru, reflexe a přepnutí rolí); před prezentací opravit blokery. Produkční implementace příloh a autorizace až po schválení.

## 30. 11. 2026 — sjednocení předaných dokladů
- Výchozí main: 222740de0b3aa47eea74044b972c02650508578e; bez otevřených PR. GitHub potvrzuje úspěšné Pages nasazení této revize (46487864016).
- Před změnou ověřeno 8 skupin kontrol toku volby, postoupení, odmítnutí, náhradní školy, přijetí a viditelnosti školy/učitele a odpovědi studenta. Fiktivní data.
- Koordinátorův přehled předaných podkladů nově zahrnuje i předané pracovní archy a papírové doklady. Cvičný učitel vidí předané doklady jen přidělených studentů. Koncepty a dobrovolné nástroje nejsou v těchto frontách. Archy a papírové doklady se otevírají k nahlédnutí, bez předstírání zpětné vazby v tomto editoru. Bez změny designu nebo procesu přijetí.
- Syntaktická kompilace obou upravených skriptů a regresní test demo-review-queue.test.cjs prošly v izolovaném JS (reálné funkce s modelovými daty). Síťové načtení veřejné stránky z testovacího prostředí selhalo na DNS; úplné ověření v prohlížeči stále chybí. Další krok: integrovaná kontrola skutečného HTML a skriptů, mobilní navigace a exportů; originální metodiky dosud neauditovány v plném rozsahu.

## 30. 11. 2026 — jednotná tisková identita (první etapa)
- Výchozí main bb4d0fa2a5c7b2a5d79c6614e911e67c9f2d312d; otevřené PR žádné. Před změnou prošlo 8 kontrol skutečné logiky volby, postoupení, odmítnutí, náhradní školy, přijetí a viditelnosti odpovědi v profilu studenta (izolované JS, fiktivní data).
- Nový závazný požadavek: všechny výstupy včetně prázdných mají jednotnou identitu FOXY STUDIO / Ateliér praxí, ostré rohy, barvy aplikace bez bordové, čitelné a úsporné A4. Použito stávající označení IVP ČZU; bez nového institucionálního loga. Prázdný arch zachovává všechny otázky a volby; vyplněný arch zachovává vyplněné i rozepsané volitelné doklady, ale netiskne nepoužité volitelné formuláře. Kompaktnější úplné i stručné portfolio bez vynuceného začátku každé sekce na nové straně. Nemění se elektronický formulář ani organizační role.
- Syntaktická kompilace obou změněných skriptů prošla. Vizuální ověření skutečného PDF, počet stran, starší statické Word/PDF přílohy a závěrečné sebehodnocení vyžadují další samostatný krok. Tisková záhlaví prohlížeče může uživatel vypnout v dialogu tisku. Bez předstírání kompletního auditu.
