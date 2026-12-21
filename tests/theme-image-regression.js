/* Run with: agent-browser --session <name> eval --stdin < tests/theme-image-regression.js */
(async () => {
  const prior = {
    blocks: S.blocks, draft: S.ui.themeDraft, editingId: S.ui.editingThemeId,
    signatures: S.signatures, activeSignId: S.activeSignId,
    sections: S.ui.themeEditSections
  };
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const image = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="red"/></svg>');
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const results = [];
  try {
    S.signatures = [{ id: 'regression-sign', charName: '이름', maker: '작가' }];
    S.activeSignId = 'regression-sign';
    S.blocks = Array.from({ length: 30 }, (_, i) => ({ id: 'regression-' + i,
      type: 'text', text: '말풍선 꼬리와 본문 여백 ' + i, asBubble: true }));
    const t = JSON.parse(JSON.stringify(theme()));
    S.ui.themeDraft = t; S.ui.editingThemeId = t.id;
    t.header = 'kakao'; t.frame = 'none'; t.bubbleStyle = 'bubble';
    t.bubblePreset = 'imessage'; t.signShow = true; t.signEdge = 28;
    t.canvas = { ...t.canvas, mode: 'ratio', ratio: '3:4' };
    for (const position of ['top', 'bottom', 'left', 'right']) {
      t.decorImage = { src: image, position, ratio: '4:3',
        margin: { t: 8, r: 8, b: 8, l: 8 }, round: true };
      renderCanvas();
      const cv = document.querySelector('#canvas');
      const pageCount = Math.round(cv.offsetHeight / pageBox().h);
      const images = [...cv.querySelectorAll('.theme-decor-image')];
      const bubble = cv.querySelector('.bub');
      assert(pageCount > 1 && images.length === pageCount,
        position + ': 장마다 이미지가 하나씩 있어야 합니다');
      assert(cv.querySelector('.bub-tail'), position + ': 말풍선 꼬리가 사라졌습니다');
      assert(!overlaps(images[0].getBoundingClientRect(), bubble.getBoundingClientRect()),
        position + ': 이미지가 말풍선을 덮었습니다');
      assert(getComputedStyle(cv).getPropertyValue('--sign-edge').trim() === '28px',
        '서명 하단 여백이 반영되지 않았습니다');
      results.push(position + ': ' + pageCount + '장');
    }
    t.header = 'none'; t.signShow = false;
    t.decorImage = { src: image, position: 'left', size: '1/4',
      margin: { t: 0, r: 0, b: 0, l: 0 }, round: true };
    const roomW = () => canvasW() - framePad().l - framePad().r;
    for (const side of ['left', 'right']) {
      t.decorImage.position = side; renderCanvas();
      const exactSide = document.querySelector('#canvas .theme-decor-image');
      assert(Math.abs(exactSide.offsetWidth - Math.round(roomW() / 4)) <= 1,
        side + ': 이미지 폭이 캔버스 폭의 1/4이 아닙니다');
      assert(exactSide.offsetTop === 0 && Math.abs(exactSide.offsetHeight - pageBox().h) <= 1,
        side + ': 이미지가 캔버스 세로를 채우지 못했습니다');
      assert(!overlaps(exactSide.getBoundingClientRect(), document.querySelector('#canvas .bub').getBoundingClientRect()),
        side + ': 이미지가 말풍선을 덮었습니다');
    }
    t.decorImage.position = 'top'; t.decorImage.size = '1/3';
    t.decorImage.margin = { t: 0, r: 12, b: 0, l: 12 }; renderCanvas();
    const exactTop = document.querySelector('#canvas .theme-decor-image');
    assert(exactTop.offsetLeft === 12 && Math.abs(exactTop.offsetWidth - (roomW() - 24)) <= 1
      && Math.abs(exactTop.offsetHeight - Math.round(pageBox().h / 3)) <= 1,
      '상단 이미지가 좌우 채움 − 여백, 높이 1/3이 아닙니다');
    const savedRatio = t.canvas.ratio, failed = [];
    for (const ratio of Object.keys(RATIOS)) {
      t.canvas.ratio = ratio;
      for (const position of ['top', 'bottom', 'left', 'right']) for (const [size] of DECOR_SIZES)
        if (themeDecorImageLayoutIssue(t, { src: image, position, size, margin: { t: 0, r: 0, b: 0, l: 0 } }))
          failed.push(ratio + ' ' + position + ' ' + size);
    }
    t.canvas.ratio = savedRatio;
    assert(!failed.length, '들어가지 않는 크기가 있습니다: ' + failed.join(', '));
    t.decorImage = { src: image, position: 'left', ratio: '6:19',
      margin: { t: 0, r: 0, b: 0, l: 0 }, round: true };
    renderCanvas();
    syncThemeEditFormV2();
    const decorSettings = document.querySelector('.theme-decor-settings');
    assert(decorSettings.querySelectorAll('.theme-decor-image-actions button[aria-label]').length === 3,
      '이미지 미리보기의 처음 상태로·바꾸기·삭제 SVG 버튼이 없습니다');
    assert(DECOR_SIZES.some(([key]) => key === t.decorImage.size) && !('ratio' in t.decorImage),
      '예전 비율이 가장 가까운 크기로 옮겨지지 않았습니다');
    const sizeButtons = [...decorSettings.querySelectorAll('.crop-ratios button')];
    assert(sizeButtons.map(button => button.textContent).join(',') === '1/4,1/3,1/2',
      '이미지 크기 선택지가 1/4·1/3·1/2이 아닙니다');
    t.decorImage.size = 'original'; t.decorImage.naturalRatio = 4 / 3;
    syncThemeEditFormV2();
    assert(DECOR_SIZES.some(([key]) => key === t.decorImage.size),
      '원본으로 저장된 값이 크기로 옮겨지지 않았습니다');
    const sizeButtonsAfter = [...document.querySelectorAll('.theme-decor-settings .crop-ratios button')];
    sizeButtonsAfter[0].click();
    assert(t.decorImage.size === '1/4' && sizeButtonsAfter[0].getAttribute('aria-pressed') === 'true',
      '크기 버튼이 적용되지 않았습니다');
    t.decorImage.size = '1/2'; t.decorImage.margin = { t: 0, r: 80, b: 0, l: 80 };
    syncThemeEditFormV2();
    await new Promise(resolve => requestAnimationFrame(resolve));
    const ratioNotice = document.querySelector('.theme-decor-settings [role="alert"]');
    assert(!ratioNotice.hidden && ratioNotice.textContent.includes('본문 공간'),
      '본문 공간이 부족한 크기 안내가 보이지 않습니다');
    saveThemeEditV2();
    assert(S.ui.themeDraft === t, '본문 공간이 부족한 이미지 설정이 저장되었습니다');
    results.push('장식 이미지 크기·안내·저장 차단');
    t.decorImage.position = 'left';
    t.decorImage.src = 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="red"/></svg>');
    t.decorImage.margin = { t: 0, r: 0, b: 0, l: 0 };
    renderCanvas();
    const flushCanvas = document.querySelector('#canvas');
    const flushImage = flushCanvas.querySelector('.theme-decor-image');
    assert(flushImage.offsetLeft === 0 && flushImage.offsetTop === 0
      && Math.abs(flushImage.offsetHeight - pageBox().h) <= 1,
    '여백 0인 좌측 장식 이미지가 캔버스 상하좌측에 닿지 않습니다');
    assert(flushCanvas.querySelector('.blk').offsetLeft >= flushImage.offsetWidth,
      '좌측 장식 이미지가 본문을 덮었습니다');
    t.signShow = true; renderCanvas();
    assert(Math.abs(flushCanvas.querySelector('.theme-decor-image').offsetHeight - pageBox().h) <= 1,
      '서명이 들어오면 좌측 이미지 아래에 빈 공간이 생깁니다');
    t.signShow = false;
    t.decorImage.position = 'top'; t.decorImage.size = '1/2';
    renderCanvas();
    const fullWidthImage = flushCanvas.querySelector('.theme-decor-image');
    assert(fullWidthImage.offsetLeft === 0 && fullWidthImage.offsetWidth === flushCanvas.offsetWidth,
      '상단 이미지의 좌우가 비어 있습니다');
    t.decorImage.position = 'bottom'; renderCanvas();
    const bottomImage = flushCanvas.querySelector('.theme-decor-image');
    assert(bottomImage.offsetLeft === 0 && bottomImage.offsetWidth === flushCanvas.offsetWidth
      && Math.abs(bottomImage.offsetTop + bottomImage.offsetHeight - pageBox().h) <= 1,
      '하단 이미지의 좌우 또는 아래쪽이 비어 있습니다');
    t.signShow = true; renderCanvas();
    const signedBottom = flushCanvas.querySelector('.theme-decor-image');
    assert(Math.abs(signedBottom.offsetTop + signedBottom.offsetHeight - pageBox().h) <= 1,
      '서명이 하단 이미지를 이동시켰습니다');
    for (const sign of flushCanvas.querySelectorAll('.canvas-signature,.foot-ghost')) {
      assert([...flushCanvas.querySelectorAll('.theme-decor-image')].every(img =>
        !overlaps(img.getBoundingClientRect(), sign.getBoundingClientRect())), '서명과 하단 이미지가 겹칩니다');
    }
    t.decorImage.position = 'right'; t.decorImage.size = '1/3'; t.signShow = true;
    renderCanvas();
    const rightImage = flushCanvas.querySelector('.theme-decor-image');
    assert(rightImage.offsetTop === 0 && rightImage.offsetLeft + rightImage.offsetWidth === flushCanvas.offsetWidth
      && Math.abs(rightImage.offsetHeight - pageBox().h) <= 1,
      '우측 이미지의 상하 또는 오른쪽이 비어 있습니다');
    t.header = 'kakao'; t.signShow = true;
    t.decorImage.position = 'left'; t.decorImage.size = '1/4';
    t.decorImage.src = image;
    t.decorImage.margin = { t: 8, r: 8, b: 8, l: 8 };
    renderCanvas();
    results.push('좌측 여백 0 전체 높이');
    const exportCanvas = document.querySelector('#canvas');
    exportCanvas.querySelectorAll('.theme-decor-ghost').forEach(node => node.remove());
    const snapshot = captureClone(exportCanvas);
    try {
      assert(snapshot.clone.querySelectorAll('.theme-decor-image').length === 1,
        '저장용 복제본에 장식 이미지가 없거나 여러 장 남았습니다');
      assert(snapshot.clone.querySelector('.bub-tail'), '저장용 복제본에서 꼬리가 사라졌습니다');
    } finally { snapshot.host.remove(); }
    results.push('저장용 복제본');
    t.decorImage.position = 'left';
    renderCanvas();
    const cv = document.querySelector('#canvas');
    const left = selector => Math.round(cv.querySelector(selector).getBoundingClientRect().left - cv.getBoundingClientRect().left);
    const before = [left('.blk'), left('.theme-decor-image'), left('.canvas-signature')];
    const signBox = cv.querySelector('.canvas-signature').getBoundingClientRect();
    const canvasBox = cv.getBoundingClientRect();
    assert(signBox.left > canvasBox.left && signBox.right < canvasBox.right,
      '서명이 캔버스 좌우 여백 없이 가장자리에 붙었습니다');
    t.canvas.ml = (t.canvas.ml || 0) + 20;
    renderCanvas();
    const after = [left('.blk'), left('.theme-decor-image'), left('.canvas-signature')];
    assert(after[0] > before[0] && after[1] === before[1] && after[2] === before[2],
      '본문 여백이 이미지나 서명을 움직였습니다');
    t.canvas.mode = 'fit'; renderCanvas();
    t.decorImage.position = 'bottom'; renderCanvas();
    const fitImage = cv.querySelector('.theme-decor-image').getBoundingClientRect();
    const fitFooter = cv.querySelector('.canvas-signature').getBoundingClientRect();
    assert(fitFooter.bottom <= fitImage.top + 1 && Math.abs(fitImage.bottom + t.decorImage.margin.b * cv.getBoundingClientRect().width / cv.offsetWidth - cv.getBoundingClientRect().bottom) <= 1,
      '내용 맞춤에서 하단 이미지와 서명 순서가 잘못되었습니다');
    t.decorImage.position = 'left'; renderCanvas();
    const fitSign = cv.querySelector('.canvas-signature').getBoundingClientRect();
    const fitCanvas = cv.getBoundingClientRect();
    assert(fitSign.left > fitCanvas.left && fitSign.right < fitCanvas.right,
      '내용 맞춤에서 서명이 캔버스 가장자리에 붙었습니다');
    const fullBlocks = S.blocks;
    S.blocks = []; renderCanvas();
    const emptyCanvas = cv.getBoundingClientRect();
    const emptyImage = cv.querySelector('.theme-decor-image').getBoundingClientRect();
    assert(emptyImage.bottom <= emptyCanvas.bottom + 1,
      '본문이 없을 때 옆 장식 이미지가 캔버스 아래에서 잘립니다');
    S.blocks = fullBlocks;
    t.canvas.mode = 'ratio'; renderCanvas();
    results.push('본문·이미지·서명 여백 분리');
    t.signSideL = 12; t.signSideR = 30;
    renderCanvas();
    const signRect = cv.querySelector('.canvas-signature').getBoundingClientRect();
    const outerRect = cv.getBoundingClientRect();
    const zoom = outerRect.width / cv.offsetWidth;
    assert(Math.abs((signRect.left - outerRect.left) / zoom - imageReserve('l') - 12) <= 1
      && Math.abs((outerRect.right - signRect.right) / zoom - 12) <= 1,
    '기존 서명 측면 여백을 같은 값으로 읽지 못했습니다');
    t.signSide = 24; renderCanvas();
    const pairedSign = cv.querySelector('.canvas-signature').getBoundingClientRect();
    assert(Math.abs((pairedSign.left - outerRect.left) / zoom - imageReserve('l') - 24) <= 1
      && Math.abs((outerRect.right - pairedSign.right) / zoom - 24) <= 1,
    '서명 측면 여백이 좌우에 같은 값으로 적용되지 않습니다');
    results.push('서명 좌우 여백');

    t.header = 'paper'; t.decorImage.position = 'top';
    renderCanvas();
    const header = cv.querySelector('.cv-head'), decor = cv.querySelector('.theme-decor-image');
    assert(header.classList.contains('head-pin') && header.offsetTop + header.offsetHeight <= decor.offsetTop,
      '종이 제목보다 이미지가 앞에 배치되었습니다');
    results.push('제목 장식 우선순위');

    for (const mode of ['color', 'image', 'html']) {
      t.bgMode = mode; syncThemeEditFormV2();
      const form = document.querySelector('.theme-background-settings');
      assert(!!form.querySelector('[aria-label="배경색 방식"]') === (mode === 'color'), mode + ': 색 컨트롤');
      assert(!!form.querySelector('.theme-bg-source button') === (mode === 'image'), mode + ': 이미지 선택');
      assert(!!form.querySelector('#themeBgHtml') === (mode === 'html'), mode + ': HTML 입력');
    }
    results.push('배경 세 탭');
    const imageSettings = document.querySelector('.theme-decor-settings');
    const link = imageSettings.querySelector('.setting-head button');
    const margins = [...imageSettings.querySelectorAll('.setting-grid .steph')];
    const topInput = margins.find(row => row.querySelector('.lab')?.textContent === '위').querySelector('input');
    const bottomInput = margins.find(row => row.querySelector('.lab')?.textContent === '아래').querySelector('input');
    topInput.value = '12'; topInput.dispatchEvent(new Event('change', { bubbles: true }));
    assert(t.decorImage.margin.t === 12 && t.decorImage.margin.b === 12 && bottomInput.value === '12',
      '이미지 여백 상하 연결이 작동하지 않습니다');
    link.click();
    topInput.value = '20'; topInput.dispatchEvent(new Event('change', { bubbles: true }));
    assert(t.decorImage.margin.t === 20 && t.decorImage.margin.b === 12,
      '이미지 여백 연결을 끈 뒤에도 값이 함께 바뀝니다');
    assert(!imageSettings.textContent.includes('장식 이미지와 서명은 각각의 여백을 사용합니다.'),
      '이미지 여백 아래 주석이 남아 있습니다');
    results.push('이미지 여백 연결과 주석 제거');

    t.header = 'none';
    syncThemeEditFormV2();
    const signatureSettings = document.querySelector('.signature-settings');
    const signMargin = [...signatureSettings.querySelectorAll('.setting-group')]
      .find(group => group.querySelector('.setting-title')?.textContent === '서명 여백');
    assert(signMargin && !signMargin.querySelector('.setting-head button'),
      '서명 여백이 한 그룹으로 정리되지 않았습니다');
    const signInputs = [...signMargin.querySelectorAll('.steph')];
    assert(signMargin.querySelector('.setting-grid')?.children.length === 2,
      '서명 여백의 측면과 하단이 2열로 배치되지 않았습니다');
    assert(signInputs.map(row => row.querySelector('.lab')?.textContent).join(',') === '측면,하단',
      '서명 여백 조절은 측면과 하단 두 개여야 합니다');
    const signSide = signInputs[0].querySelector('input');
    signSide.value = '32'; signSide.dispatchEvent(new Event('change', { bubbles: true }));
    assert(t.signSide === 32 && signatureSideL() === signatureSideR(),
      '서명 측면 여백이 양쪽에 함께 적용되지 않습니다');
    results.push('서명 여백 간소화');

    S.ui.themeEditSections = { frame: false, canvas: false, bg: false,
      bubble: false, text: true, sign: false };
    syncThemeEditFormV2();
    const format = [...document.querySelectorAll('#themeEditContent .section')]
      .find(section => section.querySelector('h3')?.textContent === '서식').querySelector('.section-body');
    const titles = [...format.children].map(node => node.querySelector('.setting-title,.lab')?.textContent);
    assert(titles[0] === '단 구성' && titles[1] === '본문 여백'
      && Number.parseFloat(getComputedStyle(format).gap) >= 20,
    '서식의 단 구성과 본문 여백 사이 위계 또는 간격이 맞지 않습니다');
    assert(!format.children[0].querySelector('.field > .lab')
      && format.children[0].querySelector('.seg[aria-label="단 구성"]'),
    '단 구성 아래의 중복된 단 수 라벨이 남아 있습니다');
    assert(document.querySelector('#desktopInsertTabs [data-kind="image"]')
      && document.querySelector('#actionMenu [data-action="image"]'),
    '본문 이미지 추가 경로가 사라졌습니다');
    results.push('서식 간격과 본문 이미지 추가');

    const crop = cropField(image, '4:3');
    crop.style.width = '300px'; document.body.appendChild(crop);
    try {
      await new Promise(resolve => setTimeout(resolve, 80));
      const start = crop._state.scale, rect = crop.getBoundingClientRect();
      const pointer = (type, id, x, y) => crop.dispatchEvent(new PointerEvent(type, {
        pointerId: id, pointerType: 'touch', clientX: rect.left + x,
        clientY: rect.top + y, bubbles: true
      }));
      pointer('pointerdown', 1, 100, 100); pointer('pointerdown', 2, 200, 100);
      pointer('pointermove', 2, 280, 100);
      assert(crop._state.scale > start && crop._state.touched, '두 손가락 확대가 작동하지 않습니다');
      pointer('pointerup', 2, 280, 100); pointer('pointerup', 1, 100, 100);
    } finally { crop.remove(); }
    results.push('두 손가락 확대');
    return results;
  } finally {
    S.blocks = prior.blocks; S.ui.themeDraft = prior.draft;
    S.ui.editingThemeId = prior.editingId; S.signatures = prior.signatures;
    S.activeSignId = prior.activeSignId; S.ui.themeEditSections = prior.sections;
    renderCanvas();
  }
})();
