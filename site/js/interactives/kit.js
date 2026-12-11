// Shared parts of the chapter workshops (site/js/interactives/): SVG drawing in world coordinates, touch and mouse
// dragging with keyboard twins, honest number formatting (= for an exact value, ≈ for a rounded one, decimal comma),
// the self-check questions (QCM answered on the page) and the guided activity. No dependency on the rest of the site,
// so a workshop also runs alone (preview page) and offline once loaded. Colours come from the site's tokens.

export const SVGNS = 'http://www.w3.org/2000/svg';
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let uid = 0;
export const nextId = (p = 'ix') => `${p}${++uid}`;
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- numbers
const EPS = 1e-9;
export const isInt = (x) => Math.abs(x - Math.round(x)) < EPS;
// x rounded to d decimals, with a decimal comma; `exact` says whether the rounding lost nothing
export function num(x, d = 2) {
  if (!Number.isFinite(x)) return { text: '?', exact: false };
  const r = Math.round(x * 10 ** d) / 10 ** d, exact = Math.abs(x - r) < EPS;
  const v = Object.is(r, -0) || r === 0 ? 0 : r;
  return { text: (v < 0 ? '−' : '') + String(Math.abs(v)).replace('.', ','), exact };
}
export const n = (x, d = 2) => num(x, d).text;
// "= 1,5" or "≈ 1,41"
export const eqn = (x, d = 2) => { const r = num(x, d); return `${r.exact ? '=' : '≈'} ${r.text}`; };
// a length or ratio: √2 when the square is a whole number that is not a square, else the decimal
export function root(x, d = 2) {
  const sq = x * x;
  if (!isInt(x) && isInt(sq) && Math.round(sq) > 1) {
    let m = Math.round(sq), out = 1;
    for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { m /= f * f; out *= f; }
    return { text: `${out > 1 ? out : ''}√${m}`, exact: true };
  }
  return num(x, d);
}
// an angle given in degrees: as a multiple of π when it is a multiple of 15°, with the degrees
export function angle(deg) {
  let t = ((deg % 360) + 360) % 360; if (t > 180 + EPS) t -= 360;
  const q = t / 15;
  if (isInt(q)) {
    const k = Math.round(q); // t = k·π/12
    if (k === 0) return { text: '0', deg: '0°', exact: true };
    const g = gcd(Math.abs(k), 12), p = k / g, d = 12 / g;
    const top = Math.abs(p) === 1 ? 'π' : `${Math.abs(p)}π`;
    return { text: `${p < 0 ? '−' : ''}${top}${d === 1 ? '' : '/' + d}`, deg: `${Math.round(t)}°`.replace('-', '−'), exact: true };
  }
  return { text: `${n((t * Math.PI) / 180)} rad`, deg: `${n(t)}°`, exact: false };
}
export function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }
// a complex number x + iy written as a pupil would: 2 + i, −1 − 2i, 3, i, with ≈ flagged when rounded
export function cx([x, y], d = 2) {
  const X = num(x, d), Y = num(Math.abs(y), d), exact = X.exact && Y.exact;
  const yz = Y.text === '0', xz = X.text === '0';
  const im = Y.text === '1' ? 'i' : `${Y.text}i`;
  let text;
  if (yz) text = X.text;
  else if (xz) text = `${y < 0 ? '−' : ''}${im}`;
  else text = `${X.text} ${y < 0 ? '−' : '+'} ${im}`;
  return { text, exact };
}
export const paren = (t) => (/[ +]/.test(t.trim()) || /^[−-]/.test(t) ? `(${t})` : t);
// parse what a pupil types for a real number: -0,5 ; 3/4 ; √3/2 ; -2√2 ; 1.25
export function parseReal(text) {
  const s = String(text).trim().replace(/\s+/g, '').replace(/,/g, '.').replace(/−/g, '-').replace(/sqrt\(?(\d+(?:\.\d+)?)\)?/gi, '√$1');
  if (s === '' || s === '+' || s === '-') return s === '' ? 0 : null;
  const m = s.match(/^([+-])?(\d+(?:\.\d+)?|\.\d+)?(?:\*?√(\d+(?:\.\d+)?))?(?:\/(\d+(?:\.\d+)?))?$/);
  if (!m || (m[2] === undefined && m[3] === undefined)) return null;
  const v = (m[2] !== undefined ? Number(m[2]) : 1) * (m[3] !== undefined ? Math.sqrt(Number(m[3])) : 1) / (m[4] !== undefined ? Number(m[4]) : 1);
  return Number.isFinite(v) ? (m[1] === '-' ? -v : v) : null;
}

