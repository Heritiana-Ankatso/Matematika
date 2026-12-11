// Workshop « Applications affines et isométries » (Malagasy Terminale C, chapter 6). Three ways in: three points and
// their images (the affine map they define, its analytic form, Δ, the image of the grid and of a circle, its
// invariant points, whether it is an isometry); two reflections (s_(D₂) ∘ s_(D₁) is a translation of vector 2 H₁H₂ or a
// rotation of angle 2θ); recognising an isometry from z′ = az + b or z′ = a z̄ + b with |a| = 1 (the classification
// by invariant points). Then a guided activity and a self-check (QCM). mount(host).
import * as A from './affine-model.js';
import * as S from './similitude-model.js';
import { el, plane, grid, pts, label, lineEnds, draggable, snap, clamp, frame, guide, qcm, n, eqn, angle as angTxt, cx, parseReal, esc } from './kit.js';
import { formula, lineText } from './similitudes.js';

const VIEW = { x0: -5, x1: 7, y0: -4, y1: 6, scale: 40 };
const MODES = [
  ['three', 'Trois points et leurs images'],
  ['reflect', 'Composer deux réflexions'],
  ['classify', 'Reconnaître une isométrie'],
];
const PRESETS = [
  { t: 'iz + 1 + i', a: ['0', '1'], b: ['1', '1'], conj: false },
  { t: 'z + 2 − i', a: ['1', '0'], b: ['2', '-1'], conj: false },
  { t: '−z + 2', a: ['-1', '0'], b: ['2', '0'], conj: false },
  { t: 'iz̄', a: ['0', '1'], b: ['0', '0'], conj: true },
  { t: 'z̄ + 2i', a: ['1', '0'], b: ['0', '2'], conj: true },
  { t: '−z̄ + 1 + i', a: ['-1', '0'], b: ['1', '1'], conj: true },
  { t: '(√3/2 + i/2)z', a: ['√3/2', '1/2'], b: ['0', '0'], conj: false },
];
const defaults = () => ({
  mode: 'three',
  tri: [[1, 1], [3, 1], [1, 2]],
  img: [[-1, 1], [-1, 3], [-2, 1]],
  axes: [[-2, -1], [1, -1], [3, -2], [3, 1]],
  M: [1, 3], showM: true, showGrid: true,
  cplx: { ar: '0', ai: '1', br: '1', bi: '1', conj: false },
});
const sameP = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;
const term = (c, v, first) => {
  if (Math.abs(c) < 1e-9) return '';
  const s = c < 0 ? '−' : '+', a = Math.abs(c), t = v ? (Math.abs(a - 1) < 1e-9 ? v : `${n(a)}${v}`) : n(a);
  return first ? (c < 0 ? '−' : '') + t : ` ${s} ${t}`;
};
// x′ = a₁x + a₂y + a₃
export function analytic(f) {
  return [0, 1].map((i) => {
    let s = term(f.m[i][0], 'x', true); s += term(f.m[i][1], 'y', !s); s += term(f.c[i], '', !s);
    return `${i ? 'y′' : 'x′'} = ${s || '0'}`;
  });
}
const vecText = (u) => cx(u).text;
const ang = (d) => angTxt(d).text;

// the classification table of the course (points invariants × déplacement / antidéplacement)
export function isometryText(f) {
  const nat = A.nature(f);
  if (nat.kind !== 'displacement' && nat.kind !== 'antidisplacement') return '';
  const d = nat.describe;
  if (d.kind === 'identity') return 'l’identité Id : tous les points sont invariants';
  if (d.kind === 'translation') return `la translation t<sub>u</sub> de vecteur u d’affixe ${vecText(f.c)}, sans point invariant`;
  if (d.kind === 'rotation' || d.kind === 'central') return `la rotation r(Ω, ${ang(d.angle)}) de centre Ω(${cx(d.centre).text})${d.kind === 'central' ? ', c’est-à-dire la symétrie centrale de centre Ω' : ''} : un seul point invariant`;
  if (d.kind === 'reflection') return `la réflexion s<sub>(D)</sub> d’axe (D) : ${lineText(d.axis)}, une droite de points invariants`;
  if (d.kind === 'glide') return `t<sub>u</sub> ∘ s<sub>(D)</sub>, d’axe (D) : ${lineText(d.axis)} et de vecteur u d’affixe ${vecText(d.vector)} parallèle à (D) : aucun point invariant`;
  return '';
}

