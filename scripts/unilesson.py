"""University web lessons: one parser and one HTML renderer for every collection of the Université (Algèbre 1, Fourier,
Fondements mathématiques, Mathématiques appliquées L1), so every lesson reads, folds, hints and animates the same way.

A lesson is a small LaTeX dialect (content/university/algebre-1/README.md). The builders turn their own sources into that
dialect (scripts/build-algebre1.py reads it directly; build-fourier.py and build-university-lessons.py convert), then call
`page_html` with a collection record (`coll`): its name, home, PDFs, storage key. The LaTeX editions stay with each builder.
"""
import hashlib, html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Mathematics macros: one table for MathJax and for LaTeX.
MACROS = {
    'N': (0, r'\mathbb{N}'), 'Z': (0, r'\mathbb{Z}'), 'Q': (0, r'\mathbb{Q}'), 'R': (0, r'\mathbb{R}'),
    'C': (0, r'\mathbb{C}'), 'K': (0, r'\mathbb{K}'), 'parties': (0, r'\mathcal{P}'), 'Card': (0, r'\operatorname{Card}'),
    'pgcd': (0, r'\operatorname{pgcd}'), 'ppcm': (0, r'\operatorname{ppcm}'), 'Ker': (0, r'\operatorname{Ker}'),
    'Img': (0, r'\operatorname{Im}'), 'Id': (0, r'\mathrm{Id}'), 'id': (0, r'\mathrm{id}'), 'GL': (0, r'\mathrm{GL}'),
    'SL': (0, r'\mathrm{SL}'), 'rg': (0, r'\operatorname{rang}'), 'Mat': (0, r'\mathcal{M}'), 'cl': (1, r'\overline{#1}'),
    'ens': (1, r'\{#1\}'), 'abs': (1, r'\left\lvert #1\right\rvert'), 'norm': (1, r'\left\lVert #1\right\rVert'),
    'Aut': (0, r'\operatorname{Aut}'), 'Inn': (0, r'\operatorname{Inn}'), 'Fix': (0, r'\operatorname{Fix}'), 'Syl': (0, r'\operatorname{Syl}'),
    'sgn': (0, r'\varepsilon'), 'tr': (0, r'^{T}'), 'Vect': (0, r'\operatorname{L}'), 'Hom': (0, r'\operatorname{Hom}'),
}
KINDS = {  # name: (label, numbered, css/latex style)
    'definition': ('Définition', True, 'def'), 'theoreme': ('Théorème', True, 'thm'), 'proposition': ('Proposition', True, 'thm'),
    'lemme': ('Lemme', True, 'thm'), 'corollaire': ('Corollaire', True, 'thm'), 'exemple': ('Exemple', True, 'ex'),
    'methode': ('Méthode', False, 'meth'), 'remarque': ('Remarque', False, 'rem'), 'attention': ('Attention', False, 'warn'),
    'intuition': ('Intuition', False, 'idea'), 'essentiel': ('À retenir', False, 'key'), 'histoire': ('Repère historique', False, 'rem'),
}
QCM_HINT = {False: 'Une seule réponse', True: 'Une ou plusieurs réponses'}
SHORT = {'definition': 'Déf.', 'theoreme': 'Thm', 'proposition': 'Prop.', 'lemme': 'Lemme', 'corollaire': 'Cor.', 'exemple': 'Ex.', 'exo': 'Exercice'}
RUBRIQUES = {'A': 'Techniques', 'B': 'Preuves types', 'C': 'Décisions et contre-exemples', 'D': 'Problèmes de synthèse'}
LEVELS = {'S': 'Socle', 'A': 'Approfondissement', 'D': 'Défi'}
WIDGET_TITLES = {'venn': 'Opérations ensemblistes et diagrammes de Venn', 'maps': 'Injective, surjective, bijective ?',
                 'zn': 'Calculer dans ℤ/nℤ', 'lu': 'Élimination pas à pas : PA = LU', 'cayley': 'Tables de Cayley',
                 'perms': 'Atelier des permutations', 'dihedral': 'Le groupe diédral Dₙ', 'burnside': 'Compter les coloriages à symétrie près'}
MATH_ENVS = ('align*', 'gather*', 'equation*')

# ------------------------------------------------------------------ parsing
def braced(s, i):
    """s[i] == '{': return (content, index after the closing brace)."""
    assert s[i] == '{', s[i:i + 40]
    depth, j = 0, i
    while j < len(s):
        c = s[j]
        if c == '\\': j += 2; continue
        if c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: return s[i + 1:j], j + 1
        j += 1
    raise ValueError('Unbalanced brace near: ' + s[i:i + 60])

def bracketed(s, i):
    if i < len(s) and s[i] == '[':
        depth, j = 0, i
        while j < len(s):
            if s[j] == '[': depth += 1
            elif s[j] == ']':
                depth -= 1
                if depth == 0: return s[i + 1:j], j + 1
            elif s[j] == '{': j = braced(s, j)[1] - 1
            j += 1
    return None, i

def strip_comments(s):
    return '\n'.join(re.sub(r'(?<!\\)%.*$', '', line) for line in s.split('\n'))

BLOCK_ENVS = set(KINDS) | {'preuve', 'itemize', 'enumerate', 'objectifs', 'prerequis', 'exo', 'indication', 'corrige', 'erreurs', 'bilan', 'tabular', 'cadre', 'qcm', 'question', 'explication', 'rappel'} | set(MATH_ENVS)
BLOCK_CMDS = ('chapitre', 'resume', 'summary', 'section', 'subsection', 'rubrique', 'exercices', 'widget', 'item', 'label', 'bonchoix', 'choix', 'banque', 'labo', 'diaporama', 'rappel')

def find_end(s, i, env):
    """Index of the matching \\end{env} for a body that starts at i."""
    depth, pat = 1, re.compile(r'\\(begin|end)\{' + re.escape(env) + r'\}')
    for m in pat.finditer(s, i):
        depth += 1 if m[1] == 'begin' else -1
        if depth == 0: return m.start(), m.end()
    raise ValueError('Missing \\end{' + env + '}')

def split_items(body):
    """Top-level \\item pieces of a list body (nested lists keep their own items)."""
    parts, depth, last = [], 0, None
    for m in re.finditer(r'\\(begin|end)\{[a-z*]+\}|\\item\b', body):
        if m[0].startswith(r'\begin'): depth += 1
        elif m[0].startswith(r'\end'): depth -= 1
        elif depth == 0:
            if last is not None: parts.append(body[last:m.start()])
            last = m.end()
    if last is not None: parts.append(body[last:])
    return parts

