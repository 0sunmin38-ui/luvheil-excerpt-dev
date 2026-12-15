/* MO1 발췌기 · 허브 디자인 시스템 적용 — 스크립트 쪽 (2026-12-15)
   원래 코드는 그대로 두고, 화면에 붙은 것만 허브 부품으로 바꿔 끼운다. */
(function () {
  /* ① 지정 컬러: OS 색 고르기 창(<input type=color>) + HEX 칸 → 패스 메이커와 같은 "색 칸 + HubUI.colorPicker 팝오버"
        원래 입력은 숨겨 두고 값을 넣은 뒤 input 이벤트를 쏴서, 원래 fCol.oninput 이 평소처럼 돌게 한다(패독 paddock.js 와 같은 방식).
        프리셋은 패스 메이커와 같은 10색(캐릭터 7 + 팀 3) — 두 도구가 같은 색 목록을 쓴다 */
  const PRESETS = ['#2b4c8c', '#5fe0c0', '#ff6fae', '#a4461f', '#9b1c3a', '#8e9196', '#a98ce0', '#d92432', '#173f35', '#b9a98c'];
  const CHEVRON = '<svg class="hub-ctrig-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  let openPop = null;
  const close = () => { if (!openPop) return; const { wrap, pop } = openPop; pop.classList.remove('open'); wrap.querySelector('.hub-ctrig').setAttribute('aria-expanded', 'false'); const back = pop.querySelector('.cp-back'); if (back) back.click(); openPop = null; };

  function enhanceColor(form) {
    const native = form.querySelector('input[type=color][data-k=color]');
    if (!native || native.dataset.hub || !window.HubUI || !HubUI.colorPicker) return;
    native.dataset.hub = '1';
    const row = native.closest('.color'), hex = row.querySelector('[data-k=hex]');
    row.classList.add('hub-color');
    const wrap = document.createElement('div'); wrap.className = 'hub-cwrap';
    const trig = document.createElement('button'); trig.type = 'button'; trig.className = 'hub-ctrig';
    trig.setAttribute('aria-haspopup', 'dialog'); trig.setAttribute('aria-expanded', 'false');
    trig.innerHTML = `<span class="hub-ctrig-sw"></span><span class="hub-ctrig-val"></span>${CHEVRON}`;
    const pop = document.createElement('div'); pop.className = 'hub-cpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '지정 컬러 고르기');
    pop.addEventListener('click', e => e.stopPropagation());
    wrap.append(trig, pop); row.append(wrap);
    const paint = () => { const v = (native.value || '#888888').toUpperCase(); trig.querySelector('.hub-ctrig-sw').style.background = v; trig.querySelector('.hub-ctrig-val').textContent = v; trig.setAttribute('aria-label', `지정 컬러 ${v}`); };
    const set = c => { native.value = c.toLowerCase(); native.dispatchEvent(new Event('input', { bubbles: true })); paint(); };
    const cp = HubUI.colorPicker(pop, { value: native.value, presets: PRESETS, title: '프리셋', live: true, onInput: set, onPick: c => { set(c); setTimeout(close); } }); // 적용 버튼은 onPick 다음에 프리셋 화면으로 돌아간다 → 그 뒤에 닫아야 '뒤로'(되돌리기)가 눌리지 않는다
    trig.addEventListener('click', e => {
      e.stopPropagation();
      if (openPop && openPop.pop === pop) { close(); return; }
      close(); cp.setValue(native.value); pop.classList.add('open'); trig.setAttribute('aria-expanded', 'true'); openPop = { wrap, pop };
    });
    wrap._paint = paint; paint();
    void hex; // HEX 칸은 숨김(팝오버 2단계에 HEX 입력이 있다). 원래 코드가 값을 계속 써 넣으므로 지우지 않는다
  }
  /* 캐릭터 칩을 누르면 원래 코드가 이벤트 없이 값만 바꾼다 → 누를 때마다 색 칸을 다시 칠한다 */
  const repaint = () => document.querySelectorAll('.hub-cwrap').forEach(w => w._paint && w._paint());
  document.addEventListener('click', () => { close(); setTimeout(repaint); });
  document.addEventListener('input', () => setTimeout(repaint));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && openPop) { const t = openPop.wrap.querySelector('.hub-ctrig'); close(); t.focus(); } });

  const form = document.getElementById('form');
  if (form) {
    enhanceColor(form);
    new MutationObserver(() => enhanceColor(form)).observe(form, { childList: true, subtree: true }); // 템플릿을 바꾸면 편집 영역을 통째로 다시 그린다
  }

  /* ③ 안내: 빈 칸이면 당연한 문구는 숨긴다(ds parts .hub-note[data-quiet]) */
  /* 안내 문구(#note)는 화면에 두지 않는다 — 저장을 막는 이유는 저장을 누를 때 알림(.hub-toast)으로 뜬다(index.html save) */

  /* ② 알림: 성공·실패 점 색은 원래 toast() 안에서 data-tone 으로 붙인다(index.html) */
})();
