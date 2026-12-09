const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../hub-prototype/tools/profile-maker/pm/migrate.js');

/* 옛 motivo1_profile.html 의 실제 저장 모양: fixed 11칸(DOM 순서), 사진 f0~f4 */
const OLD_FIXED = ['NICK', '@nick', 'RAVEN', '9', 'About', 'Notice', 'RIDER: go\nCREW CHIEF: box', 'ALEX', 'hi', 'A & B', '@maker'];
const photos = () => new Map([
  ['f0', { src: 'data:p', x: 0, y: 0, s: 1 }], ['f1', { src: 'data:b', x: 1, y: 2, s: 1.5 }],
  ['f2', { src: 'data:m', x: 0, y: 0, s: 1 }], ['f4', { src: 'data:s2', x: 0, y: 0, s: 1 }],
  ['ax1', { src: 'data:a', x: 0, y: 0, s: 1 }]]);

test('fromRider: 글자·색·앨범·숨김', () => {
  const d = M.fromRider({
    text: JSON.stringify({ fixed: OLD_FIXED, albums: [{ id: 'x1', t: 'Alb1', c: '@c1' }, { id: 'x2', t: 'Alb2', c: '@c2' }], hide: ['hide-live'] }),
    team: JSON.stringify(['ARDOR', '#c81e2c']), photos: photos(),
  });
  assert.equal(d.theme, 'rider'); assert.equal(d.v, 1);
  assert.deepEqual([d.profile.name, d.profile.handle, d.profile.about], ['NICK', '@nick', 'About']);
  assert.deepEqual(d.shell.rider, { team: 'RAVEN', no: '9', notice: 'Notice' });
  assert.deepEqual(d.palette.rider, { team: 'ARDOR', accent: '#c81e2c' });
  assert.deepEqual(d.blocks.map(b => b.type), ['talk', 'banner', 'main', 'list']);
  assert.ok(d.blocks.every(b => b.slot === undefined), '왼쪽·오른쪽은 테마가 정함(대화만 왼쪽)');
  const [talk, banner, collage, list] = d.blocks;
  assert.equal(talk.raw, 'RIDER: go\nCREW CHIEF: box');
  assert.deepEqual([banner.who, banner.line, banner.live, banner.bug, banner.l3], ['ALEX', 'hi', false, true, true]);
  assert.equal(banner.photo, 'old:f1');
  assert.equal(d.profile.photo, 'old:f0');
  assert.equal(collage.cards.length, 3, '옛 P1 + 샷 2장 = 메인 커플 3장');
  assert.deepEqual(collage.cards.map(c => c.photo), ['old:f2', null, 'old:f4']);
  assert.deepEqual([collage.cards[0].title, collage.cards[0].by], ['A & B', '@maker']);
  assert.equal(collage.title, 'Main Pairing'); assert.equal(list.title, 'Standings');
  assert.equal(list.items.length, 2);
  assert.deepEqual(list.items.map(i => [i.title, i.by, i.photo]), [['Alb1', '@c1', 'old:ax1'], ['Alb2', '@c2', null]]);
});

test('fromRider: 옛 기본 글자는 빈칸으로(자리 표시가 보이게)', () => {
  const d = M.fromRider({ text: JSON.stringify({ fixed: ['닉네임', '@id', 'RAVEN', '9', '', '', 'RIDER: 내용\nCREW CHIEF: 내용', '캐릭터', '한마디', '이름', '@제작자'], albums: [{ id: 'q', t: '이름', c: '@제작자' }], hide: [] }), team: null, photos: new Map() });
  assert.deepEqual([d.profile.name, d.profile.handle], ['', '']);
  assert.equal(d.shell.rider.team, 'RAVEN');
  assert.equal(d.blocks[0].raw, '');
  assert.deepEqual([d.blocks[1].who, d.blocks[1].line], ['', '']);
  assert.deepEqual([d.blocks[2].cards[0].title, d.blocks[2].cards[0].by], ['', '']);
  assert.deepEqual([d.blocks[3].items[0].title, d.blocks[3].items[0].by], ['', '']);
  assert.deepEqual(d.palette, {});
});

test('fromRider: 빈 입력 → 라이더 기본 블록', () => {
  const d = M.fromRider({ text: null, team: null, photos: new Map() });
  assert.deepEqual(d.blocks.map(b => b.type), ['talk', 'banner', 'main', 'list']);
  assert.deepEqual(d.blocks.map(b => b.type), M.riderDefaultBlocks().map(b => b.type));
});

test('fromRider: 깨진 JSON·이상한 팀 값도 열림', () => {
  const d = M.fromRider({ text: '{bad', team: '["X","red"]', photos: new Map() });
  assert.equal(d.blocks.length, 4); assert.deepEqual(d.palette, {});
});
