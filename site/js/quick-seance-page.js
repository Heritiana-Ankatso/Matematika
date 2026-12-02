// #quick (Séance rapide), loaded on demand: choose a class, a chapter and a length; the page shows at once a complete
// teacher note (objectives, timed plan, starters with answers, activity, lesson outline, class exercises with answers
// and a further question, errors to expect, exit ticket, homework with its correction), printable as a teacher note or
// as a student sheet, and savable as "Ma séance" for En classe. The note comes from quick-seance-model.js (pure);
// class and chapter are the shared ones of teacher-state.js. `noteHtml` and `studentHtml` are pure and tested.
import {liveCourses,isLiveHash} from './live-curriculum.js';
import {fetchJSON} from './data-loader.js';
import {courseName} from './launchpad-model.js';
import {chaptersFor} from './teacher-dashboard.js';
import {quickSeance,daySeed} from './quick-seance-model.js';
import {cleanSeance,seanceDuration,MIN_DURATION,MAX_DURATION,DURATIONS} from './seance-model.js';
import {html as M,starterHtml,sheetHtml} from './exercises/export.js';
import {typeset,printMarkup,stepSeed} from './exercises/ui-kit.js';

const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LEVEL=['','routine','standard','exigeant'];

// The teacher note as markup. `t` picks a [fr,en] pair, `lang` 0 or 1, `live(href)` says whether a link may be shown.
export function noteHtml(n,{t=p=>p[0],lang=0,live=()=>true}={}){
 if(!n)return '';
 const L=(fr,en)=>t([fr,en]),P=p=>p?(p[lang]??p[0]):'',Q=x=>Array.isArray(x)?P(x):x;
 const a=(href,text)=>href&&live(href)?`<a href="${E(href)}">${text}</a>`:text;
 let at=0;
 const rows=n.plan.map(p=>{const from=at;at+=p.minutes;return `<tr><td class="qs-time">${L(`${from} à ${at} min`,`${from} to ${at} min`)}</td><th scope="row">${a(p.href,E(P(p.label)))}</th><td>${p.what?E(P(p.what)):''}</td></tr>`;}).join('');
 const goals=n.goals[lang]?.length?n.goals[lang]:n.goals[0];
 const sec=(id,fr,en,body)=>`<section class="qs-sec" id="qs-${id}"><h2>${L(fr,en)}</h2>${body}</section>`;
 const none=(fr,en)=>`<p class="qs-none">${L(fr,en)}</p>`;
 const ans=(x,s)=>`<div class="sheet-answer"><strong>${L('Réponse :','Answer:')}</strong> ${x}${s?` <em>${s}</em>`:''}</div>`;
 const parts=ex=>`<ol class="sheet-parts">${ex.parts.map(p=>`<li><div>${M(p.q)}${p.level?` <small class="qs-level">(${LEVEL[p.level]||p.level})</small>`:''}</div>${ans(M(p.a),p.s?M(p.s):'')}</li>`).join('')}</ol>`;
 const act=n.activity;
 return `<article class="sheet-doc is-teacher qs-note" lang="fr"><header><h1>${L('Séance : ','Lesson: ')}${E(P(n.title))}</h1>
<p>${E(n.className)} · ${L('chapitre','chapter')} ${n.number} · ${n.duration} min</p>
<p class="sheet-fields">${L('Date','Date')} : <span></span> ${L('Groupe','Group')} : <span></span></p>
<p class="sheet-meta">${L('Fiche professeur','Teacher note')} · ${L('tirage','draw')} ${E(n.seed)}</p></header>
${sec('goals','Objectifs','Objectives',goals.length?`<dl class="qs-goals">${goals.map(f=>`<dt>${f.label}</dt><dd>${f.body}</dd>`).join('')}</dl>`:none('Ce chapitre n’a pas encore d’objectifs écrits.','This chapter has no written objectives yet.'))}
${sec('plan','Déroulé','Plan',`<table class="qs-plan"><thead><tr><th scope="col">${L('Temps','Time')}</th><th scope="col">${L('Phase','Phase')}</th><th scope="col">${L('Contenu','Content')}</th></tr></thead><tbody>${rows}</tbody></table><p class="qs-small">${L(`Durées proposées pour ${n.duration} min, à ajuster : ce sont des repères, pas une règle.`,`Suggested times for ${n.duration} min, to adjust: guides, not a rule.`)}</p>`)}
${sec('auto','Automatismes','Warm-up',n.starter?`<p class="qs-small">${n.starter.on==='prerequisites'?L('Sur les prérequis du chapitre.','On the chapter prerequisites.'):L('Sur le chapitre.','On the chapter.')} ${a('#automatismes/go',L('Projeter une série chronométrée','Project a timed series'))}</p><ol class="sheet-starter">${n.starter.doc.items.map(i=>`<li><div>${M(i.q)}</div>${ans(M(i.a),i.s?M(i.s):'')}</li>`).join('')}</ol>`:none('Pas de générateur pour ce chapitre.','No generator for this chapter.'))}
${sec('act','Activité','Activity',act?`<p><strong>${a(act.href,E(P(act.title)))}</strong>${act.mission?` : ${E(P(act.mission))}`:''}</p>${act.prompt?`<p>${E(P(act.prompt))}</p>`:''}${act.body?`<div>${P(act.body)}</div>`:''}<p class="qs-small">${L('Prédire, manipuler, conjecturer, puis justifier : l’expérience donne une piste, pas une preuve.','Predict, handle, conjecture, then justify: the experiment gives a lead, not a proof.')}</p>`:none('Pas d’activité liée à ce chapitre.','No activity linked to this chapter.'))}
${sec('cours','Cours','Lesson',n.outline.length?`<ol class="qs-outline">${n.outline.map(o=>`<li>${E(P(o))}</li>`).join('')}</ol><p class="qs-small">${a(`#chapter/${n.chapter}`,L('Le cours complet sur la page du chapitre','The full lesson on the chapter page'))}</p>`:`<p>${a(`#chapter/${n.chapter}`,L('Le cours sur la page du chapitre','The lesson on the chapter page'))}</p>`)}
${sec('ex','Exercices en classe','Class exercises',n.exercises?n.exercises.exercises.map(e=>`<section class="sheet-ex"><h3>${L('Exercice','Exercise')} ${e.n}</h3>${e.intro?`<p>${M(e.intro)}</p>`:''}${parts(e)}</section>`).join('')+(n.further?`<section class="sheet-ex"><h3>${L('Pour les plus rapides','For the fastest')}</h3><div>${M(n.further.q)}</div>${ans(M(n.further.a),n.further.s?M(n.further.s):'')}</section>`:''):none('Pas d’exercice généré pour ce chapitre.','No generated exercise for this chapter.'))}
${sec('err','Erreurs à prévoir','Errors to expect',n.errors.length?`<ul class="qs-errors">${n.errors.map(e=>`<li><strong>${a(e.href,E(P(e.title)))}</strong>${e.claim?`${L(' : ',': ')}<span class="qs-claim">${E(Q(e.claim))}</span>`:''}${e.repair?`${L(' ; juste : ','; right: ')}${E(Q(e.repair))}`:''}${e.why?`<br><span class="qs-small">${E(P(e.why))}</span>`:''}</li>`).join('')}</ul>`:none('Aucune erreur fréquente liée à ce chapitre pour le moment.','No common error linked to this chapter yet.'))}
${sec('bilan','Bilan','Wrap-up',`<h3>${L('Ticket de sortie','Exit ticket')}</h3>${n.exit?`<div>${n.exit.html?n.exit.q:M(n.exit.q)}</div>${ans(n.exit.html?n.exit.a:M(n.exit.a),n.exit.s?M(n.exit.s):'')}`:none('Pas de question de bilan pour ce chapitre.','No wrap-up question for this chapter.')}
<h3>${L('Travail à la maison','Homework')}</h3>${n.homework?`<p><strong>${a(n.homework.href,E(n.homework.title))}</strong>${n.homework.level?` <small class="qs-level">(${LEVEL[n.homework.level]})</small>`:''}${n.homework.minutes?` · ${n.homework.minutes} min`:''}</p>${n.homework.doc.exercises.map(e=>`${e.intro?`<p>${M(e.intro)}</p>`:''}${parts(e)}`).join('')}`:none('Pas d’exercice à donner pour ce chapitre.','No exercise to set for this chapter.')}`)}
</article>`;
}

