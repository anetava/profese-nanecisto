'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const sandbox={window:{}};vm.createContext(sandbox);vm.runInContext(src('student-entry.js'),sandbox);
const entry=sandbox.window.IVP_STUDENT_ENTRY,markup=entry.render();
for(const id of ['ivp','group','guided','micro','continuous','reflection']){
  assert.ok(markup.includes('href="#praxe/'+id+'"'),id);
  assert.ok(markup.includes('href="#reflexe/nova/'+id+'"'),id);
}
for(const id of ['studium','materialy','portfolio','reflexe','skills','skola','podpora'])assert.ok(markup.includes('href="#'+id+'"'),id);
assert.equal((markup.match(/class="entry-ref"/g)||[]).length,6);
assert.equal((markup.match(/class="entry-tile"/g)||[]).length,8);
const photos=Array.from(markup.matchAll(/<img src="([^"?]+)/g),m=>m[1]);assert.equal(photos.length,8);assert.equal(new Set(photos).size,photos.length);
for(const photo of photos)assert.ok(fs.existsSync(path.join(__dirname,'..',photo)),photo);
for(const demo of [false,true])for(const roster of [false,true]){
 assert.equal(entry.defaultPage('student',demo,roster),roster&&!demo?'umisteni':'start');
 for(const role of ['ivp','mentor','school-technika'])assert.equal(entry.defaultPage(role,demo,roster),demo?'studium':roster?'umisteni':'start');
}
assert.ok(entry.render({practice:'umisteni'}).includes('href="#umisteni">Moje pedagogická praxe'));
const app=src('app.js'),index=src('index.html');
assert.ok(app.includes("studentEntryPreview?[['start','Úvod']]:[]"));
assert.ok(app.includes("window.IVP_PRESENTATION&&new URLSearchParams(location.search).get('entry')==='preview'"));
assert.ok(app.includes("page==='start'&&role==='student'"));
assert.ok(app.includes("root.classList.toggle('student-entry',isStudentEntry)"));
assert.ok(app.includes('location.hash.slice(1)||(studentEntryPreview?IVP_STUDENT_ENTRY.defaultPage'));
assert.ok(index.indexOf('student-entry.js')<index.indexOf('app.js'));
assert.ok(index.includes('student-entry.css'));
assert.ok(app.includes('BLOCKS.docs(id,role)+IVPREF.block(id,refContext())'));
console.log('PASS: student-only entry, explicit deep links preserved, six practice/reflection links, distinct photo files and existing reflection integration');
