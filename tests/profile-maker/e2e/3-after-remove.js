(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, m, ms = 4000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('FAIL(timeout): ' + m); await wait(30); } };
  const E = PM.editor, mount = document.getElementById('pm-mount');
  await until(() => E.doc && mount.querySelector('.pm-sheet'), '시작');
  const k = JSON.parse(sessionStorage.getItem('e2e')), card = E.doc.blocks.find(b => b.id === k.colId).cards.find(c => c.id === k.cardId);
  assert(!card.photo && card.title === '카드 제목' && E.doc.profile.name === 'E2E 이름', '제거 뒤 새로고침: 사진만 빠짐');
  assert(!mount.querySelector(`[data-card="${k.cardId}"] img`), '빈 칸으로 그림');
  return 'ok';
})();
