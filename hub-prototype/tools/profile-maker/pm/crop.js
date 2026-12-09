/* 사진 맞추기 창: 끌기 · 두 손가락 · 휠 · 막대로 확대/이동. 닫으면 {x,y,s} 저장. PM.crop */
(function () {
  'use strict';
  const PM = window.PM;
  const ICON = {
    reset: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M6.7 2.7v4h4"/></svg>',
    change: '<svg viewBox="0 0 24 24"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    remove: '<svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  };
  let dlg, view, frame, img, zoom, out, busy = null;

  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'pm-crop';
    dlg.innerHTML = `<div class="pm-crop-head"><span>사진 맞추기</span><button type="button" class="pm-tbtn" data-act="done" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
<div class="pm-crop-view"><div class="pm-crop-frame"><img alt=""><i class="pp-grid"></i>
<div class="pm-ptools"><button type="button" class="pm-ibtn" data-act="reset" title="처음 위치로" aria-label="처음 위치로">${ICON.reset}</button><button type="button" class="pm-ibtn" data-act="replace" title="사진 바꾸기" aria-label="사진 바꾸기">${ICON.change}</button><button type="button" class="pm-ibtn danger" data-act="remove" title="사진 지우기" aria-label="사진 지우기">${ICON.remove}</button></div></div></div>
<p class="pm-crop-hint">흰 틀 안이 실제로 나오는 부분이에요. 끌어서 옮기고, 막대·휠·두 손가락으로 크기를 바꿔요.</p>
<div class="pm-crop-row"><span>확대</span><input type="range" class="range" min="0.2" max="3" step="0.01" value="1" aria-label="확대"><output>100%</output></div>
<div class="pm-crop-foot"><button type="button" class="btn pri" data-act="done">완료</button></div>`;
    document.body.append(dlg);
    view = dlg.querySelector('.pm-crop-view'); frame = dlg.querySelector('.pm-crop-frame'); img = frame.querySelector('img');
    zoom = dlg.querySelector('.range'); out = dlg.querySelector('output');
    if (window.HubUI) HubUI.init(dlg);
    dlg.querySelector('.pm-ptools').addEventListener('pointerdown', e => e.stopPropagation());
  }

  /* 옛 openCrop 의 계산: 사진이 칸을 다 덮을 때는 가장자리까지만, 작을 때는 칸 안에서만 이동 */
  function session(rec, slotEl, opts) {
    const w = slotEl.clientWidth || 1, h = slotEl.clientHeight || 1;
    let st = { x: +rec.x || 0, y: +rec.y || 0, s: +rec.s || 1 }, geo, drag = null;
    const pts = new Map(); let pinch = null;
    const live = slotEl.querySelector('img');
    const clamp = () => {
      st.s = Math.max(geo.min, Math.min(3, st.s));
      const k = Math.max(geo.w / geo.iw, geo.h / geo.ih) * st.s;
      const mx = Math.abs(geo.iw * k - geo.w) / 2 / geo.w * 100, my = Math.abs(geo.ih * k - geo.h) / 2 / geo.h * 100;
      st.x = Math.max(-mx, Math.min(mx, st.x)); st.y = Math.max(-my, Math.min(my, st.y));
    };
    const draw = () => {
      const t = PM.tf(st); img.style.transform = t; zoom.value = st.s; out.textContent = Math.round(st.s * 100) + '%';
      if (window.HubUI) zoom.dispatchEvent(new Event('input')); // ds .range 채움(--v)
      if (live) { live.style.transform = t; Object.assign(live.dataset, st); }
    };
    return new Promise(resolve => {
      img.onload = () => {
        const iw = img.naturalWidth || 1, ih = img.naturalHeight || 1;
        geo = { w, h, iw, ih, min: Math.min(1, Math.min(w / iw, h / ih) / Math.max(w / iw, h / ih)) };
        const pad = 28, vw = view.clientWidth - pad * 2, vh = view.clientHeight - pad * 2;
        const k0 = Math.max(w / iw, h / ih), rx = iw * k0 / w, ry = ih * k0 / h;
        let sw = Math.min(vw / rx, vh * w / (h * ry));
        sw = Math.min(Math.max(sw, Math.min(160, vw)), vw, vh * w / h);
        frame.style.width = sw + 'px'; frame.style.height = sw * h / w + 'px';
        zoom.min = geo.min; clamp(); draw();
      };
      img.src = rec.src;
      if (!dlg.open) dlg.showModal();
      let syncing = false;
      zoom.oninput = () => { if (syncing) return; syncing = true; st.s = +zoom.value; clamp(); draw(); syncing = false; };
      view.onpointerdown = e => {
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); view.setPointerCapture(e.pointerId);
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: st.s }; drag = null; }
        else drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y };
      };
      view.onpointermove = e => {
        if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; st.s = pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / (pinch.d || 1); clamp(); draw(); return; }
        if (!drag) return;
        const r = frame.getBoundingClientRect();
        st.x = drag.ox + (e.clientX - drag.x) / r.width * 100; st.y = drag.oy + (e.clientY - drag.y) / r.height * 100; clamp(); draw();
      };
      view.onpointerup = view.onpointercancel = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; drag = null; };
      view.onwheel = e => { e.preventDefault(); st.s -= e.deltaY * 0.002; clamp(); draw(); };
      let action = 'done';
      dlg.onclick = e => {
        const act = e.target.closest('[data-act]')?.dataset.act; if (!act) return;
        if (act === 'reset') { st = { x: 0, y: 0, s: 1 }; clamp(); draw(); return; }
        action = act; dlg.close();
      };
      dlg.onclose = () => { dlg.onclose = null; resolve({ action, st: { ...st } }); };
    });
  }

  async function open(photoId, slotEl, opts = {}) {
    if (busy) return busy;
    if (!dlg) build();
    busy = (async () => {
      const rec = await PM.store.getPhoto(photoId);
      if (!rec) return;
      const { action, st } = await session(rec, slotEl, opts);
      if (action === 'replace' && opts.onReplace) return opts.onReplace();
      if (action === 'remove' && opts.onRemove) return opts.onRemove();
      await PM.store.setPhoto(photoId, { src: rec.src, ...st });
    })().finally(() => { busy = null; });
    return busy;
  }

  PM.crop = { open, isOpen: () => !!(dlg && dlg.open), ICON };
})();
