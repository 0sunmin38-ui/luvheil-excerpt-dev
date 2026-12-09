/* 통합 회귀 1: 사진 추가 → 크롭 → 라이더→뮤직→라이더 */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 4000) => { const t = Date.now(); while (!(await f())) { if (Date.now() - t > ms) throw new Error('FAIL(timeout): ' + m); await wait(30); } };
  const E = PM.editor, S = PM.store, mount = document.getElementById('pm-mount');
  await until(() => E.doc && mount.querySelector('.pm-sheet'), '시작');
  await S.clearAll(); location.hash = ''; await wait(50);
  const doc = E.doc;
  if (doc.theme !== 'rider') await E.switchTheme('rider');
  const col = doc.blocks.find(b => b.type === 'main'), card = col.cards[0];
  // 글자
  doc.profile.name = 'E2E 이름'; card.title = '카드 제목'; S.saveNow(doc); await E.redraw();
  // 사진 추가 → 크롭 창
  const c = Object.assign(document.createElement('canvas'), { width: 600, height: 400 }), x = c.getContext('2d');
  x.fillStyle = '#d33'; x.fillRect(0, 0, 300, 400); x.fillStyle = '#33d'; x.fillRect(300, 0, 300, 400);
  const file = new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'p.png', { type: 'image/png' });
  const bind = `card:${col.id}:${card.id}.photo`;
  const done = E.setPhotoFile(bind, file);
  await until(() => PM.crop.isOpen(), '크롭 창 열림');
  const z = document.querySelector('.pm-crop .range'); z.value = '1.6'; z.dispatchEvent(new Event('input'));
  document.querySelector('.pm-crop [data-act="done"]').click();
  await done;
  const pid = card.photo; assert(pid && !/^(data|blob):/.test(pid), '사진 id 참조');
  const rec = await S.getPhoto(pid); assert(rec && Math.abs(rec.s - 1.6) < 0.01, '크롭 확대 저장: ' + (rec && rec.s));
  // 블록 순서·라이더 색 기록
  doc.palette.rider = { team: 'ARDOR', accent: '#c81e2c' }; S.saveNow(doc);
  const order = doc.blocks.map(b => b.id).join();
  await E.switchTheme('album');
  await until(() => mount.querySelector('.theme-album img'), '뮤직에서 사진');
  assert(mount.querySelector(`.theme-album [data-card="${card.id}"] img`), '뮤직 같은 카드에 사진');
  await E.switchTheme('rider');
  await until(() => mount.querySelector(`.theme-rider [data-card="${card.id}"] img`), '라이더로 돌아와 사진');
  assert(doc.blocks.map(b => b.id).join() === order, '블록 순서 유지');
  assert(mount.firstElementChild.style.getPropertyValue('--team').toLowerCase() === '#c81e2c', '라이더 색 유지');
  sessionStorage.setItem('e2e', JSON.stringify({ pid, cardId: card.id, colId: col.id, order }));
  S.flush && S.flush();
  return 'ok';
})();
