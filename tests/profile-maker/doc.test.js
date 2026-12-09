const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../../hub-prototype/tools/profile-maker/pm/doc.js');

test('createDoc 기본 모양', () => {
  const d = D.createDoc('rider', []);
  assert.equal(d.v, 1); assert.equal(d.theme, 'rider'); assert.equal(d.blocks.length, 0);
  assert.deepEqual(d.profile, { name: '', handle: '', about: '', photo: null, fields: [] });
  assert.deepEqual(d.shell, {}); assert.deepEqual(d.palette, {});
});

test('newBlock 기본값', () => {
  const c = D.newBlock('main');
  assert.equal(c.type, 'main'); assert.equal(c.title, 'Main Pairing');
  assert.equal(c.cards.length, 2, '메인 커플 기본 2장');
  assert.deepEqual(Object.keys(c.cards[0]).sort(), ['by', 'id', 'photo', 'title']);
  assert.throws(() => D.newBlock('collage'), '콜라주 없음');
  assert.deepEqual(D.newBlock('list').items, []);
  assert.equal(D.newBlock('talk').title, 'Team Radio');
  assert.equal(D.newBlock('text').body, '');
  assert.equal(D.newBlock('info').rows.length, 1);
  const b = D.newBlock('banner');
  assert.equal(b.kind, 'Paddock Interview'); assert.equal(b.live && b.bug && b.l3, true);
  assert.throws(() => D.newBlock('video'));
  assert.deepEqual(D.BLOCK_TYPES, ['banner', 'talk', 'main', 'list', 'text', 'info']);
});

test('블록 추가·이동·삭제', () => {
  const d = D.createDoc('rider', []);
  const ids = ['text', 'list', 'talk'].map(t => D.addBlock(d, t).id);
  D.moveBlock(d, ids[2], 0);
  assert.deepEqual(d.blocks.map(b => b.id), [ids[2], ids[0], ids[1]]);
  D.removeBlock(d, ids[0]);
  assert.equal(d.blocks.length, 2);
  assert.equal(D.findBlock(d, ids[1]).type, 'list');
  const first = D.addBlock(d, 'text', 0); assert.equal(d.blocks[0], first);
});

test('카드 추가·이동·삭제', () => {
  const b = D.newBlock('main');
  const ids = b.cards.map(c => c.id);
  const n = D.addCard(b); assert.equal(b.cards.length, 3);
  assert.equal(D.addCard(b), null, '최대 3장'); assert.equal(b.cards.length, 3);
  D.moveCard(b, n.id, 0); assert.equal(b.cards[0].id, n.id);
  D.removeCard(b, ids[0]); assert.deepEqual(b.cards.map(c => c.id), [n.id, ids[1]]);
  D.removeCard(b, ids[1]); D.removeCard(b, n.id); assert.equal(b.cards.length, 1, '최소 1장');
});

test('setPath 경로들', () => {
  const d = D.createDoc('rider', []);
  const b = D.addBlock(d, 'main'); const c = b.cards[0];
  D.setPath(d, 'card:' + b.id + ':' + c.id + '.title', 'A&B');
  assert.equal(c.title, 'A&B');
  D.setPath(d, 'shell.rider.team', 'RAVEN');
  assert.equal(d.shell.rider.team, 'RAVEN');
  D.setPath(d, 'profile.name', 'NICK'); assert.equal(d.profile.name, 'NICK');
  D.setPath(d, 'block:' + b.id + '.title', 'T'); assert.equal(b.title, 'T');
  const l = D.addBlock(d, 'list'); l.items.push({ id: 'i1', photo: null, title: '', by: '' });
  D.setPath(d, 'item:' + l.id + ':i1.by', '@x'); assert.equal(l.items[0].by, '@x');
  const inf = D.addBlock(d, 'info');
  D.setPath(d, 'row:' + inf.id + ':0.label', 'MBTI'); assert.equal(inf.rows[0].label, 'MBTI');
});

test('setPath 거부: 위험 키·없는 필드·없는 ID', () => {
  const d = D.createDoc('rider', []);
  const b = D.addBlock(d, 'main');
  for (const p of ['profile.__proto__', 'shell.__proto__.x', 'shell.rider.constructor', 'shell.prototype.x',
    'profile.evil', 'block:nope.title', 'card:' + b.id + ':nope.title', 'block:' + b.id + '.__proto__', 'garbage', 'card:' + b.id + ':' + b.cards[0].id + '.id', 'card:' + b.id + ':' + b.cards[0].id + '.size']) {
    assert.equal(D.setPath(d, p, 'X'), false, p);
  }
  assert.equal({}.x, undefined); assert.equal(Object.prototype.polluted, undefined);
  assert.equal(d.profile.evil, undefined);
});

