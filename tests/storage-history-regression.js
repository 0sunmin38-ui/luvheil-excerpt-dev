/* Run in an isolated browser context after page load. */
(() => {
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const original = snapOf(), saved = localStorage.getItem(KEY);
  const keys = new Set(Object.keys(localStorage));
  const history = [_undoS, _redoS, _histPrev, _histAt, _histGroup, storageBlocked];
  try {
    _undoS = []; _redoS = []; _histPrev = original; _histGroup = null;
    S.blocks = [{id:'a', type:'text', text:'시작'}];
    save();
    S.blocks[0].text = '입'; save('a');
    S.blocks[0].text = '입력'; save('a');
    S.blocks.push({id:'b', type:'text', text:'추가'}); save();
    histUndo();
    check(S.blocks.length === 1 && S.blocks[0].text === '입력', '별도 작업이 입력과 합쳐졌습니다');
    histUndo();
    check(S.blocks[0].text === '시작', '같은 블록의 연속 입력이 분리되었습니다');
    histRedo();
    check(JSON.parse(localStorage.getItem(KEY)).blocks[0].text === '입력', '다시 실행 저장 실패');
    const stack = [];
    const large = 'x'.repeat(HIST_UNITS / 2);
    for (let i = 0; i < 3; i++) pushHistory(stack, large);
    check(stack.length === 2, '이력 크기 제한 실패');
    const broken = JSON.stringify({blocks:[null, S.blocks[0]], themes:'bad'});
    localStorage.setItem(KEY, broken);
    const recovered = readSavedDocument();
    check(recovered.blocks.length === 1 && recovered.themes.length === 0, '부분 복원 실패');
    check(Object.keys(localStorage).some(k => !keys.has(k) && localStorage.getItem(k) === broken), '원본 보존 실패');
    return '저장, 복원, 연속 입력, 이력 제한 통과';
  } finally {
    histApply(original);
    [_undoS, _redoS, _histPrev, _histAt, _histGroup, storageBlocked] = history;
    for (const key of Object.keys(localStorage)) {
      if (!keys.has(key) && key.startsWith(KEY + '/recovery/')) localStorage.removeItem(key);
    }
    if (saved === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, saved);
    syncHistBtns();
  }
})()
