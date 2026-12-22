/* 휴대폰 화면(390×844): 창 크게 · 작게 · 끌기 · 뒤로 가기 · 사진 넘기기 · 폴더 · 메모 · Talk · 알림 (ds/hub-mobile.js) */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(waited): ' + m); await wait(30); } };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const win = a => $(`#mLayer .pd-win[data-app="m-${a}"]:not(.closed)`), st = a => win(a)?.dataset.st || 'off';
  const dock = k => $(`#dock [data-open="${k}"]`).click();
  const back = async () => { history.back(); await wait(420); };
  Element.prototype.setPointerCapture = () => {};
  const drag = async (el, a, b, n, gap, hold) => {
    const f = (t, p) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, isPrimary: true, pointerType: 'touch', clientX: p[0], clientY: p[1] }));
    f('pointerdown', a); for (let i = 1; i <= n; i++) { await wait(gap); f('pointermove', [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }
    if (hold) await wait(hold); f('pointerup', b); await wait(450);
  };
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  await until(() => window.hubReady && window.HubTalk, 'Talk 준비'); assert(innerWidth === 390, '휴대폰 폭');
  location.hash = '#/pair/joy'; await until(() => $('.pd-icons button'), '페어 화면'); await wait(150);
  assert(getComputedStyle($('#pdLayer')).display === 'none', '넓은 화면의 창은 숨김');
  assert($$('#mLayer .pd-win').length === 0, '처음에는 열린 창 없음');

  // 크게 → 작게 → 크게 → 뒤로 가기
  dock('booth'); assert(st('booth') === 'open', '포토부스 열림'); await wait(450);
  const r = win('booth').getBoundingClientRect(), d = $('#dock').getBoundingClientRect();
  assert(Math.abs(r.left - 10) < 1 && Math.abs(r.right - 380) < 1 && r.bottom <= d.top - 9, '큰 창은 독 위까지');
  assert($('#dock [data-open="booth"]').classList.contains('on'), '독에 점');
  win('booth').querySelector('[data-min]').click(); await wait(450); assert(st('booth') === 'mini', '노랑 = 작게');
  let p0 = mid(win('booth')); await drag(win('booth'), p0, [p0[0] + 80, p0[1] + 60], 10, 25, 120);
  let p1 = mid(win('booth')); assert(st('booth') === 'mini' && Math.abs(p1[0] - p0[0] - 80) < 2 && Math.abs(p1[1] - p0[1] - 60) < 2, '작은 창 옮기기');
  dock('photos'); await wait(450); assert(st('booth') === 'mini' && st('photos') === 'open', '작은 창은 남고 새 창이 크게');
  await back(); assert(st('photos') === 'off' && st('booth') === 'mini', '뒤로 = 큰 창만 닫힘');
  win('booth').click(); await wait(450); assert(st('booth') === 'open', '작은 창을 누르면 커짐');
  await back(); assert(st('booth') === 'mini', '뒤로 = 다시 작게');
  await wait(320); p0 = mid(win('booth')); await drag(win('booth'), p0, [p0[0] + 4, p0[1] + 130], 6, 10); await wait(300);
  assert(st('booth') === 'off', '아래로 던지면 꺼짐');

  // 사진 넘기기
  const n = PAIRS.find(p => p.id === 'joy').images.filter(i => i.src && !i.gift).length;
  if (n > 2) {
    dock('booth'); await wait(450); const shot = win('booth').querySelector('.pd-shot'), c = () => win('booth').querySelector('.pd-count').textContent;
    await drag(shot, [300, 400], [240, 402], 4, 10); assert(c() === `2 / ${n}`, '튕겨 넘기기 ' + c());
    await drag(shot, [300, 400], [230, 402], 10, 12, 150); assert(c() === `2 / ${n}`, '조금 끌다 멈추면 제자리');
    await drag(shot, [200, 300], [206, 420], 8, 10); assert(c() === `2 / ${n}`, '세로로는 안 넘어감');
    await drag(win('booth').querySelector('.pd-bar'), [195, 30], [197, 150], 8, 15); assert(st('booth') === 'off', '제목줄을 내리면 닫힘');
  }

  // 폴더 → 프롬프트 → 메모, 빈 로그
  $('[data-go="prompts"]').click(); await wait(450);
  const pr = PAIRS.find(p => p.id === 'joy').prompts;
  if (pr.length) {
    win('folder').querySelector('.row').click(); await wait(450);
    assert($('#mLayer .pd-pnote:not(.closed) h3').textContent === pr[0].title, '메모 제목');
    await back(); assert(!$('#mLayer .pd-pnote:not(.closed)') && st('folder') === 'open', '뒤로 = 메모만 닫힘');
  }
  win('folder').querySelector('[data-up]').click(); assert(win('folder').querySelectorAll('.pd-fold').length === 3, '상위 폴더 = 폴더 셋');
  win('folder').querySelector('[data-f="log"]').click(); assert(win('folder').querySelector('.pd-empty,.row'), '로그');

  // 창을 연 채 홈으로 → 뒤로 가기가 헛돌지 않는다
  $('#pdHome').click(); await until(() => location.hash === '#/', '홈으로'); await wait(200);
  assert(!$('#mLayer .pd-win'), '화면을 옮기면 창은 새로'); 
  dock('memo'); await wait(450); assert(win('folder').querySelectorAll('[data-pair]').length === PAIRS.length, '홈 폴더 = 페어 폴더');
  win('folder').querySelector('[data-pair="cloud9"]').click(); assert(!win('folder').querySelector('.up').hidden, '위로 가는 단추');
  await back(); assert(st('folder') === 'off' && location.hash === '#/', '뒤로 = 폴더 닫힘');
  await back(); assert(location.hash === '#/pair/joy' && !$('#mLayer .pd-win:not(.closed)'), '한 번 더 = 앞 화면');

  // Talk: 페어 화면에서는 그 방으로 바로. 줄여 놔도 계속 들어온다
  dock('kakao'); await wait(450); assert(st('talk') === 'open' && win('talk').classList.contains('inroom') && HubTalk.cur() === 'joy', '그 페어 방으로');
  const rows = () => win('talk').querySelectorAll('.kk-row:not(.kk-typing)').length;
  await until(() => rows() >= 1, '첫 말풍선', 6000);
  win('talk').querySelector('[data-min]').click(); await wait(450); const k = rows();
  if (PAIRS.find(p => p.id === 'joy').talk.lines.length > k) await until(() => rows() > k, '작은 창에서도 대화가 이어짐', 9000);
  win('talk').click(); await wait(450); win('talk').querySelector('[data-klist]').click();
  assert(win('talk').querySelectorAll('[data-kk]').length === PAIRS.length, '목록'); await back();

  // 알림: 옆으로 밀면 지워지고 독에 빨간 점이 남는다
  const card = $('#kkNotiCard'), noti = $('#kkNoti'); noti.classList.add('on');
  await drag(card, [200, 50], [230, 70], 8, 12, 150); assert(noti.classList.contains('on'), '조금 밀면 제자리');
  await drag(card, [200, 50], [330, 80], 8, 12); assert(!noti.classList.contains('on'), '밀어서 지움');

  // 도구 메뉴가 떠 있을 때 바깥을 누르면 메뉴만 닫힌다
  $('#toolBtn').click(); assert($('#subnav').classList.contains('open'), '도구 열림');
  $('[data-go="photos"]').click(); assert(!$('#subnav').classList.contains('open') && st('photos') === 'off', '바깥 누르기 = 닫기만');
  assert(document.documentElement.scrollWidth === 390, '가로 넘침 없음');
  return 'ok';
})()
