/* 사진 편집 창 (채팅 발췌기 이미지 편집 모달 · cropField 를 옮긴 것). admin.js 다음에 부른다.
   Admin.openImageEditor(src, { title }) → Promise:
     null          취소
     { blob }      적용 — 틀 안을 캔버스에 그려 만든 JPEG (긴 변 2000px 까지)
     { raw: true } 브라우저가 이 사진을 못 읽어(HEIC 등) 자를 수 없을 때 적용 — 원본을 그대로 올리라는 뜻
   머리: 취소 · 제목 · 적용 / 비율: 원본 · 1:1 · 4:5 · 3:4 · 16:9 / 틀: 끌어서 이동 · 휠로 확대 · 3분할 격자 / 확대 슬라이더 */
(function () {
  'use strict';
  const { h } = window.Admin;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const RATIOS = [['original', '원본'], ['1:1', '1:1'], ['4:5', '4:5'], ['3:4', '3:4'], ['16:9', '16:9']];
  const MAX_SIDE = 2000;   // check.py 의 MAX_SIDE 와 같다
  const MAX_ZOOM = 4;

  function openImageEditor(src, o) {
    o = o || {};
    return new Promise(resolve => {
      const opener = document.activeElement;
      const st = { natW: 0, natH: 0, base: 1, scale: 1, x: 0, y: 0, ratio: 'original', failed: false };
      const img = h('img', { alt: '', draggable: 'false' });
      const crop = h('div', { class: 'crop' }, img, h('div', { class: 'crop-grid' }));
      const msg = h('div', { class: 'crop-empty', hidden: true }, '이 사진은 여기서 자를 수 없어요. 적용하면 그대로 올려요.');
      const stage = h('div', { class: 'crop-stage' }, crop, msg);
      const zoomVal = h('span', { class: 'slideh-value mono' }, '100%');
      const zoom = h('input', { class: 'rng', type: 'range', min: '1', max: String(MAX_ZOOM), step: '0.01', value: '1', 'aria-label': '확대' });
      const zoomRow = h('div', { class: 'slideh' }, h('span', { class: 'lab' }, '확대'), zoom, zoomVal);
      const ratios = h('div', { class: 'crop-ratios', role: 'group', 'aria-label': '사진 비율' }, RATIOS.map(([r, label]) =>
        h('button', { type: 'button', class: r === st.ratio ? 'on' : null, 'aria-pressed': String(r === st.ratio), dataset: { ratio: r }, onclick: () => setRatio(r) }, label)));
      const cancel = h('button', { type: 'button', class: 'btn ghost sm ie-cancel', onclick: () => close(null) }, '취소');
      const ok = h('button', { type: 'button', class: 'btn pri sm ie-apply', disabled: true, onclick: () => apply() }, '적용');
      const panel = h('div', { class: 'modal-panel image-editor', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': (o.title || '사진') + ' 편집' },
        h('div', { class: 'ie-head' }, cancel, h('strong', { class: 'ie-title' }, (o.title || '사진') + ' 편집'), ok),
        ratios, stage, zoomRow);
      const modal = h('div', { class: 'modal' }, panel);
      modal.addEventListener('pointerdown', e => { if (e.target === modal) close(null); });
      document.body.append(modal);

      const ar = () => (st.ratio === 'original' ? (st.natW && st.natH ? st.natW / st.natH : 4 / 3) : (([a, b]) => a / b)(st.ratio.split(':').map(Number)));
      const draw = () => { img.style.transform = `translate(${st.x}px,${st.y}px) scale(${st.scale})`; };
      const clampPos = () => {
        const fw = crop.clientWidth, fh = crop.clientHeight, w = st.natW * st.scale, hh = st.natH * st.scale;
        st.x = w <= fw ? (fw - w) / 2 : clamp(st.x, fw - w, 0);
        st.y = hh <= fh ? (fh - hh) / 2 : clamp(st.y, fh - hh, 0);
      };
      const syncZoom = () => {
        zoom.value = String(st.scale / st.base);
        zoomVal.textContent = Math.round(st.scale / st.base * 100) + '%';
      };
      /* 틀 비율을 바꾸면 사진을 다시 꽉 차게(가운데) 맞춘다. 틀을 꽉 채우는 배율이 가장 작은 배율 */
      function refit() {
        if (!st.natW) return;
        const fw = crop.clientWidth, fh = crop.clientHeight;
        if (!fw || !fh) { requestAnimationFrame(refit); return; }
        st.base = Math.max(fw / st.natW, fh / st.natH);
        st.scale = st.base;
        st.x = (fw - st.natW * st.scale) / 2;
        st.y = (fh - st.natH * st.scale) / 2;
        draw(); syncZoom();
      }
      function setRatio(r) {
        st.ratio = r;
        [...ratios.children].forEach(b => { const on = b.dataset.ratio === r; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        crop.style.setProperty('--ar', String(ar()));
        requestAnimationFrame(refit);
      }
      /* 틀 안의 한 점(cx, cy)을 그대로 둔 채 배율만 바꾼다 */
      function zoomAt(next, cx, cy) {
        const scale = clamp(next, st.base, st.base * MAX_ZOOM);
        if (!st.natW || Math.abs(scale - st.scale) < 1e-6) return;
        const f = scale / st.scale;
        st.x = cx - (cx - st.x) * f;
        st.y = cy - (cy - st.y) * f;
        st.scale = scale;
        clampPos(); draw(); syncZoom();
      }
      zoom.addEventListener('input', () => zoomAt(st.base * Number(zoom.value), crop.clientWidth / 2, crop.clientHeight / 2));
      crop.addEventListener('wheel', e => {
        if (!st.natW) return;
        e.preventDefault();
        const r = crop.getBoundingClientRect();
        zoomAt(st.scale * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 16 : 1) * 0.002), e.clientX - r.left, e.clientY - r.top);
      }, { passive: false });
      let drag = null;
      crop.addEventListener('pointerdown', e => {
        if (!st.natW) return;
        e.preventDefault();
        try { crop.setPointerCapture(e.pointerId); } catch (_) { /* 없어도 된다 */ }
        drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: st.x, oy: st.y };
        crop.classList.add('grab');
      });
      crop.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        st.x = drag.ox + e.clientX - drag.sx;
        st.y = drag.oy + e.clientY - drag.sy;
        clampPos(); draw();
      });
      const end = () => { drag = null; crop.classList.remove('grab'); };
      crop.addEventListener('pointerup', end);
      crop.addEventListener('pointercancel', end);

      img.addEventListener('load', () => {
        st.natW = img.naturalWidth; st.natH = img.naturalHeight;
        img.style.width = st.natW + 'px'; img.style.height = st.natH + 'px';
        ok.disabled = false;
        setRatio(st.ratio);
      });
      img.addEventListener('error', () => {
        st.failed = true;
        crop.hidden = true; msg.hidden = false; zoom.disabled = true;
        [...ratios.children].forEach(b => { b.disabled = true; });
        ok.disabled = false;
      });
      crop.style.setProperty('--ar', String(4 / 3));
      img.src = src;

      function apply() {
        if (st.failed) { close({ raw: true }); return; }
        const fw = crop.clientWidth, fh = crop.clientHeight;
        const sw = fw / st.scale, sh = fh / st.scale, sx = -st.x / st.scale, sy = -st.y / st.scale;
        const R = Math.min(1, MAX_SIDE / Math.max(sw, sh));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(sw * R)); c.height = Math.max(1, Math.round(sh * R));
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
        ok.disabled = true;
        c.toBlob(blob => close(blob ? { blob } : null), 'image/jpeg', 0.9);
      }
      const key = e => {
        if (e.key === 'Escape') { e.preventDefault(); close(null); return; }
        if (e.key !== 'Tab') return;
        // 창 안에서만 돈다
        const f = [...panel.querySelectorAll('button,input')].filter(x => !x.disabled && x.getClientRects().length);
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
        if (opener && opener.isConnected) opener.focus();
        resolve(v);
      }
      panel.focus();   // 창으로 초점을 옮긴다 (Tab 이면 취소부터)
    });
  }

  window.Admin.openImageEditor = openImageEditor;
})();
