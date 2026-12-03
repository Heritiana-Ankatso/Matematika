// Analyse 1, chapter 1 (limits): QCM and quiz generators for the question bank. Every answer is computed from the
// drawn numbers; the wrong choices are the usual mistakes, each with its feedback. Checked by tests/analysis1.test.mjs.
import * as Q from './algebra1-qbank.js';
const T = String.raw;
const { qcm, quiz, right: ok, wrong: no, single, fromPool, frac, ftex } = Q;
const fr = (p, q) => ftex(frac(p, q));

const LIMIT_TRUTHS = [
  [true, T`Si $f$ a une limite finie en $a$, elle est bornée au voisinage de $a$.`, 'Proposition de la bornitude locale.'],
  [true, T`Si $f$ a une limite en $a$, cette limite est unique.`, 'Deux limites distinctes donneraient deux bandes disjointes.'],
  [false, T`Si $f(x)>0$ pour tout $x$ et $f$ a une limite $\ell$ en $a$, alors $\ell>0$.`, T`Seulement $\ell\ge0$ : $x^2$ en $0$ (hors de $0$).`],
  [true, T`Si $\abs{f(x)-\ell}\le\abs{x-a}$ au voisinage de $a$, alors $f(x)\to\ell$ en $a$.`, 'Gendarmes.'],
  [false, T`Si $f+g$ a une limite en $a$, alors $f$ et $g$ ont une limite en $a$.`, T`$f=\sin\frac1x$, $g=-f$.`],
  [false, T`Si $fg$ tend vers $0$ en $a$, alors $f$ ou $g$ tend vers $0$ en $a$.`, T`$f$ égale à $1$ sur $\Q$ et à $0$ ailleurs, $g=1-f$ : $fg=0$, et ni $f$ ni $g$ n’a de limite.`],
  [true, T`Si $f$ est bornée et $g\to0$ en $a$, alors $fg\to0$ en $a$.`, 'Borné fois tendant vers zéro.'],
  [true, T`Si $f(x)\to\ell$ en $a$, alors $f(x_n)\to\ell$ pour toute suite $x_n\to a$, $x_n\neq a$.`, 'Caractérisation séquentielle, sens direct.'],
  [false, T`Si $f(\frac1n)\to0$, alors $f(x)\to0$ quand $x\to0$.`, T`$f(x)=\sin\frac\pi x$ : $f(\frac1n)=0$, pas de limite.`],
  [true, T`Si $f$ est définie autour de $a$, $f(x)\to\ell$ en $a$ si et seulement si ses limites à gauche et à droite en $a$ existent et valent $\ell$.`, 'Avec la convention du cours (voisinage épointé), la valeur $f(a)$ ne compte pas.'],
  [false, T`Si $f(x)<g(x)$ au voisinage de $a$, et si les limites existent, alors $\lim f<\lim g$.`, T`Seulement $\le$ : $f=0$, $g=x^2$ en $0$.`],
  [false, T`Une fonction croissante sur $\oo0{+\infty}$ tend vers $+\infty$ en $+\infty$.`, T`$\arctan$, ou $-\frac1x$ : elle peut avoir une limite finie.`],
];
const FORMS = [
  [true, T`$\frac00$`, 'Forme indéterminée.'], [true, T`$\infty-\infty$`, 'Forme indéterminée.'], [true, T`$0\times\infty$`, 'Forme indéterminée.'],
  [true, T`$1^\infty$`, T`Forme indéterminée : $(1+\frac1x)^x\to\ee$.`], [true, T`$\frac\infty\infty$`, 'Forme indéterminée.'],
  [false, T`$\frac{1}{0^+}$`, T`Pas indéterminée : $+\infty$.`], [false, T`$0^{+\infty}$ (base positive tendant vers $0$)`, T`Pas indéterminée : $0$.`],
  [false, T`$+\infty+\infty$`, T`Pas indéterminée : $+\infty$.`], [false, T`$\frac{0}{\infty}$`, T`Pas indéterminée : $0$.`],
];
const NEG = [
  [true, T`$\exists\varepsilon>0,\ \forall\delta>0,\ \exists x,\ 0<\abs{x-a}\le\delta\text{ et }\abs{f(x)-\ell}>\varepsilon$`, 'C’est la négation exacte : chaque quantificateur est échangé et la conclusion niée.'],
  [false, T`$\forall\varepsilon>0,\ \exists\delta>0,\ \forall x,\ 0<\abs{x-a}\le\delta\Rightarrow\abs{f(x)-\ell}>\varepsilon$`, 'Les quantificateurs n’ont pas été échangés.'],
  [false, T`$\exists\varepsilon>0,\ \forall\delta>0,\ \forall x,\ 0<\abs{x-a}\le\delta\Rightarrow\abs{f(x)-\ell}>\varepsilon$`, 'Le dernier quantificateur doit devenir $\\exists$ : un seul $x$ témoin suffit.'],
  [false, T`$\exists\varepsilon>0,\ \exists\delta>0,\ \exists x,\ \abs{x-a}>\delta\text{ et }\abs{f(x)-\ell}>\varepsilon$`, 'La négation d’une implication garde l’hypothèse : $0<\\abs{x-a}\\le\\delta$.'],
];
const GROWTH = [
  [true, T`$x^{5}\ee^{-x}\to0$ en $+\infty$`, 'L’exponentielle l’emporte.'], [true, T`$\frac{(\ln x)^{10}}{x}\to0$ en $+\infty$`, 'La puissance l’emporte sur le logarithme.'],
  [true, T`$x\ln x\to0$ en $0^+$`, 'Croissances comparées en $0$.'], [false, T`$\frac{\ee^x}{x^{100}}\to0$ en $+\infty$`, T`Faux : $+\infty$.`],
  [false, T`$\sqrt x\ln x\to-\infty$ en $0^+$`, T`Faux : $0$.`], [true, T`$\frac{\ln x}{\sqrt x}\to0$ en $+\infty$`, 'Puissance contre logarithme.'],
  [false, T`$x^{0{,}01}-\ln x\to-\infty$ en $+\infty$`, T`Faux : la puissance l’emporte, $+\infty$.`], [true, T`$x^x\to1$ en $0^+$`, T`$x^x=\ee^{x\ln x}$ et $x\ln x\to0$.`],
];

