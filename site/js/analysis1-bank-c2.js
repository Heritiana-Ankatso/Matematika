// Analyse 1, chapter 2 (continuity): QCM and quiz generators for the question bank. Every answer is computed from the
// drawn numbers; the wrong choices are the usual mistakes, each with its feedback. Checked by tests/analysis1.test.mjs.
import * as Q from './algebra1-qbank.js';
const T = String.raw;
const { qcm, quiz, right: ok, wrong: no, single, fromPool, frac, ftex } = Q;
const fr = (p, q) => ftex(frac(p, q));
const sgnTerm = (c, v = '') => (c < 0 ? `-${Math.abs(c) === 1 && v ? '' : Math.abs(c)}${v}` : `+${c === 1 && v ? '' : c}${v}`);

const CONT_TRUTHS = [
  [true, T`Si $f$ et $g$ sont continues en $a$, alors $fg$ est continue en $a$.`, 'Opérations sur les limites.'],
  [true, T`Si $f$ est continue en $a$, alors $\abs f$ est continue en $a$.`, T`$\big\lvert\abs{f(x)}-\abs{f(a)}\big\rvert\le\abs{f(x)-f(a)}$.`],
  [false, T`Si $\abs f$ est continue en $a$, alors $f$ est continue en $a$.`, T`$f=1$ sur $\fo0{+\infty}$, $-1$ ailleurs : $\abs f=1$.`],
  [false, T`Si $f+g$ est continue, alors $f$ et $g$ le sont.`, T`$f=\Ent$ et $g=-\Ent$.`],
  [true, T`Si $f$ et $g$ sont continues, $\max(f,g)$ est continue.`, T`$\max(f,g)=\frac{f+g+\abs{f-g}}2$.`],
  [false, T`Si $f^2$ est continue, alors $f$ est continue.`, T`$f=1$ sur $\Q$, $-1$ ailleurs : $f^2=1$.`],
  [true, T`Si $f$ est continue en $a$ et $f(a)>0$, alors $f>0$ au voisinage de $a$.`, T`Prendre $\varepsilon=\frac{f(a)}2$.`],
  [true, T`La composée de deux fonctions continues est continue.`, 'Composition des limites.'],
  [false, T`Une fonction continue sur $\oo01$ est bornée.`, T`$\frac1x$ sur $\oo01$.`],
  [true, T`Une fonction continue sur $\ff01$ est bornée et atteint ses bornes.`, 'Théorème des bornes atteintes.'],
  [false, T`L'image d'un intervalle ouvert par une fonction continue est un intervalle ouvert.`, T`$\sin(\oo0{2\pi})=\ff{-1}1$.`],
  [true, T`L'image d'un intervalle par une fonction continue est un intervalle.`, 'Conséquence du théorème des valeurs intermédiaires.'],
  [false, T`Une fonction qui vérifie la propriété des valeurs intermédiaires est continue.`, T`$\sin\frac1x$ prolongée par $0$ en $0$.`],
  [true, T`Une fonction continue sur $\ff01$, à valeurs dans $\ff01$, a un point fixe.`, T`Valeurs intermédiaires pour $f(x)-x$.`],
];
const CONT_FUNCS = [
  [true, T`$x\mapsto\Ent(x)$ est continue en $\frac12$`, 'Elle est constante sur $\\fo01$.'],
  [false, T`$x\mapsto\Ent(x)$ est continue en $2$`, 'Saut de $1$ en chaque entier.'],
  [true, T`$x\mapsto x\Ent(x)$ est continue en $0$`, T`$x\Ent(x)\to0$ des deux côtés (gauche : $-x\to0$).`],
  [false, T`$x\mapsto x\Ent(x)$ est continue en $1$`, T`À gauche $1\cdot0=0$, à droite $1$.`],
  [true, T`$x\mapsto(x-\Ent(x))^2$ est continue en $\frac32$`, 'Composée de fonctions continues au voisinage de ce point.'],
  [true, T`$x\mapsto x\sin\frac1x$ (prolongée par $0$) est continue en $0$`, 'Gendarmes.'],
  [false, T`$x\mapsto\sin\frac1x$ (prolongée par $0$) est continue en $0$`, 'Pas de limite en $0$.'],
  [true, T`$x\mapsto\sqrt{\abs x}$ est continue en $0$`, 'Composée de fonctions continues.'],
  [false, T`$x\mapsto\frac{\abs x}x$ (prolongée par $0$) est continue en $0$`, 'Limites latérales $\\pm1$.'],
];

