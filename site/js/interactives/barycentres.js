// Workshop « Barycentres et lignes de niveau » (Malagasy Terminale C chapter 5, T11 S chapter 14). Three ways in: the
// barycentre of two to four weighted points (G, the weighted vectors that add up to zero from G, f(M) = m MG, the
// associativity), the level lines of φ(M) = Σ αᵢ MAᵢ² (circle, point or empty when m ≠ 0, a line when m = 0), and the
// locus MA · MB = k. Then a guided activity and a self-check (QCM). mount(host).
import * as B from './bary-model.js';
import { el, plane, grid, label, lineEnds, draggable, snap, clamp, frame, guide, qcm, n, eqn, cx, paren } from './kit.js';

const VIEW = { x0: -6, x1: 6, y0: -4, y1: 6, scale: 40 };
const NAMES = ['A', 'B', 'C', 'D'], GREEK = ['α', 'β', 'γ', 'δ'];
const MODES = [
  ['bary', 'Barycentre'],
  ['level', 'Lignes de niveau'],
  ['dot', 'MA · MB = k'],
];
const WEIGHTS = {
  bary: [
    { t: 'Milieu de [AB]', count: 2, w: [1, 1] },
    { t: 'Poids 1 et 3', count: 2, w: [1, 3] },
    { t: 'Poids 2 et −1', count: 2, w: [2, -1] },
    { t: 'Centre de gravité', count: 3, w: [1, 1, 1] },
    { t: 'Somme nulle', count: 3, w: [1, 1, -2] },
  ],
  level: [
    { t: 'MA² + MB²', count: 2, w: [1, 1] },
    { t: '2MA² + MB²', count: 2, w: [2, 1] },
    { t: 'MA² − MB²', count: 2, w: [1, -1] },
    { t: 'MA² − 2MB²', count: 2, w: [1, -2] },
    { t: '2MA² + MB² − 3MC²', count: 3, w: [2, 1, -3] },
  ],
};
const defaults = () => ({
  mode: 'bary', count: 3,
  P: [[-3, 0], [2, 0], [0, 4], [4, 3]],
  w: [1, 1, 2, 1],
  M: [-2, 3], showM: true, chain: true, assoc: false, contours: true,
  k: 20, kDot: 0,
});
const sameP = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;
const pt = (p) => `(${n(p[0])} ; ${n(p[1])})`;
const is = (a, b) => Math.abs(a - b) < 1e-9;
const pn = (x) => paren(n(x));
// a coefficient in front of a letter: 1 and −1 are not written
const coef = (x) => (is(x, 1) ? '' : is(x, -1) ? '−' : n(x));
// α MA² + β MB² … as the course writes it
export function phiText(w, sq = true) {
  let s = '';
  w.forEach((a, i) => {
    if (is(a, 0)) return;
    const v = `M${NAMES[i]}${sq ? '²' : ''}`, c = Math.abs(a), t = is(c, 1) ? v : `${n(c)}${v}`;
    s += s ? ` ${a < 0 ? '−' : '+'} ${t}` : `${a < 0 ? '−' : ''}${t}`;
  });
  return s || '0';
}
// the level line in words
export function levelText(L) {
  if (L.kind === 'circle') return `le cercle de centre G${pt(L.centre)} et de rayon √a ${eqn(L.radius)}`;
  if (L.kind === 'point') return 'le seul point G';
  if (L.kind === 'empty') return 'l’ensemble vide';
  if (L.kind === 'line') return `la droite perpendiculaire à v d’affixe ${cx(L.v).text}, passant par ${pt(L.point)}`;
  if (L.kind === 'plane') return 'le plan tout entier (φ est constante)';
  return 'l’ensemble vide (φ est constante, différente de k)';
}

