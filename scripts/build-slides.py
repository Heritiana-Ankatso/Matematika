"""Extract classroom slide decks (French + English) from the bilingual LaTeX sources.

Premiere (C01-C10), Seconde (S01-S15), STMG (c01-c08) and Maths expertes (C01-C11, shared TeX system) are parsed
from content/tex/courses;
decks are written to dist/slides/data/<chapter id>.json and indexed in dist/slides/data/index.json.
Teacher-only material (solutions boxes, \\enseignant, \\prof, fluency drills) is never included.
Hand-authored decks (content/slides/*.json) are merged into the index unchanged.
"""
import hashlib, json, os, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'content/tex/courses'
MADA = ROOT / 'content/tex/mada'
sys.path.insert(0, str(ROOT / "build"))
from mxbuild import notation   # per-language rendering of the notation commands (mirror of mx-notation.sty)
from mxbuild.slide_editions import languages, normalise_deck, combine_sequences, for_language
from mxbuild import mada   # Malagasy books (T10, T11 S): their LaTeX rewritten for `canonical`
OUT = ROOT / 'dist/slides/data'
CATALOG = json.loads((ROOT / 'content/data/manifest.json').read_text())['catalog']
CH = {c['id']: c for c in CATALOG['chapters']}


# ---------------------------------------------------------------- LaTeX helpers
def group(s, i):
    """s[i] == '{': return (content, index after the closing brace)."""
    assert s[i] == '{', s[i:i + 30]
    d = 0; j = i
    while j < len(s):
        c = s[j]
        if c == '\\': j += 2; continue
        if c == '{': d += 1
        elif c == '}':
            d -= 1
            if d == 0: return s[i + 1:j], j + 1
        j += 1
    raise ValueError('unbalanced group near ' + s[i:i + 40])


def skip_ws(s, i):
    while i < len(s) and s[i] in ' \t\n': i += 1
    return i


def opt(s, i):
    i2 = skip_ws(s, i)
    if i2 < len(s) and s[i2] == '[':
        j = s.index(']', i2); return s[i2 + 1:j], j + 1
    return None, i


def args(s, i, n):
    out = []
    for _ in range(n):
        i = skip_ws(s, i); g, i = group(s, i); out.append(g)
    return out, i


def env_end(s, i, name):
    """index of the matching \\end{name} for a \\begin{name} whose body starts at i."""
    d = 1; pat = re.compile(r'\\(begin|end)\{%s\}' % re.escape(name))
    for m in pat.finditer(s, i):
        d += 1 if m.group(1) == 'begin' else -1
        if d == 0: return m.start(), m.end()
    raise ValueError('missing \\end{%s}' % name)


def strip_comments(s):
    # Percent is Python's modulo operator inside listings, not a TeX comment.
    listings = []
    def protect(match):
        listings.append(match.group(0))
        return f'@@MXLISTING{len(listings) - 1}@@'
    protected = re.sub(r'\\begin\{lstlisting\}(?:\[[^\]]*\])?[\s\S]*?\\end\{lstlisting\}', protect, s)
    cleaned = re.sub(r'(?<!\\)%.*', '', protected)
    for i, listing in enumerate(listings):
        cleaned = cleaned.replace(f'@@MXLISTING{i}@@', listing)
    return cleaned


MATH = re.compile(r'\$\$.*?\$\$|\\\[.*?\\\]|\$[^$]*\$|\\begin\{(?:align\*?|equation\*?|gather\*?)\}.*?\\end\{(?:align\*?|equation\*?|gather\*?)\}', re.S)


def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def tabular_spec(spec):
    """Column spec -> [(left rule, right rule)] per column; *{n}{x}, p{..}, @{..}, >{..} and <{..} are understood."""
    for _ in range(5):
        spec = re.sub(r'\*\{(\d+)\}\{((?:[^{}]|\{[^{}]*\})*)\}', lambda m: m[2] * int(m[1]), spec)
    spec = re.sub(r'[@!><]\{[^{}]*\}', '', spec)
    spec = re.sub(r'[pmbX]\{[^{}]*\}|X', 'l', spec)
    cols, rule = [], False
    for ch in spec:
        if ch == '|':
            if cols: cols[-1][1] = True
            else: rule = True
        elif ch in 'lcr':
            cols.append([rule, False]); rule = False
    return cols


def tabulars(t):
    """tabular environments -> sentinel table markup (@@TB@@ ...), turned into <table class="sg"> once the cells, which
    may hold maths, have been through the prose and maths passes. Rules follow the player's arrayTable convention."""
    out, i = [], 0
    for m in re.finditer(r'\\begin\{(tabular\*?)\}', t):
        if m.start() < i: continue
        name, k = m.group(1), m.end()
        try:
            if name == 'tabular*': _, k = group(t, skip_ws(t, k))
            k = skip_ws(t, k)
            if t[k] == '[': k = t.index(']', k) + 1
            spec, k = group(t, skip_ws(t, k))
            e0, e1 = env_end(t, k, name)
        except (AssertionError, ValueError, IndexError):
            continue
        cols, rows, top = tabular_spec(spec), [], False
        for row in re.split(r'\\\\(?:\[[^\]]*\])?', t[k:e0]):
            line = bool(re.search(r'\\(?:hline|toprule|midrule|bottomrule|cline\{[^{}]*\})', row))
            row = re.sub(r'\\(?:hline|toprule|midrule|bottomrule|cline\{[^{}]*\})', '', row)
            if not row.strip():
                top = top or line; continue
            cells, j = [], 0
            for c in re.split(r'(?<!\\)&', row):
                span = re.match(r'\s*\\multicolumn\{(\d+)\}\{[^{}]*\}\{(.*)\}\s*$', c, re.S)
                n, c = (int(span[1]), span[2]) if span else (1, c)
                l, r = (cols[j] if j < len(cols) else (False, False))
                cls = ' '.join(x for x, on in (('l', l), ('r', r)) if on)
                cells.append(f'@@TD{n}:{cls}@@{c.strip()}@@/TD@@'); j += n
            rows.append(f'@@TR{"R" if (top or line) and rows else ""}@@' + ''.join(cells) + '@@/TR@@'); top = False
        out.append(t[i:m.start()] + '@@TB@@' + ''.join(rows) + '@@/TB@@'); i = e1
    return ''.join(out) + t[i:]


def table_markup(h):
    h = h.replace('@@TB@@', '<table class="sg">').replace('@@/TB@@', '</table>')
    h = h.replace('@@TRR@@', '<tr class="rule">').replace('@@TR@@', '<tr>').replace('@@/TR@@', '</tr>').replace('@@/TD@@', '</td>')
    return re.sub(r'@@TD(\d+):([a-z ]*)@@', lambda m: '<td' + (f' colspan="{m[1]}"' if m[1] != '1' else '') + (f' class="{m[2]}"' if m[2] else '') + '>', h)


def text2html(t):
    """LaTeX fragment -> small HTML subset; maths is passed to MathJax as \\( \\) / \\[ \\]."""
    t = re.sub(r'\\figtok\{(\d+)\}', r'@@FIG\1@@', strip_comments(t))
    t = tabulars(t)
    parts = []; last = 0
    for m in MATH.finditer(t):
        parts.append(('t', t[last:m.start()])); m_ = m.group(0)
        if m_.startswith('$$'): parts.append(('m', '\\[' + m_[2:-2] + '\\]'))
        elif m_.startswith('$'): parts.append(('m', '\\(' + m_[1:-1] + '\\)'))
        elif m_.startswith('\\['): parts.append(('m', m_))
        else:
            body = re.sub(r'\\begin\{(align|gather|equation)\*?\}|\\end\{(align|gather|equation)\*?\}', '', m_)
            parts.append(('m', '\\[\\begin{aligned}' + body.replace('&', '&') + '\\end{aligned}\\]' if 'align' in m_ else '\\[' + body + '\\]'))
        last = m.end()
    parts.append(('t', t[last:]))
    out = []
    for kind, s in parts:
        out.append(esc(s) if kind == 'm' else prose(s))
    h = table_markup(''.join(out))
    return re.sub(r'(<br>\s*){3,}', '<br><br>', h).strip()


