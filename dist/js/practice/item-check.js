// « Tester mes connaissances » with written questions (the Malagasy chapters: exercises/mada-qcm.js), shown above the
// book's exercises on the chapter page (v8/copybook.js). Same section as the bank's series (practice/chapter-check.js),
// without the bank: the questions are fixed, so "Recommencer" only shuffles them and their choices again. Loaded on
// demand; every module is in the offline shell (sw.js), so it works offline once the site has been opened.
//   itemSeries(items, seed)                        pure: up to MAX_ITEMS of the items, in a seeded order
//   mountItemCheck(host, items, opts)              opts { lang, typeset, seed, id }; returns { count, destroy }
// The score counts first attempts only and lives in the page: nothing is stored or sent.
import { mountPractice } from './render.js';
import { rng } from '../exercises/engine.js';

export const MAX_ITEMS = 10;
export const itemSeries = (items, seed = 'check') => rng(String(seed)).shuffle(items).slice(0, MAX_ITEMS);

export function mountItemCheck(host, items, opts = {}) {
  if (!Array.isArray(items) || !items.length) return { count: 0, destroy() {} };
  const doc = host.ownerDocument, lang = opts.lang === 'en' ? 'en' : 'fr';
  const L = (fr, en) => (lang === 'en' ? en : fr);
  const id = String(opts.id || 'items').replace(/[^A-Za-z0-9_-]/g, '');
  let round = 0, mounted = [], score = [];
  const make = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const section = make('section', 'chapter-check'); section.setAttribute('aria-labelledby', `check-${id}-h`);
  const h = make('h3', '', L('Tester mes connaissances', 'Test what I know')); h.id = `check-${id}-h`;
  const intro = make('p', '', L('Réponds directement sur la page : chaque réponse est vérifiée tout de suite, avec la raison. Rien n’est noté ni envoyé.', 'Answer right on the page: each answer is checked at once, with the reason. Nothing is graded or sent.'));
  const status = make('p', 'chapter-check-score'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const list = make('ol', 'chapter-check-list');
  const again = make('button', 'secondary chapter-check-new', L('Recommencer dans un autre ordre', 'Start again in another order')); again.type = 'button';
  section.append(h, intro, list, status, again);

  function say() {
    const done = score.filter((x) => x != null), ok = done.filter(Boolean).length, n = mounted.length;
    status.textContent = done.length
      ? L(`Réussi du premier coup : ${ok} sur ${done.length} question${done.length > 1 ? 's' : ''} répondue${done.length > 1 ? 's' : ''} (${n} dans la série).`, `Right first time: ${ok} of ${done.length} question${done.length > 1 ? 's' : ''} answered (${n} in the series).`)
      : '';
  }
  function draw() {
    mounted.forEach((m) => m?.destroy?.()); list.textContent = '';
    const seed = `${opts.seed ?? 'check'}|${round}`;
    const series = itemSeries(items, seed);
    score = series.map(() => null);
    mounted = series.map((item, k) => {
      const li = make('li', 'chapter-check-item'); list.appendChild(li);
      return mountPractice(li, item, {
        lang, typeset: opts.typeset, seed: `${seed}|${k}`,
        onResult: ({ result, attempt }) => { if (attempt === 1) { score[k] = !!result.ok; say(); } },
      });
    });
    say();
    return series.length;
  }
  const count = draw();
  again.addEventListener('click', () => { round++; draw(); list.querySelector('input, select, button')?.focus(); });
  host.replaceChildren(section);
  return { count, destroy() { mounted.forEach((m) => m?.destroy?.()); section.remove(); } };
}
