'use strict';
// Demonstration only: small fictional files in the isolated local demo database.
// Do not use this module for real student or pupil data.
window.PAPER=(()=>{
 const blocks=['ivp','group','guided','micro','continuous','reflection'];
 const names=['Průběžná pedagogická praxe','Skupinový náslech','Řízená náslechová praxe','Microteaching','Souvislá řízená pedagogická praxe','Reflexe pedagogické praxe'];
 const types={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'};
 const max=512*1024, totalMax=1024*1024;
 const kinds={observed:'Pozorování jiného učitele',practice:'Můj vlastní výukový pokus',reflection:'Moje vlastní reflexe',plan:'Příprava výuky'};
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const rows=entry=>Array.isArray(entry?.papers)?entry.papers:[];
 const validType=(type,bytes)=>Object.hasOwn(types,type)&&bytes instanceof Uint8Array&&bytes.length>0&&bytes.length<=max&&(
  type==='application/pdf'?[37,80,68,70,45].every((v,i)=>bytes[i]===v):
  type==='image/png'?[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):
  bytes[0]===255&&bytes[1]===216&&bytes[2]===255);
 const visible=(entry,role)=>rows(entry).filter(r=>role==='student'||(['ivp','mentor'].includes(role)&&r.status==='submitted'));
 const find=(entry,role,id)=>visible(entry,role).find(r=>r.id===id);
 const size=db=>Object.values(db).reduce((n,entry)=>n+rows(entry).reduce((s,r)=>s+(Number(r.bytes)||0),0),0);
 const option=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>';
 function make(meta,bytes,id,date,encode){
  const title=String(meta.title||'').trim(),reason=String(meta.reason||'').trim();
  if(!blocks.includes(meta.block)||!COMPETENCY.codes.includes(meta.code)||!Object.hasOwn(kinds,meta.kind)||!title||title.length>160||!reason||reason.length>2000||meta.fiction!=='yes'||!validType(meta.type,bytes))return null;
  return {id,moduleId:meta.block,date,title,status:'draft',code:meta.code,evidenceKind:meta.kind,reason,type:meta.type,bytes:bytes.length,data:encode(bytes)};
 }
 function records(entry,role){
  return visible(entry,role).map(r=>({id:r.id,moduleId:r.moduleId,date:r.date,title:r.title,status:r.status,isPaper:true,kind:'paper',
   fields:{'Druh dokladu':'Papírový výstup · '+types[r.type],'Soubor':'Samostatná příloha v ukázce ('+Math.ceil(r.bytes/1024)+' kB); není součástí exportu HTML.','Typ zkušenosti':kinds[r.evidenceKind],'Vlastní zdůvodnění':r.reason},
   competencyEvidence:{code:r.code,kind:r.evidenceKind,text:r.reason}}));
 }
 function render(entry,role,id){
  const r=id?find(entry,role,id):null;
  if(id&&!r)return '<section class="panel"><h2>Doklad není v tomto profilu dostupný.</h2><a href="#portfolio">Zpět do portfolia</a></section>';
  if(r)return '<section class="panel"><small class="eyebrow">Papírový doklad · místní ukázka</small><h2>'+esc(r.title)+'</h2><p>'+esc(names[blocks.indexOf(r.moduleId)])+' · '+esc(r.date)+' · '+esc(r.code)+' · '+esc(kinds[r.evidenceKind])+'</p><p>'+esc(r.reason)+'</p><p>'+ (r.status==='draft'?'Soukromý koncept v ukázce.':'Předáno pouze mezi modelovými profily v tomto prohlížeči.')+'</p><div class="actions"><button type="button" class="secondary" data-paper-download>Stáhnout původní soubor</button>'+(role==='student'&&r.status==='draft'?'<button type="button" class="primary" data-paper-share>Předat v ukázce k rozboru</button><button type="button" class="secondary" data-paper-delete>Odstranit koncept</button>':'')+'<a href="#portfolio">Zpět do portfolia</a>'+(role==='student'?'<a href="#skills">Moje kompetence KRAAU</a>':'')+'</div></section>';
  if(role!=='student')return '<p>Doklad není v tomto profilu dostupný.</p>';
  return '<section class="panel"><small class="eyebrow">Portfolio · papírové výstupy</small><h2>Přidat anonymní papírový doklad</h2><p>Tato funkce je určena výhradně pro fiktivní ukázkové soubory. PDF, JPG nebo PNG do 512 kB; příloha se ukládá jen v tomto prohlížeči, ne na server. Nevkládejte skutečná jména, fotografie žáků ani jiné osobní údaje. Export portfolia obsahuje popis dokladu, soubor stáhněte samostatně.</p><form data-paper-form><label>Praxe<select name="block" required><option value="">Vyberte praxi</option>'+blocks.map((b,i)=>option(b,names[i])).join('')+'</select></label><label>Název dokladu<input name="title" maxlength="160" required></label><label>Soubor<input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required></label><label>Kompetence KRAAU<select name="code" required><option value="">Vyberte kompetenci</option>'+KRAAU.skills.map(s=>option(s.code,s.code+' · '+s.name)).join('')+'</select></label><label>Co doklad zachycuje?<select name="kind" required><option value="">Vyberte typ</option>'+Object.entries(kinds).map(([v,t])=>option(v,t)).join('')+'</select></label><label>Vlastní zdůvodnění vazby na kompetenci<textarea name="reason" maxlength="2000" rows="4" required placeholder="Co konkrétně je v dokladu a proč souvisí s touto kompetencí?"></textarea></label><label><input type="checkbox" name="fiction" value="yes" required> Potvrzuji, že jde pouze o fiktivní soubor bez osobních údajů.</label><div class="actions"><button class="primary" type="submit">Uložit doklad do ukázky</button><a href="#portfolio">Zpět do portfolia</a></div><p data-paper-error role="status"></p></form></section>';
 }
 function encode(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
 function bind(root,{entry,role,id,db,persist,navigate,render:rerender,toast,isCurrent}){
  const r=find(entry,role,id);
  const form=root.querySelector('[data-paper-form]');
  const change=next=>{const before=entry.papers;entry.papers=next;if(persist())return true;entry.papers=before;return false;};
  if(form&&role==='student'&&!id)form.onsubmit=async ev=>{
   ev.preventDefault();const button=form.querySelector('button[type="submit"]'),error=form.querySelector('[data-paper-error]'),data=new FormData(form),file=data.get('file');
   if(!file?.size||file.size>max||!Object.hasOwn(types,file.type)){error.textContent='Vyberte PDF, JPG nebo PNG do 512 kB.';return;}
   button.disabled=true;error.textContent='';
   try{
    const bytes=new Uint8Array(await file.arrayBuffer());if(!isCurrent()||!form.isConnected)return;
    const date=new Date(),dateText=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
    const row=make({block:data.get('block'),title:data.get('title'),code:data.get('code'),kind:data.get('kind'),reason:data.get('reason'),fiction:data.get('fiction'),type:file.type},bytes,'paper-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),dateText,encode);
    if(!row){error.textContent='Soubor nebo jeho typ neodpovídá, případně chybí údaje nebo potvrzení fiktivního souboru.';return;}
    if(size(db)+row.bytes>totalMax){error.textContent='Místní ukázka má celkový limit příloh 1 MB. Odstraňte nepotřebný koncept.';return;}
    if(change([...rows(entry),row])){navigate('doklad/'+encodeURIComponent(row.id));toast('Papírový doklad je uložený v tomto prohlížeči.');}else error.textContent='Doklad se nepodařilo uložit.';
   }catch{error.textContent='Soubor se nepodařilo načíst nebo uložit.';}finally{button.disabled=false;}
  };
  if(!r)return;
  const download=root.querySelector('[data-paper-download]');
  if(download)download.onclick=()=>{if(!isCurrent()||!find(entry,role,id))return;try{const bytes=Uint8Array.from(atob(r.data),c=>c.charCodeAt(0));if(!validType(r.type,bytes)||bytes.length!==r.bytes)throw Error('file');const url=URL.createObjectURL(new Blob([bytes],{type:r.type})),a=document.createElement('a');a.href=url;a.download='doklad-'+r.id.replace(/[^a-zA-Z0-9-]/g,'')+'.'+types[r.type];document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{toast('Přílohu nelze stáhnout.');}};
  const share=root.querySelector('[data-paper-share]');
  if(share&&role==='student'&&r.status==='draft')share.onclick=()=>{if(!isCurrent()||!find(entry,role,id))return;if(change(rows(entry).map(x=>x.id===id?{...x,status:'submitted'}:x))){rerender();toast('Doklad předán pouze v místní ukázce.');}};
  const del=root.querySelector('[data-paper-delete]');
  if(del&&role==='student'&&r.status==='draft')del.onclick=()=>{if(!isCurrent()||!find(entry,role,id)||!window.confirm('Odstranit tento místní koncept i jeho přílohu?'))return;if(change(rows(entry).filter(x=>x.id!==id))){navigate('portfolio');toast('Koncept byl odstraněn.');}};
 }
 return {records,render,bind,validType,make,find,size,max,totalMax};
})();
