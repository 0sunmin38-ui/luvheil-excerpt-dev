/* 패독 패스 · 허브 디자인 시스템 적용 (2026-12-09 반영 완료)
   허브 안 도구(hub-prototype/tools/pass-maker). 공용 토큰·색 고르기는 ../../ds 를 그대로 불러온다. */
/* 색 팝오버 안을 HubUI.colorPicker 로 바꿔 끼운다.
   패독의 원래 코드는 그대로 두고, 숨겨 둔 <input type=color> 에 값을 넣고 input 이벤트를 쏴서
   updateLeftColor/updateRightColor 가 평소처럼 돌게 한다. */
(function () {
  ['left', 'right'].forEach(side => {
    const pop = document.getElementById(side + 'ColorPopover');
    const native = document.getElementById(side + 'Color');
    if (!pop || !native || !window.HubUI || !HubUI.colorPicker) return;
    const presets = [...pop.querySelectorAll('.color-dot')].map(d => d.dataset.color);
    const set = c => { native.value = c.toLowerCase(); native.dispatchEvent(new Event('input', { bubbles: true })); };
    /* 팝오버 안 클릭이 문서까지 가면 "바깥 클릭" 으로 읽혀 닫힌다(다시 그린 노드는 문서에서 떨어져 있다) */
    pop.addEventListener('click', e => e.stopPropagation());
    const cp = HubUI.colorPicker(pop, { value: native.value, presets, title: '프리셋', live: true, onInput: set, onPick: set });
    pop.classList.add('has-cp');
    /* 2단계에서 적용하지 않고 닫으면 메인처럼 바뀐 것이 없게 되돌린다 */
    new MutationObserver(() => {
      if (pop.classList.contains('open')) { cp.setValue(native.value); return; }
      const back = pop.querySelector('.cp-back');
      if (back) back.click();
    }).observe(pop, { attributes: true, attributeFilter: ['class'] });
  });
})();

/* 사진 칸 — 메인 서비스 openAvatarModal / cropField 의 모양을 옮긴다.
   틀 규격(3:4)은 패스가 정하므로 비율 버튼은 없다. 끌기·두 손가락·휠 확대는 패독 원래 코드 그대로.
   바뀌는 것: 회색 무대 위 흰 틀 + 3분할 격자, 틀 오른쪽 아래 떠 있는 아이콘 버튼(되돌리기·바꾸기·지우기),
   슬라이더는 메인 sliderH 처럼 [라벨 값] ──●── 한 줄. */
(function () {
  const ICON = {
    reset: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M6.7 2.7v4h4"/></svg>',
    change: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    remove: '<svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>'
  };
  const btn = (cls, title, svg, on) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pp-ibtn ' + cls; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = svg; b.onclick = e => { e.stopPropagation(); on(); }; return b; };
  ['left', 'right'].forEach(side => {
    const $ = id => document.getElementById(side + id);
    const controls = $('PhotoControls'), edit = $('PhotoEdit'), reset = $('ResetPhoto'), change = $('ChangePhoto');
    if (!controls || !edit || !reset || !change) return;
    const stage = document.createElement('div'); stage.className = 'pp-stage';
    edit.before(stage); stage.append(edit);
    const grid = document.createElement('i'); grid.className = 'pp-grid'; edit.append(grid);
    const tools = document.createElement('div'); tools.className = 'pp-tools';
    tools.append(
      btn('', '처음 위치로', ICON.reset, () => reset.click()),
      btn('', '사진 바꾸기', ICON.change, () => change.click()),
      btn('danger', '사진 지우기', ICON.remove, () => {
        /* 패독에는 지우기가 없다 — 원래 상태 변수로 되돌리고 카드만 다시 그린다 */
        if (side === 'left') leftPhotoData = null; else rightPhotoData = null;
        $('PhotoInput').value = '';
        controls.classList.remove('visible');
        $('PhotoUpload').style.display = '';
        updateCards();
      }));
    /* 버튼은 틀 안 오른쪽 아래에 — 누를 때 틀의 끌기(pointerdown 캡처)가 먼저 가로채지 않게 막는다 */
    tools.addEventListener('pointerdown', e => e.stopPropagation());
    edit.append(tools);
    controls.querySelector('.photo-btn-row').style.display = 'none';
    /* 슬라이더 줄: 메인 sliderH 처럼 라벨·값을 왼쪽에, 슬라이더를 오른쪽에 */
    const row = controls.querySelector('.photo-slider-row'), label = row.querySelector('label');
    row.classList.add('pp-slideh');
    label.firstChild.textContent = 'ZOOM ';
  });
})();