def parse(s):
    nodes, i, para = [], 0, []
    def flush():
        text = ''.join(para).strip()
        if text: nodes.append({'t': 'p', 'text': text})
        para.clear()
    while i < len(s):
        if s.startswith('\n\n', i) or (s[i] == '\n' and s[i + 1:i + 2].strip() == '' and '\n' in s[i + 1:i + 3]):
            flush(); i += 1; continue
        m = re.match(r'\\begin\{([a-z*]+)\}', s[i:])
        if m and m[1] in BLOCK_ENVS:
            flush(); env = m[1]; j = i + m.end()
            opts = []
            if env not in MATH_ENVS and env != 'tabular':
                while True:
                    o, j2 = bracketed(s, j)
                    if o is None: break
                    opts.append(o.strip()); j = j2
            arg = None
            if env == 'tabular': arg, j = braced(s, j)
            a, b = find_end(s, j, env)
            body = s[j:a]
            if env in MATH_ENVS: nodes.append({'t': 'math', 'text': s[i:b]})
            elif env == 'tabular': nodes.append({'t': 'table', 'spec': arg, 'rows': [[c.strip() for c in r.split('&')] for r in re.split(r'\\\\', body.replace(r'\hline', '')) if r.strip()]})
            elif env in ('itemize', 'enumerate', 'objectifs', 'erreurs', 'bilan'):
                items = [parse(x.strip()) for x in split_items(body)]
                nodes.append({'t': env, 'items': items})
            else:
                nodes.append({'t': env, 'opts': opts, 'body': parse(body)})
            i = b; continue
        m = re.match(r'\\(' + '|'.join(BLOCK_CMDS) + r')\b', s[i:])
        if m:
            cmd = m[1]; j = i + m.end()
            if cmd == 'label':
                key, j = braced(s, j); nodes.append({'t': 'label', 'key': key}); i = j; continue
            flush()
            if cmd == 'exercices':   # \exercices[simple]: no rubrics and levels (filters reduced to the progress)
                o, j = bracketed(s, j); nodes.append({'t': 'exercices', **({'plain': True} if o == 'simple' else {})}); i = j; continue
            opt, j = bracketed(s, j)
            args = []
            n = {'chapitre': 3, 'resume': 1, 'summary': 1, 'section': 1, 'subsection': 1, 'rubrique': 1, 'widget': 1, 'item': 0, 'choix': 2, 'bonchoix': 2, 'banque': 1, 'labo': 1, 'diaporama': 2, 'rappel': 1}[cmd]
            for _ in range(n):
                while s[j] in ' \n': j += 1
                a, j = braced(s, j); args.append(a)
            nodes.append({'t': cmd, 'opt': opt, 'args': args}); i = j; continue
        para.append(s[i]); i += 1
    flush()
    return nodes

# ------------------------------------------------------------------ QCM
def qcm_parts(q):
    """A question node: (stem nodes, [(correct, choice text, feedback)], explanation nodes or None, several answers?)."""
    stem, choices, expl = [], [], None
    for x in q['body']:
        if x['t'] in ('choix', 'bonchoix'): choices.append((x['t'] == 'bonchoix', x['args'][0].strip(), x['args'][1].strip()))
        elif x['t'] == 'explication': expl = x['body']
        else: stem.append(x)
    return stem, choices, expl, bool(q['opts'] and q['opts'][0] == 'plusieurs')

def check_qcm(nd, where):
    """A series holds questions only; every choice carries its feedback; a one-answer question has exactly one right choice."""
    qs = [x for x in nd['body'] if x['t'] == 'question']
    if not qs: raise ValueError(f'{where}: empty QCM')
    for k, q in enumerate(qs, 1):
        stem, choices, expl, multi = qcm_parts(q)
        tag = f'{where}, QCM {nd["num"]}, question {k}'
        if q['opts'] and q['opts'][0] not in ('plusieurs',): raise ValueError(tag + ': option must be [plusieurs]')
        if not stem: raise ValueError(tag + ': no statement')
        if len(choices) < 3: raise ValueError(tag + ': at least three choices')
        right = sum(c[0] for c in choices)
        if not multi and right != 1: raise ValueError(tag + f': {right} right choices in a one-answer question')
        if multi and right < 1: raise ValueError(tag + ': no right choice')
        if any(not c[1] or not c[2] for c in choices): raise ValueError(tag + ': a choice without text or feedback')
        if expl is None: raise ValueError(tag + ': no \\begin{explication}')
        if len({c[1] for c in choices}) != len(choices): raise ValueError(tag + ': two identical choices')

def count_qcm(nodes):
    return sum((nd['t'] == 'question') + count_qcm(nd.get('body', [])) for nd in nodes)

# ------------------------------------------------------------------ numbering and labels
def number(chapters):
    labels = {}
    for ch in chapters:
        count = {'box': 0, 'exo': 0, 'qcm': 0}
        prefix = ch['prefix']
        def walk(nodes, owner=None):
            for nd in nodes:
                t = nd['t']
                if t in KINDS and KINDS[t][1]:
                    count['box'] += 1; nd['num'] = f'{prefix}.{count["box"]}' if prefix else str(count['box'])
                    nd['anchor'] = f'{ch["id"]}-{count["box"]}'
                if t == 'exo':
                    count['exo'] += 1; nd['num'] = f'{prefix}.{count["exo"]}' if prefix else str(count['exo'])
                    nd['anchor'] = f'{ch["id"]}-exo-{count["exo"]}'
                if t == 'qcm':
                    count['qcm'] += 1; nd['num'] = f'{prefix}.{count["qcm"]}' if prefix else str(count['qcm'])
                    nd['anchor'] = f'{ch["id"]}-qcm-{count["qcm"]}'; check_qcm(nd, ch['id'])
                if t == 'label' and owner is not None:
                    labels[nd['key']] = {'num': owner['num'], 'anchor': owner['anchor'], 'kind': owner['t'], 'page': ch['slide'], 'node': owner}
                if 'body' in nd: walk(nd['body'], nd if ('num' in nd) else owner)
                for it in nd.get('items', []): walk(it, owner)
        walk(ch['nodes'])
    return labels

# ------------------------------------------------------------------ inline rendering

def french_spaces(t):
    t = re.sub(r'\s+([:;!?»])', '\u202f\\1', t)
    return re.sub(r'«\s+', '«\u202f', t)

def label_text(labels, key):
    if key not in labels: raise ValueError('Unknown reference: ' + key)
    L = labels[key]
    name = {'exo': 'Exercice', 'qcm': 'QCM'}.get(L['kind']) or KINDS[L['kind']][0]
    return name + '\u00a0' + L['num'], L

BREAK_AFTER = re.compile(r'\\(?:iff|Rightarrow|Longleftrightarrow|Leftrightarrow)(?![a-zA-Z])|(?<![<>!\\])=|\\subset(?![a-zA-Z])|\\le(?![a-zA-Z])')
SOFT_BREAK = re.compile(r',|\\mid(?![a-zA-Z])')

def expand_ens(m):
    r"""\ens{X} becomes \{X\}: the braces are then plain delimiters, so a long set may be cut after a comma or \mid."""
    out, i = [], 0
    while True:
        j = m.find(r'\ens{', i)
        if j < 0: return ''.join(out) + m[i:]
        body, k = braced(m, j + 4)
        out.append(m[i:j] + r'\{' + expand_ens(body) + r'\}'); i = k

