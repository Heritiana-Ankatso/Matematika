// #quick (Séance rapide), loaded on demand. A chapter is a sequence of several séances: the page proposes the split
// (number of séances from the deck's time budget or its content, changeable), and shows the complete teacher note of the
// chosen séance (place in the sequence, objectives, timed plan, starters, correction of the previous homework, activity,
// this séance's part of the lesson, exercises with answers, errors, exit ticket, homework). Print the note, the student
// sheet or the whole sequence; another draw; save the séance as Ma séance. The note comes from quick-seance-model.js
// (pure); class and chapter are the shared ones of teacher-state.js; the number of séances, the current séance and the
// draw are remembered per chapter in the teacher tools (key `quick`), with the length of a séance: the Cours tab of the
// chapter page reads count and length there, so it shows the same séances. `noteHtml` and `studentHtml` are pure and tested.
import {liveCourses,isLiveHash} from './live-curriculum.js';
import {fetchJSON} from './data-loader.js';
import {courseName} from './launchpad-model.js';
import {chaptersFor} from './teacher-dashboard.js';
import {quickSeance,defaultSeed,KIND_LABEL,lessonLine,MAX_SEANCES} from './quick-seance-model.js';
import {cleanSeance,seanceDuration,MIN_DURATION,MAX_DURATION,DURATIONS,DEFAULT_DURATION} from './seance-model.js';
import {html as M,starterHtml,sheetHtml} from './exercises/export.js';
import {typeset,printMarkup,stepSeed} from './exercises/ui-kit.js';

const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LEVEL=['','routine','standard','exigeant'];
const MAX_REMEMBERED=40;
const hours=m=>Math.round(m/6)/10;

