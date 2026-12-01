/*
 * Film Diary — local runtime
 * Stands in for the hosted platform when the page runs on its own (GitHub Pages, a local server).
 * Everything is kept in this browser's IndexedDB: films, settings, screenshots and posters you add.
 * Nothing is sent anywhere, except the TMDB requests you switch on yourself in Settings.
 */
(function () {
  if (window.claude && typeof window.claude.use === 'function') return;

  const DB_NAME = 'film-diary', DB_VER = 1;
  let idb = null;
  const openIDB = () => new Promise((ok, no) => {
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('docs')) d.createObjectStore('docs'); if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const tx = (store, mode, fn) => new Promise((ok, no) => { const t = idb.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => ok(out && out.result); t.onerror = () => no(t.error); });
  const all = store => new Promise((ok, no) => { const out = new Map(); const r = idb.transaction(store).objectStore(store).openCursor(); r.onsuccess = () => { const c = r.result; if (c) { out.set(c.key, c.value); c.continue(); } else ok(out); }; r.onerror = () => no(r.error); });

  const docs = new Map();          // path -> data
  const blobUrls = new Map();      // asset id -> object URL
  const docSubs = new Map();       // path -> Set(fn)
  const colSubs = new Map();       // collection path -> Set(fn)
  const clone = v => JSON.parse(JSON.stringify(v));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const parent = p => p.split('/').slice(0, -1).join('/');
  const meta = { fromCache: false, hasPendingWrites: false };
  const snapDoc = (path) => { const d = docs.get(path); return { id: path.split('/').pop(), exists: !!d, data: () => d ? clone(d) : undefined, metadata: meta }; };
  const snapCol = (cp) => { const list = [...docs.keys()].filter(k => parent(k) === cp).sort().map(snapDoc); return { docs: list, size: list.length, empty: !list.length, docChanges: () => [], metadata: meta }; };
  let queued = false;
  const notify = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; for (const [p, fs] of docSubs) for (const f of fs) f(snapDoc(p)); for (const [c, fs] of colSubs) for (const f of fs) f(snapCol(c)); }); };
  const persist = (path) => tx('docs', 'readwrite', s => docs.has(path) ? s.put(docs.get(path), path) : s.delete(path)).catch(e => console.error('save failed', e));
  const merge = (a, b) => { for (const k in b) { const v = b[k]; if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], v); else a[k] = v; } return a; };

  const docRef = (path) => ({
    id: path.split('/').pop(), path,
    get: async () => snapDoc(path),
    set: async (data) => { docs.set(path, clone(data)); notify(); await persist(path); },
    update: async (data) => { if (!docs.has(path)) throw { code: 'invalid_argument', message: 'document does not exist' }; docs.set(path, merge(docs.get(path), clone(data))); notify(); await persist(path); },
    delete: async () => { docs.delete(path); notify(); await persist(path); },
    onSnapshot: (next) => { if (!docSubs.has(path)) docSubs.set(path, new Set()); docSubs.get(path).add(next); setTimeout(() => next(snapDoc(path))); return () => docSubs.get(path).delete(next); },
    collection: (p) => colRef(path + '/' + p),
  });
  const colRef = (cp) => ({
    path: cp,
    doc: (id) => docRef(cp + '/' + (id || uid())),
    add: async (data) => { const r = docRef(cp + '/' + uid()); await r.set(data); return r; },
    get: async () => snapCol(cp),
    onSnapshot: (next) => { if (!colSubs.has(cp)) colSubs.set(cp, new Set()); colSubs.get(cp).add(next); setTimeout(() => next(snapCol(cp))); return () => colSubs.get(cp).delete(next); },
    where() { return this; }, orderBy() { return this; }, limit() { return this; },
  });
  const db = { doc: docRef, collection: colRef };

  const assets = {
    upload: async (blob) => { const id = 'a' + uid(); await tx('blobs', 'readwrite', s => s.put(blob, id)); const url = URL.createObjectURL(blob); blobUrls.set(id, url); return { id, url: 'local:' + id, sizeBytes: blob.size, contentType: blob.type }; },
    delete: async (id) => { await tx('blobs', 'readwrite', s => s.delete(id)); const u = blobUrls.get(id); if (u) URL.revokeObjectURL(u); blobUrls.delete(id); },
    list: async () => ({ assets: [...blobUrls.keys()].map(id => ({ id })), usage: {} }),
  };
  window.__localAssetUrl = (ref) => blobUrls.get(String(ref).replace(/^local:/, '')) || null;

  const user = { isOwner: async () => true, canEdit: async () => true, can: async () => null, id: async () => 'local', me: async () => ({ id: 'local', name: '', isOwner: true, canEdit: true }) };

  const ready = (async () => {
    idb = await openIDB();
    for (const [k, v] of await all('docs')) docs.set(k, v);
    for (const [k, b] of await all('blobs')) blobUrls.set(k, URL.createObjectURL(b));
  })();

  window.FILM_DIARY_LOCAL = true;
  window.claude = {
    use: async (name) => {
      try { await ready; } catch (e) { console.error('IndexedDB unavailable', e); return null; }
      return { db, assets, user }[name] || null;
    },
  };
})();
