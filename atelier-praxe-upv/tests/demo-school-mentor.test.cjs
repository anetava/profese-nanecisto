'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const sandbox={window:{},Volba:{field:()=>''},FormData:class{constructor(f){this.data=f.data||{}}get(k){return this.data[k]}has(k){return Object.hasOwn(this.data,k)}},console};
vm.createContext(sandbox);
vm.runInContext(src('preparation.js')+'\nvar PREP=window.PREP;',sandbox);
vm.runInContext(src('role-desk.js')+'\nvar RoleDesk=window.RoleDesk;',sandbox);
const {PREP,RoleDesk}=sandbox;
const people=[{id:'a',name:'Fiktivní A'},{id:'b',name:'Fiktivní B'}],db={a:{prep:{status:'draft'}},b:{prep:{status:'confirmed',current:'sluzby'}}};
function form(role,kind,action,data){const node={matches:()=>true};PREP.bind(node,db.a.prep,role,next=>db.a.prep=next);node.onsubmit({preventDefault(){},target:{dataset:{prep:kind},data,querySelector:()=>null},submitter:{value:action}});}
function dashboard(id){return RoleDesk.render('school-'+id,db,people,[]);}
function reply(id,decision,note){const el={};RoleDesk.bind({querySelector:()=>el},'school-'+id,db,people,(id,next)=>db[id].prep=next);el.onsubmit({preventDefault(){},target:{matches:()=>true,dataset:{schoolRequest:'a'},data:{message:note}},submitter:{value:decision}});}
form('student','choice','send',{primary:'technika',backup:'remesla',focus:'Ukázka'});
assert.equal(db.a.prep.status,'coordinator');
assert.ok(RoleDesk.coordination(db,people).includes('Fiktivní A'));
form('ivp','review','approve',{school:'technika',note:'Předáno'});
assert.equal(db.a.prep.status,'school');assert.ok(dashboard('technika').includes('Fiktivní A'));assert.ok(!dashboard('remesla').includes('Fiktivní A'));
reply('remesla','accept','Neoprávněná odpověď');assert.equal(db.a.prep.status,'school');
reply('technika','decline','Není místo');assert.equal(db.a.prep.status,'coordinator');assert.ok(PREP.render(db.a.prep,'student').includes('Není místo'));
form('ivp','review','approve',{school:'remesla',note:'Náhradní škola'});assert.equal(db.a.prep.current,'remesla');
reply('remesla','accept','Přijato');assert.equal(db.a.prep.status,'confirmed');
assert.ok(PREP.render(db.a.prep,'student').includes('Přijato'));assert.ok(PREP.render(db.a.prep,'ivp').includes('Modelový cvičný učitel'));assert.ok(dashboard('remesla').includes('Modelový cvičný učitel'));
assert.deepEqual(Array.from(PREP.mentorStudents(people,db,'remesla'),p=>p.id),['a']);
assert.deepEqual(Array.from(PREP.mentorStudents(people,db,'technika'),p=>p.id),[]);
assert.deepEqual(Array.from(PREP.mentorStudents(people,db,'sluzby'),p=>p.id),['b']);
assert.deepEqual(Array.from(PREP.mentorStudents(people,db,'unknown'),p=>p.id),[]);
const app=src('app.js'),profile=app.slice(app.indexOf('  let role='),app.indexOf('  const entryProfile='));
const api=vm.runInContext('(function(people,db){'+profile+';return {useProfile,allowedPeople,selectedProfile};})',sandbox)(people,db);
api.useProfile('mentor/remesla');assert.equal(api.selectedProfile(),'mentor/remesla');assert.deepEqual(Array.from(api.allowedPeople(),p=>p.id),['a']);
api.useProfile('mentor/technika');assert.deepEqual(Array.from(api.allowedPeople(),p=>p.id),[]);
api.useProfile('mentor/sluzby');assert.deepEqual(Array.from(api.allowedPeople(),p=>p.id),['b']);
api.useProfile('student/a');assert.deepEqual(Array.from(api.allowedPeople(),p=>p.id),['a']);
console.log('PASS: request/decline/alternate/accept, school scope, teacher scope and profile selection');
