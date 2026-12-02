// Séance rapide (#quick): pure model (no DOM, no storage, no network). A chapter is taught as a sequence of several
// séances; this model proposes the split and builds the complete teacher note of one séance of it, out of what the site
// already has, inventing nothing:
// - the split (`chapterSequence`, in sequence-split.js, shared with the Cours tab of the chapter page): séance 1 opens the
//   chapter (diagnostic, activity), lesson séances teach their part of the deck, extra séances are practice, the last one
//   is a synthesis (deck check, errors to rework, test to prepare); the teacher changes the number freely;
// - the note of séance n (`quickSeance`): timed plan (seance-model.js defaultSeance, launchpad-model.js targets), starters
//   (prerequisites while the chapter is being taught, the chapter at practice and synthesis), correction of the previous
//   séance's homework with its answers, activity, this séance's part of the lesson (statements, examples, warnings from
//   the deck), exercises (the deck's own tasks of this part with their answers, then generated ones of rising level), a
//   further question, an exit ticket and homework (worked exercises of the bank, a different one each séance when possible).
// The same inputs always give the same note; the draw (seed) is stable across days, so the homework set in séance n is
// the one corrected in séance n + 1. Strings shown to users are [fr,en] pairs; generated maths content is French.
import {TEMPLATES,instance,buildStarter,buildSheet,templatesFor} from './exercises/bank.js';
import {exercisesOf,exerciseHref} from './exercises/bank-select.js';
import {rng} from './exercises/engine.js';
import {prerequisiteGenerators} from './prerequisite-paths.js';
import {goalFields} from './sequence-model.js';
import {errorsFor,checkRepair} from './errors-model.js';
import {resolveRef} from './lab/registry.js';
import {defaultSeance,phaseById,DEFAULT_DURATION} from './seance-model.js';
import {deckItems,chapterSequence,KIND_LABEL,lessonLine} from './sequence-split.js';
export {deckItems,deckMinutes,chapterSequence,KIND_LABEL,lessonLine,MAX_SEANCES,MINUTES_PER_ITEM} from './sequence-split.js';
import {courseName,chapterOf,launchpad} from './launchpad-model.js';

export const STARTER_MIN=3,STARTER_MAX=10,EXERCISES_MAX=4;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const strip=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const rand=seed=>rng(seed).next;
const pick=(list,r)=>list.length?list[Math.floor(r()*list.length)%list.length]:null;

// The default draw of a chapter: stable across days, so that homework and its correction match from one séance to the next.
export const defaultSeed=chapter=>`${chapter||'seance'}-1`;

// ---- pieces of a note ----
function starter(course,chapter,{count,minutes,seed,onChapter}){
 const ids=onChapter?[]:prerequisiteGenerators([chapter],TEMPLATES);
 if(ids.length){const doc=buildStarter({cls:course,ids,count,minutes,seed,levels:[1,2]});if(!doc.empty)return {doc,on:'prerequisites'};}
 const doc=buildStarter({cls:course,chapters:[chapter],count,minutes,seed,levels:[1,2]});
 return doc.empty?null:{doc,on:'chapter'};
}
// Errors of the Erreurs collection linked to the chapter, each with its right repair (computed, never guessed).
function collectionErrors(chapter){
 return errorsFor('#chapter/'+chapter).map(e=>{
  const good=(e.repairs||[]).find(r=>{try{return checkRepair(e,r);}catch{return false;}});
  return {id:e.id,title:e.title,claim:e.claim||null,repair:good?.text||null,why:e.why||null,href:`#errors/${e.id}`};
 });
}
// Homework set at séance n: the worked exercises of the bank for this chapter taken in turn from a point fixed by the draw
// (a different one each séance while there are enough); the synthesis takes the most demanding one; else a generated one.
export function homework(course,chapter,seed,n,last=false,title=''){
 if(n<1)return null;
 const list=exercisesOf(chapter).filter(e=>e.cls===course);
 const off=Math.floor(rand(`${seed}|hw`)()*Math.max(1,list.length));
 const e=list.length?(last?[...list].sort((a,b)=>b.level-a.level)[0]:list[(off+n-1)%list.length]):null;
 if(e){
  const x=e.make?e.make(rng(`${seed}|${e.id}|hw`)):e;
  return {kind:'bank',n,title:e.title,level:e.level,minutes:e.minutes||null,href:exerciseHref(course,chapter,e.id),
   doc:{kind:'sheet',exercises:[{n:1,title:e.title,intro:x.intro||'',minutes:e.minutes||0,parts:(x.parts||[]).map(p=>({q:p.q,a:p.a,s:p.s||'',level:e.level,w:p.w||1}))}],minutes:e.minutes||0,total:20}};
 }
 const doc=buildSheet({cls:course,chapters:[chapter],count:1,parts:3,levels:last?[2,3]:[1,2],seed:`${seed}|hw${n}`,includeAuthored:false,chapterTitle:()=>title});
 return doc.exercises.length?{kind:'generated',n,title:doc.exercises[0].title,level:null,minutes:doc.minutes,href:null,doc}:null;
}
const slideTask=s=>({title:s.t,q:s.b,a:s.a||null,html:true});