def prose(s):
    s = re.sub(r'\\(?:begin|end)\{(?:center|flushleft|flushright)\}', ' ', s)   # layout wrappers, not content
    s = re.sub(r'\\begin\{(itemize|enumerate)\}(\[[^\]]*\])?', lambda m: '<ul>' if m[1] == 'itemize' else '<ol>', s)
    s = re.sub(r'\\end\{(itemize|enumerate)\}', lambda m: '</ul>' if m[1] == 'itemize' else '</ol>', s)
    s = re.sub(r'\\item(\[[^\]]*\])?\s*', '<li>', s)
    s = s.replace('\\\\', '<br>').replace('\\par', '<br><br>').replace('\n\n', '<br><br>')
    for _ in range(3):
        s = re.sub(r'\\(?:textbf|boldsymbol)\{([^{}]*)\}', r'<b>\1</b>', s)
        s = re.sub(r'\\(?:emph|textit|textsl)\{([^{}]*)\}', r'<i>\1</i>', s)
        s = re.sub(r'\\(?:texttt|code)\{([^{}]*)\}', r'<code>\1</code>', s)
        s = re.sub(r'\\underline\{([^{}]*)\}', r'<u>\1</u>', s)
        s = re.sub(r'\\textsuperscript\{([^{}]*)\}', r'<sup>\1</sup>', s)
    s = re.sub(r'\\(?:mxlines|mxchip|mxtag|mxneed|mxarraystretch)\{[^{}]*\}', ' ', s)   # layout-only commands of the shared system
    s = re.sub(r'\\(?:label|index|vspace\*?|hspace\*?|Needspace\*?|needspace|phantomsection|medskip|smallskip|bigskip|noindent|clearpage|newpage|centering|small|footnotesize|large|Large|normalsize|raggedright|hfill|dotfill|quad|qquad)(\{[^{}]*\})?', ' ', s)
    s = re.sub(r'\\(?:paragraph|subsubsection|subsection)\*?\{([^{}]*)\}', r'<b>\1</b> ', s)
    s = re.sub(r'\\url\{([^{}]*)\}', r'\1', s)
    s = s.replace('``', '“').replace("''", '”').replace('---', '—').replace('--', '–').replace('\\%', '%').replace('\\&', '&amp;').replace('\\_', '_').replace('\\#', '#')
    s = s.replace('~', '\u00a0').replace('\\ ', ' ').replace('\\,', '\u202f').replace('\\;', ' ').replace('\\ldots', '…').replace('\\dots', '…')
    s = s.replace('\\og', '«\u00a0').replace('\\fg', '\u00a0»').replace('\\textbackslash', '\\')
    s = re.sub(r'\\(?:textrm|mbox)\{([^{}]*)\}', r'\1', s)
    s = re.sub(r'\\[a-zA-Z]+\*?\{([^{}]*)\}', r'\1', s)       # unknown one-argument macros: keep the text
    s = re.sub(r'\\[a-zA-Z]+\*?', '', s)
    s = s.replace('{', '').replace('}', '').replace('&', '&amp;') if False else s.replace('{', '').replace('}', '')
    s = s.replace('<br>\u00a0', '<br>')
    return esc_keep(s)


def esc_keep(s):
    # escape bare < > & that are not part of our tags
    s = re.sub(r'&(?!amp;|lt;|gt;)', '&amp;', s)
    s = re.sub(r'<(?!/?(?:b|i|u|code|sup|br|ul|ol|li)>)', '&lt;', s)
    s = re.sub(r'(?<!<br)(?<!<b)(?<!<i)(?<!<u)(?<!<li)(?<!<ul)(?<!<ol)(?<!</b)(?<!</i)(?<!</u)(?<!</sup)(?<!<sup)(?<!<code)(?<!</code)(?<!</ul)(?<!</ol)>', '&gt;', s)
    return s


def clean_residue(h):
    """Drop figure code (TikZ/pgfplots) that leaked into prose when a figure sat inside the notes."""
    h = re.sub(r'(?:<br><br>\s*)?center\s*tikzpicture.*?tikzpicture(?:<br><br>)?', ' ', h, flags=re.S)
    h = re.sub(r'center(?:<br><br>)?\s*$', '', h)
    return re.sub(r'(<br>\s*){3,}', '<br><br>', h).strip()


def attach(out, n):
    """A figure outside any box belongs to the slide just produced."""
    if out: out[-1]['b'] = out[-1]['b'] + ' @@FIG%s@@' % n


def code_html(body): return esc(body.strip('\n'))


# ---------------------------------------------------------------- walkers
TEACHER_ENVS = {'correction', 'prerequis', 'automatismes', 'sortie', 'dm', 'manuel', 'exercice', 'exercicecal', 'probleme',
                # canonical vocabulary (shared TeX system): teacher material and boxes that do not become slides
                'solution', 'teachernote', 'prerequisites', 'fluency', 'exitticket', 'homework', 'note', 'exercise', 'problem', 'application'}


def walk(s, handlers):
    """Yield events in order: ('cmd', name, args, opt) or ('env', name, body, opt)."""
    s = strip_comments(s); i = 0; ev = []
    while True:
        j = s.find('\\', i)
        if j < 0: break
        m = re.match(r'\\([a-zA-Z]+)\*?', s[j:])
        if not m: i = j + 2; continue
        name = m.group(1); k = j + m.end()
        if name == 'begin':
            ename, k2 = group(s, k); o, k3 = opt(s, k2)
            if ename == 'lstlisting':
                e0 = s.index('\\end{lstlisting}', k3); ev.append(('code', ename, s[k3:e0], None)); i = e0 + len('\\end{lstlisting}'); continue
            e0, e1 = env_end(s, k3 if o is None else k3, ename)
            if ename in handlers: ev.append(('env', ename, s[k3:e0], o))
            i = e1 if (ename in handlers or ename in TEACHER_ENVS or ename in ('tikzpicture', 'axis', 'tabular', 'center', 'itemize', 'enumerate', 'multicols')) else k3
            if ename in ('center', 'multicols'): i = k3
            continue
        n = handlers.get(name)
        if n is None: i = k; continue
        o, k2 = opt(s, k)
        try: a, k3 = args(s, k2, n)
        except Exception: i = k; continue
        ev.append(('cmd', name, a, o)); i = k3
    return ev


def clean_title(t):
    t = text2html(t); return re.sub(r'<[^>]+>', '', t).replace('&amp;', '&').strip()


def slide(kind, title, body, ans=None, h=None): return {'k': kind, 't': title, 'b': body, 'a': ans, 'h': h}



# ---------------------------------------------------------------- figures
FIGRE = re.compile(r'\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}|\\input\{figures/[^}]+\}', re.S)


def inline_includes(src, base, lang):
    """Replace \\mxinclude{path} by the included file of the same language (figures and parts of migrated units)."""
    return re.sub(r'\\mxinclude\{([^{}]+)\}', lambda m: (base / f'{m.group(1)}.{lang}.tex').read_text(encoding='utf8')
                  if (base / f'{m.group(1)}.{lang}.tex').exists() else m.group(0), src)


SOLUTION = re.compile(r'\\paragraph\{[^{}]*\}\\label\{([^{}]+)-S\}(.*?)(?=\\paragraph\{|\\section|\\ifmxteacher|\\mxnewpage|\Z)', re.S)