def inline_math(m):
    r"""MathJax does not wrap inline formulas: a formula is cut after its top-level relations (and, inside a set written
    with \ens, after its commas and \mid) into several formulas joined by a zero-width space, with empty groups {} so
    that TeX keeps the spacing around each relation. Nothing is cut inside a group, \left...\right or an environment, and no
    comma inside parentheses."""
    if len(m) < 24: return r'\(' + html.escape(m, quote=False) + r'\)'
    m = expand_ens(m)
    pieces, depth, paren, last, i = [], 0, 0, 0, 0
    while i < len(m):
        c = m[i]
        if c == '\\':
            if m.startswith(('\\left', '\\begin'), i): depth += 1
            elif m.startswith(('\\right', '\\end'), i): depth -= 1
            if i + 1 < len(m) and not m[i + 1].isalpha():
                i += 2; continue
        if c == '{': depth += 1
        elif c == '}': depth -= 1
        elif c in '([': paren += 1
        elif c in ')]': paren -= 1
        elif depth == 0:
            mm = BREAK_AFTER.match(m, i) or (SOFT_BREAK.match(m, i) if paren == 0 else None)
            if mm and i - last > 8 and len(m) - mm.end() > 6:
                pieces.append(m[last:mm.end()] + '{}'); last = mm.end(); i = mm.end(); continue
        i += 1
    pieces.append(m[last:])
    return '​'.join(r'\(' + ('{}' if k else '') + html.escape(x, quote=False) + r'\)' for k, x in enumerate(pieces))

def html_inline(s, labels, page):
    """One scanner for text, maths and inline commands (maths may sit inside \\textbf{...})."""
    res, i, n = [], 0, len(s)
    text = []
    def flush():
        if text: res.append(french_spaces(''.join(text))); text.clear()
    while i < n:
        c = s[i]
        if c == '$' :
            j = s.index('$', i + 1)
            while s[j - 1] == '\\': j = s.index('$', j + 1)
            flush(); res.append(inline_math(s[i + 1:j])); i = j + 1; continue
        if s.startswith(r'\[', i) or s.startswith(r'\(', i):
            close = r'\]' if s[i + 1] == '[' else r'\)'; j = s.index(close, i) + 2
            flush(); chunk = html.escape(s[i:j], quote=False)
            res.append('<span class="disp">' + chunk + '</span>' if close == r'\]' else chunk); i = j; continue
        if c == '\\':
            m = re.match(r'\\([a-zA-Z]+)\s*', s[i:])
            if not m:
                nxt = s[i + 1:i + 2]
                text.append({'\\': '\n', '%': '%', '&': '&amp;', '_': '_', '{': '{', '}': '}', ',': '\u202f', ' ': ' ', '$': '$'}.get(nxt, nxt))
                if nxt == '\\': text.pop(); flush(); res.append('<br>')
                i += 2; continue
            name = m[1]; j = i + len(m[0]) if name in ('og', 'fg', 'ldots', 'dots', 'quad', 'newline') else i + 1 + len(name)
            if name in ('textbf', 'emph', 'textit', 'voir', 'href', 'url', 'textsc', 'mbox', 'nom', 'site'):
                a, j = braced(s, j)
                named = name == 'voir' and named_before(''.join(text), labels, a)
                flush()
                if name == 'textbf': res.append('<strong>' + html_inline(a, labels, page) + '</strong>')
                elif name in ('emph', 'textit'): res.append('<em>' + html_inline(a, labels, page) + '</em>')
                elif name in ('textsc', 'nom'): res.append('<span class="sc">' + html_inline(a, labels, page) + '</span>')
                elif name == 'mbox': res.append(html_inline(a, labels, page))
                elif name == 'url': res.append(f'<a href="{html.escape(a)}">{html.escape(a)}</a>')
                elif name == 'href':
                    b, j = braced(s, j); res.append(f'<a href="{html.escape(a)}">{html_inline(b, labels, page)}</a>')
                elif name == 'site':   # \site{lab/rubik}{text}: a page of the site, opened in the whole window (the lesson is in a frame)
                    b, j = braced(s, j); res.append(f'<a class="site-link" href="../../../../index.html#{html.escape(a)}" target="_top">{html_inline(b, labels, page)}</a>')
                else:
                    t, L = label_text(labels, a)
                    if named: t = L['num']
                    href = ('' if L['page'] == page else L['page']) + '#' + L['anchor']
                    res.append(f'<a class="xref" href="{href}">{html.escape(t)}</a>')
                i = j; continue
            sym = {'og': '«\u202f', 'fg': '\u202f»', 'ldots': '…', 'dots': '…', 'quad': '\u2003', 'newline': ''}
            if name in sym:
                if name == 'newline': flush(); res.append('<br>')
                else: text.append(sym[name])
                i = j; continue
            raise ValueError(f'Unsupported command \\{name} in: {s[i:i + 60]!r}')
        if c == '~': text.append('\u00a0'); i += 1; continue
        if c in '{}': i += 1; continue
        text.append(html.escape(c, quote=False)); i += 1
    flush()
    return ''.join(res)

KIND_WORD = re.compile(r"([A-Za-zÀ-ÿ]+)[\s~\u00a0]*$")

def named_before(before, labels, key):
    """True when the text before \\voir{key} already names the kind (« le théorème \\voir{…} »): then only the number is
    printed, so the reader sees « le théorème 4.7 » and not « le théorème Théorème 4.7 »."""
    m = KIND_WORD.search(before)
    return bool(m) and m[1].lower() == label_text(labels, key)[0].split('\u00a0')[0].lower()

def tex_inline(s, labels):
    def voir(m):
        text, L = label_text(labels, m[1])
        if named_before(s[:m.start()], labels, m[1]): text = L['num']
        return r'\hyperlink{' + labels[m[1]]['anchor'] + '}{' + text.replace('\u00a0', '~') + '}'
    s = re.sub(r'\\voir\{([^}]*)\}', voir, s)
    s = re.sub(r'\\site\{[^}]*\}\{([^}]*)\}', lambda m: r'\emph{' + m[1] + r'} (site Matematika)', s)
    s = s.replace(r'\nom{', r'\textsc{')
    return s

# ------------------------------------------------------------------ HTML
def text_of(nodes):
    return ' '.join(nd.get('text', '') for nd in nodes if nd['t'] == 'p')

def box_opts(nd):
    """Optional box title."""
    return (nd['opts'] + [None])[0] or None

