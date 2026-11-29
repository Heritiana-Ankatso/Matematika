// Practice items on the page. `mountPractice(root, item, opts)` draws one item as a form: the whole statement as text,
// how to write the answer, the controls of its kind, "Vérifier", and a status region that says the result in words
// (never by colour alone). Text goes in with textContent only (formulas \( \) are typeset afterwards by `opts.typeset`).
// opts: { lang: 'fr'|'en', seed, typeset(el), onResult({item,result,attempt,given}), store, now(),
//         renew() }   renew: when given, "Nouvelles valeurs" replaces the form by the item it returns (the bank draws new numbers);
//                    the renewed item is a new mount that never records into Réviser (only the first item of a series does)
// Controls: radios, checkboxes, text fields (one per point for a construction), selects and move buttons: all reachable and usable with the keyboard.
import { grade, tx, msg } from './grade.js';
import { rng } from '../exercises/engine.js';
import { recordFirstAttempt } from './review-link.js';

let counter = 0;
const el = (doc, tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function seededOrder(list, seed, bad) {
  const r = rng(seed);
  let out = r.shuffle(list);
  for (let k = 0; k < list.length && bad(out); k++) out = out.slice(1).concat(out[0]);
  return out;
}

export function mountPractice(root, item, opts = {}) {
  const doc = root.ownerDocument, lang = opts.lang === 'en' ? 'en' : 'fr';
  const L = (fr, en) => (lang === 'en' ? en : fr);
  const uid = `pq${++counter}`, typeset = opts.typeset || (() => {});
  const seed = `${item.id}|${opts.seed ?? 1}`;
  let attempt = 0, locked = false, shownAnswer = false;

  const form = el(doc, 'form', 'pq'); form.noValidate = true; form.dataset.kind = item.kind; form.dataset.itemId = item.id;
  const set = el(doc, 'fieldset', 'pq-set');
  const legend = el(doc, 'legend', 'pq-stem', tx(item.stem, lang));
  set.appendChild(legend);
  const fmt = item.format ? tx(item.format, lang) : item.kind === 'multi' ? L('Plusieurs réponses peuvent être justes : coche-les toutes.', 'Several answers may be right: tick all of them.') : item.kind === 'choice' ? L('Une seule réponse est juste.', 'Exactly one answer is right.') : '';
  const format = el(doc, 'p', 'pq-format', fmt); format.id = `${uid}-f`;
  if (fmt) set.appendChild(format);
  if (Array.isArray(item.data) && item.data.length) {
    const d = el(doc, 'ul', 'pq-data'); d.setAttribute('aria-label', L('Données', 'Data'));
    item.data.forEach((x) => d.appendChild(el(doc, 'li', '', tx(x, lang))));
    set.appendChild(d);
  }
  const live = el(doc, 'span', 'pq-sr'); live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');

  // ---- controls: each returns { node, read, lock(on), focus, clear }
  function build() {
    const k = item.kind;
    if (k === 'choice' || k === 'multi') {
      const list = seededOrder(item.choices, seed + attempt, () => false);
      const box = el(doc, 'div', 'pq-choices'); const inputs = [];
      list.forEach((c, i) => {
        const lab = el(doc, 'label', 'pq-choice'), inp = doc.createElement('input');
        inp.type = k === 'choice' ? 'radio' : 'checkbox'; inp.name = uid; inp.value = c.id; inp.id = `${uid}-c${i}`;
        lab.append(inp, el(doc, 'span', 'pq-choice-text', tx(c.text, lang))); box.appendChild(lab); inputs.push(inp);
      });
      return { node: box, read: () => { const v = inputs.filter((x) => x.checked).map((x) => x.value); return k === 'choice' ? v[0] : v; },
        lock: (on) => inputs.forEach((x) => { x.disabled = on; }), focus: () => inputs[0] && inputs[0].focus(), clear: () => inputs.forEach((x) => { x.checked = false; }) };
    }
    if (k === 'number' || k === 'numbers' || k === 'interval' || k === 'expression') {
      const wrap = el(doc, 'div', 'pq-field'), inp = doc.createElement('input');
      inp.type = 'text'; inp.id = `${uid}-in`; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('autocapitalize', 'none');
      inp.setAttribute('aria-label', L('Ta réponse', 'Your answer'));
      if (fmt) inp.setAttribute('aria-describedby', format.id);
      if (item.unit) wrap.append(inp, el(doc, 'span', 'pq-unit', item.unit)); else wrap.appendChild(inp);
      return { node: wrap, read: () => inp.value, lock: (on) => { inp.readOnly = on; }, focus: () => inp.focus(), clear: () => { inp.value = ''; inp.removeAttribute('aria-invalid'); }, input: inp };
    }
    if (k === 'construct') {
      const box = el(doc, 'div', 'pq-construct'), inputs = {};
      item.ask.forEach((id, i) => {
        const row = el(doc, 'div', 'pq-construct-row'), lab = el(doc, 'label', '', L(`Point ${id}, écrit x ; y`, `Point ${id}, written x ; y`)), inp = doc.createElement('input');
        inp.type = 'text'; inp.id = `${uid}-k${i}`; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('autocapitalize', 'none'); inp.inputMode = 'text';
        inp.placeholder = 'x ; y'; if (fmt) inp.setAttribute('aria-describedby', format.id);
        lab.htmlFor = inp.id; inputs[id] = inp; row.append(lab, inp); box.appendChild(row);
      });
      const all = Object.values(inputs);
      return { node: box, read: () => Object.fromEntries(Object.entries(inputs).map(([id, x]) => [id, x.value])), lock: (on) => all.forEach((x) => { x.readOnly = on; }), focus: () => all[0].focus(), clear: () => all.forEach((x) => { x.value = ''; x.removeAttribute('aria-invalid'); }), input: all[0] };
    }
    if (k === 'order') {
      const sol = item.items;
      let cur = seededOrder(sol, seed + attempt, (o) => o.every((x, i) => x.id === sol[i].id));
      const ol = el(doc, 'ol', 'pq-order');
      const draw = (focusId, dir) => {
        ol.textContent = '';
        cur.forEach((x, i) => {
          const li = el(doc, 'li', 'pq-order-item'); li.dataset.id = x.id;
          const t = el(doc, 'span', 'pq-order-text', tx(x.text, lang));
          const up = el(doc, 'button', 'pq-move', '↑'), down = el(doc, 'button', 'pq-move', '↓');
          up.type = down.type = 'button';
          up.setAttribute('aria-label', L('Monter : ', 'Move up: ') + tx(x.text, lang)); down.setAttribute('aria-label', L('Descendre : ', 'Move down: ') + tx(x.text, lang));
          up.disabled = locked || i === 0; down.disabled = locked || i === cur.length - 1;
          const move = (d) => { const j = i + d; [cur[i], cur[j]] = [cur[j], cur[i]]; draw(x.id, d); live.textContent = L(`« ${tx(x.text, lang)} » est maintenant en position ${j + 1} sur ${cur.length}.`, `“${tx(x.text, lang)}” is now at position ${j + 1} of ${cur.length}.`); };
          up.addEventListener('click', () => move(-1)); down.addEventListener('click', () => move(1));
          li.append(t, up, down); ol.appendChild(li);
        });
        if (focusId) { const li = [...ol.children].find((n) => n.dataset.id === focusId); const b = li && li.querySelectorAll('button'); const pick = b && (dir < 0 ? (b[0].disabled ? b[1] : b[0]) : (b[1].disabled ? b[0] : b[1])); if (pick) pick.focus(); }
        typeset(ol);
      };
      draw();
      return { node: ol, read: () => cur.map((x) => x.id), lock: (on) => { locked = on; draw(); }, focus: () => { const b = ol.querySelector('button:not(:disabled)'); if (b) b.focus(); }, clear: () => { cur = seededOrder(sol, seed + attempt, (o) => o.every((x, i) => x.id === sol[i].id)); draw(); } };
    }
    // match
    const rights = seededOrder(item.pairs, seed + attempt, () => false);
    const box = el(doc, 'div', 'pq-match'), selects = {};
    item.pairs.forEach((p, i) => {
      const row = el(doc, 'div', 'pq-match-row'), lab = el(doc, 'label', 'pq-match-left', tx(p.left, lang)), sel = doc.createElement('select');
      sel.id = `${uid}-m${i}`; lab.htmlFor = sel.id;
      const o0 = el(doc, 'option', '', L('Choisir…', 'Choose…')); o0.value = ''; sel.appendChild(o0);
      rights.forEach((q) => { const o = el(doc, 'option', '', tx(q.right, lang)); o.value = q.id; sel.appendChild(o); });
      selects[p.id] = sel; row.append(lab, sel); box.appendChild(row);
    });
    return { node: box, read: () => Object.fromEntries(Object.entries(selects).map(([id, s]) => [id, s.value])), lock: (on) => Object.values(selects).forEach((s) => { s.disabled = on; }), focus: () => Object.values(selects)[0].focus(), clear: () => Object.values(selects).forEach((s) => { s.value = ''; }) };
  }

  const control = build();
  set.appendChild(control.node);
  const actions = el(doc, 'div', 'pq-actions');
  const check = el(doc, 'button', 'pq-check', L('Vérifier', 'Check')); check.type = 'submit';
  const retry = el(doc, 'button', 'pq-retry', opts.renew ? L('Nouvelles valeurs', 'New values') : L('Réessayer', 'Try again')); retry.type = 'button'; retry.hidden = true;
  const show = el(doc, 'button', 'pq-show', L('Voir la correction', 'Show the solution')); show.type = 'button'; show.hidden = true;
  actions.append(check, retry, show);
  set.appendChild(actions);
  const out = el(doc, 'div', 'pq-result'); out.setAttribute('role', 'status'); out.setAttribute('aria-live', 'polite'); out.tabIndex = -1;
  form.append(set, out, live);
  root.appendChild(form);
  typeset(form);

  function say(state, head, lines) {
    out.dataset.state = state; out.textContent = '';
    const h = el(doc, 'p', 'pq-verdict'); h.append(el(doc, 'span', 'pq-mark', state === 'ok' ? '✓' : state === 'no' ? '✗' : '!'), doc.createTextNode(' ' + head));
    out.appendChild(h);
    lines.filter(Boolean).forEach((t) => out.appendChild(el(doc, 'p', 'pq-line', t)));
    typeset(out);
  }
  const lastResult = { r: null };
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (locked) return;
    const given = control.read(), result = grade(item, given, lang);
    lastResult.r = result;
    if (!result.counts) {
      say('info', L('À corriger avant de vérifier.', 'Fix this before checking.'), [result.error]);
      if (control.input) { control.input.setAttribute('aria-invalid', 'true'); control.input.focus(); }
      return;
    }
    attempt++;
    if (control.input) control.input.removeAttribute('aria-invalid');
    if (result.ok) {
      say('ok', L('Correct.', 'Correct.'), [tx(item.expl, lang)]);
      locked = true; control.lock(true); check.hidden = true; retry.hidden = false; show.hidden = true;
      out.focus();
    } else {
      say('no', L('Pas encore.', 'Not yet.'), [result.note]);
      retry.hidden = false; show.hidden = false; check.hidden = true; control.lock(true); locked = true;
      out.focus();
    }
    if (attempt === 1) recordFirstAttempt(item, result, opts.store, opts.now ? opts.now() : new Date());
    if (opts.onResult) opts.onResult({ item, result, attempt, given });
  });
  retry.addEventListener('click', () => {
    if (opts.renew) {
      const next = opts.renew(item);
      if (next) {
        const again = mountPractice(root, next, { ...opts, store: undefined });
        form.remove();
        api.form = again.form; api.destroy = again.destroy; api.attempts = again.attempts;
        const first = again.form.querySelector('input:not([type="hidden"]), select, button:not(:disabled)');
        if (first) first.focus();
        return;
      }
    }
    locked = false; shownAnswer = false; control.lock(false); control.clear();
    check.hidden = false; retry.hidden = true; show.hidden = true; out.textContent = ''; delete out.dataset.state;
    control.focus();
  });
  show.addEventListener('click', () => {
    if (shownAnswer || !lastResult.r) return;
    shownAnswer = true; show.hidden = true;
    const p = el(doc, 'p', 'pq-line pq-answer'); p.append(el(doc, 'strong', '', L('Réponse : ', 'Answer: ')), doc.createTextNode(lastResult.r.answerText));
    out.append(p, el(doc, 'p', 'pq-line', tx(item.expl, lang)));
    typeset(out);
  });
  const api = { destroy() { form.remove(); }, form, attempts: () => attempt };
  return api;
}

export { msg };