export const QUESTIONS = [
  { id: 'rotation-analytic', q: 'L’application x′ = −y + 1, y′ = x + 2 est :', choices: ['la rotation de centre (−1/2 ; 3/2) et d’angle π/2', 'la rotation de centre (1 ; 2) et d’angle π/2', 'la réflexion d’axe y = x + 1', 'une translation'], answer: 0, why: 'A = (0 −1 ; 1 0) est du type (a −b ; b a) avec a = 0, b = 1 et a² + b² = 1 : un déplacement d’angle π/2. Le point invariant vérifie x = −y + 1 et y = x + 2, d’où x = −1/2 et y = 3/2.' },
  { id: 'swap', q: 'L’application x′ = y, y′ = x est :', choices: ['la réflexion d’axe y = x', 'la rotation de centre O et d’angle π/2', 'la symétrie centrale de centre O', 'une symétrie glissée'], answer: 0, why: 'A = (0 1 ; 1 0) est du type (a b ; b −a) avec a = 0, b = 1 : un antidéplacement (Δ = −1). Les points invariants vérifient x = y : une droite, donc c’est la réflexion d’axe y = x.' },
  { id: 'det-not-enough', q: 'x′ = 2x + y, y′ = x + y + 1 a pour Δ = 1. Est-ce une isométrie ?', choices: ['Non : A n’est pas du type (a −b ; b a) avec a² + b² = 1', 'Oui, car Δ = 1', 'Oui, c’est un antidéplacement', 'On ne peut pas savoir'], answer: 0, why: 'Δ = 2 × 1 − 1 × 1 = 1 conserve les aires, mais pas les longueurs : l’image de (1 ; 0) par la partie linéaire est (2 ; 1), de longueur √5.' },
  { id: 'parallel', q: '(D₁) et (D₂) sont parallèles et distantes de 3. s<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub> est :', choices: ['une translation de vecteur de longueur 6, perpendiculaire aux droites', 'une translation de vecteur de longueur 3', 'une rotation d’angle π', 'une réflexion'], answer: 0, why: 's<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub> = t de vecteur 2 H₁H₂, où H₂ est le projeté de H₁ ∈ (D₁) sur (D₂) : longueur 2 × 3 = 6.' },
  { id: 'secant', q: '(D₁) et (D₂) se coupent en Ω et l’angle de (D₁) à (D₂) mesure π/6. s<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub> est :', choices: ['la rotation r(Ω, π/3)', 'la rotation r(Ω, π/6)', 'la rotation r(Ω, −π/3)', 'une translation'], answer: 0, why: 's<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub> = r(Ω, 2θ) avec θ = mes(D₁, D₂) = π/6.' },
  { id: 'iz-bar', q: 'z′ = i z̄ est :', choices: ['la réflexion d’axe y = x', 'la rotation de centre O et d’angle π/2', 'la réflexion d’axe (Ox)', 'une symétrie glissée'], answer: 0, why: '|a| = |i| = 1 et z̄ : un antidéplacement. a b̄ + b = 0 : c’est une réflexion, d’axe passant par O de direction arg(a)/2 = π/4.' },
  { id: 'zbar-2i', q: 'z′ = z̄ + 2i est :', choices: ['la réflexion d’axe y = 1', 'la réflexion d’axe (Ox) suivie d’une translation', 'la translation de vecteur 2i', 'la réflexion d’axe y = 2'], answer: 0, why: 'a b̄ + b = 1 × (−2i) + 2i = 0 : une réflexion. x′ = x et y′ = −y + 2 : les points invariants vérifient y = 1.' },
  { id: 'glide', q: 'z′ = −z̄ + 1 + i est :', choices: ['la symétrie glissée d’axe x = 1/2 et de vecteur d’affixe i', 'la réflexion d’axe x = 1/2', 'la rotation de centre (1/2 ; 1/2) et d’angle π', 'la translation de vecteur 1 + i'], answer: 0, why: 'x′ = 1 − x, y′ = y + 1. a b̄ + b = −(1 − i) + 1 + i = 2i ≠ 0 : pas de point invariant. On réfléchit par rapport à x = 1/2 puis on translate de i, parallèle à l’axe.' },
  { id: 'no-fixed', q: 'Un déplacement sans point invariant est :', choices: ['une translation de vecteur non nul', 'une rotation', 'une réflexion', 'une symétrie glissée'], answer: 0, why: 'Tableau du cours : un déplacement a tout le plan (Id), un seul point (rotation) ou aucun point (translation) invariant.' },
  { id: 'two-anti', q: 'La composée de deux antidéplacements est :', choices: ['un déplacement', 'un antidéplacement', 'toujours une réflexion', 'toujours l’identité'], answer: 0, why: 'Chacun change l’orientation des angles ; deux changements la rétablissent. Par exemple deux réflexions donnent une translation ou une rotation.' },
  { id: 'two-rotations', q: 'r(Ω₂, −π/3) ∘ r(Ω₁, π/3) avec Ω₁ ≠ Ω₂ est :', choices: ['une translation', 'une rotation d’angle 2π/3', 'l’identité', 'une réflexion'], answer: 0, why: 'θ₁ + θ₂ = 0 [2π] : la composée de deux rotations est alors une translation (non nulle car les centres sont distincts).' },
  { id: 'three-points', q: 'Une application affine est entièrement définie par les images de :', choices: ['trois points non alignés', 'deux points distincts', 'un point et un vecteur', 'trois points quelconques'], answer: 0, why: '(A ; AB, AC) est un repère quand A, B, C ne sont pas alignés ; si AM = x AB + y AC, alors A′M′ = x A′B′ + y A′C′.' },
  { id: 'area', q: 'Une application affine a Δ = −2. Les aires sont :', choices: ['multipliées par 2', 'multipliées par −2', 'conservées', 'multipliées par 4'], answer: 0, why: 'Les aires sont multipliées par |Δ| ; le signe de Δ dit si l’orientation est conservée (Δ > 0) ou inversée (Δ < 0).' },
];

