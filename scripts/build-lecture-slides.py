"""Build lecture editions as actual 16:9 Beamer (theme content/tex/core/beamer/beamerthememx.sty, look from content/tex/core/mx-brand.sty) documents, never browser printouts.

The HTML decks retain manipulable figures. Lecture editions retain definitions, proofs, methods,
questions and worked answers. Interactive-only scenes are deliberately omitted. Long material is
split at paragraph/list boundaries, rather than shrunk to illegibility. Figures are vector imports.
"""
import argparse, concurrent.futures, hashlib, html, json, re, shutil, subprocess, sys, zipfile
from pathlib import Path
from lxml import html as dom
import pymupdf

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'build'))
from mxbuild.notation import mathjax, BRACKETS
from mxbuild.slide_editions import languages, for_language
DATA=ROOT/'dist/slides/data'; OUT=ROOT/'dist/slides/lectures'; SOURCE=ROOT/'content/tex/lectures'; CORE=ROOT/'content/tex/core'; BUILD=ROOT/'build/out/lectures'
# What a published source archive carries: the theme and the brand file it reads. The fonts are shared by every deck, course and book, so they are NOT copied
# into each archive (145 decks x 2.4 MB would triple the site): they are published once, in dist/sources/core/fonts.
THEME_FILES=['beamer/beamerthememx.sty','mx-brand.sty']
FONTS_README=("The fonts this theme loads by file name (named in core/mx-brand.sty: text, headings, STIX Two maths, Latin Modern Mono) are shared by all\n"
 "sources and published once at sources/core/fonts/ on the site (with their licences). Copy that folder to core/fonts/ next to the\n"
 "main file before compiling with XeTeX (xelatex -no-shell-escape), or set \\mxcorepath to a folder that contains fonts/.\n").encode()
def theme_entries():
    out={'core/'+n:(CORE/n).read_bytes() for n in THEME_FILES}; out['core/fonts/README.txt']=FONTS_README; return out
PUNCT={'−':'-','–':'-','—':'-','…':r'\ldots{}','→':r'\ensuremath{\to}','↦':r'\ensuremath{\mapsto}','⇒':r'\ensuremath{\Rightarrow}','⇔':r'\ensuremath{\iff}','≤':r'\ensuremath{\leq}','≥':r'\ensuremath{\geq}','≠':r'\ensuremath{\ne}','≈':r'\ensuremath{\approx}','∞':r'\ensuremath{\infty}','ℝ':r'\ensuremath{\mathbb{R}}','ℕ':r'\ensuremath{\mathbb{N}}','ℤ':r'\ensuremath{\mathbb{Z}}','ℚ':r'\ensuremath{\mathbb{Q}}','ℂ':r'\ensuremath{\mathbb{C}}','∈':r'\ensuremath{\in}','∉':r'\ensuremath{\notin}','∩':r'\ensuremath{\cap}','∪':r'\ensuremath{\cup}','∅':r'\ensuremath{\varnothing}','×':r'\ensuremath{\times}','·':r'\ensuremath{\cdot}','²':r'\textsuperscript{2}','³':r'\textsuperscript{3}','°':r'\textdegree{}','α':r'\ensuremath{\alpha}','β':r'\ensuremath{\beta}','Δ':r'\ensuremath{\Delta}','θ':r'\ensuremath{\theta}','π':r'\ensuremath{\pi}','σ':r'\ensuremath{\sigma}','μ':r'\ensuremath{\mu}','√':r'\ensuremath{\sqrt{\phantom{x}}}','′':"'",'″':"''",'₀':r'\textsubscript{0}','₁':r'\textsubscript{1}','₂':r'\textsubscript{2}','₃':r'\textsubscript{3}','₄':r'\textsubscript{4}'}

def escape(s):
    chars={'\\':r'\textbackslash{}','&':r'\&','%':r'\%','$':r'\$','#':r'\#','_':r'\_','{':r'\{','}':r'\}','~':r'\textasciitilde{}','^':r'\textasciicircum{}'}
    return ''.join(PUNCT.get(c,chars.get(c,c)) for c in s.replace('\xa0',' ').replace('\u202f',' '))

