// Workshop « Similitudes planes » (Malagasy Terminale C and D; the direct part also in t11s ch. 15). Four ways in:
// centre, rapport, angle; the complex form z' = az + b (or a z̄ + b); two points and their images; the composition of
// two similitudes. Every state shows the figure and its image, the point M and M', the complex and analytic forms,
// the nature, the centre and its formula, the axis of an indirect one, the reduced form and the checks (lengths × k,
// areas × k², orientation). Then a guided activity and a self-check (QCM). mount(host, { directOnly }).
import * as S from './similitude-model.js';
import { el, plane, grid, pts, label, lineEnds, draggable, snap, clamp, frame, guide, qcm, n, num, eqn, root, angle as angTxt, cx, parseReal, esc } from './kit.js';

const EPS = 1e-9;
const VIEW = { x0: -5, x1: 7, y0: -4, y1: 6, scale: 40 };
const MODES = [
  ['parts', 'Centre, rapport, angle'],
  ['complex', 'Écriture complexe'],
  ['two', 'Deux points et leurs images'],
  ['compose', 'Composer deux similitudes'],
];
const PRESETS = [
  { t: '(1 + i)z + 1 − i', a: ['1', '1'], b: ['1', '-1'], conj: false },
  { t: 'iz', a: ['0', '1'], b: ['0', '0'], conj: false },
  { t: '−2z + 3', a: ['-2', '0'], b: ['3', '0'], conj: false },
  { t: 'z + 2 − i', a: ['1', '0'], b: ['2', '-1'], conj: false },
  { t: '2iz + 1', a: ['0', '2'], b: ['1', '0'], conj: false },
  { t: '2z̄ + 3i', a: ['2', '0'], b: ['0', '3'], conj: true },
  { t: '−z̄ + 2', a: ['-1', '0'], b: ['2', '0'], conj: true },
  { t: 'iz̄', a: ['0', '1'], b: ['0', '0'], conj: true },
  { t: 'z̄ + 2', a: ['1', '0'], b: ['2', '0'], conj: true },
];
const defaults = () => ({
  mode: 'parts', direct: true, centre: [-1, 1], k: 1.5, angle: 90,
  cplx: { ar: '1', ai: '1', br: '1', bi: '-1', conj: false },
  A2: [4, 0], B2: [4, 2],
  s2: { direct: true, centre: [3, -1], k: 2, angle: -90 },
  tri: [[1, 1], [3, 1], [1, 2]],
  M: [3, 3], showM: true, iterate: false, decompose: false,
});

// ---------------------------------------------------------------- writing a similitude
function coefText(a) {
  const [p, q] = a;
  if (Math.abs(q) < EPS) { if (Math.abs(p - 1) < EPS) return ''; if (Math.abs(p + 1) < EPS) return '−'; return n(p); }
  if (Math.abs(p) < EPS) { const t = cx([0, q]).text; return t; }
  return `(${cx(a).text})`;
}
const exactF = (f) => num(f.a[0]).exact && num(f.a[1]).exact && num(f.b[0]).exact && num(f.b[1]).exact;
export function formula(f, name = 'z′') {
  const z = f.conj ? 'z̄' : 'z';
  let t = `${coefText(f.a)}${z}`;
  if (Math.abs(f.b[0]) > EPS || Math.abs(f.b[1]) > EPS) { const b = cx(f.b).text; t += b.startsWith('−') ? ` − ${b.slice(1)}` : ` + ${b}`; }
  return `${name} ${exactF(f) ? '=' : '≈'} ${t}`;
}
function linear([c1, c2, c0], first) {
  const parts = [];
  for (const [c, v] of [[c1, 'x'], [c2, 'y']]) {
    if (Math.abs(c) < EPS) continue;
    const a = Math.abs(c), txt = Math.abs(a - 1) < EPS ? v : `${n(a)}${v}`;
    parts.push(parts.length ? `${c < 0 ? '−' : '+'} ${txt}` : `${c < 0 ? '−' : ''}${txt}`);
  }
  if (Math.abs(c0) > EPS || !parts.length) parts.push(parts.length ? `${c0 < 0 ? '−' : '+'} ${n(Math.abs(c0))}` : n(c0));
  return `${first} = ${parts.join(' ')}`;
}
export function analyticText(f) { const [r1, r2] = S.analytic(f); return [linear(r1, 'x′'), linear(r2, 'y′')]; }
export function lineText(line) {
  const e = S.lineEquation(line);
  if (e.vertical) return `x = ${n(e.x)}`;
  if (e.horizontal) return `y = ${n(e.y)}`;
  const m = Math.abs(e.slope - 1) < EPS ? '' : Math.abs(e.slope + 1) < EPS ? '−' : n(e.slope);
  const c = Math.abs(e.intercept) < EPS ? '' : e.intercept < 0 ? ` − ${n(-e.intercept)}` : ` + ${n(e.intercept)}`;
  return `y = ${m}x${c}`;
}
const ptName = (p) => `(${cx(p).text})`;
const kText = (k) => root(k).text;
const aText = (d) => { const a = angTxt(d); return a.exact ? `${a.text} (${a.deg})` : `≈ ${a.text} (≈ ${a.deg})`; };
export function natureText(f, cName = 'I') {
  const d = S.describe(f);
  switch (d.kind) {
    case 'identity': return 'l’identité : chaque point est invariant';
    case 'translation': return `la translation de vecteur d’affixe ${cx(d.vector).text}`;
    case 'rotation': return `la rotation de centre ${cName}${ptName(d.centre)} et d’angle ${aText(d.angle)}`;
    case 'central': return `la symétrie centrale de centre ${cName}${ptName(d.centre)} (rotation d’angle π)`;
    case 'homothety': return `l’homothétie de centre ${cName}${ptName(d.centre)} et de rapport ${n(d.hratio)}`;
    case 'similitude': return `la similitude directe de centre ${cName}${ptName(d.centre)}, de rapport ${kText(d.k)} et d’angle ${aText(d.angle)}`;
    case 'reflection': return `la réflexion d’axe (D) : ${lineText(d.axis)}`;
    case 'glide': return `la symétrie glissée d’axe (D) : ${lineText(d.axis)} et de vecteur d’affixe ${cx(d.vector).text}`;
    default: return `la similitude indirecte de centre Ω${ptName(d.centre)}, de rapport ${kText(d.k)} et d’axe (D) : ${lineText(d.axis)}`;
  }
}

