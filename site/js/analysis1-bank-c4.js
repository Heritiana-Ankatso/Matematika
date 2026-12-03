// Analyse 1, chapter 4 (derivatives): QCM and quiz generators for the question bank. Every answer is computed from
// the drawn numbers; the wrong choices are the usual mistakes, each with its feedback. Checked by tests/analysis1.test.mjs.
import * as Q from './algebra1-qbank.js';
const T = String.raw;
const { qcm, quiz, right: ok, wrong: no, single, fromPool, frac, ftex } = Q;
const fr = (p, q) => ftex(frac(p, q));
const sgnTerm = c => (c < 0 ? `-${Math.abs(c)}` : `+${c}`);
const par = n => (n < 0 ? `(${n})` : `${n}`);

const DERIV_TRUTHS = [
  [true, T`Si $f$ est dérivable en $a$, elle est continue en $a$.`, 'Le taux d’accroissement a une limite, donc $f(x)-f(a)\\to0$.'],
  [false, T`Si $f$ est continue en $a$, elle est dérivable en $a$.`, T`$\abs x$ en $0$.`],
  [true, T`$x\mapsto x\abs x$ est dérivable en $0$.`, 'Le taux vaut $\\abs h\\to0$.'],
  [false, T`$x\mapsto\sqrt x$ est dérivable en $0$ (à droite).`, 'Le taux $\\frac1{\\sqrt h}$ tend vers $+\\infty$ : tangente verticale.'],
  [true, T`$x\mapsto x^2\sin\frac1x$ (prolongée par $0$) est dérivable en $0$.`, 'Le taux $h\\sin\\frac1h$ tend vers $0$.'],
  [false, T`Si $f$ est dérivable sur $\R$, $f'$ est continue sur $\R$.`, T`$x^2\sin\frac1x$ : $f'$ n’a pas de limite en $0$.`],
  [false, T`$x\mapsto x\sin\frac1x$ (prolongée par $0$) est dérivable en $0$.`, 'Le taux $\\sin\\frac1h$ n’a pas de limite.'],
  [true, T`Si $f$ et $g$ sont dérivables en $a$ et $g(a)\neq0$, alors $\frac fg$ est dérivable en $a$.`, 'Règle du quotient.'],
  [false, T`Si $fg$ est dérivable en $a$, alors $f$ et $g$ le sont.`, T`$f=g=\abs x$ : $fg=x^2$.`],
  [true, T`Une fonction dérivable et paire a une dérivée impaire.`, T`Dériver $f(-x)=f(x)$ : $-f'(-x)=f'(x)$.`],
  [false, T`Si $f'(a)>0$, alors $f$ est croissante au voisinage de $a$.`, T`$x+2x^2\sin\frac1x$ en $0$ : $f'(0)=1$, et $f$ n’est monotone sur aucun voisinage de $0$.`],
  [true, T`$x\mapsto\sqrt[3]x$ n'est pas dérivable en $0$.`, 'Le taux $h^{-2/3}\\to+\\infty$.'],
];