export const QUESTIONS = [
  { id: 'ratio-13', q: 'G est le barycentre de (A, 1) et (B, 3). Alors :', choices: ['AG = 3/4 AB', 'AG = 1/4 AB', 'AG = 3 AB', 'AG = 1/3 AB'], answer: 0, why: 'G est le barycentre de (A, α), (B, β) si et seulement si AG = β/(α + β) AB, ici 3/(1 + 3) = 3/4 (en vecteurs).' },
  { id: 'ratio-2m1', q: 'G est le barycentre de (A, 2) et (B, −1). Alors G est :', choices: ['le symétrique de B par rapport à A', 'le milieu de [AB]', 'le symétrique de A par rapport à B', 'sur le segment [AB]'], answer: 0, why: 'AG = β/(α + β) AB = −1/1 AB = −AB (en vecteurs) : A est le milieu de [BG].' },
  { id: 'exists', q: 'Le système (A₁, α₁), …, (Aₙ, αₙ) admet un barycentre si et seulement si :', choices: ['α₁ + α₂ + ⋯ + αₙ ≠ 0', 'tous les poids sont positifs', 'les points sont distincts', 'tous les poids sont non nuls'], answer: 0, why: 'Σ αᵢ GAᵢ = 0 s’écrit m AG = Σ αᵢ AAᵢ avec m = Σ αᵢ : une solution unique quand m ≠ 0.' },
  { id: 'centroid', q: 'L’isobarycentre de trois points non alignés A, B, C est :', choices: ['le centre de gravité du triangle ABC', 'le centre du cercle circonscrit', 'l’orthocentre', 'le centre du cercle inscrit'], answer: 0, why: 'Avec des poids égaux, G est aux deux tiers de chaque médiane à partir du sommet : c’est le centre de gravité, point de concours des médianes.' },
  { id: 'coords', q: 'A(1 ; −1), B(2 ; 1). Le barycentre de (A, 1) et (B, −2) a pour coordonnées :', choices: ['(3 ; 3)', '(−3 ; −3)', '(1 ; 1)', '(3/2 ; 0)'], answer: 0, why: 'x = (1 × 1 − 2 × 2)/(1 − 2) = 3 et y = (1 × (−1) − 2 × 1)/(1 − 2) = 3. C’est l’exemple du cours.' },
  { id: 'assoc', q: 'G est le barycentre de (A, 1), (B, 1), (C, 2) et I est le milieu de [AB]. Alors G est :', choices: ['le milieu de [IC]', 'le centre de gravité de ABC', 'le point I', 'le milieu de [AC]'], answer: 0, why: 'Associativité : on remplace (A, 1), (B, 1) par (I, 2). G est le barycentre de (I, 2) et (C, 2), donc le milieu de [IC].' },
  { id: 'f-m', q: 'Si m = Σ αᵢ ≠ 0 et G est le barycentre, la fonction vectorielle de Leibniz vérifie :', choices: ['f(M) = m MG', 'f(M) = MG', 'f(M) = 0 pour tout M', 'f(M) = m GM'], answer: 0, why: 'f(M) = f(N) + m MN pour tous M, N ; avec N = G, f(G) = 0 donne f(M) = m MG.' },
  { id: 'f-zero', q: 'Si Σ αᵢ = 0, la fonction f(M) = Σ αᵢ MAᵢ est :', choices: ['un vecteur constant', 'nulle en un seul point', 'toujours nulle', 'égale à m MG'], answer: 0, why: 'f(M) = f(N) + m MN avec m = 0 : f(M) = f(N) pour tous M, N.' },
  { id: 'phi-reduce', q: 'G est le barycentre de (A, 2) et (B, 1). Alors 2MA² + MB² est égal à :', choices: ['3MG² + 2GA² + GB²', '3MG²', '2MG² + GB²', '3MG² − 2GA² − GB²'], answer: 0, why: 'φ(M) = m MG² + φ(G) avec m = 3 et φ(G) = 2GA² + GB² : on développe MAᵢ² = (MG + GAᵢ)², le terme croisé 2 MG · Σ αᵢ GAᵢ est nul.' },
  { id: 'median', q: 'AB = 4 et I est le milieu de [AB]. L’ensemble des points M tels que MA² + MB² = 18 est :', choices: ['le cercle de centre I et de rayon √5', 'le cercle de centre I et de rayon 3', 'le point I', 'l’ensemble vide'], answer: 0, why: 'Théorème de la médiane : MA² + MB² = 2MI² + AB²/2 = 2MI² + 8. Donc MI² = 5.' },
  { id: 'difference', q: 'A ≠ B. L’ensemble des points M tels que MA² − MB² = k est :', choices: ['une droite perpendiculaire à (AB)', 'un cercle de centre le milieu de [AB]', 'une droite parallèle à (AB)', 'vide ou un point'], answer: 0, why: 'Les poids 1 et −1 ont une somme nulle : MA² − MB² = 2 MI · BA (I milieu de [AB]), et la ligne de niveau est une droite orthogonale à AB.' },
  { id: 'right-angle', q: 'L’ensemble des points M tels que MA · MB = 0 (produit scalaire) est :', choices: ['le cercle de diamètre [AB]', 'la médiatrice de [AB]', 'la droite (AB)', 'le point milieu de [AB]'], answer: 0, why: 'MA · MB = MI² − AB²/4 : MA · MB = 0 donne MI = AB/2. C’est aussi l’ensemble des M qui voient [AB] sous un angle droit (avec A et B).' },
  { id: 'dot-empty', q: 'AB = 6. L’ensemble des points M tels que MA · MB = −10 est :', choices: ['l’ensemble vide', 'le milieu I de [AB]', 'un cercle de rayon 1', 'une droite'], answer: 0, why: 'MI² = k + AB²/4 = −10 + 9 = −1 < 0 : aucun point. Avec k = −9 on trouverait le seul point I.' },
];