// Phases of each kind of séance with suggested minutes (a convention for 55 minutes, scaled to the length; never a rule).
const PLAN={
 single:{automatismes:5,correction:8,activite:12,cours:15,exercices:15,bilan:5},
 opening:{automatismes:10,activite:12,cours:18,exercices:12,bilan:5},
 lesson:{automatismes:5,correction:8,activite:10,cours:15,exercices:15,bilan:5},
 practice:{automatismes:5,correction:10,exercices:35,bilan:5},
 synthesis:{automatismes:5,correction:10,exercices:25,bilan:15},
};

// Levels of the generated exercises by kind of séance: easy when the chapter opens, harder towards the synthesis.
const LEVELS={single:[1,2],opening:[1],lesson:[1,2],practice:[2,3],synthesis:[2,3]};

function phaseWhat(id,n){
 const ex=n.exercises?.exercises.length||0,tk=n.tasks.length;
 const k={
  automatismes:n.starter?[`${n.starter.doc.items.length} questions flash sur ${n.starter.on==='prerequisites'?'les prérequis':'le chapitre'}${n.diagnostic?', puis le diagnostic du diaporama':''} (section Automatismes).`,`${n.starter.doc.items.length} quick questions on ${n.starter.on==='prerequisites'?'the prerequisites':'the chapter'}${n.diagnostic?', then the deck diagnostic':''} (Warm-up section).`]:null,
  correction:n.correction?[`Corriger le travail de la séance ${n.correction.n} : ${n.correction.title} (section Correction).`,`Correct the homework of séance ${n.correction.n}: ${n.correction.title} (Correction section).`]:['Corriger le travail donné à la séance précédente.','Correct the work set last time.'],
  activite:n.activity?[`${n.activity.title[0]}${n.activity.mission?' : '+n.activity.mission[0]:''} (section Activité).`,`${n.activity.title[1]}${n.activity.mission?': '+n.activity.mission[1]:''} (Activity section).`]:null,
  cours:n.lessons.length?[`${n.lessons.map(l=>lessonLine(l,0)).join(' ; ')} (section Cours).`,`${n.lessons.map(l=>lessonLine(l,1)).join('; ')} (Lesson section).`]:n.part?[`Cours du chapitre, partie ${n.part[0]} sur ${n.part[1]}.`,`Chapter lesson, part ${n.part[0]} of ${n.part[1]}.`]:['Cours du chapitre.','Chapter lesson.'],
  exercices:[`${tk?`${tk} exercice${tk>1?'s':''} du cours${ex?', puis ':''}`:''}${ex?`${ex} exercice${ex>1?'s':''} d’entraînement`:tk?'':'entraînement'} (section Exercices).`,`${tk?`${tk} lesson exercise${tk>1?'s':''}${ex?', then ':''}`:''}${ex?`${ex} practice exercise${ex>1?'s':''}`:tk?'':'practice'} (Exercises section).`],
  outils:null,
  bilan:[`${n.exit?(n.exit.kind==='deck'?'Bilan du chapitre':'Ticket de sortie'):'Synthèse orale'}${n.homework?', puis travail à la maison':''}${n.kind==='synthesis'?' ; préparer l’évaluation':''}.`,`${n.exit?(n.exit.kind==='deck'?'Chapter check':'Exit ticket'):'Spoken summary'}${n.homework?', then homework':''}${n.kind==='synthesis'?'; prepare the test':''}.`],
 };
 return k[id];
}

