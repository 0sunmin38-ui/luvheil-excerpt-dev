const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../../hub-prototype/ds/hub-data.js');

// 주인이 관리 페이지에서 고치는 실제 데이터 대신, 고정된 사본(fixtures)을 읽는다
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/data', f), 'utf8'));

test('toPair: 사진이 있으면 사진마다 한 컷 (개수는 주인이 고치는 값이라 모양만 본다)', () => {
  const j = read('pairs/cloud9.json');
  const p = H.toPair(j);
  assert.ok(p.images.length >= 1);
  assert.equal(p.images.length, j.photos.length);
  assert.equal(p.images[0].src, j.photos[0].src);
  assert.equal(p.images.at(-1).i, p.images.length - 1);
  assert.ok(p.images.every(im => !('by' in im)));
});

test('toPair: 사진 없으면 표지 12컷 @artist, src 없음', () => {
  const p = H.toPair(read('pairs/joy.json'));
  assert.equal(p.images.length, 12);
  assert.equal(p.images[0].src, undefined);
});

test('toPair: 데이터에 by 가 남아 있어도 화면용 사진에는 싣지 않는다', () => {
  const p = H.toPair({ id: 'x', owner: 'me', photos: [{ src: 'a.jpg', by: '@old' }], posts: [] });
  assert.deepEqual(p.images[0], { i: 0, src: 'a.jpg', gift: false });
});

test('toPair: 글 날짜는 화면용 YYYY.MM.DD', () => {
  const j = read('pairs/joy.json');
  j.posts = [{ id: 'p1', title: 't', date: '2026-12-16' }];
  assert.equal(H.toPair(j).posts[0].date, '2026.12.16');
});

test('toPair: talk 이 실제 이름으로 들어 있다', () => {
  const p = H.toPair(read('pairs/cloud9.json'));
  assert.equal(p.talk.lines[0].who, p.a);
  assert.equal(p.talk.lines[1].who, p.b);
  assert.equal(p.talk.status, p.radio[0][1]);
});

test('데이터 파일: site.json 모양', () => {
  const s = read('site.json');
  assert.deepEqual(s.pairs, ['cloud9', 'joy', 'yun']);
  assert.equal(s.about.name, 'Didi.');
  assert.equal(s.about.chars.length, 4);
  assert.equal(s.type.width, 560);
});