def attach_solutions(src):
    """Première units whose solutions are printed for students (section « Solutions des exercices gradués »): the solution
    labelled <X>-S becomes the revealed answer of the application labelled <X> (an \\mxanswerspace after it), so the
    chapter page folds it under the exercise. The solutions section itself gives no slides (skip_sections)."""
    sols = {m.group(1): m.group(2).strip() for m in SOLUTION.finditer(src)}
    if not sols: return src
    return re.sub(r'(\\end\{application\}\s*\\label\{([^{}]+)\})',
                  lambda m: m.group(1) + ('\\mxanswerspace{' + sols[m.group(2)] + '}' if m.group(2) in sols else ''), src)


def extract_figs(src):
    """Replace every figure (TikZ/pgfplots picture or \\input of a figure file) by \\figtok{n}; return (source, [code])."""
    figs = []
    def rep(m): figs.append(m.group(0)); return '\\figtok{%d}' % len(figs)
    return FIGRE.sub(rep, strip_comments(src)), figs


def fig_tokens(h):
    """Pull @@FIGn@@ markers out of an HTML body: returns (html without markers, [n...])."""
    nums = [int(x) for x in re.findall(r'@@FIG(\d+)@@', h)]
    return re.sub(r'(?:<br>\s*)*@@FIG\d+@@(?:\s*<br>)*', ' ', h).strip(), nums


CORE = ROOT / 'content/tex/core'
def compile_figs(course, lang, jobs):
    """jobs: [(deck, n, code)] -> writes dist/slides/fig/<deck>-<n>[-en].svg; returns the set of (deck, n) that rendered."""
    import subprocess, pymupdf
    if not jobs: return set()
    base = SRC / course
    # shared class, bare page; teacher edition so that every figure exists
    head = ('\\makeatletter\\def\\input@path{{%s/}}\\makeatother\\def\\mxcorepath{%s/}\\documentclass[lang=%s,edition=teacher,layout=slide-figs]{mxbook}\n' % (CORE, CORE, lang))
    build = ROOT / 'build/tex/figs'; build.mkdir(parents=True, exist_ok=True)
    figdir = OUT.parent / 'fig'; figdir.mkdir(parents=True, exist_ok=True)
    done = set()
    # MX_REUSE_FIGS=1: keep the committed SVG of a figure instead of recompiling it (a machine whose TeX or PyMuPDF
    # differs from the publishing one would rewrite every figure, or fail on missing fonts); only new figures compile.
    if os.environ.get('MX_REUSE_FIGS') == '1':
        kept = [it for it in jobs if (figdir / f'{it[0]}-{it[1]}{"-en" if lang == "en" else ""}.svg').exists()]
        done.update((cid, n) for cid, n, _ in kept)
        jobs = [it for it in jobs if it not in kept]
        if not jobs: return done
    def run(items, job):
        items=[(cid,n,re.sub(r'^(?:\\begin\{center\}\s*)|(?:\s*\\end\{center\})$', '', code.strip())) for cid,n,code in items]
        body = '\n'.join('\\begin{preview}\n%s\n\\end{preview}' % code for _, _, code in items)
        tex = head + '\\usepackage[active,tightpage]{preview}\\setlength\\PreviewBorder{5pt}\\pagestyle{empty}\\begin{document}\n' + body + '\n\\end{document}\n'
        source = build / (course + '-' + job + '.tex')
        source.write_text(tex, encoding='utf8')
        pdf = source.with_suffix('.pdf')
        pdf.unlink(missing_ok=True)
        result = subprocess.run(['xelatex', '-no-shell-escape', '-interaction=nonstopmode', '-output-directory=' + str(build), str(source)], cwd=base, capture_output=True, text=True, errors='replace')
        source.unlink()
        pdf = source.with_suffix('.pdf')
        return pdf if result.returncode==0 and pdf.exists() else None
    pdf = run(jobs, f'_figs_{lang}')
    d = pymupdf.open(pdf) if pdf else None
    ok = d is not None and len(d) == len(jobs)
    if not ok:    # isolate failing figures: compile one by one
        print(f'  {course} {lang}: batch failed, compiling figures one by one')
        pages = []
        for it in jobs:
            p1 = run([it], f'_fig1_{lang}')
            pages.append((it, pymupdf.open(p1) if p1 else None))
    else: pages = [(it, None) for it in jobs]
    for k, (it, one) in enumerate(pages):
        deck, n, _ = it
        try:
            page = (one[0] if one is not None and len(one) else None) if not ok else d[k]
            if page is None: raise RuntimeError(f'Figure compilation failed: {deck} {n}')
            svg = page.get_svg_image(text_as_path=True)
            # Some PyMuPDF versions emit empty paths; omit them to keep identical figures stable.
            svg = re.sub(r'<path\b[^>]*\bd=""[^>]*/>\n?', '', svg)
            (figdir / f'{deck}-{n}{"-en" if lang == "en" else ""}.svg').write_text(svg, encoding='utf8'); done.add((deck, n))
        except Exception as e: raise RuntimeError(f'Figure export failed: {deck} {n}') from e
    return done


# ---------------------------------------------------------------- per-course extractors (return list of slides, flat)
COUNT_WORDS = {'fr': 'zéro une deux trois quatre cinq six sept huit neuf dix onze douze'.split(),
               'en': 'zero one two three four five six seven eight nine ten eleven twelve'.split()}
MASC_FR = {1: 'un'}


def resolve_counts(src, lang):
    r"""The counts printed by mx-env.sty (\mxcount, \mxCount, \mxTallied), measured on the source as TeX does."""
    def items(i):   # top-level items of the enumerate that encloses position i
        depth, start = 0, None
        for m in reversed(list(re.finditer(r'\\(begin|end)\{enumerate\}', src[:i]))):
            depth += 1 if m.group(1) == 'end' else -1
            if depth < 0: start = m.end(); break
        n = depth = 0
        for m in re.finditer(r'\\begin\{enumerate\}|\\end\{enumerate\}|\\item\b', src[start:i]):
            t = m.group(0); depth += t.startswith('\\begin') - t.startswith('\\end')
            if t == '\\item' and depth == 0: n += 1
        return n
    counts = {m.group(1): items(m.start()) for m in re.finditer(r'\\mxcounted\{([^}]*)\}', src)}
    tallies = {k: len(re.findall(r'\\mxtally\{' + re.escape(k) + r'\}', src)) for k in re.findall(r'\\mxTallied\{([^}]*)\}', src)}
    def word(n, cap=False, masc=False):   # as mx-env.sty: ?? for a key without \mxcounted, digits above twelve
        if not n: return '??'
        w = (MASC_FR.get(n) if masc and lang == 'fr' else None) or (COUNT_WORDS[lang][n] if n < len(COUNT_WORDS[lang]) else str(n))
        return w[:1].upper() + w[1:] if cap else w
    src = re.sub(r'\\mxcount\{([^}]*)\}', lambda m: word(counts.get(m.group(1), 0)), src)
    src = re.sub(r'\\mxCount\{([^}]*)\}', lambda m: word(counts.get(m.group(1), 0), cap=True), src)
    src = re.sub(r'\\mxTallied\{([^}]*)\}', lambda m: word(tallies.get(m.group(1), 0), cap=True, masc=True), src)
    return re.sub(r'\\mx(?:counted|tally)\{[^}]*\}%?\n?', '', src)


BLANK = re.compile(r'\\mxblank\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}')
MAX_ITEMS = 7   # list items per slide; longer lists continue on the next slide


def inline_answers(answers, first):
    """Answers on one line, numbered like the questions, so the revealed card stays inside the slide."""
    return ' · '.join(f'<b>{first + i}.</b> {a}' for i, a in enumerate(answers))


