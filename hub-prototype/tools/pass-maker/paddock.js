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
    /* 고르면 닫는다(MO1 발췌기·메인과 같게). 적용 버튼은 onPick 다음에 프리셋 화면으로 돌아가므로 그 뒤에 닫는다 */
    const trig = document.getElementById(side + 'ColorTrigger');
    const pick = c => { set(c); setTimeout(() => { pop.classList.remove('open'); if (trig) trig.setAttribute('aria-expanded', 'false'); }); };
    const cp = HubUI.colorPicker(pop, { value: native.value, presets, title: '프리셋', live: true, onInput: set, onPick: pick });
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
   바뀌는 것: 회색 무대 위 흰 틀 + 3분할 격자, 틀 오른쪽 아래 떠 있는 아이콘 버튼(처음 상태로·바꾸기·삭제 — 마크업),
   슬라이더는 메인 sliderH 처럼 [라벨 값] ──●── 한 줄. */
(function () {
  ['left', 'right'].forEach(side => {
    const $ = id => document.getElementById(side + id);
    const controls = $('PhotoControls'), edit = $('PhotoEdit');
    if (!controls || !edit) return;
    const stage = document.createElement('div'); stage.className = 'pp-stage';
    edit.before(stage); stage.append(edit);
    const grid = document.createElement('i'); grid.className = 'pp-grid'; edit.append(grid);
    /* 사진 위 버튼 [↺][✎][🗑] 은 index.html 마크업(.stage-acts · hub-ibtn sm)에 있다 — 세 도구 공용.
       누를 때 틀의 끌기(pointerdown 캡처)가 먼저 가로채지 않게 막는다 */
    const acts = edit.querySelector('.stage-acts');
    if (acts) acts.addEventListener('pointerdown', e => e.stopPropagation());
    /* 슬라이더 줄: 메인 sliderH 처럼 라벨·값을 왼쪽에, 슬라이더를 오른쪽에 */
    const row = controls.querySelector('.photo-slider-row'), label = row.querySelector('label');
    row.classList.add('pp-slideh');
    label.firstChild.textContent = 'ZOOM ';
  });
})();
