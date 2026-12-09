/* 통합 회귀 2: 새로고침 뒤 → 그대로인지 → PNG → 사진 제거 */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 4000) => { const t = Date.now(); while (!(await f())) { if (Date.now() - t > ms) throw new Error('FAIL(timeout): ' + m); await wait(30); } };
  const E = PM.editor, S = PM.store, mount = document.getElementById('pm-mount');
  await until(() => E.doc && mount.querySelector('.pm-sheet'), '시작');
  const k = JSON.parse(sessionStorage.getItem('e2e')), doc = E.doc;
  assert(doc.theme === 'rider' && doc.profile.name === 'E2E 이름', '글자 유지');
  assert(doc.blocks.map(b => b.id).join() === k.order, '순서 유지');
  const card = doc.blocks.find(b => b.id === k.colId).cards.find(c => c.id === k.cardId);
  assert(card.photo === k.pid && card.title === '카드 제목', '카드 사진·제목 유지');
  await until(() => mount.querySelector(`[data-card="${k.cardId}"] img`), '사진 그림');
  const sc = +(mount.querySelector(`[data-card="${k.cardId}"] img`).style.transform.match(/scale\(([\d.]+)\)/) || [])[1];
  assert(Math.abs(sc - 1.6) < 0.01, '크롭 유지: ' + sc);
  assert(mount.firstElementChild.style.getPropertyValue('--team').toLowerCase() === '#c81e2c', '색 유지');
  // PNG: 사진 영역이 칠해졌는지(빨강/파랑 화소가 있는지)
  const r = await PM.exportPng(doc, mount, { download: false });
  assert(r.blob.size > 10000 && r.width === 2400, 'PNG 크기 ' + r.width);
  const bmp = await createImageBitmap(r.blob), cv = new OffscreenCanvas(bmp.width / 4, bmp.height / 4), cx = cv.getContext('2d');
  cx.drawImage(bmp, 0, 0, cv.width, cv.height);
  const d = cx.getImageData(0, 0, cv.width, cv.height).data; let red = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 90 && d[i + 2] < 90) red++;
  assert(red > 200, 'PNG 에 사진 화소: ' + red);
  assert(!document.querySelector('.pm-export-host'), '스냅샷 정리');
  // 사진 제거(카드 도구 버튼 경로와 같은 함수)
  E.select({ block: k.colId, card: k.cardId });
  const b = await until(() => mount.querySelector(`[data-card="${k.cardId}"] [data-pact="remove"]`), '제거 버튼');
  mount.querySelector(`[data-card="${k.cardId}"] [data-pact="remove"]`).click();
  await until(() => !card.photo, '문서에서 제거');
  await until(async () => !(await S.getPhoto(k.pid)), '참조 없는 사진 삭제');
  return 'ok';
})();