// The self-check, exported for the tests (every answer is recomputed there). `tags: ['indirect']`: left out with directOnly.
export const QUESTIONS = [
  { id: 'k-angle', q: 'La similitude z′ = 2iz + 1 a pour rapport et pour angle :', choices: ['k = 2 et α = π/2', 'k = 2i et α = 0', 'k = 1 et α = π/2', 'k = 2 et α = π'], answer: 0, why: 'a = 2i = 2e<sup>iπ/2</sup>, donc k = |a| = 2 et α = arg(a) = π/2.' },
  { id: 'area', q: 'Une similitude de rapport 3 multiplie les aires par :', choices: ['3', '6', '9', '27'], answer: 2, why: 'Les longueurs sont multipliées par k = 3, les aires par k² = 9.' },
  { id: 'centre-direct', q: 'Le centre de la similitude z′ = 3z − 4 a pour affixe :', choices: ['2', '−2', '4/3', '−1'], answer: 0, why: 'z<sub>I</sub> = b / (1 − a) = −4 / (1 − 3) = 2. Vérification : 3 × 2 − 4 = 2.' },
  { id: 'write', q: 'La similitude de centre I(i), de rapport 2 et d’angle π/2 s’écrit :', choices: ['z′ = 2iz + 2 + i', 'z′ = 2iz + i', 'z′ = 2iz − 2 + i', 'z′ = 2z + 2 + i'], answer: 0, why: 'a = 2e<sup>iπ/2</sup> = 2i et b = z<sub>I</sub>(1 − a) = i(1 − 2i) = 2 + i.' },
  { id: 'ratio-two', q: 'Une similitude directe envoie A sur A′ et B sur B′ avec AB = 2 et A′B′ = 5. Son rapport est :', choices: ['5/2', '2/5', '3', '10'], answer: 0, why: 'Une similitude de rapport k multiplie toutes les longueurs par k : k = A′B′ / AB = 5/2.' },
  { id: 'translation', q: 'z′ = z + 2 − i est :', choices: ['la translation de vecteur d’affixe 2 − i', 'une rotation de centre 2 − i', 'une homothétie de rapport 2', 'une similitude de rapport √5'], answer: 0, why: 'a = 1 : chaque point est déplacé de b = 2 − i, sans point invariant.' },
  { id: 'homothety', q: 'z′ = −2z + 3 est :', choices: ['l’homothétie de centre 1 et de rapport −2', 'la rotation de centre 1 et d’angle π', 'l’homothétie de centre 0 et de rapport −2', 'une similitude de rapport −2 et d’angle 0'], answer: 0, why: 'a = −2 est réel : c’est une homothétie de rapport −2, de centre b / (1 − a) = 3 / 3 = 1. Son rapport de similitude est k = 2 et son angle π.' },
  { id: 'two-fixed', q: 'Une similitude directe qui a deux points invariants distincts est :', choices: ['l’identité', 'une rotation', 'une homothétie', 'une translation'], answer: 0, why: 'Si A et B sont invariants, A′B′ = AB donne k = 1 et l’angle de (AB) à (A′B′) est nul : a = 1 et b = 0.' },
  { id: 'reflection', q: 'z′ = −z̄ + 2 est :', choices: ['la réflexion d’axe x = 1', 'la symétrie centrale de centre 1', 'la rotation de centre 1 et d’angle π', 'la translation de vecteur 2'], answer: 0, why: 'x′ = −x + 2 et y′ = y : les points de la droite x = 1 sont invariants et chaque point passe de l’autre côté. |a| = 1 et a b̄ + b = −2 + 2 = 0.', tags: ['indirect'] },
  { id: 'centre-indirect', q: 'Le centre de la similitude indirecte z′ = 2z̄ + 3i a pour affixe :', choices: ['i', '3i', '−i', '−3i'], answer: 0, why: 'z<sub>Ω</sub> = (a b̄ + b) / (1 − a ā) = (2 × (−3i) + 3i) / (1 − 4) = i. Vérification : 2 × (−i) + 3i = i.', tags: ['indirect'] },
  { id: 'compose-indirect', q: 'La composée de deux similitudes indirectes est :', choices: ['une similitude directe', 'une similitude indirecte', 'toujours une translation', 'toujours une réflexion'], answer: 0, why: 'Chacune change l’orientation ; deux changements rendent l’orientation de départ. Avec les écritures : a z̄ dans a′ (conjugué) donne a′ ā z, sans conjugué.', tags: ['indirect'] },
  { id: 'glide', q: 'Une similitude indirecte de rapport 1 sans point invariant est :', choices: ['une symétrie glissée', 'une réflexion', 'une rotation', 'une homothétie'], answer: 0, why: 'Un antidéplacement est une réflexion (une droite de points invariants) ou une symétrie glissée (aucun point invariant).', tags: ['indirect'] },
];

