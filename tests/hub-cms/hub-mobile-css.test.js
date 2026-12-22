// 휴대폰 화면 CSS(ds/hub-mobile.css)가 정한 규칙을 지키는지 본다.
// 설계: docs/superpowers/specs/2026-12-22-hub-mobile-design.md
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ds = path.join(__dirname, '../../hub-prototype/ds');
const read = f => fs.readFileSync(path.join(ds, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = read('hub-mobile.css');
const tokens = read('tokens.css');

// 맨 바깥 블록으로 나눈다: { head, body }
function blocks(src) {
  const out = [];
  let depth = 0, start = 0, open = 0;
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '{' && depth++ === 0) open = i;
    if (src[i] === '}' && --depth === 0) { out.push({ head: src.slice(start, open).trim(), body: src.slice(open + 1, i) }); start = i + 1; }
  }
  assert.equal(depth, 0, '괄호가 맞지 않는다');
  return out;
}
const top = blocks(css);
const root = top.filter(b => b.head === ':root').map(b => b.body).join('\n');
const rules = top.filter(b => b.head !== ':root').map(b => b.body).join('\n');
const defs = src => new Set([...src.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
const uses = src => new Set([...src.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]));

test('컴포넌트 규칙은 모두 820px 이하 안에만 있다 (데스크톱에 영향 없음)', () => {
  for (const b of top) assert.ok(b.head === ':root' || /^@media\s*\(max-width:820px\)/.test(b.head), b.head);
});

test('바깥(:root)에는 --m- 로 시작하는 이름만 둔다', () => {
  for (const n of defs(root)) assert.match(n, /^--m-/);
  assert.equal(root.replace(/--[\w-]+\s*:[^;]*;/g, '').trim(), '');
});

test('색은 토큰으로만 쓴다', () => {
  assert.deepEqual(rules.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(|\b(?:white|black)\b(?!-)/gi) || [], []);
});

test('글자 크기는 토큰으로만 쓰고, 단계는 정한 것만 있다', () => {
  for (const m of rules.matchAll(/font-size:([^;}]+)/g)) assert.match(m[1], /^var\(--(m-)?fs-/, m[0]);
  for (const m of rules.matchAll(/[;{\s]font:([^;}]+)/g)) assert.match(m[1], /^(400 )?var\(--(m-)?fs-/, m[0]);
  const all = tokens + root;
  const px = n => { const v = all.match(new RegExp(n + '\\s*:\\s*([^;]+);'))[1].trim(); const r = v.match(/^var\((--[\w-]+)\)$/); return r ? px(r[1]) : v; };
  const used = [...uses(rules)].filter(n => /^--(m-)?fs-/.test(n)).map(px);
  assert.deepEqual([...new Set(used)].sort(), ['10px', '11px', '12px', '13px', '14px', '18px', '32px', '34px']);
});

test('겹치는 순서는 토큰으로만 쓴다 (포스터 안쪽의 1 은 예외)', () => {
  for (const m of rules.matchAll(/z-index:([^;}]+)/g)) assert.match(m[1], /^(1|var\(--m-z-[\w-]+\))$/, m[0]);
});

test('쓰는 토큰은 모두 있고, 만든 토큰은 모두 쓰인다', () => {
  const known = new Set([...defs(tokens), ...defs(root)]);
  // 스크립트가 넣어 주는 값: 페어 색 · 그림 · 꼬리 자리 · 캐릭터 점 색 · 대화방 색(talk.css) · 글 줄 간격(post-format.js)
  const given = new Set(['--p1', '--p2', '--p3', '--i', '--tip', '--dot', '--kk-room', '--post-lead']);
  for (const n of uses(css)) assert.ok(known.has(n) || given.has(n), `${n} 이(가) 어디에도 없다`);
  const used = uses(css);
  // --m-edge · --m-bar 처럼 스크립트가 읽는 자리 값도 CSS 안에서 한 번은 쓰여야 한다
  for (const n of defs(root)) assert.ok(used.has(n), `${n} 을(를) 아무도 쓰지 않는다`);
});

test('페어 하나만을 위한 규칙은 없다', () => {
  assert.doesNotMatch(rules, /cloud9|joy|yun/i);
});
