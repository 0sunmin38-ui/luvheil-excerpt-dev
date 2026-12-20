/* 사진 편집 창 — 채팅 발췌기(main) 의 캐릭터 이미지 창(openAvatarModal + cropField)을 옮긴 것. admin.js 다음에 부른다.
   Admin.openImageEditor(o) → Promise
     o = { title, ratio(너비/높이), maxW, maxH, src(원본 주소), crop(지난번 자른 자리), file(새로 고른 파일), removable }
     null                      취소
     { unchanged: true }       열어 보기만 하고 확인 (원본 · 위치 · 확대가 그대로)
     { removed: true }         🗑 로 사진을 비우고 확인 (removable 일 때만)
     { blob, crop, file }      확인 — blob = 틀 안을 그린 JPEG, crop = 원본에서 자른 자리(0~1),
                               file = 새로 고른 원본 파일 (원본을 바꾸지 않았으면 null)
     { raw: true, file }       브라우저가 이 사진을 못 읽어(HEIC 등) 자를 수 없을 때 확인 — 원본을 그대로 올리라는 뜻
   틀: 끌어서 이동 · 휠/트랙패드/두 손가락으로 확대 · Shift+끌기로 확대 · 3분할 격자 · 사진을 끌어다 놓기
   사진 위 버튼: ↺ 처음 상태로 · ✎ 사진 바꾸기 · 🗑 사진 비우기 / 아래: 확대 슬라이더 / 맨 아래: 취소 · 확인 */