def html_blocks(nodes, ctx):
    out = []
    labels, page = ctx['labels'], ctx['page']
    inl = lambda s: html_inline(s, labels, page)
    for nd in nodes:
        t = nd['t']
        if t == 'p': out.append('<p>' + inl(nd['text']) + '</p>')
        elif t == 'math': out.append('<div class="formula">' + html.escape(nd['text'], quote=False) + '</div>')
        elif t == 'label': pass
        elif t == 'section':
            ctx['sec'] += 1; anchor = f's{ctx["sec"]}'; ctx['toc'].append((2, anchor, nd['args'][0]))
            out.append(f'<h2 id="{anchor}"><span class="secnum">§{ctx["prefix"] + "." if ctx["prefix"] else ""}{ctx["sec"]}</span> {inl(nd["args"][0])}</h2>')
            ctx['sub'] = 0
        elif t == 'subsection':
            ctx['sub'] += 1; anchor = f's{ctx["sec"]}-{ctx["sub"]}'; ctx['toc'].append((3, anchor, nd['args'][0]))
            out.append(f'<h3 id="{anchor}">{inl(nd["args"][0])}</h3>')
        elif t in ('itemize', 'enumerate'):
            tag = 'ul' if t == 'itemize' else 'ol'
            out.append(f'<{tag}>' + ''.join('<li>' + html_blocks(it, ctx) + '</li>' for it in nd['items']) + f'</{tag}>')
        elif t == 'table':
            rows = nd['rows']
            out.append('<div class="tablewrap"><table><thead><tr>' + ''.join(f'<th scope="col">{inl(c)}</th>' for c in rows[0]) + '</tr></thead><tbody>' +
                       ''.join('<tr>' + ''.join(f'<td>{inl(c)}</td>' for c in r) + '</tr>' for r in rows[1:]) + '</tbody></table></div>')
        elif t in KINDS:
            label, numbered, style = KINDS[t]
            title = box_opts(nd)
            head = f'<span class="kind">{label}{(" " + nd["num"]) if numbered else ""}</span>' + (f'<span class="btitle">{inl(title)}</span>' if title else '') 
            idattr = f' id="{nd["anchor"]}"' if 'anchor' in nd else ''
            if t == 'exemple':   # examples fold: the notes read straight through, an example opens when the reader wants it
                out.append(f'<details class="box box-{style} box-fold"{idattr}><summary class="bhead">{head}<span class="fold-hint" aria-hidden="true">voir</span></summary>{html_blocks(nd["body"], ctx)}</details>')
            else:
                out.append(f'<div class="box box-{style}"{idattr}><p class="bhead">{head}</p>{html_blocks(nd["body"], ctx)}</div>')
        elif t == 'preuve':
            title = nd['opts'][0] if nd['opts'] else 'Démonstration'
            out.append(f'<details class="proof" open><summary>{inl(title)}</summary>{html_blocks(nd["body"], ctx)}<p class="qed" aria-hidden="true">□</p></details>')
        elif t == 'cadre': out.append('<div class="cadre">' + html_blocks(nd['body'], ctx) + '</div>')
        elif t == 'widget':
            name = nd['args'][0]; mode = f' data-mode="{nd["opt"]}"' if nd['opt'] else ''
            ctx['widgets'] += 1
            out.append(f'<figure class="widget" data-a1-widget="{name}"{mode}><noscript>La figure interactive « {WIDGET_TITLES[name]} » demande JavaScript.</noscript></figure>')
        elif t == 'labo':   # a laboratory experiment of the site, framed in the lesson (site/lab-embed.html), loaded near the viewport
            ref = nd['args'][0]; caption = nd['opt'] or ''
            ctx['widgets'] += 1
            out.append(f'<figure class="embed embed-lab" data-embed-src="{ctx["root"]}lab-embed.html#{html.escape(ref)}" data-embed-ref="{html.escape(ref)}">'
                       f'<figcaption><span class="embed-kicker">Laboratoire</span> {inl(caption) if caption else "Manipuler la figure"}'
                       f' <a class="site-link" href="{ctx["root"]}index.html#lab/{html.escape(ref)}" target="_top">ouvrir en grand</a></figcaption>'
                       f'<noscript><p>La figure se manipule au <a href="{ctx["root"]}index.html#lab/{html.escape(ref)}">laboratoire</a>.</p></noscript></figure>')
        elif t == 'diaporama':   # an interactive deck of the collection (animated canvases, steps), framed in the lesson
            src, title = nd['args']; ctx['widgets'] += 1
            out.append(f'<figure class="embed embed-deck" data-embed-src="{html.escape(src)}">'
                       f'<figcaption><span class="embed-kicker">Explorer</span> {inl(title)} <a class="site-link" href="{html.escape(src)}" target="_blank" rel="noopener">plein écran</a></figcaption>'
                       f'<noscript><p><a href="{html.escape(src)}">Ouvrir le diaporama interactif</a>.</p></noscript></figure>')
        elif t == 'rappel':   # outside an exercise: a reminder folded where it is written
            out.append(rappel_html(nd, ctx))
        elif t == 'exercices' and ctx.get('exam'):   # an exam paper (Analyse 1 partiel and examen): the subject, then hints and solutions
            ctx['toc'].append((2, 'exercices', 'Sujet'))
            out.append('<section class="exercises" id="exercices" aria-labelledby="exercices-h"><h2 id="exercices-h"><span class="secnum">✎</span> Sujet</h2>'
                       '<p class="lede">Compose d’abord en temps limité, sans document ni calculatrice. Ouvre ensuite, exercice par exercice, l’indication si tu bloques puis le corrigé détaillé avec son barème.</p>')
            ctx['in_ex'] = True
        elif t == 'exercices' and nd.get('plain'):   # exercises without rubrics or levels (Fourier, Fondements, Module)
            ctx['toc'].append((2, 'exercices', 'Exercices et problèmes'))
            out.append('<section class="exercises" id="exercices" aria-labelledby="exercices-h"><h2 id="exercices-h"><span class="secnum">✎</span> Exercices et problèmes</h2>'
                       '<p class="lede">Cherche avant d’ouvrir un rappel ou l’indication, puis rédige avant de lire le corrigé. Coche un exercice quand tu sais le refaire seul.</p>'
                       '<div class="filters" role="group" aria-label="Suivi des exercices"><label><input type="checkbox" data-hide-done> masquer les exercices maîtrisés</label><output class="progress" aria-live="polite"></output></div>')
            ctx['in_ex'] = True; ctx['rub'] = '-'
        elif t == 'exercices':
            ctx['toc'].append((2, 'exercices', 'Exercices et problèmes'))
            out.append('<section class="exercises" id="exercices" aria-labelledby="exercices-h"><h2 id="exercices-h"><span class="secnum">✎</span> Exercices et problèmes</h2>'
                       '<p class="lede">Quatre rubriques : <strong>A</strong> techniques à automatiser, <strong>B</strong> preuves types à savoir rédiger, <strong>C</strong> décisions (vrai ou faux, avec preuve ou contre-exemple), <strong>D</strong> problèmes de synthèse. Niveaux : <span class="lvl lvl-S">S</span> socle, indispensable ; <span class="lvl lvl-A">A</span> approfondissement ; <span class="lvl lvl-D">D</span> défi. Cherche avant d’ouvrir l’indication, puis rédige avant de lire le corrigé.</p>'
                       '<div class="filters" role="group" aria-label="Filtrer les exercices">'
                       '<label class="pick"><span>Niveau</span><select data-filter-level><option value="">tous</option>' + ''.join(f'<option value="{k}">{k} · {v}</option>' for k, v in LEVELS.items()) + '</select></label>'
                       '<label class="pick"><span>Rubrique</span><select data-filter-rub><option value="">toutes</option>' + ''.join(f'<option value="{k}">{k} · {v}</option>' for k, v in RUBRIQUES.items()) + '</select></label>'
                       '<label><input type="checkbox" data-hide-done> masquer les exercices maîtrisés</label><output class="progress" aria-live="polite"></output></div>')
            ctx['in_ex'] = True
        elif t == 'rubrique':
            k = nd['args'][0]; ctx['rub'] = k; ctx['toc'].append((3, f'rub-{k}', f'{k}. {RUBRIQUES[k]}'))
            out.append(f'<h3 class="rub" id="rub-{k}" data-rub-head="{k}"><span class="rubk">{k}</span> {RUBRIQUES[k]}</h3>')
        elif t == 'exo':
            level, title = (nd['opts'] + ['S', ''])[:2]
            parts = {'indication': [], 'corrige': []}; body = []; reminders = []
            for x in nd['body']:
                if x['t'] == 'rappel': reminders.append(x); continue
                (parts[x['t']] if x['t'] in parts else body).append(x)
            ctx['exos'] += 1
            # Reminders: those the author asked for, then the definitions and results the statement itself refers to.
            asked = {x['args'][0] for x in reminders if x['t'] == 'rappel' and x.get('args')}
            for key in voir_keys(body):
                L = labels.get(key)
                if key not in asked and L and L['kind'] in RECALLED: reminders.append({'t': 'rappel', 'args': [key], 'opt': None}); asked.add(key)
            recall = f'<div class="rappels" role="group" aria-label="Rappels">{"".join(rappel_html(x, ctx) for x in reminders)}</div>' if reminders else ''
            extra = recall + ''.join(f'<details class="{k}"><summary>{"Indication" if k == "indication" else "Corrigé détaillé"}</summary>{html_blocks(v[0]["body"], ctx)}</details>' for k, v in parts.items() if v)
            badge = f'<span class="lvl lvl-{level}" title="{LEVELS[level]}">{level}</span>' if level in LEVELS else ''
            out.append(f'<article class="exo" id="{nd["anchor"]}" data-level="{level}" data-rub="{ctx["rub"]}"><header>{badge}<h4>Exercice {nd["num"]}{(" · " + inl(title)) if title else ""}</h4>'
                       f'<label class="done"><input type="checkbox" data-done="{nd["anchor"]}"> je sais le refaire seul</label></header>{html_blocks(body, ctx)}{extra}</article>')
        elif t == 'banque':
            ctx['toc'].append((3, 'banque', 'Banque de QCM et de quiz'))
            out.append(f'<section class="qcm qbank" id="banque" data-a1-bank="{html.escape(nd["args"][0])}" aria-labelledby="banque-h"><h3 id="banque-h" class="qbank-title">Banque de questions</h3>'
                       '<noscript><p class="qcm-small">La banque de questions tirées au hasard demande JavaScript ; les séries de QCM ci-dessous restent lisibles sans lui.</p></noscript></section>')
        elif t == 'qcm':
            title = box_opts(nd); ctx['qcms'] += 1
            ctx['toc'].append((3, nd['anchor'], f'QCM {nd["num"]}' + (f' · {title}' if title else '')))
            intro = [x for x in nd['body'] if x['t'] != 'question']; qs = [x for x in nd['body'] if x['t'] == 'question']
            items = []
            for k, q in enumerate(qs, 1):
                stem, choices, expl, multi = qcm_parts(q); kind = 'checkbox' if multi else 'radio'
                ch_html = ''.join(f'<li class="qcm-c" data-ok="{int(ok)}"><label><input type="{kind}" name="{nd["anchor"]}-q{k}" value="{i}"> <span class="qcm-t">{inl(text)}</span></label>'
                                  f'<div class="qcm-fb"><span class="qcm-mark">{"Bonne réponse" if ok else "Mauvaise réponse"}.</span> {inl(fb)}</div></li>' for i, (ok, text, fb) in enumerate(choices))
                items.append(f'<li class="qcm-q" id="{nd["anchor"]}-q{k}" data-multi="{int(multi)}"><fieldset><legend><span class="qcm-n">Question {k}</span> <span class="qcm-hint">{QCM_HINT[multi]}</span></legend>'
                             f'<div class="qcm-stem">{html_blocks(stem, ctx)}</div><ul class="qcm-choices">{ch_html}</ul>'
                             f'<div class="qcm-expl"><p class="qcm-expl-h">Explication</p>{html_blocks(expl, ctx)}</div><p class="qcm-verdict" aria-live="polite"></p></fieldset></li>')
            out.append(f'<section class="qcm" id="{nd["anchor"]}" data-a1-qcm aria-labelledby="{nd["anchor"]}-h"><header class="qcm-head"><p class="qcm-kicker">QCM {nd["num"]} · {len(qs)} questions</p>'
                       f'<h3 id="{nd["anchor"]}-h">{inl(title) if title else "Questions à choix multiples"}</h3>{html_blocks(intro, ctx)}'
                       '<noscript><p class="qcm-small">Sans JavaScript, les réponses et les explications sont affichées sous chaque question.</p></noscript></header>'
                       f'<ol class="qcm-list">{"".join(items)}</ol></section>')
        elif t == 'erreurs':
            out.append('<div class="box box-warn errors"><p class="bhead"><span class="kind">Erreurs fréquentes</span></p><ul>' + ''.join('<li>' + html_blocks(it, ctx) + '</li>' for it in nd['items']) + '</ul></div>')
        elif t == 'bilan':
            ctx['toc'].append((2, 'bilan', 'Bilan : je sais faire'))
            out.append('<section class="bilan" id="bilan"><h2><span class="secnum">✓</span> Bilan : je sais faire, à froid et sans notes</h2><ul>' +
                       ''.join(f'<li><label><input type="checkbox" data-done="{ctx["page"]}-bilan-{k}"> <span>{html_blocks(it, ctx)}</span></label></li>' for k, it in enumerate(nd['items'])) + '</ul></section>')
        elif t in ('chapitre', 'resume', 'summary', 'objectifs', 'prerequis'): pass
        else: raise ValueError('Unhandled node ' + t)
    return ''.join(out)

