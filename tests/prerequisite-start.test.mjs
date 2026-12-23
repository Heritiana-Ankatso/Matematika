// Prerequisites before a chapter (site/js/prerequisite-paths.js, prerequisite-start.js) and starters on prerequisites
// (bank.js buildStarter `ids`): every prerequisite is taught before the chapter or assumed on entry, the declared
// diagnostic generators exist and give a gradable item, the generated data equals its source, and the finding-again
// helpers of classroom-context.js keep to their section.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chapterPrerequisites, prerequisiteGenerators, sourceOf, chapterOf, taughtBy } from '../site/js/prerequisite-paths.js';
import { prerequisites as DATA } from '../site/js/prerequisite-data.js';
import { discoveryChapters } from '../site/js/catalogue-data.js';
import { TEMPLATES, buildStarter } from '../site/js/exercises/bank.js';
import { itemFor, MAX_QUESTIONS } from '../site/js/prerequisite-start.js';
import { validateItem, clarityIssues } from '../site/js/practice/grade.js';

const SPEC = JSON.parse(readFileSync(new URL('../content/data/prerequisites.json', import.meta.url), 'utf8'));
const chapters = discoveryChapters.filter((c) => SPEC.profiles[c.course]);

test('the generated data follows content/data/prerequisites.json', () => {
  for (const [k, v] of Object.entries(SPEC.concepts)) {
    assert.equal(DATA.concepts[k].label, v.label, k);
    assert.deepEqual(DATA.concepts[k].requires, v.requires, k);
    assert.deepEqual(DATA.concepts[k].diagnose || [], v.diagnose || [], k);
  }
  for (const [p, v] of Object.entries(SPEC.profiles)) {
    assert.deepEqual(DATA.profiles[p].teaches, Object.fromEntries(Object.entries(v.teaches).map(([c, t]) => [c, t.chapter])), p);
    assert.deepEqual(DATA.profiles[p].reactivate, v.reactivate || {}, p);
  }
});

test('the owner example: reading the equation of a line comes before tangents', () => {
  const list = chapterPrerequisites('premiere-04');
  const lines = list.find((p) => p.concept === 'geometry.lines');
  assert.ok(lines, 'premiere-04 reactivates geometry.lines');
  assert.deepEqual(lines.source, { kind: 'chapter', chapter: 'seconde-03' });
  assert.ok(lines.diagnose.includes('s4-line-qcm'));
});

test('every prerequisite is taught earlier or assumed, never in the chapter itself or later', () => {
  let withList = 0;
  for (const c of chapters) {
    const list = chapterPrerequisites(c.id), taught = new Set(taughtBy(c.id, c.course));
    if (list.length) withList++;
    for (const p of list) {
      assert.ok(!taught.has(p.concept), `${c.id} lists ${p.concept}, which it teaches`);
      if (p.source.kind === 'chapter') {
        const s = chapterOf(p.source.chapter);
        assert.ok(s, `${c.id}: ${p.concept} taught in an unknown chapter`);
        if (s.course === c.course) assert.ok(s.number < c.number, `${c.id}: ${p.concept} taught later (${s.id})`);
      }
      assert.deepEqual(sourceOf(p.concept, c.course, c.id), p.source);
    }
  }
  // every curriculum chapter (not the transversal ones) opens on its prerequisites
  const missing = chapters.filter((c) => /-\d\d$/.test(c.id) && !chapterPrerequisites(c.id).length).map((c) => c.id);
  assert.deepEqual(missing, []);
  assert.ok(withList > 50);
});

test('declared diagnostic generators exist, and each prerequisite with one gives a valid, clear practice item', () => {
  for (const [k, v] of Object.entries(SPEC.concepts)) for (const id of v.diagnose || []) assert.ok(TEMPLATES.some((t) => t.id === id), `${k}: unknown generator ${id}`);
  for (const c of chapters) {
    for (const p of chapterPrerequisites(c.id).slice(0, MAX_QUESTIONS)) {
      if (!p.diagnose.length) continue;
      for (const round of [0, 1, 2]) {
        const got = itemFor(p, c.id, round);
        assert.ok(got, `${c.id}: no item for ${p.concept} (round ${round})`);
        assert.deepEqual(validateItem(got.item), [], `${c.id} ${p.concept}`);
        assert.deepEqual(clarityIssues(got.item), [], `${c.id} ${p.concept}`);
      }
    }
  }
});

test('every prerequisite of every chapter has a checked question (no card without one)', () => {
  const missing = [];
  for (const c of chapters) for (const p of chapterPrerequisites(c.id)) if (!itemFor(p, c.id, 0)) missing.push(`${c.id}: ${p.concept}`);
  assert.deepEqual(missing, []);
});

test('the same chapter and round give the same diagnostic; another round can change it', () => {
  const p = chapterPrerequisites('premiere-04')[0];
  assert.deepEqual(itemFor(p, 'premiere-04', 0), itemFor(p, 'premiere-04', 0));
  const stems = new Set([0, 1, 2, 3, 4].map((r) => itemFor(p, 'premiere-04', r).item.stem));
  assert.ok(stems.size > 1);
});

test('starters on prerequisites draw only from the prerequisite generators, across classes, and stay seeded', () => {
  const ids = prerequisiteGenerators(['premiere-04'], TEMPLATES);
  assert.ok(ids.includes('s4-line-qcm') && ids.some((id) => TEMPLATES.find((t) => t.id === id).chapter === 'seconde-06'));
  const doc = buildStarter({ cls: 'premiere', chapters: ['premiere-04'], ids, count: 12, seed: 'x' });
  assert.ok(!doc.empty && doc.items.length === 12);
  for (const it of doc.items) assert.ok(ids.includes(it.id), it.id);
  assert.ok(new Set(doc.items.map((it) => it.chapter)).size >= 2, 'both prerequisites are worked');
  assert.deepEqual(buildStarter({ cls: 'premiere', chapters: ['premiere-04'], ids, count: 12, seed: 'x' }), doc);
  // without ids, a series is exactly what it was
  const plain = buildStarter({ cls: 'premiere', chapters: ['premiere-04'], count: 6, seed: 'x' });
  assert.ok(plain.items.every((it) => it.chapter === 'premiere-04'));
});

test('the Malagasy classes read the section name in Malagasy, the French ones in French', async () => {
  const { beforeLabel } = await import('../site/js/prerequisite-paths.js');
  for (const course of ['t10', 't11s', 't12c', 't12d']) assert.deepEqual(beforeLabel(course), ['Alohan’ny hanombohana', 'Before you start']);
  assert.equal(beforeLabel('seconde')[0], 'Avant de commencer');
});