export const ITEMS = [
  qcm('a1-rat-inf', 'Limites usuelles', R => { const a = R.nonzero(-6, 6), b = R.nonzero(-9, 9), d = R.nonzero(-6, 6), e = R.int(1, 9);
    return single(T`Limite en $+\infty$ de $\frac{${a}x^2${b < 0 ? '' : '+'}${b}x}{${d}x^2+${e}}$ ?`, ok(`$${fr(a, d)}$`, 'Rapport des termes de plus haut degré.'),
      [no(`$${fr(b, d)}$`, 'Ce n’est pas le terme dominant du numérateur.'), no(`$${fr(a, e)}$`, 'Le terme dominant du dénominateur est $' + d + 'x^2$.'), no('$0$', 'Les degrés sont égaux.'), no('$+\\infty$', 'Les degrés sont égaux : limite finie.')],
      'On factorise par $x^2$ en haut et en bas.'); }),
  qcm('a1-sin-ratio', 'Limites usuelles', R => { const k = R.nonzero(-7, 7), m = R.nonzero(1, 7);
    return single(T`Limite en $0$ de $\frac{\sin(${k}x)}{${m}x}$ ?`, ok(`$${fr(k, m)}$`, T`$\frac{\sin(kx)}{kx}\to1$.`),
      [no(`$${fr(m, k)}$`, 'Rapport inversé.'), no('$1$', 'Il faut faire apparaître $' + k + 'x$ au dénominateur.'), no('$0$', 'Forme $\\frac00$ : ce n’est pas forcément $0$.')],
      T`$\frac{\sin kx}{mx}=\frac km\cdot\frac{\sin kx}{kx}$.`); }),
  qcm('a1-exp-ratio', 'Limites usuelles', R => { const k = R.nonzero(-6, 6), m = R.int(1, 5);
    return single(T`Limite en $0$ de $\frac{\ee^{${k}x}-1}{${m}x}$ ?`, ok(`$${fr(k, m)}$`, T`$\frac{\ee^u-1}u\to1$ avec $u=${k}x$.`),
      [no(`$${fr(1, m)}$`, 'Le facteur $' + k + '$ de l’exposant est oublié.'), no('$0$', 'Forme $\\frac00$.'), no(`$${fr(m, k)}$`, 'Rapport inversé.')], 'Limite usuelle de $\\frac{\\ee^u-1}u$ en $0$.'); }),
  qcm('a1-ln-ratio', 'Limites usuelles', R => { const k = R.nonzero(1, 8), m = R.nonzero(-5, 5);
    return single(T`Limite en $0$ de $\frac{\ln(1+${k}x)}{${m}x}$ ?`, ok(`$${fr(k, m)}$`, T`$\frac{\ln(1+u)}u\to1$.`),
      [no(`$${fr(m, k)}$`, 'Rapport inversé.'), no(`$${fr(1, m)}$`, 'Le facteur $' + k + '$ est oublié.'), no('$1$', 'Il faut tenir compte des constantes.')], 'Limite usuelle de $\\frac{\\ln(1+u)}u$.'); }),
  qcm('a1-cos-ratio', 'Limites usuelles', R => { const k = R.int(1, 6);
    return single(T`Limite en $0$ de $\frac{1-\cos(${k}x)}{x^2}$ ?`, ok(`$${fr(k * k, 2)}$`, T`$\frac{1-\cos u}{u^2}\to\frac12$ avec $u=${k}x$.`),
      [no(`$${fr(k, 2)}$`, 'Le facteur est au carré.'), no(`$${k * k}$`, 'Le $\\frac12$ est oublié.'), no('$\\frac12$', 'Le changement d’échelle est oublié.'), no('$0$', 'Forme $\\frac00$.')],
      T`$1-\cos u=2\sin^2\frac u2$.`); }),
  qcm('a1-conjugate', 'Formes indéterminées', R => { const a = R.nonzero(-9, 9);
    return single(T`Limite en $+\infty$ de $\sqrt{x^2${a < 0 ? '' : '+'}${a}x}-x$ ?`, ok(`$${fr(a, 2)}$`, T`Quantité conjuguée : $\frac{${a}x}{\sqrt{x^2${a < 0 ? '' : '+'}${a}x}+x}\to${fr(a, 2)}$.`),
      [no('$0$', 'Les deux termes sont équivalents, mais leur différence ne tend pas vers $0$.'), no(`$${a}$`, 'Le dénominateur $\\sqrt{\\cdots}+x$ est équivalent à $2x$.'), no('$+\\infty$', 'Forme $\\infty-\\infty$ : il faut lever l’indétermination.')],
      'Multiplier et diviser par la quantité conjuguée.'); }),
  qcm('a1-rat-degrees', 'Limites usuelles', R => { const p = R.int(1, 4), q = R.int(0, 3), a = R.nonzero(-5, 5), b = R.nonzero(-5, 5);
    const okText = p > q ? (a * b > 0 ? '$+\\infty$' : '$-\\infty$') : p < q ? '$0$' : `$${fr(a, b)}$`;
    const all = ['$+\\infty$', '$-\\infty$', '$0$', `$${fr(a, b)}$`];
    return single(T`Limite en $+\infty$ de $\frac{${a}x^{${p}}+1}{${b}x^{${q}}+2}$ ?`, ok(okText, 'Comparer les degrés et les signes des coefficients dominants.'),
      all.filter(t => t !== okText).map(t => no(t, 'Comparer les degrés : ' + p + ' en haut, ' + q + ' en bas, et le signe du rapport.')), 'Rapport des termes dominants $\\frac{' + a + 'x^{' + p + '}}{' + b + 'x^{' + q + '}}$.'); }),
  qcm('a1-pool-truths', 'Définition et propriétés', R => fromPool(R, 'Quelles affirmations sont vraies ?', LIMIT_TRUTHS, 'Chaque affirmation fausse a un contre-exemple simple.')),
  qcm('a1-pool-forms', 'Formes indéterminées', R => fromPool(R, 'Lesquelles sont des formes indéterminées ?', FORMS, 'Une forme est indéterminée quand des exemples donnent des limites différentes.')),
  qcm('a1-pool-growth', 'Croissances comparées', R => fromPool(R, 'Quelles limites sont exactes ?', GROWTH, 'En $+\\infty$ : logarithme $\\ll$ puissance $\\ll$ exponentielle.')),
  qcm('a1-negation', 'Définition et propriétés', () => ({ stem: T`Quelle est la négation de \og $f(x)\to\ell$ quand $x\to a$ \fg{} ?`, multi: false, choices: NEG, expl: 'Échanger $\\forall$ et $\\exists$, nier la conclusion, garder l’hypothèse de l’implication.' })),
  qcm('a1-best-delta', 'Définition et propriétés', R => { const m = R.nonzero(-6, 6), p = R.int(-5, 5), a = R.int(-3, 3), e = R.pick([1, 2, 3]) / 10;
    return single(T`Pour $f(x)=${m}x${p < 0 ? '' : '+'}${p}$, en $a=${a}$ et pour $\varepsilon=${String(e).replace('.', '{,}')}$, quel est le plus grand $\delta$ tel que $\abs{x-a}\le\delta\Rightarrow\abs{f(x)-f(a)}\le\varepsilon$ ?`,
      ok(`$${fr(Math.round(e * 10), 10 * Math.abs(m))}$`, T`$\abs{f(x)-f(a)}=${Math.abs(m)}\abs{x-a}$, donc $\delta=\frac\varepsilon{${Math.abs(m)}}$.`),
      [no(`$${fr(Math.round(e * 10) * Math.abs(m), 10)}$`, 'C’est $\\varepsilon$ multiplié par la pente, pas divisé.'), no(`$${fr(Math.round(e * 10), 10)}$`, 'La pente compte, sauf si elle vaut $\\pm1$.'), no(`$${fr(Math.round(e * 10), 20 * Math.abs(m))}$`, 'Convient, mais n’est pas le plus grand.')],
      'Pour une fonction affine de pente $m$, $\\delta=\\frac{\\varepsilon}{\\abs m}$.'); }),
  qcm('a1-floor-sides', 'Limites à gauche et à droite', R => { const n = R.int(-4, 6), side = R.pick(['gauche', 'droite']);
    const v = side === 'gauche' ? n - 1 : n;
    return single(T`Limite ${side === 'gauche' ? 'à gauche' : 'à droite'} de $\Ent(x)$ en $${n}$ ?`, ok(`$${v}$`, side === 'gauche' ? 'Pour $' + (n - 1) + '\\le x<' + n + '$, $\\Ent(x)=' + (n - 1) + '$.' : 'Pour $' + n + '\\le x<' + (n + 1) + '$, $\\Ent(x)=' + n + '$.'),
      [no(`$${side === 'gauche' ? n : n - 1}$`, 'C’est la limite de l’autre côté.'), no(`$${n + 1}$`, 'La partie entière ne dépasse jamais $x$.'), no('elle n’existe pas', 'Les limites d’un seul côté existent ; c’est la limite tout court qui n’existe pas.')],
      'La partie entière saute de $1$ en chaque entier.'); }),
  qcm('a1-abs-ratio', 'Limites à gauche et à droite', R => { const a = R.int(-5, 5), k = R.nonzero(1, 4);
    return single(T`Limite en $${a}$ de $\frac{\abs{x${a > 0 ? '-' + a : a < 0 ? '+' + (-a) : ''}}}{${k}(x${a > 0 ? '-' + a : a < 0 ? '+' + (-a) : ''})}$ ?`, ok('elle n’existe pas', `À droite $${fr(1, k)}$, à gauche $${fr(-1, k)}$.`),
      [no(`$${fr(1, k)}$`, 'Seulement à droite.'), no(`$${fr(-1, k)}$`, 'Seulement à gauche.'), no('$0$', 'Le quotient vaut $\\pm\\frac1{' + k + '}$, jamais proche de $0$.')], 'Limites latérales différentes : pas de limite.'); }),
  qcm('a1-exp-inv', 'Limites à gauche et à droite', R => { const side = R.pick(['0^+', '0^-']), k = R.int(1, 4);
    const v = side === '0^+' ? '$+\\infty$' : '$0$';
    return single(T`Limite en $${side}$ de $\ee^{${k}/x}$ ?`, ok(v, side === '0^+' ? 'L’exposant tend vers $+\\infty$.' : 'L’exposant tend vers $-\\infty$.'),
      ['$+\\infty$', '$0$', '$1$', '$\\ee^{' + k + '}$'].filter(t => t !== v).map(t => no(t, 'Regarder la limite de l’exposant $\\frac{' + k + '}x$ du côté demandé, puis composer.')), 'Composition des limites.'); }),
  qcm('a1-power-quot', 'Limites usuelles', R => { const n = R.int(2, 6), a = R.nonzero(-3, 3);
    return single(T`Limite en $${a}$ de $\frac{x^{${n}}-(${a})^{${n}}}{x-(${a})}$ ?`, ok(`$${n * a ** (n - 1)}$`, `C’est la dérivée de $x^{${n}}$ en $${a}$ : $${n}\\cdot(${a})^{${n - 1}}$.`),
      [no(`$${a ** (n - 1)}$`, 'Le facteur ' + n + ' manque : la somme a ' + n + ' termes.'), no(`$${n * a ** n}$`, 'L’exposant est $' + (n - 1) + '$.'), no('$0$', 'Forme $\\frac00$.')],
      T`$x^n-a^n=(x-a)(x^{n-1}+x^{n-2}a+\dots+a^{n-1})$.`); }),
  qcm('a1-sqrt-diff', 'Formes indéterminées', R => { const k = R.int(1, 9);
    return single(T`Limite en $+\infty$ de $\sqrt{x+${k}}-\sqrt x$ ?`, ok('$0$', T`$=\frac{${k}}{\sqrt{x+${k}}+\sqrt x}\to0$.`),
      [no(`$${k}$`, 'Il faut diviser par $\\sqrt{x+' + k + '}+\\sqrt x$.'), no(`$\\sqrt{${k}}$`, 'La racine d’une somme n’est pas la somme des racines.'), no('$+\\infty$', 'Forme $\\infty-\\infty$ : quantité conjuguée.')], 'Quantité conjuguée.'); }),
  qcm('a1-xsin-inf', 'Gendarmes', R => { const k = R.int(1, 6);
    return single(T`Limite en $+\infty$ de $x\sin\frac{${k}}{x}$ ?`, ok(`$${k}$`, T`Avec $u=\frac{${k}}x\to0$ : $x\sin\frac{${k}}x=${k}\frac{\sin u}u\to${k}$.`),
      [no('$0$', 'Forme $\\infty\\times0$.'), no('elle n’existe pas', 'Le sinus n’oscille pas ici : son argument tend vers $0$.'), no(`$${fr(1, k)}$`, 'Rapport inversé.')], 'Changement de variable $u=\\frac{' + k + '}{x}$.'); }),
  qcm('a1-squeeze', 'Gendarmes', R => { const p = R.int(1, 3), at = R.pick(['0', '+\\infty']);
    const f = at === '0' ? T`x^{${p}}\sin\frac1x` : T`\frac{\sin x}{x^{${p}}}`;
    return single(T`Limite en $${at}$ de $${f}$ ?`, ok('$0$', T`$\abs{${f}}\le${at === '0' ? T`\abs x^{${p}}` : T`\frac1{x^{${p}}}`}\to0$.`),
      [no('$1$', 'Confusion avec $\\frac{\\sin x}x$ en $0$.'), no('elle n’existe pas', 'Le sinus oscille, mais il est borné et multiplié par un facteur qui tend vers $0$.'), no('$+\\infty$', 'Le sinus est borné.')], 'Borné fois tendant vers $0$.'); }),
  qcm('a1-tan-ratio', 'Limites usuelles', R => { const k = R.nonzero(-5, 5), m = R.int(1, 5);
    return single(T`Limite en $0$ de $\frac{\tan(${k}x)}{${m}x}$ ?`, ok(`$${fr(k, m)}$`, T`$\frac{\tan u}{u}=\frac{\sin u}u\cdot\frac1{\cos u}\to1$.`),
      [no(`$${fr(m, k)}$`, 'Rapport inversé.'), no('$1$', 'Constantes oubliées.'), no('$0$', 'Forme $\\frac00$.')], 'Limite usuelle de $\\frac{\\tan u}u$.'); }),
  qcm('a1-seq-crit', 'Caractérisation séquentielle', R => { const k = R.int(1, 3);
    return single(T`Pour montrer que $\cos\frac{1}{x^{${k}}}$ n’a pas de limite en $0^+$, quelles suites conviennent ?`,
      ok(T`$x_n=(2n\pi)^{-1/${k}}$ et $y_n=((2n+1)\pi)^{-1/${k}}$`, 'Les images valent $1$ et $-1$ : deux limites différentes.'),
      [no(T`$x_n=\frac1n$ et $y_n=\frac2n$`, 'Rien ne garantit des limites différentes des images.'), no(T`$x_n=\frac1{2n\pi}$ et $y_n=\frac1{4n\pi}$`, k === 1 ? 'Les deux suites d’images valent $1$.' : 'Les images ne sont pas contrôlées.'), no(T`une seule suite $x_n\to0$ suffit`, 'Une seule suite ne prouve pas l’absence de limite.')],
      'Deux suites tendant vers $0$ dont les suites d’images ont des limites différentes.'); }),
  qcm('a1-lim-rational-a', 'Formes indéterminées', R => { const a = R.int(-4, 4), b = R.int(-4, 4); if (a === b) return null_();
    const p = -(a + b), q = a * b; // (x - a)(x - b) = x^2 + p x + q
    return single(T`Limite en $${a}$ de $\frac{x^2${p < 0 ? '' : '+'}${p}x${q < 0 ? '' : '+'}${q}}{x${-a < 0 ? '' : '+'}${-a}}$ ?`, ok(`$${a - b}$`, `Le numérateur vaut $(x${-a < 0 ? '' : '+'}${-a})(x${-b < 0 ? '' : '+'}${-b})$ : la limite est $${a}-(${b})$.`),
      [no('$0$', 'Forme $\\frac00$ : il faut factoriser.'), no(`$${a + b}$`, 'Erreur de signe dans la factorisation.'), no('elle n’existe pas', 'Après simplification, la fonction se prolonge.')], 'Factoriser par $x-' + '(' + a + ')$.'); }),
  // ---------------------------------------------------------------- quiz
  quiz('a1q-rat-inf', 'Limites usuelles', R => { const a = R.nonzero(-9, 9), d = R.nonzero(-9, 9), b = R.nonzero(-9, 9);
    return { stem: T`Limite en $+\infty$ de $\frac{${a}x^3${b < 0 ? '' : '+'}${b}x+1}{${d}x^3-x^2+7}$.`, type: 'rat', answer: frac(a, d), expl: 'Rapport des coefficients dominants.' }; }),
  quiz('a1q-sin', 'Limites usuelles', R => { const k = R.nonzero(-9, 9), m = R.nonzero(1, 9);
    return { stem: T`Limite en $0$ de $\frac{\sin(${k}x)}{${m}x}$.`, type: 'rat', answer: frac(k, m), expl: T`$\frac{\sin u}u\to1$.` }; }),
  quiz('a1q-exp', 'Limites usuelles', R => { const k = R.nonzero(-9, 9), m = R.nonzero(1, 9);
    return { stem: T`Limite en $0$ de $\frac{\ee^{${k}x}-1}{${m}x}$.`, type: 'rat', answer: frac(k, m), expl: T`$\frac{\ee^u-1}u\to1$.` }; }),
  quiz('a1q-ln', 'Limites usuelles', R => { const k = R.int(1, 9), m = R.nonzero(-9, 9);
    return { stem: T`Limite en $0$ de $\frac{\ln(1+${k}x)}{${m}x}$.`, type: 'rat', answer: frac(k, m), expl: T`$\frac{\ln(1+u)}u\to1$.` }; }),
  quiz('a1q-cos', 'Limites usuelles', R => { const k = R.int(1, 9);
    return { stem: T`Limite en $0$ de $\frac{1-\cos(${k}x)}{x^2}$.`, type: 'rat', answer: frac(k * k, 2), expl: T`$\frac{1-\cos u}{u^2}\to\frac12$.` }; }),
  quiz('a1q-conj', 'Formes indéterminées', R => { const a = R.nonzero(-12, 12);
    return { stem: T`Limite en $+\infty$ de $\sqrt{x^2${a < 0 ? '' : '+'}${a}x+1}-x$.`, type: 'rat', answer: frac(a, 2), expl: 'Quantité conjuguée.' }; }),
  quiz('a1q-power', 'Limites usuelles', R => { const n = R.int(2, 5), a = R.nonzero(-3, 3);
    return { stem: T`Limite en $${a}$ de $\frac{x^{${n}}-(${a})^{${n}}}{x-(${a})}$.`, type: 'int', answer: n * a ** (n - 1), expl: T`Factoriser $x^n-a^n$, ou reconnaître la dérivée de $x^n$ en $a$.` }; }),
  quiz('a1q-floor', 'Limites à gauche et à droite', R => { const n = R.int(-6, 9);
    return { stem: T`Limite à gauche de $\Ent(x)$ en $${n}$.`, type: 'int', answer: n - 1, expl: 'Juste avant l’entier, la partie entière vaut l’entier précédent.' }; }),
  quiz('a1q-xsin', 'Gendarmes', R => { const k = R.int(1, 12);
    return { stem: T`Limite en $+\infty$ de $x\sin\frac{${k}}{x}$.`, type: 'int', answer: k, expl: T`$u=\frac{${k}}x\to0$.` }; }),
  quiz('a1q-factor', 'Formes indéterminées', R => { const a = R.int(-5, 5), b = R.int(-5, 5), p = -(a + b), q = a * b;
    return { stem: T`Limite en $${a}$ de $\frac{x^2${p < 0 ? '' : '+'}${p}x${q < 0 ? '' : '+'}${q}}{x${-a < 0 ? '' : '+'}${-a}}$.`, type: 'int', answer: a - b, expl: 'Factoriser le numérateur.' }; }),
];
// `a1-lim-rational-a` needs a ≠ b; a degenerate draw returns a question that `finalize` rejects, so a new seed is used.
function null_() { return { stem: '-', multi: false, choices: [] }; }
