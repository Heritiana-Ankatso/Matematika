#!/usr/bin/env python3
"""Generate site/js/exercises/bank-mada.js from the TeX source of the T11 S book.

Source: content/tex/mada/t11s/chapitres/chNN-*.tex (exercises `\\exo[Title]\\label{t11s-cNN-eMM|pMM}` and their
`\\begin{corrige}...\\label{sol-<id>}` solutions), macros in content/tex/mada/t11s/preambule/bmt-macros.sty.
The text is the author's own: nothing is rewritten. Conversion only:
  - $..$ becomes \\( .. \\) (the site's MathJax delimiters); the book's math macros are expanded to plain TeX;
  - enumerate / itemize / multicols become `parts` when the solution can be split the same way, otherwise one part;
  - layout macros (\\textbf, \\emph, \\label, ~, ...) are stripped; \\ref{<exercise>} becomes the exercise number;
  - an exercise with a figure (tikz, pgfplots, tabular) that is not solvable without it is skipped and listed.
Deterministic: same TeX in, same file out. Run: python3 scripts/build-bank-mada.py [--check]
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, 'content/tex/mada/t11s')
OUT = os.path.join(ROOT, 'site/js/exercises/bank-mada.js')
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


MACROS = load_macros()


def expand(math):
    """Expand the book's macros in a math string (outermost first, repeated until stable)."""
    for _ in range(8):
        out, i, changed = [], 0, False
        while i < len(math):
            m = re.compile(r'\\(\w+)').match(math, i)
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
                    body_k = body.replace('#%d' % (k + 1), a.replace('\\', '\\\\'))
                    body = body_k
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


def text_clean(t, refs, where):
    """Layout macros of a text (non-math) segment."""
    t = re.sub(r'\\label\{[^}]*\}|\\phantomsection', '', t)
    t = re.sub(r'\\ref\{([^}]*)\}', lambda m: refs.get(m.group(1), '?'), t)
    for _ in range(4):
        t = re.sub(r'\\(?:textbf|emph|textit|textsc|underline|mbox|textrm)\{([^{}]*)\}', r'\1', t)
    t = re.sub(r'\\(?:noindent|medskip|bigskip|smallskip|par|centering|hfill|newline)\b\s*', ' ', t)
    t = re.sub(r'\\vspace\*?\{[^}]*\}', ' ', t)
    t = t.replace('\\ldots', '…').replace('\\dots', '…').replace('\\%', '%').replace('\\&', '&').replace('\\#', '#').replace('\\_', '_').replace('\\$', '$')
    t = t.replace('---', '—').replace('--', '–').replace('~', '\u00a0').replace('\\,', '\u202f').replace('\\ ', ' ').replace('\\\\', ' ')
    t = re.sub(r'``|\'\'', '"', t)
    t = t.replace('{}', '')
    if re.search(r'\\[A-Za-z]+', t) or re.search(r'[{}]', t):
        raise Skip('commande TeX non convertie dans le texte (%s) : %s' % (where, re.findall(r'\\[A-Za-z]+|[{}]', t)[:3]))
    return t


def render(s, refs, where='énoncé'):
    parts = []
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
    letters = 'abcdefghij'
    inner = ' '.join('%s) %s' % (letters[k], flatten_nested(x, refs)) for k, x in enumerate(items))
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