export function mount(host) {
  const body = frame(host, {
    title: 'Atelier : applications affines et isométries',
    intro: 'Donne trois points et leurs images, compose deux réflexions ou entre une écriture complexe : la figure, son image, l’expression analytique, les points invariants et la nature de l’application suivent.',
  });
  let st = defaults();
  body.innerHTML = `
    <div class="ix-tabs" role="tablist" aria-label="Façon de donner l’application">${MODES.map(([m, t]) => `<button type="button" role="tab" data-mode="${m}" aria-selected="${m === st.mode}">${t}</button>`).join('')}</div>
    <div class="ix-grid2">
      <div class="ix-fig">
        <svg class="ix-plane" role="img" aria-label="Repère avec le triangle ABC, son image et le point M"></svg>
        <p class="ix-legend"><span class="ix-sw src"></span>figure <span class="ix-sw img"></span>image</p>
        <div class="ix-checks">
          <label><input type="checkbox" data-t="showM"> Point M et son image</label>
          <label><input type="checkbox" data-t="showGrid"> Image du quadrillage et d’un cercle</label>
        </div>
      </div>
      <div class="ix-controls"><div data-ctl></div><div data-out></div></div>
    </div>
    <div class="ix-below"><div data-guide></div><div data-qcm></div></div>`;
  const svg = body.querySelector('svg'), ctl = body.querySelector('[data-ctl]'), out = body.querySelector('[data-out]');
  const pl = plane(svg, VIEW);
  const gGrid = el('g', {}, svg), gImg = el('g', {}, svg), gLines = el('g', {}, svg), gFigs = el('g', {}, svg), gLab = el('g', {}, svg), gHandles = el('g', {}, svg);
  grid(gGrid, pl);

  let error = '', F = null, R = null;
  // the current map as an affine map { m, c }
  function current() {
    error = ''; R = null;
    if (st.mode === 'three') {
      const f = A.fromThree(...st.tri, ...st.img);
      if (!f) error = 'A, B et C ne doivent pas être alignés.';
      return f;
    }
    if (st.mode === 'reflect') {
      const [P1, Q1, P2, Q2] = st.axes;
      if (sameP(P1, Q1) || sameP(P2, Q2)) { error = 'Chaque droite a besoin de deux points distincts.'; return null; }
      R = A.twoReflections(P1, Q1, P2, Q2);
      return A.fromComplex(R.f);
    }
    const c = st.cplx, v = [c.ar, c.ai, c.br, c.bi].map(parseReal);
    if (v.some((x) => x === null)) { error = 'Écris des nombres : 2 ; −0,5 ; 3/4 ; √2/2.'; return null; }
    if (Math.hypot(v[0], v[1]) < 1e-9) { error = 'Il faut a ≠ 0.'; return null; }
    return A.fromComplex({ a: [v[0], v[1]], b: [v[2], v[3]], conj: c.conj });
  }

  const g25 = (p) => [snap(clamp(p[0], VIEW.x0 + 0.25, VIEW.x1 - 0.25), 0.25), snap(clamp(p[1], VIEW.y0 + 0.25, VIEW.y1 - 0.25), 0.25)];
  const vt = (p) => `(${n(p[0])} ; ${n(p[1])})`;
  const handles = [
    ...['A', 'B', 'C'].map((nm, i) => ({ id: nm, label: `Point ${nm}`, at: () => st.tri[i], set: (p) => { st.tri[i] = g25(p); }, hidden: () => st.mode === 'reflect', valuetext: () => vt(st.tri[i]) })),
    ...['A′', 'B′', 'C′'].map((nm, i) => ({ id: `I${i}`, label: `Point ${nm}`, cls: 'is-img', at: () => st.img[i], set: (p) => { st.img[i] = g25(p); }, hidden: () => st.mode !== 'three', valuetext: () => vt(st.img[i]) })),
    ...['P₁', 'Q₁', 'P₂', 'Q₂'].map((nm, i) => ({ id: `D${i}`, label: `Point ${nm} de la droite (D${i < 2 ? '₁' : '₂'})`, cls: i < 2 ? 'is-c' : 'is-two', at: () => st.axes[i], set: (p) => { st.axes[i] = g25(p); }, hidden: () => st.mode !== 'reflect', valuetext: () => vt(st.axes[i]) })),
    { id: 'M', label: 'Point M', at: () => st.M, set: (p) => { st.M = g25(p); }, hidden: () => !st.showM, valuetext: () => vt(st.M) },
  ];
  const drag = draggable(svg, pl, gHandles, handles, () => update());

  function controls() {
    body.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === st.mode)));
    if (st.mode === 'three') {
      ctl.innerHTML = `<p class="ix-small">Fais glisser A′, B′, C′ (et A, B, C). L’application affine f qui envoie A, B, C sur A′, B′, C′ est unique : si <i>AM = x AB + y AC</i>, alors <i>A′M′ = x A′B′ + y A′C′</i>.</p>
        <div class="ix-chips"><button type="button" data-fit="rot">Images par une rotation</button><button type="button" data-fit="refl">Par une réflexion</button><button type="button" data-fit="shear">Par une application affine</button></div>`;
    } else if (st.mode === 'reflect') {
      ctl.innerHTML = `<p class="ix-small">(D₁) passe par P₁ et Q₁, (D₂) par P₂ et Q₂ : fais-les glisser, et le point M. On applique d’abord s<sub>(D₁)</sub> (M devient M₁), puis s<sub>(D₂)</sub> (M₁ devient M′).</p>
        <div class="ix-chips"><button type="button" data-fit="par">Droites parallèles</button><button type="button" data-fit="sec">Droites sécantes</button></div>`;
    } else {
      const c = st.cplx;
      ctl.innerHTML = `<p class="ix-small">Une isométrie a pour écriture <i>z′ = az + b</i> (déplacement) ou <i>z′ = a z̄ + b</i> (antidéplacement), avec |a| = 1.</p>
        <div class="ix-pair"><label class="ix-field"><span>Re(a)</span><input type="text" data-c="ar" value="${esc(c.ar)}"></label><label class="ix-field"><span>Im(a)</span><input type="text" data-c="ai" value="${esc(c.ai)}"></label></div>
        <div class="ix-pair"><label class="ix-field"><span>Re(b)</span><input type="text" data-c="br" value="${esc(c.br)}"></label><label class="ix-field"><span>Im(b)</span><input type="text" data-c="bi" value="${esc(c.bi)}"></label></div>
        <div class="ix-checks"><label><input type="checkbox" data-c="conj" ${c.conj ? 'checked' : ''}> z̄ à la place de z</label></div>
        <p class="ix-small">Exemples :</p><div class="ix-chips">${PRESETS.map((p, i) => `<button type="button" data-preset="${i}">z′ = ${p.t}</button>`).join('')}</div>`;
    }
    ctl.insertAdjacentHTML('beforeend', '<p><button type="button" class="ix-btn is-quiet" data-reset>Revenir au départ</button></p>');
    body.querySelector('[data-t="showM"]').checked = st.showM;
    body.querySelector('[data-t="showGrid"]').checked = st.showGrid;
  }
  const FITS = {
    // r(O, π/2), the reflection in y = x, and x′ = x + y − 1, y′ = 0,5y + 1; perpendicular axes give r(Ω, π)
    rot: () => { st.tri = [[1, 1], [3, 1], [1, 2]]; st.img = [[-1, 1], [-1, 3], [-2, 1]]; },
    refl: () => { st.tri = [[1, 1], [3, 1], [1, 2]]; st.img = [[1, 1], [1, 3], [2, 1]]; },
    shear: () => { st.tri = [[1, 1], [3, 1], [1, 2]]; st.img = [[1, 1.5], [3, 1.5], [2, 2]]; },
    par: () => { st.axes = [[0, -2], [0, 2], [2, -2], [2, 2]]; },
    sec: () => { st.axes = [[-2, -1], [1, -1], [3, -2], [3, 1]]; },
  };
  body.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mode]');
    if (m) { st.mode = m.dataset.mode; controls(); update(); return; }
    const fit = e.target.closest('[data-fit]');
    if (fit) { FITS[fit.dataset.fit](); update(); return; }
    const p = e.target.closest('[data-preset]');
    if (p) { const q = PRESETS[Number(p.dataset.preset)]; st.cplx = { ar: q.a[0], ai: q.a[1], br: q.b[0], bi: q.b[1], conj: q.conj }; controls(); update(); return; }
    if (e.target.closest('[data-reset]')) { const mode = st.mode; st = defaults(); st.mode = mode; controls(); update(); }
  });
  body.addEventListener('input', (e) => {
    const c = e.target.dataset?.c, t = e.target.dataset?.t;
    if (c) st.cplx[c] = c === 'conj' ? e.target.checked : e.target.value;
    else if (t) st[t] = e.target.checked;
    else return;
    update();
  });

  // ------------------------------------------------ drawing
  const poly = (g, P, cls) => el('polygon', { points: pts(pl, P), class: cls }, g);
  const seg = (p, q, cls, g = gLines) => { const [x1, y1] = pl.P(p), [x2, y2] = pl.P(q); el('line', { x1, y1, x2, y2, class: cls }, g); };
  const dot = (p, cls, r = 5) => { const [x, y] = pl.P(p); el('circle', { cx: x, cy: y, r, class: cls }, gLines); };
  const fullLine = (p, d, cls, g = gLines) => { const [a, b] = lineEnds(pl, p, d); seg(a, b, cls, g); };
  function vertexLabels(P, names, cls) {
    const G = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
    P.forEach((p, i) => {
      const d = [p[0] - G[0], p[1] - G[1]], m = Math.hypot(...d) || 1, [x, y] = pl.P(p);
      const t = el('text', { x: x + (18 * d[0]) / m - 6, y: y - (18 * d[1]) / m + 6, class: `ix-label ${cls}` }, gLab); t.textContent = names[i];
    });
  }
  const circle = () => { const G = [(st.tri[0][0] + st.tri[1][0] + st.tri[2][0]) / 3, (st.tri[0][1] + st.tri[1][1] + st.tri[2][1]) / 3]; return Array.from({ length: 64 }, (_, i) => [G[0] + Math.cos((i * Math.PI) / 32), G[1] + Math.sin((i * Math.PI) / 32)]); };

  function draw(f) {
    [gImg, gLines, gFigs, gLab].forEach((g) => g.replaceChildren());
    if (st.mode !== 'reflect') { poly(gFigs, st.tri, 'ix-fig-src'); vertexLabels(st.tri, ['A', 'B', 'C'], ''); }
    if (!f) { drag.draw(); return; }
    // image of the grid lines x = k and y = k, and of a circle of radius 1 around the centroid
    if (st.showGrid) {
      const big = Math.abs(A.det2(f.m)) > 1e-9;
      if (big) {
        for (let k = Math.ceil(VIEW.x0); k <= VIEW.x1; k++) fullLine(A.apply(f, [k, 0]), A.linear(f, [0, 1]), 'ix-imgrid', gImg);
        for (let k = Math.ceil(VIEW.y0); k <= VIEW.y1; k++) fullLine(A.apply(f, [0, k]), A.linear(f, [1, 0]), 'ix-imgrid', gImg);
      }
      if (st.mode !== 'reflect') {
        const C = circle();
        el('polygon', { points: pts(pl, C), class: 'ix-circle' }, gLines);
        el('polygon', { points: pts(pl, C.map((p) => A.apply(f, p))), class: 'ix-circle is-img' }, gLines);
      }
    }
    if (st.mode === 'reflect') {
      const [P1, Q1, P2, Q2] = st.axes;
      fullLine(P1, [Q1[0] - P1[0], Q1[1] - P1[1]], 'ix-axisline is-one');
      fullLine(P2, [Q2[0] - P2[0], Q2[1] - P2[1]], 'ix-axisline is-second');
      label(gLab, pl, Q1, '(D₁)', 'is-c', 10, -10); label(gLab, pl, Q2, '(D₂)', 'is-two', 10, -10);
      const T = [[1, 1], [2.5, 1], [1, 2]].map((p) => [p[0] + st.M[0] - 1, p[1] + st.M[1] - 1]);
      const T1 = T.map((p) => S.apply(R.s1, p)), T2 = T.map((p) => S.apply(R.f, p));
      poly(gFigs, T, 'ix-fig-src'); poly(gFigs, T1, 'ix-fig-two'); poly(gFigs, T2, 'ix-fig-img');
      const M1 = S.apply(R.s1, st.M), M2 = S.apply(R.f, st.M);
      seg(st.M, M1, 'ix-link'); seg(M1, M2, 'ix-link'); dot(M1, 'ix-pt', 4);
      label(gLab, pl, st.M, 'M'); label(gLab, pl, M1, 'M₁', 'is-two'); label(gLab, pl, M2, 'M′', 'is-img');
      if (R.kind === 'translation') { dot(R.H1, 'ix-centre'); dot(R.H2, 'ix-centre'); seg(R.H1, R.H2, 'ix-ray'); label(gLab, pl, R.H1, 'H₁', 'is-c', 8, 18); label(gLab, pl, R.H2, 'H₂', 'is-c', 8, 18); seg(st.M, M2, 'ix-ray is-img'); }
      if (R.kind === 'rotation') { dot(R.centre, 'ix-centre'); label(gLab, pl, R.centre, 'Ω', 'is-c', 10, 20); seg(R.centre, st.M, 'ix-ray'); seg(R.centre, M2, 'ix-ray is-img'); }
      drag.draw(); return;
    }
    const T = st.tri.map((p) => A.apply(f, p));
    poly(gFigs, T, 'ix-fig-img'); vertexLabels(T, ['A′', 'B′', 'C′'], 'is-img');
    const inv = A.invariant(f);
    if (inv.kind === 'point') { dot(inv.point, 'ix-centre'); label(gLab, pl, inv.point, 'Ω', 'is-c', 10, 20); }
    if (inv.kind === 'line') { const r = (inv.dir * Math.PI) / 180; fullLine(inv.point, [Math.cos(r), Math.sin(r)], 'ix-axisline'); }
    const nat = A.nature(f);
    if (nat.describe?.kind === 'glide') { const r = (nat.describe.axis.dir * Math.PI) / 180; fullLine(nat.describe.axis.point, [Math.cos(r), Math.sin(r)], 'ix-axisline'); }
    if (st.showM) { const M2 = A.apply(f, st.M); seg(st.M, M2, 'ix-link'); dot(M2, 'ix-pt is-img', 4); label(gLab, pl, st.M, 'M'); label(gLab, pl, M2, 'M′', 'is-img'); }
    drag.draw();
  }

  // ------------------------------------------------ reading
  const table = (rows) => `<table class="ix-table"><tbody>${rows.map(([h, v]) => `<tr><th scope="row">${h}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
  function invText(inv) {
    if (inv.kind === 'plane') return 'tout le plan';
    if (inv.kind === 'none') return 'aucun';
    if (inv.kind === 'point') return `un seul : Ω(${cx(inv.point).text})`;
    return `une droite : ${lineText({ point: inv.point, dir: inv.dir })}`;
  }
  function readout(f) {
    if (!f) { out.innerHTML = `<p class="ix-warn">${esc(error)}</p>`; return; }
    const nat = A.nature(f), [x1, y1] = analytic(f), D = A.det2(f.m), rows = [];
    if (st.mode === 'reflect') {
      rows.push(['s<sub>(D₁)</sub>', formula(R.s1)]);
      rows.push(['s<sub>(D₂)</sub>', formula(R.s2)]);
      if (R.kind === 'identity') rows.push(['s<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub>', '(D₁) = (D₂) : la composée est l’identité']);
      else if (R.kind === 'translation') rows.push(['s<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub>', `droites parallèles : la translation de vecteur 2 H₁H₂ d’affixe ${vecText(R.vector)}<br><span class="ix-small">H₁H₂ est perpendiculaire aux droites, de longueur ${n(Math.hypot(...R.vector) / 2)} (la distance des droites).</span>`]);
      else rows.push(['s<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub>', `droites sécantes en Ω(${cx(R.centre).text}), θ = mes(D₁, D₂) = ${ang(R.theta)} [π] : la rotation r(Ω, 2θ) = r(Ω, ${ang(R.angle)})`]);
      rows.push(['Écriture complexe', formula(R.f)]);
      rows.push(['Ordre', R.kind === 'rotation' ? `s<sub>(D₁)</sub> ∘ s<sub>(D₂)</sub> = r(Ω, ${ang(S.turn(-R.angle))}) : l’ordre compte` : R.kind === 'translation' ? `s<sub>(D₁)</sub> ∘ s<sub>(D₂)</sub> est la translation de vecteur opposé ${vecText([-R.vector[0], -R.vector[1]])}` : 'les deux ordres donnent l’identité']);
      rows.push(['Orientation', 'deux réflexions changent deux fois l’orientation : la composée est un déplacement']);
      out.innerHTML = `<p class="ix-formula">${formula(R.f)}</p>${table(rows)}`;
      return;
    }
    rows.push(['Expression analytique', `${x1}<br>${y1}`]);
    rows.push(['Matrice A', `(${n(f.m[0][0])}  ${n(f.m[0][1])} ; ${n(f.m[1][0])}  ${n(f.m[1][1])}), Δ = a₁b₂ − b₁a₂ ${eqn(D)}`]);
    const t = A.matrixType(f.m);
    let natT;
    if (nat.kind === 'flat') natT = 'Δ = 0 : f n’est pas bijective, elle écrase le plan sur une droite ou un point. Ce n’est pas une isométrie.';
    else if (nat.kind === 'displacement') natT = `<strong>déplacement</strong> (isométrie positive, Δ = 1) : ${isometryText(f)}`;
    else if (nat.kind === 'antidisplacement') natT = `<strong>antidéplacement</strong> (isométrie négative, Δ = −1) : ${isometryText(f)}`;
    else if (nat.kind === 'similitude') natT = `A est du type ${t.kind === 'direct' ? '(a −b ; b a)' : '(a b ; b −a)'} mais a² + b² ${eqn(nat.k * nat.k)} ≠ 1 : pas une isométrie, une similitude ${nat.direct ? 'directe' : 'indirecte'} de rapport ${n(nat.k)}.`;
    else natT = 'A n’est ni du type (a −b ; b a) ni du type (a b ; b −a) : pas une isométrie. f conserve l’alignement, le parallélisme et les milieux, mais pas les longueurs.';
    rows.push(['Nature', natT]);
    if (nat.complex && (nat.kind === 'displacement' || nat.kind === 'antidisplacement')) rows.push(['Écriture complexe', formula(nat.complex)]);
    rows.push(['Points invariants', invText(A.invariant(f))]);
    if (st.mode === 'three') {
      const T = st.tri.map((p) => A.apply(f, p)), L = (P, Q) => Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      rows.push(['Longueurs', `AB = ${n(L(st.tri[0], st.tri[1]))}, A′B′ = ${n(L(T[0], T[1]))} ; AC = ${n(L(st.tri[0], st.tri[2]))}, A′C′ = ${n(L(T[0], T[2]))}`]);
      rows.push(['Aires', `aire(A′B′C′) = |Δ| × aire(ABC) ${eqn(Math.abs(D))} × aire(ABC)`]);
    }
    rows.push(['Orientation', D > 1e-9 ? 'conservée (Δ > 0)' : D < -1e-9 ? 'inversée (Δ < 0)' : 'sans objet (Δ = 0)']);
    if (st.mode === 'classify') {
      const s = nat.complex, k = s ? Math.hypot(...s.a) : 0;
      if (s && Math.abs(k - 1) > 1e-9) rows.unshift(['Attention', `|a| ${eqn(k)} ≠ 1 : ce n’est pas une isométrie (les longueurs sont multipliées par ${n(k)}).`]);
    }
    if (st.showM) rows.push(['Point M', `M(${cx(st.M).text}) a pour image M′(${cx(A.apply(f, st.M)).text})`]);
    out.innerHTML = `<p class="ix-formula">${x1} ; ${y1}</p>${table(rows)}`;
  }

  function update() { F = current(); draw(F); readout(F); tasks.check(); }

  // ------------------------------------------------ guided activity and QCM
  const kindOf = () => (F ? A.nature(F) : null);
  const TASKS = [
    { title: 'Une isométrie.', text: 'Dans « Trois points et leurs images », place A′, B′, C′ pour que f soit une isométrie autre que l’identité.', go: () => { st.mode = 'three'; st.img = [[1, 1.5], [3, 1.5], [2, 2]]; controls(); update(); }, goal: () => { const k = st.mode === 'three' && kindOf(); return !!k && (k.kind === 'displacement' || k.kind === 'antidisplacement') && k.describe.kind !== 'identity'; }, done: 'A′B′ = AB, A′C′ = AC et B′C′ = BC : le triangle est superposable et f conserve toutes les distances. Le cercle a pour image un cercle de même rayon.', hint: 'Le plus simple : déplace A′, B′ et C′ du même vecteur (une translation), ou fais tourner le triangle d’un quart de tour.' },
    { title: 'Un cercle devient…', text: 'Avec « Par une application affine », regarde l’image du cercle et du quadrillage. Puis place C′ pour que A′, B′, C′ soient alignés.', go: () => { st.mode = 'three'; st.showGrid = true; FITS.shear(); controls(); update(); }, goal: () => st.mode === 'three' && F && Math.abs(A.det2(F.m)) < 1e-9, done: 'Une application affine change un cercle en ellipse, mais garde les droites parallèles et les milieux. Quand A′, B′, C′ sont alignés, Δ = 0 : f écrase le plan sur une droite.', hint: 'Mets C′ sur la droite (A′B′).' },
    { title: 'Deux réflexions, axes parallèles.', text: 'Dans « Composer deux réflexions », rends (D₁) et (D₂) parallèles. Compare MM′ et 2 H₁H₂.', go: () => { st.mode = 'reflect'; st.axes = [[0, -2], [1, 2], [3, -2], [3, 1]]; controls(); update(); }, goal: () => st.mode === 'reflect' && R && R.kind === 'translation', done: 's<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub> = t de vecteur 2 H₁H₂ : chaque point avance de deux fois la distance des droites, perpendiculairement à elles.', hint: 'Deux droites sont parallèles quand Q₁ − P₁ et Q₂ − P₂ ont la même direction, par exemple toutes deux verticales.' },
    { title: 'Deux réflexions, un quart de tour.', text: 'Fais se couper (D₁) et (D₂) avec un angle de π/4 (45°). Que devient s<sub>(D₂)</sub> ∘ s<sub>(D₁)</sub> ?', go: () => { st.mode = 'reflect'; controls(); update(); }, goal: () => st.mode === 'reflect' && R && R.kind === 'rotation' && Math.abs(Math.abs(R.theta) - 45) < 1e-6, done: 'θ = π/4, donc la composée est la rotation r(Ω, 2θ) = r(Ω, ±π/2) : un quart de tour autour du point d’intersection.', hint: 'Par exemple (D₁) horizontale (P₁ et Q₁ à la même hauteur) et (D₂) de pente 1 (Q₂ − P₂ = (1 ; 1)).' },
    { title: 'Une symétrie glissée.', text: 'Dans « Reconnaître une isométrie », entre z′ = −z̄ + 1 + i. Trouve l’axe et le vecteur, puis vérifie qu’aucun point n’est invariant.', go: () => { st.mode = 'classify'; st.cplx = { ar: '', ai: '', br: '', bi: '', conj: true }; controls(); update(); }, goal: () => { if (st.mode !== 'classify' || !F) return false; const s = A.toComplex(F); return s && s.conj && sameP(s.a, [-1, 0]) && sameP(s.b, [1, 1]); }, done: 'a b̄ + b = 2i ≠ 0 : forme réduite t<sub>u</sub> ∘ s<sub>(D)</sub>, d’axe x = 1/2 et de vecteur u d’affixe i, parallèle à l’axe. Aucun point invariant.', hint: 'Re(a) = −1, Im(a) = 0, Re(b) = 1, Im(b) = 1, et coche z̄.' },
    { title: 'Une droite de points fixes.', text: 'Toujours dans « Reconnaître », trouve une écriture z′ = a z̄ + b, |a| = 1, dont les points invariants forment une droite.', go: () => { st.mode = 'classify'; controls(); update(); }, goal: () => st.mode === 'classify' && F && A.nature(F).describe?.kind === 'reflection', done: 'C’est une réflexion : a b̄ + b = 0. Son axe passe par b/2, de direction arg(a)/2.', hint: 'Essaie a = i, b = 0, ou a = 1, b = 2i.' },
  ];
  const tasks = guide(body.querySelector('[data-guide]'), TASKS);
  qcm(body.querySelector('[data-qcm]'), QUESTIONS);

  controls();
  update();
  return { destroy() { host.replaceChildren(); }, state: () => st, current: () => F };
}
