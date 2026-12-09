/* Run with: agent-browser --session <name> eval --stdin < tests/template-background-photo-modal-regression.js */
(() => {
  const prior = {
    themes: S.themes, activeId: S.activeThemeId, blocks: S.blocks,
    draft: S.ui.themeDraft, editingId: S.ui.editingThemeId, bulk: S.ui.bulk,
    saved: localStorage.getItem(KEY)
  };
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const src = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="red"/></svg>');
  const custom = JSON.parse(JSON.stringify(theme()));
  custom.id = 'quick-background-custom';
  delete custom.presetId;
  custom.bgMode = 'image';
  custom.bgImage = src;
  custom.bgSize = 110;
  const provided = JSON.parse(JSON.stringify(S.themes.find(presetOf)));
  provided.id = 'quick-background-preset';
  provided.bgMode = 'image';
  provided.bgImage = src;
  provided.bgSize = 110;
  const entry = () => document.querySelector('#canvas [data-background-edit]');
  const panel = () => document.querySelector('#modalRoot [role="dialog"]');
  const zoom = themeValue => {
    const preview = document.querySelector('#modalRoot .bg-image-preview');
    assert(preview, '기존 배경 이미지 편집기가 열리지 않았습니다');
    preview.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true }));
    assert(themeValue.bgSize > 110, '확대 조작이 모달에 반영되지 않았습니다');
  };
  try {
    S.themes = [...prior.themes, custom, provided];
    S.activeThemeId = custom.id;
    S.blocks = [{ id: 'quick-background-block', type: 'text', text: '본문', asBubble: true }];
    S.ui.themeDraft = null;
    S.ui.editingThemeId = null;
    S.ui.bulk = false;
    renderCanvas();

    assert(entry(), '사진이 보이는 캔버스에 퀵 수정 진입점이 없습니다');
    assert(!document.querySelector('.template-bg-photo-open'), '테마 편집 버튼이 남아 있습니다');
    assert(getComputedStyle(entry()).cursor === 'pointer', '사진 영역에 편집 가능한 커서가 없습니다');
    assert(getComputedStyle(entry()).transitionProperty === 'box-shadow'
      && getComputedStyle(entry(), '::after').transitionProperty === 'opacity',
      '호버 윤곽선과 안내 표시의 전환이 적용되지 않았습니다');
    document.querySelector('#canvas .blk').click();
    assert(!panel(), '본문 블록을 눌렀는데 배경 모달이 열렸습니다');

    entry().click();
    assert(panel()?.getAttribute('aria-label') === '배경 / 사진', '캔버스 사진 클릭으로 별도 모달이 열리지 않았습니다');
    const cancelDraft = S.ui.themeDraft;
    zoom(cancelDraft);
    document.querySelector('#modalRoot .modal-foot .btn-quiet').click();
    assert(custom.bgSize === 110 && custom.bgImage === src && localStorage.getItem(KEY) === prior.saved,
      '취소가 저장된 테마 또는 로컬 저장 값을 바꿨습니다');

    entry().focus();
    entry().dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    assert(panel()?.getAttribute('aria-label') === '배경 / 사진', '키보드 Space로 모달을 열지 못했습니다');
    document.querySelector('#modalRoot .modal-foot .btn-quiet').click();
    entry().focus();
    entry().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    assert(panel()?.getAttribute('aria-label') === '배경 / 사진', '키보드 Enter로 모달을 열지 못했습니다');
    const acceptedDraft = S.ui.themeDraft;
    zoom(acceptedDraft);
    const acceptedSize = acceptedDraft.bgSize;
    document.querySelector('#modalRoot .modal-foot .btn-primary').click();
    assert(S.themes.find(t => t.id === custom.id)?.bgSize === acceptedSize,
      '확인한 확대값이 사용자 테마에 저장되지 않았습니다');
    assert(JSON.parse(localStorage.getItem(KEY)).themes.find(t => t.id === custom.id).bgSize === acceptedSize,
      '새로고침용 저장 값에 퀵 수정 결과가 없습니다');
    assert(!captureCloneAt(document.querySelector('#canvas')).clone.querySelector('[data-background-edit]'),
      'PNG용 캔버스에 편집 타깃이 남았습니다');

    const storedName = S.themes.find(t => t.id === custom.id).name;
    S.ui.themeDraft = JSON.parse(JSON.stringify(S.themes.find(t => t.id === custom.id)));
    S.ui.themeDraft.name = '미저장 제목';
    S.ui.editingThemeId = custom.id;
    renderCanvas();
    entry().click();
    const nextDraft = S.ui.themeDraft;
    nextDraft.bgSize = Math.min(200, acceptedSize + 12);
    document.querySelector('#modalRoot .modal-foot .btn-primary').click();
    assert(S.themes.find(t => t.id === custom.id).name === storedName
      && S.ui.themeDraft.name === '미저장 제목',
      '퀵 수정이 다른 미저장 테마 필드를 저장하거나 지웠습니다');
    assert(S.themes.find(t => t.id === custom.id).bgSize === nextDraft.bgSize
      && S.ui.themeDraft.bgSize === nextDraft.bgSize,
      '열려 있는 테마 초안과 저장된 테마의 배경값이 어긋났습니다');
    syncThemeEditFormV2();
    const oldButton = document.querySelector('.theme-background-settings .theme-bg-source button');
    assert(oldButton?.textContent === '이미지 변경', '기존 배경 이미지 변경 버튼이 사라졌습니다');
    oldButton.click();
    assert(panel()?.getAttribute('aria-label') === '배경 이미지', '기존 배경 이미지 모달이 바뀌었습니다');
    closeModal();
    S.ui.themeDraft = null;
    S.ui.editingThemeId = null;

    S.activeThemeId = provided.id;
    renderCanvas();
    entry().click();
    assert(S.themes.length === prior.themes.length + 2, '확인 전에 제공 테마 사본이 생겼습니다');
    zoom(S.ui.themeDraft);
    document.querySelector('#modalRoot .modal-foot .btn-primary').click();
    assert(provided.bgSize === 110 && S.themes.length === prior.themes.length + 3,
      '제공 테마 원본을 바꾸거나 사본을 만들지 않았습니다');
    assert(S.activeThemeId !== provided.id && S.themes.find(t => t.id === S.activeThemeId)?.bgSize > 110,
      '확인 후 사본 테마가 적용되지 않았습니다');

    S.activeThemeId = custom.id;
    custom.bgMode = 'color'; renderCanvas();
    assert(!entry(), '색 배경에도 사진 편집 타깃이 생겼습니다');
    custom.bgMode = 'image'; S.ui.bulk = true; renderCanvas();
    assert(!entry(), '다중 선택 중에도 사진 편집 타깃이 생겼습니다');
    return '캔버스 클릭·키보드·취소·테마 저장·제공 테마 사본·PNG 제외를 확인했습니다';
  } finally {
    closeModal();
    S.themes = prior.themes;
    S.activeThemeId = prior.activeId;
    S.blocks = prior.blocks;
    S.ui.themeDraft = prior.draft;
    S.ui.editingThemeId = prior.editingId;
    S.ui.bulk = prior.bulk;
    if (prior.saved === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, prior.saved);
    renderCanvas();
  }
})()
