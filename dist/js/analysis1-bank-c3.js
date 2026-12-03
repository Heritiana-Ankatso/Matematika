// Analyse 1, chapter 3 (monotone functions, bijections, inverse functions, arcsin, arccos, arctan, hyperbolic
// functions): QCM and quiz generators for the question bank. Every answer is computed from the drawn numbers.
import * as Q from './algebra1-qbank.js';
const T = String.raw;
const { qcm, quiz, right: ok, wrong: no, single, fromPool, frac, ftex } = Q;
const fr = (p, q) => ftex(frac(p, q));
const sgnTerm = c => (c < 0 ? `-${Math.abs(c)}` : `+${c}`);
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]];
// angles as multiples of π/6 or π/4, with exact sines and cosines
const ANG = [
  ['0', '0', '1', '0'], [T`\frac\pi6`, T`\frac12`, T`\frac{\sqrt3}2`, T`\frac{\sqrt3}3`], [T`\frac\pi4`, T`\frac{\sqrt2}2`, T`\frac{\sqrt2}2`, '1'],
  [T`\frac\pi3`, T`\frac{\sqrt3}2`, T`\frac12`, T`\sqrt3`], [T`\frac\pi2`, '1', '0', null],
];

const MONO = [
  [true, T`Une fonction strictement monotone sur un ensemble est injective sur cet ensemble.`, 'Deux points distincts ont des images rangées strictement.'],
  [false, T`Une fonction injective sur $\R$ est monotone.`, T`$\frac1x$ prolongée par $0$ en $0$ : injective sur $\R$, non monotone.`],
  [true, T`Une fonction continue et injective sur un intervalle est strictement monotone.`, 'Résultat du cours, par les valeurs intermédiaires.'],
  [true, T`La réciproque d'une bijection strictement croissante est strictement croissante.`, 'Si $f^{-1}(y)\\ge f^{-1}(y\')$ alors $y\\ge y\'$.'],
  [false, T`La réciproque d'une bijection décroissante est croissante.`, 'Elle est décroissante aussi.'],
  [true, T`Une fonction croissante et majorée sur $\oo0{+\infty}$ a une limite finie en $+\infty$.`, 'Théorème de la limite monotone.'],
  [false, T`Une fonction croissante sur $\R$ est continue sauf en un nombre fini de points.`, 'Elle peut avoir une infinité (dénombrable) de sauts, par exemple $\\Ent$.'],
  [true, T`Si $f$ est impaire et bijective de $\R$ sur $\R$, alors $f^{-1}$ est impaire.`, '$f(-x)=-y$ donne $f^{-1}(-y)=-x$.'],
  [true, T`Le graphe de $f^{-1}$ est le symétrique de celui de $f$ par rapport à la droite $y=x$.`, '$(x,y)$ est sur l’un si et seulement si $(y,x)$ est sur l’autre.'],
  [false, T`Si $f$ est continue et bijective de $\oo01$ sur $\R$, alors $f^{-1}$ n'est pas continue.`, 'Elle est continue : théorème de la bijection.'],
];
const ARC_ID = [
  [true, T`$\arcsin x+\arccos x=\frac\pi2$ pour $x\in\ff{-1}1$`, 'Le cosinus de $\\frac\\pi2-\\arcsin x$ vaut $x$ et cet angle est dans $\\ff0\\pi$.'],
  [true, T`$\arctan x+\arctan\frac1x=\frac\pi2$ pour $x>0$`, 'Dérivée nulle sur $\\oo0{+\\infty}$, valeur en $1$.'],
  [false, T`$\arctan x+\arctan\frac1x=\frac\pi2$ pour tout $x\neq0$`, 'Pour $x<0$ la somme vaut $-\\frac\\pi2$.'],
  [true, T`$\cos(\arcsin x)=\sqrt{1-x^2}$`, 'Le cosinus est positif sur $\\ff{-\\frac\\pi2}{\\frac\\pi2}$.'],
  [false, T`$\arcsin(\sin x)=x$ pour tout réel $x$`, 'Seulement pour $x\\in\\ff{-\\frac\\pi2}{\\frac\\pi2}$.'],
  [true, T`$\sin(\arcsin x)=x$ pour tout $x\in\ff{-1}1$`, 'Définition de la réciproque.'],
  [false, T`$\arccos(-x)=-\arccos x$`, 'On a $\\arccos(-x)=\\pi-\\arccos x$.'],
  [true, T`$\arcsin(-x)=-\arcsin x$`, '$\\arcsin$ est impaire.'],
  [true, T`$\ch^2x-\sh^2x=1$`, 'Calcul direct avec les exponentielles.'],
  [false, T`$\ch$ est une bijection de $\R$ sur $\fo1{+\infty}$`, 'Elle est paire, donc non injective sur $\\R$ ; il faut la restreindre à $\\R_+$.'],
];

