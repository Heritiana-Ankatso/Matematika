// Analyse 1: interactive and animated figures of the university lessons (elements [data-a1-widget="<name>"]),
// mounted beside algebra1-widgets.js (which mounts the QCM series and the question banks of every course).
// Every figure: an SVG plot, handles that move with the mouse, a finger or the arrow keys, a live readout.
import * as M from './analysis1-model.js';

const SVG = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svgEl = (name, attrs = {}) => { const e = document.createElementNS(SVG, name); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const fmt = M.fmt;
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let uid = 0;

function frame(root, title, intro) {
  root.classList.add('a1w', 'anw');
  root.innerHTML = `<header class="a1w-head"><p class="a1w-kicker">Manipuler</p><h3>${esc(title)}</h3><p>${intro}</p></header><div class="a1w-body"></div>`;
  return root.querySelector('.a1w-body');
}

// ------------------------------------------------------------------ plotting kit
const W = 480, H = 320, PAD = 6;
function plot(host, desc) {
  const id = 'anp' + (++uid);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'anw-plot', role: 'img', 'aria-labelledby': id });
  const d = svgEl('desc', { id }); d.textContent = desc; svg.append(d);
  const layers = {}; for (const n of ['grid', 'under', 'curve', 'over', 'handles']) { layers[n] = svgEl('g'); svg.append(layers[n]); }
  host.append(svg);
  const P = { svg, layers, view: { x0: -1, x1: 1, y0: -1, y1: 1 } };
  P.setView = (x0, x1, y0, y1) => { P.view = { x0, x1, y0, y1 }; axes(); };
  P.X = x => PAD + (x - P.view.x0) / (P.view.x1 - P.view.x0) * (W - 2 * PAD);
  P.Y = y => H - PAD - (y - P.view.y0) / (P.view.y1 - P.view.y0) * (H - 2 * PAD);
  P.ix = px => P.view.x0 + (px - PAD) / (W - 2 * PAD) * (P.view.x1 - P.view.x0);
  P.iy = py => P.view.y0 + (H - PAD - py) / (H - 2 * PAD) * (P.view.y1 - P.view.y0);
  P.clear = (...names) => names.forEach(n => layers[n].replaceChildren());
  P.add = (layer, name, attrs) => { const e = svgEl(name, attrs); layers[layer].append(e); return e; };
  P.curve = (f, cls, layer = 'curve', x0 = P.view.x0, x1 = P.view.x1, n = 900) => {
    const path = M.piecesToPath(M.graphPieces(f, x0, x1, P.X, P.Y, { n, ymin: P.view.y0, ymax: P.view.y1, jump: H * 0.6 }));
    return P.add(layer, 'path', { d: path, class: cls });
  };
  P.line = (x1, y1, x2, y2, cls, layer = 'over') => P.add(layer, 'line', { x1: P.X(x1), y1: P.Y(y1), x2: P.X(x2), y2: P.Y(y2), class: cls });
  // the line of slope m through (x, y), across the view
  P.slopeLine = (x, y, m, cls, layer = 'over') => { const { x0, x1 } = P.view; return P.line(x0, y + m * (x0 - x), x1, y + m * (x1 - x), cls, layer); };
  P.dot = (x, y, cls = 'anw-dot', r = 4.5, layer = 'over') => P.add(layer, 'circle', { cx: P.X(x), cy: P.Y(y), r, class: cls });
  P.text = (x, y, s, cls = 'anw-lab', dx = 6, dy = -6, layer = 'over') => { const t = P.add(layer, 'text', { x: P.X(x) + dx, y: P.Y(y) + dy, class: cls }); t.textContent = s; return t; };
  P.toSvg = ev => { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  function axes() {
    P.clear('grid');
    const { x0, x1, y0, y1 } = P.view;
    const step = span => { const r = span / 8, p = 10 ** Math.floor(Math.log10(r)); return [1, 2, 5, 10].map(k => k * p).find(s => s >= r); };
    const sx = step(x1 - x0), sy = step(y1 - y0);
    for (let x = Math.ceil(x0 / sx) * sx; x <= x1; x += sx) P.add('grid', 'line', { x1: P.X(x), y1: PAD, x2: P.X(x), y2: H - PAD, class: 'anw-grid' });
    for (let y = Math.ceil(y0 / sy) * sy; y <= y1; y += sy) P.add('grid', 'line', { x1: PAD, y1: P.Y(y), x2: W - PAD, y2: P.Y(y), class: 'anw-grid' });
    if (y0 <= 0 && y1 >= 0) P.add('grid', 'line', { x1: PAD, y1: P.Y(0), x2: W - PAD, y2: P.Y(0), class: 'anw-axis' });
    if (x0 <= 0 && x1 >= 0) P.add('grid', 'line', { x1: P.X(0), y1: PAD, x2: P.X(0), y2: H - PAD, class: 'anw-axis' });
    const ay = y0 <= 0 && y1 >= 0 ? P.Y(0) : H - PAD, ax = x0 <= 0 && x1 >= 0 ? P.X(0) : PAD;
    for (let x = Math.ceil(x0 / sx) * sx; x <= x1; x += sx) if (Math.abs(x) > sx / 2) { const t = P.add('grid', 'text', { x: P.X(x), y: Math.min(H - 8, ay + 14), class: 'anw-tick', 'text-anchor': 'middle' }); t.textContent = fmt(x, 2); }
    for (let y = Math.ceil(y0 / sy) * sy; y <= y1; y += sy) if (Math.abs(y) > sy / 2) { const t = P.add('grid', 'text', { x: Math.max(8, ax - 4), y: P.Y(y) + 4, class: 'anw-tick', 'text-anchor': ax - 4 < 30 ? 'start' : 'end' }); t.textContent = fmt(y, 2); }
  }
  return P;
}

