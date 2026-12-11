import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MADA } from '../site/js/exercises/bank-mada.js';
import { chaptersOf } from '../site/js/exercises/bank.js';
import { exercisesOf } from '../site/js/exercises/bank-select.js';
import { launchpad } from '../site/js/launchpad-model.js';

const manifest = JSON.parse(readFileSync(new URL('../content/data/manifest.json', import.meta.url), 'utf8'));
const chaptersOfCourse = (k) => new Set(manifest.catalog.chapters.filter((c) => c.course === k).map((c) => c.id));
const chapters = chaptersOfCourse('t11s');
const balanced = (s) => (s.match(/\\\(/g) || []).length === (s.match(/\\\)/g) || []).length && (s.match(/\\\[/g) || []).length === (s.match(/\\\]/g) || []).length;

test('T10, T11 S and T12 C and D exercises: shape, valid chapters, every part has a statement and a solution', () => {
  assert.ok(MADA.length >= 500);
  const ids = new Set();
  for (const e of MADA) {
    assert.ok(!ids.has(e.id), `duplicate ${e.id}`); ids.add(e.id);
    assert.ok(['t10', 't11s', 't12c', 't12d'].includes(e.cls));
    assert.ok(e.chapters.length && e.chapters.every((c) => chaptersOfCourse(e.cls).has(c)), `${e.id}: chapter ${e.chapters}`);
    assert.ok([1, 2, 3].includes(e.level) && e.minutes > 0 && e.title && e.domain, e.id);
    assert.ok(e.parts.length > 0, `${e.id}: no parts`);
    for (const p of e.parts) {
      assert.ok(p.q?.trim() && p.a?.trim(), `${e.id}: empty statement or solution`);
      for (const v of [p.q, p.a, e.intro]) {
        assert.ok(balanced(v), `${e.id}: unbalanced maths`);
        assert.ok(!/\$|\\(label|ref|textbf|emph|exo)\b|exercice \?/.test(v), `${e.id}: unconverted TeX in ${v}`);
      }
    }
  }
});

test('T11 S: chaptersOf lists the chapters with exercises, the bank selects them, the launch pad resolves', () => {
  const ch = chaptersOf('t11s');
  assert.ok(ch.length >= 18 && ch.every((c) => chapters.has(c)));
  for (const c of ch) assert.ok(exercisesOf(c).length > 0);
  const get = (k, id) => launchpad(k).find((p) => p.id === id);
  assert.equal(get({ course: 't11s', chapter: 't11s-01' }, 'exercices').href, '#bank/t11s/t11s-01');
  assert.equal(get({ course: 't11s', chapter: 't11s-01' }, 'correction').href, '#bank/t11s/t11s-01/solutions');
});

test('T10: exercises of the nine chapters, with the book\u2019s numbering, level and solutions', () => {
  const t10 = MADA.filter((e) => e.cls === 't10');
  assert.ok(t10.length >= 350);
  const ch = chaptersOf('t10');
  assert.equal(ch.length, 9);
  for (const c of ch) assert.ok(t10.filter((e) => e.chapters[0] === c).length >= (c === 't10-02' ? 1 : 20), c);
  for (const e of t10) {
    assert.match(e.id, /^t10-0\d-[ep]\d\d$/);
    assert.match(e.title, /^(Exercice|Problème) \d\.\d+/);
    assert.ok([1, 2, 3].includes(e.level), e.id);
    for (const p of e.parts) assert.ok(!/\\\\[a-z]{4}\{|\\(og|fg|abs|vv|corrige|solutiontitle)\b/.test(p.q + p.a), `${e.id}: TeX left`);
  }
  // an accent in a \text of a solution keeps its brace (a regression of the accent converter)
  const e06 = t10.find((e) => e.id === 't10-01-e06');
  assert.match(e06.parts[0].a, /\\text\{ carré\}/);
  // a tabular became an array
  assert.match(t10.find((e) => e.id === 't10-01-e11').parts[0].a, /\\begin\{array\}/);
  const get = (k, id) => launchpad(k).find((p) => p.id === id);
  assert.equal(get({ course: 't10', chapter: 't10-03' }, 'exercices').href, '#bank/t10/t10-03');
  for (const c of ch) assert.ok(exercisesOf(c).length > 0);
});

test('T12 C and D: each class lists the chapters of its own series, a shared chapter gives its exercises to both', () => {
  const c = chaptersOf('t12c');
  const d = chaptersOf('t12d');
  assert.equal(c.length, 12);
  assert.equal(d.length, 9);
  for (const k of c) assert.ok(chaptersOfCourse('t12c').has(k) && exercisesOf(k).length > 0, k);
  for (const k of d) assert.ok(chaptersOfCourse('t12d').has(k) && exercisesOf(k).length > 0, k);
  const t12 = MADA.filter((e) => e.cls === 't12c' || e.cls === 't12d');
  for (const e of t12) {
    assert.match(e.id, /^t12[cd]-\d\d-[ea]\d\d$/);
    assert.ok(e.id.startsWith(e.chapters[0] + '-'), e.id);
    assert.match(e.title, /^Exercice( du cours)? \d+/);
    for (const p of e.parts) assert.ok(!/\\(textbf|fbox|begin\{(?:tabular|description|multiform)|Oij|Droite|dx|dt|label|ref|eqref)\b|<<|>>|[\u2013\u2014]/.test(p.q + p.a + e.intro), `${e.id}: TeX or dash left`);
  }
  // probabilities (book chapter 2) is C chapter 2 and D chapter 1, with the same statements
  const pc = MADA.filter((e) => e.chapters[0] === 't12c-02').map((e) => e.title + e.parts[0].q);
  const pd = MADA.filter((e) => e.chapters[0] === 't12d-01').map((e) => e.title + e.parts[0].q);
  assert.deepEqual(pc, pd);
  // arithmetic is C only, statistics D only
  assert.ok(MADA.some((e) => e.cls === 't12c' && e.chapters[0] === 't12c-01') && !MADA.some((e) => e.cls === 't12d' && e.id.includes('arith')));
  // the macros of the book are expanded: \expo, \Re, \C
  const text = t12.map((e) => e.intro + e.parts.map((p) => p.q + p.a).join('')).join('');
  assert.ok(!/\\(expo|entiere|ivec|jvec|Comb|Arr|veccor|congru)\b/.test(text));
  assert.match(text, /\\mathrm\{e\}\^/);
  // an exercise solved by its own label (book chapter 3, system with Gauss), a lesson exercise, and a table
  const get = (k, id) => launchpad(k).find((p) => p.id === id);
  assert.equal(get({ course: 't12c', chapter: 't12c-04' }, 'exercices').href, '#bank/t12c/t12c-04');
  assert.equal(get({ course: 't12d', chapter: 't12d-03' }, 'correction').href, '#bank/t12d/t12d-03/solutions');
  assert.match(MADA.find((e) => e.id === 't12d-08-e02').intro, /\\begin\{array\}/);
  assert.ok(MADA.some((e) => /^t12c-0\d-a\d\d$/.test(e.id)));
});

test('bank-mada.js is generated by scripts/build-bank-mada.py (CI runs it with --check)', () => {
  const head = readFileSync(new URL('../site/js/exercises/bank-mada.js', import.meta.url), 'utf8').split('\n')[0];
  assert.match(head, /GENERATED by scripts\/build-bank-mada\.py/);
});
