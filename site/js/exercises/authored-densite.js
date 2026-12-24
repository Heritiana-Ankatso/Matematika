// Authored exercises of the Terminale chapter « Lois à densité » (terminale-15): fifteen multi-part problems with a full
// correction, levels 1 to 3. `w` is the weight of a part; `ok()` recomputes the quoted numbers by another route (Simpson's
// rule on the density, never the closed form used in the correction). Numbers checked with scipy.stats before writing.
import { M } from './engine.js';

const C = 'terminale', CH = ['terminale-15'], D = 'stats-proba';
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const simpson = (f, a, b, n = 20000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
const gauss = (mu, sg) => (x) => Math.exp(-(((x - mu) / sg) ** 2) / 2) / (sg * Math.sqrt(2 * Math.PI));
const expo = (l) => (x) => l * Math.exp(-l * x);
const pn = (mu, sg, a, b) => simpson(gauss(mu, sg), a, b);
const pe = (l, a, b) => simpson(expo(l), a, b);

export const authoredDensite = [
  { id: 'a-dens-uniforme-1', cls: C, chapters: CH, domain: D, level: 1, minutes: 12, title: 'Une loi uniforme sur un intervalle',
    intro: `Soit ${M('X')} une variable aléatoire qui suit la loi uniforme sur ${M('[2\\,;\\,10]')}.`,
    parts: [
      { w: 1, q: `Donner une densité de ${M('X')}.`, a: `${M('f(t)=\\dfrac{1}{10-2}=\\dfrac18')} sur ${M('[2\\,;\\,10]')}, ${M('f(t)=0')} ailleurs. L’aire du rectangle est bien ${M('8\\times\\dfrac18=1')}.` },
      { w: 1, q: `Calculer ${M('P(3\\le X\\le5)')} et ${M('P(X\\ge7)')}.`, a: `${M('P(3\\le X\\le5)=\\dfrac{5-3}{8}=\\dfrac14')} et ${M('P(X\\ge7)=\\dfrac{10-7}{8}=\\dfrac38')}.` },
      { w: 1, q: `Calculer l’espérance ${M('E(X)')}.`, a: `${M('E(X)=\\dfrac{2+10}{2}=6')}, le milieu de l’intervalle.` },
      { w: 2, q: `Calculer ${M('P(X=4)')}. Que peut-on en conclure sur ${M('P(3\\le X\\le5)')} et ${M('P(3< X<5)')} ?`, a: `${M('P(X=4)=\\int_4^4 f(t)\\,\\mathrm{d}t=0')}. Les deux probabilités sont égales : les bornes ne comptent pas pour une variable à densité.` },
    ],
    ok: () => { const f = (t) => 1 / 8; return near(simpson(f, 2, 10), 1) && near(simpson(f, 3, 5), 1 / 4) && near(simpson(f, 7, 10), 3 / 8) && near(simpson((t) => t * f(t), 2, 10), 6); } },

  { id: 'a-dens-uniforme-2', cls: C, chapters: CH, domain: D, level: 1, minutes: 12, title: 'Attendre le bus',
    intro: `Un bus passe toutes les 15 minutes. Un voyageur arrive à un instant au hasard ; son temps d’attente ${M('T')} (en minutes) suit la loi uniforme sur ${M('[0\\,;\\,15]')}.`,
    parts: [
      { w: 1, q: `Quelle est la probabilité d’attendre au plus 5 minutes ?`, a: `${M('P(T\\le5)=\\dfrac{5}{15}=\\dfrac13')}.` },
      { w: 1, q: `Quelle est la probabilité d’attendre plus de 12 minutes ?`, a: `${M('P(T>12)=\\dfrac{15-12}{15}=\\dfrac15')}.` },
      { w: 1, q: `Calculer le temps d’attente moyen ${M('E(T)')}.`, a: `${M('E(T)=\\dfrac{0+15}{2}=7{,}5')} minutes.` },
      { w: 2, q: `Déterminer le réel ${M('c')} tel que ${M('P(T\\le c)=0{,}8')}.`, a: `${M('P(T\\le c)=\\dfrac{c}{15}=0{,}8')} donne ${M('c=12')} : dans 80 % des cas, on attend au plus 12 minutes.` },
    ],
    ok: () => { const f = () => 1 / 15; return near(simpson(f, 0, 5), 1 / 3) && near(simpson(f, 12, 15), 1 / 5) && near(simpson((t) => t * f(), 0, 15), 7.5) && near(simpson(f, 0, 12), 0.8); } },

  { id: 'a-dens-valider', cls: C, chapters: CH, domain: D, level: 2, minutes: 20, title: 'Une densité à paramètre',
    intro: `Soit ${M('k')} un réel et ${M('f')} la fonction définie sur ${M('[0\\,;\\,2]')} par ${M('f(x)=kx')}, nulle ailleurs.`,
    parts: [
      { w: 2, q: `Déterminer ${M('k')} pour que ${M('f')} soit une densité de probabilité.`, a: `${M('f')} est continue et positive si ${M('k\\ge0')}. Il faut ${M('\\int_0^2 kx\\,\\mathrm{d}x=k\\left[\\dfrac{x^2}{2}\\right]_0^2=2k=1')}, donc ${M('k=\\dfrac12')}.` },
      { w: 2, q: `${M('X')} a pour densité ${M('f')}. Calculer ${M('P(1\\le X\\le2)')}.`, a: `${M('\\int_1^2\\dfrac x2\\,\\mathrm{d}x=\\left[\\dfrac{x^2}{4}\\right]_1^2=1-\\dfrac14=\\dfrac34')}.` },
      { w: 2, q: `Calculer l’espérance ${M('E(X)=\\int_0^2 xf(x)\\,\\mathrm{d}x')}.`, a: `${M('\\int_0^2\\dfrac{x^2}{2}\\,\\mathrm{d}x=\\left[\\dfrac{x^3}{6}\\right]_0^2=\\dfrac86=\\dfrac43')}.` },
      { w: 2, q: `Déterminer la valeur ${M('m')} telle que ${M('P(X\\le m)=\\dfrac12')} (la médiane).`, a: `${M('P(X\\le m)=\\dfrac{m^2}{4}=\\dfrac12')} donne ${M('m^2=2')}, soit ${M('m=\\sqrt2\\approx1{,}414')} car ${M('m\\in[0\\,;\\,2]')}. La médiane est inférieure à ${M('2')} et supérieure à l’espérance ${M('\\dfrac43\\approx1{,}333')} : la densité est croissante, la masse est à droite.` },
    ],
    ok: () => { const f = (x) => x / 2; return near(simpson(f, 0, 2), 1) && near(simpson(f, 1, 2), 3 / 4) && near(simpson((x) => x * f(x), 0, 2), 4 / 3) && near(simpson(f, 0, Math.SQRT2), 0.5); } },

  { id: 'a-dens-parabole', cls: C, chapters: CH, domain: D, level: 2, minutes: 20, title: 'Une densité polynomiale',
    intro: `On considère la fonction ${M('f(x)=6x(1-x)')} sur ${M('[0\\,;\\,1]')}, nulle ailleurs.`,
    parts: [
      { w: 2, q: `Montrer que ${M('f')} est une densité de probabilité.`, a: `${M('f')} est continue, et positive sur ${M('[0\\,;\\,1]')} car ${M('x\\ge0')} et ${M('1-x\\ge0')}. De plus ${M('\\int_0^1(6x-6x^2)\\,\\mathrm{d}x=\\left[3x^2-2x^3\\right]_0^1=1')}.` },
      { w: 2, q: `On note ${M('F(x)=3x^2-2x^3')}. Calculer ${M('P\\left(\\dfrac14\\le X\\le\\dfrac34\\right)')}.`, a: `${M('F\\left(\\dfrac34\\right)=\\dfrac{27}{16}-\\dfrac{54}{64}=\\dfrac{27}{32}')} et ${M('F\\left(\\dfrac14\\right)=\\dfrac3{16}-\\dfrac2{64}=\\dfrac5{32}')}, donc la probabilité vaut ${M('\\dfrac{22}{32}=\\dfrac{11}{16}')}.` },
      { w: 1, q: `Justifier que ${M('f')} est symétrique par rapport à la droite ${M('x=\\dfrac12')} et en déduire ${M('E(X)')}.`, a: `${M('f(1-x)=6(1-x)x=f(x)')}. La masse est répartie symétriquement autour de ${M('\\dfrac12')}, donc ${M('E(X)=\\dfrac12')}. Vérification : ${M('\\int_0^1 x\\,f(x)\\,\\mathrm{d}x=\\left[2x^3-\\dfrac32x^4\\right]_0^1=\\dfrac12')}.` },
    ],
    ok: () => { const f = (x) => 6 * x * (1 - x); return near(simpson(f, 0, 1), 1) && near(simpson(f, 0.25, 0.75), 11 / 16) && near(simpson((x) => x * f(x), 0, 1), 0.5) && near(f(0.3), f(0.7)); } },

  { id: 'a-dens-expo-duree', cls: C, chapters: CH, domain: D, level: 1, minutes: 15, title: 'Durée de vie d’un composant',
    intro: `La durée de vie ${M('X')}, en années, d’un composant électronique suit la loi exponentielle de paramètre ${M('\\lambda=0{,}2')}.`,
    parts: [
      { w: 1, q: `Calculer ${M('P(X\\le3)')}. Arrondir à ${M('10^{-4}')}.`, a: `${M('P(X\\le3)=1-\\mathrm{e}^{-0{,}2\\times3}=1-\\mathrm{e}^{-0{,}6}\\approx0{,}4512')}.` },
      { w: 1, q: `Calculer ${M('P(X>5)')}. Arrondir à ${M('10^{-4}')}.`, a: `${M('P(X>5)=\\mathrm{e}^{-0{,}2\\times5}=\\mathrm{e}^{-1}\\approx0{,}3679')}.` },
      { w: 2, q: `Calculer ${M('P(2\\le X\\le6)')}. Arrondir à ${M('10^{-4}')}.`, a: `${M('P(2\\le X\\le6)=\\mathrm{e}^{-0{,}4}-\\mathrm{e}^{-1{,}2}\\approx0{,}6703-0{,}3012=0{,}3691')}.` },
      { w: 1, q: `Quelle est la durée de vie moyenne ?`, a: `${M('E(X)=\\dfrac1\\lambda=\\dfrac1{0{,}2}=5')} ans.` },
    ],
    ok: () => { const l = 0.2; return near(pe(l, 0, 3), 0.4512, 1e-4) && near(pe(l, 5, 80), 0.3679, 1e-3) && near(pe(l, 2, 6), 0.3691, 1e-3) && near(simpson((x) => x * expo(l)(x), 0, 200, 200000), 5, 1e-6) && near(1 - Math.exp(-0.6), pe(l, 0, 3), 1e-8); } },

  { id: 'a-dens-expo-sans-memoire', cls: C, chapters: CH, domain: D, level: 2, minutes: 20, title: 'Un temps d’attente sans mémoire',
    intro: `Le temps d’attente ${M('T')} (en minutes) à un guichet suit une loi exponentielle de paramètre ${M('\\lambda')}. On sait que ${M('P(T>4)=\\dfrac12')}.`,
    parts: [
      { w: 2, q: `Déterminer ${M('\\lambda')}.`, a: `${M('P(T>4)=\\mathrm{e}^{-4\\lambda}=\\dfrac12')} donne ${M('-4\\lambda=-\\ln2')}, soit ${M('\\lambda=\\dfrac{\\ln2}{4}\\approx0{,}1733')}.` },
      { w: 1, q: `Calculer l’attente moyenne.`, a: `${M('E(T)=\\dfrac1\\lambda=\\dfrac4{\\ln2}\\approx5{,}771')} minutes. Elle est supérieure à 4 minutes, valeur médiane : la loi est étalée vers la droite.` },
      { w: 2, q: `Un client a déjà attendu 4 minutes. Quelle est la probabilité qu’il attende encore au moins 4 minutes ?`, a: `Loi sans mémoire : ${M('P_{T>4}(T>8)=P(T>4)=\\dfrac12')}. Directement : ${M('\\dfrac{P(T>8)}{P(T>4)}=\\dfrac{\\mathrm{e}^{-8\\lambda}}{\\mathrm{e}^{-4\\lambda}}=\\mathrm{e}^{-4\\lambda}=\\dfrac12')}.` },
      { w: 1, q: `Calculer ${M('P(T>10)')}. Arrondir à ${M('10^{-4}')}.`, a: `${M('P(T>10)=\\mathrm{e}^{-10\\lambda}=2^{-5/2}\\approx0{,}1768')}.` },
    ],
    ok: () => { const l = Math.log(2) / 4; return near(pe(l, 4, 400), 0.5, 1e-6) && near(pe(l, 8, 400) / pe(l, 4, 400), 0.5, 1e-6) && near(pe(l, 10, 400), 0.1768, 2e-3) && near(1 / l, 5.7708, 1e-4); } },

  { id: 'a-dens-expo-ampoule', cls: C, chapters: CH, domain: D, level: 2, minutes: 20, title: 'Une ampoule et son âge',
    intro: `La durée de vie ${M('X')}, en heures, d’une ampoule suit la loi exponentielle d’espérance ${M('1000')}.`,
    parts: [
      { w: 1, q: `Quel est le paramètre ${M('\\lambda')} de cette loi ?`, a: `${M('E(X)=\\dfrac1\\lambda=1000')} donc ${M('\\lambda=0{,}001')}.` },
      { w: 1, q: `Calculer ${M('P(X\\le500)')} et ${M('P(X\\ge1500)')}.`, a: `${M('P(X\\le500)=1-\\mathrm{e}^{-0{,}5}\\approx0{,}3935')} et ${M('P(X\\ge1500)=\\mathrm{e}^{-1{,}5}\\approx0{,}2231')}.` },
      { w: 2, q: `L’ampoule a déjà fonctionné 1000 heures. Quelle est la probabilité qu’elle dépasse 1500 heures ?`, a: `Loi sans mémoire : ${M('P_{X>1000}(X>1500)=P(X>500)=\\mathrm{e}^{-0{,}5}\\approx0{,}6065')}. L’ampoule « n’a pas vieilli ».` },
      { w: 2, q: `Déterminer l’instant ${M('t')} tel que 90 % des ampoules aient cessé de fonctionner avant ${M('t')}.`, a: `${M('1-\\mathrm{e}^{-0{,}001t}=0{,}9')} donne ${M('\\mathrm{e}^{-0{,}001t}=0{,}1')}, soit ${M('t=1000\\ln10\\approx2302{,}6')} heures.` },
    ],
    ok: () => { const l = 0.001; return near(pe(l, 0, 500, 40000), 0.3935, 1e-3) && near(pe(l, 1500, 30000, 400000), 0.2231, 1e-3) && near(pe(l, 1500, 30000, 400000) / pe(l, 1000, 30000, 400000), 0.6065, 1e-3) && near(pe(l, 0, 1000 * Math.log(10), 40000), 0.9, 1e-6); } },

  { id: 'a-dens-expo-esperance', cls: C, chapters: CH, domain: D, level: 3, minutes: 25, title: 'Pourquoi l’espérance vaut l’inverse du paramètre',
    intro: `Soit ${M('X')} de loi exponentielle de paramètre ${M('\\lambda=\\dfrac12')}, de densité ${M('f(t)=\\dfrac12\\mathrm{e}^{-t/2}')} sur ${M('[0\\,;+\\infty[')}. Par définition, ${M('E(X)=\\lim\\limits_{A\\to+\\infty}\\displaystyle\\int_0^A t\\,f(t)\\,\\mathrm{d}t')}.`,
    parts: [
      { w: 2, q: `Vérifier que ${M('G(t)=-(t+2)\\mathrm{e}^{-t/2}')} est une primitive de ${M('t\\,f(t)=\\dfrac t2\\mathrm{e}^{-t/2}')}.`, a: `${M('G\\,\'(t)=-\\mathrm{e}^{-t/2}+\\dfrac12(t+2)\\mathrm{e}^{-t/2}=\\left(-1+\\dfrac t2+1\\right)\\mathrm{e}^{-t/2}=\\dfrac t2\\mathrm{e}^{-t/2}')}.` },
      { w: 2, q: `En déduire ${M('\\int_0^A t\\,f(t)\\,\\mathrm{d}t')}.`, a: `${M('G(A)-G(0)=-(A+2)\\mathrm{e}^{-A/2}+2')}.` },
      { w: 2, q: `Conclure : déterminer ${M('E(X)')}.`, a: `Par croissances comparées, ${M('(A+2)\\mathrm{e}^{-A/2}\\to0')} quand ${M('A\\to+\\infty')}. Donc ${M('E(X)=2=\\dfrac1\\lambda')}.` },
      { w: 1, q: `Calculer ${M('P(X\\le2)')}. Est-ce que ${M('X\\le E(X)')} arrive plus d’une fois sur deux ?`, a: `${M('P(X\\le2)=1-\\mathrm{e}^{-1}\\approx0{,}632')} : oui, plus d’une fois sur deux, car la médiane ${M('2\\ln2\\approx1{,}386')} est inférieure à l’espérance.` },
    ],
    ok: () => { const l = 0.5; const A = 60; return near(simpson((t) => t * expo(l)(t), 0, A, 100000), -(A + 2) * Math.exp(-A / 2) + 2, 1e-9) && near(simpson((t) => t * expo(l)(t), 0, 200, 400000), 2, 1e-6) && near(pe(l, 0, 2), 0.6321, 1e-3) && near(pe(l, 0, 2 * Math.log(2)), 0.5, 1e-8); } },

  { id: 'a-dens-normale-regles', cls: C, chapters: CH, domain: D, level: 1, minutes: 15, title: 'Les règles à 1, 2 et 3 écarts types',
    intro: `Le quotient intellectuel mesuré par un test est modélisé par une variable ${M('X')} de loi normale ${M('\\mathcal N(100\\,;\\,15^2)')}. On rappelle que ${M('P(\\mu-\\sigma\\le X\\le\\mu+\\sigma)\\approx0{,}683')}, ${M('P(\\mu-2\\sigma\\le X\\le\\mu+2\\sigma)\\approx0{,}954')} et ${M('P(\\mu-3\\sigma\\le X\\le\\mu+3\\sigma)\\approx0{,}997')}.`,
    parts: [
      { w: 1, q: `Quelle est la probabilité que ${M('X')} soit entre 85 et 115 ?`, a: `${M('\\mu-\\sigma=85')} et ${M('\\mu+\\sigma=115')} : ${M('P(85\\le X\\le115)\\approx0{,}683')}.` },
      { w: 1, q: `Même question entre 70 et 130, puis entre 55 et 145.`, a: `${M('70=\\mu-2\\sigma')} et ${M('130=\\mu+2\\sigma')} : environ ${M('0{,}954')}. ${M('55=\\mu-3\\sigma')} et ${M('145=\\mu+3\\sigma')} : environ ${M('0{,}997')}.` },
      { w: 2, q: `En utilisant la symétrie de la courbe, estimer ${M('P(X\\ge115)')}.`, a: `Les deux queues se partagent ${M('1-0{,}683=0{,}317')} : ${M('P(X\\ge115)\\approx\\dfrac{0{,}317}{2}\\approx0{,}159')}. (Valeur exacte ${M('0{,}1587')}.)` },
      { w: 1, q: `Calculer ${M('P(X\\ge100)')}.`, a: `${M('0{,}5')} : la droite ${M('x=\\mu')} partage l’aire en deux parties égales.` },
    ],
    ok: () => { const g = (a, b) => pn(100, 15, a, b); return near(g(85, 115), 0.6827, 1e-3) && near(g(70, 130), 0.9545, 1e-3) && near(g(55, 145), 0.9973, 1e-3) && near(g(115, 400), 0.1587, 2e-3) && near(g(100, 400), 0.5, 1e-6); } },

  { id: 'a-dens-normale-calcul', cls: C, chapters: CH, domain: D, level: 2, minutes: 20, title: 'Calculs à la calculatrice',
    intro: `Une pièce usinée a une longueur ${M('X')} (en mm) de loi normale ${M('\\mathcal N(50\\,;\\,4^2)')}. Les résultats sont arrondis à ${M('10^{-4}')} (fonction « normalcdf », « NormalFR » ou tableur).`,
    parts: [
      { w: 1, q: `Calculer ${M('P(46\\le X\\le54)')}.`, a: `${M('\\approx0{,}6827')} (c’est l’intervalle ${M('[\\mu-\\sigma\\,;\\mu+\\sigma]')}).` },
      { w: 1, q: `Calculer ${M('P(X\\le58)')}.`, a: `${M('\\approx0{,}9772')} (${M('58=\\mu+2\\sigma')}).` },
      { w: 2, q: `Calculer ${M('P(X>57)')}.`, a: `${M('P(X>57)=1-P(X\\le57)=1-0{,}9599\\approx0{,}0401')}.` },
      { w: 2, q: `Calculer ${M('P(44\\le X\\le52)')}.`, a: `${M('\\approx0{,}6247')}. Ce n’est pas un intervalle centré sur ${M('\\mu')} : on ne peut pas utiliser la règle des 68 %.` },
    ],
    ok: () => near(pn(50, 4, 46, 54), 0.6827, 1e-3) && near(pn(50, 4, 0, 58), 0.9772, 1e-3) && near(pn(50, 4, 57, 200), 0.0401, 3e-3) && near(pn(50, 4, 44, 52), 0.6247, 1e-3) },

  { id: 'a-dens-normale-fluctuation', cls: C, chapters: CH, domain: D, level: 2, minutes: 20, title: 'Intervalles à 95 % et à 99 %',
    intro: `La masse ${M('X')} (en g) d’un pain suit la loi normale ${M('\\mathcal N(20\\,;\\,2^2)')}. On admet que ${M('P(\\mu-1{,}96\\sigma\\le X\\le\\mu+1{,}96\\sigma)\\approx0{,}95')} et ${M('P(\\mu-2{,}58\\sigma\\le X\\le\\mu+2{,}58\\sigma)\\approx0{,}99')}.`,
    parts: [
      { w: 2, q: `Déterminer l’intervalle centré en ${M('\\mu')} qui contient 95 % des masses.`, a: `${M('[20-1{,}96\\times2\\,;\\,20+1{,}96\\times2]=[16{,}08\\,;\\,23{,}92]')}.` },
      { w: 2, q: `Même question pour 99 %.`, a: `${M('[20-2{,}58\\times2\\,;\\,20+2{,}58\\times2]=[14{,}84\\,;\\,25{,}16]')}.` },
      { w: 2, q: `Calculer ${M('P(16\\le X\\le24)')}. Comparer à la question 1.`, a: `${M('16=\\mu-2\\sigma')} et ${M('24=\\mu+2\\sigma')} : ${M('P\\approx0{,}9545')}, un peu plus que ${M('0{,}95')} car ${M('[16\\,;24]')} contient ${M('[16{,}08\\,;\\,23{,}92]')}.` },
    ],
    ok: () => near(pn(20, 2, 16.08, 23.92), 0.95, 1e-3) && near(pn(20, 2, 14.84, 25.16), 0.99, 1e-3) && near(pn(20, 2, 16, 24), 0.9545, 1e-3) },

  { id: 'a-dens-normale-inverse', cls: C, chapters: CH, domain: D, level: 3, minutes: 25, title: 'Retrouver la moyenne et l’écart type',
    intro: `Une variable ${M('X')} suit une loi normale ${M('\\mathcal N(\\mu\\,;\\sigma^2)')}. On sait que ${M('P(X\\le8)\\approx0{,}1587')} et ${M('P(X\\le14)\\approx0{,}8413')}.`,
    parts: [
      { w: 2, q: `Que vaut ${M('P(X\\le\\mu-\\sigma)')} ? Et ${M('P(X\\le\\mu+\\sigma)')} ?`, a: `Par la règle des 68 %, ${M('P(\\mu-\\sigma\\le X\\le\\mu+\\sigma)\\approx0{,}6827')}. Les deux queues valent chacune ${M('\\dfrac{1-0{,}6827}{2}=0{,}1587')}, donc ${M('P(X\\le\\mu-\\sigma)\\approx0{,}1587')} et ${M('P(X\\le\\mu+\\sigma)\\approx0{,}8413')}.` },
      { w: 2, q: `En déduire ${M('\\mu')} et ${M('\\sigma')}.`, a: `${M('\\mu-\\sigma=8')} et ${M('\\mu+\\sigma=14')}, donc ${M('\\mu=11')} et ${M('\\sigma=3')}.` },
      { w: 2, q: `Calculer ${M('P(5\\le X\\le17)')}.`, a: `${M('5=\\mu-2\\sigma')} et ${M('17=\\mu+2\\sigma')} : ${M('P\\approx0{,}9545')}.` },
      { w: 2, q: `Déterminer ${M('t')} tel que ${M('P(X\\le t)=0{,}975')}.`, a: `${M('P(\\mu-1{,}96\\sigma\\le X\\le\\mu+1{,}96\\sigma)=0{,}95')} laisse ${M('0{,}025')} dans chaque queue : ${M('t=\\mu+1{,}96\\sigma=11+1{,}96\\times3=16{,}88')}.` },
    ],
    ok: () => near(pn(11, 3, -100, 8), 0.1587, 2e-3) && near(pn(11, 3, -100, 14), 0.8413, 2e-3) && near(pn(11, 3, 5, 17), 0.9545, 1e-3) && near(pn(11, 3, -100, 16.88), 0.975, 1e-3) },

  { id: 'a-dens-normale-bouteilles', cls: C, chapters: CH, domain: D, level: 3, minutes: 25, title: 'Remplissage de bouteilles',
    intro: `Une machine remplit des bouteilles de 500 mL : le volume ${M('V')} (en mL) suit la loi normale ${M('\\mathcal N(500\\,;\\,2^2)')}. Une bouteille est conforme si son volume est entre 497 et 503 mL.`,
    parts: [
      { w: 2, q: `Calculer la probabilité qu’une bouteille soit conforme.`, a: `${M('P(497\\le V\\le503)=P(\\mu-1{,}5\\sigma\\le V\\le\\mu+1{,}5\\sigma)\\approx0{,}8664')}.` },
      { w: 2, q: `Déterminer ${M('t')} tel que ${M('P(500-t\\le V\\le500+t)=0{,}95')}.`, a: `${M('t=1{,}96\\sigma=3{,}92')} mL : 95 % des bouteilles ont un volume entre ${M('496{,}08')} et ${M('503{,}92')} mL.` },
      { w: 2, q: `On règle la machine, avec ${M('\\sigma=2')}, pour que ${M('P(V<497)=0{,}005')}. En utilisant que ${M('P(\\mu-2{,}58\\sigma\\le V\\le\\mu+2{,}58\\sigma)\\approx0{,}99')}, estimer la nouvelle moyenne ${M('\\mu')}.`, a: `Chaque queue contient ${M('0{,}005')} : ${M('497=\\mu-2{,}58\\sigma')}. Donc ${M('\\mu\\approx497+5{,}16=502{,}16')} mL.` },
    ],
    ok: () => near(pn(500, 2, 497, 503), 0.8664, 1e-3) && near(pn(500, 2, 500 - 3.92, 500 + 3.92), 0.95, 1e-3) && near(pn(502.16, 2, -100, 497), 0.005, 1.5e-3) },

  { id: 'a-dens-trajet', cls: C, chapters: CH, domain: D, level: 3, minutes: 25, title: 'Partir assez tôt',
    intro: `La durée ${M('T')} d’un trajet (en minutes) suit la loi normale ${M('\\mathcal N(35\\,;\\,5^2)')}.`,
    parts: [
      { w: 1, q: `Calculer la probabilité que le trajet dure plus de 45 minutes.`, a: `${M('45=\\mu+2\\sigma')} : ${M('P(T>45)=\\dfrac{1-0{,}9545}{2}\\approx0{,}0228')}.` },
      { w: 2, q: `Combien de temps faut-il prévoir pour arriver à l’heure avec une probabilité de 0,99 ? On cherche ${M('t')} tel que ${M('P(T\\le t)=0{,}99')} (fonction « invNorm » ou « NORM.INV »).`, a: `${M('t=35+u\\times5')} avec ${M('u\\approx2{,}3263')} (quantile de la loi normale centrée réduite d’ordre 0,99), donc ${M('t\\approx46{,}63')} minutes : 47 minutes suffisent.` },
      { w: 2, q: `Le résultat serait-il le même avec ${M('2{,}58')} à la place de ${M('2{,}3263')} ?`, a: `Non : ${M('2{,}58')} correspond à un intervalle bilatéral de 99 %, soit 99,5 % pour ${M('P(T\\le t)')}. On trouverait ${M('35+2{,}58\\times5=47{,}9')} min, trop prudent pour la condition unilatéral demandée.` },
    ],
    ok: () => near(pn(35, 5, 45, 400), 0.0228, 3e-3) && near(pn(35, 5, -100, 46.63), 0.99, 1e-3) && near(pn(35, 5, -100, 47.9), 0.995, 1e-3) },

  { id: 'a-dens-python', cls: C, chapters: CH, domain: D, level: 2, minutes: 15, title: 'Lire un programme Python',
    intro: `On exécute le programme suivant : ${M('\\texttt{from scipy.stats import norm, expon}')}. Dans la bibliothèque, ${M('\\texttt{norm.cdf(x, m, s)}')} renvoie ${M('P(X\\le x)')} pour ${M('X\\sim\\mathcal N(m\\,;s^2)')}, et ${M('\\texttt{expon.cdf(x, scale=c)}')} renvoie ${M('P(X\\le x)')} pour la loi exponentielle de paramètre ${M('\\lambda=\\dfrac1c')}.`,
    parts: [
      { w: 2, q: `Que calcule ${M('\\texttt{norm.cdf(12, 10, 2) - norm.cdf(8, 10, 2)}')} ? Donner la valeur.`, a: `${M('P(8\\le X\\le12)')} pour ${M('\\mathcal N(10\\,;2^2)')}, soit ${M('P(\\mu-\\sigma\\le X\\le\\mu+\\sigma)\\approx0{,}6827')}.` },
      { w: 2, q: `Écrire l’appel qui renvoie ${M('P(X\\le3)')} pour la loi exponentielle de paramètre ${M('\\lambda=0{,}2')}. Donner la valeur.`, a: `${M('\\texttt{expon.cdf(3, scale=5)}')}, car ${M('c=\\dfrac1\\lambda=5')}. Valeur : ${M('1-\\mathrm{e}^{-0{,}6}\\approx0{,}4512')}. Erreur fréquente : écrire ${M('\\texttt{scale=0.2}')}, ce qui donnerait le paramètre ${M('5')}.` },
      { w: 1, q: `Que renvoie ${M('\\texttt{1 - norm.cdf(14, 10, 2)}')} ?`, a: `${M('P(X>14)=P(X>\\mu+2\\sigma)\\approx0{,}0228')}.` },
    ],
    ok: () => near(pn(10, 2, 8, 12), 0.6827, 1e-3) && near(pe(0.2, 0, 3), 0.4512, 1e-3) && near(pe(5, 0, 3), 1 - Math.exp(-15), 1e-6) && near(pn(10, 2, 14, 200), 0.0228, 3e-3) },
];
