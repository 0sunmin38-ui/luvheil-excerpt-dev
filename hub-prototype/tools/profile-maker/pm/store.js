/* 저장: 문서는 localStorage(사진은 id 만), 사진 바이트는 IndexedDB. 브라우저 전용: PM.store */
(function () {
  'use strict';
  const PM = window.PM;
  const KEY = 'profile-maker-v1', DB_NAME = 'profile-maker', OS = 'photos';
  const OLD_TEXT = 'motivo1-profile-v1', OLD_TEAM = 'motivo1-team', OLD_DB = 'motivo1';
  let timer = null, pending = null, gen = 0, dbP = null;
  const test = { failImport: false };

  class LoadError extends Error {}
  const report = e => { console.warn('[profile-maker] 저장 실패', e); if (typeof api.onError === 'function') api.onError(e); };

  function load() {
    const raw = localStorage.getItem(KEY);
    if (raw == null) return null;
    let j; try { j = JSON.parse(raw); } catch (e) { throw new LoadError('저장된 문서를 읽을 수 없어요'); }
    const d = PM.doc.normalizeDoc(j);
    if (!d) throw new LoadError('이 버전의 저장은 열 수 없어요');
    return d;
  }
  function write(doc) {
    if (PM.doc.photoIds(doc).some(id => /^(data|blob):/.test(id))) throw new Error('문서에 사진 바이트가 들어갈 수 없어요');
    localStorage.setItem(KEY, JSON.stringify(doc));
  }
  function save(doc) {
    pending = doc; clearTimeout(timer);
    const g = gen;
    timer = setTimeout(() => {
      timer = null; const d = pending; pending = null;
      if (g !== gen || !d) return;
      try { write(d); } catch (e) { report(e); }
    }, 300);
  }
  function saveNow(doc) { clearTimeout(timer); timer = null; pending = null; write(doc); }
  function flush() { if (pending) saveNow(pending); }
  /* 다른 탭이 새 문서를 썼을 때: 이 탭의 대기 저장(오래된 문서)을 버린다 */
  function cancelPending() { clearTimeout(timer); timer = null; pending = null; }

  function open(name, create) {
    return new Promise((res, rej) => {
      const r = indexedDB.open(name, 1);
      r.onupgradeneeded = () => { if (create) r.result.createObjectStore(OS); else r.transaction.abort(); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('IndexedDB blocked'));
    });
  }
  function db() { return dbP || (dbP = open(DB_NAME, true).catch(e => { dbP = null; throw e; })); }
  async function tx(mode, fn, database) {
    const d = database || await db();
    return new Promise((res, rej) => {
      const t = d.transaction(OS, mode); const req = fn(t.objectStore(OS));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('IndexedDB abort'));
    });
  }
  function checkRec(rec) {
    if (!rec || typeof rec.src !== 'string' || !rec.src) throw new Error('사진 데이터가 없어요');
    return { src: rec.src, x: +rec.x || 0, y: +rec.y || 0, s: +rec.s || 1 };
  }
  async function putPhoto(rec) { const r = checkRec(rec), id = PM.doc.uid(); await tx('readwrite', s => s.put(r, id)); return id; }
  async function setPhoto(id, rec) { const r = checkRec(rec); await tx('readwrite', s => s.put(r, id)); }
  const getPhoto = id => (id ? tx('readonly', s => s.get(id)) : Promise.resolve(undefined));
  const deletePhoto = id => tx('readwrite', s => s.delete(id));
  /* ids 중 문서가 더는 참조하지 않는 것만 지움. 문서를 저장한 뒤에 부른다 */
  async function release(doc, ids) {
    const keep = new Set(PM.doc.photoIds(doc));
    /* 다른 탭이 마지막으로 저장한 문서가 아직 쓰는 사진도 남긴다 */
    try { const stored = PM.doc.normalizeDoc(JSON.parse(localStorage.getItem(KEY))); if (stored) PM.doc.photoIds(stored).forEach(id => keep.add(id)); } catch (e) { /* 읽을 수 없으면 넘어감 */ }
    const gone = [...new Set(ids)].filter(id => id && !keep.has(id));
    if (gone.length) await tx('readwrite', s => { gone.forEach(id => s.delete(id)); });
  }
  async function clearAll() {
    clearTimeout(timer); timer = null; pending = null; gen++;
    localStorage.removeItem(KEY);
    await tx('readwrite', s => s.clear());
  }

  async function readOldPhotos() {
    const map = new Map();
    if (indexedDB.databases) { const list = await indexedDB.databases(); if (!list.some(d => d.name === OLD_DB)) return map; }
    let d; try { d = await open(OLD_DB, false); } catch (e) { return map; }
    try {
      if (!d.objectStoreNames.contains(OS)) return map;
      const keys = await tx('readonly', s => s.getAllKeys(), d), vals = await tx('readonly', s => s.getAll(), d);
      keys.forEach((k, i) => { if (typeof k === 'string' && vals[i] && vals[i].src) map.set(k, vals[i]); });
    } finally { d.close(); }
    return map;
  }
  async function importRiderPhotos(map) {
    if (test.failImport) throw new Error('import 실패(시험)');
    const recs = [...map].map(([k, v]) => ['old:' + k, checkRec(v)]);
    if (recs.length) await tx('readwrite', s => { recs.forEach(([id, r]) => s.put(r, id)); });
  }
  async function loadOrMigrate() {
    const d = load(); if (d) return d;
    const text = localStorage.getItem(OLD_TEXT), team = localStorage.getItem(OLD_TEAM);
    const photos = await readOldPhotos();
    if (text == null && team == null && !photos.size) return null;
    const g = gen;
    const doc = PM.migrate.fromRider({ text, team, photos });
    await importRiderPhotos(photos);           // 사진 복사가 다 끝나야
    if (g !== gen) return null;
    saveNow(doc);                              // 새 문서를 쓴다
    return doc;
  }

  const api = { KEY, LoadError, load, save, saveNow, flush, cancelPending, putPhoto, setPhoto, getPhoto, deletePhoto, release, clearAll, importRiderPhotos, loadOrMigrate, gen: () => gen, onError: null, __test: test };
  PM.store = api;
})();
