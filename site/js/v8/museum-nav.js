// The Musée's way around (docs/DESIGN_V8.md section 3): the main hall (#musee), eight rooms (museum-data.js ROOMS) and,
// inside a room, its exhibits. Every page of the Musée world wears the same strip, so the visitor can go back, return to
// the main hall, return to the room, or walk into another room, from anywhere:
//   ‹ Retour   ⌂ Grand hall › Salle V · Défis  ▾ (all rooms) › the page on screen
// and ends with the same walk: previous room · main hall · next room. Markup is pure (`museumNav`, `museumFoot`), so
// the standalone mathematicians' timeline page can use it too; `bindMuseumNav` adds the behaviour in the page.
import { ROOMS, ROMAN } from '../museum-data.js';

const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const HALL = '#musee';

// Which room holds a page of the site (null: not a Musée page). `r` is the route { page, id, tab }.
const ROOM_OF_PAGE = { gallery: 'curiosites', intuition: 'intuition', fractals: 'fractales', lab: 'laboratoire', challenges: 'defis', history: 'chronologies', stories: 'lire', biographies: 'lire', errors: 'erreurs' };
export const roomOfRoute = (r) => ROOMS.find((room) => room.id === ROOM_OF_PAGE[r?.page]) || null;
// The room's own page (its door), as opposed to something inside it. The biographies index is a sibling of the stories
// room page, so it counts as a page inside the room.
export const isRoomPage = (r) => {
  const room = roomOfRoute(r);
  if (!room) return false;
  if (r.page === 'history') return (r.id === 'advances' && !r.tab) || !r.id;
  if (r.page === 'biographies') return false;
  return !r.id;
};

const hallGlyph = '<svg class="v8-m-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9 12 3l9 6H3Z"/><path d="M5 11v7M10 11v7M14 11v7M19 11v7M3 20h18"/></svg>';

// `say(pair)` returns the text of a [French, English] pair, escaped; `base` prefixes the hashes (the standalone page lives
// outside index.html). `here` is the title of the page on screen when it is inside a room (null on a room's own page,
// true to have it read from the page's h1).
export function museumNav({ say, room, here = null, base = '', backNow = false }) {
  const rooms = ROOMS.map((x, i) => `<li><a href="${esc(base + x.hash)}"${x === room ? ' aria-current="page"' : ''}><span class="v8-m-no">${ROMAN[i]}</span>${say(x.name)}</a></li>`).join('');
  return `<nav class="v8-museum" aria-label="${say(['Parcours dans le Musée', 'Around the Museum'])}">`
    + `<button type="button" class="v8-m-back" data-m-back${backNow ? '' : ' hidden'} aria-label="${say(['Revenir à la page précédente', 'Back to the previous page'])}"><span aria-hidden="true">‹</span><span class="v8-m-lab">${say(['Retour', 'Back'])}</span></button>`
    + `<a class="v8-m-hall" href="${esc(base + HALL)}" aria-label="${say(['Retour au grand hall du Musée', 'Back to the Museum’s main hall'])}">${hallGlyph}<span class="v8-m-lab">${say(['Grand hall', 'Main hall'])}</span></a>`
    + (room ? `<span class="v8-m-sep" aria-hidden="true">›</span><a class="v8-m-room" href="${esc(base + room.hash)}"${here ? '' : ' aria-current="page"'}><span class="v8-m-no">${say(['Salle', 'Room'])} ${ROMAN[ROOMS.indexOf(room)]}</span><span class="v8-m-name">${say(room.name)}</span></a>` : '')
    + `<details class="v8-m-rooms" data-m-menu><summary aria-label="${say(['Toutes les salles', 'All rooms'])}"><span class="v8-m-lab">${say(['Salles', 'Rooms'])}</span></summary><ol class="v8-m-list">${rooms}</ol></details>`
    + (here ? `<span class="v8-m-sep v8-m-more" aria-hidden="true">›</span><span class="v8-m-here v8-m-more" data-m-title aria-current="page">${here === true ? '' : esc(here)}</span>` : '')
    + `</nav>`;
}

// The end of every Musée page: the next steps of the walk.
export function museumFoot({ say, room, base = '' }) {
  if (!room) return '';
  const i = ROOMS.indexOf(room), prev = ROOMS[(i + ROOMS.length - 1) % ROOMS.length], next = ROOMS[(i + 1) % ROOMS.length];
  return `<nav class="v8-museum-foot" aria-label="${say(['Continuer la visite', 'Continue the visit'])}">`
    + `<a class="v8-mf-prev" href="${esc(base + prev.hash)}"><small>‹ ${say(['Salle précédente', 'Previous room'])}</small><span>${say(['Salle', 'Room'])} ${ROMAN[ROOMS.indexOf(prev)]} · ${say(prev.name)}</span></a>`
    + `<a class="v8-mf-hall" href="${esc(base + HALL)}">${hallGlyph}<span>${say(['Retour au grand hall', 'Back to the main hall'])}</span></a>`
    + `<a class="v8-mf-next" href="${esc(base + next.hash)}"><small>${say(['Salle suivante', 'Next room'])} ›</small><span>${say(['Salle', 'Room'])} ${ROMAN[ROOMS.indexOf(next)]} · ${say(next.name)}</span></a></nav>`;
}

// Position of the page in this visit, kept in the history entry, so "Retour" appears only when there is somewhere to go
// back to and goes where the browser's back button goes.
let lastIdx;
export function visitIndex() {
  const s = history.state;
  if (s && Number.isInteger(s.mxIdx)) { lastIdx = s.mxIdx; return lastIdx; }
  const idx = lastIdx == null ? (history.length > 1 ? 1 : 0) : lastIdx + 1;
  try { history.replaceState({ ...(s && typeof s === 'object' ? s : {}), mxIdx: idx }, ''); } catch { /* no history API */ }
  lastIdx = idx;
  return idx;
}

// Behaviour of the strip(s) in `root`: Retour, the rooms menu (closes on Escape, a choice, a click outside), the title of
// the page on screen (read from its h1 once the page has drawn). Returns what stops it.
export function bindMuseumNav(root, { standalone = false } = {}) {
  const navs = [...root.querySelectorAll('.v8-museum')];
  if (!navs.length) return () => {};
  const idx = standalone ? (history.length > 1 ? 1 : 0) : visitIndex();
  const stops = [];
  for (const nav of navs) {
    const back = nav.querySelector('[data-m-back]');
    if (back) { back.hidden = idx <= 0; const go = () => history.back(); back.addEventListener('click', go); stops.push(() => back.removeEventListener('click', go)); }
    const menu = nav.querySelector('[data-m-menu]');
    if (menu) {
      const key = (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } };
      const click = (e) => { if (menu.open && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false; };
      document.addEventListener('keydown', key); document.addEventListener('click', click);
      stops.push(() => { document.removeEventListener('keydown', key); document.removeEventListener('click', click); });
    }
    const title = nav.querySelector('[data-m-title]');
    if (title && !title.textContent) {
      const fill = () => { const h1 = root.querySelector('main h1, #main h1'); if (h1 && h1.textContent.trim()) { title.textContent = h1.textContent.trim().replace(/\s+/g, ' '); return true; } return false; };
      if (!fill()) {
        const watch = new MutationObserver(() => { if (fill()) watch.disconnect(); });
        watch.observe(root, { childList: true, subtree: true });
        const stop = setTimeout(() => watch.disconnect(), 4000);
        stops.push(() => { watch.disconnect(); clearTimeout(stop); });
      }
    }
  }
  return () => stops.forEach((s) => s());
}
