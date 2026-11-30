'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const app=src('app.js'),review=src('review-workspace.js');
new Function(app);new Function(review);
const window={BLOCKS:{get:id=>({title:id})},PRACTICE:{readable:r=>r.status==='draft'?null:r}};
new Function('window',review)(window);
const people=[{id:'a',name:'Fiktivní A'}],db={a:{records:[{id:'legacy',moduleId:'group',title:'Předaný záznam',status:'submitted'}],reflections:[]},b:{records:[],reflections:[]}};
const evidence=id=>[
 {id:'sheet',isSheet:true,practiceId:'guided',title:'Předaný arch',status:'submitted',competencyEvidence:{code:'2.5',text:'Fiktivní situace'}},
 {id:'paper',isPaper:true,moduleId:'micro',title:'Předaný papír',status:'submitted'},
 {id:'draft',isPaper:true,moduleId:'group',title:'SOUKROMÝ KONCEPT',status:'draft'},
 {id:'voluntary',isSheet:true,moduleId:'adaptio',title:'SOUKROMÉ ADAPTIO',status:'submitted'},
 {id:'legacy',moduleId:'group',title:'Předaný záznam',status:'submitted'}
];
let calls=[];
const html=window.REVIEW.render({people,db,evidence:id=>{calls.push(id);return evidence(id)}});
assert.deepEqual(calls,['a']);
assert.ok(html.includes('Předaný arch')&&html.includes('Předaný papír')&&html.includes('Předaný záznam'));
assert.ok(!html.includes('SOUKROMÝ KONCEPT')&&!html.includes('SOUKROMÉ ADAPTIO'));
assert.equal((html.match(/data-review-open=/g)||[]).length,3);
assert.equal((html.match(/Otevřít předaný doklad/g)||[]).length,2);
assert.ok(html.includes('Pracovní arch')&&html.includes('Papírový doklad'));
const extract=app.slice(app.indexOf('  const practiceEvidence='),app.indexOf('  const refContext='));
const get=new Function('allowedPeople','role','db','PRACTICE','SHEETS','PAPER','window',extract+'return practiceEvidence;');
const local={a:{records:[]},b:{records:[]}};
const shared=get(()=>people,'mentor',local,{readable:r=>r},{portfolio:()=>evidence('a').filter(r=>r.isSheet),canReadSheet:()=>true},{records:()=>evidence('a').filter(r=>r.isPaper)},{IVP_PRESENTATION:true});
assert.deepEqual(shared('a',true).map(r=>r.id),['sheet','paper']);
assert.deepEqual(shared('b',true),[]);
assert.ok(app.includes('practiceEvidence(p.id,true).filter(r=>r.status===\'submitted\''));
console.log('PASS: shared queue includes worksheets and paper, excludes drafts and optional work, mentor scoped');