export const ITEMS = [
  qcm('a2-prolong-quad', 'Prolongement', R => { const a = R.nonzero(-6, 6);
    return single(T`Quelle valeur en $${a}$ prolonge par continuité $x\mapsto\frac{x^2-${a * a}}{x${sgnTerm(-a)}}$ ?`, ok(`$${2 * a}$`, T`$\frac{x^2-${a * a}}{x${sgnTerm(-a)}}=x${sgnTerm(a)}\to${2 * a}$.`),
      [no('$0$', 'Le numérateur et le dénominateur tendent vers $0$ : forme indéterminée.'), no(`$${a}$`, 'La simplification donne $x+(' + a + ')$, évaluée en $' + a + '$.'), no('aucune', 'La fonction se simplifie : elle se prolonge.')], 'Simplifier, puis évaluer.'); }),
  qcm('a2-prolong-sin', 'Prolongement', R => { const k = R.nonzero(-8, 8);
    return single(T`Quelle valeur en $0$ prolonge par continuité $x\mapsto\frac{\sin(${k}x)}{x}$ ?`, ok(`$${k}$`, T`$\frac{\sin(${k}x)}x=${k}\frac{\sin(${k}x)}{${k}x}\to${k}$.`),
      [no('$1$', 'Le facteur ' + k + ' est oublié.'), no('$0$', 'Forme $\\frac00$.'), no(`$${fr(1, k)}$`, 'Rapport inversé.')], 'Limite usuelle.'); }),
  qcm('a2-piecewise-a', 'Prolongement', R => { const c = R.nonzero(-3, 3), b = R.int(-5, 5);
    // f(x) = a x + b for x < c, x^2 for x >= c: continuity at c iff a c + b = c^2
    return single(T`Pour quelle valeur de $\alpha$ la fonction égale à $\alpha x${sgnTerm(b)}$ si $x<${c}$ et à $x^2$ si $x\ge${c}$ est-elle continue en $${c}$ ?`,
      ok(`$${fr(c * c - b, c)}$`, T`Il faut $${c}\alpha${sgnTerm(b)}=${c * c}$.`),
      [no(`$${fr(c * c + b, c)}$`, 'Erreur de signe sur ' + b + '.'), no(`$${c * c}$`, 'C’est la valeur commune, pas $\\alpha$.'), no('aucune valeur', 'La condition est une équation du premier degré en $\\alpha$, qui a une solution.')], 'Égaler les limites à gauche et à droite en $' + c + '$.'); }),
  qcm('a2-ivt-interval', 'Valeurs intermédiaires', R => { const p = R.int(1, 5), root = R.int(-3, 3), q = -(root ** 3 + p * root) + R.pick([-1, 1]) * R.int(1, 3);
    // g(x) = x^3 + p x + q is strictly increasing: one real root, located by the sign change between consecutive integers
    const g = x => x ** 3 + p * x + q; let k = -6; while (!(g(k) < 0 && g(k + 1) >= 0)) k++;
    const inv = n => T`$\oo{${n}}{${n + 1}}$`;
    const okText = g(k + 1) === 0 ? T`$\{${k + 1}\}$ : c'est une racine entière` : inv(k);
    return single(T`L'unique racine réelle de $x^3+${p}x${sgnTerm(q)}$ est dans :`, ok(okText, `Changement de signe : $g(${k})=${g(k)}$ et $g(${k + 1})=${g(k + 1)}$, et $g$ est strictement croissante.`),
      [inv(k - 1), inv(k + 1), inv(k + 2)].map(t => no(t, 'Pas de changement de signe de $g$ sur cet intervalle.')), 'Calculer $g$ aux entiers et chercher un changement de signe.'); }),
  qcm('a2-roots-cubic', 'Valeurs intermédiaires', R => { const q = R.pick([-5, -4, -3, -1, 0, 1, 3, 4, 5]);
    const n = Math.abs(q) < 2 ? 3 : 1;
    return single(T`Combien de racines réelles a $x^3-3x${q ? sgnTerm(q) : ''}$ ?`, ok(`$${n}$`, `Maximum local $${2 + q}$ en $-1$, minimum local $${q - 2}$ en $1$ : ${n === 3 ? 'de signes opposés, trois changements de signe.' : 'de même signe, un seul changement de signe.'}`),
      ['$0$', '$1$', '$2$', '$3$'].filter(t => t !== `$${n}$`).map(t => no(t, t === '$0$' ? 'Un polynôme de degré impair a toujours une racine réelle.' : 'Comparer les signes des valeurs en $-1$ et en $1$.')), 'Valeurs intermédiaires sur chaque intervalle de monotonie.'); }),
  qcm('a2-pool-truths', 'Propriétés', R => fromPool(R, 'Quelles affirmations sont vraies ?', CONT_TRUTHS, 'Chaque affirmation fausse a un contre-exemple simple.')),
  qcm('a2-pool-funcs', 'Exemples', R => fromPool(R, 'Quelles affirmations sont vraies ?', CONT_FUNCS, 'Comparer les limites à gauche, à droite et la valeur au point.')),
  qcm('a2-image-square', 'Image d’un intervalle', R => { const a = -R.int(1, 4), b = R.int(1, 4);
    const M = Math.max(a * a, b * b);
    return single(T`Image de $\ff{${a}}{${b}}$ par $x\mapsto x^2$ ?`, ok(T`$\ff0{${M}}$`, 'Le minimum $0$ est atteint en $0\\in\\ff{' + a + '}{' + b + '}$, le maximum au bout le plus éloigné de $0$.'),
      [no(T`$\ff{${a * a}}{${b * b}}$`, 'On ne prend pas l’image des bornes : $x^2$ n’est pas monotone sur cet intervalle.'), no(T`$\ff{${Math.min(a * a, b * b)}}{${M}}$`, 'Le minimum est atteint en $0$.'), no(T`$\oo0{${M}}$`, 'Image d’un segment par une fonction continue : un segment.')], 'Bornes atteintes, valeurs intermédiaires.'); }),
  qcm('a2-image-exp', 'Image d’un intervalle', R => { const a = R.int(-3, 1), b = a + R.int(1, 3), kind = R.pick(['of', 'fo']);
    const [l, r] = kind === 'of' ? [']', ']'] : ['[', '['];
    return single(T`Image de $${l}${a},${b}${r}$ par $\exp$ ?`, ok(T`$${l}\ee^{${a}},\ee^{${b}}${r}$`, 'Strictement croissante et continue : les bornes se correspondent, ouvertes ou fermées.'),
      [no(T`$\ff{\ee^{${a}}}{\ee^{${b}}}$`, 'Une borne exclue n’est pas atteinte.'), no(T`$\oo{\ee^{${a}}}{\ee^{${b}}}$`, 'Une borne incluse est atteinte.'), no(T`$${l}${a},${b}${r}$`, 'Il faut prendre les images.')], 'Fonction continue strictement monotone.'); }),
  qcm('a2-bisection-steps', 'Dichotomie', R => { const L = R.pick([1, 2, 4]), p = R.int(2, 6);
    let n = 0; while (L / 2 ** n > 10 ** -p) n++;
    return single(T`Combien d'étapes de dichotomie faut-il au minimum pour encadrer une racine à $10^{-${p}}$ près, en partant d'un intervalle de longueur $${L}$ ?`,
      ok(`$${n}$`, `Il faut $${L}/2^n\\le10^{-${p}}$ : $2^{${n}}=${2 ** n}$ convient, pas $2^{${n - 1}}$.`),
      [no(`$${n - 1}$`, `$${L}/2^{${n - 1}}>10^{-${p}}$.`), no(`$${p}$`, 'Une étape divise par $2$, pas par $10$.'), no(`$${10 * p}$`, 'Trop : chaque étape divise la longueur par $2$.')], 'La longueur est divisée par $2$ à chaque étape.'); }),
  qcm('a2-exp-k', 'Prolongement', R => { const k = R.nonzero(-6, 6);
    return single(T`Pour quelle valeur de $k$ la fonction $x\mapsto\frac{\ee^{kx}-1}{x}$, prolongée par $${k}$ en $0$, est-elle continue ?`, ok(`$k=${k}$`, T`$\frac{\ee^{kx}-1}x\to k$.`),
      [no(`$k=${fr(1, k)}$`, 'Rapport inversé.'), no('$k=1$', 'La limite dépend de $k$.'), no('aucune', 'La limite vaut $k$ : il suffit de prendre $k=' + k + '$.')], 'Limite usuelle $\\frac{\\ee^u-1}u\\to1$.'); }),
  qcm('a2-sqrt-prolong', 'Prolongement', R => { const a = R.int(1, 6);
    return single(T`Quelle valeur en $0$ prolonge par continuité $x\mapsto\frac{\sqrt{x+${a * a}}-${a}}{x}$ ?`, ok(`$${fr(1, 2 * a)}$`, T`Quantité conjuguée : $\frac1{\sqrt{x+${a * a}}+${a}}\to${fr(1, 2 * a)}$.`),
      [no('$0$', 'Forme $\\frac00$.'), no(`$${fr(1, a)}$`, 'Le dénominateur tend vers $2\\cdot' + a + '$.'), no(`$${2 * a}$`, 'Inverse de la bonne valeur.')], 'Quantité conjuguée.'); }),
  qcm('a2-fixed-point', 'Valeurs intermédiaires', R => { const k = R.int(2, 5);
    return single(T`Soit $f:\ff01\to\ff01$ continue. Quelle fonction faut-il étudier pour montrer qu'il existe $c$ avec $f(c)=c^{${k}}$ ?`, ok(T`$g(x)=f(x)-x^{${k}}$`, '$g(0)\\ge0$ et $g(1)\\le0$ : valeurs intermédiaires.'),
      [no(T`$g(x)=f(x)-x$`, 'Cela donne un point fixe, pas $f(c)=c^{' + k + '}$.'), no(T`$g(x)=f(x^{${k}})$`, 'Rien ne dit que $g$ change de signe.'), no(T`$g(x)=f(x)\,x^{${k}}$`, 'Un produit ne traduit pas l’égalité cherchée.')], 'Mettre l’équation sous la forme $g(c)=0$.'); }),
  qcm('a2-seq-image', 'Continuité et suites', R => { const a = R.int(1, 5), b = R.int(1, 5);
    return single(T`$u_n=\frac{${a}n+1}{${b}n+2}$ et $f$ est continue sur $\R$. Que vaut $\lim f(u_n)$ ?`, ok(`$f\\big(${fr(a, b)}\\big)$`, `$u_n\\to${fr(a, b)}$ et $f$ est continue en ce point.`),
      [no(`$${fr(a, b)}$`, 'Il faut appliquer $f$.'), no('$f(+\\infty)$', '$u_n$ a une limite finie.'), no('on ne peut pas savoir', 'La continuité de $f$ suffit.')], 'Caractérisation séquentielle de la continuité.'); }),
  qcm('a2-bounds', 'Bornes atteintes', R => fromPool(R, 'Quelles fonctions atteignent leurs bornes sur l’intervalle indiqué ?', [
    [true, T`$x\mapsto x^2$ sur $\ff{-1}2$`, 'Continue sur un segment.'], [false, T`$x\mapsto x$ sur $\oo01$`, 'Ni $0$ ni $1$ ne sont atteints.'],
    [false, T`$x\mapsto\frac1x$ sur $\of01$`, 'Non majorée.'], [true, T`$x\mapsto\sin x$ sur $\R$`, 'Elle vaut $\\pm1$ en $\\pm\\frac\\pi2$, même si $\\R$ n’est pas un segment.'],
    [false, T`$x\mapsto\arctan x$ sur $\R$`, 'Les valeurs $\\pm\\frac\\pi2$ ne sont pas atteintes.'], [true, T`$x\mapsto\Ent(x)$ sur $\ff0{2}$`, 'Discontinue, mais ses valeurs sont $0,1,2$ : bornes atteintes.'],
    [false, T`$x\mapsto x-\Ent(x)$ sur $\ff02$`, 'Valeurs dans $\\fo01$ : la borne supérieure $1$ n’est pas atteinte.'], [false, T`$x\mapsto\ee^{-x^2}$ sur $\R$`, 'Le maximum $1$ est atteint en $0$, mais la borne inférieure $0$ ne l’est pas.'],
  ], 'Seul le cas d’un segment est garanti ; ailleurs, il faut étudier la fonction.')),
  qcm('a2-uniform-root', 'Valeurs intermédiaires', R => { const n = R.pick([3, 5, 7]), c = R.nonzero(-9, 9);
    return single(T`Pourquoi l'équation $x^{${n}}${sgnTerm(c, 'x')}+1=0$ a-t-elle au moins une solution réelle ?`, ok('Le polynôme est de degré impair : limites $-\\infty$ et $+\\infty$, puis valeurs intermédiaires.', 'Argument général pour un degré impair.'),
      [no('Parce que le polynôme s’annule en $0$.', 'En $0$ il vaut $1$.'), no('Parce que toute équation polynomiale a une solution réelle.', '$x^2+1=0$ n’en a pas.'), no('Parce que le polynôme est croissant.', 'Ce n’est pas toujours le cas, et ce n’est pas l’argument.')], 'Limites aux infinis et théorème des valeurs intermédiaires.'); }),
  qcm('a2-floor-cont', 'Exemples', R => { const k = R.int(2, 5);
    return single(T`En quels points de $\ff0{${k}}$ la fonction $x\mapsto\Ent(x)$ est-elle discontinue ?`, ok(`aux entiers $1,\\dots,${k}$ (à gauche seulement en $${k}$)`, 'En chaque entier la limite à gauche diffère de la valeur.'),
      [no('nulle part', 'Elle saute en chaque entier.'), no(`en tous les entiers de $0$ à $${k}$`, 'En $0$, sur $\\ff0{' + k + '}$, seule la droite compte, et $\\Ent$ y est continue à droite.'), no('en tous les points', 'Elle est constante entre deux entiers.')], 'Continue à droite partout, discontinue à gauche aux entiers.'); }),
  qcm('a2-zero-two', 'Valeurs intermédiaires', R => { const a = R.int(2, 6);
    return single(T`$f$ est continue sur $\R$, $f(0)=${a}$, $f(1)=-1$ et $f(2)=${a}$. Combien de zéros a $f$ au minimum ?`, ok('$2$', 'Un dans $\\oo01$, un dans $\\oo12$.'),
      [no('$1$', 'Il y a deux changements de signe.'), no('$0$', 'Le théorème des valeurs intermédiaires en garantit.'), no('$3$', 'Rien n’oblige un troisième zéro.')], 'Un zéro par changement de signe.'); }),
  qcm('a2-cont-param', 'Prolongement', R => { const k = R.int(1, 5);
    return single(T`Pour quelle valeur de $m$ la fonction égale à $\frac{1-\cos(${k}x)}{x^2}$ si $x\neq0$ et à $m$ en $0$ est-elle continue ?`, ok(`$m=${fr(k * k, 2)}$`, T`$\frac{1-\cos u}{u^2}\to\frac12$ avec $u=${k}x$.`),
      [no(`$m=${fr(k, 2)}$`, 'Le facteur est au carré.'), no('$m=0$', 'Forme $\\frac00$.'), no(`$m=${k * k}$`, 'Le $\\frac12$ est oublié.')], 'Limite usuelle.'); }),
  qcm('a2-mono-cont', 'Propriétés', R => fromPool(R, 'Quelles affirmations sont vraies ?', [
    [true, T`Une fonction monotone dont l'image d'un intervalle est un intervalle est continue.`, 'Sinon elle aurait un saut, et l’image un trou.'],
    [false, T`Une fonction strictement croissante est continue.`, T`$x\mapsto x+\Ent(x)$.`],
    [true, T`Une fonction monotone a une limite à gauche et à droite en chaque point intérieur.`, 'Théorème de la limite monotone.'],
    [false, T`Une fonction continue sur $\R$ et injective peut ne pas être monotone.`, 'Faux : continue et injective sur un intervalle entraîne strictement monotone.'],
    [true, T`Une fonction continue sur un intervalle et injective est strictement monotone.`, 'Résultat du cours.'],
  ], 'Monotonie et continuité sont liées par la forme de l’image.')),
  qcm('a2-heat', 'Valeurs intermédiaires', R => { const h = R.int(2, 6);
    return single(T`Un randonneur monte de $8$ h à $${8 + h}$ h, redescend le lendemain par le même chemin aux mêmes heures. Existe-t-il un point du chemin où il passe à la même heure les deux jours ?`,
      ok('Oui, toujours.', 'Valeurs intermédiaires pour la différence des altitudes, qui change de signe.'), [no('Non, jamais.', 'La différence des deux positions change de signe : elle s’annule.'), no('Seulement si sa vitesse est constante.', 'Aucune hypothèse de vitesse n’est nécessaire.'), no('Seulement s’il ne s’arrête jamais.', 'Les arrêts ne changent rien.')], 'Étudier la différence des deux positions à la même heure.'); }),
  qcm('a2-cont-abs', 'Exemples', R => { const a = R.int(1, 5);
    return single(T`La fonction $x\mapsto\frac{\abs{x^2-${a * a}}}{x-${a}}$ admet-elle un prolongement continu en $${a}$ ?`, ok('Non : limites $' + (-2 * a) + '$ à gauche et $' + 2 * a + '$ à droite.', T`$\frac{\abs{x-${a}}}{x-${a}}\,\abs{x+${a}}$.`),
      [no(`Oui, par $${2 * a}$.`, 'Seulement à droite.'), no('Oui, par $0$.', 'Le quotient ne tend pas vers $0$.'), no(`Oui, par $${-2 * a}$.`, 'Seulement à gauche.')], 'Limites à gauche et à droite.'); }),
  qcm('a2-lip', 'Propriétés', R => { const k = R.int(2, 9);
    return single(T`Si $\abs{f(x)-f(y)}\le${k}\abs{x-y}$ pour tous $x,y$, quel $\delta$ assure $\abs{f(x)-f(a)}\le\varepsilon$ ?`, ok(T`$\delta=\frac\varepsilon{${k}}$`, T`$${k}\delta=\varepsilon$.`),
      [no(T`$\delta=${k}\varepsilon$`, 'Trop grand.'), no(T`$\delta=\varepsilon$`, 'Ne suffit pas si $' + k + '>1$.'), no(T`$\delta=\varepsilon^{${k}}$`, 'Sans rapport avec la majoration.')], 'Une fonction lipschitzienne est continue.'); }),
  qcm('a2-poly-root', 'Valeurs intermédiaires', R => { const a = R.int(2, 6), b = R.int(1, 9);
    return single(T`Sur quel intervalle peut-on affirmer, sans calcul de dérivée, que $x^{4}-${a}x-${b}$ s'annule ?`, ok(T`$\oo0{${a + b}}$`, `En $0$ : $-${b}<0$ ; en $${a + b}$ : $${(a + b) ** 4 - a * (a + b) - b}>0$.`),
      [no(T`$\oo01$`, `En $0$ et en $1$ les valeurs $-${b}$ et $${1 - a - b}$ sont négatives : le théorème ne dit rien sur cet intervalle.`),no(T`$\oo{${a + b}}{${a + b + 1}}$`, 'Les deux valeurs sont positives.'), no('aucun', 'Le changement de signe existe.')], 'Chercher deux points de signes opposés.'); }),
  qcm('a2-image-inv', 'Image d’un intervalle', R => { const a = R.int(1, 4), b = a + R.int(1, 4);
    return single(T`Image de $\ff{${a}}{${b}}$ par $x\mapsto\frac1x$ ?`, ok(T`$\ff{${fr(1, b)}}{${fr(1, a)}}$`, 'Continue et strictement décroissante : les bornes s’échangent.'),
      [no(T`$\ff{${fr(1, a)}}{${fr(1, b)}}$`, 'Ce n’est pas un intervalle dans cet ordre : la fonction est décroissante.'), no(T`$\ff{${a}}{${b}}$`, 'Il faut prendre les images.'), no(T`$\oo{${fr(1, b)}}{${fr(1, a)}}$`, 'Les bornes d’un segment sont atteintes.')], 'Image d’un segment par une fonction continue strictement décroissante.'); }),
  // ---------------------------------------------------------------- quiz
  quiz('a2q-prolong-quad', 'Prolongement', R => { const a = R.nonzero(-9, 9);
    return { stem: T`Valeur en $${a}$ du prolongement continu de $\frac{x^2-${a * a}}{x${sgnTerm(-a)}}$.`, type: 'int', answer: 2 * a, expl: 'Simplifier par $x-(' + a + ')$.' }; }),
  quiz('a2q-prolong-sin', 'Prolongement', R => { const k = R.nonzero(-9, 9), m = R.int(1, 5);
    return { stem: T`Valeur en $0$ du prolongement continu de $\frac{\sin(${k}x)}{${m}x}$.`, type: 'rat', answer: frac(k, m), expl: 'Limite usuelle.' }; }),
  quiz('a2q-piecewise', 'Prolongement', R => { const c = R.nonzero(-3, 3), b = R.int(-5, 5);
    return { stem: T`Valeur de $\alpha$ rendant continue en $${c}$ la fonction égale à $\alpha x${sgnTerm(b)}$ si $x<${c}$ et à $x^2$ si $x\ge${c}$.`, type: 'rat', answer: frac(c * c - b, c), expl: 'Égaler les limites à gauche et à droite.' }; }),
  quiz('a2q-cubic-roots', 'Valeurs intermédiaires', R => { const q = R.pick([-6, -5, -3, -1, 0, 1, 3, 5, 6]);
    return { stem: T`Nombre de racines réelles de $x^3-3x${q ? sgnTerm(q) : ''}$.`, type: 'int', answer: Math.abs(q) < 2 ? 3 : 1, expl: 'Comparer les valeurs en $-1$ et en $1$.' }; }),
  quiz('a2q-bisection', 'Dichotomie', R => { const L = R.pick([1, 2, 4]), p = R.int(2, 6); let n = 0; while (L / 2 ** n > 10 ** -p) n++;
    return { stem: T`Nombre minimal d'étapes de dichotomie pour passer d'un intervalle de longueur $${L}$ à une longueur au plus $10^{-${p}}$.`, type: 'int', answer: n, expl: 'Plus petit $n$ avec $' + L + '/2^n\\le10^{-' + p + '}$.' }; }),
  quiz('a2q-exp', 'Prolongement', R => { const k = R.nonzero(-9, 9), m = R.int(1, 5);
    return { stem: T`Valeur en $0$ du prolongement continu de $\frac{\ee^{${k}x}-1}{${m}x}$.`, type: 'rat', answer: frac(k, m), expl: 'Limite usuelle.' }; }),
  quiz('a2q-sqrt', 'Prolongement', R => { const a = R.int(1, 9);
    return { stem: T`Valeur en $0$ du prolongement continu de $\frac{\sqrt{x+${a * a}}-${a}}{x}$.`, type: 'rat', answer: frac(1, 2 * a), expl: 'Quantité conjuguée.' }; }),
  quiz('a2q-cos', 'Prolongement', R => { const k = R.int(1, 9);
    return { stem: T`Valeur en $0$ du prolongement continu de $\frac{1-\cos(${k}x)}{x^2}$.`, type: 'rat', answer: frac(k * k, 2), expl: 'Limite usuelle.' }; }),
  quiz('a2q-max-square', 'Image d’un intervalle', R => { const a = -R.int(1, 6), b = R.int(1, 6);
    return { stem: T`Maximum de $x\mapsto x^2$ sur $\ff{${a}}{${b}}$.`, type: 'int', answer: Math.max(a * a, b * b), expl: 'Au bout le plus éloigné de $0$.' }; }),
];
