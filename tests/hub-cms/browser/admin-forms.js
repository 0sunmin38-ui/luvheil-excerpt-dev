/* Run with: agent-browser --session hcm open "http://127.0.0.1:8766/cms/admin.html" && agent-browser --session hcm eval --stdin < tests/hub-cms/browser/admin-forms.js
   관리 페이지: About 저장 · 저장 실패 문구 · 기본 설정 미리보기(숫자 칸 −/+ · 초기화) · 페어 정보 시작일 저장 ·
   색 팝오버(팔레트 · 더하기 · 빼기 · 직접 고르기) · 표지 편집 창. 바꾼 데이터 파일은 끝에 글자 그대로 되돌리고, 올린 사진은 지운다 */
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

  // 틀: 왼쪽 메뉴에 About · 기본 설정 · 페어 3개 × 정보·프롬프트·사진·글·대화
  assert($$('nav a').some(a => a.textContent.trim() === 'About'), '메뉴 About');
  assert($$('nav a').some(a => a.textContent.trim() === '기본 설정'), '메뉴 기본 설정');
  for (const id of ['cloud9', 'joy', 'yun']) for (const sub of ['info', 'prompts', 'photos', 'posts', 'talk'])
    assert($(`nav a[href="#/pair/${id}/${sub}"]`), `메뉴 ${id}/${sub}`);

  const origPut = Api.put;
  const palRaw = localStorage.getItem('hubcms.palette');
  localStorage.removeItem('hubcms.palette');
  const uploaded = new Set();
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
    assert((await Api.get(SITE)).about.chars.length === 4, '플랫폼 그대로');
    assert($$('#view h2').some(x => x.textContent === '플랫폼') && $('#view input[name="cname"]').placeholder === '플랫폼 이름', '플랫폼 카드 이름');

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
    assert(!$$('#view input[type="number"]').length && $$('#view .steph .step').length === 3, '숫자 칸 = 스테퍼 3개');
    assert(getComputedStyle(sel).appearance === 'none' && getComputedStyle(sel).backgroundImage.includes('svg'), '고르기 칸 화살표 = 그린 SVG');
    type($('#view input[name="leading"]'), '2.1');
    assert($('#view .post-body').style.getPropertyValue('--post-lead') === '2.1', '행간이 미리보기에 바로');
    const stepBtn = (n, cls) => $(`#view input[name="${n}"]`).closest('.step').querySelector('button.' + cls);
    stepBtn('leading', 'step-plus').click();
    assert($('#view input[name="leading"]').value === '2.15', '행간 + 0.05 (' + $('#view input[name="leading"]').value + ')');
    assert($('#view .post-body').style.getPropertyValue('--post-lead') === '2.15', '+ 도 미리보기에 바로');
    stepBtn('tracking', 'step-minus').click();
    assert($('#view input[name="tracking"]').value === '-0.01', '자간 − 0.01 (' + $('#view input[name="tracking"]').value + ')');
    stepBtn('width', 'step-plus').click();
    assert($('#view input[name="width"]').value === '570', '너비 + 10');
    // 초기화: 처음 값으로 칸만 돌리고 저장은 아직
    sel.value = window.FONTS[window.FONTS.length - 1].family; sel.dispatchEvent(new Event('change', { bubbles: true }));
    $('#view button.type-reset').click();
    assert(sel.value === 'Pretendard' && $('#view input[name="tracking"]').value === '0' && $('#view input[name="leading"]').value === '1.85' && $('#view input[name="width"]').value === '560', '초기화 = 처음 값');
    assert(status() === '저장 안 됨', '초기화 → 저장 안 됨');
    assert(JSON.stringify((await Api.get(SITE)).type) === JSON.stringify(JSON.parse(siteRaw).type), '초기화만으로는 파일 그대로');

    // 페어 정보: 시작일 바꿔 저장 → 파일 반영
    location.hash = '#/pair/cloud9/info';
    await until(() => $('#view [data-view="pairInfo"] input[name="since"]'), '시작일 칸');
    assert($('#view input[name="since"]').type === 'date' && $('#view input[name="since"]').value === '2026-11-02', '시작일 = 파일 값');
    assert($$('#view .swatch-in').length === 6 && !$$('#view input[type="color"]').length, '색 칸 6개 (팝오버 버튼)');
    const labels = $$('#view .field > label').map(l => l.textContent);
    for (const l of ['제작자', '페소', '캐릭터']) assert(labels.includes(l), '이름표 ' + l);
    assert(!labels.includes('A') && !labels.includes('B') && !labels.includes('만든 사람'), '예전 이름표 없음');
    assert($$('#view h2').some(x => x.textContent === '페어 페이지 문구'), '페어 페이지 문구 카드');
    assert($$('#view .radio-row').length === 3, '대표 대사 3줄');
    assert($('#hubLink').getAttribute('href') === '/#/pair/cloud9', '허브에서 보기 링크');
    type($('#view input[name="since"]'), '2026-01-01');
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '페어 저장됨');
    const pj = await Api.get(PAIR);
    assert(pj.since === '2026-01-01', 'cloud9.json since 반영');
    assert(pj.photos.length >= 1 && pj.talk && Array.isArray(pj.posts) && pj.radio.length === 3, '다른 칸 그대로');

    // 시작일을 비우면 저장 거절, 입력 칸 그대로
    type($('#view input[name="since"]'), '');
    $('#saveBtn').click();
    await until(() => status().includes('시작일을 넣어 주세요'), '빈 시작일 거절 문구');
    assert($('#view input[name="since"]').value === '', '빈 시작일 칸 그대로');
    assert((await Api.get(PAIR)).since === '2026-01-01', '거절하면 파일 그대로');
    type($('#view input[name="since"]'), '2026-01-01');

    // B 이름을 바꾸면 대화 줄 who 와 대표 대사 이름도 같이 바뀐다
    const before = await Api.get(PAIR), OB = before.b, OA = before.a;
    const nB = before.talk.lines.filter(l => l.who === OB).length, nR = before.radio.filter(r => r[0] === OB).length;
    assert(nB > 0 && nR > 0, '시험 전제: B 의 대화 줄·대표 대사 있음');
    type($('#view input[name="b"]'), 'Nina');
    $('#saveBtn').click();
    await until(() => status().includes('대화·페어 페이지 문구의 이름도 함께 바꿨어요'), '이름 바꿈 안내 (' + status() + ')');
    const after = await Api.get(PAIR);
    assert(after.b === 'Nina', 'b = Nina');
    assert(after.talk.lines.filter(l => l.who === 'Nina').length === nB && !after.talk.lines.some(l => l.who === OB), '대화 줄 who 따라 바뀜');
    assert(after.radio.filter(r => r[0] === 'Nina').length === nR && !after.radio.some(r => r[0] === OB), '대표 대사 이름 따라 바뀜');
    assert(after.talk.lines.filter(l => l.who === OA).length === before.talk.lines.filter(l => l.who === OA).length, 'A 의 줄 그대로');
    assert($$('#view .radio-row input[name="who"]').some(i => i.value === 'Nina'), '화면의 대표 대사 이름도 바뀜');

    // 색 팝오버: 칸을 누르면 팔레트 → 고르면 칸 값 · 저장 안 됨. 안 건드린 색은 파일 글자 그대로
    const sw = () => $$('#view .swatch-in[name="pal"]');
    const pal0 = (await Api.get(PAIR)).pal;
    sw()[0].click();
    await until(() => $('.cp-pop .cp-grid'), '팝오버 열림');
    assert(sw()[0].getAttribute('aria-expanded') === 'true', 'aria-expanded');
    assert($$('.cp-pop .cp-grid .cp-sw:not(.cp-add)').length === 12 && $('.cp-pop .cp-add') && $$('.cp-pop .cp-rm').length === 12, '기본 팔레트 12색 + 더하기 · 빼기');
    $('.cp-pop .cp-sw[aria-label="#C75B58"]').click();
    assert(!$('.cp-pop'), '고르면 닫힘');
    assert(sw()[0].dataset.value === '#C75B58' && sw()[0].querySelector('.hex').textContent === '#C75B58', '칸 값 바뀜');
    assert(status() === '저장 안 됨', '색 고르면 저장 안 됨');
    // 더하기: + → 직접 고르기 단계에서 HEX → 추가 → 팔레트 끝에 (localStorage)
    sw()[1].click();
    await until(() => $('.cp-pop .cp-add'), '팝오버 다시');
    $('.cp-pop .cp-add').click();
    await until(() => $('.cp-pop .cp-hex'), '더할 색 고르기 단계');
    assert($('.cp-pop .cp-apply').textContent === '추가', '버튼 = 추가');
    type($('.cp-pop .cp-hex'), '#123456');
    $('.cp-pop .cp-apply').click();
    await until(() => $('.cp-pop .cp-sw[aria-label="#123456"]'), '팔레트에 더해짐');
    assert(JSON.parse(localStorage.getItem('hubcms.palette')).user.includes('#123456'), 'hubcms.palette 에 남음');
    // 빼기: × → 묻고 → 빠짐 (아니오면 그대로)
    window.confirm = () => false;
    $('.cp-pop .cp-rm[aria-label^="#123456"]').click();
    await wait(30);
    assert($('.cp-pop .cp-sw[aria-label="#123456"]'), '아니오 → 그대로');
    window.confirm = () => true;
    $('.cp-pop .cp-rm[aria-label^="#123456"]').click();
    await until(() => !$('.cp-pop .cp-sw[aria-label="#123456"]'), '예 → 빠짐');
    assert(!JSON.parse(localStorage.getItem('hubcms.palette')).user.includes('#123456'), '저장소에서도 빠짐');
    // 직접 고르기: HEX 를 적어 적용
    $('.cp-pop .cp-pick').click();
    await until(() => $('.cp-pop .cp-sv'), '직접 고르기 단계');
    type($('.cp-pop .cp-hex'), '#aa3344');
    $('.cp-pop .cp-apply').click();
    assert(!$('.cp-pop') && sw()[1].dataset.value === '#AA3344', '직접 고른 색');
    // Esc 로 닫기
    sw()[2].click();
    await until(() => $('.cp-pop'), '세 번째 칸 팝오버');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(!$('.cp-pop'), 'Esc 로 닫힘');
    $('#saveBtn').click();
    await until(() => status() === '저장됨' || status().startsWith('저장됨'), '색 저장됨 (' + status() + ')');
    const pal1 = (await Api.get(PAIR)).pal;
    assert(pal1[0] === '#C75B58' && pal1[1] === '#AA3344' && pal1[2] === pal0[2] && pal1[3] === pal0[3], '팔레트 저장 · 안 건드린 색은 그대로 (' + pal1 + ')');

    // 표지: 파일을 고르면 편집 창 → 적용 → 자른 JPEG 가 올라가 표지가 된다
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 200;
    const cg = cv.getContext('2d'); cg.fillStyle = '#3D63F0'; cg.fillRect(0, 0, 300, 200); cg.fillStyle = '#F9CFDD'; cg.fillRect(100, 50, 100, 100);
    const big = await new Promise(r => cv.toBlob(r, 'image/png'));
    const coverIn = $('#view .cover input[type="file"]');
    const dt = new DataTransfer(); dt.items.add(new File([big], 'cover test.png', { type: 'image/png' }));
    coverIn.files = dt.files;
    coverIn.dispatchEvent(new Event('change', { bubbles: true }));
    const okBtn = () => $('.modal .modal-foot .btn.pri'), cancelBtn = () => $('.modal .modal-foot .btn.ghost');
    await until(() => $('.modal .image-editor') && $('.modal .crop img') && !okBtn().disabled, '편집 창 열림');
    assert(!$('.modal .crop-ratios') && $('.modal .crop-grid') && $('.modal .rng[type="range"]'), '비율 버튼 없음 · 격자 · 확대 슬라이더');
    assert($('.modal .modal-title').textContent === '표지 사진', '제목 = 표지 사진');
    assert($$('.modal .photo-actions .photo-btn:not([hidden])').length === 2, '사진 위 버튼 = 처음 상태로 · 바꾸기 (표지는 비우기 없음)');
    await wait(80);
    const cr = $('.modal .crop').getBoundingClientRect();
    assert(Math.abs(cr.width / cr.height - 16 / 9) < 0.01, '16:9 틀 (' + cr.width + '×' + cr.height + ')');
    const rng = $('.modal .rng');
    rng.value = String(Number(rng.min) * 2); rng.dispatchEvent(new Event('input', { bubbles: true }));
    assert($('.modal .slideh-value').textContent === '200%', '확대 200% (' + $('.modal .slideh-value').textContent + ')');
    const coverImg = $('#view .cover-img img');
    const before0 = coverImg.getAttribute('src');
    okBtn().click();
    await until(() => !$('.modal') && coverImg.getAttribute('src') !== before0, '확인 → 표지 바뀜', 10000);
    const newCover = coverImg.getAttribute('src').replace(/^\//, '');
    uploaded.add(newCover);
    assert(/^media\/cloud9\/cover-[0-9a-f]{6}\.jpg$/.test(newCover), '올린 이름 = cover-*.jpg (' + newCover + ')');
    await until(() => coverImg.complete && coverImg.naturalWidth, '표지 읽힘');
    // 300×200 원본을 16:9 로 꽉 채우면 가로 300, 200% 확대면 가로 150 (업스케일 없음)
    assert(Math.abs(coverImg.naturalWidth / coverImg.naturalHeight - 16 / 9) < 0.03 && coverImg.naturalWidth === 150, '16:9 · 200% 로 자른 원본 픽셀 크기 (' + coverImg.naturalWidth + '×' + coverImg.naturalHeight + ')');
    assert(status() === '저장 안 됨', '표지 바꾸면 저장 안 됨');
    // 편집: 원본(300×200)이 200% 그대로 다시 열린다 → 처음 상태로 → 확인하면 다시 자른다 (원본은 그대로)
    $('#view button.cover-edit').click();
    await until(() => $('.modal .crop img') && $('.modal .crop img').naturalWidth, '편집 버튼 → 편집 창');
    assert($('.modal .crop img').naturalWidth === 300, '다시 열면 원본에서 (' + $('.modal .crop img').naturalWidth + ')');
    await wait(80);
    assert($('.modal .slideh-value').textContent === '200%', '지난번 확대 그대로 (' + $('.modal .slideh-value').textContent + ')');
    cancelBtn().click();
    assert(!$('.modal') && coverImg.getAttribute('src') === '/' + newCover, '취소 → 그대로');
    $('#view button.cover-edit').click();
    await until(() => $('.modal .crop img') && $('.modal .crop img').naturalWidth && !okBtn().disabled, '다시 편집 창');
    await wait(80);
    $('.modal .photo-btn[title="처음 상태로"]').click();
    assert($('.modal .slideh-value').textContent === '100%', '처음 상태로 → 100%');
    okBtn().click();
    await until(() => !$('.modal') && coverImg.getAttribute('src') !== '/' + newCover, '다시 자른 표지', 10000);
    const cover2 = coverImg.getAttribute('src').replace(/^\//, '');
    uploaded.add(cover2);
    await until(() => coverImg.complete && coverImg.naturalWidth === 300, '원본에서 다시 잘라 가로 300 (' + coverImg.naturalWidth + ')');
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '표지 저장됨 (' + status() + ')');
    const pc = await Api.get(PAIR);
    uploaded.add(pc.coverSrc);
    assert(pc.cover === cover2 && /^media\/cloud9\/cover-test-[0-9a-f]{6}\.jpg$/.test(pc.coverSrc) && pc.coverCrop && Math.abs(pc.coverCrop.width - 1) < 0.01,
      '저장: cover · coverSrc(원본) · coverCrop (' + JSON.stringify([pc.cover, pc.coverSrc, pc.coverCrop]) + ')');
  } finally {
    if (palRaw == null) localStorage.removeItem('hubcms.palette'); else localStorage.setItem('hubcms.palette', palRaw);
    for (const p of uploaded) await Api.remove(p).catch(() => {});
    Api.put = origPut;
    await origPut(SITE, JSON.parse(siteRaw));
    await origPut(PAIR, JSON.parse(pairRaw));
  }
  assert((await text('/data/site.json')) === siteRaw, 'site.json 원래대로');
  assert((await text('/data/pairs/cloud9.json')) === pairRaw, 'cloud9.json 원래대로');
  return 'ok';
})();