// ---------------------------------------------------------------- SVG in world coordinates
export function el(name, attrs = {}, parent) {
  const e = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  if (parent) parent.append(e);
  return e;
}
// A plane: world [x0, x1] × [y0, y1], `scale` SVG units per world unit, y upwards.
export function plane(svg, { x0, x1, y0, y1, scale = 40 }) {
  const W = (x1 - x0) * scale, H = (y1 - y0) * scale;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const P = ([x, y]) => [(x - x0) * scale, (y1 - y) * scale];
  const toWorld = (evt) => {
    const pt = svg.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY;
    const m = svg.getScreenCTM(); if (!m) return [0, 0];
    const q = pt.matrixTransform(m.inverse());
    return [x0 + q.x / scale, y1 - q.y / scale];
  };
  return { W, H, P, toWorld, scale, x0, x1, y0, y1 };
}
export function grid(g, pl, step = 1) {
  const { x0, x1, y0, y1, P } = pl;
  for (let x = Math.ceil(x0); x <= x1; x += step) el('line', { x1: P([x, y0])[0], y1: P([x, y0])[1], x2: P([x, y1])[0], y2: P([x, y1])[1], class: x === 0 ? 'ix-axis' : 'ix-grid' }, g);
  for (let y = Math.ceil(y0); y <= y1; y += step) el('line', { x1: P([x0, y])[0], y1: P([x0, y])[1], x2: P([x1, y])[0], y2: P([x1, y])[1], class: y === 0 ? 'ix-axis' : 'ix-grid' }, g);
  const t = el('text', { x: P([0, 0])[0] - 12, y: P([0, 0])[1] + 16, class: 'ix-tick' }, g); t.textContent = 'O';
  for (const [v, a] of [[1, 'x'], [1, 'y']]) {
    const q = a === 'x' ? P([v, 0]) : P([0, v]);
    const u = el('text', { x: q[0] + (a === 'x' ? -4 : -14), y: q[1] + (a === 'x' ? 16 : 5), class: 'ix-tick' }, g); u.textContent = '1';
  }
}
export const pts = (pl, list) => list.map((p) => pl.P(p).map((v) => v.toFixed(2)).join(',')).join(' ');
export function label(g, pl, at, text, cls = '', dx = 8, dy = -8) {
  const [x, y] = pl.P(at); const t = el('text', { x: x + dx, y: y + dy, class: `ix-label ${cls}` }, g); t.textContent = text; return t;
}
// clip a line through `p` with direction `d` to the plane's box
export function lineEnds(pl, p, d) {
  const L = 2 * Math.hypot(pl.x1 - pl.x0, pl.y1 - pl.y0), m = Math.hypot(d[0], d[1]) || 1;
  return [[p[0] - (L * d[0]) / m, p[1] - (L * d[1]) / m], [p[0] + (L * d[0]) / m, p[1] + (L * d[1]) / m]];
}

