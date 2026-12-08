/* Run with: agent-browser --session <name> eval --stdin < tests/html-background-save-regression.js */
(async () => {
  const previous = {
    blocks: S.blocks,
    themes: S.themes,
    activeThemeId: S.activeThemeId,
    themeDraft: S.ui.themeDraft,
    editingThemeId: S.ui.editingThemeId
  };
  try {
    const custom = JSON.parse(JSON.stringify(theme()));
    custom.id = 'html-background-save-regression';
    custom.bgMode = 'html';
    custom.bgHtml = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Excerpt Template - Message</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { height: 100%; }
    body {
      display: flex;
      justify-content: center;
      align-items: stretch;
      padding: 24px;
      background:
        radial-gradient(ellipse at top left, rgba(125, 211, 252, 0.7) 0%, rgba(56, 189, 248, 0.4) 30%, transparent 60%),
        radial-gradient(ellipse at bottom right, rgba(252, 165, 165, 0.65) 0%, rgba(248, 113, 113, 0.45) 30%, transparent 60%),
        linear-gradient(135deg, #E0F2FE 0%, #FEF2F2 50%, #FEE2E2 100%);
    }
    .template-container {
      width: 100%;
      max-width: 540px;
      display: flex;
      flex-direction: column;
    }
    .device-frame {
      flex: 1;
      background: radial-gradient(ellipse at center, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.32) 60%, rgba(255,255,255,0.08) 100%);
      backdrop-filter: blur(25px);
      -webkit-backdrop-filter: blur(25px);
      border-radius: 32px;
      border: 1.5px solid rgba(255,255,255,0.6);
      box-shadow: 0 12px 36px rgba(91, 113, 137, 0.2), inset 0 1px 0 rgba(255,255,255,0.5);
      padding: 24px 32px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .new-message-badge {
      align-self: center;
      padding: 8px 20px;
      background: rgba(107, 114, 128, 0.12);
      border-radius: 20px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 500;
      color: #374151;
    }
    .content-area { flex: 1; }
    .input-area { display: flex; align-items: center; gap: 12px; }
    .input-field {
      flex: 1;
      height: 44px;
      background: rgba(255, 255, 255, 0.85);
      border-radius: 22px;
      border: none;
      padding: 0 20px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 16px;
      color: #1F2937;
      outline: none;
    }
    .input-field::placeholder { color: #9CA3AF; }
    .send-button {
      width: 40px;
      height: 40px;
      background: #3B82F6;
      border-radius: 50%;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .send-button svg { width: 18px; height: 18px; stroke: white; stroke-width: 2; fill: none; }
    @media (max-width: 600px) {
      .device-frame { padding: 20px 24px; border-radius: 24px; }
    }
  </style>
</head>
<body>
  <div class="template-container">
    <div class="device-frame">
      <div class="new-message-badge">New message</div>
      <div class="content-area"></div>
      <div class="input-area">
        <input type="text" class="input-field" placeholder="Message...">
        <button class="send-button">
          <svg viewBox="0 0 24 24">
            <path d="M5 12h14M19 12l-6-6M19 12l-6 6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  </div>
</body>
</html>`;
    custom.canvas = { ...custom.canvas, mode: 'ratio', ratio: '9:16' };
    S.themes = [...S.themes, custom];
    S.activeThemeId = custom.id;
    S.ui.themeDraft = null;
    S.ui.editingThemeId = null;
    S.blocks = [{ id: 'html-background-save-text', type: 'text', text: '저장 테스트' }];
    renderCanvas();

    // HTML 배경이 아직 생성 중인 상태에서 바로 PNG 저장을 눌러도 성공해야 한다.
    await buildPNG();
    const notice = document.querySelector('#toast')?.textContent || '';
    if (!notice.includes('다운로드를 요청했습니다') && !notice.includes('이미지가 완성됐습니다'))
      throw new Error('HTML 배경의 PNG 저장이 완료되지 않았습니다: ' + notice);
    return 'HTML 배경의 첫 PNG 저장을 통과했습니다';
  } finally {
    S.blocks = previous.blocks;
    S.themes = previous.themes;
    S.activeThemeId = previous.activeThemeId;
    S.ui.themeDraft = previous.themeDraft;
    S.ui.editingThemeId = previous.editingThemeId;
    renderCanvas();
  }
})()
