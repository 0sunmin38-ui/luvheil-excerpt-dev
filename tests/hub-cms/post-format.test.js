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

test('붙여넣기(글): ``` 코드 블록은 글자 그대로, 이어진 지문은 한 덩어리', () => {
  assert.deepEqual(P.parsePaste('A : 자?\n비가 왔다.\n  창이 젖었다.\n\n다음 지문\n```\n상태: **HP** 3\n\n  들여쓰기\n```\nB : 응', { post: true }), [
    { t: 'line', who: 'A', text: '자?' },
    { t: 'line', who: '', text: '비가 왔다.\n창이 젖었다.' },
    { t: 'line', who: '', text: '다음 지문' },
    { t: 'code', text: '상태: **HP** 3\n\n  들여쓰기' },
    { t: 'line', who: 'B', text: '응' },
  ]);
  assert.deepEqual(P.parsePaste('```js\nx\n'), [{ t: 'line', who: '', text: '```js' }, { t: 'line', who: '', text: 'x' }]);
  assert.deepEqual(P.parsePaste('```js\nx', { post: true }), [{ t: 'code', text: 'x' }]);
  assert.deepEqual(P.parsePaste('지문 하나\n지문 둘'), [{ t: 'line', who: '', text: '지문 하나' }, { t: 'line', who: '', text: '지문 둘' }]);
});

test('inline: `코드` 는 서식 없이, <small> 은 작게', () => {
  assert.equal(P.inline('`**x** <b>` **y**'), '<code>**x** &lt;b&gt;</code> <b>y</b>');
  assert.equal(P.inline('<small>작게 **굵게**</small>'), '<small>작게 <b>굵게</b></small>');
  assert.equal(P.inline('<small>짝 없음'), '&lt;small&gt;짝 없음');
  assert.equal(P.plain('<small>작게</small> `코드`'), '작게 코드');
});

test('renderPost: 지문 줄바꿈 · 코드 블록', () => {
  const h = P.renderPost({ blocks: [
    { t: 'line', who: '', text: '하나\n둘' },
    { t: 'code', text: '<a> **b**\n  c' },
  ] });
  assert.match(h, /<span class="say">하나<br>둘<\/span>/);
  assert.match(h, /<pre class="pcode"><code>&lt;a&gt; \*\*b\*\*\n  c<\/code><\/pre>/);
});

test('typeVars: 글자 크기', () => {
  const d = { font: 'P', size: 14, tracking: 0, leading: 1.8, width: 560 };
  assert.match(P.typeVars({ size: '' }, d), /--post-size:14px$/);
  assert.match(P.typeVars({ size: 15.5 }, d), /--post-size:15.5px$/);
});

test('붙여넣기(글): --- 는 구분선, 빈 줄 두 개 이상은 여백', () => {
  assert.deepEqual(P.parsePaste('\n\n\n하나\n\n둘\n\n\n셋\n---\n넷\n* * *\n\n\n\n', { post: true }), [
    { t: 'line', who: '', text: '하나' },
    { t: 'line', who: '', text: '둘' },
    { t: 'space' },
    { t: 'line', who: '', text: '셋' },
    { t: 'rule' },
    { t: 'line', who: '', text: '넷\n* * *' },
  ]);
  assert.deepEqual(P.parsePaste('a\n---\n\n\nb'), [
    { t: 'line', who: '', text: 'a' }, { t: 'line', who: '', text: '---' }, { t: 'line', who: '', text: 'b' }]);
});

test('renderPost: 여백 · 구분선', () => {
  const h = P.renderPost({ blocks: [{ t: 'space' }, { t: 'rule' }] });
  assert.match(h, /<div class="pspace" aria-hidden="true"><\/div><hr class="prule">/);
});

test('typeVars: 문단 간격', () => {
  const d = { font: 'P', size: 14, tracking: 0, leading: 1.8, width: 560, gap: 10 };
  assert.match(P.typeVars({}, d), /--post-size:14px;--post-gap:10px$/);
  assert.match(P.typeVars({ gap: 24 }, d), /--post-gap:24px$/);
  assert.doesNotMatch(P.typeVars({}, { font: 'P', tracking: 0, leading: 1.8, width: 560 }), /--post-gap/);
});

