const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../hub-prototype/tools/profile-maker/pm/palette.js');

test('teamVars: 옛 applyTeam 과 같은 식', () => {
  assert.deepEqual(P.teamVars('#17181b'), { team: '#17181b', teamInk: '#fff', teamHi: '#f2f2f2' });
  assert.equal(P.teamVars('#f2f2f2').teamInk, '#0c0e12');
  assert.equal(P.teamVars('#3c1f6e').teamHi, '#9e8fb7', '어두운 색은 흰색과 50% 섞음');
  assert.equal(P.teamVars('#cc1f7e').teamHi, '#cc1f7e');
});

test('hueOf', () => {
  assert.equal(P.hueOf('#ff0000'), 0); assert.equal(P.hueOf('#0000ff'), 240);
  assert.equal(P.hueOf('#00ff00'), 120); assert.equal(Math.round(P.hueOf('#e9acc5')), 335);
  assert.equal(P.hueOf('#808080'), 0);
});

test('toneVar: 색상만 돌리고 채도·밝기·알파 유지', () => {
  const v = P.toneVar('#e9acc5', 210);
  assert.ok(v.startsWith('hsla(210,'), v);
  const [, , s, l, a] = v.match(/hsla\(([\d.]+),([\d.]+)%,([\d.]+)%,([\d.]+)\)/);
  assert.equal(Math.round(+l), 79); assert.equal(Math.round(+s), 58); assert.equal(+a, 1);
  assert.match(P.toneVar('#e9acc5', 210, true), /^hsla\(210,0%,/);
  assert.match(P.toneVar('#0008', 30), /,0\.53\d*\)$/, '4자리 알파');
  assert.match(P.toneVar('#2b2b4512', 30), /,0\.07\d*\)$/, '8자리 알파');
});
