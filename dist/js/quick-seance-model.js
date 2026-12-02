// Séance rapide (#quick): pure model (no DOM, no storage, no network). From a class, a chapter, a length and a seed it
// assembles a complete teacher note out of what the site already has, inventing nothing: objectives and lesson outline
// from the chapter deck (passed in by the caller), a timed plan (seance-model.js defaultSeance and launchpad-model.js
// targets), starters on the prerequisites (prerequisite-paths.js), the activity (laboratory or deck), class exercises
// and a further question (bank.js generators, answers included), errors to expect (errors-model.js), an exit ticket and
// homework (a worked exercise of the bank, else a generated one). The same inputs always give the same note.
// Strings shown to users are [French, English] pairs; generated maths content is French (French curriculum).
import {TEMPLATES,instance,buildStarter,buildSheet,templatesFor} from './exercises/bank.js';
import {exercisesOf,exerciseHref} from './exercises/bank-select.js';
import {rng} from './exercises/engine.js';
import {prerequisiteGenerators} from './prerequisite-paths.js';
import {sequenceModel,goalFields} from './sequence-model.js';
import {errorsFor,checkRepair} from './errors-model.js';
import {resolveRef} from './lab/registry.js';
import {defaultSeance,phaseById,DEFAULT_DURATION} from './seance-model.js';
import {courseName,chapterOf,resolveForSeance,launchpad} from './launchpad-model.js';

export const STARTER_MIN=3,STARTER_MAX=10,EXERCISES_MAX=4;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const strip=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const pick=(list,r)=>list.length?list[Math.floor(r()*list.length)%list.length]:null;
const rand=seed=>rng(seed).next;

// The default seed of a day: the same class, chapter and day give the same note; "Autre tirage" steps it.
export const daySeed=(chapter,date=new Date())=>`${chapter||'seance'}-${date.toISOString().slice(0,10).replace(/-/g,'')}-1`;

// Starter questions: the prerequisites of the chapter when the graph has generators for them, else the chapter's own.
function starter(course,chapter,count,minutes,seed){
 const ids=prerequisiteGenerators([chapter],TEMPLATES);
 if(ids.length){const doc=buildStarter({cls:course,ids,count,minutes,seed:`${seed}|auto`,levels:[1,2]});if(!doc.empty)return {doc,on:'prerequisites'};}
 const doc=buildStarter({cls:course,chapters:[chapter],count,minutes,seed:`${seed}|auto`,levels:[1,2]});
 return doc.empty?null:{doc,on:'chapter'};
}
// The activity: the first laboratory reference of the chapter, else the first activity slide of the deck.
function activity(ch,model){
 const ref=(ch?.labs||[]).map(resolveRef).find(Boolean);
 if(ref)return {kind:'lab',title:ref.experiment.title,mission:ref.mission.scene?.title||null,prompt:Array.isArray(ref.mission.prompt)?ref.mission.prompt:null,href:`#lab/${ref.ref}`};
 const a=model?.activities.find(s=>s.k==='activity')||model?.activities[0];
 return a?{kind:'deck',title:a.t,body:a.b||null,href:null}:null;
}
// Errors to expect: title, the false claim and its right repair (computed, never guessed), and why.
function errors(chapter){
 return errorsFor('#chapter/'+chapter).map(e=>{
  const good=(e.repairs||[]).find(r=>{try{return checkRepair(e,r);}catch{return false;}});
  return {id:e.id,title:e.title,claim:e.claim||null,repair:good?.text||null,why:e.why||null,href:`#errors/${e.id}`};
 });
}
// Homework: a worked exercise of the bank for this chapter (with its correction), else a generated exercise.
function homework(course,chapter,seed,title){
 const list=exercisesOf(chapter).filter(e=>e.cls===course&&e.level<=2);
 const e=pick(list.length?list:exercisesOf(chapter).filter(x=>x.cls===course),rand(`${seed}|hw`));
 if(e){
  const x=e.make?e.make(rng(`${seed}|${e.id}|hw`)):e;
  return {kind:'bank',title:e.title,level:e.level,minutes:e.minutes||null,href:exerciseHref(course,chapter,e.id),
   doc:{kind:'sheet',exercises:[{n:1,title:e.title,intro:x.intro||'',minutes:e.minutes||0,parts:(x.parts||[]).map(p=>({q:p.q,a:p.a,s:p.s||'',level:e.level,w:p.w||1}))}],minutes:e.minutes||0,total:20}};
 }
 const doc=buildSheet({cls:course,chapters:[chapter],count:1,parts:3,levels:[1,2],seed:`${seed}|hw`,includeAuthored:false,chapterTitle:()=>title});
 return doc.exercises.length?{kind:'generated',title:doc.exercises[0].title,level:null,minutes:doc.minutes,href:null,doc}:null;
}
// Exit ticket: the deck's check slide when it has an answer, else one level 1 question of the chapter.
function exitTicket(course,chapter,model,seed,used){
 const c=model?.checks.find(s=>s.a&&strip(s.a[0]));
 if(c)return {kind:'deck',q:c.b[0],a:c.a[0],html:true};
 const pool=templatesFor(course).filter(t=>t.chapter===chapter&&!used.has(t.id));
 const t=pick(pool.length?pool:templatesFor(course).filter(t=>t.chapter===chapter),rand(`${seed}|exit`));
 if(!t)return null;
 const x=instance(t,1,`${seed}|exit`);
 return {kind:'generated',q:x.q,a:x.a,s:x.s,html:false};
}