// The student sheet: starters (to answer), class exercises and homework, without answers.
export function studentHtml(n){
 if(!n)return '';
 const sub=`${n.className} · ${n.title[0]}`;
 return [n.starter?starterHtml(n.starter.doc,{subtitle:sub}):'',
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
 let duration=seanceDuration(state.getSeance()),seed='',seedFor='',note=null,run=0;
 const ctx=()=>state.getClassroom();
 main.innerHTML=`<h1>${L('Séance rapide','Quick lesson')}</h1>
<p class="muted">${L('Une classe, un chapitre, une durée : la fiche professeur complète de la séance, prête à imprimer. Tout vient du site ; un autre tirage change les questions.','A class, a chapter, a length: the complete teacher note of the lesson, ready to print. Everything comes from the site; another draw changes the questions.')}</p>
<p id="qs-live" class="pp-live" role="status" aria-live="polite"></p>
<form class="pp-selects qs-form" id="qs-form"></form>
<div class="qs-actions" id="qs-actions"></div>
<div class="qs-paper" id="qs-paper" aria-live="polite"></div>`;
 const $=s=>main.querySelector(s);
 const announce=m=>{const x=$('#qs-live');if(x)x.textContent=m;};
 const drawForm=()=>{
  const {course,chapter}=ctx(),chapters=course?chaptersFor(course):[];
  $('#qs-form').innerHTML=`<label class="td-field"><span>${L('Classe','Class')}</span><select id="qs-class"><option value="">${L('Choisir une classe','Choose a class')}</option>${liveCourses.map(c=>`<option value="${E(c.id)}"${c.id===course?' selected':''}>${E(courseName(c.id))}</option>`).join('')}</select></label>
<label class="td-field"><span>${L('Chapitre','Chapter')}</span><select id="qs-chapter"${course?'':' disabled'}><option value="">${course?L('Choisir un chapitre','Choose a chapter'):L('Choisis d’abord une classe','Choose a class first')}</option>${chapters.map(c=>`<option value="${E(c.id)}"${c.id===chapter?' selected':''}>${String(c.number).padStart(2,'0')} · ${E(c.title[lang])}</option>`).join('')}</select></label>
<label class="td-field"><span>${L('Durée (min)','Length (min)')}</span><input id="qs-duration" type="number" min="${MIN_DURATION}" max="${MAX_DURATION}" step="1" inputmode="numeric" list="qs-durations" value="${duration}"><datalist id="qs-durations">${DURATIONS.map(m=>`<option value="${m}"></option>`).join('')}</datalist></label>
<label class="td-field"><span>${L('Tirage','Draw')}</span><input id="qs-seed" type="text" autocomplete="off" spellcheck="false" value="${E(seed)}"${chapter?'':' disabled'}></label>`;
 };
 const drawActions=()=>{
  const has=!!note,full=state.getSeance().blocks.length>0;
  $('#qs-actions').innerHTML=has?`<button type="button" class="btn btn-primary" data-qs="print-teacher">${L('Imprimer la fiche professeur','Print the teacher note')}</button>
<button type="button" class="btn btn-secondary" data-qs="print-student">${L('Imprimer la fiche élève','Print the student sheet')}</button>
<button type="button" class="btn btn-secondary" data-qs="redraw">${L('Autre tirage','Another draw')}</button>
<button type="button" class="btn btn-secondary" data-qs="save">${full?L('Remplacer Ma séance','Replace My séance'):L('Enregistrer comme Ma séance','Save as My séance')}</button>
<a class="btn-quiet" href="#teacher" data-qs="launch">${L('Lancer en classe','Start in class')}</a>`:'';
 };
 const draw=async()=>{
  const {course,chapter}=ctx(),my=++run,paper=$('#qs-paper');
  if(chapter&&seedFor!==chapter){seed=daySeed(chapter);seedFor=chapter;const s=$('#qs-seed');if(s)s.value=seed;}
  if(!course||!chapter){note=null;drawActions();paper.innerHTML=`<p class="muted">${course?L('Choisis un chapitre pour obtenir la fiche.','Choose a chapter to get the note.'):L('Choisis une classe puis un chapitre pour obtenir la fiche.','Choose a class, then a chapter, to get the note.')}</p>`;return;}
  paper.innerHTML=`<p role="status">${L('Préparation de la fiche…','Preparing the note…')}</p>`;
  const deck=await getDeck(chapter);
  if(isGone()||my!==run)return;
  note=quickSeance({course,chapter,duration,seed,deck,decks});
  drawActions();
  if(!note){paper.innerHTML=`<p class="muted">${L('Ce chapitre n’appartient pas à cette classe.','This chapter does not belong to this class.')}</p>`;return;}
  paper.innerHTML=noteHtml(note,{t,lang,live:h=>!h.startsWith('#')||isLiveHash(h)});
  typeset(paper);
 };
 const click=e=>{
  const b=e.target.closest('[data-qs]');if(!b||!note)return;
  const act=b.dataset.qs;
  if(act==='print-teacher')printMarkup(noteHtml(note,{t,lang,live:()=>false}));
  else if(act==='print-student')printMarkup(studentHtml(note));
  else if(act==='redraw'){seed=stepSeed(seed,1);$('#qs-seed').value=seed;draw().then(()=>{announce(`${L('Nouveau tirage','New draw')} : ${seed}`);$('[data-qs="redraw"]')?.focus();});}
  else if(act==='launch'){try{state.setMode('classe');}catch{}}
  else if(act==='save'){
   if(state.getSeance().blocks.length&&!b.dataset.armed){
    b.dataset.armed='1';b.textContent=L('Vraiment remplacer ?','Really replace?');announce(L('Ma séance contient déjà des blocs. Appuie encore pour la remplacer.','My séance already has blocks. Press again to replace it.'));
    setTimeout(()=>{if(b.isConnected&&b.dataset.armed){delete b.dataset.armed;b.textContent=L('Remplacer Ma séance','Replace My séance');}},4000);return;
   }
   state.setSeance(cleanSeance(note.seance));drawActions();announce(`${L('Enregistré comme Ma séance','Saved as My séance')} : ${note.seance.blocks.length} ${L('blocs','blocks')}`);$('[data-qs="save"]')?.focus();
  }
 };
 const change=e=>{
  const el=e.target;
  if(el.id==='qs-class'){state.setClassroom({course:el.value});drawForm();draw();$('#qs-class')?.focus();}
  else if(el.id==='qs-chapter'){state.setChapter(el.value);drawForm();draw();$('#qs-chapter')?.focus();}
  else if(el.id==='qs-duration'){const v=Math.round(Number(el.value));duration=Number.isFinite(v)&&el.value!==''?Math.min(MAX_DURATION,Math.max(MIN_DURATION,v)):55;el.value=duration;draw();}
  else if(el.id==='qs-seed'){seed=el.value.trim()||daySeed(ctx().chapter);el.value=seed;draw();}
 };
 const submit=e=>e.preventDefault();
 main.addEventListener('click',click);main.addEventListener('change',change);main.addEventListener('submit',submit);
 drawForm();await draw();
 return ()=>{run++;main.removeEventListener('click',click);main.removeEventListener('change',change);main.removeEventListener('submit',submit);};
}
