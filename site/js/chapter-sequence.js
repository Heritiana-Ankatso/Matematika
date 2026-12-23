import {editionFor} from './resource-editions.js';
import {assetHref} from "./data-loader.js";
import {courses} from "./catalogue-data.js";
import { sequenceModel, goalFields } from './sequence-model.js';
import { resolveLine } from './lab/lines.js';
import { LAB_LINES as labs } from './catalogue-lines.js';
import { errorsFor } from './errors-model.js';
import { typeset } from './mathjax.js';
import { chapterPrerequisites, beforeLabel } from './prerequisite-paths.js';
import { MADA_CHAPTERS } from './exercises/bank-mada-index.js';
import { chapterSplit, lessonBySeance, KIND_LABEL } from './sequence-split.js';
import { getTools } from './teacher-state.js';
import { workshopsFor, workshopHosts, lazyWorkshop } from './interactives/registry.js';
const P=(fr,en)=>[fr,en], E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Four destinations, none compulsory. The six stage names of the first design stay valid as aliases (old links, tests).
// « Avant de commencer » (diagnostic check and reactivation of prerequisites, prerequisite-start.js) is shown only for a
// chapter whose prerequisites are declared (content/data/prerequisites.json).
const tabs=[['demarrer',null],['cours',P('Cours','Lesson')],['manipuler',P('Manipuler','Explore')],['exercices',P('Exercices','Exercises')],['documents',P('Documents','Documents')]];
const aliases={prepare:'cours',understand:'cours',experiment:'manipuler',practice:'exercices',review:'exercices'};
// The tabs a chapter shows, in order: the one source for the page and the browser tests.
export const chapterTabs=id=>tabs.filter(([k])=>k!=='demarrer'||chapterPrerequisites(id).length).map(([k])=>k);
export const chapterTab=k=>tabs.some(([id])=>id===k)?k:(aliases[k]||'cours');
const kinds={chapter:P('Livret élève','Student booklet'),teacher:P('Corrigés et guide professeur','Solutions and teacher guide'),fluency:P('Automatismes','Fluency'),'fluency-solutions':P('Corrigés des automatismes','Fluency solutions')};
const courseNames={seconde:'Seconde',premiere:'Première spécialité',terminale:'Terminale spécialité',expertes:'Mathématiques expertes',stmg:'Terminale STMG'};
export function chapterSequencePage(c,tab,t,chapters){frenchOnly=courses.find(x=>x.id===c.course)?.curriculum==='mg';
 tab=chapterTab(tab);
 const prev=chapters.find(x=>x.course===c.course&&x.number===c.number-1),next=chapters.find(x=>x.course===c.course&&x.number===c.number+1);
 return `<main id="main" tabindex="-1" class="page chapter-page sequence-page"><div class="chapter-heading"><nav class="breadcrumb" aria-label="${t(P('Fil d’Ariane','Breadcrumb'))}"><a href="#resources/${c.course}" title="${t(P('Tous les chapitres','All chapters'))}">${E(t(courses.find(x=>x.id===c.course)?.title||[c.course,c.course]))}</a> <span aria-hidden="true">›</span> <span aria-current="page">${t(P('Chapitre','Chapter'))} ${c.number}</span></nav><h1>${E(t(c.title))}</h1></div><nav class="chapter-tabs" aria-label="${t(P('Sections du chapitre','Chapter sections'))}"><ul>${tabs.filter(([k])=>chapterTabs(c.id).includes(k)).map(([k,label])=>`<li><a href="#chapter/${c.id}/${k}" ${k===tab?'aria-current="page"':''}>${E(t(label||beforeLabel(c.course)))}</a></li>`).join('')}</ul>${hasDeck(c)?`<a class="chapter-slides" href="${E(assetHref("./slides/player.html"))}&amp;deck=${c.id}">${t(P('Présenter et manipuler','Present and explore'))} ↗</a>`:''}</nav><section class="sequence-content" id="chapter-sequence" data-step="${tab}" aria-busy="true">${tab==='documents'?chapterDocuments(c,t(P('fr','en'))==='en'?1:0):`<p role="status">${t(P('Chargement du chapitre…','Loading chapter…'))}</p>`}</section><nav class="chapter-next" aria-label="${t(P('Ordre des chapitres','Chapter order'))}">${prev?`<a href="#chapter/${prev.id}">← ${E(t(prev.title))}</a>`:'<span></span>'}${next?`<a href="#chapter/${next.id}">${E(t(next.title))} →</a>`:''}</nav></main>`;
}
// Common errors that concern this chapter (reverse of the `links` of the error collection), shown in Cours and Exercices.
function errorBlock(c,L){
 const list=errorsFor('#chapter/'+c.id);if(!list.length)return '';
 return `<aside class="chapter-errors" aria-labelledby="chapter-errors-title"><h3 id="chapter-errors-title">${P('Erreurs fréquentes sur ce chapitre','Common errors in this chapter')[L]}</h3><p class="muted">${P('Teste chaque affirmation fausse, trouve un contre-exemple, puis répare-la.','Test each false statement, find a counterexample, then repair it.')[L]}</p><ul>${list.map(e=>`<li><a href="#errors/${e.id}">${E(e.title[L])}</a>${e.claim?` <span class="chapter-errors-claim">${E(Array.isArray(e.claim)?e.claim[L]:e.claim)}</span>`:''}</li>`).join('')}</ul></aside>`;
}
// One MathJax loader for the whole site (mathjax.js): two loaders loaded it twice on back-to-back pages.
const math=(root)=>typeset(root);
// The edition of the interface language. A missing edition is reported, never replaced (owner rule), except in a curriculum
// that is French only by the language rule (Malagasy): its French edition is the only one, named as such.
let frenchOnly=false;
// Every chapter has a slide deck (the Malagasy ones are built from the owner's books, content/tex/mada/).
const hasDeck=()=>true;
function fileLink(f,L,label,page=1){if(!f)return '';const own=editionFor(f,L?'en':'fr'),other=own||!frenchOnly?null:editionFor(f,'fr'),edition=own||other;if(!edition)return `<p class="resource-note">${E(label)} · ${P('Édition indisponible','Edition unavailable')[L]}</p>`;const {path,bytes,pages}=edition;const note=other?` · ${P('en anglais','in French')[L]}`:'';return `<a class="document-link" href="./${E(assetHref(path.replace(/^\.\//,'')))}#page=${page}" target="_blank" rel="noopener">${E(label)}<span>PDF · ${pages} p.${bytes?' · '+Math.round(bytes/1024)+(L?' KB':' Ko'):''}${note}</span></a>`;}