def long_text_rows(tex):
    # \[\begin{aligned} ... \\ \text{long sentence} \\ ... \end{aligned}\]  ->  align* with \intertext (wraps, and may break across pages)
    m=re.fullmatch(r'\\\[\s*\\begin\{aligned\}([\s\S]*)\\end\{aligned\}\s*\\\]',tex)
    if not m or not re.search(r'\\text\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}',m[1]):return tex
    body=m[1];done=False
    def sub(x):
        nonlocal done
        if len(x[1])>70:done=True;return ' \\intertext{'+x[1]+'} '
        return x[0]
    body=re.sub(r'\s*\\\\\s*(?:\\\\\s*)?\\text\{((?:[^{}]|\{[^{}]*\})*)\}\s*(?:\\\\|$)',sub,body)
    return '\\begin{align*}'+body+'\\end{align*}' if done else tex

def fit_math(tex):
    tex=long_text_rows(tex)
    # A long \text{...} sentence inside an aligned block cannot wrap, and an xymatrix diagram is as wide as its grid:
    # wrap the first in a parbox and scale the second to the slide width.
    out='';i=0
    while True:
        j=tex.find('\\text{',i)
        if j<0:out+=tex[i:];break
        k=j+6;depth=1
        while k<len(tex) and depth:
            depth+= (tex[k]=='{')-(tex[k]=='}');k+=1
        body=tex[j+6:k-1]
        out+=tex[i:j]+(('\\text{\\parbox[t]{.88\\linewidth}{\\raggedright '+body+'}}') if len(body)>70 else tex[j:k]);i=k
    if '\\xymatrix' in out and out.startswith('\\('):out='\\adjustbox{max width=\\linewidth,max height=.42\\textheight}{$'+out[2:-2]+'$}'
    return out

def convert(fragment):
    maths=[]
    def save(m):maths.append(fit_math(re.sub(r'(\\(?:cdot|times|circ))(?=[A-Z])',r'\1 ',re.sub(r'\n[ \t]*\n','\n',html.unescape(m[0]))).replace(r'\frac',r'\dfrac')));return f'MXMATH{len(maths)-1}TOKEN'
    fragment=re.sub(r'\d\.\d+!(?=\\\(\\xymatrix)','',fragment)
    fragment=re.sub(r'\s*\((?:Voir|See) Fig\.? fig:[\w:.-]+\)','',fragment)  # an unresolved \ref to a figure the slide does not carry
    fragment=re.sub(r'\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]',save,fragment)
    root=dom.fragment_fromstring(fragment,create_parent='div')
    def walk(node):
        tag=node.tag.lower() if isinstance(node.tag,str) else ''
        if tag=='br':return '\n\n'
        inner=escape(node.text or '')+''.join(walk(c)+escape(c.tail or '') for c in node)
        if tag in ('b','strong'):return r'\textbf{'+inner+'}'
        if tag in ('em','i'):return r'\emph{'+inner+'}'
        if tag=='code':return r'\texttt{'+inner+'}'
        if tag in ('ul','ol'):return '\n\\begin{'+('itemize' if tag=='ul' else 'enumerate')+'}\n'+(r'\setcounter{enumi}{'+str(int(node.get('start','1'))-1)+'}' if tag=='ol' else '')+inner+'\n\\end{'+('itemize' if tag=='ul' else 'enumerate')+'}\n'
        if tag=='li':return '\\item '+inner+'\n'
        if tag in ('p','div','section'):return inner+'\n\n'
        if tag=='tr':return ' & '.join(walk(c) for c in node)+r' \\ {}'+'\n'
        if tag=='table':
            rows=node.xpath('.//tr');cols=max([len(row) for row in rows] or [1]);wide=any(len(re.sub(r'\\s+',' ',c.text_content()))>60 for c in node.xpath('.//td|.//th'));spec=(('>{\\raggedright\\arraybackslash}p{'+('%.2f'%(.86/cols))+'\\linewidth}')*cols) if wide else 'l'*cols;return '\\begin{center}\\begin{tabular}{'+spec+'}\n'+''.join(walk(row) for row in rows)+'\\end{tabular}\\end{center}'
        return inner
    result=walk(root)
    for i,tex in enumerate(maths):result=result.replace(f'MXMATH{i}TOKEN',tex)
    return re.sub(r'\n\s*\n\s*\n','\n\n',result).strip()

