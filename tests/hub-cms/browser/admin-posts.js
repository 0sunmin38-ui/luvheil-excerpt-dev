/* Run with: agent-browser --session hcm open "http://127.0.0.1:8766/cms/admin.html" && agent-browser --session hcm eval --stdin < tests/hub-cms/browser/admin-posts.js
   관리 페이지 글: 새 글 → 붙여 넣기 → 줄 2개(대사/지문) · 서식 툴바(형광펜) · 미리보기 · 이미지 넣기 · 임시저장 · 공개하기 ·
   공개 글 고쳐 저장(목록 갱신) · 임시저장으로 돌리기 · 글 지우기. 페어 파일은 끝에 글자 그대로, 만든 글·사진은 지운다 */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 8000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(waited): ' + m); await wait(30); } };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const text = async url => (await fetch(url, { cache: 'no-store' })).text();
  const statusOf = async url => (await fetch(url, { cache: 'no-store' })).status;
  const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const status = () => $('#saveStatus').textContent;
  const rows = () => $$('#view .post-row');
  const lineTa = i => rows()[i].querySelector('textarea[name="text"]');
  const select = (ta, word) => { ta.focus(); const s = ta.value.indexOf(word); ta.setSelectionRange(s, s + word.length); };
  const today = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();

  await until(() => window.adminReady, 'window.adminReady 있음');
  await window.adminReady;
  window.confirm = () => true;

  const PAIR = 'data/pairs/cloud9.json';
  const pairRaw = await text('/data/pairs/cloud9.json');
  const drafts0 = await Api.list('drafts/cloud9');
  const pubs0 = await Api.list('data/posts/cloud9');
  let id = null;
  const uploaded = new Set();

  const c = document.createElement('canvas'); c.width = 64; c.height = 48;
  const g = c.getContext('2d'); g.fillStyle = '#3D63F0'; g.fillRect(0, 0, 64, 48);
  const png = await new Promise(r => c.toBlob(r, 'image/png'));

  try {
    // ---- 글 목록 → 새 글
    location.hash = '#/pair/cloud9/posts';
    await until(() => $('#view [data-view="posts"] button.new-post'), '글 목록 + 새 글 버튼');
    $('#view button.new-post').click();
    await until(() => $('#view [data-view="postEdit"] textarea[name="paste"]'), '편집 화면');
    id = location.hash.split('/').pop();
    assert(/^p\d+$/.test(id), '새 글 id = p+번호 (' + id + ')');
    const maxN = [...drafts0, ...pubs0].map(f => +(/^p(\d+)\.json$/.exec(f) || [0, 0])[1]).reduce((a, b) => Math.max(a, b), 0);
    assert(id === 'p' + (maxN + 1), '다음 번호 (' + id + ')');
    assert($('#view select[name="kind"]').value === '로그', '종류 기본 로그');
    assert($('#view input[name="date"]').value === today, '날짜 기본 오늘');

    // 알림 한마디: 로그일 때만 보이고, 종류를 바꿔도 값은 남는다
    const notice = $('#view input[name="notice"]'), noticeBox = notice.closest('.field');
    assert(notice.placeholder === '알림에 띄울 한 줄 (비우면 본문에서 아무 줄이나)', '알림 칸 안내 문구');
    assert(!noticeBox.hidden && noticeBox.offsetParent !== null, '로그 → 알림 칸 보임');
    type(notice, '알림 시험');
    const kindEl = $('#view select[name="kind"]');
    kindEl.value = '소설'; kindEl.dispatchEvent(new Event('change', { bubbles: true }));
    assert(noticeBox.hidden && noticeBox.offsetParent === null, '소설 → 알림 칸 숨김');
    kindEl.value = '로그'; kindEl.dispatchEvent(new Event('change', { bubbles: true }));
    assert(!noticeBox.hidden && notice.value === '알림 시험', '로그로 돌아오면 값 그대로');
    type(notice, '');
    for (const n of ['font', 'tracking', 'leading', 'width']) assert($(`#view [name="${n}"]`).value === '', '글 설정 빈 값 = 기본 (' + n + ')');

    type($('#view input[name="title"]'), '시험 글');

    // ---- 붙여 넣기 → 줄로 나누기
    type($('#view textarea[name="paste"]'), 'Cloud : You make me a nine.\n창밖에 비.');
    $('#view button.paste-split').click();
    await until(() => rows().length === 2, '줄 2개');
    assert(!rows()[0].classList.contains('narr') && rows()[0].querySelector('input[name="who"]').value === 'Cloud', '첫 줄 대사 · Cloud');
    assert(lineTa(0).value === 'You make me a nine.', '첫 줄 내용');
    assert(rows()[1].classList.contains('narr') && rows()[1].querySelector('input[name="who"]').hidden, '둘째 줄 지문 · 이름 칸 숨김');
    assert(lineTa(1).value === '창밖에 비.', '둘째 줄 내용');
    assert($('#view textarea[name="paste"]').value === '', '붙여 넣기 칸 비움');
    assert(status() === '저장 안 됨', '줄 생기면 저장 안 됨');

    // 이미 줄이 있으면 뒤에 붙인다
    type($('#view textarea[name="paste"]'), 'Nine : 응');
    $('#view button.paste-split').click();
    await until(() => rows().length === 3, '뒤에 붙임 → 3줄');
    assert(rows()[2].querySelector('input[name="who"]').value === 'Nine', '셋째 줄 Nine');
    rows()[2].querySelector('button.del').click();
    assert(rows().length === 2, '줄 지우기');

    // 대사/지문 토글
    rows()[1].querySelector('button.kind-toggle').click();
    assert(!rows()[1].classList.contains('narr'), '지문 → 대사');
    rows()[1].querySelector('button.kind-toggle').click();
    assert(rows()[1].classList.contains('narr'), '대사 → 지문');

    // ---- 서식 툴바: 선택 없으면 그대로, 선택하면 감싼다
    lineTa(0).focus(); lineTa(0).setSelectionRange(3, 3);
    $('#view button[data-fmt="b"]').click();
    assert(lineTa(0).value === 'You make me a nine.', '선택 없으면 아무 일 없음');
    select(lineTa(0), 'nine');
    $('#view button[data-fmt="hl1"]').click();
    assert(lineTa(0).value.includes('==[hl1#'), 'hl1 기호 (' + lineTa(0).value + ')');
    assert(lineTa(0).value === 'You make me a ==[hl1#8FB2FF]nine==.', 'hl1 기본색 (' + lineTa(0).value + ')');
    await until(() => $('#view .preview mark.hl1'), '미리보기에 mark.hl1');
    assert($('#view .preview mark.hl1').textContent === 'nine', 'mark 안 글자');
    // 포커스가 툴바로 가도 마지막 칸을 기억한다 + 색 고르기
    select(lineTa(1), '비');
    $('#view button[data-color="hl3"]').click();
    await until(() => $('.cp-pop .cp-pick'), '형광펜 3 색 팝오버');
    $('.cp-pop .cp-pick').click();
    type($('.cp-pop .cp-hex'), '#aa3344');
    $('.cp-pop .cp-apply').click();
    assert(!$('.cp-pop'), '적용하면 닫힘');
    $('#view button[data-fmt="hl3"]').click();
    assert(lineTa(1).value === '창밖에 ==[hl3#AA3344]비==.', 'hl3 고른 색 (' + lineTa(1).value + ')');
    select(lineTa(0), 'You');
    $('#view button[data-fmt="b"]').click();
    assert(lineTa(0).value.startsWith('**You**'), '굵게');
    select(lineTa(0), 'make');
    $('#view button[data-fmt="color"]').click();
    assert(/\[#[0-9A-F]{6}\]make\[\/\]/.test(lineTa(0).value), '글자색');
    await until(() => $('#view .preview b') && $('#view .preview mark.hl3') && $('#view .preview .pl.narr'), '미리보기 갱신');

    // 미리보기는 기본값 반영, 글 설정 바꾸면 그 값
    const pb = () => $('#view .preview .post-body').getAttribute('style') || '';
    assert(pb().includes('--post-width:' + ctxSiteWidth() + 'px'), '기본 너비 (' + pb() + ')');
    type($('#view input[name="width"]'), '480');
    await until(() => pb().includes('--post-width:480px'), '글 설정 너비 반영');
    type($('#view input[name="width"]'), '');
    // 빈 칸에서 + 는 기본값에서 한 칸: 너비 기본 + 10
    assert($('#view input[name="width"]').placeholder === String(ctxSiteWidth()), '빈 칸 안내 = 기본값');
    $('#view input[name="width"]').closest('.step').querySelector('button.step-plus').click();
    assert($('#view input[name="width"]').value === String(ctxSiteWidth() + 10), '빈 칸 + = 기본 + 10 (' + $('#view input[name="width"]').value + ')');
    await until(() => pb().includes('--post-width:' + (ctxSiteWidth() + 10) + 'px'), '+ 도 미리보기에 바로');
    type($('#view input[name="width"]'), '');
    // 넓은 화면: 두 칸, 오른쪽 미리보기는 따라 내려온다
    if (innerWidth >= 1100) {
      const side = $('#view .pe-side'), main = $('#view .pe-main');
      assert(side && main && side.getBoundingClientRect().left > main.getBoundingClientRect().right - 1, '미리보기 = 오른쪽 칸');
      assert(getComputedStyle(side).position === 'sticky', '미리보기 sticky');
    }

    // ---- 이미지 넣기 (첫 줄 아래)
    const fileIn = rows()[0].querySelector('input[type="file"]');
    assert(fileIn, '줄마다 이미지 넣기 칸');
    const dt = new DataTransfer(); dt.items.add(new File([png], 'post shot.png', { type: 'image/png' }));
    fileIn.files = dt.files;
    fileIn.dispatchEvent(new Event('change', { bubbles: true }));
    await until(() => rows().length === 3 && rows()[1].classList.contains('is-image'), '이미지 줄 들어감');
    const imgSrc = rows()[1].dataset.src;
    uploaded.add(imgSrc);
    assert(/^media\/cloud9\/post-shot-[0-9a-f]{6}\.jpg$/.test(imgSrc), '이미지 경로 (' + imgSrc + ')');
    await until(() => $('#view .preview .pimg img'), '미리보기에 이미지');
    assert($('#view .preview .pimg img').getAttribute('src') === '/' + imgSrc, '미리보기 이미지 src');

    // ---- 임시저장
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '임시저장 저장됨 (' + status() + ')');
    assert((await Api.list('drafts/cloud9')).includes(id + '.json'), '초안 파일 있음');
    assert(await statusOf(`/data/posts/cloud9/${id}.json`) === 404, '공개 폴더엔 없음');
    let pj = await Api.get(`drafts/cloud9/${id}.json`);
    assert(pj.id === id && pj.title === '시험 글' && pj.kind === '로그' && pj.date === today && pj.public === false && pj.notice === '', '초안 머리 값');
    assert(JSON.stringify(pj.type) === JSON.stringify({ font: '', tracking: '', leading: '', width: '' }), '글 설정 빈 값 (' + JSON.stringify(pj.type) + ')');
    assert(pj.blocks.length === 3 && pj.blocks[0].who === 'Cloud' && pj.blocks[0].text.includes('==[hl1#8FB2FF]nine==')
      && JSON.stringify(pj.blocks[1]) === JSON.stringify({ t: 'image', src: imgSrc, alt: '' })
      && JSON.stringify(pj.blocks[2]) === JSON.stringify({ t: 'line', who: '', text: '창밖에 ==[hl3#AA3344]비==.' }), '블록 (' + JSON.stringify(pj.blocks) + ')');
    assert(!(await Api.get(PAIR)).posts.some(p => p.id === id), '페어 목록엔 아직 없음');

    // ---- 공개하기
    $('#view button.publish').click();
    await until(() => status() === '공개했어요', '공개 (' + status() + ')');
    assert(!(await Api.list('drafts/cloud9')).includes(id + '.json'), '초안 없어짐');
    pj = await Api.get(`data/posts/cloud9/${id}.json`);
    assert(pj.public === true && pj.title === '시험 글', '공개 파일');
    let entry = (await Api.get(PAIR)).posts.find(p => p.id === id);
    assert(entry && entry.title === '시험 글' && entry.kind === '로그' && entry.date === today, '페어 posts 에 있음');
    assert($('#view button.unpublish') && !$('#view button.publish'), '버튼 바뀜');

    // ---- 공개 글 고쳐 저장 → 그 자리 + 목록 갱신
    type($('#view input[name="title"]'), '고친 제목');
    $('#view select[name="kind"]').value = '썰'; $('#view select[name="kind"]').dispatchEvent(new Event('change', { bubbles: true }));
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '공개 글 저장됨 (' + status() + ')');
    assert(!(await Api.list('drafts/cloud9')).includes(id + '.json'), '초안 안 생김');
    assert((await Api.get(`data/posts/cloud9/${id}.json`)).title === '고친 제목', '공개 파일 고쳐짐');
    entry = (await Api.get(PAIR)).posts.find(p => p.id === id);
    assert(entry && entry.title === '고친 제목' && entry.kind === '썰', '페어 목록 갱신');

    // ---- 임시저장으로 돌리기
    $('#view button.unpublish').click();
    await until(() => status() === '임시저장으로 돌렸어요', '돌리기 (' + status() + ')');
    assert((await Api.list('drafts/cloud9')).includes(id + '.json'), '초안으로');
    assert(await statusOf(`/data/posts/cloud9/${id}.json`) === 404, '공개 파일 없어짐');
    assert(!(await Api.get(PAIR)).posts.some(p => p.id === id), '페어 목록에서 빠짐');

    // ---- 목록에 보인다
    location.hash = '#/pair/cloud9/posts';
    await until(() => $(`#view a.post-item[href="#/pair/cloud9/posts/${id}"]`), '목록에 글');
    assert($(`#view a.post-item[href="#/pair/cloud9/posts/${id}"]`).textContent.includes('고친 제목'), '목록 제목');
    assert($(`#view a.post-item[href="#/pair/cloud9/posts/${id}"]`).textContent.includes('임시저장'), '목록 상태');

    // ---- 다시 열기 → 지우기
    $(`#view a.post-item[href="#/pair/cloud9/posts/${id}"]`).click();
    await until(() => $('#view [data-view="postEdit"]') && rows().length === 3, '다시 열면 3줄');
    assert($('#view input[name="title"]').value === '고친 제목' && rows()[1].classList.contains('is-image'), '불러온 값');
    $('#view button.delete-post').click();
    await until(() => $('#view [data-view="posts"]'), '지우면 목록으로');
    assert(!(await Api.list('drafts/cloud9')).includes(id + '.json'), '초안 지워짐');
  } finally {
    if (id) {
      await Api.unpublish('cloud9', id).catch(() => {});
      await Api.del(`drafts/cloud9/${id}.json`).catch(() => {});
    }
    await Api.put(PAIR, JSON.parse(pairRaw));
    for (const p of uploaded) await Api.remove(p).catch(() => {});
  }
  assert((await text('/data/pairs/cloud9.json')) === pairRaw, 'cloud9.json 원래대로');
  assert(JSON.stringify(await Api.list('drafts/cloud9')) === JSON.stringify(drafts0), '초안 폴더 원래대로');
  assert(JSON.stringify(await Api.list('data/posts/cloud9')) === JSON.stringify(pubs0), '공개 폴더 원래대로');
  return 'ok';

  function ctxSiteWidth() { return Admin.state.site.type.width; }
})();
