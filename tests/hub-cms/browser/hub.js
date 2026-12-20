/* Run with: agent-browser --session hcm open "http://127.0.0.1:8766/" && agent-browser --session hcm eval --stdin < tests/hub-cms/browser/hub.js
   허브가 data/*.json 을 읽어 그리는지. 시험용 로그 글 하나를 API 로 만들어 공개하고, 끝에 내리고 지운다 (페어 파일은 원래 글자 그대로) */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(waited): ' + m); await wait(30); } };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const call = async (method, url, body) => {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-Hub-CMS': '1' }, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) throw new Error(`FAIL: ${method} ${url} ${r.status} ${await r.text()}`);
    return r;
  };
  const text = async url => (await fetch(url, { cache: 'no-store' })).text();

  // 부팅: hubReady 뒤에 PAIRS · About 이 데이터 파일 값
  await until(() => window.hubReady, 'window.hubReady 있음');
  await window.hubReady;
  assert(PAIRS.length === 3 && PAIRS.map(p => p.id).join() === 'cloud9,joy,yun', 'PAIRS 3개, site.json 순서');
  assert(typeof bodyText === 'undefined', 'bodyText 없음');
  assert($('#about h3').textContent === 'Didi.', 'About 이름');
  assert($('#about .pill').textContent === '@nineaftereight', 'About 아이디');
  const site0 = JSON.parse(await text('/data/site.json'));
  fillAbout(Object.assign({}, site0.about, { handle: '' }));
  assert(getComputedStyle($('#about .pill')).display === 'none', '빈 아이디 → 알약 숨김');
  fillAbout(site0.about);
  assert(getComputedStyle($('#about .pill')).display !== 'none' && $('#about .pill').textContent === '@nineaftereight', '아이디 다시 보임');
  assert($$('.char-chips li').length === 4 && $$('.char-chips li')[0].textContent === '티팟', '캐릭터 칩 4개');
  assert($$('.char-chips li')[0].style.getPropertyValue('--dot').toUpperCase() === '#4E9A63', '칩 색');
  assert($('#about .body p').innerHTML === '반이입 오픈 CBC<br>느리고 오래 감정을 적어내리는 중!', 'About 소개 줄바꿈');

  // 페어 페이지: 정보 상자 + 폴더(프롬프트 · 사진 · 로그) → 빈 로그
  location.hash = '#/pair/cloud9';
  await until(() => $('.pd-info .dd'), '페어 정보');
  assert(/^D\+/.test($('.pd-info .dd').textContent), 'D+ 로 시작');
  await until(() => $('#pdMemo .pd-fold[data-f="log"]'), '페어 폴더');
  assert([...document.querySelectorAll('#pdMemo .pd-fold')].map(b => b.dataset.f).join() === 'prompts,photos,log', '페어 안 폴더 3개');
  $('#pdMemo .pd-fold[data-f="log"]').click();
  await until(() => $('#pdMemo .pd-empty'), '로그 빈 상태');
  assert(!$('#pdMemo .row'), '샘플 글 없음');
  assert($('#pdMemo .pd-empty').textContent === '아직 글이 없어요', '빈 상태 문구');

  // 대화: 데이터 대사 · 오른쪽("나") = 페소 a · 날짜 칩 = talk.date
  await until(() => $('.hub-dock-item[data-open="kakao"]'), '독 대화 버튼');
  $('.hub-dock-item[data-open="kakao"]').click();
  await until(() => $('[data-kk="cloud9"]'), '친구 목록');
  assert($('[data-kk="cloud9"] small').textContent === 'You make me a nine.', '상태 = talk.status');
  $('[data-kk="cloud9"]').click();
  await until(() => $$('#kkMsgs .kk-row:not(.kk-typing)').length >= 1, '말풍선 하나 이상', 6000);
  const c9 = PAIRS.find(p => p.id === 'cloud9'), dt = new Date(c9.talk.date + 'T00:00');
  const want = `${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일 ${'일월화수목금토'[dt.getDay()]}요일`;
  assert($('#kkMsgs .kk-date').textContent === want, '날짜 칩 = talk.date (' + $('#kkMsgs .kk-date').textContent + ')');
  const first = $('#kkMsgs .kk-row:not(.kk-typing)');
  assert(first.classList.contains('me') && !first.querySelector('.kk-name') && !first.querySelector('.kk-av') && first.querySelector('.kk-bub').textContent === '자?', '첫 줄 = 페소(a) 오른쪽');
  await until(() => $('#kkMsgs .kk-row.them:not(.kk-typing)'), '왼쪽 말풍선', 6000);
  const them = $('#kkMsgs .kk-row.them:not(.kk-typing)');
  assert(them.querySelector('.kk-bub').textContent === '아니' && them.querySelector('.kk-name').textContent === c9.b, '캐릭터(b) = 왼쪽');
  assert(them.querySelector('.kk-av').getAttribute('style').includes(c9.talk.avatar || c9.cover), '왼쪽 프로필 = 캐릭터 사진, 없으면 표지');
  // 로그 글이 없어도 대화 첫 줄은 본 것으로 기억된다: 대화방에서 첫 줄을 봤으니 알림으로는 다시 안 뜬다
  const firstKey = 'cloud9\n' + c9.talk.lines[0].who + '\n' + c9.talk.lines[0].text.trim();
  assert(JSON.parse(localStorage.getItem('hub-talk-seen') || '[]').includes(firstKey), '첫 줄 = 본 것으로 기억');
  if ($('#kkNoti').classList.contains('on')) assert($('.kk-noti-msg').textContent === c9.talk.lines[0].text.trim() && !$('.kk-noti-sub'), '대화 알림 = 첫 줄만 (글 제목 줄 없음)');
  $('#kkNotiX').click();

  // 시험용 로그 글: 임시저장 → 공개 → 새로 연 허브(iframe)에서 확인
  const id = 'zz-hubtest-' + Date.now(), draft = `drafts/cloud9/${id}.json`;
  const before = await text('data/pairs/cloud9.json');
  const post = { id, title: '시험 글 <i>', date: '2026-12-16', public: false, notice: '<b>알림</b> 한마디',
    type: { font: '', tracking: null, leading: null, width: null },
    blocks: [{ t: 'line', who: 'Cloud', text: '**안녕**' }, { t: 'line', who: '', text: '지문' }] };
  let f = null;
  try {
    await call('PUT', '/api/file?path=' + encodeURIComponent(draft), post);
    await call('POST', '/api/publish', { pair: 'cloud9', id });
    // 대화 첫 줄은 본 것으로 → 새 허브의 알림 후보는 로그 글뿐
    localStorage.setItem('hub-talk-seen', JSON.stringify([firstKey]));
    f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:800px;border:0;z-index:99999;background:#fff';
    f.src = './?t=' + Date.now() + '#/pair/cloud9';
    document.body.append(f);
    await until(() => f.contentWindow && f.contentWindow.hubReady, 'iframe hubReady', 5000);
    await f.contentWindow.hubReady;
    const d = f.contentDocument, q = s => d.querySelector(s);
    await until(() => q('#pdMemo .pd-fold[data-f="log"]'), '페어 폴더');
    q('#pdMemo .pd-fold[data-f="log"]').click();
    await until(() => q(`#pdMemo .row[data-post="${id}"]`), '로그 목록에 시험 글');
    assert(!q('#pdMemo .pd-empty'), '글이 있으면 빈 상태 없음');
    assert(q(`#pdMemo .row[data-post="${id}"] time`).textContent === '2026.12.16', '목록 날짜 표시형');
    // 로그 알림: notice 를 글자 그대로
    await until(() => q('#kkNoti').classList.contains('on'), '로그 글 알림', 6000);
    assert(q('.kk-noti-msg').textContent === '<b>알림</b> 한마디' && !q('.kk-noti-msg b'), '알림 = notice (태그 안 됨)');
    // 글 창: 렌더러 본문 + 글 설정 변수
    q(`#pdMemo .row[data-post="${id}"]`).click();
    await until(() => q('.pd-note .post-body .pl'), '글 본문 .post-body .pl', 4000);
    const body = q('.pd-note .post-body');
    assert(q('.pd-note .pd-post h3').textContent === '시험 글 <i>', '글 제목 글자 그대로');
    assert(q('.pd-note .pd-post .meta').textContent === 'Cloud 9', '글 meta = 페어');
    assert(body.querySelectorAll('.pl').length === 2 && body.querySelector('.pl b').textContent === '안녕', '서식 기호 → 태그');
    assert(body.querySelector('.pl.narr'), '지문 줄');
    assert(body.style.getPropertyValue('--post-lead') === '1.85' && body.style.getPropertyValue('--post-width') === '560px', '빈 글 설정 = site.type');
  } finally {
    if (f) f.parentNode.removeChild(f);
    await fetch('/api/unpublish', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-CMS': '1' }, body: JSON.stringify({ pair: 'cloud9', id }) });
    await fetch('/api/file?path=' + encodeURIComponent(draft), { method: 'DELETE', headers: { 'X-Hub-CMS': '1' } });
  }
  assert((await text('data/pairs/cloud9.json')) === before, '페어 파일 원래대로');
  assert(!(await fetch(`data/posts/cloud9/${id}.json`, { cache: 'no-store' })).ok, '공개 글 파일 없어짐');
  return 'ok';
})();
