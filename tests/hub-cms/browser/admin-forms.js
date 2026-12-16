/* Run with: agent-browser --session hcm open "http://127.0.0.1:8765/cms/admin.html" && agent-browser --session hcm eval --stdin < tests/hub-cms/browser/admin-forms.js
   관리 페이지: About 저장 · 저장 실패 문구 · 기본 설정 미리보기 · 페어 정보 시작일 저장. 바꾼 데이터 파일은 끝에 글자 그대로 되돌린다 */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 4000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(waited): ' + m); await wait(30); } };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const text = async url => (await fetch(url, { cache: 'no-store' })).text();
  const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const status = () => $('#saveStatus').textContent;

  await until(() => window.adminReady, 'window.adminReady 있음');
  await window.adminReady;
  window.confirm = () => true;   // 화면 옮길 때 묻는 창은 시험에서 늘 "예"

  const SITE = 'data/site.json', PAIR = 'data/pairs/cloud9.json';
  const siteRaw = await text('/data/site.json'), pairRaw = await text('/data/pairs/cloud9.json');
  assert(siteRaw.startsWith('{') && pairRaw.startsWith('{'), '데이터 파일 읽힘');

  // 틀: 왼쪽 메뉴에 About · 기본 설정 · 페어 3개 × 정보·사진·글·대화
  assert($$('nav a').some(a => a.textContent.trim() === 'About'), '메뉴 About');
  assert($$('nav a').some(a => a.textContent.trim() === '기본 설정'), '메뉴 기본 설정');
  for (const id of ['cloud9', 'joy', 'yun']) for (const sub of ['info', 'photos', 'posts', 'talk'])
    assert($(`nav a[href="#/pair/${id}/${sub}"]`), `메뉴 ${id}/${sub}`);

  const origPut = Api.put;
  try {
    // About: 이름 바꿔 저장 → 파일 반영
    location.hash = '#/about';
    await until(() => $('#view [data-view="about"] input[name="name"]'), 'About 이름 칸');
    const name = $('#view input[name="name"]');
    assert(name.value === 'Didi.', 'About 이름 = 파일 값');
    type(name, 'Didi!');
    assert(status() === '저장 안 됨', '고치면 저장 안 됨 (' + status() + ')');
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '저장됨 표시');
    assert((await Api.get(SITE)).about.name === 'Didi!', 'site.json about.name = Didi!');
    assert((await Api.get(SITE)).about.chars.length === 4, '캐릭터 그대로');

    // 서버 쪽 실패 흉내: 상태에 실패 문구, 입력 칸 값 그대로
    Api.put = () => Promise.reject(new Error('시험용 실패'));
    type(name, 'Didi?');
    $('#saveBtn').click();
    await until(() => status().includes('저장하지 못했어요'), '실패 문구');
    assert(name.value === 'Didi?', '실패해도 입력 칸 값 유지');
    Api.put = origPut;
    assert((await Api.get(SITE)).about.name === 'Didi!', '실패하면 파일 그대로');

    // 기본 설정: 글꼴 목록 + 미리보기 문단
    location.hash = '#/defaults';
    await until(() => $('#view [data-view="defaults"] select[name="font"]'), '글꼴 select');
    const sel = $('#view select[name="font"]');
    assert(sel.options.length === window.FONTS.length && sel.value === 'Pretendard', '글꼴 목록 = FONTS, 값 = 파일');
    assert($('#view .post-body'), '미리보기 문단');
    type($('#view input[name="leading"]'), '2.1');
    assert($('#view .post-body').style.getPropertyValue('--post-lead') === '2.1', '행간이 미리보기에 바로');

    // 페어 정보: 시작일 바꿔 저장 → 파일 반영
    location.hash = '#/pair/cloud9/info';
    await until(() => $('#view [data-view="pairInfo"] input[name="since"]'), '시작일 칸');
    assert($('#view input[name="since"]').type === 'date' && $('#view input[name="since"]').value === '2026-11-02', '시작일 = 파일 값');
    assert($$('#view input[type="color"]').length === 6, '색 칸 6개');
    assert($$('#view .radio-row').length === 3, '대표 대사 3줄');
    assert($('#hubLink').getAttribute('href') === '/#/pair/cloud9', '허브에서 보기 링크');
    type($('#view input[name="since"]'), '2026-01-01');
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '페어 저장됨');
    const pj = await Api.get(PAIR);
    assert(pj.since === '2026-01-01', 'cloud9.json since 반영');
    assert(pj.photos.length === 6 && pj.talk && Array.isArray(pj.posts) && pj.radio.length === 3, '다른 칸 그대로');
  } finally {
    Api.put = origPut;
    await origPut(SITE, JSON.parse(siteRaw));
    await origPut(PAIR, JSON.parse(pairRaw));
  }
  assert((await text('/data/site.json')) === siteRaw, 'site.json 원래대로');
  assert((await text('/data/pairs/cloud9.json')) === pairRaw, 'cloud9.json 원래대로');
  return 'ok';
})();
