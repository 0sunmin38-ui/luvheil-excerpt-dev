/* Run with: agent-browser --session hcm open "http://127.0.0.1:8766/cms/admin.html" && agent-browser --session hcm eval --stdin < tests/hub-cms/browser/admin-media.js
   관리 페이지 사진 · 대화: 사진 올리기(여러 장, 실패한 파일은 이름과 함께) · 순서 · 표지 지우기 거절 · 지우기(파일까지) ·
   대화 붙여 넣기 저장 · 이름 없는 줄 거절. 페어 파일은 끝에 글자 그대로 되돌리고, 올린 사진은 지운다 */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 8000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(waited): ' + m); await wait(30); } };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const text = async url => (await fetch(url, { cache: 'no-store' })).text();
  const statusOf = async url => (await fetch(url, { cache: 'no-store' })).status;
  const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const status = () => $('#saveStatus').textContent;
  const tiles = () => $$('#view .photo-tile');
  const rows = () => $$('#view .talk-row');

  await until(() => window.adminReady, 'window.adminReady 있음');
  await window.adminReady;
  window.confirm = () => true;

  const PAIR = 'data/pairs/cloud9.json', DRAFT = 'drafts/cloud9/zz-media-test.json';
  const pairRaw = await text('/data/pairs/cloud9.json');
  const orig = JSON.parse(pairRaw);
  const N = orig.photos.length;   // 주인이 고치는 값이라 개수를 고정하지 않는다
  assert(N >= 1 && orig.talk.lines.length === 14, '시작 데이터');
  const uploaded = new Set();

  // 시험용 PNG: canvas 로 그린다
  const c = document.createElement('canvas'); c.width = 64; c.height = 48;
  const g = c.getContext('2d'); g.fillStyle = '#3D63F0'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#F9CFDD'; g.fillRect(8, 8, 30, 20);
  const png = await new Promise(r => c.toBlob(r, 'image/png'));

  try {
    // ---- 사진
    location.hash = '#/pair/cloud9/photos';
    await until(() => $('#view [data-view="photos"]') && tiles().length === N, '사진 ' + N + '장');
    assert(tiles()[0].querySelector('img').getAttribute('src') === '/' + orig.photos[0].src, '사진 src = / + 파일 값');
    assert(!$('#view input[name="by"]') && !$('#view .lead'), '크레딧 칸 · 안내 문구 없음');

    // 두 장 올리기: 글자 파일은 실패(이름 + 문구), 그림은 들어간다
    const fileIn = $('#view input[type="file"]');
    assert(fileIn && fileIn.multiple, '여러 장 고르는 칸');
    const dt = new DataTransfer();
    dt.items.add(new File(['not an image'], 'note.txt', { type: 'text/plain' }));
    dt.items.add(new File([png], 'test shot.png', { type: 'image/png' }));
    fileIn.files = dt.files;
    fileIn.dispatchEvent(new Event('change', { bubbles: true }));
    await until(() => tiles().length === N + 1 && status().includes('note.txt'), '한 장 들어가고 실패한 파일 이름 표시 (' + status() + ')');
    const added = tiles()[N].dataset.src;
    uploaded.add(added);
    assert(/^media\/cloud9\/test-shot-[0-9a-f]{6}\.jpg$/.test(added), '올린 사진 경로 media/cloud9/….jpg (' + added + ')');
    assert(await statusOf('/' + added) === 200, '올린 사진 파일 있음');

    $('#saveBtn').click();
    await until(() => status() === '저장됨', '사진 저장됨 (' + status() + ')');
    let pj = await Api.get(PAIR);
    assert(pj.photos.length === N + 1 && pj.photos[N].src === added, 'photos 끝에 새 사진');
    assert(Object.keys(pj.photos[N]).join() === 'src', '새 사진은 {src} 만 저장 (있던 사진의 다른 값은 남긴다)');
    assert(pj.talk.lines.length === 14 && pj.radio.length === 3 && pj.cover === orig.cover, '다른 칸 그대로');

    // 순서: 마지막 사진을 ← 로 한 칸 앞으로
    tiles()[N].querySelector('button.left').click();
    assert(tiles()[N - 1].dataset.src === added, '← 로 한 칸 앞으로');
    assert(status() === '저장 안 됨', '고치면 저장 안 됨');
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '순서 저장됨');
    pj = await Api.get(PAIR);
    assert(pj.photos[N - 1].src === added && pj.photos[N].src === orig.photos[N - 1].src, '순서 반영');

    // 표지 사진은 지우지 않는다
    tiles()[0].querySelector('button.del').click();
    await until(() => status().includes('표지로 쓰는 사진이에요'), '표지 거절 문구');
    assert(tiles().length === N + 1, '표지는 목록에 그대로');

    // 묻는 창에서 "아니오" 면 그대로
    window.confirm = () => false;
    tiles()[N - 1].querySelector('button.del').click();
    await wait(200);
    assert(tiles().length === N + 1, '아니오 → 그대로');

    // 지우기 → 페어 파일에서 빠지고 파일도 사라짐
    let asked = 0;
    window.confirm = () => { asked++; return true; };
    tiles()[N - 1].querySelector('button.del').click();
    await until(() => tiles().length === N, '목록에서 빠짐');
    assert(asked === 1, '지우기 전에 묻는다');
    await until(() => status() === '사진을 지웠어요', '지우기 끝 (' + status() + ')');
    pj = await Api.get(PAIR);
    assert(pj.photos.length === N && !pj.photos.some(x => x.src === added), '페어 파일에서 빠짐');
    assert(await statusOf('/' + added) === 404, '사진 파일 사라짐');
    uploaded.delete(added);

    // 글(임시저장)이 쓰는 사진: 사진 목록에서는 빠져도 파일은 남는다
    const dt2 = new DataTransfer();
    dt2.items.add(new File([png], 'post use.png', { type: 'image/png' }));
    fileIn.files = dt2.files;
    fileIn.dispatchEvent(new Event('change', { bubbles: true }));
    await until(() => tiles().length === N + 1, '두 번째 사진 들어감');
    const shared = tiles()[N].dataset.src;
    uploaded.add(shared);
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '두 번째 사진 저장됨');
    await Api.put(DRAFT, { id: 'zz-media-test', title: 't', kind: '로그', date: '2026-12-16', public: false, notice: '', blocks: [{ t: 'image', src: shared, alt: '' }] });
    tiles()[N].querySelector('button.del').click();
    await until(() => tiles().length === N, '글이 쓰는 사진도 목록에서는 빠짐');
    await until(() => status() === '사진을 지웠어요', '지우기 끝 (' + status() + ')');
    assert(!(await Api.get(PAIR)).photos.some(x => x.src === shared), '페어 파일에서 빠짐');
    assert(await statusOf('/' + shared) === 200, '글이 쓰는 사진 파일은 남음');
    window.confirm = () => true;

    // ---- 대화
    location.hash = '#/pair/cloud9/talk';
    await until(() => $('#view [data-view="talk"]') && rows().length === 14, '대사 14줄');
    assert($('#view input[name="status"]').value === orig.talk.status, '상태 메시지 = 파일 값');
    assert($('#view input[name="date"]').type === 'date' && $('#view input[name="date"]').value === orig.talk.date, '날짜 = 파일 값');
    assert(rows()[0].classList.contains('is-me') && !rows()[1].classList.contains('is-me'), '페소(a) 줄 = 오른쪽("나") 표시');
    assert($$('#view .av-field').length === 1 && $$('#view .field > label').some(l => l.textContent === '캐릭터 프로필'), '프로필 칸 하나 = 캐릭터 프로필');

    // 프로필 사진: 누르면 편집 창(정사각 틀) → 사진 고르기 → 확인하면 자른 사진 · 원본이 올라간다
    $('#view .av-btn').click();
    await until(() => $('.modal .image-editor'), '프로필 편집 창');
    const avc = $('.modal .crop').getBoundingClientRect();
    assert(Math.abs(avc.width / avc.height - 1) < 0.01, '정사각 틀 (' + avc.width + '×' + avc.height + ')');
    const acv = document.createElement('canvas'); acv.width = 400; acv.height = 300;
    acv.getContext('2d').fillRect(0, 0, 400, 300);
    const adt = new DataTransfer(); adt.items.add(new File([await new Promise(r => acv.toBlob(r, 'image/png'))], 'face.png', { type: 'image/png' }));
    const ain = $('.modal input[type="file"]'); ain.files = adt.files; ain.dispatchEvent(new Event('change', { bubbles: true }));
    await until(() => $('.modal .crop img') && $('.modal .crop img').naturalWidth === 400 && !$('.modal .modal-foot .btn.pri').disabled, '고른 사진이 틀에');
    assert(!$('.modal .photo-btn[title="사진 비우기"]').hidden, '프로필은 비우기 버튼 있음');
    $('.modal .modal-foot .btn.pri').click();
    await until(() => !$('.modal') && /avatar-[0-9a-f]{6}\.jpg/.test($('#view .av-img').style.backgroundImage), '확인 → 프로필 바뀜', 10000);

    // 대화 안에서만 쓰는 이름 (비우면 저장하지 않는다)
    type($('#view input[name="talkName"]'), '구름이');
    type($('#view input[name="talkNick"]'), '나인');
    type($('#view textarea[name="paste"]'), 'Cloud : 안녕\nNine : 응');
    $('#view button.paste-replace').click();
    await until(() => rows().length === 2, '붙여 넣기 → 2줄');
    assert(rows()[0].querySelector('input[name="who"]').value === 'Cloud' && rows()[1].querySelector('[name="text"]').value === '응', '줄 내용');
    // 여러 줄 대사: 대사 칸은 textarea, 줄바꿈이 그대로 저장된다
    const tx = rows()[1].querySelector('textarea[name="text"]');
    assert(tx, '대사 칸 = textarea');
    type(tx, '응\n지금 갈게');
    $('#saveBtn').click();
    await until(() => status() === '저장됨', '대화 저장됨 (' + status() + ')');
    pj = await Api.get(PAIR);
    assert(JSON.stringify(pj.talk.lines) === JSON.stringify([{ who: 'Cloud', text: '안녕' }, { who: 'Nine', text: '응\n지금 갈게' }]), 'talk.lines 2줄 · 줄바꿈 그대로');
    assert(pj.talk.status === orig.talk.status && pj.talk.date === orig.talk.date && pj.photos.length === N, '다른 칸 그대로');
    assert(pj.talk.name === '구름이' && pj.talk.nick === '나인' && pj.name === orig.name, '대화방 이름 · 캐릭터 표시 이름 저장, 페어 이름은 그대로');
    assert('avatar' in pj.talk && !('avatarA' in pj.talk) && !('avatarB' in pj.talk), '프로필 키 = avatar 하나 (' + Object.keys(pj.talk) + ')');
    uploaded.add(pj.talk.avatar); uploaded.add(pj.talk.avatarSrc);
    assert(/^media\/cloud9\/avatar-[0-9a-f]{6}\.jpg$/.test(pj.talk.avatar) && /^media\/cloud9\/face-[0-9a-f]{6}\.jpg$/.test(pj.talk.avatarSrc)
      && Math.abs(pj.talk.avatarCrop.width - 0.75) < 0.01 && pj.talk.avatarCrop.height === 1, '프로필 · 원본 · 자른 자리 저장 (' + JSON.stringify([pj.talk.avatar, pj.talk.avatarSrc, pj.talk.avatarCrop]) + ')');

    // 이름 없는 줄: 빨간 표시 + 저장 거절
    type($('#view textarea[name="paste"]'), '그냥 줄');
    $('#view button.paste-append').click();
    await until(() => rows().length === 3, '끝에 더하기 → 3줄');
    assert(rows()[2].classList.contains('noname'), '이름 없는 줄 표시');
    $('#saveBtn').click();
    await until(() => status().includes('이름 없는 줄이 있어요'), '이름 없는 줄 거절');
    assert((await Api.get(PAIR)).talk.lines.length === 2, '거절하면 파일 그대로');
    type(rows()[2].querySelector('input[name="who"]'), 'Joy');
    assert(!rows()[2].classList.contains('noname'), '이름 넣으면 표시 사라짐');

    // 순서 · 지우기
    rows()[2].querySelector('button.up').click();
    assert(rows()[1].querySelector('input[name="who"]').value === 'Joy', '↑ 로 한 줄 위로');
    rows()[1].querySelector('button.del').click();
    assert(rows().length === 2, '줄 지우기');
  } finally {
    await Api.put(PAIR, JSON.parse(pairRaw));
    await Api.del(DRAFT).catch(() => {});
    for (const p of uploaded) await Api.remove(p).catch(() => {});
  }
  assert((await text('/data/pairs/cloud9.json')) === pairRaw, 'cloud9.json 원래대로');
  return 'ok';
})();
