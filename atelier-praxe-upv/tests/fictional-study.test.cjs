'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),ctx={console};ctx.window=ctx;vm.createContext(ctx);
for(const file of ['interactive-sheets-data.js','interactive-sheets.js','fictional-study.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
const model=ctx.FICTIONAL_STUDY.create('vzor'),katka=ctx.FICTIONAL_STUDY.create('katka');
assert.equal(katka.records.length,0);assert.equal(katka.reflections.length,0);assert.equal(Object.keys(katka.sheets).length,0);
assert.equal(ctx.FICTIONAL_STUDY.create('unknown'),null);
const rows=Object.values(model.sheets).flat();assert.equal(rows.length,43);assert.equal(new Set(rows.map(r=>r.id)).size,43);
assert.equal(model.reflections.length,6);
for(const [p,n] of Object.entries({ivp:1,group:12,guided:12,micro:2,continuous:15,reflection:1}))assert.equal(rows.filter(r=>r.practiceId===p).length,n,p);
for(const [sheet,list] of Object.entries(model.sheets))for(const r of list){
  assert.equal(ctx.SHEETS.reviewMissing(sheet,r.values).length,0,r.id+' missing required answers');
  assert.match(r.title,/VZOR/);assert.equal(r.status,'submitted');assert.equal(Object.keys(r.competencyReview).length,0);
  ctx.SHEET_DATA[sheet].items.forEach((f,i)=>{
    if(ctx.SHEETS.omitted[sheet]?.includes(i))return;
    if(['input','textarea'].includes(f.type))assert.ok(r.values['f'+i]?.trim(),r.id+' f'+i);
    if(f.type==='choice')for(const v of [].concat(r.values['f'+i]||[]))assert.ok(f.options.includes(v),r.id+' invalid choice '+i);
  });
}
for(const ref of model.reflections){assert.ok(rows.some(r=>r.id===ref.sourceId&&r.practiceId===ref.blockId));for(const k of ['observation','meaning','next'])assert.ok(ref[k]?.trim());}
model.sheets.ivp[0].values.f6='changed';assert.notEqual(ctx.FICTIONAL_STUDY.create('vzor').sheets.ivp[0].values.f6,'changed');
assert.equal(ctx.SHEETS.portfolio(model).length,43);
console.log('PASS: empty Katka, complete 43 model sheets, six linked reflections, valid choices, no fabricated approvals, independent seeds');
for(const file of ['competency-framework.js','sheet-competencies.js','competency-evidence.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
ctx.IVP_PRESENTATION=true;
const upgraded=ctx.FICTIONAL_STUDY.create('vzor');
ctx.FICTIONAL_STUDY.upgrade(upgraded);
let records=ctx.SHEETS.portfolio(upgraded);
assert.equal(records.filter(r=>ctx.COMPETENCY.links(r).length).length,43);
const codes=new Set(records.flatMap(r=>ctx.COMPETENCY.links(r).map(l=>l.code)));
assert.deepEqual([...codes].sort(),['2.1','2.4','2.5','5.1','6.1']);
assert.ok(upgraded.selfAssessments.length>43);
for(const r of records)for(const l of ctx.COMPETENCY.links(r))assert.match(ctx.COMPETENCY.state(r,l).label,/FIKTIVNÍ VZOR/);
for(const a of upgraded.selfAssessments){const r=records.find(r=>r.id===a.recordId),l=ctx.COMPETENCY.candidates(r).find(l=>l.code===a.code);assert.equal(a.signature,ctx.COMPETENCY.signature(r,l));}
const count=upgraded.selfAssessments.length;ctx.FICTIONAL_STUDY.upgrade(upgraded);assert.equal(upgraded.selfAssessments.length,count);
const edited=ctx.FICTIONAL_STUDY.create('vzor');edited.sheets.ivp[0].values.f18='USER EDIT';ctx.FICTIONAL_STUDY.upgrade(edited);assert.equal(edited.sheets.ivp[0].values.f18,'USER EDIT');assert.equal(Object.keys(edited.sheets.ivp[0].competencyReview).length,0);
const live=ctx.FICTIONAL_STUDY.create('vzor');ctx.IVP_PRESENTATION=false;ctx.FICTIONAL_STUDY.upgrade(live);assert.equal(Object.keys(live.sheets.ivp[0].competencyReview).length,0);
assert.ok(ctx.FICTIONAL_STUDY.finalDraft().plan[0].includes('FIKTIVNÍ'));
console.log('PASS: 43 model-reviewed records, five supported competencies, linked self-assessments, idempotent migration, edited records preserved and no live-mode seeding');