test('setTheme 왕복해도 shell·palette 유지', () => {
  const d = D.createDoc('rider', []);
  d.shell.rider = { team: 'RAVEN' }; d.palette.rider = { team: 'RAVEN', accent: '#17181b' };
  D.setTheme(d, 'album'); assert.equal(d.theme, 'album');
  D.setTheme(d, 'rider');
  assert.deepEqual(d.shell.rider, { team: 'RAVEN' });
  assert.deepEqual(d.palette.rider, { team: 'RAVEN', accent: '#17181b' });
});

test('normalizeDoc', () => {
  assert.equal(D.normalizeDoc(null), null);
  assert.equal(D.normalizeDoc('x'), null);
  assert.equal(D.normalizeDoc({ v: 2 }), null);
  const d = D.normalizeDoc({ v: 1, blocks: [{ type: 'video' }, { type: 'text', id: 'a' }, { type: 'list', id: 'l', items: [{ title: 3 }, 'bad'] }, { type: 'info', id: 'i' }, { type: 'main', id: 'c', cards: [{ size: 'zz' }] }] });
  assert.deepEqual(d.blocks.map(b => b.type), ['text', 'list', 'info', 'main']);
  assert.ok(Array.isArray(d.profile.fields));
  assert.equal(typeof d.shell, 'object'); assert.equal(typeof d.palette, 'object');
  assert.equal(d.theme, 'rider');
  const l = d.blocks[1];
  assert.equal(l.items.length, 1); assert.equal(typeof l.items[0].id, 'string');
  assert.deepEqual([l.items[0].photo, l.items[0].title, l.items[0].by], [null, '3', '']);
  assert.deepEqual(d.blocks[2].rows, []);
  assert.equal(d.blocks[3].cards[0].size, undefined);
  assert.equal(d.blocks[0].body, '');
  const ids = new Set(); D.normalizeDoc({ v: 1, blocks: [{ type: 'text', id: 'x' }, { type: 'text', id: 'x' }] }).blocks.forEach(b => ids.add(b.id));
  assert.equal(ids.size, 2, '중복 id 는 새로 매김');
});

test('photoIds', () => {
  const d = D.createDoc('rider', []);
  d.profile.photo = 'p0';
  const c = D.addBlock(d, 'main'); c.cards[0].photo = 'c0';
  const l = D.addBlock(d, 'list'); l.items.push({ id: 'i', photo: 'a0', title: '', by: '' });
  const b = D.addBlock(d, 'banner'); b.photo = 'b0';
  assert.deepEqual(D.photoIds(d).sort(), ['a0', 'b0', 'c0', 'p0']);
});

test('normalizeDoc: 옛 콜라주 → 메인 커플 3장 + 넘친 카드는 바로 뒤 앨범(사진 보존)', () => {
  const cards = ['a', 'b', 'c', 'd', 'e'].map((x, i) => ({ id: 'k' + i, size: 's', caption: true, photo: 'p' + x, title: 'T' + x, by: '@' + x }));
  const d = D.normalizeDoc({ v: 1, blocks: [{ type: 'talk', id: 't' }, { type: 'collage', id: 'c', title: 'Main', cards }, { type: 'list', id: 'l' }] });
  assert.deepEqual(d.blocks.map(b => b.type), ['talk', 'main', 'list', 'list']);
  const m = d.blocks[1];
  assert.equal(m.id, 'c'); assert.equal(m.title, 'Main');
  assert.deepEqual(m.cards.map(c => [c.id, c.photo, c.title, c.by]), [['k0', 'pa', 'Ta', '@a'], ['k1', 'pb', 'Tb', '@b'], ['k2', 'pc', 'Tc', '@c']]);
  assert.deepEqual(d.blocks[2].items.map(i => i.photo), ['pd', 'pe']);
  assert.deepEqual(D.photoIds(d).sort(), ['pa', 'pb', 'pc', 'pd', 'pe']);
  assert.equal(D.normalizeDoc({ v: 1, blocks: [{ type: 'collage', cards: [] }] }).blocks[0].cards.length, 1, '빈 콜라주도 1장');
});

test('normalizeDoc: 테마 id 이름 바꿈 room→mac, music→album (shell·palette 키도)', () => {
  const d = D.normalizeDoc({ v: 1, theme: 'music', palette: { music: { key: 'blue' }, room: { hue: 30 }, rider: { team: 'RAVEN' } }, shell: { room: { title: 'W' } } });
  assert.equal(d.theme, 'album');
  assert.deepEqual(d.palette, { album: { key: 'blue' }, mac: { hue: 30 }, rider: { team: 'RAVEN' } });
  assert.deepEqual(d.shell, { mac: { title: 'W' } });
  assert.equal(D.normalizeDoc({ v: 1, theme: 'room' }).theme, 'mac');
});