def box_slides(kind, unit, body, h):
    r"""Slides for one box. Answers to fill in (\mxblank) are revealed on demand instead of printed; a long list is
    continued on further slides, each with its own answers."""
    answers = [text2html(x) for x in BLANK.findall(body)]
    html = text2html(BLANK.sub('…', body))
    # Split only one flat numbered list: nested or several lists stay on one slide rather than being cut mid-list.
    if html.count('<ol>') != 1 or '<ul>' in html or html.count('<li>') <= MAX_ITEMS:
        return [slide(kind, unit, html, inline_answers(answers, 1) if answers else None, h)]
    head, rest = html.split('<ol>', 1); lis, tail = rest.rsplit('</ol>', 1)
    items = [x for x in lis.split('<li>') if x.strip()]
    paired = len(answers) == len(items)   # one blank per item: each part reveals its own answers
    out = []
    for k in range(0, len(items), MAX_ITEMS):
        last = k + MAX_ITEMS >= len(items)
        body_k = (head if k == 0 else '') + f'<ol start="{k + 1}">' + ''.join('<li>' + x for x in items[k:k + MAX_ITEMS]) + '</ol>' + (tail if last else '')
        ans_k = inline_answers(answers[k:k + MAX_ITEMS], k + 1) if paired else (inline_answers(answers, 1) if last and answers else None)
        out.append(slide(kind, unit, body_k, ans_k or None, h))
    return out


def canonical(src, number, attach_figures=False, extra=None, skip_sections=None, goals_first=False, subsections=False):
    """Units of the shared TeX system (docs/TEX_STYLE_GUIDE.md): the same vocabulary in every migrated course.
    An example followed by \\mxanswerspace gets that answer (revealed on demand); a proof to write becomes a proof slide.
    attach_figures: a figure outside a box joins the previous slide (worksheet courses); otherwise it is ignored.
    extra: more environment -> slide kinds (Première: application -> try, proof -> proof); skip_sections: regex of section
    titles whose content gives no slides; goals_first: a key point before the first section is the goals slide, and
    examples, pitfalls and extra kinds only count inside a section. subsections: a subsection title, when there is one,
    heads the slides that follow it (instead of the section title)."""
    ev = walk(src, {'mxunit': 2, 'section': 1, 'mxsection': 1, 'mxsession': 5, 'objectives': 0, 'activity': 0, 'summary': 0,
                    'keypoint': 0, 'definition': 0, 'theorem': 0, 'method': 0, 'example': 0, 'pitfall': 0,
                    'mxanswerspace': 1, 'mxwriteproof': 1, 'figtok': 1, **({'subsection': 1} if subsections else {})})
    kinds = {'objectives': 'goals', 'activity': 'activity', 'summary': 'concept', 'keypoint': 'concept', 'definition': 'concept',
             'theorem': 'concept', 'method': 'method', 'example': 'example', 'pitfall': 'error', **(extra or {})}
    if extra: ev = walk(src, {**{k: 0 for k in extra}, 'mxunit': 2, 'section': 1, 'mxsection': 1, 'mxsession': 5,
                              **{k: 0 for k in kinds}, 'mxanswerspace': 1, 'mxwriteproof': 1, 'figtok': 1,
                              **({'subsection': 1} if subsections else {})})
    out = []; unit = ''; pending = None; skipping = False
    for kind, name, a, o in ev:
        if name == 'figtok':
            if attach_figures and not skipping: attach(out, a[0])   # a figure in a skipped section stays out
            continue
        if name == 'mxunit': out.append(slide('title', clean_title(a[1]), '')); pending = None; unit = ''; skipping = False
        elif name in ('section', 'mxsection'):
            unit = clean_title(a[0]); skipping = bool(skip_sections and re.match(skip_sections, unit))
        elif skipping: continue
        elif name == 'subsection': unit = clean_title(a[0])
        elif goals_first and kind == 'env' and name == 'keypoint' and not unit:
            out.append(slide('goals', clean_title(o) if o else '', text2html(a)))
        elif goals_first and not unit and kind == 'env' and name in ('example', 'pitfall', *(extra or {})): continue
        elif name == 'mxsession': unit = clean_title(a[3])
        elif kind == 'code' and attach_figures: out.append(slide('code', 'Python', esc(a.strip('\n'))))
        elif kind == 'env' and name in kinds:
            boxes = box_slides(kinds[name], unit, a, clean_title(o) if o else None); out.extend(boxes)
            pending = boxes[-1] if name in ('example', 'application') else None
        elif name == 'mxanswerspace':
            if pending is not None and pending['a'] is None: pending['a'] = text2html(a[0])
            pending = None
        elif name == 'mxwriteproof': out.append(slide('proof', unit, text2html(a[0]))); pending = None
    return out


LESSON_TOKENS = re.compile(r'\\subsection\{([^}]*)\}|\\begin\{(keypoint|method)\}\[([^\]]*)\]|\\paragraph\{([^}]*)\}')


def lesson_slides(src, number):
    """Terminale: slides taken straight from the lesson unit C??.{fr,en}.tex (figures already replaced by \\figtok).
    The lesson is the only source (owner, 30 November 2026): its objectives box, then the notes (one slide per prose
    run, key point, method, worked example, pitfall or proof, headed by its subsection), then the research activity.
    Exercises, problems and teacher material are not slides. The same function reads both editions, so the two
    sequences have the same structure by construction (`main` and tests/slides_check.py verify it)."""
    m = re.search(r'\\mxunit(?:\[[^\]]*\])?\{[^}]*\}\{([^}]*)\}', src)
    if not m: raise ValueError('lesson without \\mxunit header')
    ch = src[m.end():]
    nm = re.search(r'\\section\{([^}]*)\}', ch)   # the first section is the course notes
    nx = re.search(r'\\section\{', ch[nm.end():]) if nm else None
    notes = ch[nm.end(): nm.end() + nx.start()] if nm and nx else ''
    act = re.search(r'\\section\{[^}]*\}(.*?)(?=\\section\{)', ch[nm.end() + nx.start():], re.S) if nm and nx else None
    act_title = re.match(r'\\section\{([^}]*)\}', ch[nm.end() + nx.start():]).group(1) if act else ''
    slides = [slide('title', clean_title(m.group(1)), '')]
    obj = re.search(r'\\begin\{keypoint\}\[[^\]]*\](.*?)\\end\{keypoint\}', ch, re.S)
    if obj and obj.start() < (nm.start() if nm else len(ch)): slides.append(slide('goals', '', text2html(obj.group(1))))
    unit = clean_title(nm.group(1)) if nm else ''; i = 0; pending = ''   # prose before the first subsection takes the section title
    def flush():
        nonlocal pending
        t = pending.strip(); pending = ''
        if len(re.sub(r'\s', '', t)) > 20: slides.append(slide('concept', unit, text2html(t)))
    while i < len(notes):
        mm = LESSON_TOKENS.search(notes, i)
        pending += notes[i: mm.start() if mm else len(notes)]
        if not mm: break
        if mm.group(1) is not None: flush(); unit = clean_title(mm.group(1)); i = mm.end()
        elif mm.group(2):
            flush(); k = mm.end(); e0, e1 = env_end(notes, k, mm.group(2))
            slides.append(slide('concept' if mm.group(2) == 'keypoint' else 'method', unit, text2html(notes[k:e0]), None, clean_title(mm.group(3)))); i = e1
        else:
            flush(); k = mm.end(); nxt = LESSON_TOKENS.search(notes, k)
            body = notes[k: nxt.start() if nxt else len(notes)]
            kind = paragraph_kind(mm.group(4))
            slides.append(slide(kind, unit, text2html(body), None, clean_title(mm.group(4)) if kind == 'concept' else None)); i = nxt.start() if nxt else len(notes)
    flush()
    if act: slides.append(slide('activity', clean_title(act_title), text2html(act.group(1))))
    return [x for x in slides if x['k'] == 'title' or x['b'].strip()]


def paragraph_kind(title):
    """The kind of a \\paragraph{...} of a lesson, from the start of its title; the same rule for both editions
    (Piège/Pitfall, Démonstration/Preuve/Proof, Exemple/Example/Worked example): anything else is a concept."""
    t = clean_title(title).lower()
    if re.match(r'(piège|pitfall)', t): return 'error'
    if re.match(r'(démonstration|preuve|proof)', t): return 'proof'
    if re.match(r'(exemples?|examples?|(fully )?worked example)\b', t): return 'example'
    return 'concept'


