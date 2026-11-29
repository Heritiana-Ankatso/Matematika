// "S'entraîner" under a laboratory experiment (`#lab/<id>`) and a gallery exhibit (`#gallery/<id>`): the practice items of
// lab-practice.js, answered on the page and checked by the shared graders (grade.js). Loaded on demand by app.js
// `mountPracticeSlot` (dynamic import), so the lab and gallery pages carry none of this code until the section nears the viewport.
//   fillPracticeSlot(slot, { key: {lab}|{gallery}, lang, store?, typeset? })   fills the slot, or removes it when there is no item
// Each item is one mount of `mountPractice`; the first counted attempt records into Réviser only for an objective the visitor
// enrolled (items here have none yet: batch 5 links them to the generators of their level). Text goes in with textContent only.
import { itemsOfExperiment, itemsOfExhibit } from './lab-practice.js';
import { mountPractice } from './render.js';

export async function fillPracticeSlot(slot, { key, lang = 'fr', store, typeset } = {}) {
  const items = key && key.lab ? itemsOfExperiment(key.lab) : key && key.gallery ? itemsOfExhibit(key.gallery) : [];
  if (!items.length) { slot.remove(); return 0; }
  if (!typeset) ({ typeset } = await import('../exercises/ui-kit.js'));
  if (!store) store = await import('../review-state.js');
  if (!slot.isConnected) return 0;
  const L = (fr, en) => (lang === 'en' ? en : fr);
  const section = slot.ownerDocument.createElement('section');
  section.className = 'lab-practice'; section.setAttribute('aria-labelledby', 'lab-practice-h');
  const h = slot.ownerDocument.createElement('h2'); h.id = 'lab-practice-h'; h.textContent = L('S’entraîner', 'Practise');
  const intro = slot.ownerDocument.createElement('p'); intro.className = 'muted';
  intro.textContent = L('Chaque question donne toutes ses données ; la figure aide à explorer, jamais à lire une réponse. La réponse est vérifiée ici, avec la raison.', 'Each question gives all its data; the figure helps you explore and never carries the answer. The answer is checked here, with the reason.');
  section.append(h, intro);
  items.forEach((item) => {
    const box = slot.ownerDocument.createElement('div'); box.className = 'lab-practice-item'; section.appendChild(box);
    mountPractice(box, item, { lang, typeset, store });
  });
  slot.replaceChildren(section);
  return items.length;
}