RECALLED = {'definition', 'theoreme', 'proposition', 'lemme', 'corollaire'}

def voir_keys(nodes):
    """The labels a statement refers to with \\voir, in order (lists and boxes included)."""
    keys = []
    def walk(ns):
        for nd in ns:
            if nd['t'] == 'p': keys.extend(re.findall(r'\\voir\{([^}]*)\}', nd['text']))
            walk(nd.get('body', []))
            for it in nd.get('items', []): walk(it)
    walk(nodes)
    return list(dict.fromkeys(keys))

def rappel_html(nd, ctx):
    """A reminder, folded: \\rappel{label} repeats a box of the course (a definition, a theorem) where it is needed;
    \\begin{rappel}[title] ... \\end{rappel} is a short note written for the place."""
    labels, page = ctx['labels'], ctx['page']
    inl = lambda s: html_inline(s, labels, page)
    if 'args' in nd:   # \rappel{key}
        key = nd['args'][0]
        if key not in labels: raise ValueError('Unknown reminder: ' + key)
        L = labels[key]; box = L['node']
        name, _ = label_text(labels, key); title = box_opts(box)
        href = ('' if L['page'] == page else L['page']) + '#' + L['anchor']
        head = f'<span class="rappel-k">Rappel</span> {html.escape(name)}' + (f' · {inl(title)}' if title else '')
        body = html_blocks([x for x in box['body'] if x['t'] != 'label'], dict(ctx, toc=[], widgets=0))
        return f'<details class="rappel"><summary>{head}</summary><div class="rappel-body">{body}<p class="rappel-src"><a class="xref" href="{href}">{html.escape(name)} dans le cours</a></p></div></details>'
    title = box_opts(nd) or 'Rappel'
    return f'<details class="rappel"><summary><span class="rappel-k">Rappel</span> {inl(title) if title != "Rappel" else ""}</summary><div class="rappel-body">{html_blocks(nd["body"], dict(ctx, toc=[], widgets=0))}</div></details>'

