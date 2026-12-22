// "Save this class for offline": the files of one class (dist/offline/<course>.json, written by build/mxbuild/offline.py)
// are copied into a cache of their own that the service worker (sw.js) reads and never trims. A saved class is brought up
// to date after a new version of the site. Contract: docs/OFFLINE.md.

export const SAVED_KEY = 'mx-saved';          // localStorage: { <course>: { version, pdf } }
export const SKIP_HEADER = 'x-mx-pack';       // the worker lets these requests pass: the copy is kept here, once
const SHA = 'x-mx-sha';

const scopeOf = (env) => new URL('./', env.location.href);
export const cacheName = (env = globalThis) => `mx|${scopeOf(env).pathname}|saved`;
export const canSave = (env = globalThis) => !!(env.caches && env.navigator?.serviceWorker && env.crypto?.subtle && /^https?:$/.test(env.location?.protocol || ''));

export function savedClasses(env = globalThis) {
  try { const v = JSON.parse(env.localStorage.getItem(SAVED_KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
function remember(env, table) {
  try { env.localStorage.setItem(SAVED_KEY, JSON.stringify(table)); } catch { /* storage blocked */ }
}

// Pure. A manifest entry is [url, bytes, sha1 cut to 10 characters, ...other addresses of the same file].
export const entriesOf = (manifest, pdf) => (pdf ? [...manifest.files, ...manifest.pdf] : manifest.files);
export const sizeOf = (entries) => entries.reduce((n, e) => n + e[1], 0);
export const urlsOf = (entry) => [entry[0], ...entry.slice(3)];
export const megabytes = (bytes, lang = 'fr') => `${bytes < 95e4 ? Math.max(0.1, Math.round(bytes / 1e5) / 10) : Math.round(bytes / 1e5) / 10} ${lang === 'fr' ? 'Mo' : 'MB'}`.replace('.', lang === 'fr' ? ',' : '.');

export async function loadManifest(course, env = globalThis) {
  const response = await env.fetch(new URL(`offline/${encodeURIComponent(course)}.json`, scopeOf(env)).href, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`offline manifest ${course}: ${response.status}`);
  return response.json();
}

const sha10 = async (env, buffer) => [...new Uint8Array(await env.crypto.subtle.digest('SHA-1', buffer)).slice(0, 5)].map((b) => b.toString(16).padStart(2, '0')).join('');

// Downloads what the cache does not already hold. A file that does not match its hash (a deployment in progress) is not
// kept and counts as failed, so the class is never marked saved with mixed versions.
export async function download(entries, { env = globalThis, onProgress = () => {}, parallel = 4 } = {}) {
  const cache = await env.caches.open(cacheName(env)), base = scopeOf(env), total = sizeOf(entries);
  let next = 0, done = 0, failed = 0;
  const one = async (entry) => {
    const urls = urlsOf(entry).map((u) => new URL(u, base).href), sha = entry[2];
    const held = await Promise.all(urls.map((u) => cache.match(u)));
    if (held.every((hit) => hit && hit.headers.get(SHA) === sha)) return;
    const response = await env.fetch(urls[0], { cache: 'no-cache', headers: { [SKIP_HEADER]: '1' } });
    if (response.status !== 200) throw new Error(`${entry[0]}: ${response.status}`);
    const buffer = await response.arrayBuffer();
    if (await sha10(env, buffer) !== sha) throw new Error(`${entry[0]}: other version`);
    const headers = { [SHA]: sha };
    for (const name of ['content-type', 'etag', 'last-modified']) { const v = response.headers.get(name); if (v) headers[name] = v; }
    for (const url of urls) await cache.put(url, new env.Response(buffer, { headers }));
  };
  const worker = async () => {
    while (next < entries.length) {
      const entry = entries[next++];
      try { await one(entry); } catch { failed++; }
      done += entry[1]; onProgress(done, total);
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
  return { failed };
}

// Removes the cached files that no saved class lists any more.
async function prune(env, table) {
  const cache = await env.caches.open(cacheName(env)), base = scopeOf(env), wanted = new Set();
  for (const [course, { pdf }] of Object.entries(table)) for (const e of entriesOf(await loadManifest(course, env), pdf)) for (const u of urlsOf(e)) wanted.add(new URL(u, base).href);
  for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request);
}

export async function saveClass(course, { pdf = false, env = globalThis, onProgress } = {}) {
  env.navigator.storage?.persist?.().catch(() => {});       // ask the browser not to evict the copy when space is short
  await env.navigator.serviceWorker.ready;
  const manifest = await loadManifest(course, env);
  const { failed } = await download(entriesOf(manifest, pdf), { env, onProgress });
  if (failed) return { ok: false, failed };
  remember(env, { ...savedClasses(env), [course]: { version: manifest.version, pdf } });
  return { ok: true, failed: 0 };
}

export async function removeClass(course, env = globalThis) {
  const table = savedClasses(env);
  delete table[course]; remember(env, table);
  if (!Object.keys(table).length) return env.caches.delete(cacheName(env));
  return prune(env, table).catch(() => {});                  // offline: the files are removed at the next change
}

// After a new version of the site: fetch what changed in the saved classes, then drop what is no longer listed.
export async function refreshSaved(env = globalThis) {
  if (!canSave(env) || env.navigator.onLine === false) return 0;
  const table = savedClasses(env);
  let changed = 0;
  for (const [course, state] of Object.entries(table)) {
    const manifest = await loadManifest(course, env);
    if (manifest.version === state.version) continue;
    const { failed } = await download(entriesOf(manifest, state.pdf), { env });
    if (!failed) { table[course] = { ...state, version: manifest.version }; changed++; }
  }
  if (changed) { remember(env, table); await prune(env, table); }
  return changed;
}

/* ---------------------------------------------------------------- the control on a class page */
const TEXT = {
  save: ['Enregistrer la classe pour le hors connexion', 'Save this class for offline'],
  pdf: ['Ajouter les livrets PDF', 'Add the PDF booklets'],
  saving: ['Enregistrement…', 'Saving…'],
  saved: ['Classe enregistrée sur cet appareil. Cours, exercices et diaporamas s’ouvrent sans connexion.', 'Class saved on this device. Lessons, exercises and slides open without a connection.'],
  remove: ['Retirer de cet appareil', 'Remove from this device'],
  failed: ['L’enregistrement n’est pas complet. Vérifie la connexion et l’espace libre, puis recommence : ce qui est déjà reçu ne sera pas repris.', 'The copy is not complete. Check the connection and the free space, then try again: what was received is not downloaded twice.'],
  offline: ['Connecte-toi à Internet pour enregistrer cette classe.', 'Connect to the internet to save this class.'],
};

export async function mountSaveClass(host, course, { lang = 'fr', env = globalThis } = {}) {
  if (!canSave(env)) return;
  const L = lang === 'fr' ? 0 : 1, t = (k) => TEXT[k][L], doc = host.ownerDocument;
  let manifest = null;
  try { manifest = await loadManifest(course, env); } catch { /* offline and never opened */ }
  const el = (tag, props = {}, ...children) => { const node = Object.assign(doc.createElement(tag), props); node.append(...children); return node; };
  const draw = (message = '') => {
    const state = savedClasses(env)[course], status = el('p', { className: 'v8-save-status' }, message);
    status.setAttribute('role', 'status');
    if (state) {
      const remove = el('button', { type: 'button', className: 'v8-btn' }, t('remove'));
      remove.addEventListener('click', async () => { remove.disabled = true; await removeClass(course, env); draw(); });
      status.textContent = message || t('saved');
      host.replaceChildren(status, remove);
      return;
    }
    if (!manifest) { status.textContent = t('offline'); host.replaceChildren(status); return; }
    const box = el('input', { type: 'checkbox' });
    const button = el('button', { type: 'button', className: 'v8-btn' });
    const label = () => { button.textContent = `${t('save')} · ${megabytes(sizeOf(entriesOf(manifest, box.checked)), lang)}`; };
    box.addEventListener('change', label); label();
    button.addEventListener('click', async () => {
      button.disabled = box.disabled = true; status.textContent = t('saving');
      try {
        const result = await saveClass(course, { pdf: box.checked, env, onProgress: (n, total) => { button.textContent = `${t('saving')} ${Math.min(100, Math.round(100 * n / total))} %`; } });
        if (result.ok) return draw();
      } catch { /* told below */ }
      draw(t('failed'));
    });
    const pdfSize = sizeOf(manifest.pdf);
    host.replaceChildren(button, ...(pdfSize ? [el('label', { className: 'v8-save-pdf' }, box, ` ${t('pdf')} (+${megabytes(pdfSize, lang)})`)] : []), status);
  };
  draw();
}