export const ITEMS = [
  qcm('a3-affine-inv', 'Réciproques', R => { const a = R.nonzero(-6, 6), b = R.int(-9, 9), y = R.int(-9, 9);
    return single(T`$f(x)=${a}x${sgnTerm(b)}$. Que vaut $f^{-1}(${y})$ ?`, ok(`$${fr(y - b, a)}$`, `Résoudre $${a}x${sgnTerm(b)}=${y}$.`),
      [no(`$${a * y + b}$`, 'C’est $f(' + y + ')$.'), no(`$${fr(y + b, a)}$`, 'Erreur de signe sur ' + b + '.'), no(`$${fr(1, a * y + b || 7)}$`, 'La réciproque n’est pas l’inverse $\\frac1f$.')], 'Résoudre $f(x)=y$ en $x$.'); }),
  qcm('a3-homographic', 'Réciproques', R => { let a, b, c, d; do { a = R.nonzero(-4, 4); b = R.int(-4, 4); c = R.nonzero(-3, 3); d = R.int(-4, 4); } while (a * d - b * c === 0);
    const y = R.int(-4, 4); if (c * y - a === 0) return { stem: '-', multi: false, choices: [] };
    return single(T`$f(x)=\frac{${a}x${sgnTerm(b)}}{${c}x${sgnTerm(d)}}$. Que vaut $f^{-1}(${y})$ ?`, ok(`$${fr(b - d * y, c * y - a)}$`, `$${y}(${c}x${sgnTerm(d)})=${a}x${sgnTerm(b)}$ donne $x=\\frac{${b}-${d}\\cdot${y < 0 ? '(' + y + ')' : y}}{${c}\\cdot${y < 0 ? '(' + y + ')' : y}-${a < 0 ? '(' + a + ')' : a}}$.`),
      [no(`$${fr(a * y + b, c * y + d || 13)}$`, 'C’est $f(' + y + ')$.'), no(`$${fr(d * y + b, a - c * y)}$`, 'Erreur de signe sur $' + b + '$.'), no(`$${fr(b + d * y, c * y + a || 11)}$`, 'Erreur de signe en isolant $x$.')], 'Résoudre $f(x)=y$ en $x$.'); }),
  qcm('a3-arcsin-sin', 'Fonctions circulaires réciproques', R => { const k = R.pick([[5, 6, 1, 6], [2, 3, 1, 3], [3, 4, 1, 4], [7, 6, -1, 6], [4, 3, -1, 3], [5, 4, -1, 4]]);
    const [p, q, rp, rq] = k, show = (n, d) => (n === 1 ? T`\frac\pi${d}` : n === -1 ? T`-\frac\pi${d}` : T`\frac{${n}\pi}{${d}}`);
    return single(T`Que vaut $\arcsin\big(\sin${show(p, q)}\big)$ ?`, ok(`$${show(rp, rq)}$`, 'C’est l’unique angle de $\\ff{-\\frac\\pi2}{\\frac\\pi2}$ de même sinus.'),
      [no(`$${show(p, q)}$`, 'Hors de $\\ff{-\\frac\\pi2}{\\frac\\pi2}$ : $\\arcsin\\circ\\sin$ n’est pas l’identité.'), no(`$${show(-rp, rq)}$`, 'Signe du sinus à vérifier.'), no(`$${show(p - q, q)}$`, 'Soustraire $\\pi$ ne garde pas le sinus.')], '$\\arcsin$ prend ses valeurs dans $\\ff{-\\frac\\pi2}{\\frac\\pi2}$.'); }),
  qcm('a3-arccos-cos', 'Fonctions circulaires réciproques', R => { const [p, q, rp, rq] = R.pick([[-1, 3, 1, 3], [-2, 3, 2, 3], [5, 4, 3, 4], [4, 3, 2, 3], [-1, 6, 1, 6], [7, 6, 5, 6]]);
    const show = (n, d) => (n === 1 ? T`\frac\pi${d}` : n === -1 ? T`-\frac\pi${d}` : T`\frac{${n}\pi}{${d}}`);
    return single(T`Que vaut $\arccos\big(\cos\big(${show(p, q)}\big)\big)$ ?`, ok(`$${show(rp, rq)}$`, 'L’unique angle de $\\ff0\\pi$ de même cosinus.'),
      [no(`$${show(p, q)}$`, 'Hors de $\\ff0\\pi$.'), no(`$${show(-rp, rq)}$`, 'Négatif : hors de $\\ff0\\pi$.'), no(`$${show(rq - rp, rq)}$`, 'C’est le supplémentaire : il change le signe du cosinus.')], '$\\arccos$ prend ses valeurs dans $\\ff0\\pi$.'); }),
  qcm('a3-cos-arcsin', 'Fonctions circulaires réciproques', R => { const [a, b, c] = R.pick(TRIPLES), s = R.sign();
    return single(T`Que vaut $\cos\big(\arcsin(${s < 0 ? '-' : ''}${fr(a, c)})\big)$ ?`, ok(`$${fr(b, c)}$`, `$\\sqrt{1-\\frac{${a * a}}{${c * c}}}=${fr(b, c)}$, positif car l’angle est dans $\\ff{-\\frac\\pi2}{\\frac\\pi2}$.`),
      [no(`$${fr(-b, c)}$`, 'Le cosinus est positif sur $\\ff{-\\frac\\pi2}{\\frac\\pi2}$.'), no(`$${fr(a, c)}$`, 'C’est le sinus.'), no(`$${fr(c, b)}$`, 'Inverse de la bonne valeur.')], '$\\cos(\\arcsin x)=\\sqrt{1-x^2}$.'); }),
  qcm('a3-tan-arccos', 'Fonctions circulaires réciproques', R => { const [a, b, c] = R.pick(TRIPLES);
    return single(T`Que vaut $\tan\big(\arccos${fr(a, c)}\big)$ ?`, ok(`$${fr(b, a)}$`, `$\\sin=${fr(b, c)}$ et $\\cos=${fr(a, c)}$.`),
      [no(`$${fr(a, b)}$`, 'Rapport inversé.'), no(`$${fr(b, c)}$`, 'C’est le sinus.'), no(`$${fr(-b, a)}$`, 'Sur $\\ff0\\pi$ le sinus est positif.')], '$\\tan=\\frac\\sin\\cos$ et $\\sin(\\arccos x)=\\sqrt{1-x^2}$.'); }),
  qcm('a3-arc-values', 'Fonctions circulaires réciproques', R => { const i = R.int(0, 3), [ang, s, c, t] = ANG[i], f = R.pick(['arcsin', 'arccos', 'arctan']);
    const arg = f === 'arcsin' ? s : f === 'arccos' ? c : t;
    const others = ANG.map(x => x[0]).filter(x => x !== ang);
    return single('Que vaut $\\' + f + T`\big(${arg}\big)$ ?`, ok(`$${ang}$`, `Angle de l’intervalle de référence dont ${f === 'arcsin' ? 'le sinus' : f === 'arccos' ? 'le cosinus' : 'la tangente'} vaut $${arg}$.`),
      others.slice(0, 3).map(x => no(`$${x}$`, 'Vérifier avec les valeurs remarquables.')), 'Valeurs remarquables.'); }),
  qcm('a3-pool-mono', 'Monotonie et bijections', R => fromPool(R, 'Quelles affirmations sont vraies ?', MONO, 'Monotonie stricte, injectivité et continuité sont liées sur un intervalle.')),
  qcm('a3-pool-arc', 'Fonctions circulaires réciproques', R => fromPool(R, 'Quelles égalités sont vraies ?', ARC_ID, 'Penser aux intervalles de référence.')),
  qcm('a3-image-decr', 'Théorème de la bijection', R => { const a = R.int(1, 4), b = a + R.int(1, 5), k = R.int(1, 5);
    return single(T`$f(x)=${k}-x^2$ réalise une bijection de $\ff{${a}}{${b}}$ sur :`, ok(T`$\ff{${k - b * b}}{${k - a * a}}$`, 'Strictement décroissante et continue sur l’intervalle : $f(b)\\le f(x)\\le f(a)$.'),
      [no(T`$\ff{${k - a * a}}{${k - b * b}}$`, 'Pour une fonction décroissante, les bornes s’échangent.'), no(T`$\ff{${a}}{${b}}$`, 'Ce sont les antécédents.'), no(T`$\fo{${k - b * b}}{${k}}$`, 'Le maximum $' + k + '$ est atteint en $0$, hors de l’intervalle.')], 'Image d’un segment par une fonction continue strictement monotone.'); }),
  qcm('a3-restrict', 'Monotonie et bijections', R => { const p = R.nonzero(-5, 5);
    return single(T`Sur quel intervalle $x\mapsto x^2${p < 0 ? '+' : '-'}${2 * Math.abs(p)}x$ est-elle injective ?`, ok(T`$\fo{${p}}{+\infty}$`, `Le sommet de la parabole est en $${p}$ ; de chaque côté la fonction est strictement monotone.`),
      [no(T`$\fo0{+\infty}$`, p > 0 ? 'Le sommet $' + p + '$ est dedans : pas injective.' : 'Elle est injective sur $\\fo0{+\\infty}$, mais pas sur le plus grand intervalle de ce type : on veut le côté du sommet $' + p + '$.'), no('$\\R$', 'Une parabole n’est pas injective sur $\\R$.'), no(T`$\ff{${p - 1}}{${p + 1}}$`, 'Cet intervalle contient le sommet en son milieu.')], 'Restreindre à un côté du sommet $x=' + p + '$.'); }),
  qcm('a3-cubic-inv', 'Réciproques', R => { const k = R.int(-4, 4), y = k ** 3 + k;
    return single(T`$f(x)=x^3+x$ est une bijection de $\R$ sur $\R$. Que vaut $f^{-1}(${y})$ ?`, ok(`$${k}$`, `$f(${k})=${y}$ et $f$ est injective.`),
      [no(`$${fr(y, 2)}$`, 'La réciproque n’est pas une division.'), no(`$${y ** 3 + y}$`, 'C’est $f(' + y + ')$.'), no(`$${k + 1}$`, `$f(${k + 1})=${(k + 1) ** 3 + k + 1}$.`)], 'Chercher un antécédent évident.'); }),
  qcm('a3-arctan-sum', 'Fonctions circulaires réciproques', R => { const s = R.sign(), x = R.int(1, 9) * s;
    return single(T`Que vaut $\arctan(${x})+\arctan\big(${fr(1, x)}\big)$ ?`, ok(s > 0 ? T`$\frac\pi2$` : T`$-\frac\pi2$`, 'La somme vaut $\\frac\\pi2$ sur $\\oo0{+\\infty}$ et $-\\frac\\pi2$ sur $\\oo{-\\infty}0$.'),
      [no(s > 0 ? T`$-\frac\pi2$` : T`$\frac\pi2$`, 'Signe à vérifier : la fonction est impaire.'), no('$0$', 'Les deux termes ont le même signe.'), no(T`$\frac\pi4$`, 'Seulement chaque terme quand $x=1$.')], 'Dériver $\\arctan x+\\arctan\\frac1x$ : dérivée nulle sur chaque intervalle.'); }),
  qcm('a3-domain-arcsin', 'Fonctions circulaires réciproques', R => { const a = R.int(2, 5), b = R.int(-5, 5);
    return single(T`Domaine de $x\mapsto\arcsin(${a}x${sgnTerm(b)})$ ?`, ok(T`$\ff{${fr(-1 - b, a)}}{${fr(1 - b, a)}}$`, `$-1\\le${a}x${sgnTerm(b)}\\le1$.`),
      [no(T`$\ff{-1}{1}$`, 'C’est le domaine de $\\arcsin$, pas de la composée.'), no(T`$\ff{${fr(-1 + b, a)}}{${fr(1 + b, a)}}$`, 'Erreur de signe.'), no('$\\R$', '$\\arcsin$ n’est définie que sur $\\ff{-1}1$.')], 'Résoudre $-1\\le u(x)\\le1$.'); }),
  qcm('a3-limit-monotone', 'Monotonie et bijections', R => { const n = R.int(1, 6);
    return single(T`Quel est le saut de $x\mapsto x+\Ent(x)$ en $${n}$ ?`, ok('$1$', `Limite à gauche $${2 * n - 1}$, valeur et limite à droite $${2 * n}$.`),
      [no('$0$', 'La fonction est discontinue en chaque entier.'), no(`$${n}$`, 'Le saut vient de la partie entière : $1$.'), no('$2$', 'Seule la partie entière saute, de $1$.')], 'Limites à gauche et à droite d’une fonction croissante.'); }),
  qcm('a3-sh-inv', 'Fonctions hyperboliques', R => { const pick = R.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17]]);
    // sh x = a / b' with x = ln(...) : choose y = sh x rational: argsh(y) = ln(y + sqrt(y^2+1)); with y = a/b, sqrt = c/b
    const [a, b, c] = pick;
    return single(T`Que vaut $\operatorname{argsh}\big(${fr(a, b)}\big)$, réciproque de $\sh$ ?`, ok(T`$\ln${fr(a + c, b)}$`, `$\\ln\\big(y+\\sqrt{y^2+1}\\big)$ avec $\\sqrt{${fr(a * a, b * b)}+1}=${fr(c, b)}$.`),
      [no(T`$\ln${fr(c - a, b)}$`, 'Erreur de signe : ce nombre est l’opposé de la bonne valeur.'), no(T`$\ln${fr(a, b)}$`, 'Il manque $\\sqrt{y^2+1}$.'), no(T`$\ee^{${fr(a, b)}}$`, 'La réciproque de $\\sh$ fait intervenir $\\ln$.')], 'Résoudre $\\frac{\\ee^x-\\ee^{-x}}2=y$ : $\\ee^x=y+\\sqrt{y^2+1}$.'); }),
  qcm('a3-ch-values', 'Fonctions hyperboliques', R => { const k = R.int(1, 4);
    return single(T`Que vaut $\ch(\ln ${k + 1})$ ?`, ok(`$${fr((k + 1) ** 2 + 1, 2 * (k + 1))}$`, `$\\frac{${k + 1}+\\frac1{${k + 1}}}2$.`),
      [no(`$${fr((k + 1) ** 2 - 1, 2 * (k + 1))}$`, 'C’est $\\sh(\\ln ' + (k + 1) + ')$.'), no(`$${k + 1}$`, '$\\ch$ n’est pas la réciproque de $\\ln$.'), no(`$${fr(k + 2, 2)}$`, 'Il faut $\\ee^{-\\ln ' + (k + 1) + '}=\\frac1{' + (k + 1) + '}$.')], '$\\ch x=\\frac{\\ee^x+\\ee^{-x}}2$.'); }),
  qcm('a3-count-solutions', 'Théorème de la bijection', R => { const k = R.int(-6, 6);
    return single(T`Combien de solutions réelles a l'équation $x^5+x^3+x=${k}$ ?`, ok('$1$', 'Le premier membre est continu, strictement croissant, de limites $\\pm\\infty$ : une bijection de $\\R$ sur $\\R$.'),
      [no('$0$', 'Il en existe une, par les valeurs intermédiaires.'), no('$5$', 'Le degré borne le nombre de racines, mais la monotonie stricte en laisse une seule.'), no('$3$', 'La fonction est injective.')], 'Théorème de la bijection.'); }),
  qcm('a3-arctan-formula', 'Fonctions circulaires réciproques', R => { const [a, b] = R.pick([[2, 3], [1, 2], [1, 3], [1, 5], [1, 7]]);
    // arctan(1/a) + arctan(1/b) = arctan((a+b)/(ab-1)) when ab > 1
    const pn = a + b, pd = a * b - 1;
    const okT = pn === pd ? T`$\frac\pi4$` : T`$\arctan${fr(pn, pd)}$`;
    return single(T`Que vaut $\arctan${fr(1, a)}+\arctan${fr(1, b)}$ ?`, ok(okT, `Tangente de la somme : $\\frac{${fr(1, a)}+${fr(1, b)}}{1-${fr(1, a * b)}}=${fr(pn, pd)}$, et la somme est dans $\\oo0{\\frac\\pi2}$.`),
      [no(T`$\arctan${fr(pn, a * b)}$`, 'L’arc tangente n’est pas additive.'), no(T`$\frac\pi2$`, 'La somme vaut $\\frac\\pi2$ seulement pour $\\arctan x+\\arctan\\frac1x$.'), no(T`$\arctan${fr(pn, a * b + 1)}$`, 'Erreur de signe dans la formule.')], '$\\tan(p+q)=\\frac{\\tan p+\\tan q}{1-\\tan p\\tan q}$.'); }),
  qcm('a3-odd-inverse', 'Réciproques', R => fromPool(R, 'Quelles affirmations sont vraies ?', [
    [true, T`La réciproque de $x\mapsto x^3$ est $x\mapsto\sqrt[3]x$, définie sur $\R$.`, 'Bijection de $\\R$ sur $\\R$.'],
    [false, T`La réciproque de $x\mapsto x^2$ est $x\mapsto\sqrt x$.`, 'Seulement pour la restriction à $\\R_+$.'],
    [true, T`$\ln$ est la réciproque de $\exp:\R\to\oo0{+\infty}$.`, 'Définition.'],
    [false, T`La réciproque de $\tan$ (sur $\oo{-\frac\pi2}{\frac\pi2}$) est $\frac{1}{\tan}$.`, 'C’est $\\arctan$, pas l’inverse.'],
    [true, T`Si $f$ est bijective, $f^{-1}\circ f=\Id$ et $f\circ f^{-1}=\Id$.`, 'Définition de la réciproque.'],
    [false, T`$(f\circ g)^{-1}=f^{-1}\circ g^{-1}$.`, 'L’ordre s’inverse : $g^{-1}\\circ f^{-1}$.'],
  ], 'La réciproque échange les rôles de $x$ et $y$ ; elle n’est pas l’inverse pour la multiplication.')),
  qcm('a3-inv-graph-point', 'Réciproques', R => { const a = R.int(-5, 5), b = R.int(-5, 5);
    return single(T`Le point $(${a},${b})$ est sur le graphe d'une bijection $f$. Quel point est sur le graphe de $f^{-1}$ ?`, ok(`$(${b},${a})$`, 'Symétrie par rapport à $y=x$.'),
      [no(`$(${-a},${-b})$`, 'C’est la symétrie centrale.'), no(`$(${a},${-b})$`, 'Symétrie par rapport à l’axe des abscisses.'), no(`$(${-b},${-a})$`, 'Symétrie par rapport à $y=-x$.')], '$f^{-1}(b)=a$.'); }),
  qcm('a3-bij-interval', 'Théorème de la bijection', R => { const k = R.int(1, 4);
    return single(T`$f(x)=\frac{x}{${k}+\abs x}$ réalise une bijection de $\R$ sur :`, ok(T`$\oo{-1}1$`, 'Continue, strictement croissante, de limites $\\pm1$ non atteintes.'),
      [no(T`$\ff{-1}1$`, 'Les valeurs $\\pm1$ ne sont pas atteintes.'), no('$\\R$', 'Elle est bornée.'), no(T`$\oo{-${fr(1, k)}}{${fr(1, k)}}$`, 'Les limites en $\\pm\\infty$ valent $\\pm1$.')], 'Théorème de la bijection.'); }),
  qcm('a3-exp-inverse-val', 'Réciproques', R => { const k = R.int(1, 5);
    return single(T`$f(x)=\ee^{x}+x$ est une bijection de $\R$ sur $\R$. Que vaut $f^{-1}(1)$ ?`, ok('$0$', '$f(0)=1$.'),
      [no('$1$', '$f(1)=\\ee+1$.'), no(`$${-k}$`, `$f(${-k})=\\ee^{${-k}}-${k}<0$.`), no('$\\ee+1$', 'C’est $f(1)$.')], 'Chercher un antécédent évident.'); }),
  qcm('a3-monotone-limit-val', 'Monotonie et bijections', R => { const a = R.int(1, 5);
    return single(T`$f$ est croissante sur $\oo0{${a}}$ et $f(x)\le${a * a}$ pour tout $x$. Que peut-on dire de $f$ à gauche de $${a}$ ?`, ok(`Elle a une limite finie à gauche en $${a}$, au plus $${a * a}$.`, 'Théorème de la limite monotone.'),
      [no(`Elle tend vers $${a * a}$.`, 'La limite peut être plus petite.'), no('Elle peut ne pas avoir de limite.', 'Croissante et majorée : elle a une limite.'), no('Elle tend vers $+\\infty$.', 'Elle est majorée.')], 'Croissante et majorée.'); }),
  qcm('a3-sin-arctan', 'Fonctions circulaires réciproques', R => { const [a, b, c] = R.pick(TRIPLES), s = R.sign();
    return single(T`Que vaut $\sin\big(\arctan(${s < 0 ? '-' : ''}${fr(a, b)})\big)$ ?`, ok(`$${fr(s * a, c)}$`, `$\\frac{x}{\\sqrt{1+x^2}}$ avec $\\sqrt{1+${fr(a * a, b * b)}}=${fr(c, b)}$.`),
      [no(`$${fr(s * b, c)}$`, 'C’est le cosinus, au signe près.'), no(`$${fr(-s * a, c)}$`, 'Le sinus a le signe de la tangente sur $\\oo{-\\frac\\pi2}{\\frac\\pi2}$.'), no(`$${fr(s * a, b)}$`, 'C’est la tangente elle-même.')], '$\\sin(\\arctan x)=\\frac{x}{\\sqrt{1+x^2}}$.'); }),
  // ---------------------------------------------------------------- quiz
  quiz('a3q-affine', 'Réciproques', R => { const a = R.nonzero(-9, 9), b = R.int(-9, 9), y = R.int(-9, 9);
    return { stem: T`$f(x)=${a}x${sgnTerm(b)}$. Calculer $f^{-1}(${y})$.`, type: 'rat', answer: frac(y - b, a), expl: 'Résoudre $f(x)=y$.' }; }),
  quiz('a3q-homographic', 'Réciproques', R => { let a, b, c, d, y; do { a = R.nonzero(-4, 4); b = R.int(-4, 4); c = R.nonzero(-3, 3); d = R.int(-4, 4); y = R.int(-4, 4); } while (a * d - b * c === 0 || c * y === a);
    return { stem: T`$f(x)=\frac{${a}x${sgnTerm(b)}}{${c}x${sgnTerm(d)}}$. Calculer $f^{-1}(${y})$.`, type: 'rat', answer: frac(b - d * y, c * y - a), expl: 'Résoudre $f(x)=y$ en $x$.' }; }),
  quiz('a3q-cubic', 'Réciproques', R => { const k = R.int(-5, 5);
    return { stem: T`$f(x)=x^3+x$. Calculer $f^{-1}(${k ** 3 + k})$.`, type: 'int', answer: k, expl: 'Antécédent évident, unique car $f$ est strictement croissante.' }; }),
  quiz('a3q-cos-arcsin', 'Fonctions circulaires réciproques', R => { const [a, b, c] = R.pick(TRIPLES);
    return { stem: T`Calculer $\cos\big(\arcsin${fr(a, c)}\big)$.`, type: 'rat', answer: frac(b, c), expl: '$\\sqrt{1-x^2}$.' }; }),
  quiz('a3q-tan-arccos', 'Fonctions circulaires réciproques', R => { const [a, b, c] = R.pick(TRIPLES);
    return { stem: T`Calculer $\tan\big(\arccos${fr(a, c)}\big)$.`, type: 'rat', answer: frac(b, a), expl: '$\\frac{\\sqrt{1-x^2}}x$.' }; }),
  quiz('a3q-sin-arctan', 'Fonctions circulaires réciproques', R => { const [a, b, c] = R.pick(TRIPLES);
    return { stem: T`Calculer $\sin\big(\arctan${fr(a, b)}\big)$.`, type: 'rat', answer: frac(a, c), expl: '$\\sin(\\arctan x)=\\frac{x}{\\sqrt{1+x^2}}$.' }; }),
  quiz('a3q-ch', 'Fonctions hyperboliques', R => { const k = R.int(2, 9);
    return { stem: T`Calculer $\ch(\ln ${k})$.`, type: 'rat', answer: frac(k * k + 1, 2 * k), expl: '$\\frac{k+\\frac1k}2$.' }; }),
  quiz('a3q-sh', 'Fonctions hyperboliques', R => { const k = R.int(2, 9);
    return { stem: T`Calculer $\sh(\ln ${k})$.`, type: 'rat', answer: frac(k * k - 1, 2 * k), expl: '$\\frac{k-\\frac1k}2$.' }; }),
  quiz('a3q-image-left', 'Théorème de la bijection', R => { const a = R.int(1, 4), b = a + R.int(1, 5), k = R.int(1, 9);
    return { stem: T`$f(x)=${k}-x^2$ sur $\ff{${a}}{${b}}$. Donner la plus petite valeur de $f$.`, type: 'int', answer: k - b * b, expl: 'Décroissante : minimum en $' + b + '$.' }; }),
];
