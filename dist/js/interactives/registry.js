// Which chapters show a workshop (site/js/interactives/), and how a chapter page mounts it. The workshop's code is
// fetched only when its place nears the viewport, so a chapter without one loads nothing more. Both chapter views use
// this: the copybook (v8/copybook.js) and the old look (chapter-sequence.js). The dihedral workshop is mounted by the
// Algèbre 1 course itself, at its \widget{dihedral} (algebra1-widgets.js).
export const WORKSHOPS = {
  't12c-05': [{ id: 'barycentres' }],
  't12c-06': [{ id: 'isometries' }],
  't12c-07': [{ id: 'similitudes' }],
  't12c-10': [{ id: 'exp-log' }],
  't12d-04': [{ id: 'similitudes' }],
  't12d-07': [{ id: 'exp-log' }],
  't11s-14': [{ id: 'barycentres' }],
  't11s-15': [{ id: 'similitudes', opts: { directOnly: true } }],
};
const LOADERS = {
  similitudes: () => import('./similitudes.js'),
  dihedral: () => import('./dihedral.js'),
  isometries: () => import('./isometries.js'),
  barycentres: () => import('./barycentres.js'),
  'exp-log': () => import('./exp-log.js'),
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const workshopsFor = (chapterId) => WORKSHOPS[chapterId] || [];
// the places of the chapter's workshops, to be put in the page
export const workshopHosts = (chapterId) => workshopsFor(chapterId)
  .map((w) => `<div class="ix-host" data-ix="${esc(w.id)}" data-ix-opts="${esc(JSON.stringify(w.opts || {}))}" data-rhythm-off><p class="ix-small">Atelier interactif : il se charge quand on arrive ici.</p></div>`).join('');
// mounts one place when it nears the viewport (at once without IntersectionObserver); returns what removes it
export function lazyWorkshop(host) {
  let api = null, observer = null, gone = false;
  const start = () => {
    if (gone || api) return;
    const load = LOADERS[host.dataset.ix]; if (!load) return;
    let opts = {}; try { opts = JSON.parse(host.dataset.ixOpts || '{}'); } catch { opts = {}; }
    load().then((m) => { if (!gone && !api) api = m.mount(host, opts); }).catch(() => { if (!gone) host.innerHTML = '<p class="ix-small">Cet atelier n’a pas pu se charger. Recharge la page une fois connecté.</p>'; });
  };
  if (typeof IntersectionObserver === 'function') { observer = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { observer.disconnect(); start(); } }, { rootMargin: '300px 0px' }); observer.observe(host); } else start();
  return () => { gone = true; observer?.disconnect(); api?.destroy?.(); api = null; };
}
export const mountWorkshops = (scope) => [...scope.querySelectorAll('[data-ix]')].map(lazyWorkshop);
