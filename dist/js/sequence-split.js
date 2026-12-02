// The split of a chapter into séances: pure (no DOM, storage or network) and light (no generator), shared by the teacher
// note of Séance rapide (quick-seance-model.js) and the Cours tab of the chapter page (chapter-sequence.js), so that both
// show the same séances. The lesson units of the chapter deck (slides/data/<id>.json, passed in by the caller), in order,
// are cut into contiguous parts of about the same weight, at a unit boundary when one is near, a warning kept with the
// slide it follows; séance 1 opens the chapter, the last one is a synthesis, séances beyond the content are practice. The
// proposed number comes from the deck's own time budget when it states one ("Repère annuel … 8 h"), else from the amount
// of content (MINUTES_PER_ITEM); the teacher changes it. A convention to start from, never a rule.
import {DEFAULT_DURATION,MIN_DURATION,MAX_DURATION} from './seance-model.js';

export const MAX_SEANCES=12;
// Minutes per unit of content (a statement, an example, a task or an activity, with the practice around it) plus one
// synthesis séance, used when the deck states no time budget.
export const MINUTES_PER_ITEM=9;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const len=d=>clamp(Math.round(Number(d))||DEFAULT_DURATION,MIN_DURATION,MAX_DURATION);

// ---- the deck read as a sequence of content items ----
const LESSON_KINDS=new Set(['concept','method','proof']);
const SKIP=new Set(['title','goals']);
// Items in deck order: {kind, slide, lesson} where lesson is the index of the lesson unit (a run of statements with the same
// title, as sequence-model.js groups them; slides before the first statement belong to the first unit). Diagnostic and check slides
// are kept apart.
export function deckItems(deck){
 const items=[],lessons=[],diagnostics=[],checks=[];
 if(!deck?.slides)return {items,lessons,diagnostics,checks};
 for(const s of deck.slides){
  if(SKIP.has(s.k))continue;
  if(s.stage==='diagnostic'){diagnostics.push(s);continue;}
  if(s.stage==='check'){checks.push(s);continue;}
  // slides before the first statement (an opening activity) belong to the first unit
  if(LESSON_KINDS.has(s.k)&&(!lessons.length||lessons.at(-1).title[0]!==s.t?.[0]))lessons.push({title:s.t,start:lessons.length?items.length:0});
  items.push({kind:s.k||'concept',slide:s,lesson:Math.max(0,lessons.length-1)});
 }
 if(items.length&&!lessons.length)lessons.push({title:deck.title||['',''],start:0});
 return {items,lessons,diagnostics,checks};
}
const weight=i=>i.kind==='error'?0:1;

// The time budget the deck states for the chapter, in minutes ("Repère annuel. … : 8 h"), or null.
export function deckMinutes(deck){
 for(const s of deck?.slides||[])if(s.k==='goals')for(const part of String(s.b?.[0]||'').split(/<br\s*\/?>/i)){
  const m=part.match(/<(?:b|strong)>\s*(?:Repère annuel|Durée)[^<]*<\/(?:b|strong)>[^<]*?(\d+(?:[.,]\d+)?)\s*h\b/i);
  if(m)return Math.round(parseFloat(m[1].replace(',','.'))*60);
 }
 return null;
}

// Cuts the items into `parts` contiguous ranges [start,end) of about the same weight; a cut moves to the start of a lesson
// unit when one is within 1.5 items, and never leaves a warning apart from what it warns about. No range is empty while
// there are at least as many weighted items as parts.
function cut(items,lessons,parts){
 const w=items.map(weight),total=w.reduce((a,b)=>a+b,0),starts=lessons.map(l=>l.start).filter(x=>x>0);
 const at=[0];
 for(let j=1;j<parts;j++){
  const target=j*total/parts;let acc=0,pos=0,best=Infinity;
  for(let i=0;i<=items.length;i++){const d=Math.abs(acc-target);if(d<best){best=d;pos=i;}if(i<items.length)acc+=w[i];}
  const near=starts.filter(s=>Math.abs(s-pos)<=1.5).sort((a,b)=>Math.abs(a-pos)-Math.abs(b-pos)||a-b)[0];
  let p=near??pos;
  while(p<items.length&&items[p].kind==='error')p++;
  // keep at least one weighted item in this part and leave one for each part still to come
  const weightedBefore=q=>w.slice(at.at(-1),q).reduce((a,b)=>a+b,0),left=q=>w.slice(q).reduce((a,b)=>a+b,0);
  while(p<items.length&&weightedBefore(p)<1)p++;
  while(p>at.at(-1)+1&&left(p)<parts-j)p--;
  // a cut on a warning moves past it when the parts still to come keep enough content, else before the slide it follows
  if(items[p]?.kind==='error'){let q=p;while(q<items.length&&items[q].kind==='error')q++;if(left(q)>=parts-j)p=q;else while(p>at.at(-1)+1&&items[p]?.kind==='error')p--;}
  at.push(Math.min(p,items.length));
 }
 at.push(items.length);
 return at.slice(0,-1).map((s,j)=>[s,Math.max(s,at[j+1])]);
}

