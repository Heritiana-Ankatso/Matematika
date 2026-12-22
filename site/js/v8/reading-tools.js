// Two reading aids of the chapter page (copybook.js), both remembered on the device:
//   plain text: the lesson in Atkinson Hyperlegible on a blank page instead of handwriting on the Seyès ruling;
//   one séance at a time: the lesson is cut at its séance lines and one part shows (the default on a phone).
import { align, keepOnRuling } from '../seyes-rhythm.js';

export const READING_KEY = 'mx-reading';      // localStorage: { plain?: boolean, paged?: boolean }
export function readingChoice(env = globalThis) {
  let saved = {};
  try { saved = JSON.parse(env.localStorage.getItem(READING_KEY)) || {}; } catch { /* storage blocked */ }
  return { plain: saved.plain === true, paged: typeof saved.paged === 'boolean' ? saved.paged : !!env.matchMedia?.('(max-width: 700px)').matches };
}
function remember(env, change) {
  try { env.localStorage.setItem(READING_KEY, JSON.stringify({ ...JSON.parse(env.localStorage.getItem(READING_KEY) || '{}'), ...change })); } catch { /* storage blocked */ }
}

// Wraps what follows each séance line in a group of its own. The workshop and the laboratory at the end of the lesson
// (.v8-handle) go with the last séance. Returns the groups (none for a chapter written in one piece).
export function groupSeances(box) {
  const groups = [];
  for (const node of [...box.children]) {
    if (node.classList.contains('v8-seance')) {
      const group = box.ownerDocument.createElement('div');
      group.className = 'v8-seance-group'; group.dataset.seance = String(groups.length + 1);
      box.insertBefore(group, node);
      groups.push(group);
    }
    groups.at(-1)?.append(node);
  }
  return groups;
}

// Puts the two controls above the lesson. `page` is the chapter's <main>, `box` its lesson.
export function mountReadingTools(page, box, { L = 0, env = globalThis } = {}) {
  const doc = page.ownerDocument, say = (fr, en) => (L ? en : fr);
  const frame = page.closest('.v8') || page;
  const groups = groupSeances(box), choice = readingChoice(env);
  let current = 0, stopRuling = () => {};
  const el = (tag, props = {}, ...children) => { const node = Object.assign(doc.createElement(tag), props); node.append(...children); return node; };

  const plain = el('button', { type: 'button', className: 'v8-btn' }, say('Texte simple', 'Plain text'));
  const paged = el('button', { type: 'button', className: 'v8-btn' }, say('Une séance à la fois', 'One séance at a time'));
  const bar = el('div', { className: 'v8-reading' }, plain);
  bar.setAttribute('data-rhythm-off', '');
  const step = (delta) => show(current + delta, { scroll: true });
  const pager = () => {
    const back = el('button', { type: 'button', className: 'v8-btn' }, `← ${say('Précédente', 'Previous')}`);
    const next = el('button', { type: 'button', className: 'v8-btn' }, `${say('Suivante', 'Next')} →`);
    const where = el('span', { className: 'v8-pager-where' });
    back.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1));
    const nav = el('nav', { className: 'v8-pager' }, back, where, next);
    nav.setAttribute('aria-label', say('Séances du chapitre', 'Séances of the chapter'));
    nav.setAttribute('data-rhythm-off', '');
    return { nav, back, next, where };
  };
  const top = pager(), bottom = pager();
  // the two choices sit under the chapter's buttons, above the outline; the pagers frame the lesson itself
  const actions = page.querySelector('.v8-actions');
  if (actions) actions.after(bar); else box.before(bar);
  if (groups.length > 1) { bar.append(paged); box.before(top.nav); box.after(bottom.nav); }

  const ruling = () => {
    stopRuling();
    stopRuling = () => {};
    if (choice.plain) [page, ...page.querySelectorAll('[style*="padding-top"]')].forEach((n) => { n.style.paddingTop = ''; });
    else stopRuling = keepOnRuling(page);
  };
  function show(index, { scroll = false } = {}) {
    current = Math.max(0, Math.min(groups.length - 1, index));
    const on = choice.paged && groups.length > 1;
    groups.forEach((g, i) => { g.hidden = on && i !== current; });
    for (const p of [top, bottom]) {
      p.nav.hidden = !on;
      p.back.disabled = current === 0; p.next.disabled = current === groups.length - 1;
      p.where.textContent = `${say('Séance', 'Séance')} ${current + 1} / ${groups.length}`;
    }
    if (scroll) top.nav.scrollIntoView?.({ block: 'start' });
    if (!choice.plain && env.requestAnimationFrame) env.requestAnimationFrame(() => align(page));
  }
  const paint = () => {
    if (choice.plain) frame.dataset.reading = 'plain'; else delete frame.dataset.reading;
    plain.setAttribute('aria-pressed', String(choice.plain));
    paged.setAttribute('aria-pressed', String(choice.paged));
    show(current);
    ruling();
  };
  plain.addEventListener('click', () => { choice.plain = !choice.plain; remember(env, { plain: choice.plain }); paint(); });
  paged.addEventListener('click', () => { choice.paged = !choice.paged; remember(env, { paged: choice.paged }); paint(); });
  paint();

  return {
    // shows the séance that holds `target` (an outline link can point anywhere in the chapter)
    reveal(target) { const i = groups.findIndex((g) => g.contains(target)); if (i >= 0 && groups[i].hidden) show(i); },
    destroy() { stopRuling(); },
  };
}