// Draggable points. `handles` = [{ id, at(), set([x, y]), label, step }]. Pointer capture for touch and mouse; each
// handle also has a focusable twin moved by the arrow keys (one `step`). Returns the layer to redraw the marks.
export function draggable(svg, pl, layer, handles, onChange) {
  let active = null;
  const marks = new Map();
  function draw() {
    layer.replaceChildren();
    for (const h of handles) {
      if (h.hidden?.()) continue;
      const [x, y] = pl.P(h.at());
      const g = el('g', { class: `ix-handle ${h.cls || ''}`, tabindex: 0, role: 'slider', 'aria-label': h.label, 'aria-valuetext': h.valuetext?.() || '', 'data-h': h.id }, layer);
      el('circle', { cx: x, cy: y, r: 22, class: 'ix-hit' }, g);
      el('circle', { cx: x, cy: y, r: 9, class: 'ix-dot' }, g);
      marks.set(h.id, g);
    }
  }
  const byId = (id) => handles.find((h) => h.id === id);
  svg.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.ix-handle'); if (!g) return;
    active = byId(g.dataset.h); if (!active) return;
    e.preventDefault(); svg.setPointerCapture(e.pointerId); g.classList.add('is-drag');
  });
  svg.addEventListener('pointermove', (e) => { if (!active) return; e.preventDefault(); active.set(pl.toWorld(e)); onChange(active.id); });
  const end = () => { if (!active) return; active = null; onChange(null); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  svg.addEventListener('keydown', (e) => {
    const g = e.target.closest?.('.ix-handle'); if (!g) return;
    const h = byId(g.dataset.h), s = h.step || 0.25, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (!d) return; e.preventDefault();
    const [x, y] = h.at(); h.set([x + d[0], y + d[1]]); onChange(h.id);
    requestAnimationFrame(() => svg.querySelector(`.ix-handle[data-h="${h.id}"]`)?.focus());
  });
  return { draw };
}
export const snap = (v, s) => Math.round(v / s) * s;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- self-check questions (QCM answered on the page)
// questions: [{ q, choices: [..], answer: index, why, tags? }]. One answer per question; the feedback gives the reason.
export function qcm(host, questions, { title = 'Je m’évalue', intro = 'Réponds sur la page : chaque réponse est corrigée tout de suite, avec la raison.' } = {}) {
  const id = nextId('q');
  let order = shuffle(questions.map((_, i) => i));
  host.classList.add('ix-qcm');
  function render() {
    host.innerHTML = `<h4>${esc(title)}</h4><p class="ix-small">${intro}</p><ol class="ix-qlist">${order.map((qi, j) => {
      const q = questions[qi];
      return `<li class="ix-q" data-q="${qi}"><p class="ix-qtext">${q.q}</p><div class="ix-choices" role="radiogroup" aria-label="Question ${j + 1}">${q.choices.map((c, k) => `<button type="button" class="ix-choice" role="radio" aria-checked="false" data-k="${k}">${c}</button>`).join('')}</div><p class="ix-verdict" aria-live="polite"></p></li>`;
    }).join('')}</ol><p class="ix-score" aria-live="polite"></p><p><button type="button" class="ix-btn" data-redo>Recommencer</button></p>`;
  }
  function score() {
    const done = host.querySelectorAll('.ix-q.is-done').length, good = host.querySelectorAll('.ix-q.is-good').length;
    host.querySelector('.ix-score').textContent = done ? `Score : ${good} sur ${done} question${done > 1 ? 's' : ''} répondue${done > 1 ? 's' : ''}, ${questions.length} en tout.` : '';
  }
  host.addEventListener('click', (e) => {
    if (e.target.closest('[data-redo]')) { order = shuffle(order); render(); return; }
    const b = e.target.closest('.ix-choice'); if (!b) return;
    const li = b.closest('.ix-q'); if (li.classList.contains('is-done')) return;
    const q = questions[Number(li.dataset.q)], k = Number(b.dataset.k), ok = k === q.answer;
    li.classList.add('is-done', ok ? 'is-good' : 'is-bad');
    li.querySelectorAll('.ix-choice').forEach((c) => { c.disabled = true; if (Number(c.dataset.k) === q.answer) c.classList.add('is-answer'); });
    b.setAttribute('aria-checked', 'true'); b.classList.add('is-picked');
    li.querySelector('.ix-verdict').innerHTML = `<strong>${ok ? 'Juste.' : 'Pas tout à fait.'}</strong> ${q.why}`;
    score();
  });
  render();
  return { id };
}
function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

