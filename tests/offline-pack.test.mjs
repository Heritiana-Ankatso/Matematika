import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { download, megabytes, entriesOf, savedClasses, SAVED_KEY } from '../site/js/offline-pack.js';

const sha = (text) => createHash('sha1').update(text).digest('hex').slice(0, 10);
function fakeEnv(files) {
  const store = new Map(), fetched = [];
  const cache = { match: async (u) => store.get(u), put: async (u, r) => { store.set(u, r); } };
  return {
    store, fetched, Response, crypto: globalThis.crypto, location: { href: 'https://x.test/site/index.html', protocol: 'https:' },
    caches: { open: async () => cache },
    fetch: async (u) => { fetched.push(u); const body = files[new URL(u).pathname + new URL(u).search]; return new Response(body ?? '', { status: body === undefined ? 404 : 200 }); },
  };
}

test('a class is downloaded once, under every address a page asks for', async () => {
  const env = fakeEnv({ '/site/js/a.js?v=1': 'alpha' });
  const entries = [['js/a.js?v=1', 3, sha('alpha'), 'js/a.js']];
  assert.equal((await download(entries, { env })).failed, 0);
  assert.deepEqual([...env.store.keys()], ['https://x.test/site/js/a.js?v=1', 'https://x.test/site/js/a.js']);
  await download(entries, { env });
  assert.equal(env.fetched.length, 1);
});

test('a file of another version or a missing file counts as failed and is not kept', async () => {
  const env = fakeEnv({ '/site/js/a.js': 'changed' });
  assert.equal((await download([['js/a.js', 1, sha('alpha')], ['js/b.js', 1, sha('b')]], { env })).failed, 2);
  assert.equal(env.store.size, 0);
});

test('sizes are written in the reader\'s units and the booklets are optional', () => {
  assert.equal(megabytes(3_140_000, 'fr'), '3,1 Mo');
  assert.equal(megabytes(12_000, 'en'), '0.1 MB');
  assert.equal(entriesOf({ files: [1], pdf: [2] }, false).length, 1);
  assert.equal(entriesOf({ files: [1], pdf: [2] }, true).length, 2);
  assert.deepEqual(savedClasses({ localStorage: { getItem: (k) => (k === SAVED_KEY ? 'nonsense' : null) } }), {});
});

test('every built class list names files of dist/ with their current content', () => {
  for (const course of ['seconde', 't10', 't11s', 't12c']) {
    const path = new URL(`../dist/offline/${course}.json`, import.meta.url);
    assert.ok(existsSync(path), course);
    const pack = JSON.parse(readFileSync(path, 'utf8'));
    assert.ok(pack.files.length > 100 && pack.pdf.length > 0, `${course}: ${pack.files.length} files, ${pack.pdf.length} booklets`);
    for (const [url, , hash] of [...pack.files, ...pack.pdf]) {
      const file = new URL('../dist/' + url.split('?')[0], import.meta.url);
      assert.equal(createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 10), hash, url);
    }
  }
});