export function mount(host) {
  const body = frame(host, {
    title: 'Atelier : barycentres et lignes de niveau',
    intro: 'Place les points, règle les poids, et regarde où se met le barycentre G. Puis trace les lignes de niveau de φ(M) = Σ αᵢ MAᵢ² et de MA · MB.',
  });
  let st = defaults();
  body.innerHTML = `
    <div class="ix-tabs" role="tablist" aria-label="Que manipuler">${MODES.map(([m, t]) => `<button type="button" role="tab" data-mode="${m}" aria-selected="${m === st.mode}">${t}</button>`).join('')}</div>
    <div class="ix-grid2">
      <div class="ix-fig">
        <svg class="ix-plane" role="img" aria-label="Repère avec les points pondérés, le barycentre G et le point M"></svg>
        <p class="ix-legend" data-legend></p>
      </div>
      <div class="ix-controls"><div data-ctl></div><div data-out></div></div>
    </div>
    <div class="ix-below"><div data-guide></div><div data-qcm></div></div>`;
  const svg = body.querySelector('svg'), ctl = body.querySelector('[data-ctl]'), out = body.querySelector('[data-out]');
  const pl = plane(svg, VIEW);
  const gGrid = el('g', {}, svg), gCont = el('g', {}, svg), gLines = el('g', {}, svg), gVec = el('g', {}, svg), gLab = el('g', {}, svg), gHandles = el('g', {}, svg);
  grid(gGrid, pl);

  const g25 = (p) => [snap(clamp(p[0], VIEW.x0 + 0.25, VIEW.x1 - 0.25), 0.25), snap(clamp(p[1], VIEW.y0 + 0.25, VIEW.y1 - 0.25), 0.25)];
  const nPts = () => (st.mode === 'dot' ? 2 : st.count);
  const handles = [
    ...NAMES.map((nm, i) => ({ id: nm, label: `Point ${nm}`, at: () => st.P[i], set: (p) => { st.P[i] = g25(p); }, hidden: () => i >= nPts(), valuetext: () => pt(st.P[i]) })),
    { id: 'M', label: 'Point M', cls: 'is-img', at: () => st.M, set: (p) => { st.M = g25(p); }, hidden: () => st.mode === 'bary' && !st.showM, valuetext: () => pt(st.M) },
  ];
  const drag = draggable(svg, pl, gHandles, handles, () => update());

  // ------------------------------------------------ controls
  const slider = (key, text, min, max, step, value) => `<label class="ix-field"><span><span>${text}</span><output data-o="${key}"></output></span><input type="range" data-r="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  const checkbox = (key, text) => `<label><input type="checkbox" data-t="${key}" ${st[key] ? 'checked' : ''}> ${text}</label>`;
  function controls() {
    body.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === st.mode)));
    let h = '';
    if (st.mode !== 'dot') {
      h += `<div class="ix-seg" role="group" aria-label="Nombre de points">${[2, 3, 4].map((c) => `<button type="button" data-count="${c}" aria-pressed="${st.count === c}">${c} points</button>`).join('')}</div>`;
      h += st.P.slice(0, st.count).map((_, i) => slider(`w${i}`, `Poids ${GREEK[i]} de ${NAMES[i]}`, -4, 4, 0.5, st.w[i])).join('');
      h += `<div class="ix-chips">${WEIGHTS[st.mode].map((p, i) => `<button type="button" data-preset="${i}">${p.t}</button>`).join('')}</div>`;
    }
    if (st.mode === 'bary') h += `<div class="ix-checks">${checkbox('chain', 'Les vecteurs αᵢ GAᵢ mis bout à bout')}${checkbox('showM', 'Un point M et f(M) = Σ αᵢ MAᵢ')}${st.count > 2 ? checkbox('assoc', 'Associativité (barycentres partiels)') : ''}</div>`;
    if (st.mode === 'level') h += slider('k', 'Niveau k', -60, 60, 1, st.k) + `<div class="ix-checks">${checkbox('contours', 'D’autres lignes de niveau, en fin')}</div>`;
    if (st.mode === 'dot') h += `<p class="ix-small">MA · MB est le produit scalaire des vecteurs MA et MB. Avec I milieu de [AB] : MA · MB = MI² − AB²/4.</p>` + slider('kDot', 'Valeur k', -20, 20, 0.5, st.kDot);
    h += '<p><button type="button" class="ix-btn is-quiet" data-reset>Revenir au départ</button></p>';
    ctl.innerHTML = h;
    outputs();
  }
  function outputs() {
    ctl.querySelectorAll('[data-o]').forEach((o) => {
      const key = o.dataset.o;
      o.textContent = key[0] === 'w' ? n(st.w[Number(key.slice(1))]) : n(st[key]);
    });
    ctl.querySelectorAll('[data-r]').forEach((r) => { const key = r.dataset.r; r.value = String(key[0] === 'w' ? st.w[Number(key.slice(1))] : st[key]); });
  }
  body.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mode]');
    if (m) { st.mode = m.dataset.mode; controls(); update(); return; }
    const c = e.target.closest('[data-count]');
    if (c) { st.count = Number(c.dataset.count); controls(); update(); return; }
    const p = e.target.closest('[data-preset]');
    if (p) { const q = WEIGHTS[st.mode][Number(p.dataset.preset)]; st.count = q.count; q.w.forEach((v, i) => { st.w[i] = v; }); controls(); update(); return; }
    if (e.target.closest('[data-reset]')) { const mode = st.mode; st = defaults(); st.mode = mode; controls(); update(); }
  });
  body.addEventListener('input', (e) => {
    const r = e.target.dataset?.r, t = e.target.dataset?.t;
    if (r) { const v = Number(e.target.value); if (r[0] === 'w') st.w[Number(r.slice(1))] = v; else st[r] = v; outputs(); }
    else if (t) { st[t] = e.target.checked; }
    else return;
    update();
  });

  // ------------------------------------------------ drawing
  const seg = (p, q, cls, g = gLines) => { const [x1, y1] = pl.P(p), [x2, y2] = pl.P(q); return el('line', { x1, y1, x2, y2, class: cls }, g); };
  const dot = (p, cls, r = 5, g = gLines) => { const [x, y] = pl.P(p); el('circle', { cx: x, cy: y, r, class: cls }, g); };
  function arrow(p, q, cls) {
    const [x1, y1] = pl.P(p), [x2, y2] = pl.P(q), L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 1) return;
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = Math.min(11, L / 2);
    el('line', { x1, y1, x2: x2 - ux * h * 0.6, y2: y2 - uy * h * 0.6, class: `ix-vec ${cls}` }, gVec);
    el('polygon', { points: `${x2},${y2} ${x2 - ux * h - uy * h * 0.45},${y2 - uy * h + ux * h * 0.45} ${x2 - ux * h + uy * h * 0.45},${y2 - uy * h - ux * h * 0.45}`, class: `ix-vec-head ${cls}` }, gVec);
  }
  const circle = (c, r, cls, g = gLines) => { const [x, y] = pl.P(c); el('circle', { cx: x, cy: y, r: r * VIEW.scale, class: cls }, g); };
  const fullLine = (p, d, cls, g = gLines) => { const [a, b] = lineEnds(pl, p, d); seg(a, b, cls, g); };
  function pointLabels(count, withWeights) {
    for (let i = 0; i < count; i++) label(gLab, pl, st.P[i], withWeights ? `${NAMES[i]} (${n(st.w[i])})` : NAMES[i], '', 10, -10);
  }

  let L = null, D = null, G = null;
  function draw() {
    [gCont, gLines, gVec, gLab].forEach((g) => g.replaceChildren());
    const P = st.P.slice(0, nPts()), w = st.w.slice(0, nPts());
    if (st.mode === 'bary') {
      G = B.barycentre(P, w);
      if (st.count === 3) [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => seg(P[i], P[j], 'ix-link'));
      if (st.count === 2 || st.count === 4) fullLine(P[0], [P[1][0] - P[0][0], P[1][1] - P[0][1]], 'ix-link');
      if (st.assoc && st.count > 2) {
        const H = B.barycentre(P.slice(0, 2), w.slice(0, 2)), K = B.barycentre(P.slice(2), w.slice(2));
        if (H) { dot(H, 'ix-centre is-two', 4); label(gLab, pl, H, `H (${n(w[0] + w[1])})`, 'is-two', 10, 18); }
        if (K && st.count === 4) { dot(K, 'ix-centre is-two', 4); label(gLab, pl, K, `K (${n(w[2] + w[3])})`, 'is-two', 10, 18); }
        const K2 = st.count === 4 ? K : P[2];
        if (H && K2) fullLine(H, [K2[0] - H[0], K2[1] - H[1]], 'ix-axisline is-second');
      }
      if (G && st.chain) { const C = B.chain(P, w, G); for (let i = 0; i < P.length; i++) arrow(C[i], C[i + 1], `is-c${i}`); }
      if (st.showM) {
        const f = B.leibnizVector(P, w, st.M);
        arrow(st.M, [st.M[0] + f[0], st.M[1] + f[1]], 'is-f');
        if (G) seg(st.M, G, 'ix-ray');
        label(gLab, pl, st.M, 'M', 'is-img', -18, -10);
      }
      if (G) { dot(G, 'ix-centre', 6); label(gLab, pl, G, 'G', 'is-c', 10, 20); }
      pointLabels(P.length, true);
    } else if (st.mode === 'level') {
      L = B.levelLine(P, w, st.k);
      if (st.contours) {
        if (L.m !== 0) for (let r = 1; r <= 12; r++) circle(L.G, r, 'ix-contour', gCont);
        else if (L.kind === 'line') { const vv = Math.hypot(...L.v); for (let j = -12; j <= 12; j++) fullLine([L.point[0] + (j * L.v[0]) / vv, L.point[1] + (j * L.v[1]) / vv], L.dir, 'ix-contour', gCont); }
      }
      if (L.kind === 'circle') circle(L.centre, L.radius, 'ix-level');
      if (L.kind === 'point') dot(L.centre, 'ix-level-pt', 7);
      if (L.kind === 'line') { fullLine(L.point, L.dir, 'ix-level'); arrow(L.point, [L.point[0] + L.v[0] / Math.max(1, Math.hypot(...L.v) / 2), L.point[1] + L.v[1] / Math.max(1, Math.hypot(...L.v) / 2)], 'is-f'); }
      if (L.G) { dot(L.G, 'ix-centre', 5); label(gLab, pl, L.G, 'G', 'is-c', 10, 20); }
      label(gLab, pl, st.M, 'M', 'is-img', -18, -10);
      pointLabels(P.length, true);
    } else {
      D = B.dotLocus(P[0], P[1], st.kDot);
      seg(P[0], P[1], 'ix-link'); seg(st.M, P[0], 'ix-ray'); seg(st.M, P[1], 'ix-ray');
      if (D.kind === 'circle') circle(D.centre, D.radius, 'ix-level');
      if (D.kind === 'point') dot(D.centre, 'ix-level-pt', 7);
      dot(D.I, 'ix-centre', 4); label(gLab, pl, D.I, 'I', 'is-c', 8, 18);
      label(gLab, pl, st.M, 'M', 'is-img', -18, -10);
      pointLabels(2, false);
    }
    drag.draw();
    body.querySelector('[data-legend]').innerHTML = st.mode === 'bary'
      ? '<span class="ix-sw src"></span>points pondérés, entre parenthèses leur poids'
      : '<span class="ix-sw img"></span>la ligne de niveau choisie';
  }

  // ------------------------------------------------ reading
  const table = (rows) => `<table class="ix-table"><tbody>${rows.map(([h, v]) => `<tr><th scope="row">${h}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
  function readout() {
    const P = st.P.slice(0, nPts()), w = st.w.slice(0, nPts()), m = B.mass(w), rows = [];
    if (st.mode === 'bary') {
      const sys = P.map((_, i) => `(${NAMES[i]}, ${n(w[i])})`).join(', ');
      rows.push(['Système', sys]);
      rows.push(['Somme des poids', `m = ${w.map((a) => n(a)).join(' + ').replace(/\+ −/g, '− ')} ${eqn(m)}`]);
      if (!G) {
        rows.push(['Barycentre', 'm = 0 : le système n’a pas de barycentre.']);
        rows.push(['f(M)', `f(M) = Σ αᵢ MAᵢ est le même vecteur pour tout M : ${cx(B.leibnizVector(P, w, [0, 0])).text}. Déplace M pour le voir.`]);
      } else {
        const xs = P.map((p, i) => `${pn(w[i])} × ${pn(p[0])}`).join(' + '), ys = P.map((p, i) => `${pn(w[i])} × ${pn(p[1])}`).join(' + ');
        rows.push(['Barycentre G', `x<sub>G</sub> = (${xs}) / ${pn(m)} ${eqn(G[0])}<br>y<sub>G</sub> = (${ys}) / ${pn(m)} ${eqn(G[1])}`]);
        if (P.length === 2) {
          const t = B.ratioOnLine(w[0], w[1]);
          rows.push(['Position', `AG = β/(α + β) AB = ${coef(t)}AB (vecteurs) : G est ${t > 1e-9 && t < 1 - 1e-9 ? 'entre A et B' : is(t, 0) ? 'en A' : is(t, 1) ? 'en B' : 'hors du segment [AB]'}${is(t, 0.5) ? ', au milieu' : ''}.`]);
        }
        if (P.length === 3 && is(w[0], w[1]) && is(w[1], w[2])) rows.push(['Poids égaux', 'G est l’isobarycentre : le centre de gravité du triangle ABC.']);
        rows.push(['Définition', `${phiText(w, false).replace(/M/g, 'G')} = 0 (vecteurs) : mis bout à bout depuis G, ils reviennent en G.`]);
        if (st.showM) rows.push(['f(M)', `f(M) = Σ αᵢ MAᵢ = m MG = ${coef(m)}MG, d’affixe ${cx(B.leibnizVector(P, w, st.M)).text}`]);
        if (st.assoc && P.length > 2) {
          const H = B.barycentre(P.slice(0, 2), w.slice(0, 2));
          rows.push(['Associativité', H ? `H, barycentre de (A, ${n(w[0])}) et (B, ${n(w[1])}), est en ${pt(H)} ; G est le barycentre de (H, ${n(w[0] + w[1])}) et des autres points, donc sur la droite en tirets.` : 'α + β = 0 : (A, α) et (B, β) n’ont pas de barycentre partiel ; regroupe d’autres points.']);
        }
      }
    } else if (st.mode === 'level') {
      rows.push(['Fonction', `φ(M) = ${phiText(w)}`]);
      rows.push(['Somme des poids', `m ${eqn(m)}`]);
      const phiM = B.leibnizScalar(P, w, st.M);
      if (L.m !== 0) {
        rows.push(['Réduction', `G${pt(L.G)}, φ(G) ${eqn(L.phiG)}, et φ(M) = ${coef(m)}MG² + ${n(L.phiG)}`.replace('+ −', '− ')]);
        rows.push(['φ(M) = k', `MG² = (k − φ(G)) / m = (${n(st.k)} − ${pn(L.phiG)}) / ${pn(m)} : a ${eqn(L.a)}`]);
      } else {
        rows.push(['Réduction', `m = 0 : v = Σ αᵢ OAᵢ d’affixe ${cx(L.v).text}, et φ(M) = 2 MO · v + φ(O) avec φ(O) ${eqn(L.phiO)}`]);
      }
      rows.push(['Ligne de niveau k', `${levelText(L)}`]);
      rows.push(['Point M', `φ(M) ${eqn(phiM)} : M ${is(phiM, st.k) ? 'est' : 'n’est pas'} sur la ligne de niveau ${n(st.k)}`]);
    } else {
      const v = B.scalarMAMB(P[0], P[1], st.M), AB2 = (P[1][0] - P[0][0]) ** 2 + (P[1][1] - P[0][1]) ** 2;
      rows.push(['Milieu I', `I${pt(D.I)}, AB² ${eqn(AB2)}`]);
      rows.push(['MA · MB = k', `MI² = k + AB²/4 = ${n(st.kDot)} + ${n(AB2 / 4)} ${eqn(D.r2)}`]);
      rows.push(['Lieu', D.kind === 'circle' ? `le cercle de centre I et de rayon ${n(D.radius)}${is(st.kDot, 0) ? ' : le cercle de diamètre [AB]' : ''}` : D.kind === 'point' ? 'le seul point I' : 'l’ensemble vide']);
      rows.push(['Point M', `MA · MB ${eqn(v)}`]);
    }
    out.innerHTML = table(rows);
  }

  function update() { draw(); readout(); tasks.check(); }

  // ------------------------------------------------ guided activity and QCM
  const w2 = () => st.w.slice(0, st.count);
  const TASKS = [
    { title: 'Le milieu.', text: 'Avec deux points, règle les poids pour que G soit le milieu de [AB].', go: () => { st.mode = 'bary'; st.count = 2; st.w[0] = 1; st.w[1] = 3; controls(); update(); }, goal: () => st.mode === 'bary' && st.count === 2 && G && sameP(G, [(st.P[0][0] + st.P[1][0]) / 2, (st.P[0][1] + st.P[1][1]) / 2]), done: 'Il faut α = β (non nuls) : AG = β/(α + β) AB = 1/2 AB.', hint: 'Deux poids égaux, par exemple 2 et 2.' },
    { title: 'Hors du segment.', text: 'Toujours avec deux points, fais sortir G du segment [AB].', go: () => { st.mode = 'bary'; st.count = 2; controls(); update(); }, goal: () => { if (st.mode !== 'bary' || st.count !== 2 || !G) return false; const t = B.ratioOnLine(st.w[0], st.w[1]); return t < -1e-9 || t > 1 + 1e-9; }, done: 'G est hors de [AB] quand les poids sont de signes contraires : alors β/(α + β) est négatif ou plus grand que 1.', hint: 'Mets un poids négatif.' },
    { title: 'Le centre de gravité.', text: 'Avec trois points, fais de G le centre de gravité du triangle ABC.', go: () => { st.mode = 'bary'; st.count = 3; controls(); update(); }, goal: () => st.mode === 'bary' && st.count === 3 && G && sameP(G, [(st.P[0][0] + st.P[1][0] + st.P[2][0]) / 3, (st.P[0][1] + st.P[1][1] + st.P[2][1]) / 3]), done: 'Trois poids égaux : G est l’isobarycentre, aux deux tiers de chaque médiane depuis le sommet.', hint: 'Les trois poids doivent être égaux.' },
    { title: 'Plus de barycentre.', text: 'Rends la somme des poids nulle (sans que tous soient nuls). Puis déplace M : que fait f(M) ?', go: () => { st.mode = 'bary'; st.showM = true; controls(); update(); }, goal: () => st.mode === 'bary' && st.showM && is(B.mass(w2()), 0) && w2().some((a) => !is(a, 0)), done: 'm = 0 : G n’existe pas, et f(M) = Σ αᵢ MAᵢ est le même vecteur pour tous les points M.', hint: 'Par exemple 1, 1 et −2 avec trois points.' },
    { title: 'Un seul point.', text: 'Dans « Lignes de niveau », avec 2MA² + MB², choisis k pour que la ligne de niveau soit réduite au point G.', go: () => { st.mode = 'level'; st.count = 2; st.w[0] = 2; st.w[1] = 1; st.P[0] = [-3, 0]; st.P[1] = [3, 0]; controls(); update(); }, goal: () => st.mode === 'level' && L && L.kind === 'point', done: 'k = φ(G) donne a = 0 : la ligne de niveau est {G}. Pour k plus grand c’est un cercle de centre G, pour k plus petit l’ensemble vide.', hint: 'Lis φ(G) dans le tableau, puis règle k sur cette valeur.' },
    { title: 'Une droite.', text: 'Toujours dans « Lignes de niveau », choisis des poids pour que les lignes de niveau soient des droites.', go: () => { st.mode = 'level'; controls(); update(); }, goal: () => st.mode === 'level' && L && L.kind === 'line', done: 'Quand m = 0 (par exemple MA² − MB²), φ(M) = 2 MO · v + φ(O) : les lignes de niveau sont des droites perpendiculaires à v.', hint: 'Il faut que la somme des poids soit nulle.' },
    { title: 'Un angle droit.', text: 'Dans « MA · MB = k », trouve k pour que le lieu soit le cercle de diamètre [AB]. Promène M dessus et regarde l’angle AMB.', go: () => { st.mode = 'dot'; st.kDot = 3; controls(); update(); }, goal: () => st.mode === 'dot' && is(st.kDot, 0) && D && D.kind === 'circle', done: 'k = 0 : MI² = AB²/4, donc MI = AB/2. Les points M du cercle voient [AB] sous un angle droit.', hint: 'MA · MB = 0 veut dire que MA et MB sont orthogonaux.' },
  ];
  const tasks = guide(body.querySelector('[data-guide]'), TASKS);
  qcm(body.querySelector('[data-qcm]'), QUESTIONS);

  controls();
  update();
  return { destroy() { host.replaceChildren(); }, state: () => st, level: () => L, locus: () => D, centre: () => G };
}