STOP = {'dans', 'pour', 'avec', 'sans', 'sous', 'entre', 'une', 'des', 'les', 'leur', 'elle', 'cette', 'tout', 'tous', 'deux', 'trois', 'plus', 'moins',
        'nombre', 'nombres', 'calcul', 'calculs', 'cas', 'regle', 'regles', 'forme', 'formes', 'valeur', 'valeurs', 'methode', 'exemple', 'ecrire', 'lire'}

def fold(t):
    import unicodedata
    t = re.sub(r'\$[^$]*\$', ' ', t); t = re.sub(r'\\[a-zA-Z]+', ' ', t)
    return unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()

# What a formula says, in words: a statement with \\lim is about limits, with \\int about integrals (reminder matching only).
SAYS = [(r'\\%', 'pourcentage'), (r'\\lim', 'limite'), (r'\\iint', 'integrale double'), (r'\\int', 'integrale primitive'), (r'\\det|vmatrix', 'determinant'),
        (r'pmatrix', 'matrice'), (r'\\partial', 'derivee partielle'), (r"f'|y'|\\prime|deriv", 'derivee'), (r'\\ln|\\log', 'logarithme'), (r'\\e\^|\\exp', 'exponentielle'),
        (r'\\cosh|\\sinh', 'hyperbolique'), (r'\\cos|\\sin|\\tan', 'trigonometrique cosinus sinus'), (r'[0-9n]!', 'factorielle'), (r'\\binom', 'binomial coefficient'),
        (r'\\sum', 'somme'), (r'\\prod', 'produit'), (r'\\overrightarrow|\\vec', 'vecteur'), (r'\\arg', 'argument'), (r'x\^4', 'bicarree'),
        (r'[Dd][ée]compos', 'elements simples'), (r'\\Delta', 'discriminant'), (r'\\varepsilon', 'limite'), (r'\\cdot\\overrightarrow|scalaire', 'produit scalaire'),
        (r'\\wedge|vectoriel', 'produit vectoriel'), (r'\\forall|\\exists', 'quantificateur'), (r'\\Rightarrow|\\iff', 'implication equivalence'),
        (r'\\cup|\\cap|\\setminus', 'reunion intersection'), (r'\\bar', 'conjugue'), (r'\\ii|\\mathrm\{i\}', 'complexe')]

def said(t):
    return fold(t) + ' ' + ' '.join(w for rx, w in SAYS if re.search(rx, t))

def auto_reminders(chapters, most=2):
    """Lessons converted from other sources (Fondements, Mathématiques appliquées): every numbered box gets a label, and every
    exercise without reminders gets the (at most `most`) boxes of its lesson whose title words or bold terms its statement uses."""
    for ch in chapters:
        boxes, k, where = [], 0, ['']
        def collect(nodes):
            nonlocal k
            for nd in nodes:
                if nd['t'] in ('section', 'subsection'): where[0] = nd['args'][0]
                if nd['t'] in RECALLED:
                    key = next((x['key'] for x in nd['body'] if x['t'] == 'label'), None)
                    if not key:
                        k += 1; key = f'{ch["id"]}-auto-{k}'; nd['body'].insert(0, {'t': 'label', 'key': key})
                    words = re.split(r'[\s,;:()\'’-]+', fold(box_opts(nd) or ''))
                    bold = [fold(m) for x in nd['body'] if x['t'] == 'p' for m in re.findall(r'\\textbf\{([^{}]*)\}', x['text'])]
                    near = re.split(r'[\s,;:()\'’-]+', fold(where[0]))   # the title of the section the box sits in
                    terms = {w[:6] for w in words + near if len(w) >= 5 and w not in STOP} | {b.strip()[:8] for b in bold if len(b.strip()) >= 5}
                    boxes.append((key, terms))
                collect(nd.get('body', []))
        collect(ch['nodes'])
        def exos(nodes):
            for nd in nodes:
                if nd['t'] == 'exo': yield nd
                yield from exos(nd.get('body', []))
        for ex in exos(ch['nodes']):
            if any(x['t'] == 'rappel' for x in ex['body']): continue
            stmt = said(' '.join(x.get('text', '') for x in ex['body'] if x['t'] == 'p') + ' ' + ' '.join(
                y.get('text', '') for x in ex['body'] if x['t'] in ('enumerate', 'itemize') for it in x['items'] for y in it))
            scored = sorted(((sum(1 for t in terms if t in stmt), i, key) for i, (key, terms) in enumerate(boxes)), key=lambda x: (-x[0], x[1]))
            picks = [key for score, _, key in scored if score][:most]
            if not picks and len(boxes) <= 3: picks = [key for key, _ in boxes]   # a short lesson: all its statements
            at = next((i for i, x in enumerate(ex['body']) if x['t'] in ('indication', 'corrige')), len(ex['body']))
            ex['body'][at:at] = [{'t': 'rappel', 'args': [key], 'opt': None} for key in picks]

ASSETS = {'css': ROOT / 'site/styles/algebra1.css', 'js': ROOT / 'site/js/algebra1-widgets.js', 'model': ROOT / 'site/js/algebra1-model.js',
          **{p.stem: p for p in sorted((ROOT / 'site/js').glob('algebra1-*.js')) if p.stem not in ('algebra1-widgets', 'algebra1-model')}}

def version(*keys):
    """Cache-busting suffix: the lesson pages are static files outside the site's versioned import map."""
    h = hashlib.sha256()
    for k in keys: h.update(ASSETS[k].read_bytes())
    return '?v=' + h.hexdigest()[:12]

ALGEBRE1 = {'name': 'Algèbre 1', 'home': 'index.html', 'root': '../../../../', 'store': 'algebre1-progress',
            'footer': 'Algèbre 1 · cours de première année de licence · Matematika. Textes, démonstrations, figures et exercices originaux.'}

