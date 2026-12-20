/* Run with: agent-browser --session hcm open "http://127.0.0.1:8766/" && agent-browser --session hcm eval --stdin < tests/hub-cms/browser/hub-cms-link.js
   허브 About @아이디 → /cms/admin.html (ping 이 JSON ok 일 때만) + 글 창이 글 글꼴 css 를 붙이는지 */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 4000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(waited): ' + m); await wait(40); } };
  const call = async (method, url, body) => {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-Hub-CMS': '1' }, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) throw new Error(`FAIL: ${method} ${url} ${r.status} ${await r.text()}`);
  };
  const text = async url => (await fetch(url, { cache: 'no-store' })).text();
  const open = async hash => {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:800px;border:0;z-index:99999;background:#fff';
    f.src = './?t=' + Date.now() + hash;
    document.body.append(f);
    await until(() => f.contentWindow && f.contentWindow.hubReady, 'iframe hubReady', 5000);
    await f.contentWindow.hubReady;
    return f;
  };
  const isHub = f => !/\/cms\//.test(f.contentWindow.location.pathname);

  // 1) 진짜 ping → 이동
  let f = await open('');
  await until(() => f.contentDocument.querySelector('#about .pill').textContent === '@nineaftereight', 'About 아이디');
  f.contentDocument.querySelector('#about .pill').click();
  await until(() => f.contentWindow.location.pathname === '/cms/admin.html', '@아이디 클릭 → /cms/admin.html');
  f.remove();

  // 2) ping 이 HTML 을 돌려주면 이동 안 함
  f = await open('');
  f.contentWindow.fetch = () => Promise.resolve(new Response('<!doctype html><html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }));
  f.contentDocument.querySelector('#about .pill').click();
  await wait(700);
  assert(isHub(f) && f.contentWindow.location.pathname === '/', 'HTML ping → 이동 안 함');
  f.remove();

  // 3) 글꼴: 조선일보명조 글을 열면 css link + FontFace 로드
  const id = 'zz-linktest-' + Date.now(), draft = `drafts/cloud9/${id}.json`;
  const before = await text('data/pairs/cloud9.json');
  const post = { id, title: '글꼴 시험', kind: '메모', date: '2026-12-16', public: false,
    type: { font: 'Chosun Myungjo', tracking: null, leading: null, width: null },
    blocks: [{ t: 'line', who: '', text: '가나다 글꼴 시험' }] };
  try {
    await call('PUT', '/api/file?path=' + encodeURIComponent(draft), post);
    await call('POST', '/api/publish', { pair: 'cloud9', id });
    f = await open('#/pair/cloud9');
    const d = f.contentDocument;
    await until(() => d.querySelector('#pdMemo .pd-fold[data-f="log"]'), '페어 폴더');
    d.querySelector('#pdMemo .pd-fold[data-f="log"]').click();
    await until(() => d.querySelector(`#pdMemo .row[data-post="${id}"]`), '로그 목록에 시험 글');
    assert(!d.querySelector('link[href$="chosun-myungjo.css"]'), '열기 전에는 글꼴 css 없음');
    d.querySelector(`#pdMemo .row[data-post="${id}"]`).click();
    await until(() => d.querySelector('.pd-note .post-body .pl'), '글 본문');
    await until(() => d.querySelectorAll('link[href$="fonts/chosun-myungjo.css"]').length === 1, '글꼴 css link 하나');
    await until(() => [...d.fonts].some(x => x.family.replace(/"/g, '') === 'Chosun Myungjo' && x.status === 'loaded'), 'FontFace 로드됨', 8000);
  } finally {
    if (f) f.remove();
    await fetch('/api/unpublish', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-CMS': '1' }, body: JSON.stringify({ pair: 'cloud9', id }) });
    await fetch('/api/file?path=' + encodeURIComponent(draft), { method: 'DELETE', headers: { 'X-Hub-CMS': '1' } });
  }
  assert((await text('data/pairs/cloud9.json')) === before, '페어 파일 원래대로');
  return 'ok';
})();