# ---------------------------------------------------------------- driver
END = '<end of the deck>'   # WIDGETS pattern that places a canvas after the last slide

WTEXT = {
    'quad': (['Trinôme : forme canonique', 'Quadratic: canonical form'], ['Déplacez le sommet S ; tirez le point orange pour changer a. Lisez f, Δ et les racines.', 'Drag the vertex S; pull the orange point to change a. Read f, Δ and the roots.']),
    'fn': (['Fonction à explorer', 'Function explorer'], ['Choisissez le modèle, puis déplacez les points pour lire paramètres et propriétés.', 'Pick the model, then drag the points to read parameters and properties.']),
    'seq': (['Suites : premiers termes', 'Sequences: first terms'], ['Déplacez u₀ et u₁ : la raison et la formule se mettent à jour.', 'Drag u₀ and u₁: the common difference or ratio and the formula update.']),
    'vec': (['Vecteurs : trois points', 'Vectors: three points'], ['Déplacez A, B, C. Testez colinéarité et orthogonalité.', 'Drag A, B, C. Test collinearity and orthogonality.']),
    'tangent': (['Sécante et tangente', 'Secant and tangent'], ['Déplacez M ; rapprochez N de M : la pente de la sécante tend vers f′(a).', 'Drag M; bring N close to M: the secant slope tends to f′(a).']),
    'circle': (['Cercle trigonométrique', 'The unit circle'], ['Déplacez M sur le cercle : cos, sin et la mesure en radians.', 'Drag M around the circle: cos, sin and the measure in radians.']),
    'scatter': (['Nuage et droite de régression', 'Scatter plot and regression line'], ['Déplacez les points : la droite et le coefficient r se recalculent.', 'Drag the points: the line and the coefficient r are recomputed.']),
    'tree': (['Arbre pondéré', 'Weighted tree'], ['Réglez P(A), P_A(B) et P_Ā(B) : les probabilités des chemins s’affichent.', 'Set P(A), P_A(B) and P_Ā(B): path probabilities appear.']),
    'binom': (['Loi binomiale', 'Binomial distribution'], ['Déplacez p, changez n : l’espérance et la variance suivent.', 'Drag p, change n: expectation and variance follow.']),
    'rv': (['Loi d’une variable aléatoire', 'Distribution of a random variable'], ['Modifiez la hauteur des barres : E(X) et V(X) se recalculent.', 'Change the bar heights: E(X) and V(X) are recomputed.']),
    'stats': (['Série statistique', 'A data set'], ['Déplacez les valeurs : moyenne, médiane et quartiles réagissent.', 'Drag the values: mean, median and quartiles react.']),
    'pct': (['Évolutions successives', 'Successive changes'], ['Réglez deux taux : le coefficient global n’est pas la somme.', 'Set two rates: the overall multiplier is not the sum.']),
    'ref': (['Fonctions de référence', 'Reference functions'], ['Choisissez une fonction, déplacez M : image et antécédents.', 'Choose a function, drag M: image and preimages.']),
    'twoway': (['Tableau croisé', 'Two-way table'], ['Déplacez la frontière des lignes et les deux partages : effectifs, fréquences marginales et conditionnelles se mettent à jour. Comparez chaque partage à la ligne pointillée.', 'Drag the row boundary and the two splits: counts, marginal and conditional frequencies update. Compare each split with the dashed line.']),
    'signtable': (['Signe d’un produit', 'Sign of a product'], ['Déplacez la racine de chaque droite sur l’axe et son point de pente : le tableau de signes se reconstruit.', 'Drag the root of each line along the axis and its slope point: the sign table rebuilds itself.']),
    'signtable:quotient': (['Signe d’un quotient', 'Sign of a quotient'], ['Même jeu avec un quotient : la racine du dénominateur est une valeur interdite (double barre).', 'Same game with a quotient: the root of the denominator is excluded (double bar).']),
    'interval': (['Intervalles', 'Intervals'], ['Déplacez les bornes de I et J : intersection et réunion.', 'Drag the ends of I and J: intersection and union.']),
    'integral': (['Aire sous la courbe', 'Area under the curve'], ['Déplacez les bornes a et b, augmentez n : la somme de Riemann tend vers l’intégrale.', 'Drag the bounds a and b, increase n: the Riemann sum tends to the integral.']),
    'limit': (['Limite d’une suite', 'Limit of a sequence'], ['Réglez ε, ℓ et u₀ : à partir du rang N, tous les termes restent dans la bande.', 'Set ε, ℓ and u₀: from rank N on, every term stays inside the band.']),
    'convex': (['Convexité : tangente et corde', 'Convexity: tangent and chord'], ['Déplacez M (tangente), A et B (corde) : comparez la courbe avec ses tangentes et ses cordes.', 'Drag M (tangent), A and B (chord): compare the curve with its tangents and chords.']),
    'complex': (['Plan complexe', 'The complex plane'], ['Déplacez z (et w) : formes algébrique, trigonométrique et exponentielle se mettent à jour.', 'Drag z (and w): algebraic, trigonometric and exponential forms update.']),
    # one caption per mode of the complex widget (audit 2026-10-17): each names only what that mode shows
    'complex:alg': (['Plan complexe', 'The complex plane'], ['Déplacez z : partie réelle, partie imaginaire, conjugué et produit z z̄.', 'Drag z: real part, imaginary part, conjugate and the product z z̄.']),
    'complex:polar': (['Plan complexe', 'The complex plane'], ['Déplacez z : module, argument, formes trigonométrique et exponentielle.', 'Drag z: modulus, argument, trigonometric and exponential forms.']),
    'complex:product': (['Plan complexe', 'The complex plane'], ['Déplacez z et w : les modules se multiplient, les arguments s’ajoutent.', 'Drag z and w: the moduli multiply, the arguments add.']),
    'cquad': (['Racines d’une équation du second degré', 'Roots of a quadratic equation'], ['Déplacez z₁ : hors de l’axe réel, son conjugué est l’autre racine ; sur l’axe, une seconde racine z₂ apparaît.', 'Drag z₁: off the real axis its conjugate is the other root; on the axis a second root z₂ appears.']),
    'roots': (['Racines n-ièmes', 'n-th roots'], ['Déplacez a et choisissez n : les racines n-ièmes de a forment un polygone régulier.', 'Drag a and choose n: the n-th roots of a form a regular polygon.']),
    'modclock': (['Horloge modulo n', 'A clock modulo n'], ['Déplacez a sur l’horloge et réglez n : restes, puissances et inverses modulo n.', 'Drag a around the clock and set n: remainders, powers and inverses modulo n.']),
    'walks': (['Compter les chaînes', 'Counting walks'], ['Déplacez les marques de départ et d’arrivée, choisissez la longueur k : un coefficient de la puissance k de M compte les chaînes.', 'Drag the start and end markers, choose the length k: an entry of the k-th power of M counts the walks.']),
    'markov': (['Chaîne de Markov à deux états', 'A two-state Markov chain'], ['Réglez a₀, p et q : lorsque p + q < 2, la probabilité d’être dans l’état 1 tend vers q/(p+q).', 'Set a₀, p and q: when p + q < 2, the probability of being in state 1 tends to q/(p+q).']),
    'surface3d': (['Surface z = f(x ; y)', 'Surface z = f(x, y)'], ['Déplacez le point au sol ; faites tourner la surface.', 'Drag the floor point; rotate the surface.']),
}
LAB_BODY = ['Une expérience guidée du laboratoire : lisez la mission, manipulez la figure, passez à la suivante avec ◀ ▶ (ou N et P quand la figure a le focus).',
            'A guided experiment from the laboratory: read the mission, handle the figure, move to the next one with ◀ ▶ (or N and P while the figure has focus).']


