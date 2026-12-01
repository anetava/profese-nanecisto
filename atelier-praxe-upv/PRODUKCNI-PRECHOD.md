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
