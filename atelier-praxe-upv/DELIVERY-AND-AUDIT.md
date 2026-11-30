# Ateliér praxí UPV — závazný rozsah a plán auditu

Stav 30. 11. 2026. Existující aplikace v atelier-praxe-upv; výchozí revize 8ca226191599c5cf03f5ada232f003d5037ab53b. Dokument není potvrzení akreditace, právního souladu, bezpečnostního auditu ani dokončení. V repozitáři neukládat osobní údaje.

## Priorita demonstrace
Před prezentací ověřit skutečnou cestu v prohlížeči s výhradně smyšlenými profily: studijní cesta, otevření všech šesti bloků, pracovní list, rozpracování a opětovné otevření, prázdný/vyplněný export, reflexe, portfolio, KRAAU, dobrovolné nástroje a akademický náhled pouze pro čtení. Nezobrazovat nedokončené funkce jako hotové. Zachovat stávající vzhled Foxy Studio, ostré rohy, modrou, limetkovou, mátovou, petrolejovou a další čitelné kombinace, bez bordové. Bez přenosu skutečných dat. Ve veřejné adrese nesmí být označení ChatGPT/OpenAI; odstranit reklamní parametry. Demo adresa `?demo=1#studium`; běžný režim zůstává beze změny. Demo není autentifikace ani serverové odevzdání.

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

KRAAU: viditelná mapa; automatické vazby na relevantní doklady, bez automatického hodnocení. Sebehodnocení s datem, praxí, dokladem a zdůvodněním: Seznamuji se / Rozpoznávám a vysvětluji / Zkouším s podporou / Uplatňuji samostatně / Reflektuji a dále rozvíjím. Vlastní škála, odlišná od oficiálních úrovní MŠMT. Nezobrazovat procenta zvládnutí. Akademik pouze čte a stahuje předané výstupy a mapu oprávněných studentů, bez hodnocení, komentářů, úprav a přístupu k rozpracovaným či dobrovolným záznamům. Adaptio a další dobrovolné nástroje oddělit jako Podpora a profesní rozvoj.

## Produkční brány
200–300 studentů; autentifikace, serverová autorizace a izolace uživatelů; minimalizace údajů, bez identifikovatelných údajů žáků; EU hosting (preferovaně Google Cloud/Firebase), exporty, obnova, mobilní a zátěžové testy, dokumentace pro IVP/OIKT/DPO. Soukromý repozitář a serverová citlivá logika; klientský kód nelze úplně skrýt. Nezměnit viditelnost stávajícího repozitáře, nevypnout ukázku, nezapínat placené služby ani ostrý sběr bez schválení. Veřejný repozitář a lokální úložiště nejsou produkční ochrana. Změnu domény/DNS nebo nákup provést pouze po schválení.

## Výchozí zjištění
- Main 8ca226191599 obsahuje sjednocenou historii reflexí; otevřené PR při kontrole: žádné. Přístup k repozitáři je funkční, repozitář veřejný.
- Riziko prezentace: běžný vstup může automaticky načíst dříve importovaný skutečný seznam z lokálního úložiště. Demo vyžaduje samostatný klíč, přeskočení importu a náhled akademika bez mutací.
- Kontroly: syntaktická kontrola změněných skriptů, test URL/izolace režimu/filtru předaných výstupů, kontrola integračních vazeb. Prohlížečové testy, publikace GitHub Pages a audit originálních metodik ještě vyžadují nezávislé ověření.
- Další konkrétní krok: ověřit sdílený náslechový arch pro skupinový a řízený náslech, zachování kontextu praxe při otevření a exportu; poté zbývající archy a KRAAU. Evidovat skutečný výsledek, ne pouze plán.

## 30. 11. 2026 — kontext archů a tisk
- Společný náslechový arch má samostatné skupiny záznamů pro VVV174Z a VVV175Z; starší nezařazené záznamy zůstávají zachované, bez automatického přeřazení. Odkazy z portfolia a metodiky přenášejí kontext praxe.
- Prázdný i vyplněný tisk/PDF se generuje ze stejného elektronického formuláře; aktuální vyplněné hodnoty se předávají do tiskového okna; bez odeslání na server. Statické metodické přílohy zůstávají jako samostatné podklady.
- Akademický demonstrační náhled filtruje předané záznamy pouze na šest povinných bloků, ne na dobrovolné nástroje nebo nezařazené archy.
- Testy v JS: syntaktická kontrola 4 skriptů, směrování a izolace obou náslechů i nezařazených archů, shoda názvů polí 5 typů archů se stubem kompetenčních doplňků, prázdné datum, escapování vyplněného textu a filtr akademického náhledu. Skutečný tisk v prohlížeči a úplná uživatelská cesta zatím neověřeny. Metodický nesoulad 03 zůstává otevřený.
- Další krok: prohlížečové ověření zápisu/obnovy, PDF, reflexí a kompetenční mapy, poté doplnit chybějící vlastní sebehodnocení a doklady.
