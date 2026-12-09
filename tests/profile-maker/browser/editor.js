/* Run with: agent-browser --session pm open "http://127.0.0.1:8766/hub-prototype/tools/profile-maker/index.html" && agent-browser --session pm eval --stdin < tests/profile-maker/browser/editor.js */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(timeout): ' + m); await wait(30); } };
  const S = PM.store, mount = document.getElementById('pm-mount');
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const q = id => mount.querySelector(`[data-card="${id}"]`);
  const float = s => $('.pm-float ' + s);

  // 0) 전부 지우기(두 번 눌러 확인) → 기본 문서
  await until(() => $('[data-top="clear"]') && mount.querySelector('.pm-sheet'), '편집기 시작');
  const before = PM.editor.doc.blocks.map(b => b.id).join();
  $('[data-top="clear"]').click(); assert($('[data-top="clear"]').classList.contains('armed'), '한 번 누르면 확인 상태');
  $('[data-top="clear"]').click();
  await until(() => PM.editor.doc.blocks.map(b => b.id).join() !== before && PM.editor.doc.blocks.length === 4 && mount.querySelectorAll('[data-block]').length === 4, '기본 문서');
  await wait(50);
  const doc = PM.editor.doc;
  const col = doc.blocks.find(b => b.type === 'main');

  // 1) 카드 선택 → 도구 막대는 ←/→·지우기만(크기·캡션 없음). → 로 순서 바꾸기
  const c0 = col.cards[0];
  q(c0.id).click();
  await until(() => float('[data-fact="card-r"]'), '카드 도구');
  assert(!float('[data-size]') && !float('[data-fact="caption"]'), '크기·캡션 도구 없음');
  float('[data-fact="card-r"]').click();
  await until(() => col.cards[1] === c0, '오른쪽으로');
  await until(() => q(c0.id) && q(c0.id).classList.contains('is-selected'), '다시 그린 뒤에도 선택 유지');

  // 2) 설정: ＋ 사진 칸은 3장까지, 지우기는 1장까지
  mount.querySelector(`[data-block="${col.id}"] .sec-head`).click();
  await until(() => $('[data-bact="add-card"]'), '메인 커플 설정');
  while (col.cards.length < 3) { $('[data-bact="add-card"]').click(); await wait(80); }
  await until(() => mount.querySelectorAll(`[data-block="${col.id}"] [data-card]`).length === 3 && $('[data-bact="add-card"]').disabled, '3장에서 ＋ 막힘');
  assert(!$('[data-add="collage"]') && !$('[data-add="text"]') && !$('[data-add="info"]') && $$('.pm-addgrid [data-add]').map(b => b.dataset.add).join() === 'banner,talk,main,list', 'rider 추가 목록');
  assert(!$('[data-slot]') && !$('[data-slotv]'), '왼쪽/오른쪽 고르기 없음');

  // 3) 빈 콜라주는 내보낼 때 숨김
  assert(col.cards.every(c => !c.photo), '사진 없는 상태');
  await PM.render(doc, mount, { exporting: true });
  assert(!mount.querySelector(`[data-block="${col.id}"]`), '내보내기에서 빠짐');
  await PM.editor.redraw();
  assert(mount.querySelector(`[data-block="${col.id}"]`), '편집으로 돌아오면 보임');

  // 4) paste 는 text/plain 으로
  const name = mount.querySelector('[data-bind="profile.name"]');
  name.focus(); getSelection().selectAllChildren(name); getSelection().collapseToEnd();
  const dt = new DataTransfer(); dt.setData('text/html', '<b>X</b>'); dt.setData('text/plain', 'X');
  name.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  assert(doc.profile.name === 'X', 'paste → X (실제: ' + JSON.stringify(doc.profile.name) + ')');
  assert(!name.querySelector('b'), '서식 없음');
  await wait(400);
  assert(S.load().profile.name === 'X', '저장됨');
  name.blur();

  // 5) 블록 지우기 → 저장에도 반영
  const talk = doc.blocks.find(b => b.type === 'talk');
  mount.querySelector(`[data-block="${talk.id}"] .radio-head`).click();
  await until(() => float('[data-fact="del-block"]'), '블록 도구');
  float('[data-fact="del-block"]').click();
  await until(() => doc.blocks.length === 3 && !mount.querySelector(`[data-block="${talk.id}"]`), '블록 삭제');
  assert(S.load().blocks.length === 3, '삭제 저장');

  // 6) 사진 넣기 → 맞추기 저장 → 저장 문서·IndexedDB 에 최신 값, 바꾸면 옛 사진 지움
  const png = async (w, h, color) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, w, h); return new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'p.png', { type: 'image/png' }); };
  let p = PM.editor.setPhotoFile('profile.photo', await png(400, 200, '#c33'));
  await until(() => PM.crop.isOpen(), '맞추기 창');
  const z = $('.pm-crop .range'); z.value = '1.5'; z.dispatchEvent(new Event('input', { bubbles: true }));
  $('.pm-crop .pm-crop-foot [data-act="done"]').click();
  await p;
  const id1 = doc.profile.photo;
  assert(id1 && S.load().profile.photo === id1, '문서에 사진 id');
  assert(Math.abs((await S.getPhoto(id1)).s - 1.5) < 0.01, '확대값 저장');
  assert(mount.querySelector('[data-bind="profile.photo"] img'), '시트에 사진');
  p = PM.editor.setPhotoFile('profile.photo', await png(300, 300, '#3c3'));
  await until(() => PM.crop.isOpen(), '맞추기 창 2');
  $('.pm-crop .pm-crop-foot [data-act="done"]').click(); await p;
  assert(doc.profile.photo !== id1 && !(await S.getPhoto(id1)), '옛 사진 지움');
  // 카드에도 사진 하나(PNG 에서 콜라주가 나오게)
  p = PM.editor.setPhotoFile(`card:${col.id}:${col.cards[0].id}.photo`, await png(320, 240, '#36c'));
  await until(() => PM.crop.isOpen(), '맞추기 창 3'); $('.pm-crop .pm-crop-foot [data-act="done"]').click(); await p;

  // 7) PNG: 라이브 시트·선택 유지, 실패 후 재시도 가능, 임시 DOM 정리
  q(col.cards[1].id).click(); await until(() => q(col.cards[1].id).classList.contains('is-selected'), '선택');
  const sheetBefore = mount.firstElementChild;
  const lib = await PM.loadImageLib(), orig = lib.toCanvas;
  lib.toCanvas = () => Promise.reject(new Error('boom'));
  let threw = false; try { await PM.exportPng(doc, mount, { download: false }); } catch (e) { threw = e.message === 'boom'; }
  lib.toCanvas = orig;
  assert(threw && !document.querySelector('.pm-export-host'), '실패해도 임시 시트 정리');
  const r = await PM.exportPng(doc, mount, { download: false });
  assert(r.blob.size > 5000 && r.width === 2400, 'PNG 만들어짐 ' + r.width);
  assert(mount.firstElementChild === sheetBefore && q(col.cards[1].id).classList.contains('is-selected'), '라이브 시트·선택 그대로');
  assert(!document.querySelector('.pm-export-host'), '임시 시트 없음');
  return 'ok';
})();
