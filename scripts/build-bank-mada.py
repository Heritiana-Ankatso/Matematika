#!/usr/bin/env python3
"""Generate site/js/exercises/bank-mada.js from the TeX source of the T11 S, T10 and T12 C and D books.

Source: content/tex/mada/t11s/chapitres/chNN-*.tex (exercises `\\exo[Title]\\label{t11s-cNN-eMM|pMM}` and their
`\\begin{corrige}...\\label{sol-<id>}` solutions), macros in content/tex/mada/t11s/preambule/bmt-macros.sty.
The text is the author's own: nothing is rewritten. Conversion only:
  - $..$ becomes \\( .. \\) (the site's MathJax delimiters); the book's math macros are expanded to plain TeX;
  - enumerate / itemize / multicols become `parts` when the solution can be split the same way, otherwise one part;
  - layout macros (\\textbf, \\emph, \\label, ~, ...) are stripped; \\ref{<exercise>} becomes the exercise number;
  - an exercise with a figure (tikz, pgfplots, tabular) that is not solvable without it is skipped and listed.
T10: content/tex/mada/t10/chapters/NN-*.tex (`\\begin{exo}[Title \\corrige]{level}`, `\\begin{probleme}`), the teacher solutions
(`\\solutiontitle{Title}`, `\\psolutiontitle`) exist only in content/malagasy/source/t10/solutions/. The two copies of the book differ
in places, so a solution is attached only when the statement is word for word the one it was written for; otherwise the
exercise is skipped and listed. Tabulars become MathJax arrays; algorithms, listings, figures and the hors programme
challenges (`challenge`, no teaching purpose) are skipped. Ids t10-NN-eMM / t10-NN-pMM, titles `Exercice N.M`.
T12 C and D: content/tex/mada/t12/chapitres/chNN-*.tex, `\\begin{exo}[Title]\\label{exo:..}` (end of chapter, the book's own counter gives the
number) and `\\begin{exe}\\label{exe:..}` (exercise inside the lesson, title `Exercice du cours k`), solutions in the `corrige` part (`\\begin{sol}`,
`\\paragraph{Exercice k.}` or `\\subsection*{Exercice k}`), matched by the label they quote, else by the exercise number, else in order when the
numbers of solutions and of exercises agree. The book chapter goes to each series that lists it in chapitres.json: t12c-NN and t12d-NN, in book
order, as in the manifest; a shared chapter gives its exercises to both classes (ids t12c-NN-eMM / t12d-NN-eMM, aMM for the lesson exercises).
Skipped and listed: exercises needing a figure, a tabularx, a reference to a numbered equation, or without a solution. The past papers
(bac/, supplements/) have no place in the bank (no chapter): they are not imported.
Deterministic: same TeX in, same file out. Run: python3 scripts/build-bank-mada.py [--check]
"""
import glob
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_T11S = TEX = os.path.join(ROOT, 'content/tex/mada/t11s')
TEX_T10 = os.path.join(ROOT, 'content/tex/mada/t10')
TEX_T12 = os.path.join(ROOT, 'content/tex/mada/t12')
OLD_T10 = os.path.join(ROOT, 'content/malagasy/source/t10')   # the same book with the teacher solutions, which only exist there
OUT = os.path.join(ROOT, 'site/js/exercises/bank-mada.js')
OUT_INDEX = os.path.join(ROOT, 'site/js/exercises/bank-mada-index.js')
DOMAIN = {'Analyse': 'analyse', 'Algèbre': 'algebre', 'Géométrie': 'geometrie', 'Données et probabilités': 'stats-proba'}
LISTS = ('enumerate', 'itemize')
TRANSPARENT = ('multicols', 'center', 'flushleft', 'quote')   # environments that only lay out their content


# ---------------------------------------------------------------- TeX helpers
def group(s, i):
    """s[i] == '{': return (content, index after the closing brace)."""
    assert s[i] == '{', s[i:i + 20]
    d = 0
    for j in range(i, len(s)):
        c = s[j]
        if c == '\\':
            continue
        if c == '{' and s[j - 1] != '\\':
            d += 1
        elif c == '}' and s[j - 1] != '\\':
            d -= 1
            if d == 0:
                return s[i + 1:j], j + 1
    raise ValueError('unbalanced group')


def strip_comments(s):
    return re.sub(r'(?<!\\)%[^\n]*', '', s)


def load_macros():
    src = strip_comments(open(os.path.join(TEX, 'preambule/bmt-macros.sty'), encoding='utf8').read())
    macros = {}
    for m in re.finditer(r'\\newcommand\{\\(\w+)\}(?:\[(\d)\])?', src):
        body, _ = group(src, m.end())
        macros[m.group(1)] = (int(m.group(2) or 0), body)
    for m in re.finditer(r'\\DeclareMathOperator\{\\(\w+)\}\{([^}]*)\}', src):
        macros[m.group(1)] = (0, '\\operatorname{%s}' % m.group(2))
    return macros


MACROS_T11S = load_macros()
# T10: the macros of content/tex/mada/t10/seconde-mada.cls that occur in maths
MACROS_T10 = {'N': (0, '\\mathbb{N}'), 'Z': (0, '\\mathbb{Z}'), 'D': (0, '\\mathbb{D}'), 'Q': (0, '\\mathbb{Q}'), 'R': (0, '\\mathbb{R}'),
              'vv': (1, '\\overrightarrow{#1}'), 'abs': (1, '\\left|#1\\right|'), 'norme': (1, '\\left\\|#1\\right\\|'),
              'pgcd': (0, '\\operatorname{pgcd}'), 'vrai': (0, '\\mathbf{V}'), 'faux': (0, '\\mathbf{F}'),
              'Vrai': (0, '\\text{Vrai}'), 'Faux': (0, '\\text{Faux}')}
