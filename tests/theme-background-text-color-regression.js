/* Run with: agent-browser --session <name> eval --stdin < tests/theme-background-text-color-regression.js */
(() => {
  const previous = {
    draft: S.ui.themeDraft,
    editingId: S.ui.editingThemeId,
    sections: S.ui.themeEditSections
  };
  const themeCopy = JSON.parse(JSON.stringify(theme()));
  const colors = { color: '#123456', image: '#234567', html: '#345678' };
  try {
    S.ui.themeDraft = themeCopy;
    S.ui.editingThemeId = themeCopy.id;
    S.ui.themeEditSections = { ...previous.sections, bg: true };
    for (const [mode, color] of Object.entries(colors)) {
      themeCopy.bgMode = mode;
      syncThemeEditFormV2();
      const settings = document.querySelector('.theme-background-settings');
      const fields = [...settings.querySelectorAll('.lab')].filter(label => label.textContent === '글자색');
      if (fields.length !== 1) throw new Error(mode + ': 글자색 조절이 하나 있어야 합니다');
      const input = fields[0].parentElement.querySelector('input');
      input.value = color;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      if (themeCopy.fg !== color.toUpperCase()) throw new Error(mode + ': 테마 글자색이 바뀌지 않았습니다');
      if (document.querySelector('#canvas').style.getPropertyValue('--cv-fg') !== color.toUpperCase())
        throw new Error(mode + ': 미리보기 글자색이 바뀌지 않았습니다');
    }
    return '색·이미지·HTML 배경에서 글자색을 조절하고 미리보기에 적용했습니다';
  } finally {
    S.ui.themeDraft = previous.draft;
    S.ui.editingThemeId = previous.editingId;
    S.ui.themeEditSections = previous.sections;
    syncThemeEditFormV2();
    renderCanvas();
  }
})()
