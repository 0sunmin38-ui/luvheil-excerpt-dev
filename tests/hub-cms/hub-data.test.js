const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../../hub-prototype/ds/hub-data.js');

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../../hub-prototype/data', f), 'utf8'));

test('toPair: 사진이 있으면 사진마다 한 컷, by 는 사진의 by', () => {
  const p = H.toPair(read('pairs/cloud9.json'));
  assert.equal(p.images.length, 6);
  assert.equal(p.images[0].by, '@hearts');
  assert.equal(p.images[0].src, 'assets/cloud9/HZMKXuLb0AAn3Kc.jpeg');
  assert.equal(p.images[5].i, 5);
});

test('toPair: 사진 없으면 표지 12컷 @artist, src 없음', () => {
  const p = H.toPair(read('pairs/joy.json'));
  assert.equal(p.images.length, 12);
  assert.equal(p.images[0].by, '@artist');
  assert.equal(p.images[0].src, undefined);
});

test('toPair: 사진 by 가 없으면 @owner', () => {
  const p = H.toPair({ id: 'x', owner: 'me', photos: [{ src: 'a.jpg' }], posts: [] });
  assert.equal(p.images[0].by, '@me');
});

test('toPair: 글 날짜는 화면용 YYYY.MM.DD', () => {
  const j = read('pairs/joy.json');
  j.posts = [{ id: 'p1', title: 't', kind: '로그', date: '2026-12-16' }];
  assert.equal(H.toPair(j).posts[0].date, '2026.12.16');
});

test('toPair: talk 이 실제 이름으로 들어 있다', () => {
  const p = H.toPair(read('pairs/cloud9.json'));
  assert.equal(p.talk.lines[0].who, 'Cloud');
  assert.equal(p.talk.lines[1].who, 'Nine');
  assert.equal(p.talk.status, p.radio[0][1]);
});

test('데이터 파일: site.json 모양', () => {
  const s = read('site.json');
  assert.deepEqual(s.pairs, ['cloud9', 'joy', 'yun']);
  assert.equal(s.about.name, 'Didi.');
  assert.equal(s.about.chars.length, 4);
  assert.equal(s.type.width, 560);
});
