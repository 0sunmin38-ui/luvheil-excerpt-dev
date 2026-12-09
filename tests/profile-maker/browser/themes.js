/* Run with: agent-browser --session pm open "http://127.0.0.1:8766/hub-prototype/tools/profile-maker/index.html" && agent-browser --session pm eval --stdin < tests/profile-maker/browser/themes.js */
(async () => {
  const nos = t => String(t).replace(/\s+/g, '');
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(timeout): ' + m); await wait(30); } };
  const S = PM.store, D = PM.doc, E = PM.editor, mount = document.getElementById('pm-mount');
  const $ = s => document.querySelector(s);
  await until(() => E.doc && mount.querySelector('.pm-sheet'), '편집기 시작');
  assert(PM.themes.mac && PM.themes.album && !PM.themes.room && !PM.themes.music, 'mac·album 테마 등록(이름 바뀜)');
  assert(PM.themes.mac.name === 'Mac' && PM.themes.album.name === 'Album', '테마 이름');
  for (const id of ['mac', 'album']) {
    const t = PM.themes[id];
    assert(t.slots.length === 1 && t.slots[0] === 'main', id + ' slots');
  }
  // 테마마다 추가할 수 있는 블록
  assert(PM.themes.rider.blocks.join() === 'banner,talk,main,list', 'rider 추가 목록');
  assert(PM.themes.mac.blocks.join() === 'talk,main,list', 'mac 추가 목록');
  assert(PM.themes.album.blocks.join() === 'banner,talk,main,list', 'album 추가 목록');
  const rb = PM.themes.mac.defaultBlocks();
  assert(rb.map(b => b.type).join() === 'main,list' && rb[0].cards.length === 2 && rb[1].items.length === 4, 'mac 기본: 메인 커플 2장 + 앨범 4칸');
  const mb = PM.themes.album.defaultBlocks();
  assert(mb.map(b => b.type + ':' + (b.title || '')).join() === 'banner:,main:Main,list:Albums', 'album 기본: 배너 · 메인 · 앨범');

  // 라이더 문서(블록 4개, 카드 사진 2장) 준비
  const doc = E.doc;
  Object.keys(doc).forEach(k => delete doc[k]); Object.assign(doc, D.createDoc('rider', PM.themes.rider.defaultBlocks())); PM.ensureShell(doc);
  doc.shell.rider.team = 'ZENITH'; doc.palette.rider = { team: 'ZENITH', accent: '#8f7fd8' };
  const col = doc.blocks.find(b => b.type === 'main'), talk = doc.blocks.find(b => b.type === 'talk');
  talk.raw = 'A: hi\nB: yo';
  const gif = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  col.cards[0].photo = await S.putPhoto({ src: gif, x: 10, y: -5, s: 1.4 });
  col.cards[1].photo = await S.putPhoto({ src: gif, x: 0, y: 0, s: 1 });
  S.saveNow(doc); await E.redraw();

  // 테마 탭에서 music
  $('[role=tablist] [data-tab="theme"]').click(); await until(() => $('[data-theme="album"]'), '테마 탭');
  $('[data-theme="album"]').click();
  await until(() => mount.querySelector('.pm-sheet.theme-album'), 'music 시트');
  await until(() => mount.querySelectorAll('[data-card] .pm-photo img').length === 2, 'music 카드 사진 2장');
  assert(mount.querySelectorAll('[data-block]').length === 4, 'album 블록 4개');
  // album: 파형은 프로필 바로 아래, 커버 옆 닉네임·아이디·소개, 끝 여백
  const hero = mount.querySelector('.hero');
  assert(hero.nextElementSibling.classList.contains('wave-row'), '파형은 프로필 바로 아래');
  assert(hero.querySelector('[data-bind="profile.name"]') && hero.querySelector('[data-bind="profile.handle"]') && hero.querySelector('[data-bind="profile.about"]'), '커버 옆 닉네임·아이디·소개');
  assert(mount.querySelector('.sheet').lastElementChild.classList.contains('t-end') && mount.querySelector('.t-end').offsetHeight >= 20, '끝 여백');
  // 대화: 제목 없음, 이름은 말풍선 밖 위
  assert(!mount.querySelector(`[data-block="${talk.id}"] [data-bind$=".title"]`) && !/TEAM RADIO/i.test(mount.querySelector(`[data-block="${talk.id}"]`).textContent), '대화 제목 없음');
  assert(!mount.querySelector('.pm-bubble b') && mount.querySelectorAll(`[data-block="${talk.id}"] .pm-who`).length === 2, '이름은 말풍선 위');
  const bA = getComputedStyle(mount.querySelector('.pm-msg:not(.alt) .pm-bubble')), bB = getComputedStyle(mount.querySelector('.pm-msg.alt .pm-bubble'));
  assert(bB.color === 'rgb(255, 255, 255)' && bA.backgroundColor !== bB.backgroundColor, '둘째 사람 어두운 말풍선 + 흰 글자');
  assert(mount.querySelector(`[data-block="${talk.id}"] .pm-bubble`), 'talk 가 말풍선');
  assert(mount.querySelectorAll(`[data-block="${talk.id}"] .pm-bubble`).length === 2, '말풍선 2개');
  const img = mount.querySelector(`[data-card="${col.cards[0].id}"] img`);
  assert(nos(img.style.transform) === nos(PM.tf({ x: 10, y: -5, s: 1.4 })), '크롭 위치 유지');
  const msheet = mount.firstElementChild;
  assert(!msheet.style.getPropertyValue('--team'), '이전 테마 색 변수 안 남음');

  // album 에서 앨범 블록 추가 → rider 에서 오른쪽
  $('[role=tablist] [data-tab="content"]').click(); await until(() => $('[data-add="list"]'), '내용 탭');
  assert(!$('[data-add="text"]') && !$('[data-add="info"]'), '글·정보는 추가 목록에 없음');
  $('[data-add="list"]').click(); await until(() => doc.blocks.length === 5, '앨범 블록 추가');
  const added = doc.blocks[4];

  // 다시 rider
  $('[role=tablist] [data-tab="theme"]').click(); await until(() => $('[data-theme="rider"]'), '테마 탭 2');
  $('[data-theme="rider"]').click();
  await until(() => mount.querySelector('.pm-sheet.theme-rider'), 'rider 시트');
  assert(mount.querySelector(`[data-block="${talk.id}"]`).closest('.col-l'), 'talk 는 left 그대로');
  assert(mount.querySelector(`[data-block="${added.id}"]`).closest('.col-r'), '새 앨범 블록은 오른쪽');
  assert(doc.shell.rider.team === 'ZENITH' && mount.querySelector('[data-bind="shell.rider.team"]').textContent === 'ZENITH', 'shell.rider.team 유지');
  assert(mount.firstElementChild.style.getPropertyValue('--team') === '#8f7fd8', 'rider 색 유지');
  assert(S.load().theme === 'rider' && S.load().blocks.length === 5, '저장');

  // room 으로: 1단, 사진·크롭 유지
  await E.switchTheme('mac');
  await until(() => mount.querySelectorAll('.pm-sheet.theme-mac [data-card] .pm-photo img').length === 2, 'room 카드 사진');
  assert(nos(mount.querySelector(`[data-card="${col.cards[0].id}"] img`).style.transform) === nos(PM.tf({ x: 10, y: -5, s: 1.4 })), 'room 크롭 유지');
  assert(!mount.firstElementChild.style.getPropertyValue('--team'), 'mac 에 rider 변수 없음');
  // mac 에는 배너가 없음: 숨기고 보관, 목록에는 흐리게
  const ban = doc.blocks.find(b => b.type === 'banner');
  assert(!mount.querySelector(`[data-block="${ban.id}"]`) && D.findBlock(doc, ban.id), 'mac: 배너 숨김·보관');
  $('[role=tablist] [data-tab="content"]').click(); await until(() => $(`.pm-brow.is-off[data-row="${ban.id}"]`), '목록에 흐리게');
  assert(!$('[data-add="banner"]'), 'mac 추가 목록에 배너 없음');

  // 빠른 왕복: 마지막 테마만 남음
  E.switchTheme('album'); E.switchTheme('rider'); await E.switchTheme('mac');
  await wait(200);
  assert(mount.querySelectorAll('.pm-sheet').length === 1 && mount.firstElementChild.classList.contains('theme-mac'), '빠른 왕복 후 room 하나');

  // PNG 두 테마
  for (const id of ['album', 'mac']) {
    await E.switchTheme(id);
    const r = await PM.exportPng(doc, mount, { download: false });
    assert(r.blob.size > 3000 && r.width === PM.themes[id].width * 2, id + ' PNG ' + r.width);
  }
  await E.switchTheme('rider');
  return 'ok';
})();