// ---------------------------------------------------------------- guided activity
// tasks: [{ title, text, go?(): void (sets the start state), goal(): boolean, done: text, hint }]. `check()` is called
// after every change; a task that reaches its goal is ticked and its conclusion shown.
export function guide(host, tasks) {
  host.classList.add('ix-guide');
  host.innerHTML = `<h4>Activité guidée</h4><p class="ix-small">Fais les essais dans l’ordre. Une tâche se coche toute seule quand la figure atteint le but.</p><ol class="ix-tasks">${tasks.map((t, i) => `<li class="ix-task" data-t="${i}"><p><span class="ix-tick-mark" aria-hidden="true">○</span> <strong>${t.title}</strong> ${t.text}</p><p class="ix-task-actions">${t.go ? `<button type="button" class="ix-btn" data-go="${i}">Préparer la figure</button>` : ''}${t.hint ? ` <button type="button" class="ix-btn is-quiet" data-hint="${i}">Indice</button>` : ''}</p><p class="ix-hint" hidden>${t.hint || ''}</p><p class="ix-done" hidden>${t.done}</p></li>`).join('')}</ol><p class="ix-progress" aria-live="polite"></p>`;
  const done = new Set();
  host.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (g) { tasks[Number(g.dataset.go)].go(); return; }
    const h = e.target.closest('[data-hint]'); if (h) { const p = host.querySelector(`.ix-task[data-t="${h.dataset.hint}"] .ix-hint`); p.hidden = !p.hidden; }
  });
  function check() {
    tasks.forEach((t, i) => {
      if (done.has(i)) return;
      let ok = false; try { ok = !!t.goal(); } catch { ok = false; }
      if (!ok) return;
      done.add(i);
      const li = host.querySelector(`.ix-task[data-t="${i}"]`);
      li.classList.add('is-done'); li.querySelector('.ix-tick-mark').textContent = '✓'; li.querySelector('.ix-done').hidden = false;
    });
    host.querySelector('.ix-progress').textContent = `${done.size} tâche${done.size > 1 ? 's' : ''} sur ${tasks.length} réussie${done.size > 1 ? 's' : ''}.`;
  }
  check();
  return { check };
}

