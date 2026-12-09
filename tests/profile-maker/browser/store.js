/* Run with: agent-browser --session pm open http://127.0.0.1:8766/tests/profile-maker/browser/store.html && agent-browser --session pm eval --stdin < tests/profile-maker/browser/store.js */
(async () => {
  const S = PM.store, D = PM.doc, M = PM.migrate;
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const oldDb = () => new Promise((res, rej) => { const r = indexedDB.open('motivo1', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const oldPut = async (k, v) => { const d = await oldDb(); await new Promise((res, rej) => { const t = d.transaction('photos', 'readwrite'); t.objectStore('photos').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); d.close(); };
  const resetOld = async () => { localStorage.removeItem('motivo1-profile-v1'); localStorage.removeItem('motivo1-team'); await new Promise(r => { const q = indexedDB.deleteDatabase('motivo1'); q.onsuccess = q.onerror = q.onblocked = r; }); };

  await resetOld(); await S.clearAll();
  assert(await S.loadOrMigrate() === null, '아무 저장 없으면 null');

  // 1) 문서에 사진 바이트가 들어가지 않음
  const big = 'data:image/png;base64,' + 'A'.repeat(2100000);
  const id = await S.putPhoto({ src: big, x: 0, y: 0, s: 1 });
  const doc = D.createDoc('rider', M.riderDefaultBlocks());
  doc.blocks[2].cards[0].photo = id;
  S.saveNow(doc);
  assert(localStorage.getItem(S.KEY).length < 20000, 'localStorage 문서가 작다');
  assert((await S.getPhoto(id)).src.length > 2000000, '사진은 IndexedDB 에');
  let threw = false; try { const bad = D.createDoc('rider', []); bad.profile.photo = 'data:x'; S.saveNow(bad); } catch (e) { threw = true; }
  assert(threw, 'data URL 을 문서에 쓰면 거부');

  // 2) 같은 사진을 다른 칸이 참조하면 지우지 않음
  doc.blocks[2].cards[1].photo = id; S.saveNow(doc);
  doc.blocks[2].cards[0].photo = null; S.saveNow(doc); await S.release(doc, [id]);
  assert(await S.getPhoto(id), '아직 참조 중이면 남음');
  doc.blocks[2].cards[1].photo = null; S.saveNow(doc); await S.release(doc, [id]);
  assert(!(await S.getPhoto(id)), '참조 없으면 지움');

  // 3) 저장 대기 중 clearAll → 옛 문서가 되살아나지 않음
  doc.profile.name = 'GHOST'; S.save(doc);
  await S.clearAll(); await wait(450);
  assert(localStorage.getItem(S.KEY) === null, '대기 저장이 초기화 뒤 쓰이지 않음');

  // 4) 옛 라이더 이전: 실패하면 새 키 없음, 다시 하면 성공, 옛 키는 남음
  localStorage.setItem('motivo1-profile-v1', JSON.stringify({ fixed: ['NICK', '@n', 'RAVEN', '9', '', '', '', '', '', '', ''], albums: [], hide: [] }));
  localStorage.setItem('motivo1-team', JSON.stringify(['ARDOR', '#c81e2c']));
  await oldPut('f0', { src: 'data:image/png;base64,QQ==', x: 3, y: 4, s: 1.2 });
  S.__test.failImport = true;
  threw = false; try { await S.loadOrMigrate(); } catch (e) { threw = true; }
  S.__test.failImport = false;
  assert(threw && localStorage.getItem(S.KEY) === null, '이전 실패 시 새 키 없음');
  const m = await S.loadOrMigrate();
  assert(m && m.profile.name === 'NICK' && m.profile.photo === 'old:f0', '이전 성공');
  assert((await S.getPhoto('old:f0')).x === 3, '옛 사진 복사');
  assert(S.load().profile.name === 'NICK', '새 키 저장');
  assert(localStorage.getItem('motivo1-profile-v1') && localStorage.getItem('motivo1-team'), '옛 키 남음');
  assert((await S.loadOrMigrate()).profile.name === 'NICK', '두 번째는 새 키에서');

  // 5) 미래 버전·깨진 저장은 덮어쓰지 않고 오류
  localStorage.setItem(S.KEY, '{"v":2}');
  threw = false; try { await S.loadOrMigrate(); } catch (e) { threw = e instanceof S.LoadError; }
  assert(threw && localStorage.getItem(S.KEY) === '{"v":2}', '미래 버전은 그대로 두고 LoadError');

  await S.clearAll(); await resetOld();
  return 'ok';
})();