// The teacher note of one séance as markup. `t` picks a [fr,en] pair, `lang` 0 or 1, `live(href)` says whether a link may
// be shown (print passes ()=>false). Deck texts are the deck's own HTML; generated texts go through export.js `html`.
export function noteHtml(n,{t=p=>p[0],lang=0,live=()=>true}={}){
 if(!n)return '';
 const L=(fr,en)=>t([fr,en]),P=p=>p?(p[lang]??p[0]):'',Q=x=>Array.isArray(x)?P(x):x;
 const a=(href,text)=>href&&live(href)?`<a href="${E(href)}">${text}</a>`:text;
 const sec=(id,fr,en,body)=>`<section class="qs-sec" id="qs-${id}"><h2>${L(fr,en)}</h2>${body}</section>`;
 const none=(fr,en)=>`<p class="qs-none">${L(fr,en)}</p>`;
 const ans=(x,s)=>`<div class="sheet-answer"><strong>${L('Réponse :','Answer:')}</strong> ${x}${s?` <em>${s}</em>`:''}</div>`;
 const lvl=l=>l?` <small class="qs-level">(${LEVEL[l]||l})</small>`:'';
 const parts=ex=>`<ol class="sheet-parts">${ex.parts.map(p=>`<li><div>${M(p.q)}${lvl(p.level)}</div>${ans(M(p.a),p.s?M(p.s):'')}</li>`).join('')}</ol>`;
 const deckTask=x=>`<div>${P(x.q)}</div>${x.a&&P(x.a)?ans(P(x.a)):''}`;
 const lessonLink=`#chapter/${n.chapter}`,seq=n.sequence;
 let at=0;
 const rows=n.plan.map(p=>{const from=at;at+=p.minutes;return `<tr><td class="qs-time">${L(`${from} à ${at} min`,`${from} to ${at} min`)}</td><th scope="row">${a(p.href,E(P(p.label)))}</th><td>${p.what?E(P(p.what)):''}</td></tr>`;}).join('');
 const goals=n.goals[lang]?.length?n.goals[lang]:n.goals[0];
 const est=seq.estimate,estText=est.from==='deck'?L(`le diaporama du chapitre prévoit ${hours(est.minutes)} h`,`the chapter deck plans ${hours(est.minutes)} h`)
  :est.from==='content'?L(`estimation d’après le contenu du chapitre : environ ${hours(est.minutes)} h`,`estimate from the chapter content: about ${hours(est.minutes)} h`):L('pas de diaporama pour ce chapitre','no deck for this chapter');
 const what=s=>s.lessons.length?s.lessons.map(l=>E(lessonLine(l,lang))).join(' ; ')
  :s.part?E(L(`Cours, partie ${s.part[0]} sur ${s.part[1]}`,`Lesson, part ${s.part[0]} of ${s.part[1]}`))
  :s.kind==='practice'?L('Exercices sur tout ce qui a été vu','Exercises on everything seen'):s.kind==='synthesis'?L('Bilan du chapitre, erreurs à retravailler, préparation de l’évaluation','Chapter check, errors to rework, preparing the test'):'';
 const overview=`<table class="qs-plan qs-seq"><thead><tr><th scope="col">${L('Séance','Séance')}</th><th scope="col">${L('Rôle','Role')}</th><th scope="col">${L('Contenu','Content')}</th></tr></thead><tbody>${seq.seances.map(s=>`<tr${s.n===n.index?' class="is-current"':''}><td>${s.n}${s.n===n.index?` <span class="qs-small">(${L('celle-ci','this one')})</span>`:''}</td><td>${E(P(KIND_LABEL[s.kind]))}</td><td>${what(s)}</td></tr>`).join('')}</tbody></table>
<p class="qs-small">${L(`Découpage proposé : ${seq.proposed} séance${seq.proposed>1?'s':''} de ${n.duration} min (${estText})${n.count===seq.proposed?', à ajuster selon la classe':`, ici ${n.count} séances choisies par le professeur`}.`,`Proposed split: ${seq.proposed} séance${seq.proposed>1?'s':''} of ${n.duration} min (${estText})${n.count===seq.proposed?', to adjust to the class':`, here ${n.count} séances chosen by the teacher`}.`)}</p>`;
 const act=n.activity;
 const cours=(n.content.length||n.examples.length||n.warnings.length)?`${n.content.map(c=>`<div class="qs-statement"><h3>${E(P(c.title))}${c.kind==='proof'?` <small class="qs-level">(${L('démonstration','proof')})</small>`:c.kind==='method'?` <small class="qs-level">(${L('méthode','method')})</small>`:''}</h3><div>${P(c.body)}</div></div>`).join('')}
${n.examples.length?`<h3>${L('Exemples','Examples')}</h3><ol class="qs-outline">${n.examples.map(x=>`<li><div>${P(x.body)}</div>${x.answer&&P(x.answer)?`<div class="sheet-answer">${P(x.answer)}</div>`:''}</li>`).join('')}</ol>`:''}
${n.warnings.length?`<h3>${L('Points de vigilance','Watch out for')}</h3><ul class="qs-outline">${n.warnings.map(w=>`<li>${P(w.body)}</li>`).join('')}</ul>`:''}
<p class="qs-small">${a(lessonLink,L('Le cours complet sur la page du chapitre','The full lesson on the chapter page'))}</p>`
  :n.kind==='practice'||n.kind==='synthesis'?`<p>${L('Pas de nouveau cours : reprise de ce qui a été vu.','No new lesson: going over what has been seen.')} ${a(lessonLink,L('Le cours sur la page du chapitre','The lesson on the chapter page'))}</p>`
  :`<p>${n.part?E(L(`Partie ${n.part[0]} sur ${n.part[1]} du cours. `,`Part ${n.part[0]} of ${n.part[1]} of the lesson. `)):''}${a(lessonLink,L('Le cours sur la page du chapitre','The lesson on the chapter page'))}</p>`;
 const exercises=(n.tasks.length?`<h3>${L('Exercices du cours','Lesson exercises')}</h3><ol class="qs-outline">${n.tasks.map(x=>`<li>${deckTask(x)}</li>`).join('')}</ol>`:'')
  +(n.exercises?n.exercises.exercises.map(e=>`<section class="sheet-ex"><h3>${L('Entraînement','Practice')} ${e.n}</h3>${e.intro?`<p>${M(e.intro)}</p>`:''}${parts(e)}</section>`).join(''):'')
  +(n.further?`<section class="sheet-ex"><h3>${L('Pour les plus rapides','For the fastest')}</h3><div>${M(n.further.q)}</div>${ans(M(n.further.a),n.further.s?M(n.further.s):'')}</section>`:'');
 const hw=n.homework;
 return `<article class="sheet-doc is-teacher qs-note" lang="fr"><header><h1>${L(`Séance ${n.index} sur ${n.count} : `,`Séance ${n.index} of ${n.count}: `)}${E(P(n.title))}</h1>
<p>${E(n.className)} · ${L('chapitre','chapter')} ${n.number} · ${E(P(KIND_LABEL[n.kind]))} · ${n.duration} min</p>
<p class="sheet-fields">${L('Date','Date')} : <span></span> ${L('Groupe','Group')} : <span></span></p>
<p class="sheet-meta">${L('Fiche professeur','Teacher note')} · ${L('tirage','draw')} ${E(n.seed)}</p></header>
${n.count>1?sec('seq','Place dans la séquence','Place in the sequence',overview):''}
${goals.length?sec('goals','Objectifs','Objectives',`<dl class="qs-goals">${goals.map(f=>`<dt>${f.label}</dt><dd>${f.body}</dd>`).join('')}</dl>`):''}
${sec('plan','Déroulé','Plan',`<table class="qs-plan"><thead><tr><th scope="col">${L('Temps','Time')}</th><th scope="col">${L('Phase','Phase')}</th><th scope="col">${L('Contenu','Content')}</th></tr></thead><tbody>${rows}</tbody></table><p class="qs-small">${L(`Durées proposées pour ${n.duration} min, à ajuster : ce sont des repères, pas une règle.`,`Suggested times for ${n.duration} min, to adjust: guides, not a rule.`)}</p>`)}
${sec('auto','Automatismes','Warm-up',(n.starter?`<p class="qs-small">${n.starter.on==='prerequisites'?L('Sur les prérequis du chapitre.','On the chapter prerequisites.'):L('Sur le chapitre.','On the chapter.')} ${a('#automatismes/go',L('Projeter une série chronométrée','Project a timed series'))}</p><ol class="sheet-starter">${n.starter.doc.items.map(i=>`<li><div>${M(i.q)}</div>${ans(M(i.a),i.s?M(i.s):'')}</li>`).join('')}</ol>`:none('Pas de générateur pour ce chapitre.','No generator for this chapter.'))+(n.diagnostic?`<h3>${L('Diagnostic du diaporama','Deck diagnostic')}</h3>${deckTask(n.diagnostic)}`:''))}
${n.correction?sec('corr','Correction','Correction',`<p><strong>${a(n.correction.href,E(n.correction.title))}</strong> <span class="qs-small">(${L(`donné à la séance ${n.correction.n}`,`set in séance ${n.correction.n}`)})</span></p>${n.correction.doc.exercises.map(e=>`${e.intro?`<p>${M(e.intro)}</p>`:''}${parts(e)}`).join('')}`):''}
${act?sec('act','Activité','Activity',`<p><strong>${a(act.href,E(P(act.title)))}</strong>${act.mission?` : ${E(P(act.mission))}`:''}</p>${act.prompt?`<p>${E(P(act.prompt))}</p>`:''}${act.body?`<div>${P(act.body)}</div>`:''}<p class="qs-small">${L('Prédire, manipuler, conjecturer, puis justifier : l’expérience donne une piste, pas une preuve.','Predict, handle, conjecture, then justify: the experiment gives a lead, not a proof.')}</p>`):''}
${sec('cours','Cours','Lesson',cours)}
${sec('ex','Exercices','Exercises',exercises||none('Pas d’exercice pour cette séance.','No exercise for this séance.'))}
${n.errors.length?sec('err','Erreurs à retravailler','Errors to rework',`<ul class="qs-errors">${n.errors.map(e=>`<li><strong>${a(e.href,E(P(e.title)))}</strong>${e.claim?`${L(' : ',': ')}<span class="qs-claim">${E(Q(e.claim))}</span>`:''}${e.repair?`${L(' ; juste : ','; right: ')}${E(Q(e.repair))}`:''}${e.why?`<br><span class="qs-small">${E(P(e.why))}</span>`:''}</li>`).join('')}</ul>`):''}
${sec('bilan','Bilan','Wrap-up',`<h3>${n.exit?.kind==='deck'?L('Bilan du chapitre','Chapter check'):L('Ticket de sortie','Exit ticket')}</h3>${n.exit?`<div>${n.exit.html?P(n.exit.q):M(n.exit.q)}</div>${ans(n.exit.html?P(n.exit.a):M(n.exit.a),n.exit.s?M(n.exit.s):'')}`:none('Pas de question de bilan pour cette séance.','No wrap-up question for this séance.')}
<h3>${L('Travail à la maison','Homework')}</h3>${hw?`<p><strong>${a(hw.href,E(hw.title))}</strong>${lvl(hw.level)}${hw.minutes?` · ${hw.minutes} min`:''}${n.index<n.count?` <span class="qs-small">(${L(`corrigé à la séance ${n.index+1}`,`corrected in séance ${n.index+1}`)})</span>`:''}</p>${hw.doc.exercises.map(e=>`${e.intro?`<p>${M(e.intro)}</p>`:''}${parts(e)}`).join('')}`:none('Pas d’exercice à donner pour ce chapitre.','No exercise to set for this chapter.')}
${n.kind==='synthesis'?`<p class="qs-small">${a('#sheets',L('Préparer une interrogation ou un devoir sur le chapitre','Prepare a quiz or a test on the chapter'))}</p>`:''}`)}
</article>`;
}