def page_html(ch, chapters, labels, pdfs, coll=ALGEBRE1):
    """One lesson page. `coll`: name, home (the collection's first page, relative to the lesson), root (the site, relative to
    the lesson), store (the browser key of the reader's progress), footer; optional `css` and `modules` (keys of ASSETS, default
    the Algèbre 1 sheet and figures; Analyse 1 adds its own). `ch['exam']` marks an exam paper (heading « Sujet »). `pdfs`: (href relative to the lesson, label)."""
    R = coll['root']
    ctx = {'root': R, 'labels': labels, 'page': ch['slide'], 'toc': [], 'sec': 0, 'sub': 0, 'rub': 'A', 'exos': 0, 'qcms': 0, 'widgets': 0, 'prefix': ch['prefix'], 'in_ex': False, 'exam': ch.get('exam')}
    body = html_blocks(ch['nodes'], ctx)
    meta = ch['meta']; inl = lambda s: html_inline(s, labels, ch['slide'])
    get = lambda t: next((n for n in ch['nodes'] if n['t'] == t), None)
    obj, pre = get('objectifs'), get('prerequis')
    i = chapters.index(ch)
    prev, nxt = (chapters[i - 1] if i else None), (chapters[i + 1] if i + 1 < len(chapters) else None)
    kicker = ch['kicker'] or f'Chapitre {ch["prefix"]}'
    counts = {k: 0 for k in ('def', 'thm', 'exo')}
    def count(nodes):
        for nd in nodes:
            if nd['t'] == 'definition': counts['def'] += 1
            if nd['t'] in ('theoreme', 'proposition', 'lemme', 'corollaire'): counts['thm'] += 1
            if nd['t'] == 'exo': counts['exo'] += 1
            count(nd.get('body', []))
    count(ch['nodes'])
    n_q = count_qcm(ch['nodes'])
    pl = lambda n, w: f'{n} {w}{"s" if n > 1 else ""}'
    facts = [pl(counts['def'], 'définition') if counts['def'] else '', pl(counts['thm'], 'résultat') if counts['thm'] else '', f'{counts["exo"]} exercices corrigés' if counts['exo'] else '', f'{n_q} questions de QCM' if n_q else '', f'{ctx["widgets"]} figure{"s" if ctx["widgets"] > 1 else ""} à manipuler' if ctx['widgets'] else '']
    toc = ''.join(f'<li class="toc{lvl}"><a href="#{a}">{inl(title)}</a></li>' for lvl, a, title in ctx['toc'])
    chapters_nav = ''.join(f'<li><a href="{c["slide"]}"{" aria-current=page" if c is ch else ""}>{(c["prefix"] + ". ") if c["prefix"] else ""}{html.escape(c["meta"]["title"][0])}</a></li>' for c in chapters)
    macros = json.dumps({**{k: [v[1], v[0]] if v[0] else v[1] for k, v in MACROS.items()}, **coll.get('macros', {})}, ensure_ascii=False)
    n_ex = counts['exo']
    leveled = any(nd['t'] == 'exercices' and not nd.get('plain') for nd in ch['nodes'])
    entry = ('<nav class="entry" aria-label="Cours et exercices">'
             '<a class="entry-main" href="#cours"><strong>Cours</strong><span>définitions, résultats, démonstrations</span></a>'
             + (f'<a class="entry-main" href="#exercices"><strong>Exercices</strong><span>{n_ex} exercices corrigés{", par niveau" if leveled else ""}</span></a>' if n_ex else '')
             + (f'<a class="entry-main" href="#{ch["id"]}-qcm-1"><strong>QCM</strong><span>{n_q} questions, correction expliquée</span></a>' if n_q else '')
             + '</nav>')
    hero = f'''<header class="hero"><p class="kicker">{kicker}</p><h1>{html.escape(meta["title"][0])}</h1><p class="lede">{inl(get("resume")["args"][0]) if get("resume") else ""}</p>
<p class="facts">{" · ".join(f for f in facts if f)}</p>
{entry}<div class="hero-grid">{f'<div><h2 class="mini">Objectifs</h2><ul>{"".join("<li>" + html_blocks(it, ctx) + "</li>" for it in obj["items"])}</ul></div>' if obj else ''}{f'<div><h2 class="mini">Prérequis</h2>{html_blocks(pre["body"], ctx)}</div>' if pre else ''}</div></header>'''
    link = lambda c, rel, text: f'<a href="{c["slide"]}" rel="{rel}">{text}</a>'
    nav = ('<nav class="pager" aria-label="Chapitres voisins">' + (link(prev, 'prev', '← ' + html.escape(prev['meta']['title'][0])) if prev else '<span></span>')
           + (link(nxt, 'next', html.escape(nxt['meta']['title'][0]) + ' →') if nxt else '') + '</nav>')
    downloads = ''.join(f'<li><a href="{f}">{label}</a></li>' for f, label in pdfs)
    return f'''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(meta["title"][0])} · {html.escape(coll["name"])} · Matematika</title>
<meta name="description" content="{html.escape(meta["summary"][0])}">
<script>try{{if(window.top!==window.self)document.documentElement.classList.add('embedded')}}catch(e){{}}</script>
<script>try{{var t=localStorage.getItem('maths-explorer-theme');if(t==='jour'||t==='nuit')document.documentElement.dataset.theme=t}}catch(e){{}}</script>
{''.join(f'<link rel="stylesheet" href="{R}styles/{ASSETS[k].name}{version(k)}">' for k in coll.get('css', ['css']))}
<script>window.MathJax={{tex:{{inlineMath:[['\\\\(','\\\\)']],displayMath:[['\\\\[','\\\\]']],macros:{macros}}},svg:{{fontCache:'global'}},options:{{enableAssistiveMml:true}}}};</script>
<script defer src="{R}vendor/mathjax-tex-svg.js"></script>
{''.join(f'<script type="module" src="{R}js/{ASSETS[k].name}{version(*[a for a in ASSETS if not a.endswith("css")])}"></script>' for k in coll.get('modules', ['js']))}
</head><body>
<a class="skip" href="#main">Aller au contenu</a>
<header class="topbar"><a class="brand" href="{R}index.html#home" aria-label="Matematika"><svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><path d="M90 60A30 30 0 1 1 30 60A30 30 0 1 1 90 60ZM30 0A30 30 0 0 1 0 30M90 0A30 30 0 0 0 120 30M0 90A30 30 0 0 1 30 120M120 90A30 30 0 0 0 90 120"/></svg><span>Matematika</span></a><a class="world" href="{R}index.html#university">Université</a><span class="crumbs"><a href="{coll["home"]}">{html.escape(coll["name"])}</a></span><button type="button" class="theme" data-theme-toggle aria-label="Changer de thème"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button><a class="icon" href="{R}index.html#search" aria-label="Rechercher" title="Rechercher"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></a></header>
<div class="layout">
<aside class="rail" aria-label="Sommaire"><details open class="railbox"><summary>Dans ce chapitre</summary><ol class="toc">{toc}</ol></details>
<details class="railbox host-only"><summary>Tous les chapitres</summary><ol class="chapters">{chapters_nav}</ol></details>
{f'<details class="railbox host-only"><summary>Télécharger</summary><ul class="dl">{downloads}</ul></details>' if downloads else ''}</aside>
<main id="main">{hero}<div id="cours" class="course">{body}</div>{nav}</main></div>
<footer class="foot"><p>{html.escape(coll["footer"])}</p></footer>
<script>{PAGE_SCRIPT.replace('@STORE@', coll['store'])}</script>
</body></html>
'''