// ---------------------------------------------------------------- styles (tokens of the site; injected once)
const CSS = `
.ix{background:var(--surface);color:var(--ink);border:1px solid var(--line-strong);border-radius:var(--r);padding:16px 18px 18px;margin:0 0 24px;font-size:1rem;line-height:1.5}
.ix *{box-sizing:border-box}
.ix-head h3{margin:0 0 6px;font-size:1.2rem;font-family:var(--display)}
.ix-head p{margin:0 0 12px;color:var(--ink-2)}
.ix-kicker{font-family:var(--display);font-weight:600;text-transform:uppercase;letter-spacing:.1em;font-size:.72rem;color:var(--accent)!important;margin:0 0 4px!important}
.ix-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.ix-tabs button,.ix-btn,.ix-seg button{font:600 .88rem var(--display);min-height:44px;padding:6px 12px;border:2px solid var(--ink);background:var(--surface);color:var(--ink);cursor:pointer;border-radius:var(--r-sm, var(--r, 0))}
.ix-btn.is-quiet{border-width:1px;border-color:var(--line-strong);font-weight:500}
.ix-tabs button[aria-selected="true"],.ix-seg button[aria-pressed="true"],.ix-btn[aria-pressed="true"]{background:var(--ink);color:var(--bg)}
.ix-btn:disabled{opacity:.45;cursor:default}
.ix-seg{display:inline-flex;flex-wrap:wrap}
.ix-seg button+button{border-left:0}
.ix button:focus-visible,.ix input:focus-visible,.ix select:focus-visible,.ix-handle:focus-visible{outline:3px solid var(--focus, var(--accent));outline-offset:2px}
.ix-grid2{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:18px;align-items:start}
@media (max-width:760px){.ix-grid2{grid-template-columns:minmax(0,1fr)}.ix{padding:12px}}
.ix{container-type:inline-size}
@container (max-width:720px){.ix-grid2,.ix-below{grid-template-columns:minmax(0,1fr)}}
.ix-fig{position:relative}
.ix svg.ix-plane{width:100%;height:auto;display:block;background:var(--bg);border:1px solid var(--line);touch-action:none;user-select:none;-webkit-user-select:none}
.ix-grid{stroke:var(--grid, var(--line));stroke-width:1}
.ix-axis{stroke:var(--line-strong);stroke-width:1.4}
.ix svg text{font-family:var(--math);fill:var(--ink)}
.ix-tick{font-size:13px;fill:var(--muted)!important}
.ix-label{font-size:17px;font-style:italic;paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round}
.ix-label.is-img{fill:var(--object-ink)!important}
.ix-label.is-two{fill:var(--c6, var(--k9, var(--accent)))!important}
.ix-label.is-c{fill:var(--obj2)!important;font-weight:700}
.ix-fig-src{fill:var(--sunken);fill-opacity:.55;stroke:var(--ink-2);stroke-width:2}
.ix-fig-img{fill:var(--object);fill-opacity:.28;stroke:var(--object-ink);stroke-width:2.6}
.ix-fig-two{fill:var(--c6, var(--k9, var(--accent)));fill-opacity:.16;stroke:var(--c6, var(--k9, var(--accent)));stroke-width:2.4;stroke-dasharray:7 5}
.ix-ray{stroke:var(--ink-2);stroke-width:1.4;stroke-dasharray:5 5;fill:none}
.ix-ray.is-img{stroke:var(--object-ink)}
.ix-link{stroke:var(--muted);stroke-width:1;stroke-dasharray:2 5}
.ix-arc{fill:none;stroke:var(--obj2);stroke-width:2.6}
.ix-axisline{stroke:var(--obj2);stroke-width:2;stroke-dasharray:9 6}
.ix-vec{stroke:var(--obj2);stroke-width:2.6;stroke-linecap:round}
.ix-vec-head{fill:var(--obj2)}
.ix-vec.is-c1{stroke:var(--object-ink)} .ix-vec-head.is-c1{fill:var(--object-ink)}
.ix-vec.is-c2{stroke:var(--c6, var(--k9, var(--accent)))} .ix-vec-head.is-c2{fill:var(--c6, var(--k9, var(--accent)))}
.ix-vec.is-c3{stroke:var(--ink-2)} .ix-vec-head.is-c3{fill:var(--ink-2)}
.ix-vec.is-f{stroke:var(--accent);stroke-width:3} .ix-vec-head.is-f{fill:var(--accent)}
.ix-level{stroke:var(--object-ink);stroke-width:3;fill:none}
.ix-curve{stroke:var(--ink-2);stroke-width:2.6;fill:none;stroke-linejoin:round}
.ix-curve.is-two{stroke:var(--object-ink)}
.ix-curve.is-euler{stroke:var(--object-ink);stroke-width:2;stroke-dasharray:6 4}
.ix-tangent{stroke:var(--obj2);stroke-width:1.6}
.ix-tangent.is-img{stroke:var(--object-ink);stroke-dasharray:6 5}
.ix-sub{stroke:var(--obj2);stroke-width:4;stroke-linecap:round}
.ix-level-pt{fill:var(--object-ink)}
.ix-contour{stroke:var(--muted);stroke-width:1;fill:none;stroke-opacity:.45}
.ix-imgrid{stroke:var(--object-ink);stroke-width:1;stroke-opacity:.35;fill:none}
.ix-circle{stroke:var(--ink-2);stroke-width:1.6;fill:none;stroke-dasharray:4 4}
.ix-circle.is-img{stroke:var(--object-ink);stroke-width:2;stroke-dasharray:none}
.ix-axisline.is-one{stroke:var(--k1, var(--accent))}
.ix-axisline.is-second{stroke-width:1.2;stroke-dasharray:2 6;opacity:.8}
.ix-orbit{fill:none;stroke:var(--accent);stroke-width:1.6}
.ix-orbit-pt{fill:var(--accent)}
.ix-step{fill:none;stroke:var(--c3, var(--k1, var(--obj2)));stroke-width:2;stroke-dasharray:4 4}
.ix-step-pt{fill:var(--c3, var(--k1, var(--obj2)))}
.ix-centre{fill:var(--obj2)}
.ix-centre.is-two{fill:var(--c6, var(--k9, var(--accent)))}
.ix-pt{fill:var(--ink)}
.ix-pt.is-img{fill:var(--object-ink)}
.ix-handle{cursor:grab;outline:none}
.ix-handle.is-drag{cursor:grabbing}
.ix-hit{fill:transparent}
.ix-dot{fill:var(--surface);stroke:var(--ink);stroke-width:3}
.ix-handle.is-c .ix-dot{stroke:var(--obj2);fill:var(--obj2)}
.ix-handle.is-img .ix-dot{stroke:var(--object-ink)}
.ix-handle.is-two .ix-dot{stroke:var(--c6, var(--k9, var(--accent)))}
.ix-handle:hover .ix-dot,.ix-handle:focus-visible .ix-dot,.ix-handle.is-drag .ix-dot{stroke-width:5}
.ix-controls{display:flex;flex-direction:column;gap:10px}
.ix label{font-family:var(--display);font-size:.88rem}
.ix-field{display:flex;flex-direction:column;gap:4px}
.ix-field span{display:flex;justify-content:space-between;gap:8px}
.ix-field output{font-family:var(--math);font-size:1rem}
.ix input[type=range]{width:100%;min-height:36px;accent-color:var(--accent)}
.ix input[type=text],.ix input[type=number],.ix select{font:1rem var(--math);min-height:44px;padding:4px 8px;border:2px solid var(--line-strong);background:var(--bg);color:var(--ink);min-width:0;width:100%}
.ix-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ix-checks{display:flex;flex-wrap:wrap;gap:6px 16px}
.ix-checks label{display:inline-flex;align-items:center;gap:6px;min-height:36px}
.ix-out{font-family:var(--math)}
.ix-table{border-collapse:collapse;width:100%;margin:6px 0}
.ix-table th,.ix-table td{border-bottom:1px solid var(--line);padding:5px 6px;text-align:left;vertical-align:top;font-size:.95rem}
.ix-table th{font:600 .8rem var(--display);color:var(--ink-2);width:36%}
.ix-table td{font-family:var(--math)}
.ix-formula{font:1.15rem var(--math);background:var(--sunken);padding:8px 10px;margin:0 0 8px;overflow-x:auto;white-space:nowrap}
.ix-small{font-size:.9rem;color:var(--ink-2)}
.ix-note{font-size:.9rem;color:var(--ink-2);border-left:3px solid var(--accent);padding:2px 0 2px 10px;margin:8px 0}
.ix-warn{color:var(--neg);font-weight:600}
.ix-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}
.ix-chips button{font:.95rem var(--math);min-height:40px;padding:4px 10px;border:1px solid var(--line-strong);background:var(--bg);color:var(--ink);cursor:pointer}
.ix-chips button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.ix-legend{font-size:.85rem;color:var(--muted);margin:6px 0 0}
.ix-sw{display:inline-block;width:14px;height:14px;vertical-align:-2px;margin:0 4px 0 10px;border:2px solid}
.ix-sw.src{background:var(--sunken);border-color:var(--ink-2)} .ix-sw.img{background:var(--object);border-color:var(--object-ink)} .ix-sw.two{background:transparent;border-color:var(--c6, var(--k9, var(--accent)));border-style:dashed}
.ix-below{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;margin-top:18px}
@media (max-width:760px){.ix-below{grid-template-columns:minmax(0,1fr)}}
.ix-guide,.ix-qcm{border-top:2px solid var(--line);padding-top:10px}
.ix-guide h4,.ix-qcm h4{font:700 1.02rem var(--display);margin:0 0 4px}
.ix-tasks,.ix-qlist{padding-left:1.3em;margin:6px 0}
.ix-task{margin:0 0 12px}
.ix-task p{margin:0 0 4px}
.ix-task.is-done .ix-tick-mark{color:var(--pos);font-weight:700}
.ix-done{background:var(--pos-soft);color:var(--ink);padding:6px 8px;font-size:.93rem}
.ix-hint{background:var(--sunken);padding:6px 8px;font-size:.93rem}
.ix-q{margin:0 0 14px}
.ix-qtext{margin:0 0 6px}
.ix-choices{display:flex;flex-direction:column;gap:6px}
.ix-choice{text-align:left;font:1rem var(--math);min-height:44px;padding:6px 10px;border:2px solid var(--line-strong);background:var(--bg);color:var(--ink);cursor:pointer}
.ix-choice:disabled{cursor:default;opacity:.75}
.ix-choice.is-answer{border-color:var(--pos);background:var(--pos-soft);opacity:1}
.ix-choice.is-picked:not(.is-answer){border-color:var(--neg);background:var(--neg-soft);opacity:1}
.ix-verdict{margin:6px 0 0;font-size:.95rem}
.is-good .ix-verdict strong{color:var(--pos)} .is-bad .ix-verdict strong{color:var(--neg)}
.ix-score,.ix-progress{font:600 .9rem var(--display)}
.ix-cayley-wrap{overflow-x:auto;max-width:100%}
.ix-cayley{border-collapse:collapse;font-family:var(--math);margin:4px 0}
.ix-cayley th,.ix-cayley td{min-width:36px;height:34px;padding:1px 3px;text-align:center;border:1px solid var(--line);font-size:.86rem;white-space:nowrap}
.ix-cayley thead th,.ix-cayley tbody th{background:var(--sunken);font-weight:700}
.ix-cayley td button{width:100%;min-height:32px;border:0;background:transparent;color:var(--muted);font:inherit;cursor:pointer}
.ix-cayley td.is-filled button{color:var(--ink)}
.ix-cayley td.is-new{outline:3px solid var(--object);outline-offset:-3px}
.ix-cayley td.is-rot{background:var(--accent-soft)} .ix-cayley td.is-ref{background:var(--object-soft, var(--accent-soft))}
.ix-cayley td.is-noncomm button{text-decoration:underline wavy var(--neg)}
.ix-cayley .is-sub{box-shadow:inset 0 0 0 2px var(--pos)}
.ix-cayley td.is-pick{outline:3px solid var(--accent);outline-offset:-3px}
.ix-cosets{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}
.ix-cosets span{font-family:var(--math);border:1px solid var(--line-strong);padding:2px 8px}
.ix-poly-shape{fill:var(--object);fill-opacity:.22;stroke:var(--object-ink);stroke-width:3;stroke-linejoin:round}
.ix-poly-ghost{fill:none;stroke:var(--line-strong);stroke-width:1.5;stroke-dasharray:4 5}
.ix-poly-axis{stroke:var(--line-strong);stroke-width:1.2;stroke-dasharray:3 6;cursor:pointer}
.ix-poly-axis-hit{stroke:transparent;stroke-width:22;cursor:pointer}
.ix-poly-axis-g:hover .ix-poly-axis,.ix-poly-axis-g:focus-visible .ix-poly-axis{stroke:var(--obj2);stroke-width:2.4;stroke-dasharray:none}
.ix-poly-v circle{fill:var(--surface);stroke:var(--ink);stroke-width:2}
.ix-poly-v.is-one circle{fill:var(--object)}
.ix-poly-v text{font:700 15px var(--display);fill:var(--ink)}
.ix-poly-flag{fill:var(--obj2)}
.ix-word{font:1.15rem var(--math);background:var(--sunken);padding:6px 10px;overflow-x:auto;white-space:nowrap;margin:0 0 6px}
.ix-sub-list{list-style:none;padding:0;margin:4px 0;display:flex;flex-wrap:wrap;gap:6px}
.ix-sub-list button{font:.9rem var(--math);min-height:40px;padding:4px 8px;border:1px solid var(--line-strong);background:var(--bg);color:var(--ink);cursor:pointer}
.ix-sub-list button[aria-pressed="true"]{background:var(--pos-soft);border-color:var(--pos)}
.ix details{margin:8px 0}
.ix summary{cursor:pointer;font:600 .92rem var(--display);min-height:36px;display:flex;align-items:center}
.ix-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;
export function styles(doc = document) {
  if (doc.getElementById('ix-style')) return;
  const s = doc.createElement('style'); s.id = 'ix-style'; s.textContent = CSS; doc.head.append(s);
}
export function frame(root, { kicker = 'Manipuler', title, intro }) {
  styles(root.ownerDocument);
  root.classList.add('ix');
  root.innerHTML = `<header class="ix-head"><p class="ix-kicker">${esc(kicker)}</p><h3>${esc(title)}</h3><p>${intro}</p></header><div class="ix-body"></div>`;
  return root.querySelector('.ix-body');
}
