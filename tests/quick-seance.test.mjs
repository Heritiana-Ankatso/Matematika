import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {quickSeance,daySeed,STARTER_MIN,STARTER_MAX} from '../dist/js/quick-seance-model.js';
import {noteHtml,studentHtml,mountQuickSeance} from '../dist/js/quick-seance-page.js';
import {chaptersFor} from '../dist/js/teacher-dashboard.js';
import {liveCourses} from '../dist/js/live-curriculum.js';
import {cleanSeance} from '../dist/js/seance-model.js';
import {createTeacherState} from '../dist/js/teacher-state.js';

const deckOf=id=>{const p=new URL(`../dist/slides/data/${id}.json`,import.meta.url);return existsSync(p)?JSON.parse(readFileSync(p,'utf8')):null;};
const DECKS=JSON.parse(readFileSync(new URL('../dist/slides/data/index.json',import.meta.url),'utf8'));

test('model: every live chapter gives a complete, timed, reproducible note',()=>{
 for(const c of liveCourses)for(const ch of chaptersFor(c.id)){
  const o={course:c.id,chapter:ch.id,seed:'t1',deck:deckOf(ch.id),decks:DECKS};
  const n=quickSeance(o);
  assert.ok(n,ch.id);
  assert.equal(n.minutes,n.duration,ch.id+' plan fills the lesson');
  assert.ok(n.plan.every(p=>p.minutes>0&&p.label.length===2),ch.id);
  assert.deepEqual(cleanSeance(n.seance),n.seance,ch.id+' seance is clean');
  if(n.starter){const k=n.starter.doc.items.length;assert.ok(k>=STARTER_MIN&&k<=STARTER_MAX,ch.id);assert.ok(n.starter.doc.items.every(i=>i.q&&i.a!==undefined));}
  for(const e of n.exercises?.exercises||[])assert.ok(e.parts.every(p=>p.q&&p.a!==undefined),ch.id);
  assert.ok(n.exit===null||(n.exit.q&&n.exit.a),ch.id);
  assert.deepEqual(JSON.stringify(quickSeance(o)),JSON.stringify(n),ch.id+' same inputs, same note');
  const h=noteHtml(n);
  assert.ok(!/undefined|NaN|\[object Object\]/.test(h),ch.id);
  assert.ok(!/–|—/.test(noteHtml(quickSeance({...o,deck:null}))),ch.id+' no dashes in our copy (deck text is the deck\'s own)');
 }
});
test('model: wrong class, unknown chapter or no class give null; length and seed change the note',()=>{
 assert.equal(quickSeance({course:'premiere',chapter:'seconde-01'}),null);
 assert.equal(quickSeance({course:'seconde',chapter:'nope'}),null);
 assert.equal(quickSeance({chapter:'seconde-01'}),null);
 const a=quickSeance({course:'seconde',chapter:'seconde-01',seed:'a'}),b=quickSeance({course:'seconde',chapter:'seconde-01',seed:'b'});
 assert.notDeepEqual(a.starter.doc.items.map(i=>i.q),b.starter.doc.items.map(i=>i.q));
 const long=quickSeance({course:'seconde',chapter:'seconde-01',seed:'a',duration:110});
 assert.equal(long.minutes,110);assert.equal(long.seance.duration,110);
 assert.ok(long.exercises.exercises.length>=a.exercises.exercises.length);
 assert.match(daySeed('seconde-01',new Date('2026-12-02T10:00:00Z')),/^seconde-01-20261202-1$/);
});
test('model: deck feeds objectives and outline; errors keep their computed repair',()=>{
 const n=quickSeance({course:'premiere',chapter:'premiere-02',seed:'x',deck:deckOf('premiere-02'),decks:DECKS});
 assert.ok(n.goals[0].length>0);assert.ok(n.outline.length>0);
 assert.equal(n.activity.kind,'lab');assert.match(n.activity.href,/^#lab\//);
 for(const e of n.errors)assert.match(e.href,/^#errors\//);
 const bare=quickSeance({course:'premiere',chapter:'premiere-02',seed:'x'});
 assert.deepEqual(bare.goals,[[],[]]);assert.deepEqual(bare.outline,[]);
});
test('markup: teacher note has every section in order; student sheet has no answers',()=>{
 const n=quickSeance({course:'seconde',chapter:'seconde-01',seed:'x',deck:deckOf('seconde-01'),decks:DECKS});
 const d=new JSDOM(noteHtml(n)).window.document;
 assert.deepEqual([...d.querySelectorAll('h2')].map(h=>h.textContent),['Objectifs','Déroulé','Automatismes','Activité','Cours','Exercices en classe','Erreurs à prévoir','Bilan']);
 assert.equal(d.querySelectorAll('.qs-plan tbody tr').length,n.plan.length);
 assert.ok(d.querySelectorAll('.sheet-answer').length>=n.starter.doc.items.length);
 const off=new JSDOM(noteHtml(n,{live:()=>false})).window.document;assert.equal(off.querySelectorAll('a').length,0,'print has no links');
 const en=new JSDOM(noteHtml(n,{t:p=>p[1],lang:1})).window.document;assert.equal(en.querySelector('h2').textContent,'Objectives');
 const s=new JSDOM(studentHtml(n)).window.document;assert.equal(s.querySelectorAll('.sheet-answer').length,0);assert.ok(s.querySelectorAll('h1').length>=2);
});
test('page: choose class and chapter, note shown, redraw, save as Ma séance with confirmation',async()=>{
 const dom=new JSDOM('<main id="main"></main>',{url:'https://example.test/#quick'});
 const w=dom.window,state=createTeacherState(w),main=w.document.querySelector('#main');
 const stop=await mountQuickSeance(main,{t:p=>p[0],state,decks:DECKS,loadDeck:async id=>deckOf(id)});
 const $=s=>main.querySelector(s),change=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('change',{bubbles:true}));};
 const tick=()=>new Promise(r=>setTimeout(r,20));
 assert.equal($('h1').textContent,'Séance rapide');assert.equal($('.qs-note'),null);
 change($('#qs-class'),'seconde');await tick();
 change($('#qs-chapter'),'seconde-01');for(let i=0;i<50&&!$('.qs-note');i++)await tick();
 assert.ok($('.qs-note'));assert.equal(state.getClassroom().chapter,'seconde-01');
 const seed=$('#qs-seed').value;assert.match(seed,/^seconde-01-\d{8}-1$/);
 $('[data-qs="redraw"]').click();for(let i=0;i<50&&$('#qs-seed').value===seed;i++)await tick();
 assert.equal($('#qs-seed').value,seed.replace(/-1$/,'-2'));
 $('[data-qs="save"]').click();
 const blocks=state.getSeance().blocks.length;assert.ok(blocks>=4);
 $('[data-qs="save"]').click();assert.match($('#qs-live').textContent,/Appuie encore/);
 $('[data-qs="save"]').click();assert.match($('#qs-live').textContent,/Enregistré/);
 change($('#qs-duration'),'110');for(let i=0;i<50&&!/110 min/.test($('.qs-note header')?.textContent||'');i++)await tick();
 assert.match($('.qs-note header').textContent,/110 min/);
 stop();
});