def lab(ref):
    """A laboratory experiment as a slide widget: `ref` is a lab reference (docs/LAB_DESIGN.md section 6), the slide takes its
    title from the experiment file (the one source of the experiment's name)."""
    return {'type': 'lab', 'ref': ref}


def lab_title(ref):
    """The [fr, en] title of the experiment of a lab reference: in experiments/<id>.js, or else in the file that declares
    `id: "<id>"` (several experiments share a file, like the Euclid section)."""
    eid = ref.split('/')[0]
    own = ROOT / 'site/js/lab/experiments' / (eid + '.js')
    files = [own] if own.exists() else sorted((ROOT / 'site/js/lab/experiments').glob('*.js'))
    for f in files:
        src = f.read_text(encoding='utf8')
        start = re.search(r'\bid:\s*"' + re.escape(eid) + r'"', src)
        if not start: continue
        m = re.search(r'^\s*title:\s*\[\s*"([^"]+)",\s*"([^"]+)"\s*\]', src[start.start():], flags=re.M)
        if m: return [m.group(1), m.group(2)]
    raise SystemExit('build-slides: no title in the experiment of ' + ref)


# (deck id) -> [(regex on the unit title, widget spec)]: the widget slide is inserted after that unit
WIDGETS = {
    'premiere-01': [(r'Geometric sequences', lab('sequences/signs')), (r'Arithmetic sequences', lab('sequences/difference')), (r'Conjecturing a limit', lab('cobweb/steps'))], 'premiere-02': [(r'Three forms', lab('quadratic/vertex')), (r'Discriminant and solving', lab('quadratic/roots')), (r'Sign, inequalities', lab('quadratic/sign'))],
    'premiere-03': [(r'Coordinates, norm', {'type': 'vec'})], 'premiere-04': [(r'Rate of change and secants|Taux de variation et sécantes', lab('derivative/open')), (r'Derivative at a point|Nombre dérivé', lab('derivative/approach')),
                    (r'Tangent and affine|Tangente et approximation', lab('derivative/where')), (r'When differentiability fails|Quand la dérivabilité échoue', lab('derivative/sides'))],
    'premiere-05': [(r'Conditioning: changing|Conditionner : changer', lab('screening/open')), (r'Trees, partitions|Arbres, partitions', {'type': 'tree'}),
                    (r'Trees, partitions|Arbres, partitions', lab('screening/total')), (r'Independence and disjointness|Indépendance et incompatibilité', lab('screening/useless')),
                    (r'Successive trials|Épreuves successives', lab('probability/run')), (r'Simulating and discussing|Simuler et discuter', lab('probability/few'))], 'premiere-07': [(r'Normal vector', {'type': 'vec'})],
    'premiere-08': [(r'Variable, event', {'type': 'rv'}), (r'Samples and observed mean', lab('probability/mean'))], 'premiere-09': [(r'Defining a new function|Définir une fonction nouvelle', {'type': 'fn', 'mode': 'exp', 'modes': ['exp']}),
                    (r'Defining a new function|Définir une fonction nouvelle', lab('euler-exp/open')), (r'Algebraic properties|Propriétés algébriques', lab('exponential/base')),
                    (r'Differentiating and studying|Dériver et étudier', lab('euler-exp/close')), (r'From discrete to continuous|Du discret au continu', lab('exponential/scale')),
                    (r'From discrete to continuous|Du discret au continu', lab('exponential/sequence')), (r'Proving an inequality|Démontrer une inégalité', lab('euler-exp/ten'))],
    'premiere-10': [(r'Wrapping', lab('trig/quadrants')), (r'Sine, cosine and standard values', lab('trig/exact')), (r'Related angles', lab('trig/associated'))],
    'seconde-02': [(r'Collinearity and determinant', lab('vectors/collinear'))], 'seconde-03': [(r'Slope-intercept', lab('line/slope')), (r'Relative positions of two lines', lab('line/direction'))],
    'seconde-04': [(r'Intervals of the real line', {'type': 'interval'})], 'seconde-06': [(r'Square and inverse', {'type': 'ref'}), (r'Affine functions and absolute', lab('line/intercept'))],
    'seconde-07': [(r'Quartiles and box plot', lab('statistics/box')), (r'Adding or removing a value', lab('statistics/outlier'))], 'seconde-09': [(r'Successive changes', {'type': 'pct'})],
    'seconde-10': [(r'Variations of the square', {'type': 'ref'})], 'seconde-12': [(r'Comparing a vector', lab('vectors/collinear'))],
    'seconde-14': [(r'Weighted trees', {'type': 'tree'}), (r'Simulation and the law of large', lab('probability/few')), (r'Conditional probability from a table', {'type': 'twoway', 'n': 400})],
    'stmg-01': [(r'Geometric sequences: recognising', lab('sequences/versus')), (r'Arithmetic sequences: recognising', lab('sequences/difference'))], 'stmg-02': [(r'Functions .*k a\^x|Definition and direction', lab('exponential/base')), (r'Functions .*k a\^x', lab('exponential/scale'))],
    'stmg-03': [(r'Variations and graph', {'type': 'fn', 'mode': 'log', 'modes': ['log']})], 'stmg-04': [(r'Definition and graph of the reciprocal', {'type': 'fn', 'mode': 'inv', 'modes': ['inv']}), (r'Sign and factorisation', {'type': 'signtable'})],
    'stmg-05': [(r'Linear regression', {'type': 'scatter'})], 'stmg-06': [(r'Weighted trees', {'type': 'tree'}), (r'^Conditioning', {'type': 'twoway', 'n': 500})],
    'stmg-07': [(r'Binomial distribution: recognising', lab('probability/run')), (r'Binomial probabilities', lab('probability/read'))],
    # Terminale decks come from the lessons: the pattern is read on the FRENCH unit title and must name one unit
    'terminale-01': [(r'^Raisonnement par récurrence$', lab('cobweb/steps'))], 'terminale-02': [(r'^Calcul vectoriel$', lab('space-lines/param'))],
    'terminale-03': [(r'^Notes de cours$', {'type': 'limit'})], 'terminale-06': [(r'^Convexité$', {'type': 'convex'})],
    'terminale-07': [(r'^Rappels : conditionnement et indépendance$', {'type': 'tree'})], 'terminale-09': [(r'^Droite, plan et vecteur normal$', lab('space-lines/normal'))],
    'terminale-12': [(r'^Sommes et transformations$', {'type': 'rv'})], 'terminale-13': [(r'^Droites paramétrées$', lab('space-lines/param')), (r'^Intersections$', lab('space-lines/parallel'))],
    'terminale-14': [(r'^Cercle et fonctions$', lab('trig/quadrants'))], 'terminale-15': [(r'^Densité et probabilité$', lab('density/open')), (r'^Loi exponentielle$', lab('density/rate')), (r'^Loi normale$', lab('density/band'))], 'terminale-11': [(r'^Aire et primitive$', lab('integral/bound'))],
    'expertes-01': [(r'^Conjugate', {'type': 'complex', 'mode': 'alg'})], 'expertes-02': [(r'^Argument and trigonometric', {'type': 'complex', 'mode': 'polar'}), (r'^Modulus', lab('complex/scale'))],
    'expertes-03': [(r'^Product and arguments', lab('complex/angles')), (r'^Exponential form', lab('trig/exact'))],
    'expertes-04': [(r'^Quadratics with real', {'type': 'cquad'})], 'expertes-05': [(r'roots of unity', {'type': 'roots', 'n': 6})],
    'expertes-06': [(r'^Congruences', {'type': 'modclock', 'mode': 'powers', 'n': 9, 'a': 2})],
    'expertes-07': [(r"^GCD and Euclid's algorithm", lab('euclid/six')), (r"^Bézout's theorem", lab('bezout/find')), (r'^Gauss', {'type': 'modclock', 'mode': 'inverse', 'n': 26, 'a': 7}), (r'^Gauss', lab('bezout/divides'))],
    'expertes-08': [(r'^Fermat', {'type': 'modclock', 'mode': 'powers', 'n': 13, 'a': 2})],
    'expertes-09': [(r'^Inverse and systems', lab('matrix/flat')), (r'^Vocabulary and operations', lab('matrix/columns'))], 'expertes-10': [(r'^Adjacency matrix', {'type': 'walks'})],
    'expertes-11': [(r'^Markov chains', {'type': 'markov'})],
    'premiere-06': [(r'Sign of the derivative and extrema', lab('derivative/where')), (r'^Optimisation', lab('quadratic/vertex'))],
    'seconde-01': [(r'Parity and prime numbers', lab('euler-primes/hunt')), (r'^GCD and irreducible fractions', lab('euclid/six'))],
    'seconde-11': [(r'Two-way tables and marginal', {'type': 'twoway', 'n': 200})],
    'seconde-08': [(r'Sign of an affine expression', {'type': 'signtable'}), (r'Sign of a quotient', {'type': 'signtable', 'mode': 'quotient'})],
}