PAGE_SCRIPT = r"""(function(){
var K='@STORE@',store={};try{store=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){}
function save(){try{localStorage.setItem(K,JSON.stringify(store))}catch(e){}}
var boxes=[].slice.call(document.querySelectorAll('[data-done]'));
boxes.forEach(function(b){b.checked=!!store[b.dataset.done];b.addEventListener('change',function(){if(b.checked)store[b.dataset.done]=1;else delete store[b.dataset.done];save();apply();})});
var levels={S:1,A:1,D:1},rubs={A:1,B:1,C:1,D:1},hide=document.querySelector('[data-hide-done]');
function only(map,v){Object.keys(map).forEach(function(k){map[k]=!v||k===v?1:0})}
var fl=document.querySelector('[data-filter-level]'),fr=document.querySelector('[data-filter-rub]');
if(fl)fl.addEventListener('change',function(){only(levels,fl.value);apply()});
if(fr)fr.addEventListener('change',function(){only(rubs,fr.value);apply()});
if(hide)hide.addEventListener('change',apply);
function apply(){var ex=[].slice.call(document.querySelectorAll('article.exo')),shown=0,done=0;
ex.forEach(function(a){var cb=a.querySelector('[data-done]'),d=cb&&cb.checked;if(d)done++;var lv=a.dataset.level,rb=a.dataset.rub,on=(!(lv in levels)||levels[lv])&&(!(rb in rubs)||rubs[rb])&&!(hide&&hide.checked&&d);a.hidden=!on;if(on)shown++;a.classList.toggle('is-done',!!d)});
document.querySelectorAll('[data-rub-head]').forEach(function(h){h.hidden=!rubs[h.dataset.rubHead]});
var o=document.querySelector('.progress');if(o)o.textContent=done+' / '+ex.length+' maîtrisés · '+shown+' affichés';}
apply();
if(matchMedia('(max-width: 960px)').matches)[].forEach.call(document.querySelectorAll('.rail details[open]'),function(d){d.open=false});
var tg=document.querySelector('[data-theme-toggle]');if(tg)tg.addEventListener('click',function(){var r=document.documentElement,cur=r.dataset.theme||'nuit',n=cur==='nuit'?'jour':'nuit';r.dataset.theme=n;try{localStorage.setItem('maths-explorer-theme',n)}catch(e){}});
var links=[].slice.call(document.querySelectorAll('.toc a')),targets=links.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))});
if('IntersectionObserver'in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var i=targets.indexOf(e.target);links.forEach(function(l,k){l.classList.toggle('is-here',k===i)})}})},{rootMargin:'0px 0px -70% 0px'});targets.forEach(function(t){t&&io.observe(t)})}
if(location.hash){var t=document.getElementById(location.hash.slice(1));if(t){var d=t.closest('article.exo');if(d)d.hidden=false;if(t.tagName==='DETAILS')t.open=true}}
// Embedded figures (laboratory, interactive deck): framed when they near the viewport; a laboratory frame takes the height its page reports.
var frames=[];function load(f){if(f.dataset.loaded)return;f.dataset.loaded='1';var i=document.createElement('iframe');i.src=f.dataset.embedSrc;i.title=f.querySelector('figcaption').textContent.trim();i.setAttribute('allow','fullscreen');f.appendChild(i);i.addEventListener('load',function(){try{i.contentWindow.postMessage({type:'lab-embed-theme',theme:document.documentElement.dataset.theme||'nuit'},'*')}catch(e){}});frames.push(i)}
var embeds=[].slice.call(document.querySelectorAll('[data-embed-src]'));
if('IntersectionObserver'in window){var eo=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){eo.unobserve(e.target);load(e.target)}})},{rootMargin:'600px 0px'});embeds.forEach(function(f){eo.observe(f)})}else embeds.forEach(load);
addEventListener('message',function(e){var m=e.data;if(!m||m.type!=='lab-embed-height')return;frames.forEach(function(i){if(i.contentWindow===e.source)i.style.height=Math.max(320,Math.min(2400,+m.height||0))+'px'})});
if(tg)tg.addEventListener('click',function(){var th=document.documentElement.dataset.theme||'nuit';frames.forEach(function(i){try{i.contentWindow.postMessage({type:'lab-embed-theme',theme:th},'*')}catch(e){}})});
// A cross-reference shows what it names (a definition, a theorem, an exercise) in a card, on hover or keyboard focus; a click still goes there.
var peek=null,timer=0,owner=null;
function unpeek(){clearTimeout(timer);if(peek){peek.remove();peek=null}if(owner){owner.removeAttribute('aria-describedby');owner=null}}
function peekAt(a){var h=a.getAttribute('href')||'';if(h.charAt(0)!=='#')return;var t=document.getElementById(h.slice(1));if(!t||!t.matches('.box,article.exo'))return;unpeek();
var c=t.cloneNode(true);c.removeAttribute('id');[].forEach.call(c.querySelectorAll('[id]'),function(x){x.removeAttribute('id')});[].forEach.call(c.querySelectorAll('details.indication,details.corrige,.rappels,label.done,input'),function(x){x.remove()});if(c.tagName==='DETAILS')c.open=true;c.hidden=false;
peek=document.createElement('div');peek.className='peek';peek.id='peek';peek.setAttribute('role','tooltip');peek.appendChild(c);document.body.appendChild(peek);owner=a;a.setAttribute('aria-describedby','peek');
var r=a.getBoundingClientRect(),w=peek.offsetWidth,ph=peek.offsetHeight,left=Math.max(8,Math.min(r.left,innerWidth-w-8)),top=r.bottom+8;if(top+ph>innerHeight-8&&r.top-ph-8>8)top=r.top-ph-8;
peek.style.left=(left+scrollX)+'px';peek.style.top=(top+scrollY)+'px';
peek.addEventListener('mouseenter',function(){clearTimeout(timer)});peek.addEventListener('mouseleave',function(){clearTimeout(timer);timer=setTimeout(unpeek,150)})}
function near(e){return e.target.closest&&e.target.closest('a.xref')}
document.addEventListener('mouseover',function(e){var a=near(e);if(a&&!a.closest('.peek')){clearTimeout(timer);timer=setTimeout(function(){peekAt(a)},250)}});
document.addEventListener('mouseout',function(e){if(near(e)){clearTimeout(timer);timer=setTimeout(unpeek,200)}});
document.addEventListener('focusin',function(e){var a=near(e);if(a&&!a.closest('.peek'))peekAt(a)});
document.addEventListener('focusout',function(e){if(near(e))unpeek()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')unpeek()});
addEventListener('scroll',function(){if(peek&&owner){var r=owner.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)unpeek()}},{passive:true});
})();"""


UNICODE = {r'\Z': 'ℤ', r'\R': 'ℝ', r'\C': 'ℂ', r'\N': 'ℕ', r'\Q': 'ℚ', r'\K': '𝕂', r'\GL': 'GL', r'\SL': 'SL', r'\times': '×', r'\setminus': '∖',
           r'\infty': '∞', r'\sigma': 'σ', r'\mathfrak': '', r'\leq': '≤', r'\neq': '≠', r'\in': '∈', r'\cdot': '·', r'\to': '→'}

def plain(s):
    """Readable text for site cards and outlines: maths turned into Unicode, markup removed."""
    def maths(m):
        t = m[1]
        for k, v in sorted(UNICODE.items(), key=lambda x: -len(x[0])): t = re.sub(re.escape(k) + r'(?![a-zA-Z])', v, t)
        t = re.sub(r'\\cl\{([^}]*)\}', r'\1̄', t)
        t = re.sub(r'_\{?([0-9nkij])\}?', lambda m: dict(zip('0123456789nkij', '₀₁₂₃₄₅₆₇₈₉ₙₖᵢⱼ'))[m[1]], t)
        return re.sub(r'[{}\\]', '', t)
    s = re.sub(r'\$([^$]*)\$', maths, s)
    s = re.sub(r'\\(?:og|fg)\b\s*(\{\})?', lambda m: '«' if 'og' in m[0] else '»', s)
    s = re.sub(r'\\[a-zA-Z]+\{([^}]*)\}', r'\1', s)
    return re.sub(r'\s+', ' ', s.replace('~', ' ')).strip()

def count_exos(nodes):
    return sum((nd['t'] == 'exo') + count_exos(nd.get('body', [])) for nd in nodes)

def outline(ch):
    return [plain(n['args'][0]) for n in ch['nodes'] if n['t'] == 'section']