export const ITEMS = [
  qcm('a4-power', 'Calcul de dérivées', R => { const n = R.int(2, 7), a = R.nonzero(-3, 3);
    return single(T`Dérivée de $x\mapsto x^{${n}}$ en $${a}$ ?`, ok(`$${n * a ** (n - 1)}$`, `$${n}\\cdot${par(a)}^{${n - 1}}$.`),
      [no(`$${a ** (n - 1)}$`, 'Le facteur ' + n + ' manque.'), no(`$${n * a ** n}$`, 'L’exposant baisse de $1$.'), no(`$${(n - 1) * a ** (n - 1)}$`, 'Le facteur est $n$, pas $n-1$.')], '$(x^n)\'=nx^{n-1}$.'); }),
  qcm('a4-product', 'Calcul de dérivées', R => { const a = R.nonzero(-6, 6), b = R.int(-6, 6);
    return single(T`Dérivée de $x\mapsto(${a}x${sgnTerm(b)})\ee^{x}$ en $0$ ?`, ok(`$${a + b}$`, `$(${a}+${par(a)}x${sgnTerm(b)})\\ee^x$ en $0$.`),
      [no(`$${a}$`, 'Il manque le terme $u\\,v\'$.'), no(`$${b}$`, 'Il manque le terme $u\'v$.'), no(`$${a * b}$`, 'La dérivée d’un produit n’est pas le produit des dérivées.')], '$(uv)\'=u\'v+uv\'$.'); }),
  qcm('a4-quotient', 'Calcul de dérivées', R => { let a, b, c, d; do { a = R.nonzero(-5, 5); b = R.int(-5, 5); c = R.nonzero(-5, 5); d = R.nonzero(-5, 5); } while (a * d === b * c);
    return single(T`Dérivée de $x\mapsto\frac{${a}x${sgnTerm(b)}}{${c}x${sgnTerm(d)}}$ en $0$ ?`, ok(`$${fr(a * d - b * c, d * d)}$`, `$\\frac{ad-bc}{(cx+d)^2}$ en $0$ : $\\frac{${a * d - b * c}}{${d * d}}$.`),
      [no(`$${fr(b * c - a * d, d * d)}$`, 'Ordre des termes inversé au numérateur.'), no(`$${fr(a, c)}$`, 'La dérivée d’un quotient n’est pas le quotient des dérivées.'), no(`$${fr(a * d - b * c, d)}$`, 'Le dénominateur est au carré.')], '$\\big(\\frac uv\\big)\'=\\frac{u\'v-uv\'}{v^2}$.'); }),
  qcm('a4-chain-power', 'Dérivée d’une composée', R => { const n = R.int(2, 5), a = R.nonzero(-4, 4), b = R.nonzero(-3, 3);
    return single(T`Dérivée de $x\mapsto(${a}x${sgnTerm(b)})^{${n}}$ en $0$ ?`, ok(`$${n * a * b ** (n - 1)}$`, `$${n}\\cdot${par(a)}\\cdot${par(b)}^{${n - 1}}$.`),
      [no(`$${n * b ** (n - 1)}$`, 'Le facteur $' + a + '$ (dérivée intérieure) manque.'), no(`$${a * b ** n}$`, 'Règle de la puissance oubliée.'), no(`$${n * a ** (n - 1)}$`, 'La puissance porte sur $' + a + 'x' + sgnTerm(b) + '$, évaluée en $0$.')], '$(u^n)\'=nu\'u^{n-1}$.'); }),
  qcm('a4-ln', 'Dérivée d’une composée', R => { const a = R.nonzero(-6, 6), b = R.int(1, 6);
    return single(T`Dérivée de $x\mapsto\ln(${a}x+${b})$ en $0$ ?`, ok(`$${fr(a, b)}$`, '$\\frac{u\'}{u}$.'),
      [no(`$${fr(1, b)}$`, 'Il manque $u\'=' + a + '$.'), no(`$${fr(b, a)}$`, 'Rapport inversé.'), no(`$${a}$`, 'Il faut diviser par $u(0)=' + b + '$.')], '$(\\ln u)\'=\\frac{u\'}u$.'); }),
  qcm('a4-arctan', 'Dérivée d’une composée', R => { const k = R.nonzero(-5, 5), x = R.int(-2, 2);
    return single(T`Dérivée de $x\mapsto\arctan(${k}x)$ en $${x}$ ?`, ok(`$${fr(k, 1 + k * k * x * x)}$`, `$\\frac{${k}}{1+(${k}\\cdot${par(x)})^2}$.`),
      [no(`$${fr(1, 1 + k * k * x * x)}$`, 'Le facteur ' + k + ' manque.'), no(`$${fr(k, 1 + x * x)}$`, 'Le carré porte sur $' + k + 'x$.'), no(`$${fr(k, 1 - k * k * x * x || 3)}$`, 'C’est $1+u^2$.')], '$(\\arctan u)\'=\\frac{u\'}{1+u^2}$.'); }),
  qcm('a4-inverse-der', 'Dérivée d’une réciproque', R => { const k = R.int(-3, 3);
    return single(T`$f(x)=x^3+x$. Que vaut $(f^{-1})'(${k ** 3 + k})$ ?`, ok(`$${fr(1, 3 * k * k + 1)}$`, `$f(${k})=${k ** 3 + k}$ et $\\frac1{f'(${k})}=\\frac1{${3 * k * k + 1}}$.`),
      [no(`$${3 * k * k + 1}$`, 'C’est $f\'(' + k + ')$, pas son inverse.'), no(`$${fr(1, 3 * (k ** 3 + k) ** 2 + 1)}$`, 'Il faut évaluer $f\'$ en $f^{-1}(y)=' + k + '$, pas en $y$.'), no('elle n’existe pas', '$f\'$ ne s’annule pas.')], '$(f^{-1})\'(y)=\\frac1{f\'(f^{-1}(y))}$.'); }),
  qcm('a4-tangent', 'Tangente', R => { const a = R.nonzero(-4, 4);
    return single(T`Équation de la tangente à $y=x^2$ au point d'abscisse $${a}$ ?`, ok(T`$y=${2 * a}x${sgnTerm(-a * a)}$`, `$y=f'(a)(x-a)+f(a)=${2 * a}(x-${par(a)})+${a * a}$.`),
      [no(T`$y=${2 * a}x${sgnTerm(a * a)}$`, 'Erreur de signe sur l’ordonnée à l’origine.'), no(T`$y=${a}x${sgnTerm(-a * a)}$`, 'La pente est $2a$.'), no(T`$y=${2 * a}x$`, 'La tangente passe par $(' + a + ',' + a * a + ')$.')], '$y=f\'(a)(x-a)+f(a)$.'); }),
  qcm('a4-pool-truths', 'Dérivabilité', R => fromPool(R, 'Quelles affirmations sont vraies ?', DERIV_TRUTHS, 'Chaque affirmation fausse a un contre-exemple simple.')),
  qcm('a4-leibniz', 'Dérivées successives', R => { const n = R.int(2, 9), k = R.nonzero(-3, 3);
    return single(T`Que vaut la dérivée $${n}$-ième de $x\mapsto x\ee^{${k}x}$ en $0$ ?`, ok(`$${n * k ** (n - 1)}$`, `Leibniz : seul le terme $\\binom{${n}}1x'\\,(\\ee^{${k}x})^{(${n - 1})}$ reste en $0$.`),
      [no(`$${k ** n}$`, 'Le terme $x\\,(\\ee^{kx})^{(n)}$ est nul en $0$.'), no(`$${n * k ** n}$`, 'L’exposant de $k$ est $n-1$.'), no('$0$', 'Le terme avec $x\'=1$ ne s’annule pas.')], 'Formule de Leibniz.'); }),
  qcm('a4-nth-exp', 'Dérivées successives', R => { const n = R.int(2, 6), k = R.nonzero(-3, 3);
    return single(T`Dérivée $${n}$-ième de $x\mapsto\ee^{${k}x}$ en $0$ ?`, ok(`$${k ** n}$`, `$${par(k)}^{${n}}\\ee^{${k}x}$.`),
      [no(`$${n * k}$`, 'Chaque dérivation multiplie par $k$.'), no('$1$', 'Le facteur $k^n$ manque.'), no(`$${k ** (n - 1)}$`, 'On dérive ' + n + ' fois.')], '$(\\ee^{kx})^{(n)}=k^n\\ee^{kx}$.'); }),
  qcm('a4-nth-geom', 'Dérivées successives', R => { const n = R.int(2, 6);
    return single(T`Dérivée $${n}$-ième de $x\mapsto\frac1{1-x}$ en $0$ ?`, ok(`$${Q.fact(n)}$`, `$\\frac{${n}!}{(1-x)^{${n + 1}}}$.`),
      [no(`$${n}$`, 'Les facteurs se multiplient : $1\\cdot2\\cdots n$.'), no('$1$', 'Chaque dérivation fait sortir un facteur.'), no(`$${(-1) ** n * Q.fact(n)}$`, 'Les signes se compensent : la dérivée de $(1-x)^{-k}$ est $k(1-x)^{-k-1}$.')], 'Récurrence.'); }),
  qcm('a4-pool-derivable', 'Dérivabilité', R => fromPool(R, 'Quelles fonctions sont dérivables en $0$ ?', [
    [true, T`$x\mapsto x\abs x$`, 'Taux $\\abs h$.'], [false, T`$x\mapsto\abs x$`, 'Taux $\\pm1$.'], [false, T`$x\mapsto\sqrt{\abs x}$`, 'Taux $\\pm\\frac1{\\sqrt{\\abs h}}$, non borné.'],
    [true, T`$x\mapsto x^2\sin\frac1x$ (et $0$ en $0$)`, 'Taux $h\\sin\\frac1h\\to0$.'], [false, T`$x\mapsto x\sin\frac1x$ (et $0$ en $0$)`, 'Taux $\\sin\\frac1h$.'],
    [false, T`$x\mapsto x^{1/3}$`, 'Taux $h^{-2/3}\\to+\\infty$.'], [true, T`$x\mapsto\abs x^{3/2}$`, 'Taux $\\pm\\abs h^{1/2}\\to0$.'], [false, T`$x\mapsto\cos\sqrt{\abs x}$`, 'Le taux tend vers $-\\frac12$ à droite et vers $\\frac12$ à gauche.'],
  ], 'Étudier le taux d’accroissement en $0$, à droite et à gauche.')),
  qcm('a4-sides', 'Dérivabilité', R => { const a = R.int(1, 5);
    return single(T`Dérivées à gauche et à droite de $x\mapsto\abs{x^2-${a * a}}$ en $${a}$ ?`, ok(`$${-2 * a}$ et $${2 * a}$`, 'À gauche $' + a * a + '-x^2$, à droite $x^2-' + a * a + '$.'),
      [no(`$${2 * a}$ et $${2 * a}$`, 'À gauche la fonction est $' + a * a + '-x^2$.'), no('$0$ et $0$', 'Le point n’est pas un extremum lisse.'), no(`$${-a}$ et $${a}$`, 'La dérivée de $x^2$ en $' + a + '$ est $' + 2 * a + '$.')], 'Point anguleux : pas dérivable.'); }),
  qcm('a4-limit-der', 'Taux d’accroissement', R => { const k = R.nonzero(-6, 6);
    return single(T`Limite en $0$ de $\frac{\sqrt{1+${k < 0 ? '(' + k + ')' : k}x}-1}{x}$ ?`, ok(`$${fr(k, 2)}$`, `Taux d’accroissement de $\\sqrt{1+${k < 0 ? '(' + k + ')' : k}x}$ en $0$ : dérivée $\\frac{${k}}{2\\sqrt{1+${k < 0 ? '(' + k + ')' : k}x}}$ en $0$.`),
      [no(`$${k}$`, 'Le facteur $\\frac12$ de la racine manque.'), no('$\\frac12$', 'Le facteur ' + k + ' manque.'), no('$0$', 'Forme $\\frac00$.')], 'Reconnaître un taux d’accroissement.'); }),
  qcm('a4-c1', 'Classe C¹', R => fromPool(R, 'Quelles fonctions sont de classe $\\Cl1$ sur $\\R$ ?', [
    [true, T`$x\mapsto x\abs x$`, T`$f'(x)=2\abs x$, continue.`], [false, T`$x\mapsto x^2\sin\frac1x$ (et $0$ en $0$)`, 'Dérivable, mais $f\'$ discontinue en $0$.'],
    [true, T`$x\mapsto x^3\sin\frac1x$ (et $0$ en $0$)`, T`$f'(x)=3x^2\sin\frac1x-x\cos\frac1x\to0=f'(0)$.`], [false, T`$x\mapsto\abs x$`, 'Pas dérivable en $0$.'],
    [true, T`$x\mapsto\ee^{-x^2}$`, 'Composée de fonctions de classe $\\Cl\\infty$.'], [false, T`$x\mapsto\abs x^{1/2}$`, 'Pas dérivable en $0$.'],
  ], 'Dérivable, et la dérivée est continue.')),
  qcm('a4-der-param', 'Dérivabilité', R => { const c = R.nonzero(-3, 3);
    // f(x) = x^2 for x <= c, a x + b for x > c: continuity and derivability give a = 2c, b = -c^2
    return single(T`Pour quelles valeurs de $\alpha,\beta$ la fonction égale à $x^2$ si $x\le${c}$ et à $\alpha x+\beta$ si $x>${c}$ est-elle dérivable en $${c}$ ?`, ok(`$\\alpha=${2 * c}$, $\\beta=${-c * c}$`, 'Continuité : $' + c + '\\alpha+\\beta=' + c * c + '$ ; dérivées égales : $\\alpha=' + 2 * c + '$.'),
      [no(`$\\alpha=${2 * c}$, $\\beta=${c * c}$`, 'La continuité impose $\\beta=' + c * c + '-' + (2 * c * c) + '$.'), no(`$\\alpha=${c}$, $\\beta=0$`, 'La pente doit être la dérivée de $x^2$ en $' + c + '$.'), no('aucune', 'Deux conditions, deux inconnues : une solution.')], 'Continuité, puis égalité des dérivées à gauche et à droite.'); }),
  qcm('a4-sincos', 'Calcul de dérivées', R => { const k = R.int(1, 4), x = R.pick([0, 'π']);
    const val = x === 0 ? k : (k % 2 ? -k : k);
    return single(T`Dérivée de $x\mapsto\sin(${k}x)$ en $${x === 0 ? '0' : '\\pi'}$ ?`, ok(`$${val}$`, `$${k}\\cos(${k}x)$ en ce point.`),
      [no(`$${-val}$`, 'Valeur du cosinus à vérifier.'), no('$0$', 'C’est $\\sin(' + k + 'x)$ qui s’annule, pas sa dérivée.'), no(`$${x === 0 ? 1 : (k % 2 ? -1 : 1)}$`, 'Le facteur ' + k + ' manque.')], '$(\\sin u)\'=u\'\\cos u$.'); }),
  qcm('a4-xx', 'Calcul de dérivées', R => { const a = R.int(2, 4);
    return single(T`Dérivée de $x\mapsto x^{x}$ en $${a}$ ?`, ok(T`$${a ** a}(1+\ln ${a})$`, '$x^x=\\ee^{x\\ln x}$, dérivée $(1+\\ln x)x^x$.'),
      [no(T`$${a}\cdot${a}^{${a - 1}}$`, 'La règle $nx^{n-1}$ vaut pour un exposant constant.'), no(T`$${a ** a}\ln ${a}$`, 'Elle vaut pour une base constante.'), no(T`$1+\ln ${a}$`, 'Il manque le facteur $x^x$.')], 'Écrire $x^x=\\ee^{x\\ln x}$.'); }),
  qcm('a4-even-odd', 'Dérivabilité', R => { const k = R.int(2, 6);
    return single(T`$f$ est dérivable et paire, avec $f'(${k})=${k + 1}$. Que vaut $f'(-${k})$ ?`, ok(`$${-(k + 1)}$`, 'La dérivée d’une fonction paire est impaire.'),
      [no(`$${k + 1}$`, 'La dérivée d’une fonction paire n’est pas paire.'), no('$0$', 'Seulement en $0$.'), no('on ne peut pas savoir', 'Dériver $f(-x)=f(x)$ suffit.')], '$-f\'(-x)=f\'(x)$.'); }),
  qcm('a4-arcsin-der', 'Dérivée d’une réciproque', R => { const [a, , c] = R.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17]]), b = Math.sqrt(c * c - a * a);
    return single(T`Dérivée de $\arcsin$ en $${fr(a, c)}$ ?`, ok(`$${fr(c, b)}$`, `$\\frac1{\\sqrt{1-x^2}}=\\frac1{${fr(b, c)}}$.`),
      [no(`$${fr(b, c)}$`, 'Il faut l’inverse.'), no(`$${fr(-c, b)}$`, 'C’est la dérivée de $\\arccos$.'), no(`$${fr(c * c, c * c - a * a)}$`, 'La racine carrée est oubliée.')], '$\\arcsin\'(x)=\\frac1{\\sqrt{1-x^2}}$.'); }),
  qcm('a4-rate-limit', 'Taux d’accroissement', R => { const a = R.int(2, 6);
    return single(T`Limite en $${a}$ de $\frac{\ln x-\ln ${a}}{x-${a}}$ ?`, ok(`$${fr(1, a)}$`, 'Taux d’accroissement de $\\ln$ en $' + a + '$ : $\\frac1{' + a + '}$.'),
      [no(`$${a}$`, 'La dérivée de $\\ln$ est $\\frac1x$.'), no('$0$', 'Forme $\\frac00$.'), no(`$\\ln ${a}$`, 'C’est la valeur, pas la dérivée.')], 'Reconnaître la dérivée.'); }),
  qcm('a4-tan-der', 'Calcul de dérivées', R => { const [x, v] = R.pick([['0', '1'], [T`\frac\pi4`, '2'], [T`\frac\pi3`, '4'], [T`\frac\pi6`, T`\frac43`]]);
    return single(T`Dérivée de $\tan$ en $${x}$ ?`, ok(`$${v}$`, '$1+\\tan^2=\\frac1{\\cos^2}$.'),
      ['$1$', '$2$', '$4$', T`$\frac43$`, '$0$'].filter(t => t !== `$${v}$`).slice(0, 3).map(t => no(t, 'Calculer $1+\\tan^2$ au point.')), '$\\tan\'=1+\\tan^2$.'); }),
  qcm('a4-der-zero', 'Dérivabilité', R => { const k = R.int(1, 4);
    return single(T`Que vaut $\lim_{h\to0}\frac{f(${k}+h)-f(${k}-h)}{2h}$ si $f$ est dérivable en $${k}$ ?`, ok(`$f'(${k})$`, 'Somme de deux taux d’accroissement, divisée par $2$.'),
      [no(`$2f'(${k})$`, 'Le $2h$ du dénominateur compense.'), no('$0$', 'Les deux taux ne se compensent pas.'), no(`$\\frac12f'(${k})$`, 'Chaque moitié tend vers $\\frac12f\'(' + k + ')$.')], '$\\frac{f(a+h)-f(a)}{2h}+\\frac{f(a)-f(a-h)}{2h}$.'); }),
  qcm('a4-exp-chain', 'Dérivée d’une composée', R => { const a = R.nonzero(-5, 5), b = R.nonzero(-5, 5);
    return single(T`Dérivée de $x\mapsto\ee^{${a}x^2${sgnTerm(b)}x}$ en $0$ ?`, ok(`$${b}$`, `$(${2 * a}x${sgnTerm(b)})\\ee^{${a}x^2${sgnTerm(b)}x}$ en $0$.`),
      [no('$1$', 'La dérivée de l’exposant manque.'), no(`$${2 * a + b}$`, 'La dérivée de l’exposant est évaluée en $0$, pas en $1$.'), no('$0$', 'Le terme $' + b + 'x$ de l’exposant a une dérivée non nulle.')], '$(\\ee^u)\'=u\'\\ee^u$.'); }),
  // ---------------------------------------------------------------- quiz
  quiz('a4q-power', 'Calcul de dérivées', R => { const n = R.int(2, 6), a = R.nonzero(-3, 3);
    return { stem: T`Calculer la dérivée de $x^{${n}}$ en $${a}$.`, type: 'int', answer: n * a ** (n - 1), expl: '$nx^{n-1}$.' }; }),
  quiz('a4q-product', 'Calcul de dérivées', R => { const a = R.nonzero(-9, 9), b = R.int(-9, 9);
    return { stem: T`Calculer la dérivée de $(${a}x${sgnTerm(b)})\ee^x$ en $0$.`, type: 'int', answer: a + b, expl: '$(uv)\'=u\'v+uv\'$.' }; }),
  quiz('a4q-quotient', 'Calcul de dérivées', R => { let a, b, c, d; do { a = R.nonzero(-5, 5); b = R.int(-5, 5); c = R.nonzero(-5, 5); d = R.nonzero(-5, 5); } while (a * d === b * c);
    return { stem: T`Calculer la dérivée de $\frac{${a}x${sgnTerm(b)}}{${c}x${sgnTerm(d)}}$ en $0$.`, type: 'rat', answer: frac(a * d - b * c, d * d), expl: '$\\frac{ad-bc}{d^2}$.' }; }),
  quiz('a4q-chain', 'Dérivée d’une composée', R => { const n = R.int(2, 5), a = R.nonzero(-4, 4), b = R.nonzero(-3, 3);
    return { stem: T`Calculer la dérivée de $(${a}x${sgnTerm(b)})^{${n}}$ en $0$.`, type: 'int', answer: n * a * b ** (n - 1), expl: '$nu\'u^{n-1}$.' }; }),
  quiz('a4q-ln', 'Dérivée d’une composée', R => { const a = R.nonzero(-9, 9), b = R.int(1, 9);
    return { stem: T`Calculer la dérivée de $\ln(${a}x+${b})$ en $0$.`, type: 'rat', answer: frac(a, b), expl: '$\\frac{u\'}u$.' }; }),
  quiz('a4q-inverse', 'Dérivée d’une réciproque', R => { const k = R.int(-3, 3);
    return { stem: T`$f(x)=x^3+x$. Calculer $(f^{-1})'(${k ** 3 + k})$.`, type: 'rat', answer: frac(1, 3 * k * k + 1), expl: '$\\frac1{f\'(' + k + ')}$.' }; }),
  quiz('a4q-leibniz', 'Dérivées successives', R => { const n = R.int(2, 8), k = R.nonzero(-3, 3);
    return { stem: T`Calculer la dérivée $${n}$-ième de $x\ee^{${k}x}$ en $0$.`, type: 'int', answer: n * k ** (n - 1), expl: 'Formule de Leibniz.' }; }),
  quiz('a4q-nth-exp', 'Dérivées successives', R => { const n = R.int(2, 6), k = R.nonzero(-3, 3);
    return { stem: T`Calculer la dérivée $${n}$-ième de $\ee^{${k}x}$ en $0$.`, type: 'int', answer: k ** n, expl: '$k^n$.' }; }),
  quiz('a4q-sqrt-rate', 'Taux d’accroissement', R => { const k = R.nonzero(-9, 9);
    return { stem: T`Limite en $0$ de $\frac{\sqrt{1+${k < 0 ? '(' + k + ')' : k}x}-1}{x}$.`, type: 'rat', answer: frac(k, 2), expl: 'Dérivée de $\\sqrt{1+kx}$ en $0$.' }; }),
  quiz('a4q-arctan', 'Dérivée d’une composée', R => { const k = R.nonzero(-5, 5), x = R.int(-2, 2);
    return { stem: T`Calculer la dérivée de $\arctan(${k}x)$ en $${x}$.`, type: 'rat', answer: frac(k, 1 + k * k * x * x), expl: '$\\frac{u\'}{1+u^2}$.' }; }),
];
