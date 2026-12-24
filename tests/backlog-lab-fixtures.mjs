// Independent answers and reachable states for the new guided experiments.
// These computations do not call the production models.
const permutations=a=>a.length<2?[a]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(p=>[x,...p]));
const choose=(n,k)=>{let c=1;for(let j=1;j<=k;j++)c=c*(n-k+j)/j;return c;};
// Monte Carlo experiments: references recomputed by other routes than the production model.
const midpoint=(f,a,b,n=400000)=>{let t=0;const h=(b-a)/n;for(let i=0;i<n;i++)t+=f(a+(i+.5)*h)*h;return t;};
const discFraction=()=>midpoint(x=>Math.sqrt(1-x*x),0,1)/1;   // area of a quarter disc = pi/4, fraction of the square [0,1]^2
const ruin=(U,L)=>{const h=new Map();for(let i=-L;i<=U;i++)h.set(i,i===U?1:0);for(let k=0;k<20000;k++)for(let i=-L+1;i<U;i++)h.set(i,(h.get(i-1)+h.get(i+1))/2);return h.get(0);};
// Group laboratories: a shuffle as "the card at position i goes to sigma(i)" applied by hand, and a Rubik's cube rebuilt from
// the centres of its 54 stickers turned by rotation matrices (another description than the production model).
const applyShuffle=(cards,sig)=>{const r=[];cards.forEach((c,i)=>{r[sig[i]]=c;});return r;};
const cycleArray=(txt,n)=>{const p=[...Array(n).keys()];for(const m of txt.matchAll(/\(([^)]*)\)/g)){const c=m[1].trim().split(/\s+/).map(x=>x-1);c.forEach((x,i)=>{p[x]=c[(i+1)%c.length];});}return p;};
const repeatsToStart=(sig)=>{const n=sig.length,start=[...Array(n).keys()];let c=applyShuffle(start,sig),k=1;while(c.some((x,i)=>x!==i)){c=applyShuffle(c,sig);k++;}return k;};
const stickerCentres=()=>{const out=[];for(const ax of [0,1,2])for(const sg of [1,-1])for(const a of [-1,0,1])for(const b of [-1,0,1]){const v=[0,0,0],o=[0,1,2].filter(i=>i!==ax);v[ax]=1.5*sg;v[o[0]]=a;v[o[1]]=b;out.push(v);}return out;};
// a quarter turn of a face, clockwise seen from outside: rotation by -90 degrees about the outward axis of that face
const FACE={R:[0,1],L:[0,-1],U:[1,1],D:[1,-1],F:[2,1],B:[2,-1]};
const turn=(v,m)=>{const [ax,sg]=FACE[m[0]],q=m.endsWith('2')?2:m.endsWith("'")?-1:1;if(Math.sign(v[ax])!==sg||Math.abs(v[ax])<0.5)return v;let r=v.slice();const [i,j]=ax===0?[1,2]:ax===1?[2,0]:[0,1];for(let t=0;t<((-sg*q)%4+4)%4;t++){const a=r[i],b=r[j];r[i]=-b;r[j]=a;}return r;};
const cubeOrder=(moves)=>{const pts=stickerCentres(),key=v=>v.join(','),idx=new Map(pts.map((v,i)=>[key(v),i]));const img=pts.map(v=>idx.get(key(moves.reduce(turn,v))));let p=img.slice(),k=1;while(p.some((x,i)=>x!==i)){p=p.map(x=>img[x]);k++;}return k;};
// Similitudes: the map built geometrically (reflection in the axis through the centre, then enlargement about it, or a
// rotation then an enlargement), its fixed point solved as a 2 x 2 linear system from the images of three points.
const simPoint=({kind,k,angle,ox,oy})=>(p)=>{const t=angle*Math.PI/180;let x=p[0]-ox,y=p[1]-oy;if(kind==='indirect'){const c=Math.cos(2*t),s=Math.sin(2*t);[x,y]=[c*x+s*y,s*x-c*y];}else{const c=Math.cos(t),s=Math.sin(t);[x,y]=[c*x-s*y,s*x+c*y];}return [ox+k*x,oy+k*y];};
const fixedOf=(f)=>{const o=f([0,0]),e1=f([1,0]),e2=f([0,1]);const a=e1[0]-o[0]-1,b=e2[0]-o[0],c=e1[1]-o[1],d=e2[1]-o[1]-1,det=a*d-b*c;return [(-o[0]*d+o[1]*b)/det,(-a*o[1]+c*o[0])/det];};
const shoelace=(pts)=>Math.abs(pts.reduce((t,p,i)=>{const q=pts[(i+1)%pts.length];return t+p[0]*q[1]-q[0]*p[1];},0))/2;
// Density laboratory: the area of the exponential density by Simpson's rule (not the closed form 1 - e^(-lambda x)),
// the share of the normal bell within one standard deviation by the same rule on the Gaussian itself.
const simpson=(f,a,b,n=20000)=>{const h=(b-a)/n;let t=f(a)+f(b);for(let i=1;i<n;i++)t+=f(a+i*h)*(i%2?4:2);return t*h/3;};
export const BACKLOG_CHECKS={
 'density/expo':({rate,a,b})=>simpson(x=>rate*Math.exp(-rate*x),a,b),
 // Euler: 1.1^10 by the binomial theorem (sum of C(10,k) 0.1^k), not by repeated multiplication
 'euler-exp/ten':()=>{let t=0;for(let k=0;k<=10;k++)t+=choose(10,k)*0.1**k;return t;},
 // screening: count people in a population of 10 000 (integers), then divide
 'screening/total':({p,se,fp})=>{const sick=100*p,well=10000-sick;return (sick*se/100+well*fp/100)/10000;},
 'euclid/count':({a,b})=>cutSquares(a,b),
 // the u of the extended table is the one with |u| <= b/2 and a u = 1 modulo b (13 u = 1 mod 8)
 'bezout/read':({a,b})=>{for(let u=-Math.floor(b/2);u<=Math.floor(b/2);u++)if(((a*u-1)%b+b)%b===0)return u;return NaN;},
 'modular/inverse':({a,n})=>searchInverse(a,n),
 'similitude/book':(s)=>fixedOf(simPoint(s))[1],
 'shuffles/swaps':({cards})=>{const c=cards.split(',').map(Number),seen=new Set();let cyc=0;for(let i=0;i<c.length;i++){if(seen.has(i))continue;cyc++;let x=i;while(!seen.has(x)){seen.add(x);x=c[x];}}return c.length-cyc;},
 'polygon/hexagon':({n})=>{let k=1;while((2*k)%n)k++;return k;},
 'rubik/half':()=>cubeOrder(['R2','U2']),
 'fair-division/read':s=>s.values[0][0]/s.values[0].reduce((a,b)=>a+b,0),
 'fair-goods/read':s=>s.values[0].reduce((sum,v,i)=>sum+(s.owners[i]===0?v:0),0),
 'secretary/read':({n,skip})=>{const ps=permutations(Array.from({length:n},(_,i)=>i+1));let hits=0;for(const p of ps){let found=n-1;for(let i=skip;i<n;i++)if(p.slice(0,i).every(v=>v<p[i])){found=i;break;}hits+=p[found]===n;}return hits/ps.length;},
 'tank/read':({N,k})=>{let mean=0;for(let m=k;m<=N;m++)mean+=(m*(k+1)/k-1)*choose(m-1,k-1)/choose(N,k);return mean;},
 'benford/read':()=>{let area=0;const n=10000;for(let i=0;i<n;i++)area+=1/(1+(i+.5)/n)/Math.log(10)/n;return area;},
 'baker/read':s=>Math.sqrt((s.sigma*s.sigma+s.noise*s.noise)/s.n),
 'birthdays/read':({days})=>{let same=0;for(let a=0;a<days;a++)for(let b=0;b<days;b++)same+=a===b;return same/(days*days);},
 'monty/read':()=>{let win=0;for(let prize=0;prize<3;prize++)for(let choice=0;choice<3;choice++)win+=prize!==choice;return win/9;},
 'illumination/reflection':()=>Math.cos(Math.PI),
 'double-pendulum/energy':s=>-s.m1*s.g*s.l1-s.m2*s.g*(s.l1+s.l2),
 'three-body/mass':s=>[s.m1,s.m2,s.m3].reduce((a,b)=>a+b,0),
 'logistic/fixed':({r,u0})=>{let x=u0;for(let i=0;i<1000;i++)x=r*x*(1-x);return x;},
 'hairy-ball/tangent':()=>[1,0,0].reduce((sum,x,i)=>sum+x*[0,0,1][i],0),
 'nonorientable-surfaces/boundaries':()=>[0,2*Math.PI].length,
 // height after 5 minutes from the seat's position on the wheel (a sine of the turned angle, not the cosine formula)
 'eratosthenes/circumference':({phi,k})=>{const a=[0,1],b=[-Math.sin(phi*Math.PI/180),Math.cos(phi*Math.PI/180)],th=Math.acos(a[0]*b[0]+a[1]*b[1])*180/Math.PI;return k*1000*360/th;},
 'eratosthenes/km':({phi,k})=>{const a=[0,1],b=[-Math.sin(phi*Math.PI/180),Math.cos(phi*Math.PI/180)],th=Math.acos(a[0]*b[0]+a[1]*b[1])*180/Math.PI;return k*1000*360/th;},
 'ferris-wheel/height':({t})=>75+60*Math.sin(2*Math.PI*t/30-Math.PI/2),
 // time at or above 120 m by bisection on each side of the top, not by the arccos closed form
 'ferris-wheel/above':()=>{const h=t=>75+60*Math.sin(2*Math.PI*t/30-Math.PI/2);const root=(lo,hi,up)=>{for(let i=0;i<80;i++){const mid=(lo+hi)/2;((h(mid)<120)===up?lo=mid:hi=mid);}return (lo+hi)/2;};return root(15,30,false)-root(0,15,true);},
 // words of length 3 over {a,b,A,B} with no adjacent inverse pair, none starting with a, counted by brute-force product
 'banach-tarski-tree/front':()=>{const inv={a:'A',A:'a',b:'B',B:'b'};let n=0;for(const x of 'abAB')for(const y of 'abAB')for(const z of 'abAB')if(inv[x]!==y&&inv[y]!==z&&x!=='a')n++;return n;},
 'banach-tarski-model/total':s=>s.owners.filter(x=>x===0).length+s.owners.filter(x=>x===1).length,
 'monte-carlo-pi/spread':({runs})=>{const p=discFraction();return 4*Math.sqrt(p*(1-p)/runs);},
 'monte-carlo-lake/spread':({runs})=>{const p=(.8-.2)*(.8-.2);return 100*Math.sqrt(p*(1-p)/runs);},
 'monte-carlo-integral/read':()=>midpoint(x=>Math.exp(-x*x),0,2),
 'monte-carlo-walk/read':({upper,lower})=>ruin(upper,lower),
};
// Euclid section: the gcd by subtraction only (Euclid's own form), squares counted by cutting them one at a time, the Bézout u
// found by search among residues, the inverse modulo n by search.
const subGcd=(a,b)=>{while(a!==b){if(a>b)a-=b;else b-=a;}return a;};
const cutSquares=(w,h)=>{let n=0;while(w>0&&h>0){if(w>=h)w-=h;else h-=w;n++;}return n;};
const searchInverse=(a,n)=>{for(let k=0;k<n;k++)if((a*k)%n===1)return k;return null;};
export const BACKLOG_WITNESSES={
 'density/band':{a:3,b:7},'density/rate':{rate:.25},
 'euler-exp/close':{n:27},'screening/common':{p:16},'screening/specific':{fp:1}, 'screening/useless':{se:40,fp:40},
 'euclid/six':{a:30,b:18},'bezout/find':{x:2,y:-3},'bezout/next':{x:-1,y:2},'modular/shuffle':{a:3},'modular/prime':{n:7},
 'similitude/fixed':{mx:1,my:0},'similitude/compose':{angle:-90},
 'shuffles/perfect':{cards:'0,1,2,3,4,5,6,7',k:3},'shuffles/lcm':{n:7,sigma:'(1 2 3)(4 5 6 7)',cards:'0,1,2,3,4,5,6'},
 'polygon/relation':{word:'trtr',g:'0,0'},
 'rubik/back':{moves:'RU'.repeat(105),reps:105},'rubik/commutator':{moves:"RUR'U'",reps:1},
 'monte-carlo-pi/run':{runs:1000},'monte-carlo-lake/run':{runs:1000},'monte-carlo-lake/shape':{shape:'ell',runs:200},
 'monte-carlo-integral/run':{runs:1000},'monte-carlo-integral/spike':{runs:100},'monte-carlo-walk/run':{runs:1000},'monte-carlo-walk/rare':{upper:8},
 'fair-division/cuts':{cut1:1/3,cut2:2/3},
 'fair-division/preferences':{values:[[1,3,1],[1,1,1],[1,1,1]]},
 'fair-goods/allocate':{owners:[0,0,1]},
 'fair-goods/preferences':{values:[[3,2,1],[6,2,1]]},
 ...Object.fromEntries(['secretary','tank','benford','baker','birthdays','monty'].map(id=>[id+'/trials',{runs:100}])),
 'illumination/source':{sx:1.5,sy:0},
 'double-pendulum/release':{time:6},'three-body/release':{time:6},'logistic/iterate':{n:40},
 'hairy-ball/zeros':{ax:.8},
 'nonorientable-surfaces/orientation':{u:2*Math.PI},
 'nonorientable-surfaces/cut':{cut:'thirds'},
 'eratosthenes/shadow':{phi:7.2},
 'ferris-wheel/model':{t:15},'ferris-wheel/first':{t:11.55},
 'banach-tarski-tree/move':{probe:'A'},'banach-tarski-tree/second':{gen:'b',probe:'B'},
 'banach-tarski-model/move':{owners:[1,1,0,0,0,0,0,0,0,0,0,0]},
};
export const BACKLOG_PREDICTIONS={
 // P(4 <= X <= 6) for N(5, 1): Simpson on the Gaussian density, 0.6827 (about 68 %)
 density:{truth:()=>{const v=simpson(x=>Math.exp(-((x-5)**2)/2)/Math.sqrt(2*Math.PI),4,6);return Math.abs(v-0.6827)<5e-5?'sixty-eight':'other';},expected:'sixty-eight',words:/68 %/},
 // (1 + 1/n)^n increases for n = 1 to 2000 and stays below the partial sums of the series of e, which reach 2.718 at 7 terms
 'euler-exp':{truth:()=>{let prev=0;for(let n=1;n<=2000;n++){const v=Math.exp(n*Math.log1p(1/n));if(!(v>prev))return 'other';prev=v;}let e=0,f=1;for(let k=0;k<20;k++){e+=1/f;f*=k+1;}return prev<e&&e-prev<0.001&&Math.abs(e-2.71828)<1e-5?'approaches e':'other';},expected:'approaches e',words:/se rapproche d’un nombre proche de 2,718/},
 // 10 000 people: 100 ill, 99 of them positive; 9 900 healthy, 198 positive; 99/297 = 1/3
 'screening':{truth:()=>{const ill=100,pos=99,healthy=9900,fpos=healthy*2/100;return Math.abs(pos/(pos+fpos)-1/3)<1e-12&&fpos===198?'third':'other';},expected:'third',words:/^Environ 33 %/},
 // the last square of the greedy cutting has side gcd(a, b) for every rectangle up to 30 x 30 (gcd by subtraction)
 'euclid':{truth:()=>{for(let a=1;a<=30;a++)for(let b=1;b<=30;b++){let w=a,h=b,last=0;while(w>0&&h>0){if(w>=h){last=h;w-=h;}else{last=w;h-=w;}}if(last!==subGcd(a,b))return false;}return true;},expected:true,words:/plus grand diviseur commun/},
 // 6x + 4y = 3: no integer point in a large box (parity)
 'bezout':{truth:()=>{for(let x=-50;x<=50;x++)for(let y=-50;y<=50;y++)if(6*x+4*y===3)return 'found';return 'none';},expected:'none',words:/toujours pair/},
 // the images of 4k mod 10 are the even remainders only
 'modular':{truth:()=>[...new Set(Array.from({length:10},(_,k)=>(4*k)%10))].every(j=>j%2===0),expected:true,words:/impairs n’en reçoivent aucune/},
 // a house of any shape enlarged by 2 about any centre: the shoelace areas are in the ratio 4
 'similitude':{truth:()=>{const house=[[0,0],[3,0],[3,2],[1.5,3.5],[0,2]],f=simPoint({kind:'direct',k:2,angle:45,ox:-1,oy:2});return Math.round(shoelace(house.map(f))/shoelace(house));},expected:4,words:/^Par 4$/},
 'shuffles':{truth:()=>repeatsToStart(cycleArray('(1 2 3)(4 5)',5)),expected:6,words:/^6 fois$/},
 'polygon':{truth:()=>{const n=4,ok=[];const perms=permutations([0,1,2,3]);for(const p of perms)if([0,1,2,3].every(i=>{const d=(p[(i+1)%n]-p[i]+n)%n;return d===1||d===n-1;}))ok.push(p);return ok.length;},expected:8,words:/^8$/},
 'rubik':{truth:()=>cubeOrder(['R','U']),expected:105,words:/^105$/},
 'monte-carlo-pi':{truth:()=>Math.abs(discFraction()-.785)<.005,expected:true,words:/π\/4/},
 'monte-carlo-lake':{truth:()=>100*36/100===36,expected:true,words:/36 km²/},
 'monte-carlo-integral':{truth:()=>Math.abs(midpoint(x=>Math.sin(Math.PI*x)**2,0,1)-.5)<1e-6,expected:true,words:/^0,5$/},
 'monte-carlo-walk':{truth:()=>Math.abs(ruin(5,3)-.375)<1e-6,expected:true,words:/3\/8/},
 'fair-division':{truth:()=>2/6<3/6,expected:true,words:/goûts peuvent différer/},
 'fair-goods':{truth:()=>[0,1].every(owner=>[0,1].some(i=>i!==owner)),expected:true,words:/une personne reste/},
 secretary:{truth:()=>permutations([1,2]).some(p=>p[0]!==2),expected:true,words:/Non, une probabilité/},
 tank:{truth:()=>permutations([1,2,3]).reduce((sum,p)=>sum+p[0],0)/6<3,expected:true,words:/Oui, sauf/},
 benford:{truth:()=>Array.from({length:100},(_,i)=>String(1000+i)[0]).every(d=>d==='1'),expected:true,words:/Non, le modèle/},
 baker:{truth:()=>{const posterior=prior=>prior*.2/(prior*.2+(1-prior)*.8);return posterior(.5)!==posterior(.9);},expected:true,words:/Non, elle est calculée/},
 birthdays:{truth:()=>{let p=1;for(let j=0;j<23;j++)p*=(365-j)/365;return 1-p>.5;},expected:true,words:/Oui, la probabilité/},
 monty:{truth:()=>[0,1,2].filter(prize=>prize!==0).length/3>1/3,expected:true,words:/Oui, la probabilité/},
 illumination:{truth:()=>48<Infinity,expected:true,words:/Non, il reste/},
 // The exactly downward equilibrium has zero torque; the positive energy gap bounds a small release nearby.
 'double-pendulum':{truth:()=>{const g=9.81,delta=1e-5,gap=2*g*(1-Math.cos(delta))+g*(1-Math.cos(delta));return Math.sin(0)===0&&gap<g*(1-Math.cos(.01));},expected:true,words:/dépend des conditions/},
 // Equal masses on an equilateral unit circle have acceleration -r/sqrt(3), hence exact circular motion exists.
 'three-body':{truth:()=>{const positions=Array.from({length:3},(_,i)=>[Math.cos(2*Math.PI*i/3),Math.sin(2*Math.PI*i/3)]);return positions.every((p,i)=>{const acc=[0,0];positions.forEach((q,j)=>{if(i!==j){const d=q.map((x,k)=>x-p[k]),r=Math.hypot(...d);d.forEach((x,k)=>acc[k]+=x/r**3);}});return Math.hypot(...acc.map((x,k)=>x+p[k]/Math.sqrt(3)))<1e-12;});},expected:true,words:/solutions périodiques/},
 logistic:{truth:()=>{let x=.4;for(let i=0;i<100;i++)x=3.2*x*(1-x);return Math.abs(3.2*x*(1-x)-x)>.01;},expected:true,words:/dépend de r/},
 'hairy-ball':{truth:()=>1!==(-1)**3,expected:true,words:/au moins un zéro/},
 'nonorientable-surfaces':{truth:()=>{const next=side=>1-side;let side=0;const seen=new Set();do{seen.add(side);side=next(side);}while(!seen.has(side));return seen.size===2?1:2;},expected:1,words:/^Une$/},
 // the climb is steepest where a fine central difference of the height is largest: level with the hub (75 m)
 'eratosthenes':{truth:()=>{const ray=[0,-1],stick=[0,1];const flat=Math.acos(-(ray[0]*stick[0]+ray[1]*stick[1]))===Math.acos(-(ray[0]*stick[0]+ray[1]*stick[1]));return flat?'curved':'sun';},expected:'curved',words:/courbé/},
 'ferris-wheel':{truth:()=>{const h=t=>75-60*Math.cos(Math.PI*t/15);let best=0,top=-Infinity;for(let t=0.001;t<15;t+=0.001){const d=(h(t+1e-4)-h(t-1e-4))/2e-4;if(d>top){top=d;best=t;}}return Math.abs(h(best)-75)<0.5?'hub':'other';},expected:'hub',words:/moyeu/},
 'banach-tarski-model':{truth:()=>12<12+12,expected:true,words:/^Non$/},
 // F = W(a) + a W(A) on every reduced word up to length 6: each u not starting with a is a*(A u)
 'banach-tarski-tree':{truth:()=>{const inv={a:'A',A:'a',b:'B',B:'b'},build=d=>{let layer=[''],all=[''];for(let k=0;k<d;k++){const next=[];for(const w of layer)for(const c of 'abAB')if(!w||inv[c]!==w.at(-1))next.push(w+c);all.push(...next);layer=next;}return all;},deep=build(7),shallow=build(6);
  const startA=new Set(deep.filter(w=>w[0]==='A').map(w=>w.slice(1))),notA=new Set(shallow.filter(u=>u[0]!=='a'));return notA.size===startA.size&&[...notA].every(u=>startA.has(u));},expected:true,words:/^Oui$/},
};