def main():
    files = sorted(glob.glob(os.path.join(TEX, 'chapitres/ch*.tex')))
    parsed = [parse_file(f) for f in files]
    # number of every exercise label (LaTeX counter: all \exo of a chapter, in order)
    refs = {}
    for num, title, domain, s, exos, sols in parsed:
        for k, (m, t, label) in enumerate(exos, 1):
            refs[label] = str(k)
    out, skipped, counts = [], [], {}
    for num, title, domain, s, exos, sols in parsed:
        cid = 't11s-%s' % num
        counts[cid] = 0
        for k, (m, otitle, label) in enumerate(exos, 1):
            mm = re.fullmatch(r't11s-c%s-([ep])(\d\d)' % num, label)
            if not mm:
                continue   # automatismes / activités: not worked exercises of the bank
            kind = mm.group(1)
            stmt = s[m.end():statement_end(s, m.end())]
            sol = sols.get(label)
            try:
                if sol is None:
                    raise Skip('pas de correction dans le source')
                if re.search(r'\\begin\{(tikzpicture|axis|tabular|figure)\}|\\includegraphics', stmt):
                    raise Skip('figure (tikz/pgfplots/tableau) dans l\u2019énoncé')
                if re.search(r'\\begin\{(tikzpicture|axis|tabular|figure)\}|\\includegraphics', sol):
                    # a figure in the solution only illustrates it: replaced by a short note, the statement stays whole
                    sol = re.sub(r'(?:\\begin\{center\})?\s*\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}\s*(?:\\end\{center\})?', ' [Figure non reproduite ici.] ', sol, flags=re.S)
                    if re.search(r'\\begin\{(tikzpicture|axis|tabular|figure)\}|\\includegraphics', sol):
                        raise Skip('figure dans la correction')
                ls = list_split(stmt)
                parts = []
                if ls and ls[0].strip() is not None and not ls[2].strip():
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
                        intro_t = render(intro, refs)
                    else:
                        letters = 'abcdefghij'
                        lab = ['%s)' % letters[i] for i in range(len(items))]
                        body = ' '.join('%s %s' % (l, flatten_nested(x, refs)) for l, x in zip(lab, items)) if len(items) > 1 else flatten_nested(items[0], refs)
                        parts.append({'q': render(body, refs), 'a': render(flatten_nested(sol, refs), refs, 'correction')})
                        intro_t = render(intro, refs)
                else:
                    intro_t = ''
                    parts.append({'q': render(flatten_nested(stmt, refs), refs), 'a': render(flatten_nested(sol, refs), refs, 'correction')})
                if not parts or any(not p['q'] or not p['a'] for p in parts):
                    raise Skip('énoncé ou correction vide')
                if not parts[0]['q'] and not intro_t:
                    raise Skip('énoncé vide')
            except Skip as e:
                skipped.append((label, str(e)))
                continue
            n = int(refs[label])
            ex = {'id': label, 'cls': 't11s', 'chapters': [cid], 'domain': domain, 'level': 2 if kind == 'e' else 3,
                  'minutes': (5 + 2 * (len(parts) - 1)) if kind == 'e' else 15,
                  'title': 'Exercice %d%s' % (n, ' : ' + otitle.strip() if otitle else ''), 'intro': intro_t, 'parts': parts}
            out.append(ex)
            counts[cid] += 1
    src = HEADER + 'export const MADA = [\n' + ''.join('  ' + json.dumps(e, ensure_ascii=False, separators=(', ', ': ')) + ',\n' for e in out) + '];\n'
    if '--check' in sys.argv:
        if open(OUT, encoding='utf8').read() != src:
            print('bank-mada.js is out of date: run python3 scripts/build-bank-mada.py'); sys.exit(1)
    else:
        open(OUT, 'w', encoding='utf8').write(src)
    print('%d exercises' % len(out), json.dumps(counts))
    for l, why in skipped:
        print('SKIPPED', l, why)


HEADER = """// GENERATED by scripts/build-bank-mada.py from content/tex/mada/t11s/chapitres/*.tex (the author's own text): do not edit by hand.
// Exercises of the Malagasy T11 S book for the online bank (js/bank-page.js): same shape as authored.js
// ({id, cls, chapters, domain, level, minutes, title, intro, parts: [{q, a}]}); every part carries its solution `a`.
// id = TeX label; level 2 for an exercise (eMM), 3 for a problem (pMM); minutes is an estimate (not in the source).
// Maths is kept as in the source between \\( \\), the book's macros expanded to plain TeX.
"""

if __name__ == '__main__':
    main()
