// Analyse 1, chapter 5 (extrema, Rolle, mean value theorem, Taylor-Lagrange): QCM and quiz generators for the
// question bank. Every answer is computed from the drawn numbers. Checked by tests/analysis1.test.mjs.
import * as Q from './algebra1-qbank.js';
const T = String.raw;
const { qcm, quiz, right: ok, wrong: no, single, fromPool, frac, ftex } = Q;
const fr = (p, q) => ftex(frac(p, q));
const sgnTerm = c => (c < 0 ? `-${Math.abs(c)}` : `+${c}`);
const par = n => (n < 0 ? `(${n})` : `${n}`);
// smallest n with 3 / (n+1)! <= 10^-p
const termsForE = p => { let n = 0; while (3 / Q.fact(n + 1) > 10 ** -p) n++; return n; };

const MVT_TRUTHS = [
  [true, T`Si $f$ est dérivable sur $\R$ et a deux zéros, $f'$ s'annule entre les deux.`, 'Théorème de Rolle.'],
  [false, T`Si $f'(a)=0$, $f$ a un extremum local en $a$.`, T`$x^3$ en $0$.`],
  [true, T`Si $f$ a un extremum local en un point intérieur où elle est dérivable, sa dérivée y est nulle.`, 'Condition nécessaire.'],
  [false, T`Sur $\ff ab$, le maximum d'une fonction dérivable est atteint en un point où $f'=0$.`, 'Il peut être atteint en une borne.'],
  [true, T`Si $\abs{f'}\le k$ sur un intervalle, $f$ y est $k$-lipschitzienne.`, 'Inégalité des accroissements finis.'],
  [false, T`Si $f'>0$ sur $\R^*$, $f$ est croissante sur $\R^*$.`, T`$-\frac1x$ : $\R^*$ n’est pas un intervalle.`],
  [true, T`Si $f'=0$ sur un intervalle, $f$ y est constante.`, 'Accroissements finis.'],
  [false, T`Si $f$ est dérivable et $\lim_{+\infty}f'=0$, $f$ a une limite finie en $+\infty$.`, T`$\ln x$, ou $\sqrt x$.`],
  [true, T`Une dérivée vérifie la propriété des valeurs intermédiaires, même si elle n'est pas continue.`, 'Théorème de Darboux.'],
  [false, T`Le point $c$ des accroissements finis est le milieu de $\ff ab$.`, 'Seulement pour un trinôme ; en général on ne connaît pas $c$.'],
  [true, T`Si $P$ est un polynôme de degré $n$ à $n$ racines réelles distinctes, $P'$ a $n-1$ racines réelles distinctes.`, 'Rolle entre deux racines consécutives, et $P\'$ est de degré $n-1$.'],
];
const INEQ = [
  [true, T`$\ee^x\ge1+x$ pour tout réel $x$`, 'Accroissements finis ou convexité.'], [true, T`$\ln(1+x)\le x$ pour $x>-1$`, 'Accroissements finis.'],
  [true, T`$\abs{\sin x-\sin y}\le\abs{x-y}$`, '$\\abs{\\cos}\\le1$.'], [true, T`$\sin x\le x$ pour $x\ge0$`, '$x-\\sin x$ est croissante, nulle en $0$.'],
  [false, T`$\ee^x\le1+x+x^2$ pour tout $x\ge0$`, T`Fausse pour $x=2$ : $\ee^2\approx7{,}39>7$.`], [false, T`$\ln x\ge x-1$ pour $x>0$`, T`C’est le contraire : $\ln x\le x-1$.`],
  [true, T`$\abs{\arctan x-\arctan y}\le\abs{x-y}$`, '$\\arctan\'\\le1$.'], [false, T`$\abs{x^2-y^2}\le2\abs{x-y}$ pour tous réels`, 'La dérivée $2x$ n’est pas bornée par $2$ sur $\\R$.'],
  [true, T`$\cos x\ge1-\frac{x^2}2$ pour tout réel $x$`, 'Taylor-Lagrange à l’ordre $1$ : le reste $-\\frac{\\cos c}{2}x^2\\ge-\\frac{x^2}2$.'],
];