// What each phase of the plan does in this note, with the section of the note that holds it.
function phaseWhat(id,n){
 const k={
  automatismes:n.starter?[`${n.starter.doc.items.length} questions flash sur ${n.starter.on==='prerequisites'?'les prérequis':'le chapitre'} (section Automatismes).`,`${n.starter.doc.items.length} quick questions on ${n.starter.on==='prerequisites'?'the prerequisites':'the chapter'} (Warm-up section).`]:null,
  correction:['Corriger le travail donné à la séance précédente ; noter les erreurs qui reviennent.','Correct the work set last time; note the errors that come back.'],
  activite:n.activity?[`${n.activity.title[0]}${n.activity.mission?' : '+n.activity.mission[0]:''} (section Activité).`,`${n.activity.title[1]}${n.activity.mission?': '+n.activity.mission[1]:''} (Activity section).`]:null,
  cours:n.outline.length?[`Points du cours : ${n.outline.map(o=>o[0]).join(' ; ')}.`,`Lesson points: ${n.outline.map(o=>o[1]).join('; ')}.`]:['Cours du chapitre.','Chapter lesson.'],
  exercices:n.exercises?[`${n.exercises.exercises.length} exercice${n.exercises.exercises.length>1?'s':''} en classe, corrigés dans la section Exercices ; question de plus pour les plus rapides.`,`${n.exercises.exercises.length} exercise${n.exercises.exercises.length>1?'s':''} in class, answers in the Exercises section; a further question for the fastest.`]:null,
  outils:null,
  bilan:[`${n.exit?'Ticket de sortie, puis ':''}${n.homework?'travail à la maison':'synthèse orale'}.`,`${n.exit?'Exit ticket, then ':''}${n.homework?'homework':'spoken summary'}.`],
 };
 return k[id];
}

// The note: null when the chapter is unknown or not of this class. `deck` is the chapter deck (slides/data/<id>.json) or null.
export function quickSeance({course='',chapter='',duration=DEFAULT_DURATION,seed='',deck=null,decks=null}={}){
 const ch=chapterOf(chapter);
 if(!course||!ch||ch.course!==course)return null;
 seed=String(seed||daySeed(chapter));
 const model=deck?.slides?sequenceModel(deck):null;
 const plan0=defaultSeance({course,chapter,duration},resolveForSeance(course,chapter,decks));
 const mins=id=>plan0.blocks.find(b=>b.phase===id)?.minutes||0;
 const autoMin=mins('automatismes')||5,exMin=mins('exercices')||15;
 const n={course,chapter,seed,className:courseName(course),title:ch.title,number:ch.number,duration:plan0.duration||duration||DEFAULT_DURATION};
 n.goals=[0,1].map(l=>model?goalFields(model.goals,l):[]);
 n.outline=model?[...new Map(model.lessons.map(x=>[x.title[0],x.title])).values()]:[];
 n.diagnostic=model?.diagnostics.find(s=>s.b?.[0])||null;
 n.starter=starter(course,chapter,clamp(Math.round(autoMin),STARTER_MIN,STARTER_MAX),autoMin,seed);
 n.activity=activity(ch,model);
 const count=clamp(Math.round(exMin/6),1,EXERCISES_MAX);
 const sheet=templatesFor(course).some(t=>t.chapter===chapter)?buildSheet({cls:course,chapters:[chapter],count,parts:2,levels:[1,2],seed:`${seed}|ex`,includeAuthored:false,chapterTitle:()=>ch.title[0]}):null;
 n.exercises=sheet?.exercises.length?sheet:null;
 const used=new Set((n.exercises?.exercises||[]).flatMap(e=>e.parts.map(p=>p.id)));
 const hard=templatesFor(course).filter(t=>t.chapter===chapter&&(t.levels||[1,2,3]).includes(3)&&!used.has(t.id));
 const ht=pick(hard,rand(`${seed}|further`));
 n.further=ht?(x=>({q:x.q,a:x.a,s:x.s}))(instance(ht,3,`${seed}|further`)):null;
 if(ht)used.add(ht.id);
 n.errors=errors(chapter);
 n.exit=exitTicket(course,chapter,model,seed,used);
 n.homework=homework(course,chapter,seed,ch.title[0]);
 const pad=launchpad({course,chapter,decks});
 n.plan=plan0.blocks.filter(b=>b.minutes>0).map(b=>({phase:b.phase,label:phaseById(b.phase).label,minutes:b.minutes,href:b.href,what:phaseWhat(b.phase,n)||pad.find(p=>p.id===b.phase)?.detail||null}));
 n.seance={...plan0,blocks:plan0.blocks.map(b=>({...b,title:`${phaseById(b.phase).label[0]} : ${ch.title[0]}`}))};
 n.minutes=n.plan.reduce((m,p)=>m+p.minutes,0);
 return n;
}