LESSON_COURSES = ('terminale',)   # courses whose decks are generated from the lesson units only (no hand-written deck)


def unit_runs(slides, key):
    """The consecutive runs of slides that share a unit title: [(first index, last index, title)]."""
    runs = []
    for i, sl in enumerate(slides):
        title = sl['t'][key] if isinstance(sl['t'], list) else sl['t']
        if runs and runs[-1][2] == title: runs[-1][1] = i
        else: runs.append([i, i, title])
    return runs


def add_widgets(cid, slides, problems=None):
    """Insert the canvases of WIDGETS[cid] after the unit they belong to.
    Decks generated from lessons are strict: the pattern is read on the French unit title (the lesson's own language,
    not a translation), must name one unit exactly (never two, never none), and a failure stops the build
    (`problems`) instead of printing a line, so no canvas can silently sit next to the wrong section."""
    strict = any(cid.startswith(c + '-') for c in LESSON_COURSES)
    for rx, spec in WIDGETS.get(cid, []):
        if any(sl.get('k') == 'widget' and sl.get('w') == spec for sl in slides):
            continue
        if strict:
            plain = [i for i, s in enumerate(slides) if s['k'] != 'widget']   # canvases already placed do not shift the units
            runs = [r for r in unit_runs([slides[i] for i in plain], 0) if re.search(rx, r[2] or '')]
            if len(runs) != 1:
                msg = f'{cid}: widget pattern {rx!r} names {len(runs)} units ({[r[2] for r in runs]}); it must name exactly one'
                (problems.append(msg) if problems is not None else sys.exit(msg)); continue
            j = plain[runs[0][1]]
        else:
            # an edition whose French units have no English twin (a deepened French unit, its English edition retained) is
            # matched on its French title: the patterns of such decks name both titles
            idx = [len(slides) - 1] if rx == END else [i for i, s in enumerate(slides) if re.search(rx, s['t'][1] or s['t'][0] or '')]
            # A French-only source has no English heading to match. The existing shared
            # exploration then follows its notes rather than inventing a translation.
            if not idx and slides and not any(s['t'][1] for s in slides): idx = [len(slides) - 1]
            if not idx: print('  no unit for widget', cid, rx); continue
            j = idx[0]
            while j + 1 < len(slides) and slides[j + 1]['t'] == slides[idx[0]]['t']: j += 1
        if spec['type'] == 'lab': t, b = lab_title(spec['ref']), LAB_BODY
        else: t, b = WTEXT.get(f"{spec['type']}:{spec.get('mode')}", WTEXT[spec['type']])
        if cid.startswith('expertes-'):   # brief: experiments give evidence, not proof (audit 2026-10-17)
            b = [b[0] + ' Observer n’est pas démontrer : la preuve est dans le cours.', b[1] + ' Observing is not proving: the proof is in the course.']
        slides.insert(j + 1, {'k': 'widget', 't': t, 'b': b, 'w': spec})
    return slides


MADA_COURSES = ('t10', 't11s', 't12c', 't12d')


def mada_text(cid, course, n, source):
    """A chapter of a Malagasy book in the canonical vocabulary (T10 entry activities inlined; teacher material, figures and
    exercise sections dropped; the books' macros expanded)."""
    base = MADA / ('t12' if course.startswith('t12') else course)
    text = source.read_text(encoding='utf8')
    text = re.sub(r'\\input\{activities/([^}]+)\}', lambda m: (base / 'activities' / (m.group(1) + '.tex')).read_text(encoding='utf8') if (base / 'activities' / (m.group(1) + '.tex')).exists() else '', text)
    defs = mada.macros(*[p.read_text(encoding='utf8') for p in sorted(base.rglob('*.sty')) + sorted(base.glob('*.cls'))])
    title = next(c['title'][0] for c in CATALOG['chapters'] if c['id'] == cid)
    return mada.prepare(text, defs, n, title, t12=course.startswith('t12'))


def files():
    parsers = {
        'premiere': ('chapitres/C{n:02d}', lambda src,n: canonical(attach_solutions(src),n,attach_figures=True,extra={'application':'try','proof':'proof'},skip_sections=r'(MCQ|QCM|Diagnostic|Solutions)',goals_first=True)),
        'seconde': ('s{n:02d}', lambda src,n: canonical(src,n,attach_figures=True)),
        'stmg': ('c{n:02d}', canonical),
        'terminale': ('chapitres/C{n:02d}', lesson_slides),
        'expertes': ('chapitres/C{n:02d}', lambda src,n: canonical(src,n,attach_figures=True,extra={'proof':'proof'},subsections=True,skip_sections=r'(Automatismes|Fluency|Exercices|Exercises|Problème|Problem)$')),
    }
    # Malagasy books (content/tex/mada/<course>/, copied from the owner's Mada-Boky repository): French only, the n-th chapter file
    mada_parser = lambda src, n: canonical(src, n, extra={'proof': 'proof'}, skip_sections=r'(Exercices|Problèmes|Défis|Logique & Algorithmes)')
    t12 = json.loads((MADA / 't12/chapitres.json').read_text(encoding='utf8'))
    for course in ('t12c', 't12d'):   # one source per book chapter, shared by both series: the course lists the book's chapter numbers
        by_number = {c['number']: MADA / 't12' / c['file'] for c in t12['chapters']}
        for chapter in [c for c in CATALOG['chapters'] if c['course'] == course and c.get('number')]:
            yield chapter['id'], course, chapter['number'], by_number[t12['courses'][course][chapter['number'] - 1]], MADA / 't12/none.en.tex', mada_parser
    for course, folder in (('t10', 'chapters'), ('t11s', 'chapitres')):
        names = sorted((MADA / course / folder).glob('*.tex'), key=lambda p: p.name if course == 't10' else re.sub(r'^ch(\d+).*', r'\1', p.name).zfill(3))
        for chapter in [c for c in CATALOG['chapters'] if c['course'] == course and c.get('number')]:
            yield chapter['id'], course, chapter['number'], names[chapter['number'] - 1], MADA / course / 'none.en.tex', mada_parser
    for chapter in CATALOG['chapters']:
        course,n=chapter['course'],chapter['number']
        if course not in parsers or not n:continue
        pattern,parser=parsers[course];base=pattern.format(n=n)
        yield chapter['id'],course,n,SRC/course/(base+'.fr.tex'),SRC/course/(base+'.en.tex'),parser


# Terminale chapters written after the language rule of 11 November 2026: a French lesson only, no English twin
FRENCH_ONLY_LESSONS = {'terminale-15'}

WRAP_AT = 34   # printed width of a display line, in characters of formula (a slide column holds about 40)


def printed(tex):
    """Rough printed width of a formula: a command counts for one character, braces and indices for none."""
    return len(re.sub(r'[{}_^\\s]', '', re.sub(r'\\q?quad', 'xx', re.sub(r'\\[A-Za-z]+', 'x', tex))))


