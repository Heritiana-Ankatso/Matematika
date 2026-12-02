import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {quickSeance,chapterSequence,deckItems,deckMinutes,defaultSeed,homework,STARTER_MIN,STARTER_MAX,MAX_SEANCES} from '../dist/js/quick-seance-model.js';
import {noteHtml,studentHtml,mountQuickSeance} from '../dist/js/quick-seance-page.js';
import {chaptersFor} from '../dist/js/teacher-dashboard.js';
import {liveCourses} from '../dist/js/live-curriculum.js';
import {cleanSeance} from '../dist/js/seance-model.js';
import {createTeacherState} from '../dist/js/teacher-state.js';

const deckOf=id=>{const p=new URL(`../dist/slides/data/${id}.json`,import.meta.url);return existsSync(p)?JSON.parse(readFileSync(p,'utf8')):null;};
const DECKS=JSON.parse(readFileSync(new URL('../dist/slides/data/index.json',import.meta.url),'utf8'));
const all=()=>liveCourses.flatMap(c=>chaptersFor(c.id).map(ch=>({course:c.id,chapter:ch.id,deck:deckOf(ch.id)})));

test('split: every deck item lands in exactly one séance, in order, content séances never empty',()=>{
 for(const {chapter,deck} of all()){
  const {items}=deckItems(deck),W=items.filter(i=>i.kind!=='error').length;
  for(const count of [undefined,1,2,3,5,8,MAX_SEANCES]){
   const q=chapterSequence({deck,count});
   assert.equal(q.seances.length,q.count,chapter);
   assert.ok(q.count>=1&&q.count<=MAX_SEANCES,chapter);
   assert.deepEqual(q.seances.map(s=>s.n),q.seances.map((_,i)=>i+1));
   const ranges=q.seances.map(s=>s.range).filter(([a,b])=>b>a);
   if(items.length){assert.equal(ranges[0][0],0,chapter);assert.equal(ranges.at(-1)[1],items.length,chapter);ranges.slice(1).forEach((r,i)=>assert.equal(r[0],ranges[i][1],chapter));}
   if(q.count>1){assert.equal(q.seances.at(-1).kind,'synthesis');assert.equal(q.seances[0].kind,'opening');}
   else assert.equal(q.seances[0].kind,'single');
   const content=q.seances.filter(s=>s.kind==='opening'||s.kind==='lesson');
   if(W)for(const s of content)assert.ok(items.slice(...s.range).some(i=>i.kind!=='error'),`${chapter} ${count} séance ${s.n} empty`);
   assert.equal(content.length,q.count===1?0:W?Math.min(q.count-1,W):q.count-1,chapter);
   for(const s of q.seances)if(s.range[1]>s.range[0]&&s.range[0]>0)assert.notEqual(items[s.range[0]].kind,'error',`${chapter}: a warning stays with what it follows`);
  }
 }
});
test('split: proposal from the deck budget when stated, else from content; shorter séances give more of them',()=>{
 assert.equal(deckMinutes(deckOf('premiere-07')),360);
 assert.equal(chapterSequence({deck:deckOf('premiere-07'),duration:55}).estimate.from,'deck');
 assert.equal(chapterSequence({deck:deckOf('premiere-07'),duration:55}).proposed,7);
 assert.equal(chapterSequence({deck:deckOf('premiere-07'),duration:110}).proposed,3);
 assert.equal(chapterSequence({deck:deckOf('seconde-01')}).estimate.from,'content');
 assert.equal(deckMinutes(deckOf('seconde-01')),null);
 const d=deckOf('seconde-08');assert.ok(chapterSequence({deck:d,duration:50}).proposed>=chapterSequence({deck:d,duration:120}).proposed);
 assert.ok(chapterSequence({deck:d}).proposed>1,'a long chapter is never one séance');
 const none=chapterSequence({deck:null,count:3});assert.equal(none.estimate.from,'none');assert.deepEqual(none.seances.map(s=>s.kind),['opening','lesson','synthesis']);
 assert.deepEqual(none.seances[1].part,[2,2]);
});
test('notes: every séance of every live chapter is complete, fills its length and is reproducible',()=>{
 for(const o of all())for(const count of [undefined,1]){
  const N=chapterSequence({deck:o.deck,count}).count;
  for(let index=1;index<=N;index++){
   const args={...o,decks:DECKS,seed:'t1',count,index},n=quickSeance(args),id=`${o.chapter} ${index}/${N}`;
   assert.ok(n,id);
   assert.equal(n.minutes,n.duration,id+' plan fills the séance');
   assert.ok(n.plan.every(p=>p.minutes>0&&p.label.length===2),id);
   assert.equal(n.plan.some(p=>p.phase==='correction'),index>1,id+' correction from séance 2 on');
   assert.deepEqual(cleanSeance(n.seance),n.seance,id);
   if(n.starter){const k=n.starter.doc.items.length;assert.ok(k>=STARTER_MIN&&k<=STARTER_MAX,id);}
   for(const e of n.exercises?.exercises||[])assert.ok(e.parts.every(p=>p.q&&p.a!==undefined),id);
   assert.equal(JSON.stringify(quickSeance(args)),JSON.stringify(n),id+' same inputs, same note');
   assert.ok(!/undefined|NaN|\[object Object\]/.test(noteHtml(n)),id);
   assert.ok(!/–|—/.test(noteHtml(quickSeance({...args,deck:null}))),id+' no dashes in the site copy');
  }
 }
});
test('notes: the homework of séance n is the correction of séance n + 1; a draw is stable across days',()=>{
 const o={course:'premiere',chapter:'premiere-02',deck:deckOf('premiere-02'),decks:DECKS,count:4};
 for(let k=1;k<4;k++){
  const a=quickSeance({...o,index:k}),b=quickSeance({...o,index:k+1});
  assert.equal(b.correction.title,a.homework.title);assert.equal(b.correction.n,k);
  assert.deepEqual(b.correction.doc,a.homework.doc);
 }
 const titles=[1,2,3].map(k=>quickSeance({...o,index:k}).homework.title);
 assert.equal(new Set(titles).size,3,'a different homework each séance when the bank has enough');
 assert.equal(defaultSeed('premiere-02'),'premiere-02-1');
 assert.equal(quickSeance({...o,index:1}).seed,'premiere-02-1');
 assert.equal(homework('premiere','premiere-02','x',0),null);
});
test('notes: opening, lesson and synthesis do their own job; every statement is taught once',()=>{
 const o={course:'premiere',chapter:'premiere-02',deck:deckOf('premiere-02'),decks:DECKS,count:4};
 const [s1,s2,,s4]=[1,2,3,4].map(index=>quickSeance({...o,index}));
 assert.equal(s1.kind,'opening');assert.equal(s1.activity.kind,'lab');assert.ok(s1.diagnostic);assert.equal(s1.starter.on,'prerequisites');assert.ok(s1.goals[0].length);assert.equal(s1.correction,null);
 assert.equal(s2.kind,'lesson');assert.ok(s2.content.length+s2.examples.length>0);assert.equal(s2.goals[0].length,0);
 assert.equal(s4.kind,'synthesis');assert.equal(s4.content.length,0);assert.equal(s4.exit.kind,'deck');assert.equal(s4.starter.on,'chapter');
 assert.ok(s4.errors.every(e=>e.href.startsWith('#errors/')));
 const taught=[1,2,3,4].flatMap(index=>quickSeance({...o,index}).content.map(c=>c.body[0]));
 assert.deepEqual(taught,o.deck.slides.filter(s=>['concept','method','proof'].includes(s.k)).map(s=>s.b[0]));
 assert.equal(quickSeance({...o,count:1}).kind,'single');
 assert.equal(quickSeance({course:'premiere',chapter:'seconde-01'}),null);
 assert.equal(quickSeance({course:'seconde',chapter:'nope'}),null);
});
test('markup: teacher note sections in order; print without links; English; student sheet without answers',()=>{
 const o={course:'premiere',chapter:'premiere-02',deck:deckOf('premiere-02'),decks:DECKS,count:4};
 const h=i=>new JSDOM(noteHtml(quickSeance({...o,index:i}))).window.document;
 assert.deepEqual([...h(1).querySelectorAll('h2')].map(x=>x.textContent),['Place dans la séquence','Objectifs','Déroulé','Automatismes','Activité','Cours','Exercices','Bilan']);
 assert.deepEqual([...h(2).querySelectorAll('h2')].map(x=>x.textContent),['Place dans la séquence','Déroulé','Automatismes','Correction','Activité','Cours','Exercices','Bilan']);
 const d1=h(1);assert.equal(d1.querySelectorAll('.qs-seq tbody tr').length,4);assert.ok(d1.querySelector('.qs-seq tr.is-current td').textContent.startsWith('1'));
 assert.match(d1.querySelector('h1').textContent,/^Séance 1 sur 4 : /);
 const n=quickSeance({...o,index:2});
 assert.equal(new JSDOM(noteHtml(n,{live:()=>false})).window.document.querySelectorAll('a').length,0);
 assert.match(new JSDOM(noteHtml(n,{t:p=>p[1],lang:1})).window.document.querySelector('h1').textContent,/^Séance 2 of 4: /);
 const s=new JSDOM(studentHtml(n)).window.document;assert.equal(s.querySelectorAll('.sheet-answer').length,0);assert.ok(s.querySelectorAll('h1').length>=2);
 assert.equal(new JSDOM(noteHtml(quickSeance({...o,count:1}))).window.document.querySelector('#qs-seq'),null,'one séance: no sequence table');
});
test('page: class and chapter give the proposed sequence; move between séances; count, place and draw remembered',async()=>{
 const dom=new JSDOM('<main id="main"></main>',{url:'https://example.test/#quick'});
 const w=dom.window,state=createTeacherState(w),main=w.document.querySelector('#main');
 const opts={t:p=>p[0],state,decks:DECKS,loadDeck:async id=>deckOf(id)};
 const stop=await mountQuickSeance(main,opts);
 const $=s=>main.querySelector(s),$$=s=>[...main.querySelectorAll(s)];
 const tick=()=>new Promise(r=>setTimeout(r,15)),until=async f=>{for(let i=0;i<100&&!f();i++)await tick();assert.ok(f());};
 const change=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('change',{bubbles:true}));};
 const title=()=>$('.qs-note h1')?.textContent||'';
 assert.equal($('h1').textContent,'Séance rapide');assert.equal($('.qs-note'),null);
 change($('#qs-class'),'premiere');await until(()=>!$('#qs-chapter').disabled);
 change($('#qs-chapter'),'premiere-07');await until(()=>$('.qs-note'));
 assert.equal($('#qs-count').value,'7');assert.equal($$('[data-qs-go]').length,7);
 assert.match(title(),/^Séance 1 sur 7/);assert.ok($('[data-qs="prev"]').disabled);
 $('[data-qs="next"]').click();await until(()=>/^Séance 2 sur 7/.test(title()));
 assert.equal($('[data-qs-go="2"]').getAttribute('aria-current'),'step');
 $('[data-qs-go="7"]').click();await until(()=>/^Séance 7 sur 7/.test(title()));
 assert.ok($('[data-qs="next"]').disabled);
 change($('#qs-count'),'4');await until(()=>/^Séance 4 sur 4/.test(title()));
 assert.deepEqual(state.getTools().quick['premiere-07'],{index:4,count:4});
 const seed=$('#qs-seed').value;$('[data-qs="redraw"]').click();await until(()=>$('#qs-seed').value!==seed);
 assert.equal($('#qs-seed').value,'premiere-07-2');
 $('[data-qs="save"]').click();assert.ok(state.getSeance().blocks.length>=3);assert.match(state.getSeance().blocks[0].title,/séance 4 sur 4/);
 $('[data-qs="save"]').click();assert.match($('#qs-live').textContent,/Appuie encore/);
 stop();
 // a new visit comes back to the same place
 const main2=w.document.createElement('main');w.document.body.append(main2);
 const stop2=await mountQuickSeance(main2,opts);
 assert.match(main2.querySelector('.qs-note h1').textContent,/^Séance 4 sur 4/);assert.equal(main2.querySelector('#qs-seed').value,'premiere-07-2');
 // another length goes back to the proposal
 const d=main2.querySelector('#qs-duration');d.value='110';d.dispatchEvent(new w.Event('change',{bubbles:true}));
 for(let i=0;i<100&&!/^Séance 1 sur 3/.test(main2.querySelector('.qs-note h1')?.textContent||'');i++)await tick();
 assert.match(main2.querySelector('.qs-note h1').textContent,/^Séance 1 sur 3/);
 stop2();
});
test('Cours tab: grouped by the same séances, nothing lost, follows the teacher\'s count for the chapter',async()=>{
 const {coursBody}=await import('../dist/js/chapter-sequence.js');
 const {sequenceModel}=await import('../dist/js/sequence-model.js');
 const {setTools}=await import('../dist/js/teacher-state.js');
 const {discoveryChapters}=await import('../dist/js/catalogue-data.js');
 setTools({quick:{}});
 for(const c of discoveryChapters){
  const deck=deckOf(c.id);if(!deck)continue;
  const model=sequenceModel(deck),split=chapterSequence({deck});
  for(const L of [0,1]){
   const d=new JSDOM(coursBody(c,model,deck,L)).window.document,id=`${c.id} ${L}`;
   model.lessons.forEach((_,i)=>assert.ok(d.getElementById('notion-'+i),`${id} notion ${i} keeps its address`));
   assert.equal(d.querySelectorAll('.sequence-example').length,model.lessons.reduce((a,s)=>a+s.examples.length,0),id);
   assert.equal(d.querySelectorAll('.sequence-seances > li').length,split.count,id+' one entry per séance');
   // the séance of each statement is the one of the teacher note
   for(const sec of d.querySelectorAll('.sequence-seance')){
    const n=Number(sec.id.slice(7)),note=quickSeance({course:c.course,chapter:c.id,deck,index:n});
    if(!note)continue;
    assert.equal(sec.querySelectorAll('.sequence-statement').length,note.content.length,`${id} séance ${n}`);
   }
  }
 }
 const c=discoveryChapters.find(x=>x.id==='premiere-07'),deck=deckOf('premiere-07'),model=sequenceModel(deck);
 const titles=()=>[...new JSDOM(coursBody(c,model,deck,0)).window.document.querySelectorAll('.sequence-seance h3')].map(h=>h.textContent);
 assert.match(titles()[0],/^Séance 1 sur 7/);
 setTools({quick:{'premiere-07':{count:3}}});assert.match(titles()[0],/^Séance 1 sur 3/);
 setTools({quick:{'premiere-07':{duration:110}}});assert.match(titles()[0],/^Séance 1 sur 3 /);
 setTools({quick:{'premiere-07':{count:1}}});assert.equal(new JSDOM(coursBody(c,model,deck,0)).window.document.querySelectorAll('.sequence-seance h3').length,1);
 setTools({quick:{}});
});
test('Cours tab: a slide repeated word for word in a deck is placed in each of its séances',async()=>{
 const {coursBody}=await import('../dist/js/chapter-sequence.js');
 const {sequenceModel}=await import('../dist/js/sequence-model.js');
 const {discoveryChapters}=await import('../dist/js/catalogue-data.js');
 const base=deckOf('premiere-02'),first=base.slides.find(s=>s.k==='concept');
 const deck={...base,slides:[...base.slides.filter(s=>s.stage!=='check'),{...first,t:['Reprise','Review']},{...first,t:['Reprise','Review']}]};
 const {setTools}=await import('../dist/js/teacher-state.js');setTools({quick:{'premiere-02':{count:5}}});
 const c=discoveryChapters.find(x=>x.id==='premiere-02'),model=sequenceModel(deck),split=chapterSequence({deck,count:5});
 const d=new JSDOM(coursBody(c,model,deck,0)).window.document;
 for(const sec of d.querySelectorAll('.sequence-seance')){
  const n=Number(sec.id.slice(7)),note=quickSeance({course:'premiere',chapter:'premiere-02',deck,count:5,index:n});
  assert.equal(sec.querySelectorAll('.sequence-statement').length,note.content.length,`séance ${n}`);
 }
 assert.equal(d.querySelectorAll('.sequence-statement').length,model.lessons.reduce((a,s)=>a+s.statements.length,0));
 assert.equal(split.count,5);assert.equal(d.querySelectorAll('.sequence-seances > li').length,5);
 setTools({quick:{}});
});
test('no séance length is shown on the chapter page or in the note header',async()=>{
 const {coursBody}=await import('../dist/js/chapter-sequence.js');
 const {sequenceModel}=await import('../dist/js/sequence-model.js');
 const {discoveryChapters}=await import('../dist/js/catalogue-data.js');
 const deck=deckOf('premiere-07'),c=discoveryChapters.find(x=>x.id==='premiere-07');
 for(const L of [0,1])assert.doesNotMatch(new JSDOM(coursBody(c,sequenceModel(deck),deck,L)).window.document.querySelector('#le-cours').nextElementSibling.textContent,/\d\s*(min|h)\b/);
 for(const duration of [55,110]){
  const n=quickSeance({course:'premiere',chapter:'premiere-07',deck,decks:DECKS,duration}),d=new JSDOM(noteHtml(n)).window.document;
  assert.doesNotMatch(d.querySelector('header').textContent,new RegExp(`${duration}\\s*min`));
  assert.doesNotMatch(d.querySelector('#qs-seq').textContent+d.querySelector('#qs-plan .qs-small').textContent,new RegExp(`${duration}\\s*min`));
 }
});