def weight(html_text):
    # characters of text, plus a line's worth for each table row (a variation table is short in characters, tall on the page)
    # displayed maths is a block of its own, and every \\ row in it (matrices, systems, tables) is another line of height
    plain=re.sub('<[^>]*>','',html_text)
    return len(re.sub(r'\\\[[\s\S]*?\\\]','',plain))+110*plain.count('\\[')+45*plain.count('\\\\')+80*html_text.count('<tr')+30*html_text.count('<li')
def split_broken(piece,limit):
    # A paragraph holding a display broken into lines (`gathered`, from build-slides.py `wrap_display`) is split at its line ends
    # outside the displays, so that the frame can be filled to the page; the displays themselves stay whole.
    if r'\begin{gathered}' not in piece or weight(piece)<=limit:return [piece]
    return [q for part in re.split(r'(\\\[[\s\S]*?\\\])',piece) for q in ([part] if part.startswith('\\[') else re.split(r'(?<=\n)',part))]
def flat_items(lst,limit):
    # Items of a list; an oversized item that holds a nested list is cut into its own text and the nested items (shown one level up
    # on the continuation pages) so that a long worked example can be paginated.
    for li in lst:
        nested=li.xpath('./ul|./ol')
        if nested and weight(dom.tostring(li,encoding='unicode'))>limit:
            for n in nested:
                tail=n.tail;parent=n.getparent();parent.remove(n)
                if tail:li.text=(li.text or '')+tail if not len(li) else li.text
            yield li
            for n in nested:yield from flat_items(n,limit)
        else:yield li

limit_big=620
def chunks(fragment,limit=540):
    # Keep displayed maths and list items intact. A lecture page has a reading order, no live control instructions.
    # Split only at top level: a list nested inside an item must stay with its parent <li>.
    depth=0;marked=[]
    for m in re.finditer(r'<(/?)(ul|ol)(?=[ >])',fragment):
        if m.group(1):
            depth-=1
            if depth==0:marked.append(fragment.index('>',m.start())+1)
        else:
            if depth==0:marked.append(m.start())
            depth+=1
    cuts=sorted(set(marked));glued=[];last=0
    for c in cuts:glued.append(fragment[last:c]);last=c
    glued.append(fragment[last:])
    pieces=[q for g in glued for q in ([g] if re.match(r'\s*<(?:ul|ol)[ >]',g) else re.split(r'(?:<br\s*/?>\s*){2,}|(?<=</p>)\s*|(?<=\\\])\s+(?=\S)',g))]
    pieces=[q for piece in pieces for q in split_broken(piece,limit)]
    out=[];current=''
    for piece in pieces:
        if not piece.strip():continue
        if weight(current+piece)>limit and current:out.append(current);current=''
        # An oversized list is split item-by-item while retaining its list semantics.
        if weight(piece)>limit and re.fullmatch(r'\s*<(ul|ol)(?: [^>]*)?>[\s\S]*</\1>\s*',piece):
            node=dom.fragment_fromstring(piece);tag=node.tag
            start=int(node.get('start','1') or 1)
            for child in flat_items(node,limit):
                item=dom.tostring(child,encoding='unicode')
                if weight(current+item)>limit and current:out.append(f'<{tag}'+(f' start="{start}"'if tag=='ol'else '')+f'>{current}</{tag}>');start+=current.count('<li');current=''
                current+=item
            if current:out.append(f'<{tag}'+(f' start="{start}"'if tag=='ol'else '')+f'>{current}</{tag}>');start+=current.count('<li');current=''
        else:current+=(('<br><br>' if current else '')+piece)
    if current:out.append(current)
    return out or ['']