test('괄호 안 작게: 켠 글만, <small> · `코드` 안은 그대로', () => {
  assert.equal(P.inline('자? (속삭임) （웃음）'), '자? (속삭임) （웃음）');
  assert.equal(P.inline('자? (속삭임) （웃음）', { paren: true }), '자? <small>(속삭임)</small> <small>（웃음）</small>');
  assert.equal(P.inline('<small>(a)</small> `(b)` (**c**)', { paren: true }), '<small>(a)</small> <code>(b)</code> <small>(<b>c</b>)</small>');
  const on = P.renderPost({ type: { paren: true }, blocks: [{ t: 'line', who: 'A', text: '네 (작게)' }] });
  assert.match(on, /네 <small>\(작게\)<\/small>/);
  assert.doesNotMatch(P.renderPost({ blocks: [{ t: 'line', who: 'A', text: '네 (작게)' }] }), /<small>/);
});

test('대사 색: type.colors 의 이름 · 지문 색, 잘못된 값은 무시', () => {
  const h = P.renderPost({ type: { colors: { A: '#AA0000', '': '#00BB00', B: 'red' } }, blocks: [
    { t: 'line', who: 'A', text: '가' }, { t: 'line', who: 'B', text: '나' }, { t: 'line', who: '', text: '다' }] });
  assert.match(h, /<span class="who" style="color:#AA0000">A<\/span><span class="say" style="color:#AA0000">가/);
  assert.match(h, /<span class="say">나/);
  assert.match(h, /<span class="say" style="color:#00BB00">다/);
});

test('기본 서식: 글에서 정하지 않은 괄호 작게 · 대사 색은 opts.defaults 를 따른다', () => {
  const defaults = { paren: true, colors: { '': '#636366' } };
  const post = { type: {}, blocks: [{ t: 'line', who: 'A', text: '네 (작게)' }, { t: 'line', who: '', text: '지문' }] };
  const h = P.renderPost(post, { defaults });
  assert.match(h, /네 <small>\(작게\)<\/small>/);
  assert.match(h, /<span class="say" style="color:#636366">지문/);
  const off = P.renderPost({ type: { paren: false, colors: { '': '#111111' } }, blocks: post.blocks }, { defaults });
  assert.doesNotMatch(off, /<small>/);
  assert.match(off, /color:#111111">지문/);
});

test('말풍선: A 오른쪽 · 그 밖 왼쪽, 이어 말하면 cont, 지문은 그대로, sides 로 바꾸기', () => {
  const blocks = [
    { t: 'line', who: 'Inah', text: '하나' }, { t: 'line', who: 'Inah', text: '둘' },
    { t: 'line', who: 'L', text: '셋\n<small>작게</small>' }, { t: 'line', who: '', text: '지문' },
    { t: 'line', who: 'L', text: '넷' }];
  const h = P.renderPost({ type: { layout: 'bubble', colors: { L: '#7490CF' } }, blocks }, { pair: { a: 'Inah', b: 'L' }, style: '--post-gap:24px' });
  assert.match(h, /^<div class="post-body bubbles" style="--post-gap:24px">/);
  assert.match(h, /<div class="pl pbub R"><span class="who">Inah<\/span><span class="say">하나<\/span><\/div><div class="pl pbub R cont end">/);
  assert.match(h, /<div class="pl pbub L end" style="--bc:#7490CF"><span class="who">L<\/span><span class="say">셋<br><small>작게<\/small>/);
  assert.match(h, /<div class="pl narr">/);
  assert.equal(h.split('class="pl pbub L end"').length - 1, 2); // 지문 뒤 L 은 다시 이름이 보인다
  const flip = P.renderPost({ type: { layout: 'bubble', sides: { Inah: 'L', L: 'R' } }, blocks }, { pair: { a: 'Inah', b: 'L' } });
  assert.match(flip, /class="pl pbub L"><span class="who">Inah/);
  assert.match(flip, /class="pl pbub R end"><span class="who">L/);
  assert.doesNotMatch(P.renderPost({ blocks }), /pbub/);
  assert.equal(P.sideOf('X', {}, { a: 'Inah' }), 'L');
});
