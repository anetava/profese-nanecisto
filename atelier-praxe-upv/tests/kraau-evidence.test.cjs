'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const context=vm.createContext({});
context.window=context;
for(const name of ['competency-framework.js','interactive-sheets-data.js','sheet-competencies.js','competency-evidence.js','competency-ui.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),context,{filename:name});
}
const {COMPETENCY:C,COMPUI:U,KRAAU}=context;
const copy=o=>JSON.parse(JSON.stringify(o));
const fixture=(sheet,values={},practiceId=sheet)=>({id:'fiktivni-'+sheet+'-'+practiceId,isSheet:true,sheet,moduleId:practiceId,practiceId,date:'2026-12-03',title:'Fiktivní záznam',status:'draft',sheetValues:values,fields:{},competencyReview:{}});
const nonsense='Brambora na Měsíci. Kočka objednala vlak a zelený obláček plaval v kávě.';
const blankAndNonsense=[
 ['ivp','ivp',[11,14,18,21]],['arch-naslechu','group',[13,24,27,29,31,32]],['arch-naslechu','guided',[13,24,27,29,31,32]],['micro','micro',[9,11,12,16,19,24,26,28]],['continuous','continuous',[10,13,14,18,19,21,23]],['reflection','reflection',[12,13,16,21,22]]
];
for(const [sheet,practice,fields] of blankAndNonsense)test('Nonsense cannot become assessed evidence: '+practice,()=>{
 const values=Object.fromEntries(fields.map((n,i)=>['f'+n,i%2?nonsense:'asdf']));
 for(const r of [fixture(sheet,{},practice),fixture(sheet,values,practice)]){
   for(const status of ['draft','submitted','confirmed']){
    r.status=status;assert.equal(C.links(r).length,0);assert.equal(U.stats([r]).covered,0);
    assert.ok(!U.live(r,[r],true).includes('class="skill-preview"'));
   }
 }
 assert.ok(C.candidates(fixture(sheet,values,practice)).length>0,'Reproduces old nonempty-field candidate behavior');
});
const real=()=>fixture('continuous',{
 f10:'Žák samostatně sestaví dřevěný spoj ve správném pořadí a ověří pevnost.',
 f18:'20. minuta, časový záznam: tři žáci zaměnili pořadí kroků.',
 f19:'Nechal/a jsem žáky pojmenovat obtížný krok, znovu jej ukázal/a a sledoval/a nový pokus. Dva jej provedli samostatně, třetí potřeboval podporu.'
});
function assess(r,code='2.4',overrides={}){
 const l=C.reviewable(r).find(x=>x.code===code);assert.ok(l);
 const indicatorId=KRAAU.skills.find(s=>s.code===code).graduateIndicators[0].id;
 return {...r,status:'confirmed',competencyReview:{[code]:{verdict:'demonstrated',reviewerRole:'mentor',indicatorId,note:'Fiktivní cvičný učitel ověřil skutečný průběh a uvedený ukazatel při výuce.',reviewedAt:'2026-12-03T00:00:00Z',evidenceSignature:C.signature(r,l),...overrides}}};
}
test('A sensible response is a candidate, not auto-confirmed performance',()=>{
 const r=real();assert.ok(C.reviewable(r).some(x=>x.code==='2.4'));assert.equal(C.links(r).length,0);assert.equal(U.stats([r]).covered,0);
 assert.match(U.review(r),/data-competency-indicator="2.4"/);assert.match(U.review(r),/2\.4\.1/);
});
test('Indicator-specific review confirms only the selected manifestation',()=>{
 const r=assess(real());assert.deepEqual(copy(C.links(r).map(x=>x.code)),['2.4']);assert.equal(U.stats([r]).covered,1);assert.equal(U.stats([r]).confirmed,1);
 assert.match(U.record(r),/2\.4\.1/);assert.match(U.live(r,[r],true),/class="skill-preview"/);
});
test('A partial verdict is not a full confirmation',()=>{
 const r=assess(real(),'2.4',{verdict:'partial'});assert.equal(C.links(r).length,1);assert.equal(U.stats([r]).confirmed,0);assert.equal(C.state(r,C.links(r)[0]).key,'partial');
});
test('Rejected nonsense gives feedback but no evidence',()=>{
 const r=assess(fixture('continuous',{f18:nonsense,f19:nonsense}),'2.4',{verdict:'notyet',note:'Text nesouvisí s výukou.'});assert.equal(C.links(r).length,0);assert.equal(U.stats([r]).covered,0);assert.match(U.record(r),/Text nesouvisí s výukou/);
});
test('Missing, cross-competence and unknown indicators fail closed',()=>{
 for(const indicatorId of [undefined,'2.5.1','2.4.999',''])assert.equal(C.links(assess(real(),'2.4',{indicatorId})).length,0);
});
test('Legacy signature, invalid date, missing note and student verdict cannot confirm',()=>{
 for(const x of [{evidenceSignature:'evidence-v1-123'},{reviewedAt:'invalid'},{note:''},{reviewerRole:'student'}])assert.equal(C.links(assess(real(),'2.4',x)).length,0);
});
test('Submitted or changed evidence cannot reuse a review',()=>{
 const r=assess(real());assert.equal(C.links({...r,status:'submitted'}).length,0);
 assert.equal(C.links({...r,sheetValues:{...r.sheetValues,f19:nonsense}}).length,0);
});
test('Observation of someone else or mere preparation cannot prove own performance',()=>{
 const r=fixture('arch-naslechu',{f13:'Cíl vyučujícího',f24:'Rozbor'},'guided');
 const l=C.candidates(r).find(x=>x.code==='2.1');assert.equal(l.kind,'observed');
 const review={verdict:'demonstrated',reviewerRole:'mentor',indicatorId:'2.1.1',note:'Fiktivní',reviewedAt:'2026-12-03T00:00:00Z',evidenceSignature:C.signature(r,l)};
 assert.equal(C.links({...r,status:'confirmed',competencyReview:{'2.1':review}}).length,0);
 const p=fixture('continuous',{f10:'Plán cíle'});assert.ok(C.candidates(p).some(x=>x.kind==='plan'));assert.equal(C.links(p).length,0);
});
test('Paper attachments and self-reported extra activity do not bypass review',()=>{
 const r={id:'fiktivni-paper',moduleId:'continuous',status:'confirmed',competencyEvidence:{code:'2.4',kind:'practice',text:nonsense}};
 assert.equal(C.links(r).length,0);
 const extra=fixture('continuous',{'fAct_2.4':'ano','fActText_2.4':nonsense,'fActSource_2.4':nonsense,'fActKind_2.4':'practice'});
 assert.ok(C.candidates(extra).length>0);assert.equal(C.links(extra).length,0);
});