def preamble(title,lang):
    macros=[]
    for key,value in mathjax().items():
        body,n=(value[0],value[1])if isinstance(value,list)else(value,0)
        macros.append('\\providecommand{\\'+key+'}'+('['+str(n)+']' if n else '')+'{'+body+'}')
    return r'''% GENERATED by scripts/build-lecture-slides.py; do not edit. Portable profile: XeTeX, theme and fonts from the core.
\makeatletter\IfFileExists{core/beamer/beamerthememx.sty}{\def\mxcorepath{core/}\def\input@path{{core/beamer/}{core/}}}{\def\mxcorepath{../core/}\def\input@path{{../core/beamer/}{../core/}}}\makeatother
\documentclass[aspectratio=169,10pt,t]{beamer}
\usetheme{mx}
\usepackage{graphicx,booktabs,mathtools,array,adjustbox}
\usepackage[all]{xy}
\providecommand{\actualtextwidth}{\textwidth}
\providecommand{\veccor}[2]{\left(\begin{matrix}#1\\#2\end{matrix}\right)}
\DeclarePairedDelimiter{\VecNorm}{\lVert}{\rVert}
\providecommand{\ETC}{\ldots}
\usepackage[''' + ('french' if lang=='fr' else 'english') + r''']{babel}
\setlength{\parskip}{.45em}
\hypersetup{pdfauthor={},pdfsubject={Lecture slides},pdfkeywords={},pdftitle={'''+escape(title)+r'''}}
'''+ '\n'.join(macros)+r'''
\providecommand{\pgcd}{\operatorname{PGCD}}
\providecommand{\ppcm}{\operatorname{PPCM}}
\title{'''+convert(title)+r'''}
\subtitle{'''+('Cours et exemples' if lang=='fr' else 'Lecture and worked examples')+r'''}
\date{}
\author{}
\begin{document}
\mxtitleframe
'''

def figure(deck,slide,lang,work):
    figures=[]
    for pair in slide.get('f',[]):
        idx=0 if lang=='fr' else 1;name=f'{deck["id"]}-{pair[idx]}'+('' if idx==0 else '-en')+'.svg';svg=ROOT/'dist/slides/fig'/name
        if not svg.exists():raise RuntimeError('Missing lecture figure '+str(svg))
        dest=work/'figures'/(svg.stem+'.pdf');dest.parent.mkdir(parents=True,exist_ok=True)
        stamp=dest.with_suffix('.svg.sha256');digest=hashlib.sha256(svg.read_bytes()).hexdigest()
        if not dest.exists() or not stamp.exists() or stamp.read_text()!=digest:
            with pymupdf.open(svg) as doc:data=doc.convert_to_pdf()
            same=False
            if dest.exists():
                with pymupdf.open(dest) as old, pymupdf.open(stream=data,filetype='pdf') as new:
                    same=len(old)==len(new) and all(a.rect==b.rect and a.get_pixmap(matrix=pymupdf.Matrix(2,2)).samples==b.get_pixmap(matrix=pymupdf.Matrix(2,2)).samples for a,b in zip(old,new))
            if not same:dest.write_bytes(data)
            stamp.write_text(digest)
        figures.append(dest)
    return figures

def tex_for(deck,lang,work):
    deck=for_language(deck,lang)
    L=0 if lang=='fr' else 1;parts=[preamble(deck['title'][L],lang)]
    for slide in deck['slides']:
        if slide['k'] in ('title','widget'):continue
        title=slide.get('t',['',''])[L];body=slide.get('b',['',''])[L]
        if slide['k']=='code':
            # HTML code text is rendered verbatim, not interpreted as TeX commands.
            code=html.unescape(re.sub('<[^>]+>','',body));parts.append('\\begin{frame}[fragile]{'+convert(title)+'}\n\\small\n\\begin{verbatim}\n'+code+'\n\\end{verbatim}\n\\end{frame}\n');continue
        fs=figure(deck,slide,lang,work)
        for i,chunk in enumerate(chunks(body,420 if fs else 540)):
            label=title+(' ('+str(i+1)+')' if i else '')
            if not chunk.strip() and not fs:continue
            text=convert(chunk)
            parts.append('\\begin{frame}'+('' if fs else '[allowframebreaks]')+'{'+convert(label)+'}\n')
            if fs:
                parts.append('\\begin{columns}[T,onlytextwidth]\n\\begin{column}{.57\\textwidth}\n'+text+'\n\\end{column}\n\\begin{column}{.4\\textwidth}\n\\centering\n')
                for f in fs:parts.append('\\includegraphics[width=\\linewidth,height='+str(4.5/len(fs))+'cm,keepaspectratio]{figures/'+f.name+'}\n')
                parts.append('\\end{column}\n\\end{columns}\n')
            else:parts.append(('\\scriptsize\n' if weight(chunk)>2*limit_big else '\\footnotesize\n' if weight(chunk)>limit_big else '')+text+'\n')
            parts.append('\\end{frame}\n')
        answer=slide.get('a',['',''])[L]
        if answer.strip():
            for i,chunk in enumerate(chunks(answer)):
                label=('Correction : ' if lang=='fr' else 'Worked answer: ')+title
                parts.append('\\begin{frame}[allowframebreaks]{'+convert(label)+'}\n'+convert(chunk)+'\n\\end{frame}\n')
    parts.append('\\end{document}\n');tex=''.join(parts)
    if '\\llbracket' in tex or '\\rrbracket' in tex:   # French integer intervals: Beamer has no stmaryrd here
        tex=tex.replace('\n\\title{','\n'+''.join('\\providecommand{\\'+k+'}{'+v+'}\n' for k,v in BRACKETS.items())+'\\title{',1)
    return tex

