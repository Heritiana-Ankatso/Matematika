// Self-check questions for the Malagasy Terminale chapters (T12 C and T12 D share most chapters of one book): QCM with
// the reason behind every wrong answer and a short explanation, in the book's notation (C_n^p, P(A|B), x ≡ y [n]).
// Right answer first: the page shuffles the choices (practice/render.js). Shown by practice/item-check.js above the book
// exercises (v8/copybook.js); checked by tests/practice-mada-qcm.test.mjs, which recomputes every numerical key.
//   MADA_QCM   { topic: [item, ...] }      QCM_CHAPTERS   { chapter id: topic }      qcmOf(chapter)   the items, or []
const r = String.raw;
const qcm = (id, stem, right, wrongs, expl) => ({
  id: `mada-${id}`, kind: 'choice', stem,
  choices: [{ id: 'a', text: right, ok: true }, ...wrongs.map(([text, why], i) => ({ id: 'bcd'[i], text, why }))],
  expl,
});

export const MADA_QCM = {
  arithmetique: [
    qcm('arith-pgcd', r`Quel est le PGCD de 84 et 126 ?`, '42', [
      ['6', r`6 divise bien 84 et 126, mais ce n’est pas le plus grand diviseur commun.`],
      ['21', r`21 divise les deux nombres, mais 42 aussi, et il est plus grand.`],
      ['252', r`252 est le PPCM de 84 et 126, pas leur PGCD.`]],
      r`\(84=2^2\times3\times7\) et \(126=2\times3^2\times7\) : on garde les facteurs communs avec le plus petit exposant, \(2\times3\times7=42\).`),
    qcm('arith-reste', r`Quel est le reste de la division euclidienne de \(2^{10}\) par 7 ?`, '2', [
      ['1', r`\(2^9\equiv1\ [7]\), mais il reste encore un facteur 2.`],
      ['4', r`4 est le reste de \(2^{11}\), pas de \(2^{10}\).`],
      ['3', r`\(2^{10}=1024=7\times146+2\) : le reste est 2.`]],
      r`\(2^3=8\equiv1\ [7]\), donc \(2^{9}=(2^3)^3\equiv1\ [7]\) et \(2^{10}=2^9\times2\equiv2\ [7]\).`),
    qcm('arith-base2', r`Comment s’écrit le nombre 13 en base 2 ?`, '1101', [
      ['1011', r`1011 en base 2 vaut \(8+2+1=11\).`],
      ['1110', r`1110 en base 2 vaut \(8+4+2=14\).`],
      ['111', r`111 en base 2 vaut \(4+2+1=7\).`]],
      r`\(13=8+4+1=1\times2^3+1\times2^2+0\times2+1\), d’où l’écriture 1101.`),
    qcm('arith-base4', r`Un nombre s’écrit 231 en base 4. Quelle est sa valeur en base 10 ?`, '45', [
      ['231', r`231 est son écriture en base 4, pas sa valeur en base 10.`],
      ['30', r`30 est la valeur de 132 en base 4 : les chiffres ont été lus à l’envers.`],
      ['6', r`6 est la somme des chiffres ; chaque chiffre doit être multiplié par sa puissance de 4.`]],
      r`\(2\times4^2+3\times4+1=32+12+1=45\).`),
    qcm('arith-congru', r`On sait que \(a\equiv3\ [5]\) et \(b\equiv4\ [5]\). Quel est le reste de la division euclidienne de \(ab\) par 5 ?`, '2', [
      ['12', r`\(ab\equiv12\ [5]\), mais 12 n’est pas un reste de la division par 5 : \(12=2\times5+2\).`],
      ['4', r`4 est le reste de \(b\) seul ; on multiplie les restes de \(a\) et de \(b\).`],
      ['1', r`\(3\times4=12\) et \(12-10=2\), pas 1.`]],
      r`Les congruences se multiplient : \(ab\equiv3\times4=12\equiv2\ [5]\).`),
    qcm('arith-diviseurs', r`Combien l’entier 72 a-t-il de diviseurs positifs ?`, '12', [
      ['6', r`\(3\times2=6\) : il faut ajouter 1 à chaque exposant avant de multiplier.`],
      ['7', r`\((3+1)+(2+1)=7\) : les nombres de choix se multiplient, ils ne s’additionnent pas.`],
      ['5', r`\(3+2=5\) additionne les exposants, ce qui ne compte pas les diviseurs.`]],
      r`\(72=2^3\times3^2\). Un diviseur s’écrit \(2^i3^j\) avec \(0\le i\le3\) et \(0\le j\le2\) : \(4\times3=12\) diviseurs.`),
    qcm('arith-bezout', r`Laquelle de ces affirmations est vraie ?`, r`Il existe des entiers \(u\) et \(v\) tels que \(15u+28v=1\).`, [
      [r`Il existe des entiers \(u\) et \(v\) tels que \(15u+21v=1\).`, r`\(\text{PGCD}(15,21)=3\) divise \(15u+21v\), qui ne peut donc pas valoir 1.`],
      [r`L’équation \(15u+28v=1\) a un seul couple d’entiers solution.`, r`Elle en a une infinité : si \((u,v)\) convient, \((u+28k,\,v-15k)\) aussi.`],
      [r`Si \(15u+28v=2\) a une solution, alors \(\text{PGCD}(15,28)=2\).`, r`Le PGCD divise 2, mais il vaut 1 : 15 et 28 sont premiers entre eux.`]],
      r`15 et 28 sont premiers entre eux, donc d’après le théorème de Bézout il existe \(u\) et \(v\) tels que \(15u+28v=1\), par exemple \(u=-13\), \(v=7\).`),
    qcm('arith-inverse', r`Dans \(\mathbb{Z}/7\mathbb{Z}\), quel est l’inverse de \(\overline{3}\) ?`, r`\(\overline{5}\)`, [
      [r`\(\overline{4}\)`, r`\(\overline3+\overline4=\overline0\) : \(\overline4\) est l’opposé de \(\overline3\), pas son inverse.`],
      [r`\(\overline{2}\)`, r`\(\overline3\times\overline2=\overline6\neq\overline1\).`],
      [r`\(\overline{3}\)`, r`\(\overline3\times\overline3=\overline9=\overline2\neq\overline1\).`]],
      r`\(\overline3\times\overline5=\overline{15}=\overline1\) car \(15=2\times7+1\).`),
  ],

  probabilites: [
    qcm('proba-comb', r`Que vaut \(C_5^2\), le nombre de façons de choisir 2 éléments parmi 5 ?`, '10', [
      ['20', r`20 est \(A_5^2=5\times4\) : on a compté l’ordre, qu’il faut diviser par \(2!\).`],
      ['25', r`\(5^2=25\) compte les tirages ordonnés avec remise.`],
      ['32', r`\(2^5=32\) est le nombre de toutes les parties d’un ensemble à 5 éléments.`]],
      r`\(C_5^2=\dfrac{5\times4}{2\times1}=10\).`),
    qcm('proba-perm', r`De combien de façons peut-on placer 4 élèves sur un banc de 4 places ?`, '24', [
      ['16', r`\(4^2\) ne correspond à aucun dénombrement ici.`],
      ['256', r`\(4^4\) autoriserait un même élève sur plusieurs places.`],
      ['4', r`4 compte seulement le choix de la première place.`]],
      r`C’est le nombre de permutations de 4 éléments : \(4!=4\times3\times2\times1=24\).`),
    qcm('proba-urne', r`Une urne contient 3 boules rouges et 2 boules vertes. On tire simultanément 2 boules. Quelle est la probabilité d’obtenir deux boules rouges ?`, r`\(\dfrac{3}{10}\)`, [
      [r`\(\dfrac{9}{25}\)`, r`\(\left(\frac35\right)^2\) correspond à deux tirages avec remise.`],
      [r`\(\dfrac{3}{5}\)`, r`\(\frac35\) est la probabilité de tirer une rouge en une seule boule.`],
      [r`\(\dfrac{1}{10}\)`, r`Il y a \(C_3^2=3\) tirages favorables, pas un seul.`]],
      r`\(\dfrac{C_3^2}{C_5^2}=\dfrac{3}{10}\).`),
    qcm('proba-indep', r`\(A\) et \(B\) sont deux événements indépendants avec \(P(A)=0{,}4\) et \(P(B)=0{,}5\). Que vaut \(P(A\cap B)\) ?`, '0,2', [
      ['0,9', r`On n’additionne pas les probabilités pour une intersection.`],
      ['0,7', r`0,7 est \(P(A\cup B)=0{,}4+0{,}5-0{,}2\).`],
      ['0,1', r`\(0{,}5-0{,}4\) ne correspond à rien ici.`]],
      r`Pour des événements indépendants, \(P(A\cap B)=P(A)\times P(B)=0{,}4\times0{,}5=0{,}2\).`),
    qcm('proba-cond', r`On sait que \(P(A\cap B)=0{,}12\) et \(P(B)=0{,}3\). Que vaut \(P(A|B)\) ?`, '0,4', [
      ['0,036', r`On divise par \(P(B)\), on ne multiplie pas.`],
      ['0,18', r`\(0{,}3-0{,}12\) n’est pas une probabilité conditionnelle.`],
      ['2,5', r`La fraction est renversée ; une probabilité ne dépasse jamais 1.`]],
      r`\(P(A|B)=\dfrac{P(A\cap B)}{P(B)}=\dfrac{0{,}12}{0{,}3}=0{,}4\).`),
    qcm('proba-binom', r`On lance 3 fois une pièce équilibrée. Quelle est la probabilité d’obtenir exactement 2 fois pile ?`, r`\(\dfrac{3}{8}\)`, [
      [r`\(\dfrac{1}{4}\)`, r`\(\left(\frac12\right)^2\) oublie le troisième lancer et le nombre de façons de placer les deux piles.`],
      [r`\(\dfrac{1}{8}\)`, r`\(\frac18\) est la probabilité d’une seule suite, par exemple PPF ; il y en a \(C_3^2=3\).`],
      [r`\(\dfrac{2}{3}\)`, r`\(\frac23\) n’est pas une probabilité binomiale de paramètre \(\frac12\).`]],
      r`\(P(X=2)=C_3^2\left(\frac12\right)^2\left(\frac12\right)^1=3\times\frac18=\frac38\).`),
    qcm('proba-esp', r`Une variable aléatoire \(X\) prend les valeurs 0, 1 et 2 avec les probabilités 0,5 ; 0,3 et 0,2. Que vaut \(E(X)\) ?`, '0,7', [
      ['1', r`1 est la moyenne des valeurs 0, 1, 2 sans tenir compte des probabilités.`],
      ['0,8', r`\(1\times0{,}2+2\times0{,}3=0{,}8\) : les probabilités de 1 et de 2 ont été échangées.`],
      ['0,5', r`0,5 est la plus grande probabilité, pas l’espérance.`]],
      r`\(E(X)=0\times0{,}5+1\times0{,}3+2\times0{,}2=0{,}7\).`),
    qcm('proba-var', r`\(X\) suit la loi binomiale de paramètres \(n=10\) et \(p=0{,}3\). Que vaut \(V(X)\) ?`, '2,1', [
      ['3', r`3 est l’espérance \(E(X)=np\).`],
      ['0,21', r`\(p(1-p)=0{,}21\) : il manque le facteur \(n=10\).`],
      ['7', r`\(n(1-p)=7\) : il manque le facteur \(p\).`]],
      r`\(V(X)=np(1-p)=10\times0{,}3\times0{,}7=2{,}1\).`),
  ],

  systemes: [
    qcm('sys-sol', r`Quelle est la solution du système \(\begin{cases}x+y+z=6\\2x-y+z=3\\x+2y-z=2\end{cases}\) ?`, r`\((1\,;2\,;3)\)`, [
      [r`\((1\,;3\,;2)\)`, r`Deuxième équation : \(2-3+2=1\neq3\).`],
      [r`\((2\,;1\,;3)\)`, r`Deuxième équation : \(4-1+3=6\neq3\).`],
      [r`\((3\,;2\,;1)\)`, r`Deuxième équation : \(6-2+1=5\neq3\).`]],
      r`\(L_2-2L_1\) donne \(-3y-z=-9\), \(L_3-L_1\) donne \(y-2z=-4\). Alors \(y=2z-4\), puis \(-3(2z-4)-z=-9\), soit \(z=3\), \(y=2\) et \(x=1\). Vérification : \(1+2+3=6\), \(2-2+3=3\), \(1+4-3=2\).`),
    qcm('sys-vide', r`Combien de solutions le système \(\begin{cases}x+y+z=1\\2x+2y+2z=3\end{cases}\) a-t-il ?`, 'Aucune', [
      ['Une seule', r`Deux équations pour trois inconnues ne donnent jamais une solution unique.`],
      ['Une infinité', r`La deuxième équation donnerait \(x+y+z=\frac32\), ce qui contredit la première.`],
      ['Exactement deux', r`Un système linéaire a zéro, une ou une infinité de solutions, jamais exactement deux.`]],
      r`En divisant la deuxième équation par 2 : \(x+y+z=\frac32\), incompatible avec \(x+y+z=1\). Les deux plans sont parallèles et distincts.`),
    qcm('sys-pivot', r`Pour résoudre un système par combinaisons de lignes, laquelle de ces opérations conserve l’ensemble des solutions ?`, r`Remplacer \(L_2\) par \(L_2-2L_1\)`, [
      [r`Remplacer \(L_2\) par \(0\times L_2+L_1\)`, r`L’équation \(L_2\) disparaît : on peut multiplier une ligne seulement par un nombre non nul.`],
      [r`Remplacer \(L_2\) par \(L_2\times L_3\)`, r`Multiplier deux équations entre elles donne une équation qui n’est plus linéaire.`],
      [r`Supprimer \(L_3\) parce qu’elle ressemble à \(L_1\)`, r`On ne supprime une ligne que si elle est une combinaison des autres, par exemple si elle devient \(0=0\).`]],
      r`Ajouter à une ligne un multiple d’une autre ligne donne un système équivalent.`),
    qcm('sys-droite', r`Quel est l’ensemble des solutions du système \(\begin{cases}x+y+z=2\\x-y+z=0\end{cases}\) ?`, r`Les triplets \((t\,;1\,;1-t)\) avec \(t\) réel : une droite`, [
      [r`Le seul triplet \((1\,;1\,;0)\)`, r`\((1\,;1\,;0)\) convient, mais \((0\,;1\,;1)\) aussi : la solution n’est pas unique.`],
      [r`Un plan`, r`Deux plans non parallèles se coupent suivant une droite, pas suivant un plan.`],
      [r`L’ensemble vide`, r`\((1\,;1\,;0)\) vérifie les deux équations.`]],
      r`\(L_1-L_2\) donne \(2y=2\), donc \(y=1\), puis \(x+z=1\). En posant \(x=t\) : \((t\,;1\,;1-t)\).`),
    qcm('sys-param', r`Pour quelle valeur de \(m\) le système \(\begin{cases}x+y+z=1\\x+2y+z=2\\2x+3y+mz=3\end{cases}\) n’a-t-il pas une solution unique ?`, r`\(m=2\)`, [
      [r`\(m=1\)`, r`Pour \(m=1\), on trouve la solution unique \((0\,;1\,;0)\).`],
      [r`\(m=3\)`, r`Pour \(m=3\), \((m-2)z=0\) impose \(z=0\) : la solution est unique.`],
      [r`\(m=0\)`, r`Pour \(m=0\), \(-2z=0\) donne \(z=0\) : la solution est unique.`]],
      r`\(L_2-L_1\) donne \(y=1\) ; \(L_3-2L_1\) donne \(y+(m-2)z=1\), donc \((m-2)z=0\). Si \(m\neq2\), \(z=0\) et la solution est unique ; si \(m=2\), \(z\) est libre et il y a une infinité de solutions.`),
  ],

  complexes: [
    qcm('cx-module', r`Quel est le module du nombre complexe \(3-4i\) ?`, '5', [
      ['7', r`Le module n’est pas la somme \(3+4\) : \(|a+ib|=\sqrt{a^2+b^2}\).`],
      ['25', r`25 est le carré du module.`],
      ['-1', r`Un module est toujours positif, et on additionne les carrés : \(9+16\).`]],
      r`\(|3-4i|=\sqrt{3^2+(-4)^2}=\sqrt{25}=5\).`),
    qcm('cx-arg', r`Quel est un argument de \(1+i\) ?`, r`\(\dfrac{\pi}{4}\)`, [
      [r`\(\dfrac{\pi}{2}\)`, r`\(\frac\pi2\) est un argument de \(i\).`],
      [r`\(-\dfrac{\pi}{4}\)`, r`\(-\frac\pi4\) est un argument du conjugué \(1-i\).`],
      [r`\(\dfrac{3\pi}{4}\)`, r`\(\frac{3\pi}4\) est un argument de \(-1+i\).`]],
      r`\(1+i=\sqrt2\left(\frac{\sqrt2}2+i\frac{\sqrt2}2\right)=\sqrt2\,e^{i\pi/4}\).`),
    qcm('cx-alg', r`Quelle est la forme algébrique de \(2e^{i\pi/3}\) ?`, r`\(1+i\sqrt3\)`, [
      [r`\(\sqrt3+i\)`, r`Cosinus et sinus sont échangés : \(\sqrt3+i=2e^{i\pi/6}\).`],
      [r`\(2+2i\)`, r`\(\cos\frac\pi3=\frac12\), pas 1.`],
      [r`\(1-i\sqrt3\)`, r`C’est le conjugué, d’argument \(-\frac\pi3\).`]],
      r`\(2e^{i\pi/3}=2\left(\cos\frac\pi3+i\sin\frac\pi3\right)=2\left(\frac12+i\frac{\sqrt3}2\right)=1+i\sqrt3\).`),
    qcm('cx-carre', r`Que vaut \((1+i)^2\) ?`, r`\(2i\)`, [
      ['0', r`\((a+b)^2\neq a^2+b^2\) : il manque le double produit \(2i\).`],
      ['2', r`\(i^2=-1\), donc \(1+i^2=0\) ; il reste le double produit \(2i\).`],
      [r`\(2+2i\)`, r`\(i^2=-1\) et non 1 : \(1+2i-1=2i\).`]],
      r`\((1+i)^2=1+2i+i^2=1+2i-1=2i\).`),
    qcm('cx-eq2', r`Quelles sont les solutions dans \(\mathbb{C}\) de \(z^2+2z+5=0\) ?`, r`\(-1+2i\) et \(-1-2i\)`, [
      [r`\(1+2i\) et \(1-2i\)`, r`Le signe est faux : la partie réelle vaut \(-\frac{b}{2a}=-1\).`],
      [r`\(-1+4i\) et \(-1-4i\)`, r`On divise aussi \(\sqrt{|\Delta|}=4\) par \(2a=2\).`],
      ['Aucune solution', r`\(\Delta<0\) : il n’y a pas de solution réelle, mais deux solutions complexes conjuguées.`]],
      r`\(\Delta=4-20=-16=(4i)^2\), donc \(z=\dfrac{-2\pm4i}{2}=-1\pm2i\).`),
    qcm('cx-racines', r`Combien de nombres complexes \(z\) vérifient \(z^4=1\) ?`, '4', [
      ['2', r`1 et \(-1\) sont les seules solutions réelles, mais \(i\) et \(-i\) conviennent aussi.`],
      ['1', r`1 n’est pas la seule racine quatrième de l’unité.`],
      ['Une infinité', r`Une équation \(z^n=1\) a exactement \(n\) solutions dans \(\mathbb{C}\).`]],
      r`Les racines quatrièmes de l’unité sont \(e^{2ik\pi/4}\) pour \(k=0,1,2,3\) : \(1\), \(i\), \(-1\), \(-i\).`),
    qcm('cx-linea', r`Quelle est la linéarisation de \(\cos^2x\) ?`, r`\(\dfrac{1+\cos2x}{2}\)`, [
      [r`\(\dfrac{1-\cos2x}{2}\)`, r`C’est la linéarisation de \(\sin^2x\).`],
      [r`\(\cos2x\)`, r`\(\cos2x=\cos^2x-\sin^2x\), pas \(\cos^2x\).`],
      [r`\(\dfrac{1+\cos x}{2}\)`, r`L’angle double \(2x\) apparaît dans la formule.`]],
      r`\(\cos2x=2\cos^2x-1\), donc \(\cos^2x=\dfrac{1+\cos2x}{2}\).`),
    qcm('cx-acos', r`Comment s’écrit \(\cos x+\sqrt3\sin x\) sous la forme \(r\cos(x-\varphi)\) ?`, r`\(2\cos\left(x-\dfrac{\pi}{3}\right)\)`, [
      [r`\(2\cos\left(x+\dfrac{\pi}{3}\right)\)`, r`En développant, on obtient \(\cos x-\sqrt3\sin x\).`],
      [r`\(4\cos\left(x-\dfrac{\pi}{3}\right)\)`, r`\(r=\sqrt{1^2+(\sqrt3)^2}=2\), pas \(1+3\).`],
      [r`\(2\cos\left(x-\dfrac{\pi}{6}\right)\)`, r`En développant, on obtient \(\sqrt3\cos x+\sin x\).`]],
      r`\(r=\sqrt{1+3}=2\), \(\cos\varphi=\frac12\), \(\sin\varphi=\frac{\sqrt3}2\), donc \(\varphi=\frac\pi3\). Vérification : \(2\cos\left(x-\frac\pi3\right)=\cos x+\sqrt3\sin x\).`),
    qcm('cx-cercle', r`Quel est l’ensemble des points \(M\) d’affixe \(z\) tels que \(|z-i|=2\) ?`, r`Le cercle de centre le point d’affixe \(i\) et de rayon 2`, [
      [r`Le cercle de centre \(O\) et de rayon 2`, r`Ce serait \(|z|=2\) ; ici la distance est mesurée à partir du point d’affixe \(i\).`],
      [r`Une médiatrice`, r`Une médiatrice vient d’une égalité \(|z-a|=|z-b|\).`],
      [r`Le disque de centre le point d’affixe \(i\) et de rayon 2`, r`L’égalité donne seulement le bord ; le disque correspondrait à \(|z-i|\le2\).`]],
      r`\(|z-i|\) est la distance \(AM\) avec \(A\) d’affixe \(i\) : \(AM=2\) décrit le cercle de centre \(A\) et de rayon 2.`),
  ],

  barycentres: [
    qcm('bary-rapport', r`\(G\) est le barycentre de \((A\,;1)\) et \((B\,;3)\). Quelle égalité est vraie ?`, r`\(\overrightarrow{AG}=\dfrac34\overrightarrow{AB}\)`, [
      [r`\(\overrightarrow{AG}=\dfrac13\overrightarrow{AB}\)`, r`\(\overrightarrow{AG}=\frac{b}{a+b}\overrightarrow{AB}\) avec \(a+b=4\), pas \(\frac ab\).`],
      [r`\(\overrightarrow{AG}=\dfrac14\overrightarrow{AB}\)`, r`G est plus près de B, qui a le plus grand poids : c’est \(\overrightarrow{BG}=\frac14\overrightarrow{BA}\).`],
      [r`\(\overrightarrow{AG}=3\overrightarrow{AB}\)`, r`G est sur le segment \([AB]\) puisque les poids sont de même signe.`]],
      r`\(\overrightarrow{GA}+3\overrightarrow{GB}=\vec0\) donne \(4\overrightarrow{AG}=3\overrightarrow{AB}\).`),
    qcm('bary-existe', r`Pour quels poids le barycentre de \((A\,;a)\) et \((B\,;b)\) n’existe-t-il pas ?`, r`\(a=2\) et \(b=-2\)`, [
      [r`\(a=1\) et \(b=0\)`, r`La somme vaut 1 : le barycentre existe, c’est le point \(A\).`],
      [r`\(a=-1\) et \(b=-3\)`, r`La somme vaut \(-4\neq0\) : le barycentre existe.`],
      [r`\(a=1\) et \(b=1\)`, r`Le barycentre existe : c’est le milieu de \([AB]\).`]],
      r`Le barycentre existe exactement quand la somme des poids n’est pas nulle ; ici \(2+(-2)=0\).`),
    qcm('bary-coord', r`On donne \(A(1\,;2)\), \(B(4\,;-1)\) et \(C(1\,;5)\). Quelles sont les coordonnées de l’isobarycentre \(G\) de \(A\), \(B\), \(C\) ?`, r`\((2\,;2)\)`, [
      [r`\((6\,;6)\)`, r`Ce sont les sommes des coordonnées : il faut diviser par 3.`],
      [r`\((3\,;3)\)`, r`On divise par la somme des poids, 3, et non par 2.`],
      [r`\(\left(\dfrac52\,;\dfrac12\right)\)`, r`C’est le milieu de \([AB]\) : le point \(C\) a été oublié.`]],
      r`\(x_G=\frac{1+4+1}3=2\) et \(y_G=\frac{2-1+5}3=2\).`),
    qcm('bary-homog', r`Le barycentre de \((A\,;2)\) et \((B\,;6)\) est aussi le barycentre de :`, r`\((A\,;1)\) et \((B\,;3)\)`, [
      [r`\((A\,;6)\) et \((B\,;2)\)`, r`Les poids sont échangés : le point serait plus près de \(A\).`],
      [r`\((A\,;2)\) et \((B\,;4)\)`, r`Le rapport des poids passe de \(\frac13\) à \(\frac12\) : le point change.`],
      [r`\((A\,;3)\) et \((B\,;7)\)`, r`Ajouter le même nombre aux poids change le point ; on peut seulement les multiplier par un même nombre non nul.`]],
      r`On peut multiplier tous les poids par un même réel non nul, ici \(\frac12\).`),
    qcm('bary-reduc', r`\(G\) est le barycentre de \((A\,;1)\) et \((B\,;3)\). Pour tout point \(M\), à quoi est égal \(\overrightarrow{MA}+3\overrightarrow{MB}\) ?`, r`\(4\overrightarrow{MG}\)`, [
      [r`\(3\overrightarrow{MG}\)`, r`Le coefficient est la somme des poids \(1+3=4\).`],
      [r`\(\overrightarrow{MG}\)`, r`Le coefficient est la somme des poids, pas 1.`],
      [r`\(4\overrightarrow{GM}\)`, r`Le sens est inversé : \(\overrightarrow{GM}=-\overrightarrow{MG}\).`]],
      r`\(\overrightarrow{MA}+3\overrightarrow{MB}=4\overrightarrow{MG}+\left(\overrightarrow{GA}+3\overrightarrow{GB}\right)=4\overrightarrow{MG}\).`),
    qcm('bary-lieu', r`\(I\) est le milieu de \([AB]\). Quel est l’ensemble des points \(M\) tels que \(\left\|\overrightarrow{MA}+\overrightarrow{MB}\right\|=AB\) ?`, r`Le cercle de diamètre \([AB]\)`, [
      [r`La médiatrice de \([AB]\)`, r`La médiatrice vient de \(MA=MB\) ; ici la somme des vecteurs vaut \(2\overrightarrow{MI}\).`],
      [r`Le cercle de centre \(A\) et de rayon \(AB\)`, r`Le centre est \(I\), pas \(A\).`],
      [r`Le seul point \(I\)`, r`\(MI=\frac{AB}2\) est une distance non nulle : c’est un cercle.`]],
      r`\(\overrightarrow{MA}+\overrightarrow{MB}=2\overrightarrow{MI}\), donc \(2MI=AB\), soit \(MI=\frac{AB}2\) : le cercle de centre \(I\) et de diamètre \([AB]\).`),
  ],

  isometries: [
    qcm('iso-paral', r`Quelle est la composée de deux symétries orthogonales d’axes parallèles distincts ?`, 'Une translation', [
      ['Une rotation', r`On obtient une rotation quand les axes sont sécants.`],
      ['Une symétrie centrale', r`C’est le cas d’axes perpendiculaires : une rotation d’angle \(\pi\).`],
      ['L’identité', r`On obtient l’identité seulement si les deux axes sont confondus.`]],
      r`Le vecteur de la translation est le double du vecteur qui va du premier axe au second, perpendiculairement aux axes.`),
    qcm('iso-secants', r`Deux droites \(D\) et \(D'\) se coupent en \(O\) et font un angle \(\theta\). Quelle est la composée \(s_{D'}\circ s_D\) ?`, r`La rotation de centre \(O\) et d’angle \(2\theta\)`, [
      [r`La rotation de centre \(O\) et d’angle \(\theta\)`, r`L’angle est doublé : \(2\theta\).`],
      [r`Une translation`, r`Une translation vient de deux axes parallèles.`],
      [r`Une symétrie orthogonale`, r`La composée de deux antidéplacements est un déplacement, pas une symétrie.`]],
      r`\(O\) est invariant et la composée est un déplacement : c’est la rotation de centre \(O\) d’angle \(2\theta\) (angle orienté de \(D\) vers \(D'\)).`),
    qcm('iso-pas', r`Laquelle de ces transformations n’est pas une isométrie ?`, r`Une homothétie de rapport 2`, [
      ['Une rotation', r`Une rotation conserve les distances.`],
      ['Une translation', r`Une translation conserve les distances.`],
      ['Une symétrie glissée', r`C’est un antidéplacement : elle conserve les distances.`]],
      r`Une homothétie de rapport 2 multiplie les distances par 2.`),
    qcm('iso-symortho', r`Une symétrie orthogonale d’axe \(D\) est :`, 'Un antidéplacement', [
      ['Un déplacement', r`Elle conserve les distances mais change l’orientation du plan.`],
      ['Une transformation qui n’est pas une isométrie', r`Elle conserve les distances.`],
      [r`Une rotation d’angle \(\pi\)`, r`La rotation d’angle \(\pi\) est la symétrie centrale.`]],
      r`Elle conserve les distances (isométrie) et renverse l’orientation des angles : c’est un antidéplacement.`),
    qcm('iso-fixe', r`Un déplacement du plan a exactement un point invariant. Qu’est-ce que c’est ?`, 'Une rotation différente de l’identité', [
      ['Une translation de vecteur non nul', r`Une telle translation n’a aucun point invariant.`],
      ['Une symétrie orthogonale', r`Elle a une droite de points invariants, et c’est un antidéplacement.`],
      ['L’identité', r`Pour l’identité, tous les points sont invariants.`]],
      r`Les déplacements sont les translations et les rotations ; seule une rotation d’angle non nul a un unique point invariant, son centre.`),
    qcm('iso-rot', r`Quelle est la composée de deux rotations de même centre \(O\) et d’angle \(\dfrac{\pi}{2}\) ?`, r`La symétrie centrale de centre \(O\)`, [
      ['L’identité', r`Les angles s’ajoutent : \(\frac\pi2+\frac\pi2=\pi\), pas 0.`],
      [r`La rotation de centre \(O\) et d’angle \(\dfrac{\pi}{4}\)`, r`On additionne les angles, on ne les divise pas.`],
      ['Une translation', r`Deux rotations de même centre donnent une rotation de ce centre.`]],
      r`La composée est la rotation de centre \(O\) d’angle \(\pi\), c’est-à-dire la symétrie de centre \(O\).`),
    qcm('iso-analy', r`Quelle transformation a pour expression analytique \(\begin{cases}x'=-x+4\\y'=y\end{cases}\) ?`, r`La symétrie orthogonale d’axe la droite d’équation \(x=2\)`, [
      [r`La symétrie de centre \((2\,;0)\)`, r`Une symétrie centrale changerait aussi \(y\) en \(-y\).`],
      [r`La translation de vecteur \((4\,;0)\)`, r`Une translation donnerait \(x'=x+4\), sans changer le signe de \(x\).`],
      [r`La symétrie orthogonale d’axe la droite d’équation \(x=4\)`, r`Les points invariants vérifient \(x=-x+4\), soit \(x=2\).`]],
      r`Les points invariants sont ceux de la droite \(x=2\), et le milieu de \(M\) et \(M'\) a pour abscisse \(\frac{x+(-x+4)}2=2\) : c’est la symétrie d’axe \(x=2\).`),
    qcm('iso-affine', r`Que conserve toujours une application affine ?`, 'Les barycentres, en particulier les milieux', [
      ['Les distances', r`Seules les isométries conservent les distances ; une homothétie de rapport 2 les double.`],
      ['Les angles', r`Une affinité peut déformer un carré en un parallélogramme quelconque.`],
      ['Les aires', r`Une homothétie de rapport 2 multiplie les aires par 4.`]],
      r`Par définition, une application affine conserve le barycentre : l’image du barycentre est le barycentre des images avec les mêmes poids.`),
  ],

  similitudes: [
    qcm('sim-direct', r`Quelle est la nature de la transformation d’écriture complexe \(z'=(1+i)z\) ?`, r`Une similitude directe de centre \(O\), de rapport \(\sqrt2\) et d’angle \(\dfrac{\pi}{4}\)`, [
      [r`Une similitude directe de centre \(O\), de rapport 2 et d’angle \(\dfrac{\pi}{4}\)`, r`Le rapport est \(|1+i|=\sqrt2\), pas 2.`],
      [r`Une similitude directe de centre \(O\), de rapport \(\sqrt2\) et d’angle \(\dfrac{\pi}{2}\)`, r`L’angle est un argument de \(1+i\), c’est-à-dire \(\frac\pi4\).`],
      [r`Une similitude indirecte de rapport \(\sqrt2\)`, r`Il n’y a pas de conjugué \(\bar z\) : la similitude est directe.`]],
      r`\(1+i=\sqrt2\,e^{i\pi/4}\) : rapport \(\sqrt2\), angle \(\frac\pi4\), et \(O\) est invariant.`),
    qcm('sim-centre', r`Quel est le centre de la similitude directe \(z'=2iz+1\) ?`, r`Le point d’affixe \(\dfrac15+\dfrac25i\)`, [
      [r`Le point d’affixe 1`, r`1 est l’affixe de l’image de \(O\), pas celle du point invariant.`],
      [r`Le point d’affixe \(\dfrac13+\dfrac23i\)`, r`En multipliant par le conjugué \(1+2i\), le dénominateur est \(|1-2i|^2=5\).`],
      [r`Le point d’affixe \(-\dfrac15-\dfrac25i\)`, r`Le signe est faux : \(\omega(1-2i)=1\).`]],
      r`Le centre vérifie \(\omega=2i\omega+1\), donc \(\omega(1-2i)=1\) et \(\omega=\dfrac{1}{1-2i}=\dfrac{1+2i}{5}\).`),
    qcm('sim-indir', r`Quelle est la nature de la transformation d’écriture complexe \(z'=2\bar z\) ?`, r`Une similitude indirecte de rapport 2`, [
      [r`Une similitude directe de rapport 2`, r`La présence de \(\bar z\) rend la similitude indirecte.`],
      [r`Une homothétie de rapport 2`, r`Le conjugué ajoute la symétrie d’axe \((Ox)\) : c’est la composée de cette symétrie et de l’homothétie.`],
      [r`Une similitude indirecte de rapport 4`, r`Le rapport est \(|2|=2\).`]],
      r`Une écriture \(z'=a\bar z+b\) avec \(a\neq0\) est celle d’une similitude indirecte de rapport \(|a|\).`),
    qcm('sim-aire', r`Une similitude de rapport 3 transforme un triangle d’aire \(2\ \text{cm}^2\) en un triangle d’aire :`, r`\(18\ \text{cm}^2\)`, [
      [r`\(6\ \text{cm}^2\)`, r`Les longueurs sont multipliées par 3, les aires par \(3^2=9\).`],
      [r`\(2\ \text{cm}^2\)`, r`Seules les isométries conservent les aires.`],
      [r`\(54\ \text{cm}^2\)`, r`Le facteur \(3^3=27\) concerne les volumes, pas les aires.`]],
      r`Une similitude de rapport \(k\) multiplie les aires par \(k^2\) : \(2\times9=18\).`),
    qcm('sim-compo', r`On compose une similitude directe de rapport 2 et d’angle \(\dfrac{\pi}{3}\) avec une similitude directe de rapport 3 et d’angle \(\dfrac{\pi}{6}\). Qu’obtient-on ?`, r`Une similitude directe de rapport 6 et d’angle \(\dfrac{\pi}{2}\)`, [
      [r`Une similitude directe de rapport 5 et d’angle \(\dfrac{\pi}{2}\)`, r`Les rapports se multiplient, ils ne s’additionnent pas.`],
      [r`Une similitude directe de rapport 6 et d’angle \(\dfrac{\pi}{18}\)`, r`Les angles s’additionnent, ils ne se multiplient pas.`],
      [r`Une similitude indirecte de rapport 6`, r`La composée de deux similitudes directes est directe.`]],
      r`Les écritures \(z\mapsto a z+b\) se composent en multipliant les coefficients \(a\) : modules \(2\times3=6\), arguments \(\frac\pi3+\frac\pi6=\frac\pi2\).`),
    qcm('sim-unique', r`\(A\), \(B\), \(A'\), \(B'\) sont quatre points du plan. Quand existe-t-il une unique similitude directe qui transforme \(A\) en \(A'\) et \(B\) en \(B'\) ?`, r`Quand \(A\neq B\) et \(A'\neq B'\)`, [
      ['Toujours', r`Si \(A=B\) et \(A'\neq B'\), aucune similitude ne convient.`],
      [r`Seulement quand \(AB=A'B'\)`, r`Cette condition caractérise un déplacement ; une similitude peut changer les longueurs.`],
      [r`Seulement quand \((AB)\) et \((A'B')\) sont parallèles`, r`L’angle de la similitude peut être quelconque.`]],
      r`On cherche \(z'=az+b\) : \(a=\dfrac{z_{B'}-z_{A'}}{z_B-z_A}\) existe et n’est pas nul exactement quand \(A\neq B\) et \(A'\neq B'\), puis \(b\) est unique.`),
    qcm('sim-points', r`Combien de points invariants a une similitude plane indirecte de rapport \(k\neq1\) ?`, 'Un seul, son centre', [
      ['Aucun', r`Pour \(k\neq1\), la similitude indirecte a toujours un point invariant.`],
      ['Une droite de points', r`Une droite de points invariants correspond à \(k=1\) : une symétrie orthogonale.`],
      ['Une infinité, sans former de droite', r`Une similitude indirecte de rapport \(k\neq1\) n’a qu’un point invariant.`]],
      r`D’après le cours, toute similitude plane indirecte de rapport \(k\neq1\) admet un unique point invariant, appelé son centre.`),
    qcm('sim-ecrire', r`Quelle est l’écriture complexe de la similitude directe de centre le point d’affixe \(i\), de rapport 2 et d’angle \(\dfrac{\pi}{2}\) ?`, r`\(z'=2iz+2+i\)`, [
      [r`\(z'=2iz+i\)`, r`En développant \(2i(z-i)\), il apparaît \(-2i\times i=2\).`],
      [r`\(z'=2iz-2+i\)`, r`\(2i\times(-i)=-2i^2=2\), pas \(-2\).`],
      [r`\(z'=2z+i\)`, r`L’angle \(\frac\pi2\) se traduit par le facteur \(e^{i\pi/2}=i\) : \(a=2i\).`]],
      r`\(z'-i=2e^{i\pi/2}(z-i)=2i(z-i)=2iz+2\), donc \(z'=2iz+2+i\).`),
  ],

  suites: [
    qcm('suite-arith', r`La suite \((u_n)\) vérifie \(u_0=2\) et \(u_{n+1}=u_n+3\). Que vaut \(u_{10}\) ?`, '32', [
      ['30', r`\(10\times3=30\) oublie le premier terme \(u_0=2\).`],
      ['35', r`De \(u_0\) à \(u_{10}\), on ajoute 3 dix fois, pas onze.`],
      [r`\(2\times3^{10}\)`, r`La suite est arithmétique (on ajoute 3), pas géométrique.`]],
      r`\(u_n=u_0+3n\), donc \(u_{10}=2+30=32\).`),
    qcm('suite-somme-geo', r`\((u_n)\) est géométrique de premier terme \(u_0=5\) et de raison 2. Que vaut \(u_0+u_1+u_2+u_3+u_4\) ?`, '155', [
      ['75', r`\(5(2^4-1)\) compte seulement quatre termes ; il y en a cinq.`],
      ['80', r`80 est le dernier terme \(u_4\), pas la somme.`],
      ['160', r`\(5\times2^5=160\) : il manque le \(-1\) de la formule.`]],
      r`\(u_0\dfrac{1-q^5}{1-q}=5\times\dfrac{1-32}{1-2}=5\times31=155\). Vérification : \(5+10+20+40+80=155\).`),
    qcm('suite-lim-geo', r`Quelle est la limite de \(0{,}9^n\) quand \(n\) tend vers \(+\infty\) ?`, '0', [
      [r`\(+\infty\)`, r`Les puissances d’un nombre de \(]0\,;1[\) diminuent.`],
      ['1', r`\(0{,}9^n\) s’éloigne de 1 en diminuant.`],
      ['0,9', r`0,9 est seulement le premier terme \(0{,}9^1\).`]],
      r`Pour \(-1<q<1\), \(q^n\) tend vers 0.`),
    qcm('suite-recur', r`Pour démontrer par récurrence qu’une propriété \(P(n)\) est vraie pour tout entier \(n\ge0\), on montre :`, r`\(P(0)\), puis que \(P(n)\) entraîne \(P(n+1)\) pour tout \(n\ge0\)`, [
      [r`\(P(0)\) et \(P(1)\)`, r`Vérifier deux cas ne dit rien des suivants.`],
      [r`Que \(P(n+1)\) entraîne \(P(n)\)`, r`L’implication va dans le mauvais sens : on avance de \(n\) à \(n+1\).`],
      [r`\(P(0)\), \(P(1)\), \(P(2)\), \(P(3)\), puis on généralise`, r`Quelques exemples ne prouvent pas une propriété pour tout \(n\).`]],
      r`L’initialisation et l’hérédité ensemble donnent \(P(n)\) pour tout \(n\ge0\).`),
    qcm('suite-sens', r`Quel est le sens de variation de la suite définie par \(u_n=\dfrac{1}{n+1}\) ?`, 'Décroissante', [
      ['Croissante', r`Le dénominateur augmente, donc la fraction diminue.`],
      ['Constante', r`\(u_0=1\) et \(u_1=\frac12\) sont différents.`],
      ['Ni croissante ni décroissante', r`\(u_{n+1}-u_n\) garde un signe constant.`]],
      r`\(u_{n+1}-u_n=\dfrac1{n+2}-\dfrac1{n+1}=\dfrac{-1}{(n+1)(n+2)}<0\).`),
    qcm('suite-lim-frac', r`Quelle est la limite de \(u_n=\dfrac{2n+1}{n+3}\) quand \(n\) tend vers \(+\infty\) ?`, '2', [
      [r`\(\dfrac13\)`, r`\(\frac13\) est \(u_0\), pas la limite.`],
      [r`\(+\infty\)`, r`Le numérateur et le dénominateur tendent vers \(+\infty\) à la même vitesse.`],
      ['1', r`On compare les coefficients des termes en \(n\) : 2 et 1.`]],
      r`\(u_n=\dfrac{2+\frac1n}{1+\frac3n}\) tend vers \(\dfrac21=2\).`),
    qcm('suite-gauss', r`Que vaut la somme \(1+2+3+\dots+100\) ?`, '5050', [
      ['10100', r`\(100\times101\) compte chaque terme deux fois : il faut diviser par 2.`],
      ['4950', r`4950 est la somme jusqu’à 99.`],
      ['5000', r`\(\frac{100^2}2\) n’est pas la formule de cette somme.`]],
      r`\(1+2+\dots+n=\dfrac{n(n+1)}2\), donc \(\dfrac{100\times101}2=5050\).`),
    qcm('suite-fixe', r`La suite \((u_n)\) vérifie \(u_{n+1}=0{,}5\,u_n+4\) et converge. Quelle est sa limite ?`, '8', [
      ['4', r`4 est le terme constant de la relation, pas la limite.`],
      ['0', r`Avec la limite 0, on aurait \(0=0{,}5\times0+4\), ce qui est faux.`],
      [r`\(\dfrac83\)`, r`La limite \(\ell\) vérifie \(\ell=0{,}5\ell+4\), soit \(0{,}5\ell=4\).`]],
      r`La limite \(\ell\) vérifie \(\ell=0{,}5\,\ell+4\), donc \(\ell=8\).`),
  ],

  fonctions: [
    qcm('fn-lim-rat', r`Quelle est la limite de \(\dfrac{2x^2-3}{x^2+1}\) quand \(x\) tend vers \(+\infty\) ?`, '2', [
      [r`\(+\infty\)`, r`Numérateur et dénominateur sont du même degré : la limite est finie.`],
      ['-3', r`\(-3\) est la valeur en 0 du numérateur, pas la limite.`],
      ['0', r`Le numérateur ne devient pas négligeable devant le dénominateur.`]],
      r`On factorise par \(x^2\) : \(\dfrac{2-\frac3{x^2}}{1+\frac1{x^2}}\) tend vers \(2\).`),
    qcm('fn-lim-droite', r`Quelle est la limite de \(\dfrac{1}{x-2}\) quand \(x\) tend vers 2 avec \(x>2\) ?`, r`\(+\infty\)`, [
      [r`\(-\infty\)`, r`Pour \(x>2\), le dénominateur \(x-2\) est positif.`],
      ['0', r`Le dénominateur tend vers 0, donc le quotient devient très grand.`],
      [r`\(\dfrac12\)`, r`On ne remplace pas \(x\) par 0 : \(x\) tend vers 2.`]],
      r`\(x-2\) tend vers 0 en restant positif, donc \(\dfrac1{x-2}\) tend vers \(+\infty\).`),
    qcm('fn-der-puiss', r`Quelle est la dérivée de \(f(x)=(3x-1)^4\) ?`, r`\(12(3x-1)^3\)`, [
      [r`\(4(3x-1)^3\)`, r`Il manque la dérivée de \(3x-1\), qui vaut 3.`],
      [r`\(3(3x-1)^4\)`, r`L’exposant diminue de 1 et descend en facteur.`],
      [r`\((3x-1)^3\)`, r`Il manque les facteurs 4 et 3.`]],
      r`\((u^4)'=4u'u^3\) avec \(u=3x-1\), \(u'=3\) : \(f'(x)=12(3x-1)^3\).`),
    qcm('fn-tangente', r`Quelle est l’équation de la tangente à la courbe de \(f(x)=x^2\) au point d’abscisse 3 ?`, r`\(y=6x-9\)`, [
      [r`\(y=6x\)`, r`Cette droite ne passe pas par le point \((3\,;9)\).`],
      [r`\(y=2x+3\)`, r`Le coefficient directeur est \(f'(3)=6\), pas \(f'(x)=2x\) lu comme 2.`],
      [r`\(y=6x+9\)`, r`En \(x=3\), cette droite donne 27 au lieu de 9.`]],
      r`\(y=f'(3)(x-3)+f(3)=6(x-3)+9=6x-9\).`),
    qcm('fn-oblique', r`On pose \(f(x)=2x+1+\dfrac1x\). Quelle droite est asymptote à la courbe de \(f\) en \(+\infty\) ?`, r`La droite d’équation \(y=2x+1\)`, [
      [r`La droite d’équation \(y=2x\)`, r`\(f(x)-2x\) tend vers 1, pas vers 0.`],
      [r`La droite d’équation \(x=0\)`, r`C’est une asymptote verticale, pas en \(+\infty\).`],
      [r`La droite d’équation \(y=1\)`, r`\(f(x)\) tend vers \(+\infty\) : pas d’asymptote horizontale.`]],
      r`\(f(x)-(2x+1)=\frac1x\) tend vers 0 en \(+\infty\).`),
    qcm('fn-tvi', r`\(f\) est continue et strictement croissante sur \([0\,;1]\), avec \(f(0)=-1\) et \(f(1)=2\). Combien l’équation \(f(x)=0\) a-t-elle de solutions dans \([0\,;1]\) ?`, 'Exactement une', [
      ['Aucune', r`0 est compris entre \(-1\) et 2, et \(f\) est continue.`],
      ['Au moins deux', r`\(f\) est strictement croissante : elle ne prend pas deux fois la même valeur.`],
      ['On ne peut pas savoir', r`Le théorème des valeurs intermédiaires et la stricte monotonie suffisent à conclure.`]],
      r`D’après le théorème des valeurs intermédiaires, 0 est atteint ; la stricte croissance garantit l’unicité.`),
    qcm('fn-der-racine', r`Quelle est la dérivée de \(f(x)=\sqrt{x^2+1}\) ?`, r`\(\dfrac{x}{\sqrt{x^2+1}}\)`, [
      [r`\(\dfrac{1}{2\sqrt{x^2+1}}\)`, r`Il manque la dérivée de \(x^2+1\), qui vaut \(2x\).`],
      [r`\(\dfrac{2x}{\sqrt{x^2+1}}\)`, r`Le facteur \(\frac12\) de la dérivée de la racine a été oublié.`],
      [r`\(\dfrac{x}{2\sqrt{x^2+1}}\)`, r`\(\frac12\times2x=x\) : le 2 se simplifie.`]],
      r`\((\sqrt u)'=\dfrac{u'}{2\sqrt u}\) avec \(u'=2x\) : \(f'(x)=\dfrac{2x}{2\sqrt{x^2+1}}=\dfrac{x}{\sqrt{x^2+1}}\).`),
    qcm('fn-branche', r`Quelle est la nature de la branche infinie de la courbe de \(f(x)=x^2\) en \(+\infty\) ?`, r`Une branche parabolique de direction \((y'Oy)\)`, [
      [r`Une asymptote oblique`, r`\(\frac{f(x)}x=x\) tend vers \(+\infty\), pas vers un réel.`],
      [r`Une branche parabolique de direction \((x'Ox)\)`, r`Il faudrait que \(\frac{f(x)}x\) tende vers 0, comme pour \(\sqrt x\).`],
      [r`Une asymptote horizontale`, r`\(f(x)\) tend vers \(+\infty\).`]],
      r`\(f(x)\to+\infty\) et \(\dfrac{f(x)}x=x\to+\infty\) : branche parabolique de direction l’axe des ordonnées.`),
  ],

  explog: [
    qcm('el-ln-exp', r`Que vaut \(\ln\left(e^3\right)\) ?`, '3', [
      [r`\(e^3\)`, r`\(\ln\) et l’exponentielle sont réciproques : \(\ln(e^a)=a\).`],
      [r`\(3e\)`, r`\(\ln(e^3)=3\ln e=3\), car \(\ln e=1\).`],
      [r`\(\dfrac13\)`, r`\(\ln(e^3)=3\), pas son inverse.`]],
      r`Pour tout réel \(a\), \(\ln(e^a)=a\).`),
    qcm('el-eq', r`Quelle est la solution de l’équation \(e^{2x}=5\) ?`, r`\(\dfrac{\ln5}{2}\)`, [
      [r`\(\ln\dfrac52\)`, r`\(\frac{\ln5}2\neq\ln\frac52\) : on divise \(\ln5\) par 2, pas 5.`],
      [r`\(\dfrac52\)`, r`Il faut d’abord appliquer \(\ln\) aux deux membres.`],
      [r`\(2\ln5\)`, r`\(2x=\ln5\) donne \(x=\frac{\ln5}2\) : on divise par 2.`]],
      r`\(e^{2x}=5\iff2x=\ln5\iff x=\dfrac{\ln5}2\).`),
    qcm('el-prop', r`Que vaut \(\ln12-\ln3\) ?`, r`\(\ln4\)`, [
      [r`\(\ln9\)`, r`Une différence de logarithmes est le logarithme d’un quotient, pas d’une différence.`],
      [r`\(\dfrac{\ln12}{\ln3}\)`, r`\(\ln a-\ln b=\ln\frac ab\), pas \(\frac{\ln a}{\ln b}\).`],
      [r`\(\ln36\)`, r`\(\ln36=\ln12+\ln3\), c’est une somme.`]],
      r`\(\ln12-\ln3=\ln\dfrac{12}3=\ln4\).`),
    qcm('el-der', r`Quelle est la dérivée de \(f(x)=\ln\left(x^2+1\right)\) ?`, r`\(\dfrac{2x}{x^2+1}\)`, [
      [r`\(\dfrac{1}{x^2+1}\)`, r`Il manque la dérivée de \(x^2+1\) au numérateur.`],
      [r`\(2x\ln\left(x^2+1\right)\)`, r`\((\ln u)'=\frac{u'}u\), sans logarithme.`],
      [r`\(\dfrac{1}{2x}\)`, r`On divise \(u'\) par \(u\), et non 1 par \(u'\).`]],
      r`\((\ln u)'=\dfrac{u'}u\) avec \(u=x^2+1\), \(u'=2x\).`),
    qcm('el-crois', r`Quelle est la limite de \(\dfrac{\ln x}{x}\) quand \(x\) tend vers \(+\infty\) ?`, '0', [
      [r`\(+\infty\)`, r`\(x\) l’emporte sur \(\ln x\) en \(+\infty\).`],
      ['1', r`Les deux tendent vers \(+\infty\), mais pas au même rythme.`],
      [r`\(-\infty\)`, r`Le quotient est positif pour \(x>1\).`]],
      r`Croissance comparée : \(\lim\limits_{x\to+\infty}\dfrac{\ln x}x=0\).`),
    qcm('el-xex', r`Quelle est la limite de \(xe^x\) quand \(x\) tend vers \(-\infty\) ?`, '0', [
      [r`\(-\infty\)`, r`\(e^x\) tend vers 0 plus vite que \(x\) ne tend vers \(-\infty\).`],
      [r`\(+\infty\)`, r`Le produit est négatif pour \(x<0\).`],
      ['1', r`Il n’y a aucune raison d’obtenir 1 : c’est une croissance comparée.`]],
      r`Croissance comparée : \(\lim\limits_{x\to-\infty}xe^x=0\).`),
    qcm('el-ineq', r`Pour quels réels \(x\) a-t-on \(\ln x<0\) ?`, r`\(0<x<1\)`, [
      [r`\(x<0\)`, r`\(\ln x\) n’est pas défini pour \(x\le0\).`],
      [r`\(x<1\)`, r`Il faut aussi \(x>0\) pour que \(\ln x\) existe.`],
      [r`\(x>1\)`, r`Pour \(x>1\), \(\ln x>0\).`]],
      r`\(\ln\) est strictement croissante sur \(]0\,;+\infty[\) et \(\ln1=0\).`),
    qcm('el-dom', r`Quel est l’ensemble de définition de \(f(x)=\ln(2-x)\) ?`, r`\(]-\infty\,;2[\)`, [
      [r`\(]2\,;+\infty[\)`, r`Pour \(x>2\), \(2-x\) est négatif.`],
      [r`\(]0\,;2[\)`, r`Les réels négatifs conviennent aussi : \(2-x>0\) dès que \(x<2\).`],
      [r`\(\mathbb{R}\)`, r`Il faut \(2-x>0\).`]],
      r`\(\ln(2-x)\) existe si et seulement si \(2-x>0\), c’est-à-dire \(x<2\).`),
  ],

  integrales: [
    qcm('int-x2', r`Que vaut \(\displaystyle\int_0^1x^2\,dx\) ?`, r`\(\dfrac13\)`, [
      [r`\(\dfrac12\)`, r`\(\frac12\) est l’intégrale de \(x\) sur \([0\,;1]\).`],
      ['1', r`1 est la valeur de \(x^2\) en 1, pas l’intégrale.`],
      ['2', r`2 vient de la dérivée \(2x\) ; il faut une primitive.`]],
      r`\(\left[\dfrac{x^3}3\right]_0^1=\dfrac13\).`),
    qcm('int-prim-cos', r`Quelle est une primitive de \(\cos(2x)\) ?`, r`\(\dfrac12\sin(2x)\)`, [
      [r`\(2\sin(2x)\)`, r`La dérivée de \(2\sin2x\) est \(4\cos2x\).`],
      [r`\(\sin(2x)\)`, r`La dérivée de \(\sin2x\) est \(2\cos2x\).`],
      [r`\(-\dfrac12\sin(2x)\)`, r`Une primitive de \(\cos\) est \(\sin\), sans signe moins.`]],
      r`\(\left(\frac12\sin2x\right)'=\frac12\times2\cos2x=\cos2x\).`),
    qcm('int-inv', r`Que vaut \(\displaystyle\int_1^e\dfrac1x\,dx\) ?`, '1', [
      [r`\(e-1\)`, r`C’est l’intégrale de la fonction constante 1 sur \([1\,;e]\).`],
      ['0', r`\(\ln e=1\) et \(\ln1=0\).`],
      [r`\(e\)`, r`On calcule \(\ln e-\ln1\), pas \(e\).`]],
      r`\(\left[\ln x\right]_1^e=\ln e-\ln1=1\).`),
    qcm('int-prim-cond', r`Quelle est la primitive \(F\) de \(f(x)=2x\) sur \(\mathbb{R}\) telle que \(F(1)=3\) ?`, r`\(F(x)=x^2+2\)`, [
      [r`\(F(x)=x^2+3\)`, r`\(F(1)=4\), pas 3.`],
      [r`\(F(x)=x^2\)`, r`\(F(1)=1\), pas 3.`],
      [r`\(F(x)=2x^2+1\)`, r`\(F(1)=3\), mais \(F'(x)=4x\neq2x\).`]],
      r`\(F(x)=x^2+C\) et \(F(1)=1+C=3\), donc \(C=2\).`),
    qcm('int-chasles', r`On sait que \(\displaystyle\int_0^2f(x)\,dx=5\) et \(\displaystyle\int_0^1f(x)\,dx=2\). Que vaut \(\displaystyle\int_1^2f(x)\,dx\) ?`, '3', [
      ['7', r`Chasles : \(\int_0^2=\int_0^1+\int_1^2\), donc on soustrait.`],
      ['2,5', r`On ne divise pas l’intégrale par la longueur de l’intervalle.`],
      ['-3', r`\(5-2=3\), le signe est positif.`]],
      r`Relation de Chasles : \(\int_1^2f=\int_0^2f-\int_0^1f=5-2=3\).`),
    qcm('int-moy', r`Quelle est la valeur moyenne de \(f(x)=x\) sur \([0\,;4]\) ?`, '2', [
      ['8', r`8 est l’intégrale ; il faut la diviser par la longueur 4.`],
      ['4', r`4 est la valeur maximale de \(f\) sur l’intervalle.`],
      ['16', r`\(4^2\) ne correspond à aucune formule ici.`]],
      r`\(\dfrac1{4-0}\displaystyle\int_0^4x\,dx=\dfrac14\times8=2\).`),
    qcm('int-aire', r`Quelle est, en unités d’aire, l’aire du domaine compris entre la courbe de \(x\mapsto x^2\), l’axe des abscisses et les droites \(x=0\) et \(x=3\) ?`, '9', [
      ['27', r`27 est \(3^3\) ; il faut le diviser par 3.`],
      ['3', r`3 est la largeur du domaine.`],
      ['6', r`6 est la dérivée \(2x\) en 3, pas une aire.`]],
      r`\(x^2\ge0\), donc l’aire vaut \(\displaystyle\int_0^3x^2\,dx=\left[\frac{x^3}3\right]_0^3=9\).`),
    qcm('int-ipp', r`Que vaut \(\displaystyle\int_0^1xe^x\,dx\) ? On peut intégrer par parties.`, '1', [
      [r`\(e\)`, r`\(e\) est seulement le terme \(\left[xe^x\right]_0^1\) ; il faut retrancher \(\int_0^1e^x\,dx=e-1\).`],
      [r`\(e-1\)`, r`\(e-1\) est l’intégrale de \(e^x\), pas de \(xe^x\).`],
      [r`\(\dfrac{e}{2}\)`, r`On ne peut pas intégrer \(x\) et \(e^x\) séparément puis multiplier.`]],
      r`Avec \(u=x\), \(v'=e^x\) : \(\left[xe^x\right]_0^1-\displaystyle\int_0^1e^x\,dx=e-(e-1)=1\).`),
  ],

  equadiff: [
    qcm('ed-y3y', r`Quelles sont les solutions sur \(\mathbb{R}\) de l’équation différentielle \(y'=3y\) ?`, r`\(y=Ce^{3x}\), \(C\) réel`, [
      [r`\(y=Ce^{x/3}\), \(C\) réel`, r`La dérivée de \(e^{x/3}\) est \(\frac13e^{x/3}\), pas \(3e^{x/3}\).`],
      [r`\(y=Ce^{-3x}\), \(C\) réel`, r`Ce sont les solutions de \(y'=-3y\).`],
      [r`\(y=3e^x+C\), \(C\) réel`, r`Sa dérivée \(3e^x\) n’est pas \(3y\).`]],
      r`Les solutions de \(y'=ay\) sont les fonctions \(x\mapsto Ce^{ax}\).`),
    qcm('ed-cond', r`Quelle est la solution de \(y'=2y\) qui vérifie \(y(0)=5\) ?`, r`\(y=5e^{2x}\)`, [
      [r`\(y=2e^{5x}\)`, r`Les nombres 2 et 5 sont échangés : \(y(0)=2\).`],
      [r`\(y=e^{2x}+5\)`, r`\(y(0)=6\), et sa dérivée n’est pas \(2y\).`],
      [r`\(y=5e^{x/2}\)`, r`Le coefficient de \(x\) doit être 2.`]],
      r`\(y=Ce^{2x}\) et \(y(0)=C=5\).`),
    qcm('ed-affine', r`Quelles sont les solutions de \(y'+y=2\) ?`, r`\(y=Ce^{-x}+2\), \(C\) réel`, [
      [r`\(y=Ce^{x}+2\), \(C\) réel`, r`\(y'=-y+2\) : le coefficient de l’exponentielle est \(-1\).`],
      [r`\(y=Ce^{-x}-2\), \(C\) réel`, r`La solution constante vérifie \(0+y=2\), donc \(y=2\).`],
      [r`\(y=2e^{-x}\)`, r`Sa dérivée plus elle-même vaut 0, pas 2.`]],
      r`La solution constante est \(y=2\) ; on ajoute les solutions \(Ce^{-x}\) de \(y'+y=0\).`),
    qcm('ed-osc', r`Quelles sont les solutions de \(y''+4y=0\) ?`, r`\(y=A\cos2x+B\sin2x\)`, [
      [r`\(y=A\cos4x+B\sin4x\)`, r`\(\omega^2=4\), donc \(\omega=2\).`],
      [r`\(y=Ae^{2x}+Be^{-2x}\)`, r`Ce sont les solutions de \(y''-4y=0\).`],
      [r`\(y=A\cos2x\)`, r`Il manque les solutions en \(\sin2x\) : il faut deux constantes.`]],
      r`L’équation caractéristique \(r^2+4=0\) a pour racines \(\pm2i\).`),
    qcm('ed-reelles', r`Quelles sont les solutions de \(y''-3y'+2y=0\) ?`, r`\(y=Ae^{x}+Be^{2x}\)`, [
      [r`\(y=Ae^{-x}+Be^{-2x}\)`, r`Les racines de \(r^2-3r+2\) sont 1 et 2, positives.`],
      [r`\(y=(Ax+B)e^{x}\)`, r`Cette forme correspond à une racine double ; ici il y a deux racines distinctes.`],
      [r`\(y=A\cos x+B\sin2x\)`, r`Les racines sont réelles : pas de cosinus ni de sinus.`]],
      r`\(r^2-3r+2=(r-1)(r-2)\) : deux racines réelles 1 et 2.`),
    qcm('ed-double', r`Quelles sont les solutions de \(y''+2y'+y=0\) ?`, r`\(y=(Ax+B)e^{-x}\)`, [
      [r`\(y=Ae^{-x}+Be^{-x}\)`, r`Cela revient à une seule constante \((A+B)e^{-x}\) : il manque \(xe^{-x}\).`],
      [r`\(y=(Ax+B)e^{x}\)`, r`La racine double est \(-1\), pas 1.`],
      [r`\(y=A\cos x+B\sin x\)`, r`La racine est réelle : pas d’oscillation.`]],
      r`\(r^2+2r+1=(r+1)^2\) : racine double \(-1\).`),
    qcm('ed-complexes', r`Quelles sont les solutions de \(y''+2y'+5y=0\) ?`, r`\(y=e^{-x}\left(A\cos2x+B\sin2x\right)\)`, [
      [r`\(y=e^{x}\left(A\cos2x+B\sin2x\right)\)`, r`La partie réelle des racines est \(-1\).`],
      [r`\(y=e^{-x}\left(A\cos x+B\sin x\right)\)`, r`La partie imaginaire des racines est 2.`],
      [r`\(y=Ae^{-x}+Be^{2x}\)`, r`Les racines ne sont pas réelles : \(\Delta=4-20<0\).`]],
      r`\(r^2+2r+5=0\) : \(\Delta=-16\), racines \(-1\pm2i\).`),
  ],

  statistiques: [
    qcm('st-moy', r`Une série prend la valeur 10 deux fois, la valeur 12 cinq fois et la valeur 15 trois fois. Quelle est sa moyenne ?`, '12,5', [
      ['12,33', r`C’est la moyenne des trois valeurs sans tenir compte des effectifs.`],
      ['12', r`12 est la valeur la plus fréquente (le mode), pas la moyenne.`],
      ['41,67', r`On divise par l’effectif total 10, pas par le nombre de valeurs 3.`]],
      r`\(\overline{x}=\dfrac{2\times10+5\times12+3\times15}{10}=\dfrac{125}{10}=12{,}5\).`),
    qcm('st-var', r`Quelle est la variance de la série 1 ; 3 ; 5 ?`, r`\(\dfrac83\)`, [
      ['8', r`8 est la somme des carrés des écarts ; il faut la diviser par l’effectif 3.`],
      ['3', r`3 est la moyenne.`],
      [r`\(\sqrt{\dfrac83}\)`, r`C’est l’écart-type, la racine carrée de la variance.`]],
      r`\(\overline{x}=3\) ; \(V=\dfrac{(1-3)^2+(3-3)^2+(5-3)^2}3=\dfrac83\).`),
    qcm('st-med', r`Quelle est la médiane de la série 3 ; 7 ; 8 ; 12 ; 20 ; 25 ?`, '10', [
      ['8', r`Avec six valeurs, la médiane est entre la troisième et la quatrième.`],
      ['12', r`Avec six valeurs, on prend la moyenne de 8 et 12.`],
      ['12,5', r`12,5 est la moyenne de la série, pas sa médiane.`]],
      r`Les valeurs sont rangées et l’effectif est pair : médiane \(=\dfrac{8+12}2=10\).`),
    qcm('st-pointmoy', r`Par quel point passe toujours la droite de régression de \(y\) en \(x\) ?`, r`Le point moyen \(G(\overline{x}\,;\overline{y})\)`, [
      [r`L’origine du repère`, r`Rien n’oblige la droite à passer par \(O\).`],
      [r`Le premier point du nuage`, r`La droite ne passe en général par aucun point du nuage.`],
      [r`Le point du nuage d’ordonnée la plus grande`, r`Ce point n’a pas de rôle particulier.`]],
      r`L’ordonnée à l’origine vaut \(b=\overline{y}-a\overline{x}\), donc \(\overline{y}=a\overline{x}+b\) : \(G\) est sur la droite.`),
    qcm('st-r', r`Le coefficient de corrélation linéaire d’une série double vaut \(r=-0{,}98\). Que peut-on dire ?`, r`La corrélation linéaire est forte, et \(y\) diminue quand \(x\) augmente`, [
      ['La corrélation linéaire est faible', r`\(|r|=0{,}98\) est proche de 1 : elle est forte.`],
      [r`La corrélation est forte et \(y\) augmente avec \(x\)`, r`\(r\) est négatif : les variations sont de sens contraires.`],
      [r`Il n’y a aucun lien entre \(x\) et \(y\)`, r`Une valeur de \(r\) proche de \(\pm1\) traduit au contraire un lien linéaire fort.`]],
      r`\(|r|\) proche de 1 indique une forte corrélation linéaire ; le signe négatif indique que \(y\) diminue quand \(x\) augmente.`),
    qcm('st-droite', r`Pour une série double, on a \(\overline{x}=3\), \(\overline{y}=10\), \(V(x)=2\) et une covariance de \(x\) et \(y\) égale à 6. Quelle est la droite de régression de \(y\) en \(x\) ?`, r`\(y=3x+1\)`, [
      [r`\(y=3x+10\)`, r`L’ordonnée à l’origine vaut \(\overline{y}-a\overline{x}=10-9\), pas \(\overline{y}\).`],
      [r`\(y=\dfrac13x+9\)`, r`La fraction est renversée : \(a=\dfrac{\text{covariance}}{V(x)}\).`],
      [r`\(y=6x-8\)`, r`On divise la covariance par \(V(x)=2\).`]],
      r`\(a=\dfrac{6}{2}=3\) et \(b=\overline{y}-a\overline{x}=10-3\times3=1\).`),
  ],
};

// chapter id -> topic (T12 C and T12 D share the chapters of one book)
export const QCM_CHAPTERS = {
  't12c-01': 'arithmetique', 't12c-02': 'probabilites', 't12c-03': 'systemes', 't12c-04': 'complexes', 't12c-05': 'barycentres',
  't12c-06': 'isometries', 't12c-07': 'similitudes', 't12c-08': 'suites', 't12c-09': 'fonctions', 't12c-10': 'explog',
  't12c-11': 'integrales', 't12c-12': 'equadiff',
  't12d-01': 'probabilites', 't12d-02': 'systemes', 't12d-03': 'complexes', 't12d-04': 'similitudes', 't12d-05': 'suites',
  't12d-06': 'fonctions', 't12d-07': 'explog', 't12d-08': 'statistiques', 't12d-09': 'integrales',
};

export const qcmOf = (chapter) => MADA_QCM[QCM_CHAPTERS[chapter]] || [];
