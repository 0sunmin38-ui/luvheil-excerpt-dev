/* =====================================================================
   HubUI.colorPicker — 메인 서비스(index.html) openColorPop 의 1·2단계를 옮긴 것
   HubUI.colorPicker(host, {
     value:'#D95740', presets:['#..',…], title:'프리셋',
     live:true,          // 사각·띠를 끄는 동안 onInput 으로 바로 미리 보여 준다(메인에는 없음)
     storageKey:'x',     // 주면 팔레트를 고칠 수 있다: + 로 색 더하기, × 로 빼기(묻고). localStorage 에 {user,hidden}
     confirmDelete(hex), // × 를 눌렀을 때 물어보기. true 면 뺀다 (기본 window.confirm)
     onInput(hex), onPick(hex)
   }) → { setValue(hex), palette(), picker() }
   host 안을 통째로 다시 그린다. 위치·열고 닫기는 host 를 가진 쪽이 맡는다.
   ===================================================================== */
(function () {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function hexToHsv(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''), n = m ? parseInt(m[1], 16) : 0;
    const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s: mx ? d / mx * 100 : 0, v: mx * 100 };
  }
  function hsvToHex(h, s, v) {
    s /= 100; v /= 100;
    const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
    const t = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + t.map(q => Math.round((q + m) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  const EYEDROPPER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 3a2.8 2.8 0 0 1 0 4l-1.5 1.5-3-3L16 4a2.8 2.8 0 0 1 3-1z"/><path d="M14.5 8.5 5 18v3h3l9.5-9.5"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const norm = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c.toUpperCase() : null;

  /* 고칠 수 있는 팔레트 [메인 userPalette · hiddenPalette · savePalette] */
  function store(key) {
    let user = [], hidden = [];
    try {
      const raw = JSON.parse(localStorage.getItem(key) || '{}');
      if (Array.isArray(raw)) user = raw;
      else { user = Array.isArray(raw.user) ? raw.user : []; hidden = Array.isArray(raw.hidden) ? raw.hidden : []; }
    } catch (e) { /* 깨진 값이면 빈 팔레트 */ }
    user = user.map(norm).filter(Boolean); hidden = hidden.map(norm).filter(Boolean);
    const save = () => { try { localStorage.setItem(key, JSON.stringify({ user, hidden })); } catch (e) { /* 저장 못 해도 이번 화면에선 쓴다 */ } };
    return {
      list: base => [...base.filter(c => !hidden.includes(c)), ...user.filter(c => !base.includes(c))],
      add(c, base) { if (base.includes(c)) hidden = hidden.filter(x => x !== c); else if (!user.includes(c)) user.push(c); save(); },
      remove(c, base) { if (base.includes(c)) hidden = [...new Set([...hidden, c])]; user = user.filter(x => x !== c); save(); },
    };
  }

  function colorPicker(host, o = {}) {
    let current = norm(o.value) || '#424448';
    const presets = (o.presets || []).map(norm).filter(Boolean);
    const pal = o.storageKey ? store(o.storageKey) : null;
    const ask = o.confirmDelete || (c => window.confirm(c + ' 색을 팔레트에서 뺄까요?'));
    const root = el('div', 'cp'); host.replaceChildren(root);

    /* 1단계: 프리셋 [메인 stage1] — 점 하나로 끝내고, 그 밖의 색만 2단계로 넘긴다.
       팔레트를 고칠 수 있으면 칸마다 × (빼기, 묻고) + 끝에 + (더하기) */
    function palette() {
      root.replaceChildren();
      root.append(el('span', 'cp-title', o.title || '프리셋'));
      const grid = el('div', 'cp-grid');
      (pal ? pal.list(presets) : presets).forEach(c => {
        const sw = el('button', 'cp-sw'); sw.type = 'button';
        sw.style.background = c; sw.title = c; sw.setAttribute('aria-label', c);
        sw.setAttribute('aria-pressed', String(c === current));
        sw.onclick = () => { current = c; grid.querySelectorAll('.cp-sw').forEach(x => x.setAttribute('aria-pressed', String(x === sw))); o.onPick && o.onPick(c); };
        if (!pal) { grid.append(sw); return; }
        const cell = el('div', 'cp-cell'), rm = el('button', 'cp-rm', '×');
        rm.type = 'button'; rm.title = c + ' 빼기'; rm.setAttribute('aria-label', c + ' 팔레트에서 빼기');
        rm.onclick = async e => { e.stopPropagation(); if (await ask(c)) { pal.remove(c, presets); palette(); } };
        cell.append(sw, rm); grid.append(cell);
      });
      if (pal) {
        const add = el('button', 'cp-sw cp-add', '+'); add.type = 'button';
        add.title = '팔레트에 색 더하기'; add.setAttribute('aria-label', '팔레트에 색 더하기');
        add.onclick = () => picker(true);
        grid.append(add);
      }
      const pick = el('button', 'cp-btn cp-pick', EYEDROPPER + '<span>직접 고르기</span>'); pick.type = 'button';
      pick.onclick = () => picker(false);
      root.append(grid, pick);
    }

    /* 2단계: HSV [메인 stage2] — 채도·명도 사각 + 색상 띠 + HEX + (스포이드) + 적용.
       addMode 면 적용 대신 "추가" — 팔레트에 넣고 1단계로 돌아간다 */
    function picker(addMode) {
      addMode = addMode === true;
      root.replaceChildren();
      const start = current, hsv = hexToHsv(current);
      const head = el('div', 'cp-head'), back = el('button', 'cp-back', BACK);
      back.type = 'button'; back.setAttribute('aria-label', '프리셋으로 돌아가기');
      back.onclick = () => { if (o.live && o.onInput) o.onInput(start); current = start; palette(); };
      head.append(back, el('span', '', addMode ? '팔레트에 더할 색' : '색상 선택'));
      const sv = el('div', 'cp-sv'), dot = el('i'); sv.append(dot);
      const hue = el('div', 'cp-hue'), hdot = el('i'); hue.append(hdot);
      const foot = el('div', 'cp-foot'), cur = el('div', 'cp-cur'), hex = el('input', 'cp-hex'), ok = el('button', 'cp-btn cp-apply', addMode ? '추가' : '적용');
      hex.setAttribute('aria-label', 'HEX 색상'); hex.maxLength = 7; hex.spellcheck = false; ok.type = 'button';
      foot.append(cur, hex);
      /* 스포이드: 브라우저가 EyeDropper 를 줄 때만 (크롬·엣지) */
      if (typeof window.EyeDropper === 'function') {
        const eye = el('button', 'cp-eye', EYEDROPPER); eye.type = 'button';
        eye.title = '화면에서 색 따기'; eye.setAttribute('aria-label', '화면에서 색 따기');
        eye.onclick = async () => {
          try { const r = await new window.EyeDropper().open(); const v = norm(r && r.sRGBHex); if (v) { Object.assign(hsv, hexToHsv(v)); paint(); } }
          catch (e) { /* 취소 */ }
        };
        foot.append(eye);
      }
      foot.append(ok);
      root.append(head, sv, hue, foot);

      const paint = (fromHex) => {
        const v = hsvToHex(hsv.h, hsv.s, hsv.v);
        if (!fromHex) hex.value = v;
        cur.style.background = v; hex.removeAttribute('aria-invalid'); ok.disabled = false;
        sv.style.background = `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,${hsvToHex(hsv.h, 100, 100)})`;
        dot.style.left = hsv.s + '%'; dot.style.top = (100 - hsv.v) + '%'; dot.style.background = v;
        hdot.style.left = (hsv.h / 360 * 100) + '%';
        if (o.live && o.onInput && !addMode) o.onInput(v);
      };
      const drag = (node, fn) => {
        const move = e => { const r = node.getBoundingClientRect(); fn(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)); paint(); };
        node.addEventListener('pointerdown', e => { e.preventDefault(); try { node.setPointerCapture(e.pointerId); } catch (_) { } node._on = true; move(e); });
        node.addEventListener('pointermove', e => { if (node._on) move(e); });
        const up = () => { node._on = false; };
        node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
      };
      drag(sv, (x, y) => { hsv.s = x * 100; hsv.v = (1 - y) * 100; });
      drag(hue, x => { hsv.h = x * 360; });
      /* HEX 칸: 적은 글자 그대로 쓴다 (HSV 를 거치면 반올림으로 한 끝이 바뀔 수 있다) */
      let typed = null;
      hex.oninput = () => {
        const v = norm(hex.value.startsWith('#') ? hex.value : '#' + hex.value);
        if (!v) { typed = null; hex.setAttribute('aria-invalid', 'true'); ok.disabled = true; return; }
        typed = v; Object.assign(hsv, hexToHsv(v)); paint(true);
      };
      sv.addEventListener('pointerdown', () => { typed = null; }); hue.addEventListener('pointerdown', () => { typed = null; });
      hex.onkeydown = e => { if (e.key === 'Enter' && !ok.disabled) ok.click(); };
      ok.onclick = () => {
        const v = typed || hsvToHex(hsv.h, hsv.s, hsv.v);
        if (addMode) { pal.add(v, presets); palette(); return; }
        current = v; o.onPick && o.onPick(current); palette();
      };
      paint();
    }

    palette();
    return { palette, picker, setValue(c) { const v = norm(c); if (v) { current = v; if (root.querySelector('.cp-grid')) palette(); } } };
  }

  window.HubUI = Object.assign(window.HubUI || {}, { colorPicker, hexToHsv, hsvToHex });
})();
