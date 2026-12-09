/* 최종 검토 수정 회귀: (1) 세 테마 모든 [data-bind] 가 setPath 로 받아들여짐 (2) 다른 탭 저장 반영 · 다른 탭이 쓰는 사진은 안 지움 */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 3000) => { const t = Date.now(); while (!(await f())) { if (Date.now() - t > ms) throw new Error('FAIL(timeout): ' + m); await wait(30); } };
  const E = PM.editor, S = PM.store, D = PM.doc, mount = document.getElementById('pm-mount');
  await until(() => E.doc && mount.querySelector('.pm-sheet'), '시작');
  await S.clearAll(); await wait(50);
  // (1) 블록 종류 전부 넣고 세 테마에서 바인딩 확인
  for (const type of D.BLOCK_TYPES) if (!E.doc.blocks.some(b => b.type === type)) D.addBlock(E.doc, type);
  for (const b of E.doc.blocks) { if (b.type === 'list' && !b.items.length) b.items.push({ id: D.uid(), photo: null, title: '', by: '' }); if (b.type === 'banner') b.l3 = true; }
  for (const t of ['rider', 'mac', 'album']) {
    await E.switchTheme(t);
    const binds = [...mount.querySelectorAll('[data-bind]')].map(e => e.dataset.bind);
    assert(binds.length > 5, t + ' 바인딩 있음');
    const bad = binds.filter(bd => !D.setPath(structuredClone(E.doc), bd, bd.endsWith('.photo') ? 'p1' : 'x'));
    assert(!bad.length, t + ' 받아들이지 않는 바인딩: ' + bad.join(' '));
  }
  // 라이더 @제작자 입력이 문서에 남는지(실제 입력 경로)
  await E.switchTheme('rider');
  const col = E.doc.blocks.find(b => b.type === 'main'), card = col.cards[0];
  const el = mount.querySelector(`[data-bind="card:${col.id}:${card.id}.by"]`);
  assert(el, '라이더 카드 by 칸'); el.textContent = '@me'; el.dispatchEvent(new Event('input', { bubbles: true }));
  assert(card.by === '@me', '라이더 @제작자 저장');
  S.saveNow(E.doc);
  // (2) 다른 탭이 저장 → 이 탭 문서가 따라감
  const other = structuredClone(E.doc); other.profile.name = '다른 탭';
  const pid = await S.putPhoto({ src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', x: 0, y: 0, s: 1 });
  other.profile.photo = pid;
  const raw = JSON.stringify(other); localStorage.setItem(S.KEY, raw);
  window.dispatchEvent(new StorageEvent('storage', { key: S.KEY, newValue: raw, storageArea: localStorage }));
  await until(() => E.doc.profile.name === '다른 탭', '다른 탭 저장 반영');
  // 이 탭이 오래된 문서로 release 해도, 저장된 최신 문서가 쓰는 사진은 남김
  const stale = structuredClone(other); stale.profile.photo = null;
  await S.release(stale, [pid]);
  assert(await S.getPhoto(pid), '다른 탭이 쓰는 사진 보존');
  await S.clearAll();
  return 'ok';
})();
