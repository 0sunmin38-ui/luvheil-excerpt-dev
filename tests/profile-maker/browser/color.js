/* Run with: agent-browser --session pm open "http://127.0.0.1:8766/hub-prototype/tools/profile-maker/index.html" && agent-browser --session pm eval --stdin < tests/profile-maker/browser/color.js */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(timeout): ' + m); await wait(30); } };
  const E = PM.editor, S = PM.store, mount = document.getElementById('pm-mount'), $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  await until(() => E.doc && mount.querySelector('.pm-sheet'), '편집기 시작');
  const doc = E.doc, sheet = () => mount.firstElementChild;
  const tones = el => [...el.style].filter(p => p.startsWith('--tone-'));
  const custom = async hex => { await openColor(); $('.pm-pop .cp-pick').click(); await until(() => $('.cp-hex'), 'HEX 칸'); const i = $('.cp-hex'); i.value = hex; i.dispatchEvent(new Event('input')); $('.cp-apply').click(); };
  /* 색은 "내용 구성" 탭 맨 위 색 칩 → 팝오버 */
  const openColor = async () => {
    if ($('.pm-pop')) return;
    $('[role=tablist] [data-tab="content"]').click(); await until(() => $('.pm-colorf'), '색 칩');
    assert($('.pm-pbody').firstElementChild.querySelector('.pm-colorf'), '색 칩이 내용 구성 맨 위');
    $('.pm-colorf').click(); await until(() => $$('.pm-pop .cp-sw').length, '색 팝오버');
  };
  assert(!$('[data-tab="color"]'), '색 탭 없음');
  assert($$('.pm-panel [role=tablist] [data-tab]').map(b => b.textContent).join('|') === '테마|내용 구성', '탭 순서 테마|내용 구성');

  // rider: 팀 11색 + 직접 고르기
  await E.switchTheme('rider'); await openColor();
  assert($$('.pm-pop .cp-sw').length === 11, '팀 칩 11');
  $$('.pm-pop .cp-sw')[1].click();
  await until(() => doc.palette.rider && doc.palette.rider.team === 'ARDOR', 'ARDOR');
  await until(() => !$('.pm-pop'), '프리셋 고르면 팝오버 닫힘');
  assert($('.pm-colorf .sw').style.background && /ARDOR/.test($('.pm-colorf').textContent), '칩에 고른 색·이름');
  assert(doc.palette.rider.accent.toLowerCase() === '#c81e2c' && sheet().style.getPropertyValue('--team').toLowerCase() === '#c81e2c', '시트 팀 색');
  await custom('#123456');
  await until(() => doc.palette.rider.team === 'CUSTOM' && doc.palette.rider.accent.toLowerCase() === '#123456', '직접 고른 색');
  assert(sheet().style.getPropertyValue('--team').toLowerCase() === '#123456', '시트에 반영');
  assert(!document.documentElement.style.getPropertyValue('--team') && !getComputedStyle($('.pm-panel')).getPropertyValue('--team').trim(), '편집기 UI 에 안 샘');

  // music: 프리셋 6 + 직접 고르기 → hue
  await E.switchTheme('album'); await openColor();
  assert($$('.pm-pop .cp-sw').length === 6, '프리셋 6');
  $$('.pm-pop .cp-sw')[1].click();
  await until(() => doc.palette.album && doc.palette.album.key === 'blue', 'music blue');
  assert(/^hsla\(210,/.test(sheet().style.getPropertyValue('--tone-e9acc5')), 'tone 색상 210');
  await custom('#00ff00');
  await until(() => doc.palette.album.hue === 120, 'music hue 120');
  assert(/^hsla\(120,/.test(sheet().style.getPropertyValue('--tone-e9acc5')), 'tone 색상 120');
  assert(!sheet().style.getPropertyValue('--team'), 'music 시트에 rider 변수 없음');

  // room: 기본 모노 그대로, music 색 안 섞임
  await E.switchTheme('mac');
  assert(!doc.palette.mac, 'room 색 손대지 않음');
  assert(sheet().style.getPropertyValue('--room-sat') === '0%' && /^hsla\(0,0%/.test(sheet().style.getPropertyValue('--tone-e9acc5')), 'room 기본 모노');

  // 왕복 뒤 각자 유지 + 저장
  await E.switchTheme('rider');
  assert(sheet().style.getPropertyValue('--team').toLowerCase() === '#123456' && tones(sheet()).length === 0, 'rider 색 유지, tone 없음');
  await E.switchTheme('album');
  assert(/^hsla\(120,/.test(sheet().style.getPropertyValue('--tone-e9acc5')), 'music 색 유지');
  assert(!document.documentElement.style.length || !tones(document.documentElement).length, '루트에 tone 없음');
  const saved = S.load();
  assert(saved.palette.album.hue === 120 && saved.palette.rider.accent.toLowerCase() === '#123456', '저장');
  // 직접 고르기 미리 보기(live)는 적용 전 되돌리기 가능
  await openColor(); $('.pm-pop .cp-pick').click(); await until(() => $('.cp-hex'), 'HEX 2');
  const i = $('.cp-hex'); i.value = '#ff0000'; i.dispatchEvent(new Event('input'));
  assert(/^hsla\(0,/.test(sheet().style.getPropertyValue('--tone-e9acc5')), '미리 보기');
  $('.cp-back').click();
  assert(/^hsla\(120,/.test(sheet().style.getPropertyValue('--tone-e9acc5')) && doc.palette.album.hue === 120, '되돌리기');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await until(() => !$('.pm-pop'), 'Esc 로 닫힘');
  // 테마 탭: 카드(미리 보기 + 이름), 현재 테마 표시
  $('[data-tab="theme"]').click(); await until(() => $$('.pm-tcard').length === 3, '테마 카드 3');
  assert($$('.pm-tcard .preview').length === 3 && $('.pm-tcard.is-on[data-theme="album"]'), '카드 미리 보기·현재 표시');
  await E.switchTheme('rider');
  return 'ok';
})();
