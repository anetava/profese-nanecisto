'use strict';
/* Student entry only. No state, authentication, or data mutations. */
window.IVP_STUDENT_ENTRY=(()=>{
  const blocks=[
    ['ivp','1. ročník · 2. semestr','Průběžná pedagogická praxe','Pozorujte výuku a objevujte pedagogickou realitu.'],
    ['group','2. ročník · 3. semestr','Skupinový náslech','Sdílejte postřehy a učte se z praxe společně.'],
    ['guided','2. ročník · 4. semestr','Řízená náslechová praxe','Vědomě sledujte, analyzujte a diskutujte.'],
    ['micro','3. ročník · 5. semestr','Microteaching','Vyzkoušejte si vlastní výuku a získejte zpětnou vazbu.'],
    ['continuous','3. ročník · 6. semestr','Souvislá řízená pedagogická praxe','Plánujte, realizujte a reflektujte vlastní výuku.'],
    ['reflection','3. ročník · 6. semestr','Reflexe pedagogické praxe','Propojte své zkušenosti a formulujte další kroky.']
  ];
  const quick=[['studium','▱','Šest bloků praxe'],['materialy','▤','Elektronické formuláře'],['portfolio','▣','Export a portfolio'],['reflexe','↗','Moje reflexe'],['skills','◎','KRAAU · kompetence'],['skola','◇','Moje cvičná škola']];
  const defaultPage=(role,presentation,roster)=>roster&&!presentation?'umisteni':role==='student'?'start':presentation?'studium':'start';
  const render=({support='podpora',practice='ivp'}={})=>{
    const tiles=blocks.map(([id,year,title,desc],n)=>'<article class="entry-tile"><a class="entry-card" href="#praxe/'+id+'"><img src="phase-'+(n+1)+'.webp?v=zaci-ss1" alt="" loading="lazy"><div class="entry-card-text"><small>'+year+'</small><h3>'+title+'</h3><p>'+desc+'</p><span class="entry-arrow" aria-hidden="true">→</span></div></a><a class="entry-ref" href="#reflexe/nova/'+id+'" aria-label="Otevřít reflexi: '+title+'">Reflexe tohoto bloku <span aria-hidden="true">↗</span></a></article>').join('');
    return '<div class="entry-page"><section class="entry-hero" aria-labelledby="entry-title"><img src="hub.webp?v=atelier-foto1" alt="" fetchpriority="high"><div class="entry-hero-copy"><p class="entry-kicker">UČITELSTVÍ PRAKTICKÉHO VYUČOVÁNÍ</p><h1 id="entry-title">ATELIÉR PRAXÍ <span>IVP ČZU</span></h1><p class="entry-lead">Vaše cesta od prvního náslechu k vlastní výuce.</p><div class="entry-actions"><a class="entry-primary" href="#studium">Vstoupit do Ateliéru <span aria-hidden="true">→</span></a><a class="entry-secondary" href="#'+practice+'">Moje pedagogická praxe <span aria-hidden="true">→</span></a></div></div></section><nav class="entry-quick" aria-label="Rychlé odkazy">'+quick.map(([id,icon,label])=>'<a href="#'+id+'"><span aria-hidden="true">'+icon+'</span>'+label+'</a>').join('')+'</nav><header class="entry-heading"><p>OD POZOROVÁNÍ K VLASTNÍ VÝUCE</p><h2>Objevte svou studijní cestu</h2><p>Každý blok má vlastní pracovní prostor a vlastní reflexi.</p></header><div class="entry-grid">'+tiles+'<article class="entry-tile"><a class="entry-card entry-portfolio" href="#portfolio"><div class="entry-motif" aria-hidden="true">▤</div><div class="entry-card-text"><small>NAPŘÍČ STUDIEM</small><h3>Portfolio studenta</h3><p>Dokumentujte své výstupy a rozvoj kompetencí.</p><span class="entry-arrow" aria-hidden="true">→</span></div></a></article><article class="entry-tile"><a class="entry-card" href="#'+support+'"><img src="praxe.webp?v=atelier-foto1" alt="" loading="lazy"><div class="entry-card-text"><small>DOBROVOLNÉ NÁSTROJE</small><h3>Podpora a profesní rozvoj</h3><p>Získejte inspiraci a připravte se na další kroky.</p><span class="entry-arrow" aria-hidden="true">→</span></div></a></article></div></div>';
  };
  return Object.freeze({render,defaultPage});
})();