function slideBody(s,id,L){if(s.k==='code')return `<pre class="sequence-code"><code>${E((s.b[L]||'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))}</code></pre>`;const figs=(s.f||[]).map(p=>`<figure class="sequence-figure"><img loading="lazy" src="./slides/fig/${id}-${p[L]}${L?'-en':''}.svg" alt="${E(s.t[L])}"></figure>`).join('');return `<div class="sequence-maths">${s.b[L]||''}</div>${figs}`;}
function taskHelp(s,L){return (s.hints||[]).map((hint,i)=>`<details><summary>${P('Aide','Hint')[L]} ${i+1}</summary><div class="sequence-maths">${hint[L]}</div></details>`).join('');}
function questionCards(items,c,L){return items.map(s=>`<article class="sequence-card"><h3>${E(s.t[L])}</h3>${slideBody(s,c.id,L)}${taskHelp(s,L)}${s.a?`<details><summary>${P('Correction : après une réponse rédigée','Solution: after writing your answer')[L]}</summary><div class="sequence-maths">${s.a[L]}</div></details>`:''}</article>`).join('');}
function chapterDocuments(c,L){return `<h2>${P('Les supports du chapitre','Chapter resources')[L]}</h2><p>${P('Le cours web, le livret complet et le diaporama ont des usages complémentaires. Choisis le support selon la tâche.','The web lesson, complete booklet and slide deck serve complementary purposes. Choose the resource for your task.')[L]}</p><div class="sequence-documents">${c.files.map(f=>{const label=(kinds[f.kind]||P('Document','Document'))[L]+(f.title?' · '+f.title[L]:'');const link=fileLink(f,L,label);return ['teacher','fluency-solutions'].includes(f.kind)?`<details class="sequence-card"><summary>${E(label)}</summary>${link}</details>`:`<article class="sequence-card">${link}</article>`;}).join('')}<article class="sequence-card"><h3>${P('Présenter et manipuler','Present and explore')[L]}</h3><a href="${E(assetHref("./slides/player.html"))}&amp;deck=${c.id}">${P('Ouvrir le diaporama interactif','Open the interactive slide deck')[L]} ↗</a> <a href="${E(assetHref(`./slides/export/${c.id}.html`))}" download>${P("Télécharger HTML","Download HTML")[L]}</a></article></div>`;}
// The laboratory references of a chapter (manifest `labs`): the first one is mounted inline, lazily; each has its link.
function labBlock(c,L){
 const refs=(c.labs||[]).map(ref=>({ref,r:resolveLine(ref)})).filter(x=>x.r);if(!refs.length)return '';
 const title=({ref,r})=>{const l=labs.find(x=>x.id===r.line.id);return (l?.short||r.line.short)[L]+(r.explicit?' · '+(r.index+1)+'/'+r.line.missions.length:'');};
 return `<section class="chapter-lab" aria-labelledby="chapter-lab-title"><h3 id="chapter-lab-title">${P('Dans le laboratoire','In the laboratory')[L]}</h3><div class="chapter-lab-host lab2-host" data-lab-ref="${E(refs[0].ref)}"></div><ul class="chapter-lab-links">${refs.map(x=>`<li><a class="secondary" href="#lab/${E(x.ref)}">${P('Ouvrir dans le laboratoire','Open in the laboratory')[L]} · ${E(title(x))}</a></li>`).join('')}</ul></section>`;
}
// Mounts the host when it scrolls into view (at once without IntersectionObserver); returns what destroys it.
function lazyLab(host,L){
 let api=null,observer=null,gone=false;
 // the laboratory's code is fetched only when the experiment comes into view
 const start=()=>{if(gone||api)return;import('./lab/mount.js').then(m=>{if(gone||api)return;api=m.mountExperiment(host,host.dataset.labRef,{mode:'inline',lang:L?'en':'fr'});});};
 if(typeof IntersectionObserver==='function'){observer=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){observer.disconnect();start();}});observer.observe(host);}else start();
 return{destroy(){gone=true;observer?.disconnect();api?.destroy();api=null;}};
}
// The lesson as the chapter is taught: grouped by séance, with the split of Séance rapide (sequence-split.js). The count
// and length a teacher chose on this device for the chapter (teacher tools, key `quick`) are used, else the proposal.
// A notion cut between two séances appears in both, its first part keeping the address #chapter/<id>/cours/<n>.
function splitFor(c,deck){
 let m={};try{m=getTools().quick?.[c.id]||{};}catch{}
 return chapterSplit(deck,m);
}
function notionPart(c,s,i,part,n,L){
 const cont=!part.first,more=!part.last;
 return `<article class="sequence-card" id="notion-${i}${cont?'-'+n:''}"><h4><span class="sequence-number">${i+1}</span> ${E(s.title[L])}${cont?` <small class="sequence-part">${P('(suite)','(continued)')[L]}</small>`:more?` <small class="sequence-part">${P('(début)','(start)')[L]}</small>`:''}</h4>${part.statements.map(x=>`<section class="sequence-statement">${x.k==='proof'?`<h5>${P('Justifier et démontrer','Justify and prove')[L]}</h5>`:''}${slideBody(x,c.id,L)}</section>`).join('')}${part.examples.map(x=>`<section class="sequence-example"><h5>${P('Exemple résolu','Worked example')[L]}</h5>${slideBody(x,c.id,L)}${x.a?`<details><summary>${P('Dérouler la résolution','Reveal the worked solution')[L]}</summary><div class="sequence-maths">${x.a[L]}</div></details>`:''}</section>`).join('')}${part.warnings.length?`<aside class="sequence-warning"><h5>${P('Points de vigilance','Points to watch')[L]}</h5>${part.warnings.map(x=>slideBody(x,c.id,L)).join('')}</aside>`:''}${part.last&&s.figures?.length?s.figures.map(ref=>`<section class="sequence-lab"><h5>${P('Manipuler la figure','Handle the figure')[L]}</h5><div class="chapter-lab-host lab2-host" data-lab-ref="${E(ref)}"></div></section>`).join(''):''}${part.last&&s.tasks.length?`<a class="sequence-task-link" href="#chapter/${c.id}/exercices/${part.taskIndex}">${P('S’entraîner sur cette notion','Practise this idea')[L]} →</a>`:''}</article>`;
}
export function coursBody(c,model,deck,L){
 const split=splitFor(c,deck),N=split.count,groups=lessonBySeance(model,deck,split),bySeance=new Map(groups.map(g=>[g.n,g.parts]));
 const label=n=>P(...KIND_LABEL[split.seances[n-1].kind])[L];
 const intro=N>1?P(`Le chapitre se fait en ${N} séances. Chaque séance reprend une partie du cours ; la dernière fait le point.`,`The chapter takes ${N} séances. Each séance takes one part of the lesson; the last one takes stock.`)[L]
  :P('Chaque notion est suivie d’un exemple et des points de vigilance qui lui correspondent.','Each idea is followed by a related example and points to watch.')[L];
 const nav=`<nav aria-label="${P('Séances et notions','Séances and ideas')[L]}"><ol class="sequence-seances">${split.seances.map(s=>{const parts=bySeance.get(s.n);return `<li><span class="sequence-seance-name">${N>1?`${P('Séance','Séance')[L]} ${s.n} · `:''}${E(label(s.n))}</span>${parts.length?`<ol class="sequence-index">${parts.map(p=>`<li value="${p.i+1}"><a href="#chapter/${c.id}/cours/${p.i}" data-scroll="notion-${p.i}${p.first?'':'-'+s.n}">${E(model.lessons[p.i].title[L])}${p.first?'':` ${P('(suite)','(continued)')[L]}`}</a></li>`).join('')}</ol>`:s.kind==='synthesis'?` <a href="#chapter/${c.id}/review">${P('Faire le point sans le cours','Take stock without the lesson')[L]}</a>`:s.kind==='practice'?` <a href="#chapter/${c.id}/exercices">${P('S’entraîner','Practise')[L]}</a>`:''}</li>`;}).join('')}</ol></nav>`;
 const body=split.seances.filter(s=>bySeance.get(s.n).length).map(s=>`<section class="sequence-seance" id="seance-${s.n}" aria-labelledby="seance-${s.n}-title"><h3 id="seance-${s.n}-title">${N>1?`${P('Séance','Séance')[L]} ${s.n} ${P('sur','of')[L]} ${N} · `:''}${E(label(s.n))}</h3>${bySeance.get(s.n).map(p=>notionPart(c,model.lessons[p.i],p.i,p,s.n,L)).join('')}</section>`).join('');
 return `<h2 id="le-cours">${P('Le cours','The lesson')[L]}</h2><p>${intro}</p>${nav}${body}`;
}
export function mountChapterSequence(c,t){
 const root=document.getElementById('chapter-sequence');if(!root)return()=>{};
 const L=t(P('fr','en'))==='en'?1:0;let cancelled=false,live=[];const controller=new AbortController();
 (async()=>{
  if(root.dataset.step==='demarrer'){
   try{
    const m=await import('./prerequisite-start.js');if(cancelled)return;
    root.innerHTML=m.prerequisiteStartHtml(c,L);root.setAttribute('aria-busy','false');
    const stop=m.mountPrerequisiteStart(root,c,L);live.push({destroy:stop});
   }catch{if(!cancelled){root.setAttribute('aria-busy','false');root.innerHTML=`<p>${P('Cette partie ne peut pas être chargée. Le cours reste disponible.','This part could not be loaded. The lesson remains available.')[L]} <a href="#chapter/${c.id}/cours">${P('Ouvrir le cours','Open the lesson')[L]}</a></p>`;}}
   return;
  }
  try{
   const r=await fetch(assetHref(`./slides/data/${encodeURIComponent(c.id)}.json`),{cache:"no-store",signal:controller.signal});if(!r.ok)throw Error(r.status);const deck=await r.json();if(cancelled)return;
   const model=sequenceModel(deck),step=root.dataset.step,fields=goalFields(model.goals,L),chapter=c.files.find(f=>f.kind==='chapter'),teacher=c.files.find(f=>f.kind==='teacher');
   if(!fields.length && model.tasks.length)fields.push({label:P('Objectifs proposés à partir des tâches du chapitre','Suggested objectives drawn from the chapter tasks')[L],body:'<ol>'+model.tasks.slice(0,4).map(s=>'<li>'+s.b[L]+'</li>').join('')+'</ol>'});
      const hasExplore=(c.labs||[]).length>0||model.activities.length>0||workshopsFor(c.id).length>0;
   const start=hasExplore?`<aside class="chapter-start"><a href="#chapter/${c.id}/manipuler">${P('Commencer par une figure à manipuler','Start with a hands-on figure')[L]} →</a></aside>`:'';
   let html='';
   if(step==='cours'){
    const objectives=fields.map(f=>`<section><h3>${E(f.label)}</h3><div class="sequence-maths">${f.body}</div></section>`).join('');
    const fluency=c.files.filter(f=>f.kind==='fluency').map(f=>fileLink(f,L,P('Vérifier les automatismes avant le chapitre','Check fluency before starting')[L])).join('');
    const diagnostic=model.diagnostics.length?`<details class="sequence-card"><summary>${P('Vérifier ses acquis avant de commencer','Check what you know before starting')[L]}</summary>${questionCards(model.diagnostics,c,L)}</details>`:'';
    const before=chapterPrerequisites(c.id).length?`<aside class="chapter-start chapter-before"><a href="#chapter/${c.id}/demarrer">${beforeLabel(c.course)[L]}${P(' : évaluation diagnostique et réactivation des prérequis','Before you start: diagnostic check and reactivation of prerequisites')[L]} →</a></aside>`:'';
    html=`${before}${start}${objectives?`<h2>${P('Objectifs et prérequis','Objectives and prerequisites')[L]}</h2><div class="sequence-objectives">${objectives}</div><p class="sequence-note">${P('Ces objectifs viennent du chapitre. Ils ne constituent pas une nouvelle prescription de programme.','These objectives come from the chapter; they are not a new curriculum requirement.')[L]}</p>`:''}${fluency}${diagnostic}${coursBody(c,model,deck,L)}${errorBlock(c,L)}`;
    // wide screens: the list of ideas also stays beside the lesson and marks the idea being read
    html=`<div class="sequence-layout"><div class="sequence-main">${html}</div><nav class="sequence-toc" aria-label="${P('Dans ce cours','In this lesson')[L]}"><p class="sequence-toc-title">${P('Dans ce cours','In this lesson')[L]}</p><ol>${model.lessons.map((s,i)=>`<li><a href="#chapter/${c.id}/cours/${i}" data-scroll="notion-${i}" data-toc="notion-${i}">${E(s.title[L])}</a></li>`).join('')}</ol></nav></div>`;
   }
   if(step==='manipuler'){
    html=`<h2>${P('Chercher avant de formaliser','Investigate before formalising')[L]}</h2><p>${P('Fais une prévision, teste-la, puis formule une conjecture. Une observation ne remplace pas une démonstration.','Make a prediction, test it, then formulate a conjecture. Observation does not replace proof.')[L]}</p>`;
    html+=workshopHosts(c.id);
    html+=labBlock(c,L);
    html+=model.activities.map((s,i)=>s.k==='widget'&&s.w.type==='lab'?((c.labs||[]).some(r=>r.split('/')[0]===s.w.ref.split('/')[0])?'':`<article class="sequence-card"><h3>${E(s.t[L])}</h3><p>${P('Cette activité est une expérience guidée du laboratoire : prévois, manipule, puis lis l’argument.','This activity is a guided experiment of the laboratory: predict, handle, then read the argument.')[L]}</p><a class="secondary" href="#lab/${E(s.w.ref)}">${P('Ouvrir dans le laboratoire','Open in the laboratory')[L]}</a></article>`):s.k==='widget'?`<article class="sequence-card"><h3>${E(s.t[L])}</h3><p>${E(s.b[L])}</p><div class="sequence-experiment" data-widget="${i}"><p class="hint-line"></p><div class="canvas-wrap"></div><div class="wctl"></div><div class="readout"></div></div><details><summary>${P('Mettre en commun','Discuss the findings')[L]}</summary><ul><li>${P('Qu’as-tu modifié ? Qu’est-ce qui reste invariant ?','What did you change? What stayed invariant?')[L]}</li><li>${P('Écris ta conjecture et indique les cas que tu as testés.','Write your conjecture and state the cases you tested.')[L]}</li><li>${P('Cherche un cas qui pourrait la contredire.','Look for a case that could contradict it.')[L]}</li></ul></details></article>`:`<article class="sequence-card"><h3>${E(s.t[L])}</h3>${slideBody(s,c.id,L)}${taskHelp(s,L)}${s.a?`<details><summary>${P('Comparer après la recherche','Compare after investigating')[L]}</summary>${s.a[L]}</details>`:''}</article>`).join('');
    if(!model.activities.length&&!workshopsFor(c.id).length)html+=`<p>${P('Ce chapitre ne contient pas encore d’activité interactive dédiée. Commence par une question du livret, sur papier, avant de consulter le cours.','This chapter does not yet have a dedicated interactive activity. Start with a booklet question on paper before reading the lesson.')[L]}</p>${fileLink(chapter,L,P('Ouvrir le livret élève','Open the student booklet')[L])}`;
   }
   // numbered chapters of the five French courses have bank generators; Malagasy chapters have the book's exercises in the bank
   const generated=Object.hasOwn(courseNames,c.course)&&/-\d+$/.test(c.id),inBank=generated||(MADA_CHAPTERS[c.course]||[]).includes(c.id);
   const practiceIntro = model.tasks.length
    ? P('Rédige une réponse justifiée avant d’ouvrir une aide ou une correction. Les questions suivent l’ordre des notions du cours.','Write a justified answer before opening help or solutions. The questions follow the lesson’s order.')[L]
    : inBank?P('Les exercices rédigés de ce chapitre sont dans la banque d’exercices corrigés et dans le livret ci-dessous.','The written exercises of this chapter are in the bank of worked exercises and in the booklet below.')[L]
    :P('Les exercices rédigés de ce chapitre sont dans le livret ci-dessous, complet et corrigé.','The written exercises of this chapter are in the booklet below, complete with solutions.')[L];
   // the self-check series (practice/chapter-check.js), mounted after the page is drawn; the slot goes when it has nothing
   const checkSlot=generated?`<div class="chapter-check-host" data-chapter-check></div>`:'';
   const bankLink=!inBank?'':`<p><a class="secondary" href="#bank/${E(c.course)}/${E(c.id)}">${P('Exercices corrigés dans la banque','Worked exercises in the bank')[L]} →</a></p>`;
   if(step==='exercices')html=`${checkSlot}<h2>${P('S’entraîner et réinvestir','Practise and apply')[L]}</h2><p>${practiceIntro}</p>${bankLink}${errorBlock(c,L)}${model.tasks.map((s,i)=>`<article class="sequence-card" id="exo-${i}"><p class="muted">${s.reused?P('Refaire l’exemple sans aide','Redo the example without help')[L]:P('Exercice','Exercise')[L]} ${i+1} · ${E(s.lesson[L])}</p>${slideBody(s,c.id,L)}${taskHelp(s,L)}<p><a href="#chapter/${c.id}/cours/${s.lessonIndex}">${P('Revoir la notion et son exemple : ','Revisit the idea and its example: ')[L]}${E(s.lesson[L])}</a></p>${s.a?`<details><summary>${P('Correction, après avoir cherché','Solution, after trying')[L]}</summary><div class="sequence-maths">${s.a[L]}</div></details>`:''}</article>`).join('')}<section class="sequence-card"><h3>${P('Consolider ou aller plus loin','Consolidate or go further')[L]}</h3>${fileLink(chapter,L,P('Exercices et problèmes du livret','Booklet exercises and problems')[L],chapter?.sections?.practice||1)}<details><summary>${P('Corrigés du livret','Booklet solutions')[L]}</summary>${fileLink(teacher,L,P('Ouvrir la version professeur','Open the teacher edition')[L])}</details></section>`;
   if(step==='exercices')html+=`<h2 id="bilan">${P('Faire le point sans le cours','Take stock without the lesson')[L]}</h2><p>${P('Pour chaque notion, explique la règle avec ses hypothèses, puis refais un exercice sans l’exemple. Une case cochée est un repère personnel, pas une note.','For each idea, explain the rule and its assumptions, then redo an exercise without the example. A checked box is a personal marker, not a grade.')[L]}</p>${questionCards(model.checks,c,L)}<details class="sequence-card"><summary>${P('Ma liste de contrôle personnelle','My personal checklist')[L]}</summary><ul class="sequence-checklist">${model.lessons.map((s,i)=>`<li><label><input type="checkbox"> <span>${E(s.title[L])}</span></label><a href="#chapter/${c.id}/cours/${i}">${P('Revoir','Revisit')[L]}</a></li>`).join('')}</ul></details><section class="sequence-card"><h3>${P('Critères de réussite','Success criteria')[L]}</h3><ul><li>${P('J’énonce les conditions de validité du résultat utilisé.','I state the conditions under which the result applies.')[L]}</li><li>${P('Je choisis une méthode et je justifie chaque étape.','I choose a method and justify each step.')[L]}</li><li>${P('Je vérifie mon résultat par substitution, estimation ou autre contrôle adapté.','I check the result by substitution, estimation or another suitable check.')[L]}</li></ul><p>${P('Si une notion reste fragile, reprends son exemple puis la question correspondante dans S’entraîner.','If an idea is still uncertain, revisit its example, then the matching practice question.')[L]}</p></section>`;
   if(step==='documents')html=chapterDocuments(c,L);
   root.innerHTML=html;root.setAttribute('aria-busy','false');
   const announcement=document.createElement('p');announcement.className='sr-only';announcement.setAttribute('role','status');root.append(announcement);queueMicrotask(()=>{if(!cancelled)announcement.textContent=P('Chapitre chargé','Chapter loaded')[L]+': '+c.title[L];});
   root.querySelectorAll('[data-scroll]').forEach(a=>a.onclick=e=>{e.preventDefault();root.querySelector('#'+a.dataset.scroll)?.scrollIntoView({behavior:'instant',block:'start'});});
   if(step==='cours'&&'IntersectionObserver' in window){const toc=root.querySelectorAll('[data-toc]'),seen=new Set(),io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?seen.add(e.target.id):seen.delete(e.target.id));const first=[...toc].find(a=>seen.has(a.dataset.toc));if(first)toc.forEach(a=>a===first?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));},{rootMargin:'-20% 0px -60% 0px'});root.querySelectorAll('.sequence-card[id^="notion-"]').forEach(el=>io.observe(el));live.push({destroy:()=>io.disconnect()});}
   root.querySelectorAll('.chapter-lab-host').forEach(el=>live.push(lazyLab(el,L)));
   root.querySelectorAll('[data-ix]').forEach(el=>{const stop=lazyWorkshop(el);live.push({destroy:stop});});
   // the slide widgets' code is fetched only by a chapter that shows one
   const widgets=root.querySelectorAll('[data-widget]');const {mount}=widgets.length?await import('../slides/widgets.js'):{};if(cancelled)return;
   widgets.forEach(el=>{const s=model.activities[+el.dataset.widget];live.push(mount({...s.w,showDelta:false},{host:el.querySelector('.canvas-wrap'),controls:el.querySelector('.wctl'),readout:el.querySelector('.readout'),hint:el.querySelector('.hint-line'),lang:L}));});
   const checkHost=root.querySelector('[data-chapter-check]');
   if(checkHost){
    try{
     const [m,store]=await Promise.all([import('./practice/chapter-check.js'),import('./review-state.js')]);
     if(!cancelled&&checkHost.isConnected){const api=m.mountChapterCheck(checkHost,c.id,{lang:L?'en':'fr',typeset:el=>math(el)?.catch?.(()=>{}),store,seed:`${c.id}|${Date.now()}`});if(api.count)live.push(api);else checkHost.remove();}
    }catch{checkHost.remove();}
   }
   await math(root);
   // #chapter/<id>/cours/<n> opens the lesson at idea n, #chapter/<id>/exercices/<n> at exercise n (old stage names work too).
   const [,,raw,sub]=location.hash.split('/'),target=sub==='errors'&&document.getElementById('chapter-errors-title')?'chapter-errors-title':step==='cours'&&/^\d+$/.test(sub||'')?'notion-'+sub:step==='exercices'&&/^\d+$/.test(sub||'')?'exo-'+sub:step==='exercices'&&raw==='review'?'bilan':'';
   if(!cancelled&&target)root.querySelector('#'+CSS.escape(target))?.scrollIntoView({behavior:'instant',block:'start'});
  }catch(e){if(cancelled)return;root.setAttribute('aria-busy','false');root.innerHTML=`<p>${hasDeck(c)?P('Le contenu du chapitre ne peut pas être chargé. Les livrets restent disponibles.','The chapter content could not be loaded. The booklets remain available.')[L]:P('Le cours web de ce chapitre n’est pas encore en ligne : travaille avec le livret, complet et corrigé.','The web lesson of this chapter is not online yet: work with the booklet, complete and with solutions.')[L]}</p>${c.files.map(f=>fileLink(f,L,(kinds[f.kind]||P('Document','Document'))[L])).join('')}`;}
 })();
 return()=>{cancelled=true;controller.abort();live.forEach(x=>x.destroy());};
}