// The student sheet of a séance: starters (to answer), the deck's lesson exercises, practice and homework, without answers.
export function studentHtml(n){
 if(!n)return '';
 const sub=`${n.className} · ${n.title[0]} · séance ${n.index} sur ${n.count}`;
 const tasks=n.tasks.length?`<article class="sheet-doc"><header><h1>Exercices du cours</h1><p>${E(sub)}</p></header><ol class="sheet-parts">${n.tasks.map(x=>`<li><div>${x.q[0]}</div></li>`).join('')}</ol></article>`:'';
 return [n.starter?starterHtml(n.starter.doc,{subtitle:sub}):'',tasks,
  n.exercises?sheetHtml(n.exercises,{title:'Exercices',subtitle:sub}):'',
  n.homework?sheetHtml(n.homework.doc,{title:'Travail à la maison',subtitle:sub}):''].filter(Boolean).join('<div class="qs-break"></div>');
}

export async function mountQuickSeance(main,{t,state,isGone=()=>false,decks,loadDeck}={}){
 if(isGone())return ()=>{};
 const L=(fr,en)=>t([fr,en]),lang=t(['fr','en'])==='en'?1:0;
 if(decks===undefined)decks=await fetchJSON('./slides/data/index.json').catch(()=>null);
 if(isGone())return ()=>{};
 decks=decks||null;
 const deckCache=new Map();
 loadDeck=loadDeck||(id=>decks?.some(d=>d.id===id)?fetchJSON(`./slides/data/${encodeURIComponent(id)}.json`).catch(()=>null):Promise.resolve(null));
 const getDeck=async id=>{if(!deckCache.has(id))deckCache.set(id,await loadDeck(id));return deckCache.get(id);};
 // remembered per chapter: {count (0 = the proposal), index, seed}; the oldest chapters are dropped beyond MAX_REMEMBERED
 const memo=ch=>{const m=state.getTools().quick?.[ch];return m&&typeof m==='object'?m:{};};
 const remember=(ch,patch)=>{
  const all={...(state.getTools().quick||{})};delete all[ch];all[ch]={...memo(ch),...patch};
  const keys=Object.keys(all);for(const k of keys.slice(0,Math.max(0,keys.length-MAX_REMEMBERED)))delete all[k];
  state.setTools({quick:all});
 };
 let baseDuration=seanceDuration(state.getSeance()),note=null,deck=null,run=0;
 const ctx=()=>state.getClassroom();
 const current=()=>{const {chapter}=ctx(),m=memo(chapter);return {count:Number(m.count)||0,index:Number(m.index)||1,duration:Number(m.duration)||baseDuration,seed:typeof m.seed==='string'&&m.seed?m.seed:defaultSeed(chapter)};};
 main.innerHTML=`<h1>${L('Séance rapide','Quick lesson')}</h1>
<p class="muted">${L('Un chapitre se fait en plusieurs séances. Choisis la classe, le chapitre et la durée d’une séance : le site propose un découpage, que tu peux changer, et donne la fiche professeur complète de chaque séance, prête à imprimer.','A chapter takes several séances. Choose the class, the chapter and the length of a séance: the site proposes a split, which you can change, and gives the complete teacher note of each séance, ready to print.')}</p>
<p id="qs-live" class="pp-live" role="status" aria-live="polite"></p>
<form class="pp-selects qs-form" id="qs-form"></form>
<div id="qs-steps"></div>
<div class="qs-actions" id="qs-actions"></div>
<div class="qs-paper" id="qs-paper" aria-live="polite"></div>`;
 const $=s=>main.querySelector(s);
 const announce=m=>{const x=$('#qs-live');if(x)x.textContent=m;};
 const drawForm=()=>{
  const {course,chapter}=ctx(),chapters=course?chaptersFor(course):[],c=chapter?current():null;
  $('#qs-form').innerHTML=`<label class="td-field"><span>${L('Classe','Class')}</span><select id="qs-class"><option value="">${L('Choisir une classe','Choose a class')}</option>${liveCourses.map(x=>`<option value="${E(x.id)}"${x.id===course?' selected':''}>${E(courseName(x.id))}</option>`).join('')}</select></label>
<label class="td-field"><span>${L('Chapitre','Chapter')}</span><select id="qs-chapter"${course?'':' disabled'}><option value="">${course?L('Choisir un chapitre','Choose a chapter'):L('Choisis d’abord une classe','Choose a class first')}</option>${chapters.map(x=>`<option value="${E(x.id)}"${x.id===chapter?' selected':''}>${String(x.number).padStart(2,'0')} · ${E(x.title[lang])}</option>`).join('')}</select></label>
<label class="td-field"><span>${L('Durée d’une séance (min)','Length of a séance (min)')}</span><input id="qs-duration" type="number" min="${MIN_DURATION}" max="${MAX_DURATION}" step="1" inputmode="numeric" list="qs-durations" value="${c?c.duration:baseDuration}"><datalist id="qs-durations">${DURATIONS.map(m=>`<option value="${m}"></option>`).join('')}</datalist></label>
<label class="td-field"><span>${L('Nombre de séances','Number of séances')}${note?` <small class="muted">(${L(`proposé : ${note.sequence.proposed}`,`proposed: ${note.sequence.proposed}`)})</small>`:''}</span><input id="qs-count" type="number" min="1" max="${MAX_SEANCES}" step="1" inputmode="numeric" value="${note?note.count:''}"${note?'':' disabled'}></label>
<label class="td-field"><span>${L('Tirage','Draw')}</span><input id="qs-seed" type="text" autocomplete="off" spellcheck="false" value="${E(c?c.seed:'')}"${chapter?'':' disabled'}></label>`;
 };
 const drawSteps=()=>{
  const box=$('#qs-steps');
  if(!note){box.innerHTML='';return;}
  box.innerHTML=`<nav class="qs-seances" aria-label="${E(L('Séances de la séquence','Séances of the sequence'))}"><ol>${note.sequence.seances.map(s=>`<li><button type="button" class="qs-seance${s.n===note.index?' is-current':''}" data-qs-go="${s.n}"${s.n===note.index?' aria-current="step"':''}><span class="qs-seance-n">${s.n}</span><span class="qs-seance-text"><b>${E(t(KIND_LABEL[s.kind]))}</b>${s.lessons.length?`<small>${E(s.lessons.map(l=>lessonLine(l,lang)).join(' ; '))}</small>`:''}</span></button></li>`).join('')}</ol></nav>`;
  typeset(box);
 };
 const drawActions=()=>{
  const full=state.getSeance().blocks.length>0;
  $('#qs-actions').innerHTML=note?`<button type="button" class="btn btn-secondary" data-qs="prev"${note.index>1?'':' disabled'}>${L('Séance précédente','Previous séance')}</button>
<button type="button" class="btn btn-secondary" data-qs="next"${note.index<note.count?'':' disabled'}>${L('Séance suivante','Next séance')}</button>
<button type="button" class="btn btn-primary" data-qs="print-teacher">${L('Imprimer la fiche professeur','Print the teacher note')}</button>
<button type="button" class="btn btn-secondary" data-qs="print-student">${L('Imprimer la fiche élève','Print the student sheet')}</button>
<button type="button" class="btn btn-secondary" data-qs="print-all">${L('Imprimer toute la séquence','Print the whole sequence')}</button>
<button type="button" class="btn btn-secondary" data-qs="redraw">${L('Autre tirage','Another draw')}</button>
<button type="button" class="btn btn-secondary" data-qs="save">${full?L('Remplacer Ma séance','Replace My séance'):L('Enregistrer comme Ma séance','Save as My séance')}</button>
<a class="btn-quiet" href="#teacher" data-qs="launch">${L('Lancer en classe','Start in class')}</a>`:'';
 };
 const build=index=>{const {course,chapter}=ctx(),c=current();return quickSeance({course,chapter,duration:c.duration,seed:c.seed,deck,decks,count:c.count||undefined,index:index??c.index});};
 const draw=async()=>{
  const {course,chapter}=ctx(),my=++run,paper=$('#qs-paper'),focus=main.ownerDocument.activeElement?.id;
  if(!course||!chapter){note=null;drawForm();drawSteps();drawActions();if(focus)$('#'+focus)?.focus();paper.innerHTML=`<p class="muted">${course?L('Choisis un chapitre pour obtenir la séquence et ses fiches.','Choose a chapter to get the sequence and its notes.'):L('Choisis une classe puis un chapitre pour obtenir la séquence et ses fiches.','Choose a class, then a chapter, to get the sequence and its notes.')}</p>`;return;}
  paper.innerHTML=`<p role="status">${L('Préparation de la fiche…','Preparing the note…')}</p>`;
  deck=await getDeck(chapter);
  if(isGone()||my!==run)return;
  note=build();
  drawForm();drawSteps();drawActions();
  if(focus)$('#'+focus)?.focus();
  if(!note){paper.innerHTML=`<p class="muted">${L('Ce chapitre n’appartient pas à cette classe.','This chapter does not belong to this class.')}</p>`;return;}
  paper.innerHTML=noteHtml(note,{t,lang,live:h=>!h.startsWith('#')||isLiveHash(h)});
  typeset(paper);
 };
 const said=()=>`${L('Séance','Séance')} ${note.index} ${L('sur','of')} ${note.count} : ${t(KIND_LABEL[note.kind])}`;
 const go=async k=>{remember(ctx().chapter,{index:k});await draw();if(note)announce(said());};
 const click=async e=>{
  const g=e.target.closest('[data-qs-go]');
  if(g&&note){const k=g.dataset.qsGo;await go(Number(k));$(`[data-qs-go="${k}"]`)?.focus();return;}
  const b=e.target.closest('[data-qs]');if(!b||!note)return;
  const act=b.dataset.qs,live=()=>false;
  if(act==='prev'||act==='next'){
   await go(note.index+(act==='prev'?-1:1));
   const same=$(`[data-qs="${act}"]`);(same&&!same.disabled?same:$(`[data-qs="${act==='prev'?'next':'prev'}"]`))?.focus();
  }
  else if(act==='print-teacher')printMarkup(noteHtml(note,{t,lang,live}));
  else if(act==='print-student')printMarkup(studentHtml(note));
  else if(act==='print-all')printMarkup(note.sequence.seances.map(s=>noteHtml(build(s.n),{t,lang,live})).join('<div class="qs-break"></div>'));
  else if(act==='redraw'){const seed=stepSeed(current().seed,1);remember(ctx().chapter,{seed});await draw();announce(`${L('Nouveau tirage','New draw')} : ${seed}`);$('[data-qs="redraw"]')?.focus();}
  else if(act==='launch'){try{state.setMode('classe');}catch{}}
  else if(act==='save'){
   if(state.getSeance().blocks.length&&!b.dataset.armed){
    b.dataset.armed='1';b.textContent=L('Vraiment remplacer ?','Really replace?');announce(L('Ma séance contient déjà des blocs. Appuie encore pour la remplacer.','My séance already has blocks. Press again to replace it.'));
    setTimeout(()=>{if(b.isConnected&&b.dataset.armed){delete b.dataset.armed;b.textContent=L('Remplacer Ma séance','Replace My séance');}},4000);return;
   }
   state.setSeance(cleanSeance(note.seance));drawActions();announce(`${L('Enregistré comme Ma séance','Saved as My séance')} : ${L('séance','séance')} ${note.index} ${L('sur','of')} ${note.count}, ${note.seance.blocks.length} ${L('blocs','blocks')}`);$('[data-qs="save"]')?.focus();
  }
 };
 const change=async e=>{
  const el=e.target,{chapter}=ctx();
  if(el.id==='qs-class'){state.setClassroom({course:el.value});await draw();}
  else if(el.id==='qs-chapter'){state.setChapter(el.value);await draw();if(note)announce(`${note.count} ${L('séances proposées','séances proposed')}. ${said()}`);}
  else if(el.id==='qs-duration'){
   const v=Math.round(Number(el.value)),duration=Number.isFinite(v)&&el.value!==''?Math.min(MAX_DURATION,Math.max(MIN_DURATION,v)):DEFAULT_DURATION;
   if(chapter)remember(chapter,{duration,count:0,index:1});else baseDuration=duration;   // another length gives another split: back to the proposal
   await draw();if(note)announce(`${note.count} ${L('séances de','séances of')} ${note.duration} min`);
  }
  else if(el.id==='qs-count'){
   const v=Math.round(Number(el.value)),count=Number.isFinite(v)&&el.value!==''?Math.min(MAX_SEANCES,Math.max(1,v)):0;
   remember(chapter,{count,index:Math.min(current().index,count||MAX_SEANCES)});await draw();if(note)announce(`${note.count} ${L('séances','séances')}. ${said()}`);
  }
  else if(el.id==='qs-seed'){remember(chapter,{seed:el.value.trim()||defaultSeed(chapter)});await draw();}
 };
 const submit=e=>e.preventDefault();
 main.addEventListener('click',click);main.addEventListener('change',change);main.addEventListener('submit',submit);
 drawForm();await draw();
 return ()=>{run++;main.removeEventListener('click',click);main.removeEventListener('change',change);main.removeEventListener('submit',submit);};
}
