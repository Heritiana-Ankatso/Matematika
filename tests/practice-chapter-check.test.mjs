// « Tester mes connaissances » on a chapter page (site/js/practice/chapter-check.js): every chapter of the five French courses
// gets a self-check series of graded items, each valid, clear, with its right answer accepted and a wrong one refused;
// under jsdom the series renders, the first-attempt score is said in words and « Nouvelle série » draws again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { discoveryChapters } from '../site/js/catalogue-data.js';

const COURSES = ['seconde', 'premiere', 'terminale', 'expertes', 'stmg'];
const chapters = discoveryChapters.filter((c) => COURSES.includes(c.course) && /-\d+$/.test(c.id));   // numbered chapters (not « Ressources transversales »)
import { checkSeries, mountChapterCheck, MAX_CHECK } from '../site/js/practice/chapter-check.js';
import { practicable } from '../site/js/practice/bank-practice.js';
import { grade, validateItem, clarityIssues } from '../site/js/practice/grade.js';

const right = (item) => {
  switch (item.kind) {
    case 'choice': return item.choices.find((c) => c.ok).id;
    case 'multi': return item.choices.filter((c) => c.ok).map((c) => c.id);
    case 'numbers': return item.answer.length ? item.answer.join(' ; ') : 'aucune';
    case 'interval': return item.answer || 'vide';
    default: return item.answer;
  }
};

test('every chapter has a self-check series of valid, clear, correctly graded items, easiest first', () => {
  assert.ok(chapters.length >= 58, `only ${chapters.length} chapters`);
  for (const c of chapters) {
    for (const seed of ['a', 'b', 'c']) {
      const series = checkSeries(c.id, seed);
      assert.ok(series.length >= 3, `${c.id}: ${series.length} items`);
      assert.ok(series.length <= MAX_CHECK, c.id);
      series.forEach((x, k) => {
        assert.equal(x.inst.chapter, c.id);
        if (k) assert.ok(series[k - 1].level <= x.level, `${c.id}: levels out of order`);
        const it = practicable(x.inst);
        assert.deepEqual(validateItem(it), [], `${c.id} ${x.inst.id}`);
        assert.deepEqual(clarityIssues(it), [], `${c.id} ${x.inst.id}`);
        const ok = grade(it, right(it));
        assert.ok(ok.ok && ok.counts, `${c.id} ${x.inst.id}: right answer refused`);
        if (it.kind === 'choice') for (const w of it.choices.filter((ch) => !ch.ok)) assert.equal(grade(it, w.id).ok, false, `${c.id} ${x.inst.id} ${w.id}`);
        if (it.kind === 'choice') assert.equal(it.choices.filter((ch) => ch.ok).length, 1, `${c.id} ${x.inst.id}: one right choice`);
        assert.ok(it.expl, `${c.id} ${x.inst.id}: explanation`);
      });
    }
  }
});

test('the same seed gives the same series; another seed gives other numbers', () => {
  const a = checkSeries('premiere-09', 's1').map((x) => x.inst.q), b = checkSeries('premiere-09', 's1').map((x) => x.inst.q);
  assert.deepEqual(a, b);
  const c = checkSeries('premiere-09', 's2').map((x) => x.inst.q);
  assert.notDeepEqual(a, c);
  assert.deepEqual(checkSeries('no-such-chapter', 's1'), []);
});

test('the series renders on the page, says the first-attempt score and draws a new series', () => {
  const dom = new JSDOM('<main><div id="h"></div></main>', { url: 'https://example.test/' });
  const doc = dom.window.document, host = doc.getElementById('h');
  const api = mountChapterCheck(host, 'terminale-06', { lang: 'fr', seed: 'dom' });
  assert.ok(api.count >= 3);
  assert.equal(doc.querySelector('.chapter-check h2').textContent, 'Tester mes connaissances');
  const forms = [...doc.querySelectorAll('.chapter-check form')];
  assert.equal(forms.length, api.count);
  const first = checkSeries('terminale-06', 'dom|0')[0], item = practicable(first.inst);
  assert.equal(forms[0].querySelector('legend').textContent, item.stem);
  // answer the first one right, the second one wrong
  const answer = (form, value) => {
    const radio = form.querySelector(`input[value="${value}"]`);
    if (radio) radio.checked = true; else form.querySelector('input[type=text]').value = value;
    form.dispatchEvent(new dom.window.Event('submit', { cancelable: true, bubbles: true }));
  };
  answer(forms[0], right(item));
  const score = doc.querySelector('.chapter-check-score');
  assert.match(score.textContent, /1 sur 1 question répondue/);
  const second = practicable(checkSeries('terminale-06', 'dom|0')[1].inst);
  const wrong = second.kind === 'choice' ? second.choices.find((c) => !c.ok).id : '123456789';
  answer(forms[1], wrong);
  assert.match(score.textContent, /1 sur 2 questions répondues/);
  assert.match(forms[1].querySelector('.pq-result').textContent, /Pas encore/);
  // a new series replaces the questions and clears the score
  doc.querySelector('.chapter-check-new').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  assert.equal(score.textContent, '');
  assert.equal(doc.querySelectorAll('.chapter-check form').length, checkSeries('terminale-06', 'dom|1').length);
  api.destroy();
  assert.equal(doc.querySelector('.chapter-check'), null);
});

test('a chapter without generators mounts nothing', () => {
  const dom = new JSDOM('<main><div id="h"></div></main>');
  const host = dom.window.document.getElementById('h');
  assert.equal(mountChapterCheck(host, 'no-such-chapter', { lang: 'fr' }).count, 0);
  assert.equal(host.children.length, 0);
});

test('every Malagasy chapter shows its book exercises, each part with a question and an answer', async () => {
  const { MADA_CHAPTERS } = await import('../site/js/exercises/bank-mada-index.js');
  const { bookExercises, mountChapterBook } = await import('../site/js/practice/chapter-book.js');
  const ids = Object.values(MADA_CHAPTERS).flat();
  assert.ok(ids.length >= 50, `${ids.length} Malagasy chapters`);
  for (const id of ids) {
    const list = bookExercises(id);
    assert.ok(list.length > 0, `${id}: no book exercise`);
    for (const e of list) for (const p of e.parts) {
      assert.ok(String(p.q || '').trim() && String(p.a || '').trim(), `${id} ${e.id}: a part without a question or an answer`);
    }
    assert.equal(checkSeries(id).length, 0, `${id}: a Malagasy chapter has no generated series`);
  }
  const dom = new JSDOM('<main><div id="h"></div></main>');
  const host = dom.window.document.getElementById('h');
  const n = mountChapterBook(host, 't12c-07', { lang: 'fr' });
  assert.equal(n, bookExercises('t12c-07').length);
  assert.equal(host.querySelectorAll('.chapter-book-list > li').length, n);
  assert.ok(host.querySelectorAll('details[data-solution]').length > 0);
  assert.equal(mountChapterBook(host, 'no-such-chapter', { lang: 'fr' }), 0);
});