def wrap_display(tex):
    """A single-line display wider than a slide column breaks at its top-level \\quad and \\qquad separators into a
    `gathered` block (lines of at most WRAP_AT printed characters); displays that already have line structure are left
    as written. The lesson keeps its full-width formulas, domain conditions included, so the deck must be able to show them."""
    body = tex[2:-2].strip()
    if printed(body) <= WRAP_AT or re.search(r'\\\\|aligned|gathered|array|cases|matrix|\\left|\\right', body): return tex
    parts, depth, cur, i = [], 0, '', 0
    while i < len(body):
        c = body[i]
        depth += (c == '{') - (c == '}')
        m = re.match(r'\\q?quad(?![A-Za-z])', body[i:]) if depth == 0 and c == '\\' else None
        if m and cur.strip():
            parts.append(cur.strip()); cur = ''; i += m.end(); continue
        cur += c; i += 1
    if cur.strip(): parts.append(cur.strip())
    lines, line = [], ''
    for part in parts:
        if line and printed(line) + printed(part) + 2 > WRAP_AT: lines.append(line); line = part
        else: line = (line + '\\quad ' + part) if line else part
    lines.append(line)
    return tex if len(lines) < 2 else '\\[\\begin{gathered}' + ' \\\\ '.join(lines) + '\\end{gathered}\\]'


def extract_deck(cid, course, n, fr, en, fn):
    """The slides of one deck built from TeX units: ({lang: [slides]}, {lang: [(deck, figure number, code)]}).
    Pure text work (no TeX run); shared by `main` and tests/slides_check.py."""
    sequences, figs = {}, {}
    for lang, source in (('fr', fr), ('en', en)):
        if not source.exists(): continue
        if course in MADA_COURSES: body, figures = extract_figs(mada_text(cid, course, n, source))
        else: body, figures = extract_figs(notation.expand(resolve_counts(inline_includes(source.read_text(encoding='utf8'), SRC / course, lang), lang), lang))
        parsed = fn(body, n); figs[lang] = []
        for slide in parsed:
            slide['b'], refs = fig_tokens(slide['b'])
            if refs: slide['f'] = refs
            if slide['k'] == 'goals' and not slide['t']: slide['t'] = 'Objectifs' if lang == 'fr' else 'Objectives'
            if course in LESSON_COURSES:
                slide['b'] = re.sub(r'\\\[[\s\S]*?\\\]', lambda m: wrap_display(m.group(0)), clean_residue(slide['b']))
            for key in ('a', 'h'):
                if not slide.get(key): slide.pop(key, None)
            for ref in refs: figs[lang].append((cid, ref, figures[ref - 1]))
        sequences[lang] = parsed
    return sequences, figs


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.json'): old.unlink()
    index = []; problems = []; decks = {}; jobs = {}
    # Malagasy decks (French only, no English heading to match): the chapter's laboratory references close the deck
    for c in CATALOG['chapters']:
        if c['course'] in MADA_COURSES and c.get('labs'): WIDGETS.setdefault(c['id'], [(END, lab(ref)) for ref in c['labs']])
    for cid, course, n, fr, en, fn in files():
        sequences, figs = extract_deck(cid, course, n, fr, en, fn)
        for lang, items in figs.items():
            for item in items: jobs.setdefault((course, lang), []).append(item)
        if not sequences: problems.append('missing ' + cid); continue
        combined = combine_sequences(sequences)
        if course in LESSON_COURSES and cid not in FRENCH_ONLY_LESSONS and any('slides' in e for e in combined['editions'].values()):
            problems.append(f'{cid}: the French and English lessons give different slide sequences (kind or number of slides); fix the lesson twin, never the deck')
        combined['slides'] = add_widgets(cid, combined['slides'], problems)
        for edition in combined['editions'].values():
            if 'slides' in edition: edition['slides'] = add_widgets(cid, edition['slides'], problems)
        decks[cid] = {'course': course, 'number': n, **combined, 'kind': 'extracted'}
    for p in sorted((ROOT / 'content/slides').glob('*.json')) if (ROOT / 'content/slides').exists() else []:
        d = normalise_deck(json.loads(p.read_text(encoding='utf8')))
        if d['id'] not in CH: continue
        d['course']=CH[d['id']]['course'];d['number']=CH[d['id']]['number']
        if d['course'] in LESSON_COURSES: problems.append(f'{p.name}: a hand-written deck for a course whose slides come from its lessons; delete it and edit the lesson'); continue
        d['slides'] = add_widgets(d['id'], d['slides']); d['kind'] = 'authored'; decks[d['id']] = d
        for edition in d['editions'].values():
            if 'slides' in edition: edition['slides'] = add_widgets(d['id'], edition['slides'])
        # Authored decks use the notation commands too (\pt{1;2}): print them per language, as for decks built from TeX.
        groups = [d['slides']] + [e['slides'] for e in d['editions'].values() if 'slides' in e]
        for slides in groups:
            for sl in slides:
                for key in ('t', 'b', 'a', 'h'):
                    if isinstance(sl.get(key), list): sl[key] = [notation.expand(x, lang) if x else x for x, lang in zip(sl[key], ('fr', 'en'))]
        # figures of authored decks come from the French draft, aligned by slide index
        dr = ROOT / 'content/slides/draft' / (d['id'] + '.fr.json')
        if dr.exists():
            draft = json.loads(dr.read_text(encoding='utf8'))
            for sl, ds in zip([s for s in d['slides'] if s['k'] != 'widget'], draft['slides']):
                if ds.get('f'): sl['f'] = ds['f']
            for lang in languages(d):
                L = 0 if lang == 'fr' else 1
                for sl in d['editions'][lang].get('slides', d['slides']):
                    for pf, pe in sl.get('f', []):
                        k = pf if lang == 'fr' else pe; jobs.setdefault((d['course'], lang), []).append((d['id'], k, draft['figs' if lang == 'fr' else 'figs_en'][k - 1]))
    rendered = {}
    for (course, lang), js in jobs.items():
        print(f'figures {course} {lang}: {len(js)}'); rendered[(course, lang)] = compile_figs(course, lang, js)
    for cid, d in decks.items():
        course = d['course']
        for lang in languages(d):
            L = 0 if lang == 'fr' else 1
            for sl in d['editions'][lang].get('slides', d['slides']):
                for pair in sl.get('f', []):
                    if (cid, pair[L]) not in rendered.get((course, lang), set()):
                        problems.append(f'{cid}: missing {lang} figure {pair[L]}')
        title = CH[cid]['title'] if cid in CH else d['title']
        for slide in d['slides']:
            if slide['k']=='title': slide['t']=title
        course_meta = next(c for c in CATALOG['courses'] if c['id']==course)
        deck = normalise_deck({'language': course_meta.get('contentLanguage'), 'courseTitle':course_meta['title'], 'id': cid, 'course': course, 'number': d['number'], 'title': title, 'slides': d['slides'], 'editions': d['editions']})
        deck['figureVersion']=hashlib.sha256(b''.join(p.read_bytes() for p in sorted((OUT.parent/'fig').glob(cid+'-*.svg')))).hexdigest()[:16]
        data = json.dumps(deck, ensure_ascii=False, separators=(',', ':')).encode('utf8')
        (OUT / (cid + '.json')).write_bytes(data)
        editions = {lang: {'path': f'slides/data/{cid}.json', 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'slides': len(for_language(deck, lang)['slides'])} for lang in languages(deck)}
        index.append({'id': cid, 'course': course, 'number': d['number'], 'title': title, 'slides': len(d['slides']), 'kind': d['kind'], 'languages': languages(deck), 'editions': editions})
    (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=1))
    print(f'{len(index)} decks, {sum(i["slides"] for i in index)} slides, {sum(1 for d in decks.values() for s in d["slides"] if "f" in s)} slides with figures')
    if problems: print('PROBLEMS:\n' + '\n'.join(problems)); sys.exit(1)


if __name__ == '__main__': main()