// The proposed split of a chapter: {count, proposed, duration, estimate:{minutes,from}, seances:[{n,kind,range,lessons,part}]}.
// kind: 'single' (one séance), 'opening', 'lesson', 'practice', 'synthesis'. `count` (optional) overrides the proposal.
export function chapterSequence({deck=null,duration=DEFAULT_DURATION,count}={}){
 const d=len(duration),{items,lessons}=deckItems(deck),W=items.filter(i=>weight(i)).length;
 const stated=deckMinutes(deck),minutes=stated??(W*MINUTES_PER_ITEM+DEFAULT_DURATION);
 const proposed=clamp(Math.round(minutes/d),1,MAX_SEANCES);
 const n=clamp(Math.round(Number(count))||proposed,1,MAX_SEANCES);
 const seances=[];
 if(n===1)seances.push({n:1,kind:'single',range:[0,items.length],part:null});
 else{
  const content=W?Math.min(n-1,W):n-1,ranges=W?cut(items,lessons,content):Array.from({length:content},()=>[0,0]);
  ranges.forEach((r,j)=>seances.push({n:j+1,kind:j===0?'opening':'lesson',range:r,part:W?null:[j+1,content]}));
  for(let j=content;j<n-1;j++)seances.push({n:j+1,kind:'practice',range:[0,0],part:null});
  seances.push({n,kind:'synthesis',range:[0,0],part:null});
 }
 for(const s of seances){
  const ids=[...new Set(items.slice(...s.range).filter(i=>weight(i)).map(i=>i.lesson))];
  s.lessons=ids.map(id=>{
   const first=items.findIndex(i=>i.lesson===id),last=items.findLastIndex(i=>i.lesson===id);
   const began=first<s.range[0],goesOn=last>=s.range[1];
   return {title:lessons[id].title,part:began&&goesOn?'middle':began?'end':goesOn?'start':'whole'};
  });
 }
 return {count:n,proposed,duration:d,estimate:{minutes,from:stated!=null?'deck':W?'content':'none'},seances};
}

export const KIND_LABEL=Object.freeze({single:['Séance unique','Single séance'],opening:['Ouverture du chapitre','Opening the chapter'],lesson:['Cours et entraînement','Lesson and practice'],practice:['Entraînement','Practice'],synthesis:['Synthèse et bilan','Synthesis and review']});
const partFr={whole:'',start:' (début)',middle:' (suite)',end:' (fin)'},partEn={whole:'',start:' (start)',middle:' (continued)',end:' (end)'};
export const lessonLine=(l,lang)=>(l.title[lang]??l.title[0])+(lang?partEn:partFr)[l.part];

// The séance of each statement, example or warning of the deck, by its text: a Map from slideKey(slide) to the séances of
// the slides with that text, in deck order (a deck can repeat a slide word for word); `take` hands them out in turn.
export const slideKey=s=>`${s?.t?.[0]??''}\u0000${s?.b?.[0]??''}`;
export function seanceOfSlides(deck,split){
 const {items}=deckItems(deck),out=new Map();
 for(const s of split.seances)for(const i of items.slice(...s.range)){const k=slideKey(i.slide);if(!out.has(k))out.set(k,[]);out.get(k).push(s.n);}
 return out;
}
// The next séance of a slide with this text (the last one again once all are handed out), or undefined.
export const take=(of,slide)=>{const q=of.get(slideKey(slide));return q?(q.length>1?q.shift():q[0]):undefined;};

// The split a page shows for a chapter: the count and length a teacher chose on this device in Séance rapide (`memo`,
// the teacher tools entry quick[<chapter>]), else the proposal.
export const chapterSplit=(deck,memo={})=>chapterSequence({deck,duration:Number(memo?.duration)||undefined,count:Number(memo?.count)||undefined});

// The notions of the lesson (sequence-model.js `lessons`) placed in the séances of `split`: for each séance in order,
// {n, kind, parts:[{i, first, last, statements, examples, warnings, taskIndex}]}. Each statement, example and warning goes
// to the séance of its slide, taken in deck order; a notion cut between two séances has one part in each (first and last
// tell which); a notion with tasks only keeps one empty part, so its address still exists.
export function lessonBySeance(model,deck,split){
 const of=seanceOfSlides(deck,split),order=new Map((deck?.slides||[]).map((x,k)=>[slideKey(x),k]));
 const out=split.seances.map(s=>({n:s.n,kind:s.kind,parts:[]})),at_=n=>out[n-1]||out[0];
 model.lessons.forEach((s,i)=>{
  const all=[...s.statements.map(x=>[x,'statements']),...s.examples.map(x=>[x,'examples']),...s.warnings.map(x=>[x,'warnings'])]
   .sort((p,q)=>(order.get(slideKey(p[0]))??0)-(order.get(slideKey(q[0]))??0));
  const parts=new Map();let at=null;
  for(const [x,kind] of all){at=take(of,x)??at??1;if(!parts.has(at))parts.set(at,{statements:[],examples:[],warnings:[]});parts.get(at)[kind].push(x);}
  if(!parts.size)parts.set(of.get(slideKey(s.tasks[0]))?.[0]||1,{statements:[],examples:[],warnings:[]});
  const keys=[...parts.keys()];
  keys.forEach((n,k)=>at_(n).parts.push({i,first:k===0,last:k===keys.length-1,taskIndex:model.tasks.indexOf(s.tasks[0]),...parts.get(n)}));
 });
 return out;
}