def build_one(item):
    deck,lang=item;key=f'{deck["id"]}-{lang}';work=BUILD/key;work.mkdir(parents=True,exist_ok=True)
    tex=tex_for(deck,lang,work);source=SOURCE/(key+'.tex');source.parent.mkdir(parents=True,exist_ok=True);source.write_text(tex)
    path=work/'main.tex';path.write_text(tex)
    link=work/'core'
    if not link.is_symlink():link.symlink_to(CORE)
    digest=hashlib.sha256((tex+'mx-lecture-v1').encode()+b''.join(p.read_bytes()for p in sorted((work/'figures').glob('*.pdf')))+b''.join(theme_entries().values())+b''.join(f.read_bytes() for f in sorted((CORE/'fonts').glob('*')))).hexdigest();cache=work/'source.sha256'
    out=OUT/(key+'.pdf');OUT.mkdir(parents=True,exist_ok=True)
    if not out.exists()or not cache.exists()or cache.read_text()!=digest:
        for run in range(2):
            result=subprocess.run(['xelatex','-interaction=nonstopmode','-halt-on-error','-no-shell-escape','main.tex'],cwd=work,capture_output=True,text=True)
            (work/'compile.txt').write_text(result.stdout+result.stderr)
            if result.returncode:raise RuntimeError(key+': '+(result.stdout+result.stderr)[-2200:])
        shutil.copyfile(work/'main.pdf',out);cache.write_text(digest)
    shutil.copyfile(source,OUT/(key+'.tex'))
    zpath=OUT/(key+'-source.zip')
    # An archive with the same entries is kept: rewriting it would only change timestamps and the site's cache versions.
    entries={'main.tex':source.read_bytes(),**{'figures/'+f.name:f.read_bytes() for f in sorted((work/'figures').glob('*.pdf'))},**theme_entries()}
    same=False
    if zpath.exists():
        with zipfile.ZipFile(zpath)as archive:same=sorted(archive.namelist())==sorted(entries) and all(archive.read(n)==b for n,b in entries.items())
    if not same:
        with zipfile.ZipFile(zpath,'w',zipfile.ZIP_DEFLATED)as archive:
            for name,data in entries.items():archive.writestr(zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0)),data,zipfile.ZIP_DEFLATED)
    with pymupdf.open(out)as doc:
        dims=doc[0].rect;assert abs(dims.width/dims.height-16/9)<.005
        pages=len(doc)
    log=(work/'main.log').read_text(errors='replace');overflow=[x for x in log.splitlines()if 'Missing character' in x or ('Overfull' in x and not (re.search(r'vbox \(([0-9.]+)pt too high',x) and float(re.search(r'vbox \(([0-9.]+)pt',x)[1])<12) and not re.search(r'hbox \((0?\.[0-9]+|1\.[0-9]+)pt too wide',x))]
    return {'id':deck['id'],'lang':lang,'pages':pages,'pdf':out.name,'bytes':out.stat().st_size,'source':zpath.name,'sourceBytes':zpath.stat().st_size,'sourceSha256':hashlib.sha256(zpath.read_bytes()).hexdigest(),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'warnings':overflow}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--deck');parser.add_argument('--lang',choices=['fr','en']);parser.add_argument('--jobs',type=int,default=4);parser.add_argument('--check',action='store_true');args=parser.parse_args()
    index=json.loads((DATA/'index.json').read_text());decks=[json.loads((DATA/(d['id']+'.json')).read_text())for d in index if not args.deck or d['id']==args.deck]
    if args.lang and any(args.lang not in languages(d) for d in decks):
        raise SystemExit('Requested lecture language is unavailable for a selected deck')
    jobs=[(d,lang)for d in decks for lang in ([args.lang]if args.lang else languages(d))];results=[]
    if args.check:
        metadata={d['id']:d for d in json.loads((OUT/'index.json').read_text())}
        if not args.lang:
            for deck in decks: assert set(metadata[deck['id']]['editions']) == set(languages(deck)), 'stale lecture language availability: '+deck['id']
        for deck,lang in jobs:
            key=f'{deck["id"]}-{lang}';expected=tex_for(deck,lang,BUILD/key)
            assert (SOURCE/(key+'.tex')).read_text()==expected, 'stale lecture source: '+key
            assert (OUT/(key+'.tex')).read_text()==expected, 'stale downloadable source: '+key
            edition=metadata[deck['id']]['editions'][lang];pdf=OUT/edition['pdf']
            assert hashlib.sha256(pdf.read_bytes()).hexdigest()==edition['sha256'], 'PDF hash: '+key
            assert pdf.stat().st_size==edition['bytes'], 'PDF size: '+key
            assert (OUT/edition['source']).stat().st_size==edition['sourceBytes'], 'archive size: '+key
            assert hashlib.sha256((OUT/edition['source']).read_bytes()).hexdigest()==edition['sourceSha256'], 'archive hash: '+key
            with pymupdf.open(pdf) as doc:
                assert len(doc)==edition['pages'],key
                assert not doc.metadata.get('author'),key
                assert all(abs(p.rect.width/p.rect.height-16/9)<.005 for p in doc),key
            with zipfile.ZipFile(OUT/edition['source'])as archive:
                assert archive.read('main.tex').decode()==expected,key
                for n,data in theme_entries().items():assert archive.read(n)==data, 'stale theme in archive: '+key+'/'+n
                for f in re.findall(r'\\includegraphics\[[^]]*\]\{([^}]+)\}',expected):
                    assert f in archive.namelist(),(key,f)
                    assert archive.read(f)==(BUILD/key/f).read_bytes(), 'stale lecture figure: '+key+'/'+f
        print(f'Lecture check: {len(jobs)} matching sources, PDFs, aspect ratios and source archives.');return
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs)as pool:
        for result in pool.map(build_one,jobs):results.append(result);print(result['pdf'],result['pages'],'pages',len(result['warnings']),'layout warnings',flush=True)
    report=BUILD/'report.json';report.write_text(json.dumps(results,ensure_ascii=False,indent=2))
    if not args.deck and not args.lang:
        (OUT/'index.json').write_text(json.dumps([{**d,'editions':{r['lang']:{k:v for k,v in r.items()if k not in ('id','lang','warnings')}for r in results if r['id']==d['id']}}for d in index],ensure_ascii=False,indent=1)+'\n')
        keep={'index.json'}|{f"{r['id']}-{r['lang']}{suffix}" for r in results for suffix in ('.pdf','.tex','-source.zip')}
        for folder in (OUT,SOURCE):
            for old in folder.iterdir():
                if old.is_file() and old.name not in keep and old.suffix in ('.pdf','.tex','.zip'):old.unlink()
    else:
        previous={d['id']:d for d in json.loads((OUT/'index.json').read_text())} if (OUT/'index.json').exists() else {}
        for d in index:
            mine=[r for r in results if r['id']==d['id']]
            if not mine: continue
            editions=previous.get(d['id'],{}).get('editions',{}) if args.lang else {}
            editions.update({r['lang']:{k:v for k,v in r.items()if k not in ('id','lang','warnings')}for r in mine})
            previous[d['id']]={**d,'editions':editions}
        (OUT/'index.json').write_text(json.dumps(list(previous.values()),ensure_ascii=False,indent=1)+'\n')

    print('Lecture editions:',len(results),'PDFs; layout warnings:',sum(len(r['warnings'])for r in results))
    if any(r['warnings']for r in results):raise SystemExit('Fix lecture layout warnings before publication.')

if __name__=='__main__':main()
