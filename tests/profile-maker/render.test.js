const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../../hub-prototype/tools/profile-maker/pm/render.js');

test('사용자 글자는 이스케이프', () => {
  assert.equal(R.esc('<img src=x onerror=1>&"'), '&lt;img src=x onerror=1&gt;&amp;&quot;');
  assert.equal(R.esc("'"), '&#39;');
  assert.equal(R.esc(null), ''); assert.equal(R.esc(9), '9');
});