// The note of séance `index` (1-based) of the chapter sequence: null when the chapter is unknown or not of this class.
// `count` is the number of séances (default: the proposal); `deck` the chapter deck or null; `decks` the slides index.
export function quickSeance({course='',chapter='',duration=DEFAULT_DURATION,seed='',deck=null,decks=null,count,index=1}={}){
 const ch=chapterOf(chapter);
 if(!course||!ch||ch.course!==course)return null;
 seed=String(seed||defaultSeed(chapter));
 const seq=chapterSequence({deck,duration,count}),N=seq.count,k=clamp(Math.round(Number(index))||1,1,N);
 const s=seq.seances[k-1],kind=s.kind,S=`${seed}|s${k}`;
 const {items,diagnostics,checks}=deckItems(deck),part=items.slice(...s.range);
 const pad=launchpad({course,chapter,decks}),href=id=>pad.find(p=>p.id===id)?.href||null;
 const n={course,chapter,seed,className:courseName(course),title:ch.title,number:ch.number,duration:seq.duration,index:k,count:N,kind,sequence:seq};
 n.goals=[0,1].map(l=>k===1||kind==='synthesis'?goalFields((deck?.slides||[]).filter(x=>x.k==='goals'),l):[]);
 n.lessons=s.lessons;n.part=s.part;
 n.content=part.filter(i=>!['try','error','widget','activity','example'].includes(i.kind)).map(i=>({kind:i.kind,title:i.slide.t,body:i.slide.b}));
 n.examples=part.filter(i=>i.kind==='example').map(i=>({title:i.slide.t,body:i.slide.b,answer:i.slide.a||null}));
 n.warnings=part.filter(i=>i.kind==='error').map(i=>({title:i.slide.t,body:i.slide.b}));
 n.tasks=part.filter(i=>i.kind==='try').map(i=>slideTask(i.slide));
 // activity: the chapter's laboratory when the chapter opens, else an activity or laboratory slide of this part of the deck
 const lab=(ch.labs||[]).map(resolveRef).find(Boolean),own=part.find(i=>i.kind==='activity')||part.find(i=>i.kind==='widget');
 n.activity=(kind==='opening'||kind==='single')&&lab?{kind:'lab',title:lab.experiment.title,mission:lab.mission.scene?.title||null,prompt:Array.isArray(lab.mission.prompt)?lab.mission.prompt:null,body:null,href:`#lab/${lab.ref}`}
  :own?{kind:own.kind==='widget'?'deck-lab':'deck',title:own.slide.t,mission:null,prompt:null,body:own.kind==='activity'?own.slide.b:null,href:own.kind==='widget'?(lab?`#lab/${lab.ref}`:`#chapter/${chapter}`):null}:null;
 // the timed plan: the phases of this kind of séance, scaled to its length
 const want=PLAN[kind],resolve=id=>{
  if(!(id in want))return null;
  if(id==='activite'&&!n.activity)return null;
  if(id==='correction'&&k===1)return null;
  return {href:id==='activite'&&n.activity.href?n.activity.href:href(id)||`#chapter/${chapter}`,minutes:want[id]};
 };
 const plan0=defaultSeance({course,chapter,duration:seq.duration},resolve);
 const mins=id=>plan0.blocks.find(b=>b.phase===id)?.minutes||0;
 const autoMin=mins('automatismes')||5,exMin=mins('exercices')||15;
 n.starter=starter(course,chapter,{count:clamp(Math.round(autoMin),STARTER_MIN,STARTER_MAX),minutes:autoMin,seed:`${S}|auto`,onChapter:kind==='synthesis'||kind==='practice'});
 n.diagnostic=k===1&&diagnostics[0]?slideTask(diagnostics[0]):null;
 n.correction=k>1?homework(course,chapter,seed,k-1,false,ch.title[0]):null;
 const levels=LEVELS[kind],pool=templatesFor(course).filter(t=>t.chapter===chapter);
 const generated=pool.length?clamp(Math.round(exMin/6)-n.tasks.length,1,EXERCISES_MAX):0;
 const sheet=generated?buildSheet({cls:course,chapters:[chapter],count:generated,parts:2,levels,seed:`${S}|ex`,includeAuthored:false,chapterTitle:()=>ch.title[0]}):null;
 n.exercises=sheet?.exercises.length?sheet:null;
 const used=new Set((n.exercises?.exercises||[]).flatMap(e=>e.parts.map(p=>p.id)));
 const ht=kind==='opening'?null:pick(pool.filter(t=>(t.levels||[1,2,3]).includes(3)&&!used.has(t.id)),rand(`${S}|further`));
 n.further=ht?(x=>({q:x.q,a:x.a,s:x.s}))(instance(ht,3,`${S}|further`)):null;
 if(ht)used.add(ht.id);
 n.errors=kind==='synthesis'||kind==='single'?collectionErrors(chapter):[];
 const check=checks.find(c=>c.a&&strip(c.a[0]));
 const et=pick(pool.filter(t=>!used.has(t.id)),rand(`${S}|exit`))||pick(pool,rand(`${S}|exit`));
 n.exit=(kind==='synthesis'||kind==='single')&&check?{kind:'deck',q:check.b,a:check.a,html:true}
  :et?(x=>({kind:'generated',q:x.q,a:x.a,s:x.s,html:false}))(instance(et,levels[0],`${S}|exit`)):null;
 n.homework=homework(course,chapter,seed,k,kind==='synthesis',ch.title[0]);
 n.plan=plan0.blocks.filter(b=>b.minutes>0).map(b=>({phase:b.phase,label:phaseById(b.phase).label,minutes:b.minutes,href:b.href,what:phaseWhat(b.phase,n)}));
 n.seance={...plan0,blocks:plan0.blocks.map(b=>({...b,title:`${phaseById(b.phase).label[0]} : ${ch.title[0]} (séance ${k} sur ${N})`}))};
 n.minutes=n.plan.reduce((m,p)=>m+p.minutes,0);
 return n;
}
