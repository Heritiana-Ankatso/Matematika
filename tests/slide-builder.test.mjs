import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
test('portable lab modules preserve combined default, named and namespace imports',()=>{
 const code=String.raw`
import ast, posixpath, re, subprocess
from pathlib import Path
p=Path('scripts/export-slides.py'); tree=ast.parse(p.read_text())
ns={'posixpath':posixpath,'re':re}
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='lab_module'],type_ignores=[]),str(p),'exec'),ns)
source='''import main, {value as renamed, other} from "./dep.js";
import defaultAgain, * as namespace from "./dep.js";
export const answer = [main(), renamed, other, defaultAgain(), namespace.value];'''
module=ns['lab_module']('lab/test.js',source)
script='''const modules={"lab/dep.js":{default:()=>7,value:11,other:13}};
function __r(k){return modules[k]}
function __d(k,f){const e={};f(e,__r);modules[k]=e}
'''+module+'''if(JSON.stringify(__r("lab/test.js").answer)!=="[7,11,13,7,11]")throw Error("bindings changed");'''
subprocess.run(['node','-e',script],check=True)
`;
 const result=spawnSync('python3',['-I','-c',code],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
});
test('slide extraction preserves Python modulo and authored widgets are not duplicated',()=>{
 const code=String.raw`
import ast,re
from pathlib import Path
p=Path('scripts/build-slides.py');tree=ast.parse(p.read_text())
functions=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ('strip_comments','add_widgets','unit_runs')]
ns={'re':re,'sys':__import__('sys'),'LESSON_COURSES':('terminale',),'END':'<end>','WTEXT':{'quad':(['q','q'],['q','q'])},'WIDGETS':{'test':[(r'Three forms',{'type':'quad'})],
 'terminale-99':[(r'^Une unité$',{'type':'quad'}),(r'^Absente$',{'type':'quad','n':2}),(r'^Double',{'type':'quad','n':3})]}}
exec(compile(ast.Module(body=functions,type_ignores=[]),str(p),'exec'),ns)
s=r'''Before % TeX comment
\begin{lstlisting}[language=Python]
def f(a,b):
    return a % b == 0
\end{lstlisting}
After \% literal % comment
'''
out=ns['strip_comments'](s)
assert 'a % b == 0' in out and 'TeX comment' not in out and '\\% literal' in out
slides=[{'k':'concept','t':['Trois formes','Three forms']},{'k':'widget','w':{'type':'quad'}}]
assert len(ns['add_widgets']('test',slides))==2
# a deck built from a lesson is strict: the French title must name exactly one unit, the canvas follows that unit's last slide
lesson=[{'k':'concept','t':['Une unité','A unit']},{'k':'method','t':['Une unité','A unit']},{'k':'concept','t':['Double A','x']},{'k':'concept','t':['Double B','y']}]
problems=[]
out=ns['add_widgets']('terminale-99',[dict(x) for x in lesson],problems)
assert [x['k'] for x in out]==['concept','method','widget','concept','concept'],out
assert len(problems)==2 and 'names 0 units' in problems[0] and 'names 2 units' in problems[1],problems
`;
 const result=spawnSync('python3',['-I','-c',code],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
});
test('slide decks carry no TeX layout residue: tables become HTML tables and centring wrappers are dropped',async()=>{
 const {readFile,readdir}=await import('node:fs/promises');
 const dir=new URL('../dist/slides/data/',import.meta.url),found=[];
 for(const name of (await readdir(dir)).filter(f=>f.endsWith('.json')&&f!=='index.json')){
  const deck=JSON.parse(await readFile(new URL(name,dir),'utf8'));
  for(const [i,s] of deck.slides.entries())for(const key of ['t','b','a','h'])for(const text of [].concat(s[key]||[])){
   if(typeof text!=='string'||s.k==='code')continue;
   const prose=text.replace(/\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g,'').replace(/<table class="sg">[\s\S]*?<\/table>/g,'');
   if(/tabular|\bcenter\b|\\hline|&amp;|@@/.test(prose))found.push(`${name} slide ${i} ${key}`);
  }
 }
 assert.deepEqual(found,[]);
});