(function () {
  'use strict';
  const { h } = window.Admin;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const MAX_ZOOM = 8;
  const SVG = {
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/></svg>',
  };
  const svgBtn = (kind, title, cls, onClick) => {
    const b = h('button', { type: 'button', class: 'photo-btn ' + cls, title, 'aria-label': title });
    b.innerHTML = SVG[kind];
    b.addEventListener('click', e => { e.stopPropagation(); onClick(); });
    return b;
  };

  /* 자르기 틀 [main cropField]. 사진은 틀을 꽉 채우는 배율이 최소, 그 8배까지. */
  function cropField(ratio) {
    const box = h('div', { class: 'crop', title: '끌기: 이동 · 휠 · 두 손가락 · Shift+끌기: 확대' });
    box.style.setProperty('--ar', String(ratio));
    const st = { scale: 1, x: 0, y: 0, natW: 0, natH: 0, base: 1, touched: false, drag: false, pid: null };
    let img = null, pending = null, failed = false;
    const changed = () => { if (box._onScale) box._onScale(st.base, st.scale); };
    const draw = () => { if (img) img.style.transform = `translate(${st.x}px,${st.y}px) scale(${st.scale})`; };
    const clampPos = () => {
      const fw = box.clientWidth, fh = box.clientHeight, w = st.natW * st.scale, hh = st.natH * st.scale;
      st.x = w <= fw ? (fw - w) / 2 : clamp(st.x, fw - w, 0);
      st.y = hh <= fh ? (fh - hh) / 2 : clamp(st.y, fh - hh, 0);
    };
    /* 원본에서 지금 틀이 보는 자리 (0~1) */
    const snapshot = () => {
      if (!st.natW || !box.clientWidth) return null;
      return { x: -st.x / (st.natW * st.scale), y: -st.y / (st.natH * st.scale),
        width: box.clientWidth / (st.natW * st.scale), height: box.clientHeight / (st.natH * st.scale) };
    };
    /* 처음 맞추기: 지난번 자른 자리가 있으면 그대로, 없으면 꽉 채워 가운데 */
    const refit = () => {
      if (!img || !st.natW) return;
      const fw = box.clientWidth, fh = box.clientHeight;
      if (!fw || !fh) { requestAnimationFrame(refit); return; }   // 아직 배치 전: 0 으로 잡으면 아무것도 안 보인다
      st.base = Math.max(fw / st.natW, fh / st.natH);
      st.scale = st.base;
      st.x = (fw - st.natW * st.scale) / 2;
      st.y = (fh - st.natH * st.scale) / 2;
      const c = pending; pending = null;
      if (c && [c.x, c.y, c.width, c.height].every(Number.isFinite) && c.width > 0) {
        st.scale = clamp(fw / (st.natW * c.width), st.base, st.base * MAX_ZOOM);
        st.x = -c.x * st.natW * st.scale;
        st.y = -c.y * st.natH * st.scale;
      }
      clampPos(); draw(); changed();
    };
    box._setSrc = (src, crop) => {
      pending = crop || null; st.natW = st.natH = 0; st.touched = false; failed = false;
      box.replaceChildren();
      box._src = src || '';
      box.classList.toggle('is-empty', !src);
      img = null;
      if (box._onState) box._onState();
      if (!src) {
        const e = h('div', { class: 'crop-empty' }); e.innerHTML = SVG.image; e.append(h('span', {}, '사진 고르기'));
        box.append(e); return;
      }
      const im = h('img', { alt: '', draggable: 'false' });
      img = im;
      im.addEventListener('load', () => {
        if (img !== im) return;
        st.natW = im.naturalWidth; st.natH = im.naturalHeight;
        im.style.width = st.natW + 'px'; im.style.height = st.natH + 'px';
        refit();
        if (box._onState) box._onState();
      });
      im.addEventListener('error', () => {
        if (img !== im) return;
        failed = true;
        box.replaceChildren(h('div', { class: 'crop-empty' }, '이 사진은 여기서 자를 수 없어요. 확인하면 그대로 올려요.'));
        if (box._onState) box._onState();
      });
      im.src = src;
      box.append(im, h('div', { class: 'crop-grid' }));
    };

    /* 확대: 틀 안의 한 점(cx, cy)을 그대로 둔 채 배율만 바꾼다 */
    const zoomAt = (next, cx, cy) => {
      const scale = clamp(next, st.base, st.base * MAX_ZOOM);
      if (!st.natW || !Number.isFinite(scale) || Math.abs(scale - st.scale) < 1e-6) return;
      const f = scale / st.scale;
      st.x = cx - (cx - st.x) * f;
      st.y = cy - (cy - st.y) * f;
      st.scale = scale; st.touched = true;
      clampPos(); draw(); changed();
    };
    const pointers = new Map();
    let pinch = null;
    const pair = () => [...pointers.values()].slice(0, 2);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    box.addEventListener('pointerdown', e => {
      if (!img || !st.natW) return;
      e.preventDefault();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { box.setPointerCapture(e.pointerId); } catch (_) { /* 없어도 된다 */ }
      const r = box.getBoundingClientRect();
      if (pointers.size >= 2) {   // 두 손가락: 벌리고 오므려 확대
        const [a, b] = pair();
        pinch = { d: Math.max(1, dist(a, b)), scale: st.scale, x: st.x, y: st.y, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top };
        st.drag = false;
      } else {
        Object.assign(st, { drag: true, pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: st.x, oy: st.y,
          zoomDrag: e.shiftKey, zoomStart: st.scale, zx: e.clientX - r.left, zy: e.clientY - r.top });
      }
      box.classList.add('grab');
    });
    box.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      e.preventDefault();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size >= 2) {
        const [a, b] = pair(), r = box.getBoundingClientRect();
        const next = clamp(pinch.scale * dist(a, b) / pinch.d, st.base, st.base * MAX_ZOOM), f = next / pinch.scale;
        st.x = (a.x + b.x) / 2 - r.left - (pinch.mx - pinch.x) * f;
        st.y = (a.y + b.y) / 2 - r.top - (pinch.my - pinch.y) * f;
        st.scale = next; st.touched = true;
        clampPos(); draw(); changed();
        return;
      }
      if (!st.drag || e.pointerId !== st.pid) return;
      if (st.zoomDrag) { zoomAt(st.zoomStart * Math.exp((st.sy - e.clientY) * 0.012), st.zx, st.zy); return; }
      st.touched = true;
      st.x = st.ox + e.clientX - st.sx; st.y = st.oy + e.clientY - st.sy;
      clampPos(); draw();
    });
    const end = e => {
      pointers.delete(e.pointerId);
      pinch = null;
      const rest = pointers.entries().next().value;
      if (rest) Object.assign(st, { drag: true, pid: rest[0], sx: rest[1].x, sy: rest[1].y, ox: st.x, oy: st.y, zoomDrag: false });
      else { st.drag = false; st.pid = null; box.classList.remove('grab'); }
    };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    box.addEventListener('wheel', e => {   // 트랙패드 두 손가락 · 핀치(ctrl+wheel) · 마우스 휠
      if (!st.natW) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? box.clientHeight : 1, r = box.getBoundingClientRect();
      zoomAt(st.scale * Math.exp(-e.deltaY * unit * 0.002), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });

    box._zoom = next => zoomAt(next, box.clientWidth / 2, box.clientHeight / 2);   // 슬라이더: 틀 가운데 기준
    box._reset = () => {   // 처음 상태로: 꽉 채우는 최소 배율 + 가운데
      if (!st.natW) return;
      st.scale = st.base; st.touched = true;
      st.x = (box.clientWidth - st.natW * st.scale) / 2; st.y = (box.clientHeight - st.natH * st.scale) / 2;
      clampPos(); draw(); changed();
    };
    box._state = st;
    box._snapshot = snapshot;
    box._failed = () => failed;
    box._img = () => img;
    return box;
  }

  /* 확대 슬라이더 [main cropZoomSlider · sliderH]: 값은 «꽉 채운 배율» 대비 % */
  function zoomSlider(crop) {
    const value = h('span', { class: 'slideh-value' }, '100%');
    const input = h('input', { class: 'rng', type: 'range', min: '1', max: String(MAX_ZOOM), step: 'any', value: '1', 'aria-label': '확대' });
    const row = h('div', { class: 'slideh' }, h('span', { class: 'lab' }, '확대'), input, value);
    let base = 1;
    const paint = v => { const t = Math.round(v / base * 100) + '%'; value.textContent = t; input.setAttribute('aria-valuetext', t); };
    input.addEventListener('input', () => { crop._zoom(Number(input.value)); paint(Number(input.value)); });
    crop._onScale = (min, cur) => { base = min; input.min = String(min); input.max = String(min * MAX_ZOOM); input.value = String(cur); paint(cur); };
    row._disable = off => { input.disabled = off; };
    return row;
  }

  function openImageEditor(o) {
    o = o || {};
    const ratio = o.ratio || 1;
    return new Promise(resolve => {
      const opener = document.activeElement;
      let file = o.file || null, url = null, removed = false;
      const crop = cropField(ratio);
      const zoom = zoomSlider(crop);
      const picker = h('input', { type: 'file', accept: 'image/*', hidden: true });
      const take = f => {
        if (!f || !/^image\//.test(f.type || 'image/')) return;
        if (url) URL.revokeObjectURL(url);
        file = f; url = URL.createObjectURL(f); removed = false;
        crop._setSrc(url, null);
      };
      picker.addEventListener('change', () => { const f = picker.files && picker.files[0]; picker.value = ''; take(f); });
      const pick = () => picker.click();

      const btnReset = svgBtn('reset', '처음 상태로', 'quiet', () => crop._reset());
      const btnEdit = svgBtn('edit', '사진 바꾸기', 'quiet', pick);
      const btnTrash = svgBtn('trash', '사진 비우기', 'danger', () => { removed = true; file = null; crop._setSrc('', null); });
      if (!o.removable) btnTrash.hidden = true;
      const actions = h('div', { class: 'photo-actions' }, btnReset, btnEdit, btnTrash);
      const stage = h('div', { class: 'crop-stage' }, crop, actions, picker);
      const cancel = h('button', { type: 'button', class: 'btn ghost', onclick: () => close(null) }, '취소');
      const ok = h('button', { type: 'button', class: 'btn pri', onclick: () => apply() }, '확인');
      crop._onState = () => {
        const has = !!crop._src, ready = has && !!crop._state.natW;
        actions.hidden = !has;
        btnReset.hidden = !ready;
        zoom._disable(!ready);
        crop.style.cursor = has ? '' : 'pointer';
        ok.disabled = has && !ready && !crop._failed();   // 읽는 중에는 확인을 막는다
      };
      // 빈 틀을 누르면 곧바로 사진 고르기 · 파일을 끌어다 놓으면 그 사진
      crop.addEventListener('click', () => { if (!crop._src) pick(); });
      stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('is-drop'); });
      stage.addEventListener('dragleave', () => stage.classList.remove('is-drop'));
      stage.addEventListener('drop', e => { e.preventDefault(); stage.classList.remove('is-drop'); take(e.dataTransfer.files && e.dataTransfer.files[0]); });

      const title = o.title || '사진';
      const panel = h('div', { class: 'modal-panel image-editor', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': title + ' 편집' },
        h('h2', { class: 'modal-title' }, title),
        o.hint ? h('p', { class: 'modal-sub' }, o.hint) : null,
        stage, zoom,
        h('div', { class: 'modal-foot' }, cancel, ok));
      const modal = h('div', { class: 'modal' }, panel);
      modal.addEventListener('pointerdown', e => { if (e.target === modal) close(null); });
      document.body.append(modal);

      if (file) take(file);
      else crop._setSrc(o.src || '', o.crop || null);

      function apply() {
        if (!crop._src) { close(removed ? { removed: true } : null); return; }
        if (crop._failed()) { close(file ? { raw: true, file } : { unchanged: true }); return; }
        const st = crop._state, img = crop._img();
        if (!st.natW || !img) return;
        if (!file && !st.touched) { close({ unchanged: true }); return; }
        const c = crop._snapshot();
        const sw = c.width * st.natW, sh = c.height * st.natH;
        // 잘라낸 원본 픽셀 그대로, 너비 maxW · 높이 maxH 까지만
        const R = Math.min(1, (o.maxW || Infinity) / sw, (o.maxH || Infinity) / sh);
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(sw * R)); cv.height = Math.max(1, Math.round(sh * R));
        const g = cv.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, c.x * st.natW, c.y * st.natH, sw, sh, 0, 0, cv.width, cv.height);
        ok.disabled = true;
        const crop4 = { x: +c.x.toFixed(5), y: +c.y.toFixed(5), width: +c.width.toFixed(5), height: +c.height.toFixed(5) };
        cv.toBlob(blob => close(blob ? { blob, crop: crop4, file } : null), 'image/jpeg', 0.9);
      }
      const key = e => {
        if (e.key === 'Escape') { e.preventDefault(); close(null); return; }
        if (e.key !== 'Tab') return;
        const f = [...panel.querySelectorAll('button,input:not([type=file])')].filter(x => !x.disabled && x.getClientRects().length);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      };
      document.addEventListener('keydown', key, true);
      const away = () => close(null);   // 다른 화면으로 가면 (뒤로 가기 등) 취소
      window.addEventListener('hashchange', away);
      let done = false;
      function close(v) {
        if (done) return;
        done = true;
        document.removeEventListener('keydown', key, true);
        window.removeEventListener('hashchange', away);
        modal.remove();
        // 파일을 올릴 때까지 쓰는 주소가 아니다: blob 은 이미 그렸고, 원본은 file 로 넘긴다
        if (url) setTimeout(() => URL.revokeObjectURL(url), 0);
        if (opener && opener.isConnected) opener.focus();
        resolve(v);
      }
      panel.focus();
    });
  }

  window.Admin.openImageEditor = openImageEditor;
})();
