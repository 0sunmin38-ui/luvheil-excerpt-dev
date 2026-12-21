/* Run with: agent-browser --session <name> eval --stdin < tests/canvas-theme-image-quick-edit-regression.js */
(() => {
  const prior = {
    themes: S.themes, activeId: S.activeThemeId, blocks: S.blocks,
    draft: S.ui.themeDraft, editingId: S.ui.editingThemeId,
    saved: localStorage.getItem(KEY)
  };
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const src = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="red"/></svg>');
  const custom = JSON.parse(JSON.stringify(theme()));
  custom.id = 'canvas-image-quick-custom';
  delete custom.presetId;
  custom.bgMode = 'color';
  custom.frame = 'none';
  custom.header = 'none';
  custom.signShow = false;
  custom.decorImage = { src, position: 'top', size: '1/4', round: false,
    margin: { t: 0, r: 0, b: 0, l: 0 } };
  const image = () => document.querySelector('#canvas .theme-decor-image:not(.theme-decor-ghost)');
  const panel = () => document.querySelector('#modalRoot [role="dialog"]');
  const toggleRound = () => {
    const toggle = document.querySelector('#modalRoot .theme-decor-settings .tgl');
    assert(toggle, '기존 이미지 추가 편집 컨트롤이 모달에 없습니다');
    toggle.click();
  };
  try {
    S.themes = [...prior.themes, custom];
    S.activeThemeId = custom.id;
    S.ui.themeDraft = null;
    S.ui.editingThemeId = null;
    S.blocks = [{ id: 'canvas-image-quick-block', type: 'text', text: '본문', asBubble: true }];
    renderCanvas();
    const edit = () => image().querySelector('button[data-theme-image-edit]');
    assert(edit(), '이미지 편집 버튼이 없습니다');
    if (matchMedia('(any-pointer: coarse)').matches) {
      image().click();
      assert(!panel(), '터치 화면에서 이미지 전체가 눌립니다');
      assert(edit().getBoundingClientRect().width >= 43.9, '편집 터치 영역이 작습니다');
    }
    edit().click();
    assert(panel()?.getAttribute('aria-label') === '장식 이미지 수정', '사진 클릭으로 퀵 수정 모달이 열리지 않았습니다');
    assert(!panel().querySelector('.theme-decor-settings > .setting-title'), '모달에 중복된 이미지 추가 제목이 남았습니다');
    assert(getComputedStyle(panel().querySelector('.theme-decor-settings > .setting-group')).borderTopWidth === '0px',
      '모달의 구분선이 남았습니다');
    toggleRound();
    assert(S.ui.themeDraft.decorImage.round === true, '모달 조작이 임시 이미지에 반영되지 않았습니다');
    document.querySelector('#modalRoot .modal-foot .btn-quiet').click();
    assert(custom.decorImage.round === false && localStorage.getItem(KEY) === prior.saved,
      '취소가 테마 이미지 또는 로컬 저장 값을 바꿨습니다');

    edit().focus();
    edit().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    assert(panel()?.getAttribute('aria-label') === '장식 이미지 수정', '키보드로 사진 편집 모달을 열지 못했습니다');
    toggleRound();
    document.querySelector('#modalRoot .modal-foot .btn-primary').click();
    assert(S.themes.find(t => t.id === custom.id).decorImage.round === true,
      '확인한 이미지 설정이 테마에 저장되지 않았습니다');
    assert(JSON.parse(localStorage.getItem(KEY)).themes.find(t => t.id === custom.id).decorImage.round === true,
      '새로고침용 저장 값에 이미지 수정 결과가 없습니다');
    assert(!captureCloneAt(document.querySelector('#canvas')).clone.querySelector('[data-theme-image-edit]'),
      'PNG용 캔버스에 사진 편집 속성이 남았습니다');

    const preset = JSON.parse(JSON.stringify(PRESET_THEMES[0]));
    preset.id = 'canvas-image-quick-preset';
    preset.decorImage = { ...custom.decorImage, round: false };
    S.themes.push(preset);
    S.activeThemeId = preset.id;
    renderCanvas();
    edit().click();
    toggleRound();
    document.querySelector('#modalRoot .modal-foot .btn-primary').click();
    assert(preset.decorImage.round === false, '제공 테마 원본의 이미지를 변경했습니다');
    assert(S.activeThemeId !== preset.id && S.themes.find(t => t.id === S.activeThemeId)?.decorImage.round === true,
      '제공 테마의 이미지 수정 사본이 저장·적용되지 않았습니다');
    return '캔버스 테마 사진 클릭·키보드·취소·테마 저장·제공 테마 사본·PNG 제외를 확인했습니다';
  } finally {
    closeModal();
    S.themes = prior.themes;
    S.activeThemeId = prior.activeId;
    S.blocks = prior.blocks;
    S.ui.themeDraft = prior.draft;
    S.ui.editingThemeId = prior.editingId;
    if (prior.saved === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, prior.saved);
    renderCanvas();
  }
})()
