/* 프로필 메이커 문서 모델. 브라우저: PM.doc / node: module.exports */
(function () {
  'use strict';
  /* main = 메인 커플(사진 1~3장 가로로). 옛 collage 는 normalizeDoc 이 main(+넘친 카드는 list)으로 바꾼다.
     text·info 는 옛 문서 호환용으로만 남음(어느 테마에서도 추가·표시하지 않음) */
  const BLOCK_TYPES = ['banner', 'talk', 'main', 'list', 'text', 'info'];
  const MAX_CARDS = 3;
  /* 테마 id 이름 바꿈: room→mac, music→album */
  const THEME_RENAME = { room: 'mac', music: 'album' };
  const BAD = new Set(['__proto__', 'prototype', 'constructor']);
  const KEY = /^[A-Za-z][A-Za-z0-9_]*$/;
  let seq = 0;
  const uid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

  const str = v => (v == null ? '' : String(v));
  const photo = v => (typeof v === 'string' && v ? v : null);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function newCard() { return { id: uid(), photo: null, title: '', by: '' }; }
  function newBlock(type) {
    const id = uid();
    switch (type) {
      case 'main': return { id, type, title: 'Main Pairing', cards: [newCard(), newCard()] };
      case 'list': return { id, type, title: 'Albums', items: [] };
      case 'talk': return { id, type, title: 'Team Radio', raw: '' };
      case 'text': return { id, type, title: 'Notes', body: '' };
      case 'info': return { id, type, title: 'Profile', rows: [{ id: uid(), label: '', value: '' }] };
      case 'banner': return { id, type, photo: null, kind: 'Paddock Interview', who: '', line: '', live: true, bug: true, l3: true };
    }
    throw new Error('unknown block type: ' + type);
  }
  function createDoc(themeId, defaultBlocks) {
    return { v: 1, theme: themeId, palette: {}, profile: { name: '', handle: '', about: '', photo: null, fields: [] }, shell: {}, blocks: defaultBlocks || [] };
  }

  const findBlock = (doc, id) => doc.blocks.find(b => b.id === id);
  function addBlock(doc, type, index = doc.blocks.length) {
    const b = newBlock(type);
    doc.blocks.splice(Math.max(0, Math.min(index, doc.blocks.length)), 0, b);
    return b;
  }
  function moveIn(arr, id, to) {
    const i = arr.findIndex(x => x.id === id); if (i < 0) return;
    const [x] = arr.splice(i, 1);
    arr.splice(Math.max(0, Math.min(to, arr.length)), 0, x);
  }
  const removeBlock = (doc, id) => { doc.blocks = doc.blocks.filter(b => b.id !== id); };
  const moveBlock = (doc, id, to) => moveIn(doc.blocks, id, to);
  function addCard(block) { if (block.cards.length >= MAX_CARDS) return null; const c = newCard(); block.cards.push(c); return c; }
  const removeCard = (block, id) => { if (block.cards.length > 1) block.cards = block.cards.filter(c => c.id !== id); };
  const moveCard = (block, id, to) => moveIn(block.cards, id, to);
  const setTheme = (doc, themeId) => { doc.theme = themeId; };

  /* setPath: 허용된 경로·필드만. 성공 true, 거부 false */
  const FIELDS = {
    profile: ['name', 'handle', 'about', 'photo'],
    block: ['title', 'raw', 'body', 'photo', 'kind', 'who', 'line', 'live', 'bug', 'l3', 'slot'],
    card: ['photo', 'title', 'by'],
    item: ['photo', 'title', 'by'],
    row: ['label', 'value'],
  };
  function setPath(doc, bind, value) {
    if (typeof bind !== 'string') return false;
    const dot = bind.lastIndexOf('.'); if (dot < 0) return false;
    const head = bind.slice(0, dot), field = bind.slice(dot + 1);
    if (BAD.has(field) || !KEY.test(field)) return false;
    if (head === 'profile') {
      if (!FIELDS.profile.includes(field)) return false;
      doc.profile[field] = value; return true;
    }
    if (head.startsWith('shell.')) {
      const theme = head.slice(6);
      if (!KEY.test(theme) || BAD.has(theme)) return false;
      if (!own(doc.shell, theme) || typeof doc.shell[theme] !== 'object' || !doc.shell[theme]) doc.shell[theme] = {};
      doc.shell[theme][field] = value; return true;
    }
    const [kind, bid, sub, extra] = head.split(':');
    if (extra !== undefined || !FIELDS[kind] || kind === 'profile') return false;
    const b = bid && findBlock(doc, bid); if (!b) return false;
    let target;
    if (kind === 'block') { if (sub !== undefined) return false; target = b; }
    else if (kind === 'card') target = (b.cards || []).find(c => c.id === sub);
    else if (kind === 'item') target = (b.items || []).find(c => c.id === sub);
    else if (kind === 'row') target = /^\d+$/.test(sub || '') ? (b.rows || [])[+sub] : undefined;
    if (!target || !FIELDS[kind].includes(field)) return false;
    target[field] = value; return true;
  }

  /* normalizeDoc: 깨진 v1 문서를 열 수 있게 정리. 미래 버전은 null */
  function normalizeDoc(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (raw.v !== undefined && raw.v !== 1) return null;
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const p = obj(raw.profile);
    const ren = k => (own(THEME_RENAME, k) ? THEME_RENAME[k] : k);
    const rekey = o => { const out = {}; for (const k of Object.keys(o)) if (!BAD.has(k)) { const n = ren(k); if (!own(out, n) || n === k) out[n] = o[k]; } return out; };
    const doc = createDoc(typeof raw.theme === 'string' && KEY.test(raw.theme) ? ren(raw.theme) : 'rider', []);
    doc.palette = rekey(obj(raw.palette)); doc.shell = rekey(obj(raw.shell));
    doc.profile = {
      name: str(p.name), handle: str(p.handle), about: str(p.about), photo: photo(p.photo),
      fields: (Array.isArray(p.fields) ? p.fields : []).filter(f => f && typeof f === 'object').map(f => ({ label: str(f.label), value: str(f.value) })),
    };
    const seen = new Set();
    const card = c => ({ id: typeof c.id === 'string' && c.id ? c.id : uid(), photo: photo(c.photo), title: str(c.title), by: str(c.by) });
    for (const b of Array.isArray(raw.blocks) ? raw.blocks : []) {
      if (b && b.type === 'collage') {
        /* 옛 콜라주 → 메인 커플(앞 3장) + 넘친 카드는 바로 뒤 앨범(list) */
        const cards = (Array.isArray(b.cards) ? b.cards : []).filter(c => c && typeof c === 'object').map(card);
        const m = newBlock('main');
        if (typeof b.id === 'string' && b.id && !seen.has(b.id)) m.id = b.id;
        seen.add(m.id); m.title = b.title === undefined ? m.title : str(b.title);
        m.cards = cards.length ? cards.slice(0, MAX_CARDS) : [newCard()];
        doc.blocks.push(m);
        const rest = cards.slice(MAX_CARDS);
        if (rest.length) { const l = newBlock('list'); l.title = ''; l.items = rest; seen.add(l.id); doc.blocks.push(l); }
        continue;
      }
      if (!b || !BLOCK_TYPES.includes(b.type)) continue;
      const n = newBlock(b.type);
      if (typeof b.id === 'string' && b.id && !seen.has(b.id)) n.id = b.id;
      seen.add(n.id);
      if (b.slot != null) n.slot = str(b.slot);
      if (b.title !== undefined) n.title = str(b.title);
      if (b.type === 'main') {
        const cards = (Array.isArray(b.cards) ? b.cards : []).filter(c => c && typeof c === 'object').map(card).slice(0, MAX_CARDS);
        n.cards = cards.length ? cards : [newCard()];
      } else if (b.type === 'list') {
        n.items = (Array.isArray(b.items) ? b.items : []).filter(i => i && typeof i === 'object')
          .map(i => ({ id: typeof i.id === 'string' && i.id ? i.id : uid(), photo: photo(i.photo), title: str(i.title), by: str(i.by) }));
      } else if (b.type === 'info') {
        n.rows = (Array.isArray(b.rows) ? b.rows : []).filter(r => r && typeof r === 'object')
          .map(r => ({ id: typeof r.id === 'string' && r.id ? r.id : uid(), label: str(r.label), value: str(r.value) }));
      } else if (b.type === 'talk') n.raw = str(b.raw);
      else if (b.type === 'text') n.body = str(b.body);
      else if (b.type === 'banner') {
        n.photo = photo(b.photo); n.kind = b.kind === undefined ? n.kind : str(b.kind); n.who = str(b.who); n.line = str(b.line);
        for (const k of ['live', 'bug', 'l3']) if (typeof b[k] === 'boolean') n[k] = b[k];
      }
      doc.blocks.push(n);
    }
    return doc;
  }

  function photoIds(doc) {
    const out = [];
    const add = v => { if (v) out.push(v); };
    add(doc.profile && doc.profile.photo);
    for (const b of doc.blocks) {
      add(b.photo);
      (b.cards || []).forEach(c => add(c.photo));
      (b.items || []).forEach(i => add(i.photo));
    }
    return [...new Set(out)];
  }

  const api = { uid, BLOCK_TYPES, MAX_CARDS, THEME_RENAME, newBlock, newCard, createDoc, addBlock, removeBlock, moveBlock, findBlock, addCard, removeCard, moveCard, setTheme, setPath, normalizeDoc, photoIds };
  if (typeof window !== 'undefined') (window.PM ||= {}).doc = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