export const ITEMS = [
  qcm('a5-critical-cubic', 'Extrema', R => { const a = R.int(1, 4);
    return single(T`Où $x\mapsto x^3-${3 * a * a}x$ a-t-elle un maximum local ?`, ok(`en $${-a}$`, `$f'(x)=3(x-${a})(x+${a})$ : positive, puis négative en $${-a}$.`),
      [no(`en $${a}$`, 'C’est le minimum local.'), no('en $0$', '$0$ n’est pas un point critique.'), no('nulle part', 'La dérivée change de signe en $' + (-a) + '$.')], 'Signe de $f\'$ autour des points critiques.'); }),
  qcm('a5-rolle-c', 'Rolle', R => { const p = R.int(-5, 3), q = p + R.int(1, 6);
    return single(T`$f(x)=x^2${sgnTerm(-(p + q))}x$ vérifie $f(${p})=f(${q})$. Quel point donne le théorème de Rolle ?`, ok(`$${fr(p + q, 2)}$`, '$f\'(c)=2c-(' + (p + q) + ')=0$.'),
      [no(`$${p + q}$`, 'La dérivée est $2x-(' + (p + q) + ')$.'), no('$0$', 'La dérivée ne s’annule pas en $0$ en général.'), no(`$${fr(q - p, 2)}$`, 'C’est la demi-longueur, pas le milieu.')], 'Pour un trinôme, $c$ est le milieu.'); }),
  qcm('a5-mvt-square', 'Accroissements finis', R => { const a = R.int(-4, 3), b = a + R.int(1, 5);
    return single(T`Quel point $c$ donne le théorème des accroissements finis pour $x\mapsto x^2$ sur $\ff{${a}}{${b}}$ ?`, ok(`$${fr(a + b, 2)}$`, `$${b * b - a * a}=2c\\cdot${b - a}$.`),
      [no(`$${fr(a * a + b * b, 2)}$`, 'C’est la moyenne des valeurs, pas le point.'), no(`$${fr(b - a, 2)}$`, 'Demi-longueur.'), no(`$${b + a}$`, 'Il manque le facteur $\\frac12$.')], 'Pente de la corde $a+b$, dérivée $2c$.'); }),
  qcm('a5-mvt-inv', 'Accroissements finis', R => { const a = R.int(1, 4), b = a * R.pick([4, 9]) ;
    const s = Math.sqrt(a * b);
    return single(T`Quel point $c$ donne le théorème des accroissements finis pour $x\mapsto\frac1x$ sur $\ff{${a}}{${b}}$ ?`, ok(`$${s}$`, `$-\\frac1{c^2}=\\frac{\\frac1{${b}}-\\frac1{${a}}}{${b - a}}=-\\frac1{${a * b}}$.`),
      [no(`$${fr(a + b, 2)}$`, 'Le milieu ne convient que pour un trinôme.'), no(`$${a * b}$`, 'C’est $c^2$.'), no(`$${fr(2 * a * b, a + b)}$`, 'C’est la moyenne harmonique.')], '$c=\\sqrt{ab}$, la moyenne géométrique.'); }),
  qcm('a5-roots-quartic', 'Rolle', R => { const q = R.int(-3, 7);
    const n = q < 3 ? 2 : q === 3 ? 1 : 0;
    return single(T`Combien de racines réelles a $x^4-4x${sgnTerm(q)}$ ?`, ok(`$${n}$`, `$f'(x)=4(x^3-1)$ s’annule seulement en $1$, minimum $f(1)=${q - 3}$.`),
      ['$0$', '$1$', '$2$', '$4$'].filter(t => t !== `$${n}$`).map(t => no(t, 'Une seule valeur critique : au plus deux racines, selon le signe du minimum $' + (q - 3) + '$.')), 'Rolle et le signe du minimum.'); }),
  qcm('a5-segment-max', 'Extrema', R => { const a = -R.int(1, 3), b = R.int(2, 3);
    const f = x => x ** 3 - 3 * x, cand = [a, b, ...[-1, 1].filter(x => x > a && x < b)], vals = cand.map(f), M = Math.max(...vals);
    return single(T`Maximum de $x\mapsto x^3-3x$ sur $\ff{${a}}{${b}}$ ?`, ok(`$${M}$`, `Candidats : bornes $${a}$, $${b}$ et points critiques $\\pm1$ ; valeurs ${cand.map(x => '$' + f(x) + '$').join(', ')}.`),
      [no('$2$', 'C’est le maximum local en $-1$, à comparer avec les bornes.'), no(`$${f(a)}$`, 'Valeur en $' + a + '$.'), no('$-2$', 'C’est un minimum.')], 'Comparer les valeurs aux points critiques et aux bornes.'); }),
  qcm('a5-pool-truths', 'Théorèmes', R => fromPool(R, 'Quelles affirmations sont vraies ?', MVT_TRUTHS, 'Les hypothèses comptent : intervalle, dérivabilité, point intérieur.')),
  qcm('a5-pool-ineq', 'Inégalités', R => fromPool(R, 'Quelles inégalités sont vraies ?', INEQ, 'Accroissements finis, monotonie, Taylor-Lagrange.')),
  qcm('a5-lipschitz', 'Inégalités', R => { const k = R.int(2, 7), f = R.pick(['sin', 'cos']);
    return single(`Meilleure constante $L$ telle que $\\abs{\\${f}(${k}x)-\\${f}(${k}y)}\\le L\\abs{x-y}$ pour tous réels ?`, ok(`$${k}$`, `$\\abs{f'}\\le${k}$, avec égalité en certains points.`),
      [no('$1$', 'La dérivée est multipliée par ' + k + '.'), no(`$${fr(1, k)}$`, 'Rapport inversé.'), no(`$${k * k}$`, 'La dérivée de $' + f + '(' + k + 'x)$ est de l’ordre de ' + k + ', pas ' + k * k + '.')], 'Majorer $\\abs{f\'}$.'); }),
  qcm('a5-taylor-coef', 'Taylor', R => { const m = R.nonzero(-3, 3), k = R.int(2, 5);
    return single(T`Coefficient de $x^{${k}}$ dans le polynôme de Taylor en $0$ de $x\mapsto\ee^{${m}x}$ ?`, ok(`$${fr(m ** k, Q.fact(k))}$`, `$\\frac{f^{(${k})}(0)}{${k}!}=\\frac{${par(m)}^{${k}}}{${Q.fact(k)}}$.`),
      [no(`$${m ** k}$`, 'Il faut diviser par $' + k + '!$.'), no(`$${fr(m, Q.fact(k))}$`, 'La dérivée $' + k + '$-ième fait sortir $m^{' + k + '}$.'), no(`$${fr(m ** k, k)}$`, 'C’est $k!$, pas $k$.')], '$c_k=\\frac{f^{(k)}(0)}{k!}$.'); }),
  qcm('a5-taylor-ln', 'Taylor', R => { const k = R.int(2, 7);
    return single(T`Coefficient de $x^{${k}}$ dans le polynôme de Taylor en $0$ de $\ln(1+x)$ ?`, ok(`$${fr(k % 2 ? 1 : -1, k)}$`, `$f^{(${k})}(0)=(-1)^{${k + 1}}(${k - 1})!$, divisé par $${k}!$.`),
      [no(`$${fr(k % 2 ? -1 : 1, k)}$`, 'Signe : les termes alternent, $+x$, $-\\frac{x^2}2$, …'), no(`$${fr(1, Q.fact(k))}$`, 'Ce sont les coefficients de $\\ee^x$.'), no(`$${fr(k % 2 ? 1 : -1, k + 1)}$`, 'Décalage d’indice.')], '$\\ln(1+x)=x-\\frac{x^2}2+\\frac{x^3}3-\\cdots$.'); }),
  qcm('a5-e-terms', 'Taylor', R => { const p = R.int(2, 8), n = termsForE(p);
    return single(T`Plus petit $n$ tel que $\frac{3}{(n+1)!}\le10^{-${p}}$ (pour approcher $\ee$ par $\sum_{k=0}^n\frac1{k!}$) ?`, ok(`$${n}$`, `$${n + 1}!=${Q.fact(n + 1)}$ et $${n}!=${Q.fact(n)}$.`),
      [no(`$${n - 1}$`, `$\\frac{3}{${n}!}>10^{-${p}}$.`), no(`$${p}$`, 'Les factorielles croissent plus vite que les puissances de $10$ : il faut calculer.'), no(`$${n + 2}$`, 'Convient, mais pas le plus petit.')].filter(c => c[1] !== `$${n}$`), 'Inégalité de Taylor-Lagrange pour $\\exp$ sur $\\ff01$.'); }),
  qcm('a5-monotone-sign', 'Variations', R => { const p = R.int(-4, 2), q = p + R.int(1, 4);
    return single(T`$f'(x)=(x${sgnTerm(-p)})(x${sgnTerm(-q)})$ sur $\R$. Sur quel intervalle $f$ décroît-elle ?`, ok(T`$\ff{${p}}{${q}}$`, 'La dérivée est négative entre les racines.'),
      [no(T`$\of{-\infty}{${p}}$`, 'La dérivée y est positive.'), no(T`$\fo{${q}}{+\infty}$`, 'La dérivée y est positive.'), no('$\\R$', 'La dérivée change de signe.')], 'Signe d’un trinôme : positif à l’extérieur des racines.'); }),
  qcm('a5-error-sqrt', 'Accroissements finis', R => { const a = R.int(3, 12), h = R.int(1, 3);
    return single(T`Quelle majoration de $\sqrt{${a * a + h}}-${a}$ donnent les accroissements finis ?`, ok(`$${fr(h, 2 * a)}$`, `$\\frac{${h}}{2\\sqrt c}$ avec $c>${a * a}$, donc $<\\frac{${h}}{${2 * a}}$.`),
      [no(`$${fr(h, a)}$`, 'Il manque le $2$ de $\\frac1{2\\sqrt c}$.'), no(`$\\sqrt{${h}}$`, 'La racine d’une somme n’est pas la somme des racines.'), no(`$${fr(h, 2 * a * a)}$`, 'C’est $\\sqrt c\\ge' + a + '$, pas $c$.')], '$\\sqrt{a^2+h}-a=\\frac{h}{2\\sqrt c}$.'); }),
  qcm('a5-max-xexp', 'Extrema', R => { const k = R.int(1, 5);
    return single(T`Où $x\mapsto x\ee^{-${k}x}$ atteint-elle son maximum sur $\R$ ?`, ok(`en $${fr(1, k)}$`, `$f'(x)=(1-${k}x)\\ee^{-${k}x}$.`),
      [no(`en $${k}$`, 'Inverse de la bonne valeur.'), no('en $0$', '$f\'(0)=1>0$.'), no('nulle part', 'La fonction tend vers $0$ en $+\\infty$ et vers $-\\infty$ en $-\\infty$ : un maximum existe.')], 'Annuler la dérivée et étudier son signe.'); }),
  qcm('a5-min-sum', 'Extrema', R => { const k = R.int(1, 9);
    return single(T`Minimum de $x\mapsto x+\frac{${k * k}}{x}$ sur $\oo0{+\infty}$ ?`, ok(`$${2 * k}$`, `En $x=${k}$ : $f'(x)=1-\\frac{${k * k}}{x^2}$.`),
      [no(`$${k}$`, 'C’est le point, pas la valeur.'), no(`$${k * k + 1}$`, 'Valeur en $1$, pas le minimum.'), no('$0$', 'La fonction est positive.')], 'Ou : $x+\\frac{k^2}x\\ge2k$ par l’inégalité arithmético-géométrique.'); }),
  qcm('a5-contraction', 'Suites récurrentes', R => { const k = R.int(2, 5), p = R.int(2, 6); let n = 0; while (k ** n < 10 ** p) n++;
    return single(T`$\abs{u_n-\ell}\le\big(${fr(1, k)}\big)^n$. Plus petit $n$ garantissant $\abs{u_n-\ell}\le10^{-${p}}$ ?`, ok(`$${n}$`, `$${k}^{${n}}=${k ** n}\\ge10^{${p}}$ et $${k}^{${n - 1}}=${k ** (n - 1)}<10^{${p}}$.`),
      [no(`$${n - 1}$`, 'Pas assez : $' + k + '^{' + (n - 1) + '}<10^{' + p + '}$.'), no(`$${p}$`, k === 10 ? '' : 'Le rapport est $\\frac1{' + k + '}$, pas $\\frac1{10}$.'), no(`$${n + 3}$`, 'Convient, mais pas le plus petit.')], 'Il faut $' + k + '^n\\ge10^{' + p + '}$.'); }),
  qcm('a5-darboux', 'Théorèmes', R => fromPool(R, 'Quelles fonctions peuvent être la dérivée d’une fonction dérivable sur $\\R$ ?', [
    [true, T`$x\mapsto\cos x$`, 'Dérivée de $\\sin$.'], [false, T`$x\mapsto\Ent(x)$`, 'Elle a des sauts : une dérivée n’en a pas (Darboux).'],
    [true, T`$x\mapsto2x\sin\frac1x-\cos\frac1x$, et $0$ en $0$`, 'Dérivée de $x^2\\sin\\frac1x$ prolongée par $0$.'], [false, T`$x\mapsto$ signe de $x$`, 'Saut en $0$.'],
    [true, T`$x\mapsto\abs x$`, 'Dérivée de $\\frac{x\\abs x}2$.'], [false, T`$x\mapsto1$ sur $\Q$, $0$ ailleurs`, 'Elle ne vérifie pas les valeurs intermédiaires.'],
  ], 'Une dérivée vérifie la propriété des valeurs intermédiaires (Darboux).')),
  qcm('a5-lim-der', 'Limite de la dérivée', R => { const k = R.int(2, 4);
    return single(T`$f(x)=x^{${k}}\ln\abs x$, $f(0)=0$. Que donne le théorème de la limite de la dérivée en $0$ ?`, ok(`$f'(0)=0$, et $f$ est de classe $\\Cl1$`, `$f'(x)=${k}x^{${k - 1}}\\ln\\abs x+x^{${k - 1}}\\to0$.`),
      [no('$f$ n’est pas dérivable en $0$', 'La dérivée a une limite finie en $0$.'), no(`$f'(0)=${k}$`, 'Croissances comparées : $x^{' + (k - 1) + '}\\ln\\abs x\\to0$.'), no('le théorème ne s’applique pas', 'Continue en $0$, dérivable autour, $f\'$ a une limite : il s’applique.')], 'Continuité en $0$, puis limite de $f\'$.'); }),
  qcm('a5-param-family', 'Extrema', R => { const l = R.pick([-2, -1, 0, 1, 2, 3]);
    const n = l > 0 ? 3 : 1;
    return single(T`Combien de points critiques a $x\mapsto x^4-2\cdot${par(l)}\,x^2$ ?`, ok(`$${n}$`, `$f'(x)=4x(x^2-${par(l)})$.`),
      ['$1$', '$2$', '$3$', '$0$'].filter(t => t !== `$${n}$`).map(t => no(t, 'Factoriser $f\'(x)=4x(x^2-\\lambda)$ et discuter le signe de $\\lambda=' + l + '$.')), 'Discussion selon le signe de $\\lambda$.'); }),
  qcm('a5-cos-taylor', 'Taylor', R => { const n = R.pick([2, 4, 6]);
    return single(T`Polynôme de Taylor d'ordre $${n}$ de $\cos$ en $0$ ?`, ok(n === 2 ? T`$1-\frac{x^2}2$` : n === 4 ? T`$1-\frac{x^2}2+\frac{x^4}{24}$` : T`$1-\frac{x^2}2+\frac{x^4}{24}-\frac{x^6}{720}$`, 'Les dérivées de $\\cos$ en $0$ valent $1,0,-1,0,1,\\dots$'),
      [no(n === 2 ? T`$1+\frac{x^2}2$` : n === 4 ? T`$1+\frac{x^2}2+\frac{x^4}{24}$` : T`$1+\frac{x^2}2+\frac{x^4}{24}+\frac{x^6}{720}$`, 'Ce sont les coefficients de $\\ch$ : les signes alternent pour $\\cos$.'),
        no(n === 2 ? T`$x-\frac{x^3}6$` : n === 4 ? T`$1-x^2+x^4$` : T`$1-\frac{x^2}{2}+\frac{x^4}{4}-\frac{x^6}{6}$`, n === 2 ? 'C’est le début de $\\sin$.' : 'Il faut diviser par $k!$.'),
        no(n === 2 ? T`$1-x^2$` : n === 4 ? T`$1-\frac{x^2}2+\frac{x^4}{12}$` : T`$1-\frac{x^2}2+\frac{x^4}{24}-\frac{x^6}{120}$`, 'Erreur de factorielle.')], 'Coefficients $\\frac{f^{(k)}(0)}{k!}$.'); }),
  qcm('a5-iaf-ln', 'Inégalités', R => { const a = R.int(1, 9);
    return single(T`Quel encadrement de $\ln(${a + 1})-\ln(${a})$ donnent les accroissements finis ?`, ok(T`$${fr(1, a + 1)}<\ln(${a + 1})-\ln(${a})<${fr(1, a)}$`, `$\\frac1c$ avec $${a}<c<${a + 1}$.`),
      [no(T`$${fr(1, a)}<\ln(${a + 1})-\ln(${a})<${fr(1, a + 1)}$`, 'Bornes inversées : $\\frac1c$ est décroissante.'), no(T`$0<\ln(${a + 1})-\ln(${a})<${fr(1, a + 1)}$`, 'La borne supérieure est trop petite.'), no(T`$${a}<\ln(${a + 1})-\ln(${a})<${a + 1}$`, 'Ce sont les bornes de $c$, pas de $\\frac1c$.')], 'Encadrer $\\ln\'(c)=\\frac1c$.'); }),
  qcm('a5-global', 'Extrema', R => { const a = R.int(1, 3);
    return single(T`$f(x)=\abs{x-${a}}$ sur $\ff0{${2 * a + 1}}$ : où est son minimum ?`, ok(`en $${a}$, où $f$ n’est pas dérivable`, 'Les candidats sont aussi les points de non-dérivabilité.'),
      [no('en un point où $f\'=0$', '$f\'=\\pm1$ partout où elle existe.'), no('en $0$', 'Valeur $' + a + '$, pas minimale.'), no(`en $${2 * a + 1}$`, 'Valeur $' + (a + 1) + '$.')], 'Bornes, points critiques et points de non-dérivabilité.'); }),
  qcm('a5-rolle-hyp', 'Rolle', R => { const k = R.int(1, 4);
    return single(T`Peut-on appliquer le théorème de Rolle à $x\mapsto\abs{x}^{1/${k + 1}}$ sur $\ff{-1}1$ ?`, ok('Non : elle n’est pas dérivable en $0$.', 'Tangente verticale en $0$ ; la conclusion est d’ailleurs fausse.'),
      [no('Oui, avec $c=0$.', '$f$ n’est pas dérivable en $0$.'), no('Non : $f(-1)\\neq f(1)$.', 'Les deux valent $1$.'), no('Non : elle n’est pas continue.', 'Elle est continue.')], 'Vérifier les trois hypothèses.'); }),
  qcm('a5-sin-taylor-bound', 'Taylor', R => { const n = R.pick([1, 3, 5]), p = R.int(1, 2);
    return single(T`Majoration de Taylor-Lagrange de $\abs{\sin x-T_{${n}}(x)}$ pour $\abs x\le${p === 1 ? '1' : T`\frac12`}$ ?`, ok(`$${fr(1, Q.fact(n + 1) * (p === 1 ? 1 : 2 ** (n + 1)))}$`, `$\\frac{M\\abs x^{${n + 1}}}{(${n + 1})!}$ avec $M=1$.`),
      [no(`$${fr(1, Q.fact(n) * (p === 1 ? 1 : 2 ** n))}$`, 'L’exposant et la factorielle sont $n+1$.'), no(`$${fr(1, n + 1)}$`, 'Il faut la factorielle.'), no('$0$', 'Le polynôme n’est pas égal au sinus.')], 'Toutes les dérivées de $\\sin$ sont bornées par $1$.'); }),
  // ---------------------------------------------------------------- quiz
  quiz('a5q-rolle', 'Rolle', R => { const p = R.int(-5, 3), q = p + R.int(1, 6);
    return { stem: T`Point $c$ du théorème de Rolle pour $x^2${sgnTerm(-(p + q))}x$ sur $\ff{${p}}{${q}}$.`, type: 'rat', answer: frac(p + q, 2), expl: 'Annuler $2c-(' + (p + q) + ')$.' }; }),
  quiz('a5q-mvt-cube', 'Accroissements finis', R => { const b = R.int(1, 4);
    return { stem: T`Pour $x^3$ sur $\ff0{${b}}$, la pente de la corde vaut $3c^2$. Donner $c^2$.`, type: 'rat', answer: frac(b * b, 3), expl: `Pente $\\frac{${b ** 3}}{${b}}=${b * b}$.` }; }),
  quiz('a5q-roots', 'Rolle', R => { const q = R.int(-3, 7);
    return { stem: T`Nombre de racines réelles de $x^4-4x${sgnTerm(q)}$.`, type: 'int', answer: q < 3 ? 2 : q === 3 ? 1 : 0, expl: 'Minimum $q-3$ en $1$.' }; }),
  quiz('a5q-segment', 'Extrema', R => { const a = -R.int(1, 3), b = R.int(2, 3), f = x => x ** 3 - 3 * x;
    return { stem: T`Maximum de $x^3-3x$ sur $\ff{${a}}{${b}}$.`, type: 'int', answer: Math.max(f(a), f(b), ...[-1, 1].filter(x => x > a && x < b).map(f)), expl: 'Bornes et points critiques.' }; }),
  quiz('a5q-taylor-exp', 'Taylor', R => { const m = R.nonzero(-3, 3), k = R.int(2, 5);
    return { stem: T`Coefficient de $x^{${k}}$ dans le polynôme de Taylor en $0$ de $\ee^{${m}x}$.`, type: 'rat', answer: frac(m ** k, Q.fact(k)), expl: '$\\frac{m^k}{k!}$.' }; }),
  quiz('a5q-taylor-ln', 'Taylor', R => { const k = R.int(2, 9);
    return { stem: T`Coefficient de $x^{${k}}$ dans le polynôme de Taylor en $0$ de $\ln(1+x)$.`, type: 'rat', answer: frac(k % 2 ? 1 : -1, k), expl: '$\\frac{(-1)^{k+1}}k$.' }; }),
  quiz('a5q-e-terms', 'Taylor', R => { const p = R.int(2, 9);
    return { stem: T`Plus petit $n$ tel que $\frac3{(n+1)!}\le10^{-${p}}$.`, type: 'int', answer: termsForE(p), expl: 'Calculer les factorielles successives.' }; }),
  quiz('a5q-max-xexp', 'Extrema', R => { const k = R.int(1, 9);
    return { stem: T`Abscisse du maximum de $x\ee^{-${k}x}$.`, type: 'rat', answer: frac(1, k), expl: 'Annuler $(1-kx)\\ee^{-kx}$.' }; }),
  quiz('a5q-min-sum', 'Extrema', R => { const k = R.int(1, 12);
    return { stem: T`Minimum de $x+\frac{${k * k}}x$ sur $\oo0{+\infty}$.`, type: 'int', answer: 2 * k, expl: 'Atteint en $x=' + k + '$.' }; }),
  quiz('a5q-error', 'Accroissements finis', R => { const a = R.int(3, 12), h = R.int(1, 3);
    return { stem: T`Majoration de $\sqrt{${a * a + h}}-${a}$ donnée par les accroissements finis (sous la forme $\frac{h}{2a}$).`, type: 'rat', answer: frac(h, 2 * a), expl: '$\\frac{h}{2\\sqrt c}<\\frac h{2a}$.' }; }),
];