MACROS = MACROS_T11S


def load_macros_t12():
    """T12 C and D: the \\newcommand / \\renewcommand / \\providecommand of the book's style file and of the chapters."""
    macros = {}
    files = [os.path.join(TEX_T12, 'preambule/FotsySyMainty.sty')] + sorted(glob.glob(os.path.join(TEX_T12, 'chapitres/ch*.tex')))
    for f in files:
        src = strip_comments(open(f, encoding='utf8').read())
        for m in re.finditer(r'\\(newcommand|renewcommand|providecommand)\*?\{\\(\w+)\}(?:\[(\d)\])?\s*(?=\{)', src):
            try:
                body, _ = group(src, m.end())
            except ValueError:
                continue
            if m.group(1) != 'providecommand' or m.group(2) not in macros:   # \\providecommand keeps the first definition
                macros[m.group(2)] = (int(m.group(3) or 0), body)
        for m in re.finditer(r'\\DeclareMathOperator\{\\(\w+)\}\{([^}]*)\}', src):
            macros[m.group(1)] = (0, '\\operatorname{%s}' % m.group(2))
    # a layout macro of the book (boxes, tikz, conditionals) is never expanded in a formula
    return {k: v for k, v in macros.items() if not re.search(r'\\begin|\\if|\\draw|\\clip|\\color', v[1]) and k not in ('arraystretch', 'Oij')}


MACROS_T12 = load_macros_t12()
LAX = (MACROS_T10, MACROS_T12)   # the books whose text is cleaned with the T10 rules (no dash, spacing macros)


def lax():
    return any(MACROS is m for m in LAX)


def expand(math):
    """Expand the book's macros in a math string (outermost first, repeated until stable)."""
    for _ in range(8):
        out, i, changed = [], 0, False
        while i < len(math):
            m = re.compile(r'\\([A-Za-z]+)' if MACROS is MACROS_T12 else r'\\(\w+)').match(math, i)
            if m and m.group(1) in MACROS:
                n, body = MACROS[m.group(1)]
                j, args = m.end(), []
                for _k in range(n):
                    while j < len(math) and math[j] == ' ':
                        j += 1
                    if math[j] == '{':
                        a, j = group(math, j)
                    else:
                        a, j = math[j], j + 1
                    args.append(a)
                for k, a in enumerate(args):
                    body_k = body.replace('#%d' % (k + 1), a.replace('\\', '\\\\') if MACROS is MACROS_T11S else a)   # (T11 S output kept as committed)
                    body = body_k
                if MACROS is MACROS_T12 and body[:1].isalpha() and out and re.search(r'\\[A-Za-z]+$', out[-1]):
                    body = ' ' + body   # \times followed by a macro that starts with a letter: keep them apart
                out.append('{%s}' % body if False else body)
                if n == 0 and j < len(math) and math[j] == ' ':
                    j += 1
                i, changed = j, True
            elif m:
                out.append(m.group(0)); i = m.end()
            else:
                out.append(math[i]); i += 1
        math = ''.join(out)
        if not changed:
            break
    math = re.sub(r'\\lim(?![A-Za-z])(?!\\limits)', r'\\lim\\limits', math)
    return re.sub(r'\s+', ' ', math).strip()


MATH_ENVS = ('align', 'align*', 'equation', 'equation*', 'gather', 'gather*', 'eqnarray', 'eqnarray*')


def split_math(s):
    """[('t', text) | ('m', inline math) | ('d', display math)] from a TeX string."""
    out, i, buf = [], 0, []

    def flush():
        if buf:
            out.append(('t', ''.join(buf))); buf.clear()
    while i < len(s):
        if s.startswith('\\$', i):
            buf.append('\\$'); i += 2
        elif s.startswith('$$', i):
            j = s.index('$$', i + 2); flush(); out.append(('d', s[i + 2:j])); i = j + 2
        elif s[i] == '$':
            j = i + 1
            while s[j] != '$' or s[j - 1] == '\\':
                j += 1
            flush(); out.append(('m', s[i + 1:j])); i = j + 1
        elif s.startswith('\\[', i):
            j = s.index('\\]', i); flush(); out.append(('d', s[i + 2:j])); i = j + 2
        elif s.startswith('\\(', i):
            j = s.index('\\)', i); flush(); out.append(('m', s[i + 2:j])); i = j + 2
        else:
            m = re.compile(r'\\begin\{(%s)\}' % '|'.join(re.escape(e) for e in MATH_ENVS)).match(s, i)
            if m:
                e = m.group(1)
                j = s.index('\\end{%s}' % e, i)
                inner = s[m.end():j].replace('&', '&').strip()
                flush(); out.append(('d', '\\begin{aligned}%s\\end{aligned}' % re.sub(r'\s*\\\\\s*$', '', inner)))
                i = j + len('\\end{%s}' % e)
            else:
                buf.append(s[i]); i += 1
    flush()
    return out


class Skip(Exception):
    pass


