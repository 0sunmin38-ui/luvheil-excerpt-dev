/* PNG: 문서 스냅샷을 화면 밖 임시 시트에 그려 3단계 합성(사진 뺀 바탕 · 사진 직접 그림 · 사진 위 덧그림). PM.exportPng */
(function () {
  'use strict';
  const PM = window.PM;
  let libP;
  function loadLib() {
    if (window.htmlToImage) return Promise.resolve(window.htmlToImage);
    if (libP) return libP;
    libP = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js';
      s.onload = () => (window.htmlToImage ? res(window.htmlToImage) : rej(new Error('이미지 도구를 못 불러왔어요')));
      s.onerror = () => { s.remove(); libP = null; rej(new Error('인터넷 연결을 확인해 주세요')); };
      document.head.append(s);
    });
    return libP;
  }
  const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  async function exportPng(doc, mountEl, { filename = 'profile.png', download = true } = {}) {
    const lib = await loadLib();
    const snap = structuredClone(doc);
    const theme = PM.themeOf(snap);
    const host = document.createElement('div'); host.className = 'pm-export-host';
    document.body.append(host);
    try {
      const sheet = await PM.render(snap, host, { exporting: true });
      if (document.fonts) await document.fonts.ready;
      await Promise.all([...sheet.querySelectorAll('img')].map(i => (i.decode ? i.decode().catch(() => {}) : null)));
      await frames();
      const r = sheet.getBoundingClientRect();
      const fontEmbedCSS = await lib.getFontEmbedCSS(sheet).catch(() => undefined);
      const W = Math.round(r.width), H = Math.ceil(r.height);
      const opts = { width: W, height: H, pixelRatio: 2, fontEmbedCSS, filter: n => n.tagName !== 'IMG' };
      const base = await lib.toCanvas(sheet, { ...opts, backgroundColor: theme.bg || '#fff', style: { margin: '0', boxShadow: 'none', borderRadius: '0' } });
      host.classList.add('pm-export-overlay'); await frames();
      const over = await lib.toCanvas(sheet, { ...opts, style: { margin: '0', boxShadow: 'none', borderRadius: '0', background: 'transparent' } });
      host.classList.remove('pm-export-overlay');
      const out = document.createElement('canvas'); out.width = base.width; out.height = base.height;
      const ctx = out.getContext('2d'); ctx.drawImage(base, 0, 0);
      const sx = base.width / W, sy = base.height / H;
      for (const slot of sheet.querySelectorAll('.pm-photo')) {
        const img = slot.querySelector(':scope>img'); if (!img || !img.naturalWidth) continue;
        const sr = slot.getBoundingClientRect(), w = slot.clientWidth, h = slot.clientHeight;
        const x0 = sr.left - r.left + slot.clientLeft, y0 = sr.top - r.top + slot.clientTop;
        const rad = Math.max(0, (parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0) - slot.clientLeft);
        ctx.save(); ctx.setTransform(sx, 0, 0, sy, 0, 0); ctx.beginPath();
        if (rad && ctx.roundRect) ctx.roundRect(x0, y0, w, h, rad); else ctx.rect(x0, y0, w, h);
        ctx.clip();
        ctx.fillStyle = theme.bg || '#fff'; ctx.fillRect(x0, y0, w, h);
        const k = Math.max(w / img.naturalWidth, h / img.naturalHeight) * (+img.dataset.s || 1);
        const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
        const cx = x0 + w / 2 + (+img.dataset.x || 0) / 100 * w, cy = y0 + h / 2 + (+img.dataset.y || 0) / 100 * h;
        ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(over, 0, 0);
        ctx.restore();
      }
      const blob = await new Promise(res => out.toBlob(res, 'image/png'));
      if (!blob) throw new Error('PNG 를 만들지 못했어요');
      if (download) {
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
      return { blob, width: out.width, height: out.height };
    } finally {
      host.remove();
    }
  }

  PM.exportPng = exportPng;
  PM.loadImageLib = loadLib;
})();