// ---------------------------------------------------------------- the workshop
export function mount(host, opts = {}) {
  const directOnly = !!opts.directOnly;
  const body = frame(host, {
    title: directOnly ? 'Atelier : similitudes directes' : 'Atelier : similitudes planes',
    intro: directOnly
      ? 'Règle le centre, le rapport et l’angle, ou entre l’écriture complexe <i>z′ = az + b</i>, puis fais glisser les points : la figure, son image et les calculs suivent.'
      : 'Règle le centre, le rapport et l’angle, entre l’écriture complexe <i>z′ = az + b</i> ou <i>z′ = a z̄ + b</i>, donne deux points et leurs images, ou compose deux similitudes. La figure, son image et les calculs suivent.',
  });
  let st = defaults();
  body.innerHTML = `
    <div class="ix-tabs" role="tablist" aria-label="Façon de donner la similitude">${MODES.map(([m, t]) => `<button type="button" role="tab" data-mode="${m}" aria-selected="${m === st.mode}">${t}</button>`).join('')}</div>
    <div class="ix-grid2">
      <div class="ix-fig">
        <svg class="ix-plane" role="img" aria-label="Repère avec la figure ABC, son image A′B′C′ et le point M"></svg>
        <p class="ix-legend"><span class="ix-sw src"></span>figure ABC <span class="ix-sw img"></span>image A′B′C′ <span class="ix-sw two" data-two hidden></span><span data-two hidden>image par s₂ ∘ s₁</span></p>
        <div class="ix-checks" data-toggles>
          <label><input type="checkbox" data-t="showM" checked> Point M et son image</label>
          <label data-hide-compose><input type="checkbox" data-t="iterate"> Itérer : M, S(M), S²(M)…</label>
          <label data-hide-compose><input type="checkbox" data-t="decompose"> Décomposer</label>
        </div>
      </div>
      <div class="ix-controls"><div data-ctl></div><div data-out></div></div>
    </div>
    <div class="ix-below"><div data-guide></div><div data-qcm></div></div>`;
  const svg = body.querySelector('svg'), ctl = body.querySelector('[data-ctl]'), out = body.querySelector('[data-out]');
  const pl = plane(svg, VIEW);
  const gGrid = el('g', {}, svg), gLines = el('g', {}, svg), gFigs = el('g', {}, svg), gLab = el('g', {}, svg), gHandles = el('g', {}, svg);
  grid(gGrid, pl);

  // ------------------------------------------------ the current similitude
  const s1 = () => S.fromParts({ direct: directOnly || st.direct, centre: st.centre, k: st.k, angle: st.angle });
  const s2 = () => S.fromParts({ direct: directOnly || st.s2.direct, centre: st.s2.centre, k: st.s2.k, angle: st.s2.angle });
  let error = '';
  function current() {
    error = '';
    if (st.mode === 'parts') return s1();
    if (st.mode === 'compose') return S.compose(s2(), s1());
    if (st.mode === 'two') {
      const f = S.fromTwoPoints(st.tri[0], st.tri[1], st.A2, st.B2, directOnly || st.direct);
      if (!f) error = 'A et B doivent être distincts, et A′ et B′ aussi.';
      return f;
    }
    const c = st.cplx, v = [c.ar, c.ai, c.br, c.bi].map(parseReal);
    if (v.some((x) => x === null)) { error = 'Écris des nombres : 2 ; −0,5 ; 3/4 ; √2/2.'; return null; }
    if (Math.abs(v[0]) < EPS && Math.abs(v[1]) < EPS) { error = 'Il faut a ≠ 0 : z′ = b envoie tout le plan sur un seul point.'; return null; }
    return { a: [v[0], v[1]], b: [v[2], v[3]], conj: !directOnly && c.conj };
  }

  // ------------------------------------------------ handles
  const g25 = (p) => [snap(clamp(p[0], VIEW.x0 + 0.25, VIEW.x1 - 0.25), 0.25), snap(clamp(p[1], VIEW.y0 + 0.25, VIEW.y1 - 0.25), 0.25)];
  const vt = (p) => `(${n(p[0])} ; ${n(p[1])})`;
  let F = null;
  const handles = [
    { id: 'I', label: 'Centre I', cls: 'is-c', at: () => st.centre, set: (p) => { st.centre = g25(p); }, hidden: () => !(st.mode === 'parts' || st.mode === 'compose'), valuetext: () => vt(st.centre) },
    { id: 'J', label: 'Centre J de s₂', cls: 'is-two', at: () => st.s2.centre, set: (p) => { st.s2.centre = g25(p); }, hidden: () => st.mode !== 'compose', valuetext: () => vt(st.s2.centre) },
    ...['A', 'B', 'C'].map((name, i) => ({ id: name, label: `Sommet ${name}`, at: () => st.tri[i], set: (p) => { st.tri[i] = g25(p); }, valuetext: () => vt(st.tri[i]) })),
    { id: 'A2', label: 'Point A′', cls: 'is-img', at: () => st.A2, set: (p) => { st.A2 = g25(p); }, hidden: () => st.mode !== 'two', valuetext: () => vt(st.A2) },
    { id: 'B2', label: 'Point B′', cls: 'is-img', at: () => st.B2, set: (p) => { st.B2 = g25(p); }, hidden: () => st.mode !== 'two', valuetext: () => vt(st.B2) },
    { id: 'M', label: 'Point M', at: () => st.M, set: (p) => { st.M = g25(p); }, hidden: () => !st.showM, valuetext: () => vt(st.M) },
    { id: 'M2', label: 'Image M′ : la déplacer déplace M', cls: 'is-img', step: 0.25, at: () => (F ? S.apply(F, st.M) : st.M), set: (p) => { if (F) st.M = S.apply(S.inverse(F), g25(p)).map((v) => Math.round(v * 1e6) / 1e6); }, hidden: () => !st.showM || !F, valuetext: () => (F ? vt(S.apply(F, st.M)) : '') },
  ];
  const drag = draggable(svg, pl, gHandles, handles, () => update());

  // ------------------------------------------------ controls
  const seg = (key, isDirect) => directOnly ? '' : `<div class="ix-seg" role="group" aria-label="Directe ou indirecte"><button type="button" data-seg="${key}" data-v="1" aria-pressed="${isDirect}">Directe</button><button type="button" data-seg="${key}" data-v="0" aria-pressed="${!isDirect}">Indirecte</button></div>`;
  const slider = (key, text, min, max, step, value) => `<label class="ix-field"><span><span data-l="${key}">${text}</span><output data-o="${key}"></output></span><input type="range" data-r="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  const angleSlider = (key, direct, value) => direct ? slider(key, 'Angle α', -180, 180, 15, value) : slider(key, 'Direction θ de l’axe (D)', -75, 90, 15, value);
  function controls() {
    body.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === st.mode)));
    body.querySelectorAll('[data-hide-compose]').forEach((x) => { x.hidden = st.mode === 'compose'; });
    body.querySelectorAll('[data-two]').forEach((x) => { x.hidden = st.mode !== 'compose'; });
    const d1 = directOnly || st.direct;
    if (st.mode === 'parts') {
      ctl.innerHTML = `${seg('s1', d1)}${slider('k', 'Rapport k', 0.25, 3, 0.25, st.k)}${angleSlider('angle', d1, st.angle)}
        <p class="ix-small">Fais glisser le centre ${d1 ? 'I' : 'Ω'}, les sommets A, B, C et le point M (ou son image M′).</p>`;
    } else if (st.mode === 'complex') {
      const c = st.cplx;
      ctl.innerHTML = `<p class="ix-small">Écris a et b : partie réelle et partie imaginaire (2 ; −0,5 ; 3/4 ; √2/2).</p>
        <div class="ix-pair"><label class="ix-field"><span>Re(a)</span><input type="text" inputmode="text" data-c="ar" value="${esc(c.ar)}"></label><label class="ix-field"><span>Im(a)</span><input type="text" data-c="ai" value="${esc(c.ai)}"></label></div>
        <div class="ix-pair"><label class="ix-field"><span>Re(b)</span><input type="text" data-c="br" value="${esc(c.br)}"></label><label class="ix-field"><span>Im(b)</span><input type="text" data-c="bi" value="${esc(c.bi)}"></label></div>
        ${directOnly ? '' : `<div class="ix-checks"><label><input type="checkbox" data-c="conj" ${c.conj ? 'checked' : ''}> z̄ à la place de z (similitude indirecte)</label></div>`}
        <p class="ix-small">Exemples :</p><div class="ix-chips">${PRESETS.filter((p) => !(directOnly && p.conj)).map((p) => `<button type="button" data-preset="${PRESETS.indexOf(p)}">z′ = ${p.t}</button>`).join('')}</div>`;
    } else if (st.mode === 'two') {
      ctl.innerHTML = `${seg('s1', d1)}<p class="ix-small">Fais glisser A′ et B′ (et A, B si tu veux). Il y a une seule similitude ${directOnly ? 'directe' : 'directe et une seule indirecte'} qui envoie A sur A′ et B sur B′ : on la calcule avec <i>a = (z<sub>B′</sub> − z<sub>A′</sub>) / (z<sub>B</sub> − z<sub>A</sub>)</i>${directOnly ? '' : ' (avec les conjugués en bas pour l’indirecte)'}, puis <i>b = z<sub>A′</sub> − a z<sub>A</sub></i>.</p>`;
    } else {
      const d2 = directOnly || st.s2.direct;
      ctl.innerHTML = `<p class="ix-small"><strong>s₁</strong>, de centre ${d1 ? 'I' : 'Ω'} :</p>${seg('s1', d1)}${slider('k', 'Rapport k₁', 0.25, 3, 0.25, st.k)}${angleSlider('angle', d1, st.angle)}
        <p class="ix-small"><strong>s₂</strong>, de centre J :</p>${seg('s2', d2)}${slider('k2', 'Rapport k₂', 0.25, 3, 0.25, st.s2.k)}${angleSlider('angle2', d2, st.s2.angle)}
        <p class="ix-small">s₂ ∘ s₁ : on applique d’abord s₁, puis s₂.</p>`;
    }
    ctl.insertAdjacentHTML('beforeend', '<p><button type="button" class="ix-btn is-quiet" data-reset>Revenir au départ</button></p>');
    body.querySelector('[data-t="showM"]').checked = st.showM;
    body.querySelector('[data-t="iterate"]').checked = st.iterate;
    body.querySelector('[data-t="decompose"]').checked = st.decompose;
  }
  const toTheta = (a) => { let t = ((a % 180) + 180) % 180; if (t > 90) t -= 180; return t === -90 ? 90 : t; };
  body.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mode]');
    if (m) { st.mode = m.dataset.mode; controls(); update(); return; }
    const s = e.target.closest('[data-seg]');
    if (s) {
      const direct = s.dataset.v === '1';
      if (s.dataset.seg === 's1') { if (st.direct !== direct) { st.direct = direct; if (!direct) st.angle = toTheta(st.angle); } }
      else if (st.s2.direct !== direct) { st.s2.direct = direct; if (!direct) st.s2.angle = toTheta(st.s2.angle); }
      controls(); update(); return;
    }
    const p = e.target.closest('[data-preset]');
    if (p) { const q = PRESETS[Number(p.dataset.preset)]; st.cplx = { ar: q.a[0], ai: q.a[1], br: q.b[0], bi: q.b[1], conj: q.conj }; controls(); update(); return; }
    if (e.target.closest('[data-reset]')) { const mode = st.mode; st = defaults(); st.mode = mode; controls(); update(); }
  });
  body.addEventListener('input', (e) => {
    const r = e.target.dataset?.r, c = e.target.dataset?.c, t = e.target.dataset?.t;
    if (r) { const v = Number(e.target.value); if (r === 'k') st.k = v; else if (r === 'angle') st.angle = v; else if (r === 'k2') st.s2.k = v; else st.s2.angle = v; }
    else if (c) st.cplx[c] = c === 'conj' ? e.target.checked : e.target.value;
    else if (t) st[t] = e.target.checked;
    else return;
    update();
  });

  // ------------------------------------------------ drawing
  const poly = (g, P, cls) => el('polygon', { points: pts(pl, P), class: cls }, g);
  function vertexLabels(P, names, cls) {
    const G = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
    P.forEach((p, i) => {
      const d = [p[0] - G[0], p[1] - G[1]], m = Math.hypot(...d) || 1;
      const [x, y] = pl.P(p); const t = el('text', { x: x + (18 * d[0]) / m - 6, y: y - (18 * d[1]) / m + 6, class: `ix-label ${cls}` }, gLab); t.textContent = names[i];
    });
  }
  function drawLine(line, cls, name) {
    const r = (line.dir * Math.PI) / 180, [p, q] = lineEnds(pl, line.point, [Math.cos(r), Math.sin(r)]);
    const [x1, y1] = pl.P(p), [x2, y2] = pl.P(q); el('line', { x1, y1, x2, y2, class: cls }, gLines);
    if (name) {
      // label at the edge of the view, inside the box
      const step = 0.2; let at = line.point;
      for (let s = 0; s < 40; s++) { const c = [line.point[0] + s * step * Math.cos(r), line.point[1] + s * step * Math.sin(r)]; if (c[0] > VIEW.x1 - 0.8 || c[1] > VIEW.y1 - 0.5 || c[0] < VIEW.x0 + 0.5 || c[1] < VIEW.y0 + 0.5) break; at = c; }
      label(gLab, pl, at, name, 'is-c', 4, -8);
    }
  }
  function arcPath(c, from, deg, rad) {
    const a0 = Math.atan2(from[1] - c[1], from[0] - c[0]), P = [];
    for (let i = 0; i <= 24; i++) { const a = a0 + ((deg * Math.PI) / 180) * (i / 24); P.push(pl.P([c[0] + rad * Math.cos(a), c[1] + rad * Math.sin(a)])); }
    return 'M' + P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L');
  }
  const dot = (p, cls, r = 5) => { const [x, y] = pl.P(p); el('circle', { cx: x, cy: y, r, class: cls }, gLines); };
  const seg2 = (p, q, cls) => { const [x1, y1] = pl.P(p), [x2, y2] = pl.P(q); el('line', { x1, y1, x2, y2, class: cls }, gLines); };

  function draw(f) {
    gLines.replaceChildren(); gFigs.replaceChildren(); gLab.replaceChildren();
    poly(gFigs, st.tri, 'ix-fig-src'); vertexLabels(st.tri, ['A', 'B', 'C'], '');
    if (!f) { drag.draw(); return; }
    const d = S.describe(f), cName = f.conj ? 'Ω' : 'I';
    if (st.mode === 'compose') {
      const f1 = s1(), g = s2(), d1 = S.describe(f1);
      const T1 = st.tri.map((p) => S.apply(f1, p)), T2 = st.tri.map((p) => S.apply(f, p));
      if (d1.axis) drawLine(d1.axis, 'ix-axisline', '(D₁)');
      const dg = S.describe(g); if (dg.axis) drawLine(dg.axis, 'ix-axisline is-second', '(D₂)');
      poly(gFigs, T1, 'ix-fig-img'); vertexLabels(T1, ['A₁', 'B₁', 'C₁'], 'is-img');
      poly(gFigs, T2, 'ix-fig-two'); vertexLabels(T2, ['A₂', 'B₂', 'C₂'], 'is-two');
      label(gLab, pl, st.centre, f1.conj ? 'Ω' : 'I', 'is-c', 10, 18); label(gLab, pl, st.s2.centre, 'J', 'is-two', 10, 18);
      if (d.centre) { dot(d.centre, 'ix-centre'); label(gLab, pl, d.centre, 'K', 'is-c', 8, -10); }
      if (st.showM) { const M1 = S.apply(f1, st.M), M2 = S.apply(f, st.M); dot(M1, 'ix-pt is-img', 4); label(gLab, pl, M1, 'M₁', 'is-img'); seg2(st.M, M1, 'ix-link'); seg2(M1, M2, 'ix-link'); label(gLab, pl, st.M, 'M'); label(gLab, pl, M2, 'M′', 'is-img'); }
      drag.draw(); return;
    }
    // axis lines of an indirect map
    if (d.axis) drawLine(d.axis, 'ix-axisline', '(D)');
    if (d.second) drawLine(d.second, 'ix-axisline is-second', '(D′)');
    // iterate
    if (st.iterate && st.showM && (!f.conj || d.kind === 'indirect')) {
      const orbit = [st.M]; let g = f;
      for (let j = 1; j <= 14; j++) { const p = S.apply(g, st.M); if (Math.abs(p[0]) > 40 || Math.abs(p[1]) > 40) break; orbit.push(p); g = S.compose(f, g); }
      el('polyline', { points: pts(pl, orbit), class: 'ix-orbit' }, gLines);
      orbit.slice(2).forEach((p, j) => { dot(p, 'ix-orbit-pt', 3.5); if (j < 3) label(gLab, pl, p, `S${['²', '³', '⁴'][j]}(M)`, '', 6, 16); });
    }
    const T = st.tri.map((p) => S.apply(f, p));
    poly(gFigs, T, 'ix-fig-img'); vertexLabels(T, ['A′', 'B′', 'C′'], 'is-img');
    if (d.centre) { if (!(st.mode === 'parts')) dot(d.centre, 'ix-centre'); label(gLab, pl, d.centre, cName, 'is-c', 10, 20); }
    if (st.showM) {
      const M = st.M, M2 = S.apply(f, M);
      label(gLab, pl, M, 'M'); label(gLab, pl, M2, 'M′', 'is-img');
      if (d.centre) {
        seg2(d.centre, M, 'ix-ray'); seg2(d.centre, M2, 'ix-ray is-img');
        const r1 = S.abs(S.sub(M, d.centre)), r2 = S.abs(S.sub(M2, d.centre));
        if (!f.conj && r1 > 0.2 && Math.abs(d.angle) > EPS) el('path', { d: arcPath(d.centre, M, d.angle, clamp(0.45 * Math.min(r1, r2), 0.35, 1.2)), class: 'ix-arc' }, gLines);
      } else seg2(M, M2, 'ix-link');
      if (st.decompose) {
        const M1 = S.intermediate(f, M);
        if (M1) {
          if (!f.conj && d.centre) el('path', { d: arcPath(d.centre, M, d.angle, S.abs(S.sub(M, d.centre))), class: 'ix-step' }, gLines);
          else seg2(M, M1, 'ix-step');
          seg2(M1, M2, 'ix-step'); dot(M1, 'ix-step-pt', 4.5); label(gLab, pl, M1, 'M₁', '', 6, 18);
        }
      }
    }
    drag.draw();
  }

  // ------------------------------------------------ reading
  function readout(f) {
    if (!f) { out.innerHTML = `<p class="ix-warn">${esc(error)}</p>`; return; }
    const d = S.describe(f), cName = f.conj ? 'Ω' : 'I';
    const rows = [];
    const T = st.tri.map((p) => S.apply(f, p));
    const lAB = S.abs(S.sub(st.tri[1], st.tri[0])), lAB2 = S.abs(S.sub(T[1], T[0]));
    const ar = S.area(st.tri), ar2 = S.area(T);
    if (st.mode === 'compose') {
      const f1 = s1(), g = s2(), fg = S.compose(f1, g);
      rows.push(['s₁', `${formula(f1, 'z′')}<br><span class="ix-small">${natureText(f1, f1.conj ? 'Ω' : 'I')}</span>`]);
      rows.push(['s₂', `${formula(g, 'z′')}<br><span class="ix-small">${natureText(g, 'J')}</span>`]);
      rows.push(['s₂ ∘ s₁', `${formula(f, 'z′')}<br><span class="ix-small">${natureText(f, f.conj ? 'Ω' : 'K')}</span>`]);
      rows.push(['Rapport', `k₁ × k₂ = ${kText(S.ratio(f1))} × ${kText(S.ratio(g))} ${eqn(S.ratio(f))}`]);
      if (!f1.conj && !g.conj) rows.push(['Angle', `α₁ + α₂ = ${aText(S.describe(f1).angle ?? 0)} + ${aText(S.describe(g).angle ?? 0)}, donc ${aText(S.turn((S.describe(f1).angle ?? 0) + (S.describe(g).angle ?? 0)))} modulo 2π`]);
      rows.push(['Nature', f1.conj === g.conj ? 'directe : deux directes, ou deux indirectes' : 'indirecte : une directe et une indirecte']);
      rows.push(['s₁ ∘ s₂', `${formula(fg, 'z′')}<br><span class="ix-small">${S.same(f, fg) ? 'la même : ici l’ordre ne change rien' : 'pas la même : l’ordre compte'}</span>`]);
      out.innerHTML = `<p class="ix-formula">${formula(f, 'z′')}</p><table class="ix-table"><tbody>${rows.map(([h, v]) => `<tr><th scope="row">${h}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
      return;
    }
    const [x1, y1] = analyticText(f);
    rows.push(['Expression analytique', `${x1}<br>${y1}`]);
    rows.push(['Nature', natureText(f, cName)]);
    rows.push(['Rapport', `k = |a| = ${kText(d.k)}`]);
    if (!f.conj) rows.push(['Angle', d.kind === 'translation' || d.kind === 'identity' ? 'α = 0' : `α = arg(a) = ${aText(d.angle)}`]);
    if (d.centre) rows.push(['Centre', f.conj ? `z<sub>Ω</sub> = (a b̄ + b) / (1 − a ā) = ${cx(d.centre).text}` : `z<sub>I</sub> = b / (1 − a) = ${cx(d.centre).text}`]);
    else rows.push(['Centre', d.kind === 'reflection' ? 'pas de centre : tous les points de (D) sont invariants' : d.kind === 'identity' ? 'tous les points sont invariants' : 'aucun point invariant (k = 1 et pas de centre)']);
    if (d.kind === 'indirect') rows.push(['Axes', `(D) : ${lineText(d.axis)}, l’ensemble des M tels que <i>ΩM′ = k ΩM</i> (vecteurs)<br>(D′) : ${lineText(d.second)}, où <i>ΩM′ = −k ΩM</i>`]);
    if (d.kind === 'similitude' || d.kind === 'homothety' || d.kind === 'rotation' || d.kind === 'central') rows.push(['Forme réduite', `S = h(I, ${kText(d.k)}) ∘ r(I, ${angTxt(d.angle).text}) = r(I, ${angTxt(d.angle).text}) ∘ h(I, ${kText(d.k)})`]);
    if (d.kind === 'indirect') rows.push(['Forme réduite', `S = h(Ω, ${kText(d.k)}) ∘ s<sub>(D)</sub> = s<sub>(D)</sub> ∘ h(Ω, ${kText(d.k)}) = h(Ω, −${kText(d.k)}) ∘ s<sub>(D′)</sub>`]);
    if (d.kind === 'glide') rows.push(['Forme réduite', `S = t ∘ s<sub>(D)</sub>, t translation de vecteur d’affixe ${cx(d.vector).text}, parallèle à (D)`]);
    rows.push(['Longueurs', `A′B′ / AB = ${n(lAB2)} / ${n(lAB)} ${eqn(lAB2 / lAB)} = k`]);
    rows.push(['Aires', `aire(A′B′C′) / aire(ABC) ${eqn(ar2 / ar)} = k²`]);
    rows.push(['Orientation', S.orientation(...T) === S.orientation(...st.tri) ? 'conservée : ABC et A′B′C′ tournent dans le même sens (directe)' : 'inversée : A′B′C′ tourne dans l’autre sens (indirecte)']);
    if (st.showM) {
      const M2 = S.apply(f, st.M);
      let m = `M(${cx(st.M).text}) a pour image M′(${cx(M2).text})`;
      if (st.decompose) {
        const M1 = S.intermediate(f, st.M);
        if (M1 && !f.conj) m += `<br>r(I, ${angTxt(d.angle).text}) envoie M sur M₁(${cx(M1).text}), puis h(I, ${kText(d.k)}) envoie M₁ sur M′.`;
        else if (M1 && d.kind === 'indirect') m += `<br>s<sub>(D)</sub> envoie M sur M₁(${cx(M1).text}), puis h(Ω, ${kText(d.k)}) envoie M₁ sur M′.`;
        else if (M1) m += `<br>s<sub>(D)</sub> envoie M sur M₁(${cx(M1).text}), puis la translation envoie M₁ sur M′.`;
      }
      rows.push(['Point M', m]);
    }
    out.innerHTML = `<p class="ix-formula">${formula(f)}</p><table class="ix-table"><tbody>${rows.map(([h, v]) => `<tr><th scope="row">${h}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
  }

  function update() {
    F = current();
    draw(F);
    readout(F);
    body.querySelectorAll('[data-o]').forEach((o) => {
      const key = o.dataset.o, v = key === 'k' ? st.k : key === 'angle' ? st.angle : key === 'k2' ? st.s2.k : st.s2.angle;
      o.textContent = key.startsWith('k') ? n(v) : angTxt(v).text + ' (' + angTxt(v).deg + ')';
    });
    tasks.check();
  }

  // ------------------------------------------------ guided activity and QCM
  const is = (x, y) => Math.abs(x - y) < 1e-6;
  const sameP = (p, q) => S.abs(S.sub(p, q)) < 1e-6;
  const TASKS = [
    { title: 'Le centre.', text: 'Avec une similitude directe de rapport k ≠ 1, place M exactement sur le centre I. Où est M′ ?', go: () => { st.mode = 'parts'; st.direct = true; st.showM = true; controls(); update(); }, goal: () => st.mode === 'parts' && (directOnly || st.direct) && !is(st.k, 1) && sameP(st.M, st.centre), done: 'M′ = M : le centre I est invariant, et c’est le seul point invariant dès que k ≠ 1 ou α ≠ 0.', hint: 'Fais glisser M sur le point I (les points s’accrochent au quadrillage).' },
    { title: 'Homothétie.', text: 'Règle le rapport et l’angle pour obtenir l’homothétie de centre I et de rapport −2.', go: () => { st.mode = 'parts'; st.direct = true; controls(); update(); }, goal: () => st.mode === 'parts' && (directOnly || st.direct) && is(st.k, 2) && is(Math.abs(st.angle), 180), done: 'k = 2 et α = π : a = 2e<sup>iπ</sup> = −2, donc z′ = −2z + b. Une homothétie de rapport négatif est une similitude directe d’angle π.', hint: 'Une homothétie de rapport −2 retourne la figure autour de I et double les longueurs.' },
    { title: 'Spirale.', text: 'Prends k = 0,5 et α = π/2, puis coche « Itérer ». Que font les points S(M), S²(M), … ?', go: () => { st.mode = 'parts'; st.direct = true; st.showM = true; controls(); update(); }, goal: () => st.mode === 'parts' && (directOnly || st.direct) && is(st.k, 0.5) && is(st.angle, 90) && st.iterate && st.showM, done: 'Ils tournent d’un quart de tour autour de I à chaque pas, et la distance à I est divisée par 2 : ils se rapprochent de I en spirale.', hint: 'Le rapport se règle avec le premier curseur, l’angle avec le second.' },
    { title: 'De l’écriture à la figure.', text: 'Dans « Écriture complexe », entre z′ = (1 + i)z + 1 − i. Lis le centre, le rapport et l’angle, puis vérifie-les sur la figure.', go: () => { st.mode = 'complex'; st.cplx = { ar: '', ai: '', br: '', bi: '', conj: false }; controls(); update(); }, goal: () => { const f = st.mode === 'complex' ? current() : null; return f && !f.conj && sameP(f.a, [1, 1]) && sameP(f.b, [1, -1]); }, done: 'a = 1 + i = √2 e<sup>iπ/4</sup> : k = √2 et α = π/4. Centre : z<sub>I</sub> = b / (1 − a) = (1 − i) / (−i) = 1 + i.', hint: 'Re(a) = 1, Im(a) = 1, Re(b) = 1, Im(b) = −1.' },
    { title: 'Deux points et leurs images.', text: 'Dans « Deux points et leurs images », place A′ et B′ pour que la similitude directe soit une rotation (pas une translation).', go: () => { st.mode = 'two'; st.direct = true; controls(); update(); }, goal: () => { if (st.mode !== 'two' || !(directOnly || st.direct)) return false; const f = current(); if (!f) return false; const d = S.describe(f); return d.kind === 'rotation' || d.kind === 'central'; }, done: 'A′B′ = AB donne k = 1 : la similitude directe est un déplacement, une rotation ici (une translation si les vecteurs AB et A′B′ étaient égaux).', hint: 'Il faut A′B′ = AB, avec un segment [A′B′] tourné par rapport à [AB].' },
    { title: 'Composer.', text: 'Dans « Composer », règle deux similitudes directes d’angles opposés (α₂ = −α₁, non nuls) et de rapports k₁ k₂ ≠ 1. Que devient s₂ ∘ s₁ ?', go: () => { st.mode = 'compose'; st.direct = true; st.s2.direct = true; controls(); update(); }, goal: () => st.mode === 'compose' && (directOnly || (st.direct && st.s2.direct)) && !is(st.angle, 0) && is(S.turn(st.angle + st.s2.angle), 0) && !is(st.k * st.s2.k, 1), done: 's₂ ∘ s₁ a pour rapport k₁k₂ et pour angle α₁ + α₂ = 0 : c’est une homothétie de rapport k₁k₂ (une translation si k₁k₂ = 1).', hint: 'Par exemple α₁ = π/2 et α₂ = −π/2, k₁ = 1,5 et k₂ = 2.' },
  ];
  if (!directOnly) TASKS.push({ title: 'Une similitude indirecte.', text: 'Entre z′ = 2z̄ + 3i (un exemple du cours), puis place M en A(1 − i). Lis le centre, l’axe et l’image.', go: () => { st.mode = 'complex'; st.showM = true; controls(); update(); }, goal: () => { if (st.mode !== 'complex') return false; const f = current(); return f && f.conj && sameP(f.a, [2, 0]) && sameP(f.b, [0, 3]) && sameP(st.M, [1, -1]) && st.showM; }, done: 'Centre Ω(i), axe (D) : y = 1, et S = h(Ω, 2) ∘ s<sub>(D)</sub>. L’image de A(1 − i) est A′(2 + 5i) : 2(1 + i) + 3i = 2 + 5i.', hint: 'Le bouton « z′ = 2z̄ + 3i » remplit les cases ; M se règle au clavier ou au doigt.' });
  const tasks = guide(body.querySelector('[data-guide]'), TASKS);

  qcm(body.querySelector('[data-qcm]'), QUESTIONS.filter((q) => !(directOnly && q.tags?.includes('indirect'))));

  controls();
  update();
  return { destroy() { host.replaceChildren(); }, state: () => st, current: () => F };
}
