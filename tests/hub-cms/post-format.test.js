const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../hub-prototype/ds/post-format.js');

test('붙여넣기: 줄마다 대사/지문, 빈 줄 제외', () => {
  assert.deepEqual(P.parsePaste('Cloud : 자?\r\n\n창밖에 비가 온다.\nNine：아니, 왜.'), [
    { t: 'line', who: 'Cloud', text: '자?' },
    { t: 'line', who: '', text: '창밖에 비가 온다.' },
    { t: 'line', who: 'Nine', text: '아니, 왜.' },
  ]);
});

test('콜론 앞이 11자면 지문', () => {
  assert.equal(P.parsePaste('아주아주아주긴이름열한자 : 말')[0].who, '');
});

test('inline: 이스케이프 후 서식만 태그로', () => {
  assert.equal(P.inline('<b>&'), '&lt;b&gt;&amp;');
  assert.equal(P.inline('**굵게'), '**굵게');
  assert.equal(P.inline('**b**'), '<b>b</b>');
  assert.equal(P.inline('*i*'), '<i>i</i>');
  assert.equal(P.inline('++u++'), '<u>u</u>');
  assert.equal(P.inline('~~s~~'), '<s>s</s>');
  assert.equal(P.inline('[#D55F61]빨강[/]'), '<span style="color:#D55F61">빨강</span>');
});

test('inline: 형광펜 세 종류와 기본값', () => {
  assert.equal(P.inline('==[hl1#F3A6B8]nine=='), '<mark class="hl hl1" style="--hl:#F3A6B8">nine</mark>');
  assert.equal(P.inline('==x=='), '<mark class="hl hl2" style="--hl:#FFE38A">x</mark>');
  assert.match(P.inline('==[hl3#AABBCC]x=='), /class="hl hl3" style="--hl:#AABBCC"/);
});

test('plain: 서식 기호를 걷음', () => {
  assert.equal(P.plain('**굵게** ==[hl1#F3A6B8]nine== [#D55F61]빨강[/]'), '굵게 nine 빨강');
});

test('renderPost: 대사·지문·이미지', () => {
  const h = P.renderPost({ blocks: [
    { t: 'line', who: 'Cloud', text: '자?' },
    { t: 'line', who: '', text: '지문' },
    { t: 'image', src: 'a.png', alt: '그림' },
  ] }, { base: 'img/' });
  assert.equal(h.split('class="pl"').length - 1, 1);
  assert.equal(h.split('class="pl narr"').length - 1, 1);
  assert.match(h, /<figure class="pimg"><img src="img\/a\.png" alt="그림" loading="lazy"><\/figure>/);
  assert.match(h, /^<div class="post-body">/);
});

test('typeVars: 빈 값은 기본값', () => {
  assert.equal(
    P.typeVars({ font: '', tracking: null, leading: 1.9, width: null }, { font: 'Pretendard', tracking: 0, leading: 1.8, width: 560 }),
    '--post-font:Pretendard;--post-track:0em;--post-lead:1.9;--post-width:560px');
});

test('logLines: 서식 걷은 글자, 빈 것 제외', () => {
  assert.deepEqual(P.logLines({ blocks: [
    { t: 'line', who: 'A', text: '**안녕**' }, { t: 'image', src: 'x', alt: '' }, { t: 'line', who: '', text: '' },
    { t: 'line', who: '', text: '지문' },
  ] }), ['안녕', '지문']);
});