ACCENT = {"'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308'}


def accents(s):
    """TeX accents (\\'e, \\`{a}, \\^\\i, \\"o, \\c{c}) to Unicode, anywhere in the string."""
    def one(m):
        letter = m.group(2) or m.group(3)
        return unicodedata.normalize('NFC', ('i' if letter == '\\i' else letter) + ACCENT[m.group(1)])
    s = re.sub(r'\\([`\'^"])(?:\{(\\i|[A-Za-z])\}|(\\i|[A-Za-z]))', one, s)
    return re.sub(r'\\c(?:\s*\{([cC])\}|\s+([cC]))', lambda m: 'ç' if (m.group(1) or m.group(2)) == 'c' else 'Ç', s)


def unwrap_format(s):
    """\\textbf{..}, \\emph{..} ... around text that may hold maths: keep the content (the layout is lost, the words stay)."""
    pat = re.compile(r'\\(?:textbf|emph|textit|textsc|underline|texttt|textsuperscript|textcolor\{[^{}]*\})\{')
    while True:
        m = pat.search(s)
        if not m:
            break
        try:
            inner, j = group(s, m.end() - 1)
        except ValueError:
            raise Skip('accolades déséquilibrées dans un style de texte')
        s = s[:m.start()] + inner + s[j:]
    return s


def no_dash(t):
    """The site writes no em or en dash (owner rule): ' — ' becomes ' : ', a dash inside a word or a range becomes a hyphen."""
    t = re.sub(r'\s[—–]\s', ' : ', t)
    return re.sub(r'[—–]', '-', t)


def ref_of(refs, key):
    v = refs.get(key)
    if v is None:
        if MACROS is MACROS_T11S:
            return '?'
        if re.fullmatch(r'(?:exo|prob):\d+\.\d+', key):
            return key.split(':')[1]   # the book numbers its exercises chapter.k, as the titles of the bank do
        raise Skip('renvoi non résolu : ' + key)
    return v


def text_clean(t, refs, where):
    """Layout macros of a text (non-math) segment."""
    t = re.sub(r'\\label\{[^}]*\}|\\phantomsection|\\index\{[^{}]*\}', '', t)
    t = re.sub(r'\\(?:computer|logiq|algo|logicoalgo)\b\s*(?:\\ )?', '', t)
    if lax():
        t = re.sub(r'\\(?:enspace|quad|qquad)(?![A-Za-z])\s*', ' ', t)
        t = re.sub(r'\\(?:small|footnotesize|normalsize|large)(?![A-Za-z])\s*', '', t).replace('\\textquotesingle', "'")
        t = t.replace('\\trollface', '').replace('\\vrai', 'V').replace('\\faux', 'F').replace('\\Vrai', 'Vrai').replace('\\Faux', 'Faux')
    t = t.replace('\\og', '\u00ab\u202f').replace('\\fg', '\u202f\u00bb').replace('\\checkmark', '\u2713').replace('\\euro', '\u20ac')
    t = re.sub(r'\\(?:textsuperscript|texttt|textcolor\{[^{}]*\})\{([^{}]*)\}', r'\1', t)
    t = re.sub(r'\\ref\{([^}]*)\}', lambda m: ref_of(refs, m.group(1)), t)
    for _ in range(4):
        t = re.sub(r'\\(?:textbf|emph|textit|textsc|underline|mbox|textrm)\{([^{}]*)\}', r'\1', t)
    t = re.sub(r'\\(?:noindent|medskip|bigskip|smallskip|par|centering|hfill|newline)\b\s*', ' ', t)
    t = re.sub(r'\\vspace\*?\{[^}]*\}', ' ', t)
    t = t.replace('\\ldots', '…').replace('\\dots', '…').replace('\\%', '%').replace('\\&', '&').replace('\\#', '#').replace('\\_', '_').replace('\\$', '$')
    t = t.replace('---', '—').replace('--', '–').replace('~', '\u00a0').replace('\\,', '\u202f').replace('\\ ', ' ').replace('\\\\', ' ')
    t = re.sub(r'``|\'\'', '"', t)
    t = t.replace('{}', '')
    boxed = []
    if MACROS is MACROS_T12:   # \boxed typed in text mode: a framed formula, kept aside while the text is checked
        def keep(m):
            boxed.append('\\(\\boxed{%s}\\)' % m.group(1))
            return '\x01%d\x02' % (len(boxed) - 1)
        t = re.sub(r'\\boxed\{((?:[^{}]|\{[^{}]*\})*)\}', keep, t)
    if lax():
        t = no_dash(t)
    if re.search(r'\\[A-Za-z]+', t) or re.search(r'[{}]', t):
        raise Skip('commande TeX non convertie dans le texte (%s) : %s' % (where, re.findall(r'\\[A-Za-z]+|[{}]', t)[:3]))
    return re.sub('\x01(\\d+)\x02', lambda m: boxed[int(m.group(1))], t) if boxed else t


def render(s, refs, where='énoncé'):
    parts = []
    s = accents(s)
    if lax():
        s = unwrap_format(re.sub(r'\{(\$[^$]*\$)\}', r'\1', s))   # {$[AB]$}: a group that only protects the brackets
    for kind, v in split_math(s):
        if kind == 't':
            parts.append(text_clean(v, refs, where))
        else:
            m = expand(v)
            if re.search(r'\\(tikz|draw|node|includegraphics)\b', m):
                raise Skip('figure')
            parts.append('\\(%s\\)' % m if kind == 'm' else '\\[%s\\]' % m)
    return re.sub(r'[ \t]*\n[ \t]*', ' ', re.sub(r'[ \t]{2,}', ' ', ''.join(parts))).strip()


# ---------------------------------------------------------------- structure
def find_env(s, name, start=0):
    """First \\begin{name}[opt] ... \\end{name} (nested aware): (begin, body_start, end_index_after)."""
    m = re.compile(r'\\begin\{%s\}' % re.escape(name)).search(s, start)
    if not m:
        return None
    d, pos = 1, m.end()
    tok = re.compile(r'\\(begin|end)\{%s\}' % re.escape(name))
    while d:
        t = tok.search(s, pos)
        if not t:
            raise ValueError('unclosed ' + name)
        d += 1 if t.group(1) == 'begin' else -1
        pos = t.end()
        last = t
    return m.start(), m.end(), pos, last.start()


def items_of(body):
    """Top-level \\item split of a list body: [text]."""
    out, d, i, cur, started = [], 0, 0, [], False
    tok = re.compile(r'\\begin\{(?:enumerate|itemize)\}|\\end\{(?:enumerate|itemize)\}|\\item\b')
    last = 0
    for t in tok.finditer(body):
        w = t.group(0)
        if w.startswith('\\begin'):
            d += 1
        elif w.startswith('\\end'):
            d -= 1
        elif d == 0:
            if started:
                out.append(body[last:t.start()])
            started, last = True, t.end()
    if started:
        out.append(body[last:])
    pre = body[:body.find('\\item')] if '\\item' in body else body
    return pre, [x.strip() for x in out]


def label_style(optargs):
    return re.search(r'label=\\textbf\{\\(\w+)\*\)?', optargs or '') or re.search(r'label=\\(\w+)\*', optargs or '')


def unwrap(s):
    """Remove layout-only environments (multicols with its {n}, center)."""
    s = re.sub(r'\\begin\{multicols\}\{\d+\}|\\end\{multicols\}|\\begin\{(?:center|flushleft)\}|\\end\{(?:center|flushleft)\}', ' ', s)
    return s


def list_split(s):
    """(intro, [items], tail) when s holds exactly one top-level list, else None."""
    s = unwrap(s)
    f = None
    for name in LISTS:
        r = find_env(s, name)
        if r and (f is None or r[0] < f[0]):
            f = r + (name,)
    if not f:
        return None
    b, bs, e, es, name = f
    body = s[bs:es]
    body = re.sub(r'^\s*\[[^\]]*\]', '', body)
    pre, items = items_of(body)
    if not items:
        return None
    return s[:b], items, s[e:]


def flatten_nested(item, refs):
    """Inline an item that holds a nested list as: text a) ... b) ..."""
    ls = list_split(item)
    if not ls:
        return item
    intro, items, tail = ls
    letters = 'abcdefghijklmnopqrstuvwxyz'
    inner = ' '.join('%s) %s' % (letters[k], flatten_nested(x, refs)) for k, x in enumerate(items))
    if MACROS is MACROS_T12:
        tail = flatten_nested(tail, refs)   # a second list after the first one
    return '%s %s %s' % (intro, inner, tail)


def parse_file(path):
    s = strip_comments(open(path, encoding='utf8').read())
    num = re.search(r'ch(\d\d)-', os.path.basename(path)).group(1)
    ch = re.search(r'\\bmtchapitre\{(.*?)\}\{', s, re.S)
    title = ' '.join(ch.group(1).split())
    domain = DOMAIN[re.search(r'\}\{([^{}]+)\}\s*\n', s[ch.end():ch.end() + 800] + '\n').group(1)] if False else None
    m = re.search(r'\\bmtchapitre\{', s)
    _, j = group(s, m.end() - 1); _, j = group(s, j); dom, j = group(s, j)
    domain = DOMAIN[dom.strip()]
    # solutions by label sol-<id>
    sols = {}
    for m in re.finditer(r'\\begin\{corrige\}(?:\[[^\]]*\])?\\label\{sol-([^}]+)\}', s):
        r = find_env(s, 'corrige', m.start())
        sols[m.group(1)] = s[m.end():r[3]].strip()
    # exercises, in document order: the book's counter numbers every \exo
    exos = []
    for m in re.finditer(r'\\exo(?:\[([^\]]*)\])?\\label\{([^}]+)\}', s):
        exos.append((m, m.group(1), m.group(2)))
    return num, title, domain, s, exos, sols


def statement_end(s, start):
    m = re.compile(r'\\exo\b|\\begin\{corrige\}|\\end\{entrainement\}|\\section|\\begin\{(?!enumerate|itemize|multicols|center|flushleft|tikzpicture|axis|array|tabular|align|equation|gather|aligned|cases|pmatrix|matrix)\w+\}|\\ifbmtprof').search(s, start)
    return m.start() if m else len(s)


def cell(c):
    """One tabular cell as math: text between \\text{}, maths as is."""
    c = re.sub(r'\\rowcolor(?:\[[^\]]*\])?\{[^{}]*\}|\\cellcolor\{[^{}]*\}', '', c)
    out = []
    for kind, v in split_math(accents(c)):
        if kind == 't':
            v = v.replace('~', ' ').replace('\\%', '%').replace('\\checkmark', '\u2713').replace('\\ldots', '…').replace('---', '—').replace('--', '–')
            v = no_dash(v)
            v = re.sub(r'\\(?:enspace|quad)(?![A-Za-z])|\\,', ' ', v).replace('\\vrai', 'V').replace('\\faux', 'F')
            if re.search(r'\\[A-Za-z]|[{}\\]', v):
                raise Skip('commande TeX dans une cellule de tableau : %s' % v.strip()[:40])
            v = re.sub(r'\s+', ' ', v).replace('%', '\\%')
            if v.strip():
                out.append('\\text{%s}' % v.strip().replace('#', '\\#'))
        else:
            out.append(v)
    return ' '.join(out)


def tabulars(s):
    """T10: each tabular becomes a display array (MathJax); rules become \\hline."""
    s = re.sub(r'\\renewcommand\{\\arraystretch\}\{[^{}]*\}|\\begin\{center\}|\\end\{center\}', ' ', s)
    while True:
        m = re.search(r'\\begin\{tabular\}(?:\[[a-z]\])?', s)
        if not m:
            return s
        spec, j = group(s, m.end())
        e = s.index('\\end{tabular}', j)
        body = s[j:e]
        if not re.fullmatch(r'[lcr|]+', spec):
            raise Skip('tableau aux colonnes non reproductibles (%s)' % spec)
        if re.search(r'\\multicolumn|\\multirow|\\cline|\\cmidrule', body):
            raise Skip('tableau avec cellules fusionnées')
        body = re.sub(r'\\(?:toprule|midrule|bottomrule)', r'\\hline', body)
        rows = []
        for r in re.split(r'\\\\(?![A-Za-z])', body):
            lead = ''
            while True:
                mm = re.match(r'\s*\\hline', r)
                if not mm:
                    break
                lead += '\\hline '
                r = r[mm.end():]
            if not r.strip():
                rows.append(lead.strip())
                continue
            rows.append(lead + ' & '.join(cell(c) for c in r.split('&')))
        arr = '\\[\\begin{array}{%s} %s \\end{array}\\]' % (spec, ' \\\\ '.join(x for x in rows if x).replace('\\hline \\\\', '\\hline'))
        s = s[:m.start()] + arr + s[e + len('\\end{tabular}'):]


FIG = r'\\begin\{(tikzpicture|axis|tabular|figure|algorithm|lstlisting)\}|\\includegraphics'


def t12_pre(s):
    """T12 markup that the generic converter does not know: guillemets typed << >>, \\fbox of a formula, \\Oij, the brace of a system written as a
    tabular or as multiform inside a display, description lists, minipage and center."""
    s = re.sub(r'\\\\\[[^\]\n]*(?:baselineskip|ex|em|pt|cm|mm)\]', ' ', s)   # a line break with its spacing
    s = re.sub(r'<<\s*', '\u00ab\u202f', s)
    s = re.sub(r'\s*>>', '\u202f\u00bb', s)
    while True:
        m = re.search(r'\\fbox\{', s)
        if not m:
            break
        inner, j = group(s, m.end() - 1)
        im = re.fullmatch(r'\s*\$([^$]*)\$\s*', inner)
        s = s[:m.start()] + ('$\\boxed{%s}$' % im.group(1) if im else inner) + s[j:]
    s = re.sub(r'\\Oij(?![A-Za-z])\s?', lambda m: '$(O ; \\vec{\\imath}, \\vec{\\jmath})$ ', s)
    s = re.sub(r'\\begin\{displaymath\}', lambda m: '\\[', re.sub(r'\\end\{displaymath\}', lambda m: '\\]', s))

    def brace(m):   # the brace of a system or of a piecewise function, written as a tabular
        rows = [r for r in re.split(r'\\\\(?![A-Za-z])', m.group(3)) if r.strip()]
        return m.group(1) + '\\begin{array}{%s}' % m.group(2) + ' \\\\ '.join(' & '.join(cell(c) for c in r.split('&')) for r in rows) + '\\end{array}'
    s = re.sub(r'(\\left\\lbrace\s*)\\begin\{tabular\}\{([lcr]+)\}(.*?)\\end\{tabular\}', brace, s, flags=re.S)
    s = re.sub(r'\\begin\{multiform\}', lambda m: '\\left\\lbrace\\begin{array}{l}', s)
    s = re.sub(r'\\end\{multiform\}', lambda m: '\\end{array}\\right.', s)
    s = re.sub(r'\\begin\{table\}(?:\[[^\]]*\])?|\\end\{table\}|\\centering\b', ' ', s)
    while True:   # \adjustbox{max width=\linewidth}{tabular}: only a layout wrapper
        m = re.search(r'\\adjustbox\{[^{}]*\}\{', s)
        if not m:
            break
        inner, j = group(s, m.end() - 1)
        s = s[:m.start()] + inner + s[j:]
    s = re.sub(r'\\begin\{minipage\}(?:\[[^\]]*\])?\{[^{}]*\}|\\end\{minipage\}|\\begin\{center\}|\\end\{center\}', ' ', s)
    # a description list (Partie A, Partie B; A : and B : of a dialogue) becomes paragraphs that start with their label
    in_desc = re.search(r'\\begin\{description\}', s)
    s = s.replace('\\begin{description}', ' ').replace('\\end{description}', ' ')
    return re.sub(r'\\item\[([^\]]*)\]', lambda m: ' \\textbf{%s} ' % m.group(1), s) if in_desc else s


def convert(stmt, sol, refs):
    """(intro, parts) from the raw TeX of a statement and of its solution; Skip when it cannot be done faithfully."""
    if MACROS is MACROS_T12:
        if 'tabularx' in stmt + sol:
            raise Skip('tableau tabularx non reproductible')
        stmt, sol = t12_pre(stmt), t12_pre(sol)
    if lax():
        stmt, sol = tabulars(stmt), tabulars(sol)
    if re.search(FIG, stmt):
        raise Skip('figure, tableau ou algorithme dans l\u2019énoncé')
    if re.search(FIG, sol):
        # a figure in the solution only illustrates it: replaced by a short note, the statement stays whole
        sol = re.sub(r'(?:\\begin\{center\})?\s*\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}\s*(?:\\end\{center\})?', ' [Figure non reproduite ici.] ', sol, flags=re.S)
        if re.search(FIG, sol):
            raise Skip('figure, tableau ou algorithme dans la correction')
    ls = list_split(stmt)
    parts = []
    if ls and not ls[2].strip():
        intro, items, _ = ls
        ls_sol = list_split(sol)
        sub = None
        if ls_sol and len(ls_sol[1]) == len(items) and not ls_sol[2].strip():
            sub = ls_sol
        if sub and len(items) > 1:
            pre = sub[0].strip()
            for q, a in zip(items, sub[1]):
                parts.append({'q': render(flatten_nested(q, refs), refs), 'a': render(flatten_nested(a, refs), refs, 'correction')})
            if pre:
                parts[0]['a'] = render(pre, refs, 'correction') + ' ' + parts[0]['a']
        else:
            letters = 'abcdefghijklmnopqrstuvwxyz'
            body = ' '.join('%s) %s' % (letters[i], flatten_nested(x, refs)) for i, x in enumerate(items)) if len(items) > 1 else flatten_nested(items[0], refs)
            parts.append({'q': render(body, refs), 'a': render(flatten_nested(sol, refs), refs, 'correction')})
        intro_t = render(intro, refs)
    else:
        intro_t = ''
        parts.append({'q': render(flatten_nested(stmt, refs), refs), 'a': render(flatten_nested(sol, refs), refs, 'correction')})
    if not parts or any(not p['q'] or not p['a'] for p in parts):
        raise Skip('énoncé ou correction vide')
    return intro_t, parts


# ---------------------------------------------------------------- T11 S: \exo[Title]\label{..} and \begin{corrige}\label{sol-..}
def records_t11s():
    files = sorted(glob.glob(os.path.join(TEX_T11S, 'chapitres/ch*.tex')))
    parsed = [parse_file(f) for f in files]
    refs = {}
    for num, title, domain, s, exos, sols in parsed:   # LaTeX counter: all \exo of a chapter, in order
        for k, (m, t, label) in enumerate(exos, 1):
            refs[label] = str(k)
    recs = []
    for num, title, domain, s, exos, sols in parsed:
        for k, (m, otitle, label) in enumerate(exos, 1):
            mm = re.fullmatch(r't11s-c%s-([ep])(\d\d)' % num, label)
            if not mm:
                continue   # automatismes / activités: not worked exercises of the bank
            kind = mm.group(1)
            recs.append({'cls': 't11s', 'cid': 't11s-%s' % num, 'label': label, 'domain': domain, 'level': 2 if kind == 'e' else 3,
                         'n': refs[label], 'title': otitle.strip() if otitle else '', 'stmt': s[m.end():statement_end(s, m.end())],
                         'sol': sols.get(label), 'kind': kind})
    return recs, refs


# ---------------------------------------------------------------- T10: \begin{exo}[Title \corrige]{d} ... \end{exo}, solutions \solutiontitle{Title}
T10_DOMAIN = {'01': 'algebre', '02': 'algebre', '03': 'nombres', '04': 'algebre', '05': 'geometrie', '06': 'geometrie', '07': 'fonctions', '08': 'geometrie', '09': 'stats-proba'}
T10_ICONS = r'\\(?:logicoalgo|logiq|algo|computer)\b\s*(?:\\ )?|\\corrige[P]?\b|\\index\{[^{}]*\}|\\needspace\{[^{}]*\}|\\addcontentsline\{[^{}]*\}\{[^{}]*\}\{[^{}]*\}'


def t10_envs(s):
    """[(env, title, diff, body)] for the exo / probleme environments of a T10 chapter, in order (challenges are not listed)."""
    out = []
    for m in re.finditer(r'\\begin\{(exo|probleme)\}\[', s):
        d, j = 0, m.end()
        while not (s[j] == ']' and d == 0):
            d += {'{': 1, '}': -1}.get(s[j], 0)
            j += 1
        title = s[m.end():j]
        diff, k = group(s, j + 1)
        e = s.index('\\end{%s}' % m.group(1), k)
        out.append((m.group(1), title, int(diff), s[k:e]))
    return out


def t10_solutions(s):
    """[(kind, title, body)] in order: \\solutiontitle (exercise) and \\psolutiontitle (problem), up to the next one or the challenges."""
    s = s.split("\\subsection*{D\\'efis}")[0]
    marks = [(m.start(), m.end(), 'p' if m.group(1) else 'e') for m in re.finditer(r'\\(p?)solutiontitle\{', s)]
    out = []
    for k, (a, b, kind) in enumerate(marks):
        title, j = group(s, b - 1)
        end = marks[k + 1][0] if k + 1 < len(marks) else len(s)
        body = re.sub(r'\\subsection\*\{[^{}]*\}', '', s[j:end])
        out.append((kind, title, body.strip()))
    return out


def t10_norm(x):
    return re.sub(r'\s+', ' ', re.sub(T10_ICONS, '', x)).strip()


def t10_key(title):
    return re.sub(r'[^a-z0-9]', '', t10_norm(title).lower().replace("\\'", '').replace('\\`', '').replace('\\^', ''))


def take(items, ok):
    """First item satisfying ok, removed from the list (a title that repeats is used in order)."""
    for i, x in enumerate(items):
        if ok(x):
            return items.pop(i)
    return None


def records_t10():
    recs = []
    ch_no = {}
    chapters = sorted(glob.glob(os.path.join(TEX_T10, 'chapters/*.tex')))
    for f in chapters:
        for m in re.finditer(r'\\label\{(chap:[^}]*)\}', open(f, encoding='utf8').read()):
            ch_no[m.group(1)] = str(int(os.path.basename(f)[:2]))
    for f in chapters:
        base = os.path.basename(f)
        num, cid = base[:2], 't10-' + base[:2]
        raw = open(f, encoding='utf8').read()
        env = t10_envs(strip_comments(raw))
        old = t10_envs(strip_comments(open(os.path.join(OLD_T10, 'chapters', base), encoding='utf8').read()))
        sols = t10_solutions(strip_comments(open(os.path.join(OLD_T10, 'solutions', base), encoding='utf8').read()))
        for kind, name in (('e', 'exo'), ('p', 'probleme')):
            envs = [e for e in env if e[0] == name]
            olds = [e for e in old if e[0] == name]
            pool = [x for x in sols if x[0] == kind]
            olsol = [(o, take(pool, lambda x, o=o: t10_key(x[1]) == t10_key(o[1]))) for o in olds]   # each old exercise with its solution (by title)
            for k, (_, title, diff, body) in enumerate(envs, 1):
                rec = {'cls': 't10', 'cid': cid, 'label': '%s-%s%02d' % (cid, kind, k), 'domain': T10_DOMAIN[num], 'level': diff,
                       'n': '%d.%d' % (int(num), k), 'kind': kind, 'title': t10_norm(title), 'stmt': t10_norm(body), 'sol': None, 'why': None}
                # the solution belongs to the exercise whose statement is the same word for word in the older copy of the book
                hit = next(((o, s_) for o, s_ in olsol if t10_norm(o[3]) == t10_norm(body)), None)
                if hit is None:
                    twin = any(t10_key(o[1]) == t10_key(title) for o, _ in olsol)
                    rec['why'] = ('énoncé de content/tex/mada/t10 différent de celui sur lequel la correction (content/malagasy/source/t10) est écrite' if twin
                                  else 'pas de correction dans le source (exercice absent de la version des corrigés)')
                elif hit[1] is None:
                    rec['why'] = 'pas de correction dans le source'
                else:
                    olsol.remove(hit)
                    rec['sol'] = t10_norm(hit[1][2])
                recs.append(rec)
        for k in range(len(re.findall(r'\\begin\{challenge\}', strip_comments(raw)))):
            recs.append({'cls': 't10', 'cid': cid, 'label': '%s-defi%02d' % (cid, k + 1), 'why': 'défi hors programme, non exigible (non repris)'})
    return recs, ch_no


# ---------------------------------------------------------------- T12 C and D: \begin{exo}[Title]\label{exo:..} (end of chapter), \begin{exe}\label{exe:..} (in the lesson), solutions in \begin{corrige}
# domain of each book chapter; the series come from content/tex/mada/t12/chapitres.json
T12_DOMAIN = {1: 'nombres', 2: 'stats-proba', 3: 'algebre', 4: 'algebre', 5: 'geometrie', 6: 'geometrie', 7: 'geometrie', 8: 'analyse',
              9: 'analyse', 10: 'analyse', 11: 'stats-proba', 12: 'analyse', 13: 'analyse'}
T12_REF = r'\\ref\{((?:exo|exe):[^}]*)\}'


def t12_series():
    """{book chapter: {'t12c': 't12c-NN', 't12d': 't12d-NN'}}: the chapters of each series, in book order (as in the manifest)."""
    d = json.load(open(os.path.join(TEX_T12, 'chapitres.json'), encoding='utf8'))
    out, count = {}, {'C': 0, 'D': 0}
    for c in d['chapters']:
        out[c['number']] = {}
        for ser in c['series']:
            count[ser] += 1
            out[c['number']]['t12' + ser.lower()] = 't12%s-%02d' % (ser.lower(), count[ser])
    return out


def t12_envs(s, name):
    """[(start, title, label, body)] of every \\begin{name}[Title]\\label{..} ... \\end{name}."""
    out = []
    for m in re.finditer(r'\\begin\{%s\}' % name, s):
        e = s.index('\\end{%s}' % name, m.end())
        j, title = m.end(), ''
        while s[j] in ' \t':
            j += 1
        if s[j] == '[':
            d, k = 0, j
            while not (s[k] == ']' and d == 0):
                d += {'{': 1, '}': -1}.get(s[k], 0)
                k += 1
            title, j = s[j + 1:k], k + 1
        lab = re.search(r'\\label\{([^}]*)\}', s[j:e])
        out.append((m.start(), title, lab.group(1) if lab else None, s[j:e]))
    return out


def t12_blocks(s):
    """The solutions of the corrige part, in order: [{'ref': label or None, 'num': exercise number or None, 'body': TeX}]."""
    a = s.find('\\begin{corrige}')
    if a < 0:
        return []
    s = s[a + len('\\begin{corrige}'):s.index('\\end{corrige}')]
    marks = [(m.start(), m.end(), 'sol', s.index('\\end{sol}', m.end())) for m in re.finditer(r'\\begin\{sol\}', s)]
    marks += [(m.start(), m.end(), int(m.group(1)), None) for m in re.finditer(r'\\(?:paragraph|subsection\*)\{Exercice (\d+)\.?\}', s)]
    marks.sort()
    out = []
    for k, (a0, b0, kind, e) in enumerate(marks):
        ref, num = None, None
        if kind == 'sol':
            body = s[b0:e]
            m = re.match(r'\s*\[', body)
            if m:   # \begin{sol}[Exercice~\ref{..}]
                d, i = 0, m.end() - 1
                while True:
                    d += {'[': 1, ']': -1}.get(body[i], 0)
                    if d == 0:
                        break
                    i += 1
                r = re.search(T12_REF, body[:i])
                ref, body = (r.group(1) if r else None), body[i + 1:]
            else:       # \begin{sol} (Exercice \ref{..}.)   or   (Solution de l'Exercice \ref{..})
                body = re.sub(r'\\label\{[^}]*\}', '', body)
                m = re.match(r"\s*(?:~\s*\\\\\s*)?(?:\((?:Solution de l')?[Ee]xercice~?\s*" + T12_REF + r"[^()]{0,24}\)|Solution de l'[Ee]xercice~?\s*" + T12_REF + r'\s*\.)\.?', body)
                if m:
                    ref, body = m.group(1) or m.group(2), body[m.end():]
        else:
            end = marks[k + 1][0] if k + 1 < len(marks) else len(s)
            body, num = s[b0:end], kind
            body = re.sub(r'\\end\{sol\}\s*$', '', body)
        body = re.sub(r'^\s*(?:~\s*(?:\\\\|\\newline)\s*)+', '', body).strip()
        out.append({'ref': ref, 'num': num, 'body': body})
    return out


def records_t12():
    ser = t12_series()
    recs, refs = [], {}
    for f in sorted(glob.glob(os.path.join(TEX_T12, 'chapitres/ch*.tex'))):
        n = int(re.search(r'ch(\d\d)-', os.path.basename(f)).group(1))
        s = strip_comments(open(f, encoding='utf8').read())
        a = s.find('\\begin{corrige}')
        items = [('e',) + x for x in t12_envs(s[:a] if a >= 0 else s, 'exo')] + [('a',) + x for x in t12_envs(s[:a] if a >= 0 else s, 'exe')]
        items.sort(key=lambda x: x[1])   # document order; the book numbers exo and exe each with its own counter
        counters, chap = {'e': 0, 'a': 0}, []
        for kind, _, title, label, body in items:
            counters[kind] += 1
            r = {'kind': kind, 'n': str(counters[kind]), 'label': label, 'title': title, 'stmt': body, 'sol': None, 'why': None}
            chap.append(r)
            if label:
                refs[label] = r['n']
        blocks = t12_blocks(s)
        by_label = {r['label']: r for r in chap if r['label']}
        for b in blocks:
            tgt = by_label.get(b['ref']) if b['ref'] else next((r for r in chap if r['kind'] == 'e' and r['n'] == str(b['num'])), None) if b['num'] else None
            if tgt is not None and tgt['sol'] is None:
                tgt['sol'], b['used'] = b['body'], True
        loose = [b for b in blocks if not b.get('used') and b['num'] is None]   # a reference that matches no label counts as none
        free = [r for r in chap if r['sol'] is None]
        if loose and len(loose) == len(free):   # solutions without a reference: in the order of the exercises, only when the counts agree
            for r, b in zip(free, loose):
                r['sol'] = b['body']
        for r in chap:
            for cls, cid in ser[n].items():
                recs.append(dict(r, cls=cls, cid=cid, domain=T12_DOMAIN[n], level=2 if r['kind'] == 'e' else 1,
                                 label='%s-%s%02d' % (cid, r['kind'], int(r['n']))))
    return recs, refs


def main():
    out, skipped, counts = [], [], {}
    global MACROS
    for cls, maker in (('t11s', records_t11s), ('t10', records_t10), ('t12', records_t12)):
        MACROS = {'t11s': MACROS_T11S, 't10': MACROS_T10, 't12': MACROS_T12}[cls]
        recs, refs = maker()
        for r in recs:
            counts.setdefault(r['cid'], 0)
            try:
                if r.get('why'):
                    raise Skip(r['why'])
                if r['sol'] is None:
                    raise Skip('pas de correction dans le source')
                intro_t, parts = convert(r['stmt'], r['sol'], refs)
                t10title = render(r['title'], refs, 'titre') if cls in ('t10', 't12') and r['title'] else ''
            except Skip as e:
                skipped.append((r['label'], str(e)))
                continue
            except (AssertionError, ValueError, IndexError) as e:
                skipped.append((r['label'], 'structure TeX non convertie (%s)' % type(e).__name__))
                continue
            kind = r['kind']
            if cls == 't10':
                lead = 'Exercice' if kind == 'e' else 'Problème'
                minutes = {1: 5, 2: 8, 3: 15}[r['level']] + 2 * (len(parts) - 1) if kind == 'e' else {1: 10, 2: 15, 3: 20}[r['level']]
                otitle = t10title
            elif cls == 't12':
                lead = 'Exercice' if kind == 'e' else 'Exercice du cours'
                minutes = (8 if kind == 'e' else 5) + 2 * (len(parts) - 1)
                otitle = t10title
            else:
                lead, otitle = 'Exercice', r['title']
                minutes = (5 + 2 * (len(parts) - 1)) if kind == 'e' else 15
            out.append({'id': r['label'], 'cls': r.get('cls', cls), 'chapters': [r['cid']], 'domain': r['domain'], 'level': r['level'], 'minutes': minutes,
                        'title': '%s %s%s' % (lead, r['n'], ' : ' + otitle if otitle else ''), 'intro': intro_t, 'parts': parts})
            counts[r['cid']] += 1
    src = HEADER + 'export const MADA = [\n' + ''.join('  ' + json.dumps(e, ensure_ascii=False, separators=(', ', ': ')) + ',\n' for e in out) + '];\n'
    index = {}
    for e in out:
        index.setdefault(e['cls'], set()).update(e['chapters'])
    isrc = ('// GENERATED by scripts/build-bank-mada.py: the chapters that have exercises in bank-mada.js, per class. Small on purpose: En classe and the\n'
            '// launch pad read it so that they do not load the whole bank. Do not edit by hand.\n'
            'export const MADA_CHAPTERS = ' + json.dumps({k: sorted(v) for k, v in sorted(index.items())}, ensure_ascii=False, separators=(', ', ': ')) + ';\n')
    if '--check' in sys.argv:
        if open(OUT, encoding='utf8').read() != src or open(OUT_INDEX, encoding='utf8').read() != isrc:
            print('bank-mada.js or bank-mada-index.js is out of date: run python3 scripts/build-bank-mada.py'); sys.exit(1)
    else:
        open(OUT, 'w', encoding='utf8').write(src)
        open(OUT_INDEX, 'w', encoding='utf8').write(isrc)
    print('%d exercises' % len(out), json.dumps(counts))
    for l, why in skipped:
        print('SKIPPED', l, why)


HEADER = """// GENERATED by scripts/build-bank-mada.py from content/tex/mada/t11s/chapitres/*.tex, content/tex/mada/t10/chapters/*.tex and content/tex/mada/t12/chapitres/*.tex (the author's own text): do not edit by hand.
// Exercises of the Malagasy T11 S, T10 and T12 C and D books for the online bank (js/bank-page.js): same shape as authored.js
// ({id, cls, chapters, domain, level, minutes, title, intro, parts: [{q, a}]}); every part carries its solution `a`.
// id = TeX label (T11 S) or t10-NN-eMM / pMM; T11 S: level 2 for an exercise, 3 for a problem; T10: the book's own level (1 to 3); T12: id t12c-NN-eMM (end of chapter, level 2) or aMM (lesson exercise, level 1), the same book chapter under t12c and t12d when both series study it; minutes is an estimate (not in the source).
// Maths is kept as in the source between \\( \\), the book's macros expanded to plain TeX.
"""

if __name__ == '__main__':
    main()