// A handle moved by pointer or keyboard. `get()` gives its world position, `set(x, y)` is told the wanted
// position and returns nothing (the widget clamps and redraws, then calls `place`).
function handle(P, { label, get, set, axis = 'x', step = 0.05, cls = '' }) {
  const g = svgEl('g', { class: 'anw-handle ' + cls, tabindex: 0, role: 'slider', 'aria-label': label });
  g.append(svgEl('circle', { r: 16, class: 'anw-hit' }), svgEl('circle', { r: 7.5, class: 'anw-knob' }));
  P.layers.handles.append(g);
  const place = () => {
    const [x, y] = get(); g.setAttribute('transform', `translate(${P.X(x)},${P.Y(y)})`);
    g.setAttribute('aria-valuenow', String(Math.round(x * 1000) / 1000));
    g.setAttribute('aria-valuetext', axis === 'x' ? `x = ${fmt(x)}` : `x = ${fmt(x)}, y = ${fmt(y)}`);
  };
  let drag = false;
  g.addEventListener('pointerdown', e => { drag = true; g.setPointerCapture(e.pointerId); g.classList.add('is-drag'); e.preventDefault(); });
  g.addEventListener('pointermove', e => { if (!drag) return; const p = P.toSvg(e); set(P.ix(p.x), P.iy(p.y)); });
  const end = () => { drag = false; g.classList.remove('is-drag'); };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  g.addEventListener('keydown', e => {
    const [x, y] = get(), big = e.shiftKey ? 5 : 1;
    const moves = { ArrowLeft: [-step * big, 0], ArrowRight: [step * big, 0], ArrowUp: axis === 'xy' ? [0, step * big] : [step * big, 0], ArrowDown: axis === 'xy' ? [0, -step * big] : [-step * big, 0] };
    if (!moves[e.key]) return;
    e.preventDefault(); set(x + moves[e.key][0], y + moves[e.key][1]);
  });
  place();
  return { el: g, place };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function slider(host, { label, min, max, step, value, show = v => fmt(v), oninput }) {
  const l = document.createElement('label'); l.className = 'anw-slider';
  l.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output></output>`;
  const inp = l.querySelector('input'), out = l.querySelector('output');
  const sync = () => { out.textContent = show(Number(inp.value)); };
  inp.addEventListener('input', () => { sync(); oninput(Number(inp.value)); });
  sync(); host.append(l);
  return { input: inp, get: () => Number(inp.value), set: v => { inp.value = v; sync(); } };
}
function choice(host, label, options, oninput) {
  const l = document.createElement('label'); l.className = 'anw-choice';
  l.innerHTML = `<span>${label}</span><select>${options.map((o, i) => `<option value="${i}">${esc(o)}</option>`).join('')}</select>`;
  const s = l.querySelector('select'); s.addEventListener('change', () => oninput(Number(s.value)));
  host.append(l); return s;
}
function button(host, text, onclick) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'a1w-btn'; b.textContent = text;
  b.addEventListener('click', onclick); host.append(b); return b;
}
// One animation at a time per figure: `run(ms, tick)` calls tick(t) for t in [0, 1]; a new run or `stop` cancels.
function animator() {
  let raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const run = (ms, tick, done) => {
    stop();
    if (reduced()) { tick(1); done && done(); return; }
    const t0 = performance.now();
    const step = now => { const t = Math.min(1, (now - t0) / ms); tick(t); if (t < 1) raf = requestAnimationFrame(step); else { raf = 0; done && done(); } };
    raf = requestAnimationFrame(step);
  };
  return { run, stop, busy: () => raf !== 0 };
}
function layout(body) {
  body.innerHTML = '<div class="anw-grid"><div class="anw-fig"></div><div class="a1w-controls anw-side"><div class="anw-ctl"></div><div class="anw-btns"></div><div class="a1w-out anw-out" aria-live="polite"></div></div></div>';
  return { fig: body.querySelector('.anw-fig'), ctl: body.querySelector('.anw-ctl'), btns: body.querySelector('.anw-btns'), out: body.querySelector('.anw-out') };
}
const legend = (fig, items) => fig.insertAdjacentHTML('beforeend', `<p class="a1w-legend">${items.map(([c, t]) => `<span class="anw-key ${c}"></span> ${t}`).join(' ')}</p>`);

// ------------------------------------------------------------------ 1. ε and δ (chapter 1)
const ED_CASES = [
  { name: 'x² en a = 1', fn: M.FUNCS.square, a: 1, L: 1, view: [-0.2, 2.2, -0.3, 2.6], Lr: [0, 2] },
  { name: 'x sin(1/x) en a = 0', fn: M.FUNCS.xSinInv, a: 0, L: 0, view: [-0.6, 0.6, -0.6, 0.6], Lr: [-0.5, 0.5] },
  { name: 'sin(x)/x en a = 0 (non définie en 0)', fn: M.FUNCS.sinc, a: 0, L: 1, view: [-3, 3, -0.4, 1.4], Lr: [0, 1.3] },
  { name: 'signe de x en a = 0 (un saut)', fn: M.FUNCS.sign, a: 0, L: 0, view: [-1.5, 1.5, -1.5, 1.5], Lr: [-1.2, 1.2] },
  { name: 'sin(1/x) en a = 0 (oscillations)', fn: M.FUNCS.sinInv, a: 0, L: 0, view: [-0.6, 0.6, -1.4, 1.4], Lr: [-1, 1] },
];
function epsdelta(root) {
  const body = frame(root, 'Le jeu des ε et des δ',
    'Un adversaire choisit une tolérance ε (la bande horizontale) ; tu dois répondre par un δ (la bande verticale) tel que, pour tout x ≠ a dans la bande verticale, f(x) reste dans la bande horizontale. Si tu gagnes pour tout ε, la limite vaut L. Fais glisser les poignées ou utilise les curseurs ; « ε ÷ 2 » relance le défi avec une tolérance plus fine.');
  const { fig, ctl, btns, out } = layout(body);
  const P = plot(fig, 'Graphe de f, bande horizontale de demi-largeur ε autour de L, bande verticale de demi-largeur δ autour de a.');
  legend(fig, [['k-band', 'f(x) admis'], ['k-strip', 'x tels que 0 < |x − a| ≤ δ'], ['k-bad', 'point qui sort de la bande']]);
  let C = ED_CASES[0], L = C.L, eps = 0.3, delta = 0.1;
  const anim = animator();
  choice(ctl, 'Fonction', ED_CASES.map(c => c.name), i => { anim.stop(); C = ED_CASES[i]; L = C.L; eps = 0.3; delta = 0.1; sL.input.min = C.Lr[0]; sL.input.max = C.Lr[1]; sL.set(L); sE.set(eps); sD.set(delta); P.setView(...C.view); draw(); });
  const sL = slider(ctl, { label: 'Limite proposée L', min: C.Lr[0], max: C.Lr[1], step: 0.01, value: L, oninput: v => { L = v; draw(); } });
  const sE = slider(ctl, { label: 'Tolérance ε', min: 0.01, max: 1, step: 0.01, value: eps, oninput: v => { eps = v; draw(); } });
  const sD = slider(ctl, { label: 'Réponse δ', min: 0.002, max: 1, step: 0.002, value: delta, oninput: v => { delta = v; draw(); } });
  const best = () => M.bestDelta(C.fn.f, C.a, L, eps, 1, 500, 80);
  button(btns, 'Trouver un δ', () => { const d = best(); if (d > 0) { delta = d; sD.set(d); } draw(d === 0); });
  button(btns, 'ε ÷ 2', () => {
    const e0 = eps, e1 = Math.max(0.01, eps / 2);
    anim.run(700, t => { eps = e0 + (e1 - e0) * t; sE.set(eps); draw(); }, () => { const d = best(); if (d > 0) { const d0 = delta; anim.run(600, t => { delta = d0 + (d - d0) * t; sD.set(delta); draw(); }); } else draw(true); });
  });
  const hE = handle(P, { label: 'Tolérance ε (haut de la bande)', get: () => [C.a + (P.view.x1 - C.a) * 0.8, L + eps], set: (x, y) => { eps = clamp(y - L, 0.01, 1); sE.set(eps); draw(); }, axis: 'xy', step: 0.01, cls: 'is-eps' });
  const hD = handle(P, { label: 'Réponse δ (bord droit de la bande)', get: () => [C.a + delta, P.view.y0 + (P.view.y1 - P.view.y0) * 0.08], set: x => { delta = clamp(x - C.a, 0.002, 1); sD.set(delta); draw(); }, step: 0.01, cls: 'is-delta' });
  function draw(none = false) {
    P.clear('under', 'curve', 'over');
    const { x0, x1, y0, y1 } = P.view, a = C.a;
    P.add('under', 'rect', { x: P.X(x0), y: P.Y(L + eps), width: P.X(x1) - P.X(x0), height: P.Y(L - eps) - P.Y(L + eps), class: 'anw-band' });
    P.add('under', 'rect', { x: P.X(a - delta), y: P.Y(y1), width: P.X(a + delta) - P.X(a - delta), height: P.Y(y0) - P.Y(y1), class: 'anw-strip' });
    P.line(x0, L, x1, L, 'anw-guide', 'under');
    P.curve(C.fn.f, 'anw-curve');
    const w = M.deltaWitness(C.fn.f, a, L, eps, delta, 600);
    P.curve(C.fn.f, w === null ? 'anw-curve-good' : 'anw-curve-bad', 'over', a - delta, a + delta, 600);
    P.add('over', 'circle', { cx: P.X(a), cy: P.Y(L), r: 5, class: 'anw-hole' });
    if (w !== null) P.dot(w, C.fn.f(w), 'anw-dot-bad', 5.5);
    hE.place(); hD.place();
    out.innerHTML = w === null
      ? `<p><span class="a1w-status is-yes">✓ δ = ${fmt(delta)} convient</span> : pour 0 < |x − ${fmt(a)}| ≤ ${fmt(delta)}, |f(x) − ${fmt(L, 2)}| ≤ ${fmt(eps, 2)}.</p>`
      : `<p><span class="a1w-status is-no">✗ δ = ${fmt(delta)} ne convient pas</span> : en x = ${fmt(w, 4)}, |f(x) − L| = ${fmt(Math.abs(C.fn.f(w) - L), 3)} > ε.</p>`
        + (none ? `<p>Aucun δ ne convient pour ε = ${fmt(eps, 2)} et L = ${fmt(L, 2)} : ${C.fn === M.FUNCS.sign || C.fn === M.FUNCS.sinInv ? 'il n’existe aucun L qui gagne pour tout ε, la fonction n’a pas de limite en ' + fmt(a) + '.' : 'essaie une autre valeur de L.'}</p>` : '');
  }
  P.setView(...C.view); draw();
}

// ------------------------------------------------------------------ 2. sequences (chapter 1)
const SEQ_CASES = [
  { name: 'sin(1/x) en 0', fn: M.FUNCS.sinInv, a: 0, s: ['peaks', 'troughs'], view: [-0.12, 0.42, -1.4, 1.4] },
  { name: 'x sin(1/x) en 0', fn: M.FUNCS.xSinInv, a: 0, s: ['peaks', 'troughs'], view: [-0.12, 0.42, -0.5, 0.5] },
  { name: 'E(x) en 1', fn: M.FUNCS.step, a: 1, s: ['harmonic', 'left'], view: [-0.1, 2.2, -0.5, 2.5] },
  { name: 'sin(x)/x en 0', fn: M.FUNCS.sinc, a: 0, s: ['harmonic', 'alternate'], view: [-1.2, 2.2, -0.3, 1.3] },
];
function sequences(root) {
  const body = frame(root, 'Limites et suites : la caractérisation séquentielle',
    'Deux suites (xₙ) et (yₙ) tendent vers a. Si f a une limite ℓ en a, les deux suites d’images f(xₙ) et f(yₙ) tendent vers ℓ ; si elles ont deux limites différentes, f n’a pas de limite en a. Fais croître n ou lance l’animation.');
  const { fig, ctl, btns, out } = layout(body);
  const P = plot(fig, 'Graphe de f avec les points (xₙ, f(xₙ)) et (yₙ, f(yₙ)) de deux suites qui tendent vers a.');
  legend(fig, [['k-s1', 'suite (xₙ) et ses images'], ['k-s2', 'suite (yₙ) et ses images']]);
  let C = SEQ_CASES[0], n = 6;
  const anim = animator();
  choice(ctl, 'Fonction', SEQ_CASES.map(c => c.name), i => { anim.stop(); C = SEQ_CASES[i]; P.setView(...C.view); draw(); });
  const sN = slider(ctl, { label: 'Nombre de termes n', min: 1, max: 40, step: 1, value: n, show: v => String(v), oninput: v => { n = v; draw(); } });
  button(btns, 'Animer n de 1 à 40', () => anim.run(4000, t => { const k = Math.max(1, Math.round(1 + 39 * t)); if (k !== n) { n = k; sN.set(n); draw(); } }));
  function draw() {
    P.clear('under', 'curve', 'over');
    P.curve(C.fn.f, 'anw-curve');
    const [s1, s2] = C.s.map(k => M.SEQUENCES[k]);
    const rows = [];
    [s1, s2].forEach((s, j) => {
      const xs = M.seqTerms(s, C.a, n);
      xs.forEach((x, k) => {
        const y = C.fn.f(x), fade = 0.35 + 0.65 * (k + 1) / n;
        P.add('under', 'line', { x1: P.X(x), y1: P.Y(0), x2: P.X(x), y2: P.Y(y), class: 'anw-drop', opacity: fade });
        P.add('over', 'circle', { cx: P.X(x), cy: P.Y(y), r: 4, class: j ? 'anw-dot-s2' : 'anw-dot-s1', opacity: fade });
      });
      const last = xs.at(-1);
      rows.push(`<tr><th scope="row">${j ? 'yₙ' : 'xₙ'} = ${esc(s.label)}</th><td>${fmt(last, 5)}</td><td>${fmt(C.fn.f(last), 4)}</td></tr>`);
    });
    P.line(C.a, P.view.y0, C.a, P.view.y1, 'anw-guide', 'under');
    const l1 = C.fn.f(s1.at(C.a, 2000)), l2 = C.fn.f(s2.at(C.a, 2001));
    out.innerHTML = `<table class="a1w-table"><thead><tr><th>suite (n = ${n})</th><th>terme</th><th>image</th></tr></thead><tbody>${rows.join('')}</tbody></table>`
      + (Math.abs(l1 - l2) > 1e-2
        ? `<p><span class="a1w-status is-no">✗ deux limites</span> : f(xₙ) → ${fmt(l1, 2)} et f(yₙ) → ${fmt(l2, 2)}, donc f n’a pas de limite en ${fmt(C.a)}.</p>`
        : `<p><span class="a1w-status is-yes">✓ même limite</span> : les deux suites d’images tendent vers ${fmt(l1, 2)}. Ce n’est pas une preuve (il faudrait <em>toutes</em> les suites), mais c’est cohérent avec une limite.</p>`);
  }
  P.setView(...C.view); draw();
}

// ------------------------------------------------------------------ 3. intermediate values and bisection (chapter 2)
const IVT_CASES = [
  { name: 'x³ + x − 1 sur [0 ; 1]', f: x => x ** 3 + x - 1, a: 0, b: 1, view: [-0.2, 1.2, -1.4, 1.4] },
  { name: 'x³ − 3x sur [−2 ; 2,2]', f: x => x ** 3 - 3 * x, a: -2, b: 2.2, view: [-2.4, 2.5, -3, 4.4] },
  { name: 'cos x − x sur [0 ; π/2]', f: x => Math.cos(x) - x, a: 0, b: Math.PI / 2, view: [-0.2, 1.8, -1.8, 1.2] },
  { name: 'un saut : x si x < 1, x + 1 si x ≥ 1', f: x => (x < 1 ? x : x + 1), a: 0, b: 2, view: [-0.2, 2.2, -0.4, 3.4], jump: true },
];
function ivt(root) {
  const body = frame(root, 'Valeurs intermédiaires et dichotomie',
    'Déplace le niveau y entre f(a) et f(b) : pour une fonction continue sur [a ; b], la droite horizontale rencontre toujours le graphe. Puis lance la dichotomie : à chaque étape, on garde la moitié de l’intervalle où le signe de f(x) − y change, et la longueur est divisée par deux.');
  const { fig, ctl, btns, out } = layout(body);
  const P = plot(fig, 'Graphe de f sur [a ; b], droite horizontale au niveau y, solutions de f(c) = y et intervalles de la dichotomie.');
  legend(fig, [['k-level', 'niveau y'], ['k-sol', 'solutions c'], ['k-strip', 'intervalle de la dichotomie']]);
  let C = IVT_CASES[0], y = 0, steps = 0;
  const anim = animator();
  choice(ctl, 'Fonction', IVT_CASES.map(c => c.name), i => { anim.stop(); C = IVT_CASES[i]; y = C.jump ? 1.5 : (C.f(C.a) + C.f(C.b)) / 2; steps = 0; P.setView(...C.view); draw(); });
  const hY = handle(P, { label: 'Niveau y', get: () => [P.view.x0 + (P.view.x1 - P.view.x0) * 0.04, y], set: (x, v) => { y = clamp(v, P.view.y0, P.view.y1); steps = 0; draw(); }, axis: 'xy', step: 0.02, cls: 'is-level' });
  button(btns, 'Une étape de dichotomie', () => { steps = Math.min(steps + 1, 30); draw(); });
  button(btns, 'Dix étapes, animées', () => { const s0 = steps; anim.run(3000, t => { const k = s0 + Math.round(10 * t); if (k !== steps) { steps = Math.min(k, 30); draw(); } }); });
  button(btns, 'Recommencer', () => { anim.stop(); steps = 0; draw(); });
  function draw() {
    P.clear('under', 'curve', 'over');
    const { y0, y1 } = P.view, fa = C.f(C.a), fb = C.f(C.b);
    P.line(C.a, y0, C.a, y1, 'anw-guide', 'under'); P.line(C.b, y0, C.b, y1, 'anw-guide', 'under');
    P.line(P.view.x0, y, P.view.x1, y, 'anw-level', 'under');
    P.curve(C.f, 'anw-curve', 'curve', C.a, C.b);
    P.dot(C.a, fa, 'anw-dot'); P.dot(C.b, fb, 'anw-dot');
    const between = (y - fa) * (y - fb) <= 0;
    const sols = M.solveAll(C.f, y, C.a, C.b, 1200).filter(c => Math.abs(C.f(c) - y) < 1e-6);
    sols.forEach(c => { P.line(c, y, c, 0, 'anw-drop', 'over'); P.dot(c, y, 'anw-dot-sol', 5.5); });
    let lines = [];
    if (steps && between) {
      const g = x => C.f(x) - y, iv = M.bisection(g, C.a, C.b, steps), [u, v] = iv.at(-1);
      P.add('under', 'rect', { x: P.X(u), y: P.Y(y1), width: Math.max(2, P.X(v) - P.X(u)), height: P.Y(y0) - P.Y(y1), class: 'anw-strip' });
      lines.push(`<p>Après ${iv.length - 1} étape${iv.length > 2 ? 's' : ''} : c ∈ [${fmt(u, 6)} ; ${fmt(v, 6)}], de longueur ${fmt(v - u, 6)} = (b − a)/2<sup>${iv.length - 1}</sup>.</p>`);
    }
    hY.place();
    out.innerHTML = `<p>f(a) = ${fmt(fa)}, f(b) = ${fmt(fb)}, y = ${fmt(y)}.</p>`
      + (sols.length ? `<p><span class="a1w-status is-yes">✓ ${sols.length} solution${sols.length > 1 ? 's' : ''}</span> de f(c) = y dans [a ; b] : ${sols.map(c => 'c ≈ ' + fmt(c, 4)).join(', ')}.</p>`
        : between ? `<p><span class="a1w-status is-no">✗ aucune solution</span> alors que y est entre f(a) et f(b) : la fonction n’est pas continue sur [a ; b], le théorème ne s’applique pas.</p>`
          : `<p>y n’est pas entre f(a) et f(b) : le théorème ne promet rien.</p>`)
      + lines.join('');
  }
  y = (C.f(C.a) + C.f(C.b)) / 2; P.setView(...C.view); draw();
}

// ------------------------------------------------------------------ 4. inverse function (chapter 3)
const INV_CASES = [
  { name: 'exp sur ℝ', fn: M.FUNCS.exp, d: [-3, 1.4], x: 0.5, view: [-3.2, 4.2, -3.2, 4.2] },
  { name: 'x³ + x sur ℝ', fn: M.FUNCS.cubicPlus, d: [-1.3, 1.3], x: 0.6, view: [-3.2, 3.2, -3.2, 3.2] },
  { name: 'sin sur [−π/2 ; π/2]', fn: M.FUNCS.sin, d: [-Math.PI / 2, Math.PI / 2], x: 0.7, view: [-2, 2, -2, 2] },
  { name: 'tan sur ]−π/2 ; π/2[', fn: M.FUNCS.tan, d: [-1.35, 1.35], x: 0.6, view: [-4, 4, -4, 4] },
  { name: 'x² sur [0 ; 2]', fn: M.FUNCS.square, d: [0, 2], x: 1, view: [-0.5, 4.2, -0.5, 4.2] },
  { name: 'x² sur [−2 ; 2] (non injective)', fn: M.FUNCS.square, d: [-2, 2], x: 1, view: [-2.5, 4.5, -2.5, 4.5], bad: true },
];
function inverse(root) {
  const body = frame(root, 'Fonction réciproque : le miroir y = x',
    'Le graphe de f⁻¹ est le symétrique de celui de f par rapport à la droite y = x. Déplace le point M sur le graphe : son image M′ échange abscisse et ordonnée, et la tangente en M′ a pour pente 1/f′(x). « Refléter » plie le graphe sur le miroir.');
  const { fig, ctl, btns, out } = layout(body);
  const P = plot(fig, 'Graphe de f, droite y = x, graphe de la réciproque, point M et son symétrique avec leurs tangentes.');
  legend(fig, [['k-curve', 'graphe de f'], ['k-curve2', 'graphe de f⁻¹'], ['k-guide', 'miroir y = x']]);
  let C = INV_CASES[0], x = C.x, fold = 1;
  const anim = animator();
  choice(ctl, 'Fonction', INV_CASES.map(c => c.name), i => { anim.stop(); C = INV_CASES[i]; x = C.x; fold = 1; P.setView(...C.view); draw(); });
  const hM = handle(P, { label: 'Point M sur le graphe de f', get: () => [x, C.fn.f(x)], set: v => { x = clamp(v, C.d[0], C.d[1]); draw(); }, step: 0.02 });
  button(btns, 'Refléter (animé)', () => anim.run(1600, t => { fold = t; draw(); }));
  function draw() {
    P.clear('under', 'curve', 'over');
    const { x0, x1 } = P.view, [d0, d1] = C.d, f = C.fn.f;
    P.line(x0, x0, x1, x1, 'anw-mirror', 'under');
    P.curve(f, 'anw-curve', 'curve', d0, d1);
    // the folded graph: (u, f(u)) moves to (f(u), u) along its perpendicular to the mirror
    const pts = []; for (let i = 0; i <= 500; i++) { const u = d0 + (d1 - d0) * i / 500, v = f(u); if (Number.isFinite(v)) pts.push([P.X(u + (v - u) * fold), P.Y(v + (u - v) * fold)]); }
    if (pts.length > 1) P.add('curve', 'path', { d: 'M' + pts.map(p => p.map(c => clamp(c, -2000, 2000).toFixed(1)).join(',')).join('L'), class: 'anw-curve2' });
    const y = f(x), m = C.fn.df(x);
    P.line(x, y, y, x, 'anw-drop');
    P.slopeLine(x, y, m, 'anw-tan');
    if (fold === 1 && Math.abs(m) > 1e-9) P.slopeLine(y, x, 1 / m, 'anw-tan2');
    P.dot(y + (x - y) * (1 - fold), x + (y - x) * (1 - fold), 'anw-dot-s2', 5);
    P.text(x, y, 'M'); if (fold === 1) P.text(y, x, 'M′');
    hM.place();
    out.innerHTML = `<p>M = (${fmt(x)} ; ${fmt(y)}) et M′ = (${fmt(y)} ; ${fmt(x)}).</p>`
      + `<p>Pente en M : f′(${fmt(x)}) = ${fmt(m)} ; pente en M′ : ${Math.abs(m) < 1e-9 ? 'tangente verticale, f⁻¹ n’est pas dérivable en ' + fmt(y) : '(f⁻¹)′(' + fmt(y) + ') = 1/f′(' + fmt(x) + ') = ' + fmt(1 / m)}.</p>`
      + (C.bad ? '<p><span class="a1w-status is-no">✗ pas une fonction</span> : le symétrique coupe certaines verticales deux fois, car f n’est pas injective sur [−2 ; 2]. Il faut restreindre f à [0 ; 2] (ou à [−2 ; 0]).</p>' : '');
  }
  P.setView(...C.view); draw();
}

// ------------------------------------------------------------------ 5. secant to tangent (chapter 4)
const TAN_CASES = [
  { name: 'x² (dérivable partout)', fn: M.FUNCS.square, a: 1, free: true, view: [-2, 2.5, -1, 5] },
  { name: 'exp', fn: M.FUNCS.exp, a: 0, free: true, view: [-2.5, 2, -1, 5] },
  { name: '|x| en 0 (point anguleux)', fn: M.FUNCS.abs, a: 0, view: [-1.5, 1.5, -0.5, 1.5] },
  { name: '√x en 0 (tangente verticale)', fn: M.FUNCS.sqrt, a: 0, right: true, view: [-0.3, 2, -0.3, 1.5] },
  { name: 'x sin(1/x) en 0 (taux qui oscille)', fn: M.FUNCS.xSinInv, a: 0, view: [-0.5, 0.5, -0.5, 0.5] },
  { name: 'x² sin(1/x) en 0 (dérivable, f′ discontinue)', fn: M.FUNCS.x2SinInv, a: 0, d0: 0, view: [-0.5, 0.5, -0.3, 0.3] },
];
function tangent(root) {
  const body = frame(root, 'De la sécante à la tangente',
    'La sécante passe par A = (a, f(a)) et par le point d’abscisse a + h ; sa pente est le taux d’accroissement. Quand h tend vers 0, la sécante tend vers la tangente si et seulement si f est dérivable en a. Lance « h → 0 » des deux côtés et compare.');
  const { fig, ctl, btns, out } = layout(body);
  const P = plot(fig, 'Graphe de f, sécante entre a et a + h, tangente en a si elle existe.');
  legend(fig, [['k-curve', 'graphe de f'], ['k-sec', 'sécante'], ['k-tan', 'tangente']]);
  let C = TAN_CASES[0], a = C.a, h = 0.8;
  const anim = animator();
  choice(ctl, 'Fonction', TAN_CASES.map(c => c.name), i => { anim.stop(); C = TAN_CASES[i]; a = C.a; h = C.right ? 0.8 : 0.4; sH.set(hToS(h)); P.setView(...C.view); draw(); });
  // the slider is s in [-1, 1], h = sign(s) s² (fine near 0)
  const hToS = v => Math.sign(v) * Math.sqrt(Math.abs(v)), sToH = s => Math.sign(s) * Math.max(1e-4, s * s);
  const sH = slider(ctl, { label: 'Pas h', min: -1, max: 1, step: 0.001, value: hToS(h), show: s => fmt(sToH(s), 4), oninput: s => { anim.stop(); h = sToH(s); if (C.right && h < 0) h = -h; draw(); } });
  const hA = handle(P, { label: 'Point a (pour les fonctions dérivables partout)', get: () => [a, C.fn.f(a)], set: v => { if (!C.free) return; a = clamp(v, P.view.x0 + 0.1, P.view.x1 - 0.1); draw(); }, step: 0.05 });
  const toZero = sign => { const h0 = sign * (Math.abs(h) > 0.01 ? Math.abs(h) : 0.8); anim.run(3500, t => { h = h0 * (0.0015 / Math.abs(h0)) ** t; sH.set(hToS(h)); draw(); }); };
  button(btns, 'h → 0 par la droite', () => toZero(1));
  const left = button(btns, 'h → 0 par la gauche', () => toZero(-1));
  function draw() {
    P.clear('under', 'curve', 'over');
    const f = C.fn.f, fa = f(a), r = M.rate(f, a, h);
    P.curve(f, 'anw-curve');
    if (Number.isFinite(r)) P.slopeLine(a, fa, r, 'anw-sec');
    const d = C.d0 !== undefined && a === 0 ? C.d0 : C.fn.df(a);
    if (Number.isFinite(d)) P.slopeLine(a, fa, d, 'anw-tan');
    else if (C.right) P.line(a, P.view.y0, a, P.view.y1, 'anw-tan');
    P.dot(a, fa, 'anw-dot'); if (Number.isFinite(f(a + h))) P.dot(a + h, f(a + h), 'anw-dot-s1');
    P.text(a, fa, 'A', 'anw-lab', -16, -8);
    hA.el.style.display = C.free ? '' : 'none'; hA.place();
    left.disabled = !!C.right;
    const verdict = C.free ? `f′(${fmt(a)}) = ${fmt(d)}` : '';
    const notes = {
      abs: 'Le taux vaut 1 à droite et −1 à gauche : deux demi-tangentes, pas de dérivée en 0.',
      sqrt: 'Le taux 1/√h tend vers +∞ : tangente verticale, √ n’est pas dérivable en 0.',
      xSinInv: 'Le taux sin(1/h) oscille entre −1 et 1 sans limite : pas de dérivée, ni même de demi-tangente.',
      x2SinInv: 'Le taux h sin(1/h) tend vers 0 : f′(0) = 0. Pourtant, ailleurs, f′(x) = 2x sin(1/x) − cos(1/x) n’a pas de limite en 0.',
    }[Object.keys(M.FUNCS).find(k => M.FUNCS[k] === C.fn)];
    out.innerHTML = `<p>Taux d’accroissement (f(a + h) − f(a))/h = <strong>${fmt(r, 4)}</strong> pour h = ${fmt(h, 4)}.</p>`
      + (verdict ? `<p>Tangente : ${verdict}. Fais glisser A pour changer de point.</p>` : `<p>${notes}</p>`);
  }
  P.setView(...C.view); draw();
}

// ------------------------------------------------------------------ 6. Rolle and the mean value theorem (chapter 5)
const MVT_CASES = [
  { name: 'x³ − 3x', fn: { f: x => x ** 3 - 3 * x, df: x => 3 * x * x - 3 }, a: -1.8, b: 2.1, view: [-2.4, 2.6, -3, 4.5] },
  { name: 'sin x (Rolle sur [0 ; π])', fn: M.FUNCS.sin, a: 0, b: Math.PI, view: [-0.6, 7, -1.6, 1.6] },
  { name: 'eˣ', fn: M.FUNCS.exp, a: -1, b: 1.5, view: [-2, 2, -0.5, 5] },
  { name: '|x| (non dérivable en 0)', fn: M.FUNCS.abs, a: -1, b: 1.5, view: [-2, 2, -0.5, 2.2] },
];
function mvt(root) {
  const body = frame(root, 'Rolle et les accroissements finis',
    'Déplace les extrémités a et b. La corde a pour pente (f(b) − f(a))/(b − a) ; le théorème promet un point c entre a et b où la tangente lui est parallèle, si f est continue sur [a ; b] et dérivable sur ]a ; b[. « Balayer » fait glisser une tangente de a à b : regarde sa pente passer par celle de la corde.');
  const { fig, ctl, btns, out } = layout(body);
  const P = plot(fig, 'Graphe de f, corde entre a et b, tangentes parallèles à la corde aux points c.');
  legend(fig, [['k-curve', 'graphe de f'], ['k-sec', 'corde'], ['k-tan', 'tangente en c'], ['k-tan2', 'tangente qui balaie']]);
  let C = MVT_CASES[0], a = C.a, b = C.b, sweep = null;
  const anim = animator();
  choice(ctl, 'Fonction', MVT_CASES.map(c => c.name), i => { anim.stop(); sweep = null; C = MVT_CASES[i]; a = C.a; b = C.b; P.setView(...C.view); draw(); });
  const hA = handle(P, { label: 'Extrémité a', get: () => [a, C.fn.f(a)], set: v => { a = clamp(v, P.view.x0 + 0.05, b - 0.1); sweep = null; draw(); }, step: 0.05 });
  const hB = handle(P, { label: 'Extrémité b', get: () => [b, C.fn.f(b)], set: v => { b = clamp(v, a + 0.1, P.view.x1 - 0.05); sweep = null; draw(); }, step: 0.05 });
  button(btns, 'Balayer de a à b', () => anim.run(4000, t => { sweep = a + (b - a) * t; draw(); }, () => { sweep = null; draw(); }));
  button(btns, 'Rendre f(a) = f(b) (Rolle)', () => {
    // move b to the next point after a with the same value, when there is one in view
    const roots = M.solveAll(C.fn.f, C.fn.f(a), a + 0.05, P.view.x1 - 0.05, 1500);
    if (roots.length) { b = roots[0]; sweep = null; draw(); } else out.insertAdjacentHTML('beforeend', '<p>Aucun point b de la fenêtre ne donne f(b) = f(a) : déplace a.</p>');
  });
  function draw() {
    P.clear('under', 'curve', 'over');
    const f = C.fn.f, p = M.chordSlope(f, a, b);
    P.add('under', 'rect', { x: P.X(a), y: 0, width: P.X(b) - P.X(a), height: H, class: 'anw-strip' });
    P.curve(f, 'anw-curve');
    P.line(a, f(a), b, f(b), 'anw-sec');
    P.slopeLine(a, f(a), p, 'anw-sec-faint', 'under');
    const cs = M.mvtPoints(C.fn, a, b);
    cs.forEach(c => { P.slopeLine(c, f(c), p, 'anw-tan'); P.dot(c, f(c), 'anw-dot-sol', 5.5); P.text(c, f(c), 'c', 'anw-lab', -4, 18); });
    let swept = '';
    if (sweep !== null) {
      const m = C.fn.df(sweep);
      if (Number.isFinite(m)) { P.slopeLine(sweep, f(sweep), m, 'anw-tan2'); swept = `<p>Tangente qui balaie, en x = ${fmt(sweep, 2)} : pente ${fmt(m)} ${Math.abs(m - p) < Math.abs(p) * 0.03 + 0.03 ? '≈' : m > p ? '>' : '<'} ${fmt(p)}.</p>`; }
      P.dot(sweep, f(sweep), 'anw-dot-s2', 5);
    }
    hA.place(); hB.place();
    const rolle = Math.abs(f(a) - f(b)) < 1e-6;
    out.innerHTML = `<p>a = ${fmt(a)}, b = ${fmt(b)} ; pente de la corde ${fmt(p)}${rolle ? ' (f(a) = f(b) : c’est le cas de Rolle, on cherche f′(c) = 0)' : ''}.</p>`
      + (cs.length ? `<p><span class="a1w-status is-yes">✓ ${cs.length} point${cs.length > 1 ? 's' : ''} c</span> : ${cs.map(c => `c ≈ ${fmt(c, 4)}, f′(c) = ${fmt(C.fn.df(c))}`).join(' ; ')}.</p>`
        : `<p><span class="a1w-status is-no">✗ aucun point c</span> : f n’est pas dérivable en un point de ]a ; b[ (ici en 0), l’hypothèse manque et la conclusion tombe.</p>`) + swept;
  }
  P.setView(...C.view); draw();
}

// ------------------------------------------------------------------ 7. Taylor polynomials (chapter 5)
const TAY_VIEW = { exp: [-3, 3, -1, 8], sin: [-7, 7, -2.5, 2.5], cos: [-7, 7, -2.5, 2.5], ln1p: [-1.2, 3, -3, 2], geom: [-2.5, 1.2, -1, 6] };
const TAY_A = { exp: [-2, 2], sin: [-3, 3], cos: [-3, 3], ln1p: [-0.5, 1.5], geom: [-1.5, 0.5] };
function taylor(root) {
  const body = frame(root, 'Approcher une fonction par des polynômes',
    'Le polynôme de Taylor d’ordre n en a colle à f au voisinage de a, d’autant mieux que n est grand. Déplace le point x : la figure compare l’erreur réelle |f(x) − Tₙ(x)| à la majoration de Taylor-Lagrange M|x − a|ⁿ⁺¹/(n + 1)!, où M majore |f⁽ⁿ⁺¹⁾| entre a et x.');
  const { fig, ctl, btns, out } = layout(body);
  const P = plot(fig, 'Graphe de f et de son polynôme de Taylor Tₙ en a, point x et erreur en x.');
  legend(fig, [['k-curve', 'graphe de f'], ['k-curve2', 'polynôme Tₙ'], ['k-bad', 'erreur en x']]);
  const keys = Object.keys(M.TAYLOR);
  let key = 'exp', a = 0, n = 2, x = 1;
  const anim = animator();
  choice(ctl, 'Fonction', keys.map(k => M.TAYLOR[k].label), i => { anim.stop(); key = keys[i]; a = 0; x = key === 'geom' ? 0.6 : 1; sA.input.min = TAY_A[key][0]; sA.input.max = TAY_A[key][1]; sA.set(0); P.setView(...TAY_VIEW[key]); draw(); });
  const sN = slider(ctl, { label: 'Ordre n', min: 0, max: 14, step: 1, value: n, show: v => String(v), oninput: v => { n = v; draw(); } });
  const sA = slider(ctl, { label: 'Centre a', min: TAY_A.exp[0], max: TAY_A.exp[1], step: 0.05, value: a, oninput: v => { a = v; draw(); } });
  const hX = handle(P, { label: 'Point x', get: () => [x, M.TAYLOR[key].f(x)], set: v => { const [d0, d1] = M.TAYLOR[key].dom; x = clamp(v, Math.max(P.view.x0, d0 + 0.02), Math.min(P.view.x1, d1 - 0.02)); draw(); }, step: 0.05 });
  button(btns, 'Animer n de 0 à 14', () => anim.run(7000, t => { const k = Math.round(14 * t); if (k !== n) { n = k; sN.set(n); draw(); } }));
  function draw() {
    P.clear('under', 'curve', 'over');
    const F = M.TAYLOR[key], c = M.taylorCoeffs(F, a, n), T = u => M.taylorEval(c, a, u);
    P.line(a, P.view.y0, a, P.view.y1, 'anw-guide', 'under');
    P.curve(F.f, 'anw-curve'); P.curve(T, 'anw-curve2');
    const fx = F.f(x), tx = T(x), err = Math.abs(fx - tx), bound = M.lagrangeBound(F, a, n, x);
    P.line(x, fx, x, tx, 'anw-err'); P.dot(x, fx, 'anw-dot'); P.dot(a, F.f(a), 'anw-dot-sol', 4);
    hX.place();
    out.innerHTML = `<p>T<sub>${n}</sub>(x) = ${polyText(c, a)}</p>`
      + `<p>En x = ${fmt(x, 2)} : f(x) = ${fmt(fx, 6)}, T<sub>${n}</sub>(x) = ${fmt(tx, 6)}.</p>`
      + `<p>Erreur réelle ${sci(err)} ≤ majoration de Lagrange ${sci(bound)}.</p>`
      + (key === 'ln1p' && x > 1 ? '<p>Au-delà de x = 1, les polynômes de ln(1 + x) en 0 s’écartent quand n grandit : la majoration ne tend plus vers 0.</p>' : '')
      + (key === 'geom' && Math.abs(x - a) > 1 - a ? '<p>Loin du centre (|x − a| > 1 − a), les polynômes de 1/(1 − x) divergent : approcher ne marche que près de a.</p>' : '');
  }
  P.setView(...TAY_VIEW.exp); draw();
}
function sci(v) {
  if (!Number.isFinite(v)) return '+∞';
  if (v === 0) return '0';
  if (v >= 1e-3) return fmt(v, 4);
  const e = Math.floor(Math.log10(v)), m = v / 10 ** e;
  return `${fmt(m, 2)} × 10<sup>${String(e).replace('-', '−')}</sup>`;
}
function polyText(c, a) {
  const t = [], X = a === 0 ? 'x' : `(x ${a > 0 ? '−' : '+'} ${fmt(Math.abs(a), 2)})`;
  c.forEach((k, i) => {
    if (Math.abs(k) < 1e-12) return;
    const s = t.length ? (k < 0 ? ' − ' : ' + ') : (k < 0 ? '−' : ''), v = Math.abs(k);
    const coef = i === 0 || Math.abs(v - 1) > 1e-12 ? fmt(v, 4) : '';
    t.push(s + coef + (i === 0 ? '' : X + (i > 1 ? `<sup>${i}</sup>` : '')));
  });
  return t.join('') || '0';
}

// ------------------------------------------------------------------ 8. critical points and extrema of a family (chapter 5)
function extrema(root) {
  const body = frame(root, 'Points critiques et extrema d’une famille de fonctions',
    'Fais varier le paramètre λ : les points critiques (f′ = 0) apparaissent, se rejoignent ou disparaissent. La ligne de signes de f′ sous la figure dit lesquels sont des maxima ou des minima locaux. Déplace les bornes α et β du segment : le maximum et le minimum globaux se cherchent parmi les points critiques <em>et</em> les bornes.');
  const { fig, ctl, btns, out } = layout(body);
  const P = plot(fig, 'Graphe de f, points critiques marqués, segment [α ; β] et extrema globaux sur ce segment ; ligne de signes de f′.');
  const sign = document.createElement('div'); sign.className = 'anw-signs'; sign.setAttribute('aria-hidden', 'true'); fig.append(sign);
  fig.insertAdjacentHTML('beforeend', '<p class="anw-signs-cap" aria-hidden="true">Signe de f′ sous chaque abscisse du graphe.</p>');
  legend(fig, [['k-max', 'maximum local'], ['k-min', 'minimum local'], ['k-none', 'point critique sans extremum'], ['k-strip', 'segment [α ; β]']]);
  const keys = Object.keys(M.FAMILIES);
  let key = 'quartic', l = 1, al = -1.6, be = 1.8;
  const VIEW = { quartic: [-2.2, 2.2, -4.5, 5.5], cubic: [-2.6, 2.6, -5, 5], bump: [-3, 3, -1.6, 1.6] };
  const anim = animator();
  choice(ctl, 'Famille', keys.map(k => 'f(x) = ' + M.FAMILIES[k].label), i => { anim.stop(); key = keys[i]; al = VIEW[key][0] * 0.75; be = VIEW[key][1] * 0.8; if (key === 'bump' && l <= 0) l = 0.5; sL.input.min = key === 'bump' ? 0.05 : -2; sL.set(l); P.setView(...VIEW[key]); draw(); });
  const sL = slider(ctl, { label: 'Paramètre λ', min: -2, max: 2, step: 0.01, value: l, oninput: v => { l = v; draw(); } });
  button(btns, 'Animer λ', () => { const lo = Number(sL.input.min); anim.run(6000, t => { l = lo + (2 - lo) * (0.5 - 0.5 * Math.cos(2 * Math.PI * t)); sL.set(l); draw(); }); });
  const f = x => M.FAMILIES[key].f(l, x), df = x => M.FAMILIES[key].df(l, x);
  const hA = handle(P, { label: 'Borne α du segment', get: () => [al, P.view.y0 + 0.4], set: v => { al = clamp(v, P.view.x0, be - 0.1); draw(); }, step: 0.05, cls: 'is-delta' });
  const hB = handle(P, { label: 'Borne β du segment', get: () => [be, P.view.y0 + 0.4], set: v => { be = clamp(v, al + 0.1, P.view.x1); draw(); }, step: 0.05, cls: 'is-delta' });
  function draw() {
    P.clear('under', 'curve', 'over');
    const { x0, x1, y0, y1 } = P.view;
    P.add('under', 'rect', { x: P.X(al), y: P.Y(y1), width: P.X(be) - P.X(al), height: P.Y(y0) - P.Y(y1), class: 'anw-strip' });
    P.curve(f, 'anw-curve');
    const crit = M.criticalPoints(df, x0, x1);
    const NAME = { max: 'maximum local', min: 'minimum local', none: 'pas d’extremum' };
    crit.forEach(c => { P.dot(c.x, f(c.x), 'anw-crit is-' + c.kind, 6); });
    // global extrema on [α, β]: critical points inside, and the bounds
    const cand = [al, be, ...crit.map(c => c.x).filter(x => x > al && x < be)];
    const vals = cand.map(x => f(x)), hi = Math.max(...vals), lo = Math.min(...vals);
    cand.forEach((x, i) => { if (Math.abs(vals[i] - hi) < 1e-9) P.text(x, vals[i], 'max', 'anw-lab is-max', -12, -12); if (Math.abs(vals[i] - lo) < 1e-9) P.text(x, vals[i], 'min', 'anw-lab is-min', -12, 22); });
    hA.place(); hB.place();
    // sign line of f'
    const cuts = [x0, ...crit.map(c => c.x), x1];
    sign.innerHTML = cuts.slice(1).map((r, i) => { const m = (cuts[i] + r) / 2, s = df(m); return `<span style="flex:${(r - cuts[i]).toFixed(3)}" class="${s > 0 ? 'is-pos' : 'is-neg'}">${s > 0 ? '+' : '−'}</span>`; }).join('');
    out.innerHTML = `<p>λ = ${fmt(l, 2)} : ${crit.length ? crit.length + ' point' + (crit.length > 1 ? 's' : '') + ' critique' + (crit.length > 1 ? 's' : '') : 'aucun point critique'}.</p>`
      + (crit.length ? `<ul>${crit.map(c => `<li>x = ${fmt(c.x, 3)}, f(x) = ${fmt(f(c.x), 3)} : ${NAME[c.kind]}</li>`).join('')}</ul>` : '')
      + `<p>Sur [${fmt(al, 2)} ; ${fmt(be, 2)}] : maximum ${fmt(hi, 3)}, minimum ${fmt(lo, 3)}${[al, be].some(x => Math.abs(f(x) - hi) < 1e-9 || Math.abs(f(x) - lo) < 1e-9) ? ', l’un au moins atteint en une borne, où f′ n’a pas à s’annuler' : ''}.</p>`;
  }
  P.setView(...VIEW[key]); draw();
}

export const WIDGETS = { epsdelta, sequences, ivt, inverse, tangent, mvt, taylor, extrema };
export function mountAll(scope = document) {
  for (const el of scope.querySelectorAll('[data-a1-widget]')) {
    const make = WIDGETS[el.dataset.a1Widget];
    if (!make || el.dataset.mounted) continue;
    el.dataset.mounted = '1';
    try { make(el); } catch (e) { el.textContent = 'Cette figure n’a pas pu se charger.'; console.error(e); }
  }
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mountAll()); else mountAll();
}
