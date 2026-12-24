// Terminale generators, sixth file: chapter 15 (lois à densité). Same contract as templates-terminale-5.js: make(r, level)
// returns {q, a, ok}; ok() recomputes the answer by Simpson's rule on the density, never by the closed form of the answer.
import { F, mul, div, val, eq, M, fracTex, numTex, roundTex } from './engine.js';
import { near, tf } from './premiere-kit.js';

const C = 'terminale', CH = 'terminale-15';
const simpson = (f, a, b, n = 20000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
const gauss = (mu, sg) => (x) => Math.exp(-(((x - mu) / sg) ** 2) / 2) / (sg * Math.sqrt(2 * Math.PI));
const expo = (l) => (x) => l * Math.exp(-l * x);
const stable = (x, k) => Math.abs(x * 10 ** k - Math.floor(x * 10 ** k) - 0.5) > 1e-6;   // no rounding at a tie
const LAMS = [F(1, 10), F(1, 8), F(1, 5), F(1, 4), F(1, 2), F(1, 3), F(2, 3), F(1), F(3, 2), F(2), F(3)].filter((l) => numTex(l).indexOf('\\') < 0);
const RULE = { 1: ['0{,}683', 0.683, 'un'], 2: ['0{,}954', 0.954, 'deux'], 3: ['0{,}997', 0.997, 'trois'] };

export const terminale6 = [
  { id: 't-dens-uniforme', cls: C, chapter: CH, domain: 'stats-proba', skill: 'Loi uniforme : probabilité, espérance', fast: true,
    make(r, level) {
      const a = r.int(0, 12), len = r.pick([4, 5, 8, 10, 12]), b = a + len, c = a + r.int(0, len - 2), d = c + r.int(1, a + len - c);
      const head = `${M('X')} suit la loi uniforme sur ${M(`[${a}\\,;\\,${b}]`)}.`;
      const p = F(d - c, len);
      if (level === 1) return { q: `${head} Calculer ${M(`P(${c}\\le X\\le ${d})`)}.`, a: `${M(`P=\\dfrac{${d}-${c}}{${b}-${a}}=${fracTex(p)}`)}.`, ok: () => near(simpson(() => 1 / len, c, d, 200), val(p)) };
      if (level === 2) return { q: `${head} Calculer ${M('E(X)')} et ${M(`P(X\\ge ${d})`)}.`, a: `${M(`E(X)=\\dfrac{${a}+${b}}{2}=${numTex(F(a + b, 2))}`)} ; ${M(`P(X\\ge ${d})=\\dfrac{${b}-${d}}{${len}}=${fracTex(F(b - d, len))}`)}.`, ok: () => near(simpson((x) => x / len, a, b, 200), (a + b) / 2) && near(simpson(() => 1 / len, d, b, 200), (b - d) / len) };
      const q = r.pick([F(1, 4), F(1, 2), F(3, 4), F(1, 5), F(4, 5)]), cc = a + val(q) * len;
      return { q: `${head} Déterminer le réel ${M('m')} tel que ${M(`P(X\\le m)=${numTex(q)}`)}.`, a: `${M(`P(X\\le m)=\\dfrac{m-${a}}{${len}}=${numTex(q)}`)} donne ${M(`m=${a}+${numTex(q)}\\times ${len}=${numTex(F(Math.round(cc * 20), 20))}`)}.`, ok: () => near(simpson(() => 1 / len, a, cc, 200), val(q)) };
    } },

  { id: 't-dens-valider', cls: C, chapter: CH, domain: 'stats-proba', skill: 'Densité de probabilité : constante, probabilité, espérance', fast: false,
    make(r, level) {
      // f(x) = k (x - a)^m on [a, a + L], with k = (m + 1) / L^(m + 1) so that the area is 1
      const m = r.pick([1, 2, 3]), L = r.int(1, 9), a = r.int(0, 5), k = F(m + 1, L ** (m + 1)), kv = val(k);
      const f = (x) => kv * (x - a) ** m, sh = a === 0 ? 'x' : `(x-${a})`, fx = m === 1 ? sh : `${sh}^{${m}}`;
      const head = `On pose ${M(`f(x)=k${fx}`)} sur ${M(`[${a}\\,;\\,${a + L}]`)} et ${M('f(x)=0')} ailleurs.`;
      const prim = (x) => `\\dfrac{${a === 0 ? x : `(${x}-${a})`}^{${m + 1}}}{${m + 1}}`;
      if (level === 1) return { q: `${head} Déterminer ${M('k')} pour que ${M('f')} soit une densité de probabilité.`, a: `${M(`\\int_{${a}}^{${a + L}}k${fx}\\,\\mathrm{d}x=k\\times\\dfrac{${L}^{${m + 1}}}{${m + 1}}=1`)} donne ${M(`k=${fracTex(k)}`)}.`, ok: () => near(simpson(f, a, a + L, 400), 1) };
      const c = r.int(a, a + L - 1), d = r.int(c + 1, a + L), p = F((d - a) ** (m + 1) - (c - a) ** (m + 1), L ** (m + 1));
      if (level === 2) return { q: `${head} Avec ${M(`k=${fracTex(k)}`)}, ${M('X')} a pour densité ${M('f')}. Calculer ${M(`P(${c}\\le X\\le ${d})`)}.`, a: `${M(`\\int_{${c}}^{${d}}f(x)\\,\\mathrm{d}x=${fracTex(k)}\\left[${prim('x')}\\right]_{${c}}^{${d}}=${fracTex(p)}`)}.`, ok: () => near(simpson(f, c, d, 400), val(p)) };
      const e = F(a * (m + 2) + (m + 1) * L, m + 2);
      return { q: `${head} Avec ${M(`k=${fracTex(k)}`)}, calculer l’espérance ${M(`E(X)=\\int_{${a}}^{${a + L}}xf(x)\\,\\mathrm{d}x`)}.`, a: `${M(`E(X)=${a === 0 ? '' : `${a}+`}\\dfrac{${m + 1}\\times ${L}}{${m + 2}}=${fracTex(e)}`)} (intégrale calculée avec ${M(a === 0 ? 'u=x' : `u=x-${a}`)}).`, ok: () => near(simpson((x) => x * f(x), a, a + L, 400), val(e)) };
    } },

  { id: 't-dens-exponentielle', cls: C, chapter: CH, domain: 'stats-proba', skill: 'Loi exponentielle : probabilités, sans mémoire, espérance', fast: false,
    make(r, level) {
      const lamF = r.pick(LAMS), lam = val(lamF), ls = numTex(lamF);
      const head = `${M('X')} suit la loi exponentielle de paramètre ${M(`\\lambda=${ls}`)}.`;
      const x = r.int(1, 15);
      if (level === 1) {
        const v = 1 - Math.exp(-lam * x);
        if (!stable(v, 4)) return this.make(r, level);
        return { q: `${head} Calculer ${M(`P(X\\le ${x})`)} (arrondi à ${M('10^{-4}')}) et ${M('E(X)')}.`, a: `${M(`P(X\\le ${x})=1-\\mathrm{e}^{-${ls}\\times ${x}}\\approx ${roundTex(v, 4)}`)} ; ${M(`E(X)=\\dfrac{1}{\\lambda}=${numTex(div(F(1), lamF))}`)}.`, ok: () => near(simpson(expo(lam), 0, x), v, 1e-8) && near(simpson((t) => t * expo(lam)(t), 0, 400 / lam, 400000), 1 / lam, 1e-5) };
      }
      const s = r.int(1, 9), t = r.int(1, 9);
      if (level === 2) {
        const v = Math.exp(-lam * t);
        if (!stable(v, 4)) return this.make(r, level);
        return { q: `${head} Sachant que ${M(`X>${s}`)}, quelle est la probabilité que ${M(`X>${s + t}`)} ? Arrondir à ${M('10^{-4}')}.`, a: `Loi sans mémoire : ${M(`P_{X>${s}}(X>${s + t})=P(X>${t})=\\mathrm{e}^{-${ls}\\times ${t}}\\approx ${roundTex(v, 4)}`)}.`, ok: () => near(simpson(expo(lam), s + t, s + t + 400 / lam, 400000) / simpson(expo(lam), s, s + 400 / lam, 400000), v, 1e-6) };
      }
      const p = F(r.int(1, 19), 20), tt = -Math.log(1 - val(p)) / lam;
      if (!stable(tt, 2)) return this.make(r, level);
      return { q: `${head} Déterminer le réel ${M('t')} tel que ${M(`P(X\\le t)=${numTex(p)}`)} (arrondi au centième).`, a: `${M(`1-\\mathrm{e}^{-${ls}t}=${numTex(p)}`)} donne ${M(`\\mathrm{e}^{-${ls}t}=${numTex(F(p.d - p.n, p.d))}`)}, soit ${M(`t=-\\dfrac{\\ln\\left(${numTex(F(p.d - p.n, p.d))}\\right)}{${ls}}\\approx ${roundTex(tt, 2)}`)}.`, ok: () => near(simpson(expo(lam), 0, tt, 200000), val(p), 1e-6) };
    } },

  { id: 't-dens-normale', cls: C, chapter: CH, domain: 'stats-proba', skill: 'Loi normale : règles à 1, 2, 3 écarts types et intervalles à 95 % et 99 %', fast: true,
    make(r, level) {
      const mu = r.int(-20, 120), sg = r.pick([1, 2, 3, 4, 5, 10, 15]), k = r.int(1, 3);
      const head = `${M('X')} suit la loi normale ${M(`\\mathcal{N}(${mu}\\,;\\,${sg}^{2})`)}.`;
      const lo = mu - k * sg, hi = mu + k * sg;
      if (level === 1) return { q: `${head} Sans calculatrice, donner une valeur approchée de ${M(`P(${lo}\\le X\\le ${hi})`)} (règles à 1, 2 et 3 écarts types).`, a: `${M(`${lo}=\\mu-${k === 1 ? '' : k}\\sigma`)} et ${M(`${hi}=\\mu+${k === 1 ? '' : k}\\sigma`)} : ${M(`P\\approx ${RULE[k][0]}`)}.`, ok: () => near(simpson(gauss(mu, sg), lo, hi), RULE[k][1], 1e-3) };
      if (level === 2) return { q: `${head} Donner une valeur approchée de ${M(`P(X\\ge ${hi})`)} sans calculatrice, par symétrie de la courbe.`, a: `${M(`P(X\\ge\\mu+${k === 1 ? '' : k}\\sigma)\\approx\\dfrac{1-${RULE[k][0]}}{2}`)}, soit environ ${M(roundTex((1 - RULE[k][1]) / 2, 4).replace(/,0*$/, ''))}.`, ok: () => near(simpson(gauss(mu, sg), hi, mu + 12 * sg), (1 - RULE[k][1]) / 2, 2e-3) };
      const q = r.pick([[1.96, '0{,}95', 0.95], [2.58, '0{,}99', 0.99]]), a2 = mu - q[0] * sg, b2 = mu + q[0] * sg;
      return { q: `${head} Déterminer l’intervalle centré en ${M('\\mu')} qui contient ${M(q[1])} de la probabilité, avec ${M(`${q[0].toString().replace('.', '{,}')}`)} écart type.`, a: `${M(`[\\mu-${q[0].toString().replace('.', '{,}')}\\sigma\\,;\\,\\mu+${q[0].toString().replace('.', '{,}')}\\sigma]=[${roundTex(a2, 2)}\\,;\\,${roundTex(b2, 2)}]`)}.`, ok: () => near(simpson(gauss(mu, sg), a2, b2), q[2], 1e-3) };
    } },

  { id: 't-dens-vf', cls: C, chapter: CH, domain: 'stats-proba', skill: 'Vrai ou faux sur les lois à densité', fast: true,
    make(r, level) {
      const lamF = r.pick(LAMS), lam = val(lamF), sg = r.int(2, 12), a = r.int(1, 90), len = r.int(5, 60);
      const w = r.pick([2, 4, 5, 8, 10, 20, 25, 50]);
      const fam = {
        1: [
          () => ({ s: `Si ${M('X')} a une densité, alors ${M(`P(X=${a})=0`)}.`, v: true, j: `${M(`P(X=${a})=\\int_{${a}}^{${a}} f(t)\\,\\mathrm{d}t=0`)}.`, c: () => simpson((t) => t, 1, 1, 2) === 0 }),
          () => ({ s: `Une densité de probabilité ne prend jamais de valeur supérieure à ${M(1)}.`, v: false, j: `La densité de la loi uniforme sur ${M(`[0\\,;\\,${numTex(F(1, w))}]`)} vaut ${M(w)} : seule l’aire totale vaut ${M(1)}.`, c: () => w > 1 }),
          () => ({ s: `Pour la loi uniforme sur ${M(`[0\\,;\\,${len}]`)}, ${M(`E(X)=${numTex(F(len, 2))}`)}.`, v: true, j: `${M('E(X)=\\dfrac{a+b}{2}')}.`, c: () => near(simpson((x) => x / len, 0, len, 200), len / 2) }),
        ],
        2: [
          () => ({ s: `Pour la loi exponentielle de paramètre ${M(numTex(lamF))}, ${M(`E(X)=${numTex(lamF)}`)}.`, v: false, j: `${M('E(X)=\\dfrac{1}{\\lambda}')} : ici ${M(`E(X)=${numTex(div(F(1), lamF))}`)}.`, c: () => near(1 / lam, val(div(F(1), lamF))) }),
          () => ({ s: `La loi exponentielle est sans mémoire : ${M('P_{X>s}(X>s+t)=P(X>t)')}.`, v: true, j: `${M('\\dfrac{\\mathrm{e}^{-\\lambda(s+t)}}{\\mathrm{e}^{-\\lambda s}}=\\mathrm{e}^{-\\lambda t}')}.`, c: () => near(Math.exp(-lam * 7) / Math.exp(-lam * 3), Math.exp(-lam * 4)) }),
          () => ({ s: `Si ${M('X')} suit la loi normale d’écart type ${M(sg)} et d’espérance ${M(a)}, alors ${M(`P(X\\le ${a})=0{,}5`)}.`, v: true, j: 'La courbe est symétrique par rapport à la droite d’équation ' + M(`x=${a}`) + '.', c: () => near(simpson(gauss(a, sg), a - 12 * sg, a), 0.5, 1e-6) }),
        ],
        3: [
          () => ({ s: `Si ${M('X')} suit la loi normale ${M(`\\mathcal{N}(${a}\\,;\\,${sg}^{2})`)}, la probabilité ${M('P(\\mu-\\sigma\\le X\\le\\mu+\\sigma)')} dépend de ${M('\\sigma')}.`, v: false, j: 'Cette probabilité vaut environ ' + M('0{,}683') + ' quels que soient ' + M('\\mu') + ' et ' + M('\\sigma') + ' : on mesure l’écart en nombre d’écarts types.', c: () => near(simpson(gauss(0, 1), -1, 1), simpson(gauss(7, sg), 7 - sg, 7 + sg), 1e-9) }),
          () => ({ s: `Pour la loi normale ${M(`\\mathcal{N}(${a}\\,;\\,${sg}^{2})`)}, l’intervalle ${M(`[${a - 2 * sg}\\,;\\,${a + 2 * sg}]`)} contient exactement ${M('95\\,\\%')} de la probabilité.`, v: false, j: 'Il en contient environ ' + M('95{,}4\\,\\%') + ' ; c’est ' + M('[\\mu-1{,}96\\sigma\\,;\\,\\mu+1{,}96\\sigma]') + ' qui en contient ' + M('95\\,\\%') + '.', c: () => Math.abs(simpson(gauss(0, 1), -2, 2) - 0.95) > 1e-3 }),
          () => ({ s: `Si ${M('X')} suit la loi exponentielle de paramètre ${M(numTex(lamF))}, la probabilité que ${M('X')} dépasse son espérance est ${M('\\dfrac12')}.`, v: false, j: `${M('P(X>E(X))=\\mathrm{e}^{-\\lambda\\cdot\\frac1\\lambda}=\\mathrm{e}^{-1}\\approx0{,}368')}, inférieur à ${M('\\dfrac12')}.`, c: () => near(simpson(expo(lam), 1 / lam, 1 / lam + 400 / lam, 400000), Math.exp(-1), 1e-6) }),
        ],
      };
      return tf(r.pick(fam[level])());
    } },
];
