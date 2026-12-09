/* 편집기: 글자·사진 편집, 선택 도구 막대, 카드 도구, 옆 패널(내용 · 테마 · 색). PM.editor */
(function () {
  'use strict';
  const PM = window.PM, D = PM.doc, S = PM.store, esc = PM.esc;
  const ICON = Object.assign({}, PM.crop.ICON, {
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    grip: '<svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  });
  const TYPE_NAME = { main: '메인 커플', list: '앨범', talk: '대화', banner: '배너', text: '글', info: '정보' };
  const SLOP = 6;

  let doc, mount, stage, panel, floatEl, fileInput, fileBind = null;
  let sel = { block: null, card: null }, tab = 'theme', uiCleanup = null, pendingRedraw = false, pointerDown = false, suppressClick = false;

  /* ── 도우미 ── */
  const toast = (m) => (window.HubUI && HubUI.toast ? HubUI.toast(m) : console.warn(m));
  const fail = (e) => { console.error(e); toast((e && e.message) || '저장하지 못했어요'); };
  function rawText(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
    c.querySelectorAll('div,p').forEach(d => d.prepend('\n'));
    return c.textContent.replace(/^\n/, '');
  }
  function getPhotoAt(bind) {
    const [head] = bind.split('.');
    if (head === 'profile') return doc.profile.photo;
    const [kind, bid, sub] = head.split(':'); const b = D.findBlock(doc, bid); if (!b) return null;
    if (kind === 'block') return b.photo;
    if (kind === 'card') return (b.cards.find(c => c.id === sub) || {}).photo;
    if (kind === 'item') return (b.items.find(c => c.id === sub) || {}).photo;
    return null;
  }
  const curBlock = () => sel.block && D.findBlock(doc, sel.block);
  const curCard = () => { const b = curBlock(); return b && b.cards && b.cards.find(c => c.id === sel.card); };
  function commit(now) { try { if (now) S.saveNow(doc); else S.save(doc); } catch (e) { fail(e); } }

  /* ── 다시 그리기 ── */
  async function redraw() {
    const ae = document.activeElement, keep = ae && mount.contains(ae) && ae.dataset && ae.dataset.bind;
    pendingRedraw = false;
    await PM.render(doc, mount);
    decorate();
    if (keep) { const el = mount.querySelector(`[data-bind="${CSS.escape(keep)}"]`); if (el && el.isContentEditable) el.focus(); }
    placeFloat();
  }
  function decorate() {
    const sheet = mount.firstElementChild; if (!sheet) return;
    if (!D.findBlock(doc, sel.block)) sel = { block: null, card: null };
    if (sel.card && !curCard()) sel.card = null;
    sheet.querySelectorAll('.pm-photo.has-photo').forEach(p => {
      const t = document.createElement('div'); t.className = 'pm-ptools';
      t.innerHTML = `<button type="button" class="pm-ibtn" data-pact="reset" title="처음 위치로" aria-label="처음 위치로">${ICON.reset}</button><button type="button" class="pm-ibtn" data-pact="change" title="사진 바꾸기" aria-label="사진 바꾸기">${ICON.change}</button><button type="button" class="pm-ibtn danger" data-pact="remove" title="사진 지우기" aria-label="사진 지우기">${ICON.remove}</button>`;
      p.append(t);
    });
    sheet.querySelectorAll('[data-item]').forEach(it => {
      it.insertAdjacentHTML('beforeend', `<button type="button" class="pm-ibtn danger pm-item-x" data-iact="remove" title="항목 지우기" aria-label="항목 지우기">${ICON.x}</button>`);
    });
    sheet.querySelectorAll('.pm-b-list').forEach(bl => {
      const grid = bl.querySelector('.albums, .pm-list-grid');
      if (grid && !grid.children.length) grid.insertAdjacentHTML('beforeend', '<div class="pm-empty-list">비어 있어요 · 옆 패널에서 ＋ 항목</div>');
    });
    if (sel.block) mount.querySelector(`[data-block="${CSS.escape(sel.block)}"]`)?.classList.add('is-selected');
    if (sel.card) mount.querySelector(`[data-card="${CSS.escape(sel.card)}"]`)?.classList.add('is-selected');
  }

  /* ── 선택 · 도구 막대 ── */
  function select(blockId, cardId = null) {
    sel = { block: blockId, card: cardId };
    if (blockId) tab = 'content';   /* 시트에서 블록을 고르면 그 설정이 보이게 */
    mount.querySelectorAll('.is-selected').forEach(e => e.classList.remove('is-selected'));
    if (blockId) mount.querySelector(`[data-block="${CSS.escape(blockId)}"]`)?.classList.add('is-selected');
    if (cardId) mount.querySelector(`[data-card="${CSS.escape(cardId)}"]`)?.classList.add('is-selected');
    placeFloat(); renderPanel();
  }
  function placeFloat() {
    const b = curBlock();
    if (!b) { floatEl.hidden = true; return; }
    const c = curCard();
    const target = mount.querySelector(c ? `[data-card="${CSS.escape(c.id)}"]` : `[data-block="${CSS.escape(b.id)}"]`);
    if (!target) { floatEl.hidden = true; return; }
    const i = doc.blocks.indexOf(b);
    if (c) {
      const ci = b.cards.indexOf(c);
      floatEl.innerHTML = `<button type="button" class="pm-tbtn" data-fact="card-l" title="왼쪽으로" aria-label="왼쪽으로"${ci <= 0 ? ' disabled' : ''}>${ICON.left}</button>`
        + `<button type="button" class="pm-tbtn" data-fact="card-r" title="오른쪽으로" aria-label="오른쪽으로"${ci >= b.cards.length - 1 ? ' disabled' : ''}>${ICON.right}</button>`
        + `<span class="sep"></span><button type="button" class="pm-tbtn danger" data-fact="del-card" title="사진 칸 지우기" aria-label="사진 칸 지우기"${b.cards.length <= 1 ? ' disabled' : ''}>${ICON.remove}</button>`;
    } else {
      floatEl.innerHTML = `<button type="button" class="pm-tbtn" data-fact="up" title="위로" aria-label="위로"${i <= 0 ? ' disabled' : ''}>${ICON.up}</button>`
        + `<button type="button" class="pm-tbtn" data-fact="down" title="아래로" aria-label="아래로"${i >= doc.blocks.length - 1 ? ' disabled' : ''}>${ICON.down}</button>`
        + `<button type="button" class="pm-tbtn" data-fact="settings" title="설정" aria-label="설정">${ICON.gear}</button>`
        + `<span class="sep"></span><button type="button" class="pm-tbtn danger" data-fact="del-block" title="블록 지우기" aria-label="블록 지우기">${ICON.remove}</button>`;
    }
    floatEl.hidden = false;
    if (window.HubUI) { floatEl._ui && floatEl._ui(); floatEl._ui = HubUI.init(floatEl); }
    const sr = stage.getBoundingClientRect(), tr = target.getBoundingClientRect();
    const fw = floatEl.offsetWidth, fh = floatEl.offsetHeight;
    let left = tr.left - sr.left + stage.scrollLeft + tr.width / 2 - fw / 2;
    left = Math.max(8, Math.min(left, stage.scrollWidth - fw - 8));
    let top = tr.top - sr.top + stage.scrollTop - fh - 10;
    if (top < 4) top = tr.bottom - sr.top + stage.scrollTop + 10;
    floatEl.style.left = left + 'px'; floatEl.style.top = top + 'px';
  }
  async function onFloat(e) {
    const btn = e.target.closest('button'); if (!btn || btn.disabled) return;
    const b = curBlock(); if (!b) return;
    const act = btn.dataset.fact;
    if (act === 'card-l' || act === 'card-r') { const c = curCard(); if (!c) return; D.moveCard(b, c.id, b.cards.indexOf(c) + (act === 'card-l' ? -1 : 1)); commit(true); await redraw(); return; }
    if (act === 'del-card') { const c = curCard(); const old = c.photo; D.removeCard(b, c.id); sel.card = null; commit(true); await release([old]); await redraw(); renderPanel(); return; }
    if (act === 'up' || act === 'down') { D.moveBlock(doc, b.id, doc.blocks.indexOf(b) + (act === 'up' ? -1 : 1)); commit(true); await redraw(); renderPanel(); return; }
    if (act === 'settings') { tab = 'content'; renderPanel(); panel.classList.remove('min'); panel.querySelector('.pm-bset')?.scrollIntoView({ block: 'nearest' }); return; }
    if (act === 'del-block') await deleteBlock(b.id);
  }
  async function deleteBlock(id) {
    const b = D.findBlock(doc, id); if (!b) return;
    const ids = D.photoIds({ profile: {}, blocks: [b] });
    D.removeBlock(doc, id); if (sel.block === id) sel = { block: null, card: null };
    commit(true); await release(ids); await redraw(); renderPanel();
  }
  async function release(ids) { try { await S.release(doc, ids.filter(Boolean)); } catch (e) { console.warn(e); } }

  /* ── 사진 ── */
  function pickFile(bind) { fileBind = bind; fileInput.value = ''; fileInput.click(); }
  const readFile = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error || new Error('사진을 읽지 못했어요')); r.readAsDataURL(f); });
  async function setPhotoFile(bind, file) {
    if (!file || !/^image\//.test(file.type)) return;
    const g = S.gen();
    try {
      const src = await readFile(file);
      const id = await S.putPhoto({ src, x: 0, y: 0, s: 1 });
      if (S.gen() !== g) { await S.deletePhoto(id).catch(() => {}); return; }
      const old = getPhotoAt(bind);
      if (!D.setPath(doc, bind, id)) { await S.deletePhoto(id).catch(() => {}); return; }
      commit(true);
      await release([old]);
      await redraw();
      const el = mount.querySelector(`.pm-photo[data-bind="${CSS.escape(bind)}"]`);
      if (el) await openCrop(bind, el);
    } catch (e) { fail(e); }
  }
  async function removePhoto(bind) {
    const old = getPhotoAt(bind); if (!old) return;
    D.setPath(doc, bind, null); commit(true); await release([old]); await redraw();
  }
  async function resetPhoto(bind) {
    const id = getPhotoAt(bind); if (!id) return;
    try { const rec = await S.getPhoto(id); if (rec) await S.setPhoto(id, { ...rec, x: 0, y: 0, s: 1 }); await redraw(); } catch (e) { fail(e); }
  }
  async function openCrop(bind, el) {
    const id = getPhotoAt(bind); if (!id) return;
    try {
      await PM.crop.open(id, el, { onReplace: () => pickFile(bind), onRemove: () => removePhoto(bind) });
    } catch (e) { fail(e); }
  }

  /* ── 시트 이벤트 ── */
  function onInput(e) {
    const el = e.target.closest && e.target.closest('[data-bind][contenteditable]'); if (!el) return;
    if (D.setPath(doc, el.dataset.bind, rawText(el))) commit(false);
    if (el.hasAttribute('data-rerender')) el._dirty = true;
  }
  function onPaste(e) {
    const el = e.target.closest && e.target.closest('[data-bind][contenteditable]'); if (!el) return;
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    if (!document.execCommand('insertText', false, text)) {
      const s = getSelection(); if (s.rangeCount) { const r = s.getRangeAt(0); r.deleteContents(); r.insertNode(document.createTextNode(text)); r.collapse(false); }
      onInput({ target: el });
    }
  }
  function onFocusOut(e) {
    const el = e.target; if (!el._dirty) return; el._dirty = false;
    pendingRedraw = true;
    if (!pointerDown) setTimeout(() => pendingRedraw && redraw());
  }
  function onClick(e) {
    if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
    const t = e.target;
    const ibtn = t.closest('[data-pact]');
    if (ibtn) { e.preventDefault(); const p = ibtn.closest('.pm-photo'), bind = p.dataset.bind;
      if (ibtn.dataset.pact === 'reset') resetPhoto(bind); else if (ibtn.dataset.pact === 'change') pickFile(bind); else removePhoto(bind); return; }
    const ix = t.closest('[data-iact]');
    if (ix) { const it = ix.closest('[data-item]'), bl = D.findBlock(doc, it.closest('[data-block]').dataset.block);
      const item = bl.items.find(i => i.id === it.dataset.item); bl.items = bl.items.filter(i => i !== item); commit(true); release([item && item.photo]).then(redraw); return; }
    const blockEl = t.closest('[data-block]'), cardEl = t.closest('[data-card]');
    const nextBlock = blockEl ? blockEl.dataset.block : null, nextCard = cardEl ? cardEl.dataset.card : null;
    if (nextBlock !== sel.block || nextCard !== sel.card) select(nextBlock, nextCard);
    if (t.closest('[contenteditable]')) return;
    const pick = t.closest('[data-pick]'); if (pick) { e.preventDefault(); pickFile(pick.dataset.pick); return; }   /* 사진이 선택 사항인 칸(album 배너) */
    const photo = t.closest('.pm-photo');
    if (photo) { e.preventDefault(); if (photo.classList.contains('has-photo')) openCrop(photo.dataset.bind, photo); else pickFile(photo.dataset.bind); }
  }
  function onKey(e) {
    const t = e.target;
    if (t.closest && t.closest('[contenteditable]')) return;
    if ((e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('pm-photo') && mount.contains(t)) { e.preventDefault(); t.click(); return; }
    const c = curCard();
    if (c && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !PM.crop.isOpen()) {
      const b = curBlock(), i = b.cards.indexOf(c), j = i + (e.key === 'ArrowLeft' ? -1 : 1);
      if (j < 0 || j >= b.cards.length) return;
      e.preventDefault(); D.moveCard(b, c.id, j); commit(true); redraw();
    }
    if (e.key === 'Escape' && sel.block && !PM.crop.isOpen()) select(null);
  }
  /* 카드 끌어서 순서 바꾸기 */
  function onPointerDown(e) {
    pointerDown = true;
    const cardEl = e.target.closest('[data-card]');
    if (!cardEl || e.button !== 0 || e.target.closest('[contenteditable],button')) return;
    const blockId = cardEl.closest('[data-block]').dataset.block, b = D.findBlock(doc, blockId);
    const start = { x: e.clientX, y: e.clientY }; let moving = false, over = null;
    const move = ev => {
      if (!moving && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < SLOP) return;
      if (!moving) { moving = true; cardEl.classList.add('is-dragging'); }
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-card]');
      const ok = hit && hit !== cardEl && hit.closest('[data-block]')?.dataset.block === blockId ? hit : null;
      if (ok !== over) { over?.classList.remove('is-drop'); over = ok; over?.classList.add('is-drop'); }
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!moving) return;
      suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
      cardEl.classList.remove('is-dragging'); over?.classList.remove('is-drop');
      if (over) { D.moveCard(b, cardEl.dataset.card, b.cards.findIndex(c => c.id === over.dataset.card)); sel = { block: blockId, card: cardEl.dataset.card }; commit(true); redraw(); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }

  /* ── 패널 ── */
  const blockName = b => (b.type === 'banner' ? '배너' : (b.title || TYPE_NAME[b.type]));
  function contentTab() {
    const theme = PM.themeOf(doc);
    /* 이 테마에서 못 쓰는 블록은 숨긴 채 보관(목록에 흐리게) */
    const rows = doc.blocks.map(b => {
      const off = !PM.allowed(theme, b);
      return `<li class="pm-brow${b.id === sel.block ? ' on' : ''}${off ? ' is-off' : ''}" data-row="${esc(b.id)}"><span class="pm-grip" aria-label="끌어서 순서 바꾸기">${ICON.grip}</span><span class="nm"><b>${esc(blockName(b))}</b><span class="ty">${off ? '이 테마에선 숨김' : TYPE_NAME[b.type]}</span></span><button type="button" class="pm-tbtn danger" data-pact2="del" aria-label="블록 지우기" title="블록 지우기">${ICON.remove}</button></li>`;
    }).join('');
    const add = (theme.blocks || D.BLOCK_TYPES).map(t => `<button type="button" class="chip" data-add="${t}">＋ ${TYPE_NAME[t]}</button>`).join('');
    return `${colorSection()}<section class="pm-psec"><h3>Blocks</h3><ul class="pm-blist">${rows}</ul></section><section class="pm-psec"><h3>Add</h3><div class="pm-addgrid">${add}</div></section>${blockSettings()}`;
  }
  function blockSettings() {
    const b = curBlock(); if (!b) return '<section class="pm-psec pm-bset"><p class="pm-hint">시트에서 블록을 누르면 여기에서 설정을 바꿀 수 있어요.</p></section>';
    let body = '';
    if (b.type === 'main') body = `<div class="pm-row"><span>사진 ${b.cards.length}장 <small class="pm-hint">(1~${D.MAX_CARDS}장)</small></span><button type="button" class="btn sm glass-b" data-bact="add-card"${b.cards.length >= D.MAX_CARDS ? ' disabled' : ''}>＋ 사진 칸</button></div><p class="pm-hint" style="margin-top:10px">사진 칸을 눌러 지우거나, 끌거나 ←/→ 로 순서를 바꿔요.</p>`;
    else if (b.type === 'list') body = `<div class="pm-row"><span>항목 ${b.items.length}개</span><button type="button" class="btn sm glass-b" data-bact="add-item">＋ 항목</button></div>`;
    else if (b.type === 'info') body = `<div class="pm-row"><span>줄 ${b.rows.length}개</span><span><button type="button" class="btn sm glass-b" data-bact="del-row"${b.rows.length ? '' : ' disabled'}>－</button> <button type="button" class="btn sm glass-b" data-bact="add-row">＋ 줄</button></span></div>`;
    else if (b.type === 'banner') body = [['live', 'LIVE'], ['bug', '로고'], ['l3', '자막']].map(([k, n]) => `<div class="pm-row"><span>${n}</span><button type="button" class="switch" role="switch" aria-checked="${b[k]}" aria-label="${n}" data-btoggle="${k}"></button></div>`).join('');
    else body = '<p class="pm-hint">시트에서 글자를 눌러 바로 고쳐요.</p>';
    return `<section class="pm-psec pm-bset"><h3>${esc(TYPE_NAME[b.type])} · ${esc(blockName(b))}</h3>${body}</section>`;
  }
  /* ── 테마: 메인 서비스 테마 프리셋 카드(.theme-card)를 빌린 카드. 미리 보기는 그 테마의 지금 색으로 ── */
  function themeTab() {
    const cards = Object.values(PM.themes).map(t => `<button type="button" class="pm-tcard${t.id === doc.theme ? ' is-on' : ''}" data-theme="${t.id}" aria-pressed="${t.id === doc.theme}"><span class="preview pv-${t.id}" style="--pv:${esc(colorOf(t).hex)}" aria-hidden="true">${PREVIEW[t.id] || ''}</span><span class="nm">${esc(t.name)}</span><span class="sub">${t.slots.length > 1 ? '2단' : '1단'}</span></button>`).join('');
    return `<section class="pm-psec"><h3>Theme</h3><div class="pm-tgrid">${cards}</div><p class="pm-hint" style="margin-top:10px">테마를 바꿔도 글자·사진·블록은 그대로예요.</p></section><section class="pm-psec"><button type="button" class="btn pri pm-next" data-tab="content">내용 구성으로 →</button></section>`;
  }
  const PREVIEW = {
    rider: '<i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i>',
    mac: '<i class="bar"></i><i class="side"></i><i class="big"></i><i class="s1"></i><i class="s2"></i>',
    album: '<i class="ban"></i><i class="cov"></i><i class="wave"></i><i class="c1"></i><i class="c2"></i>',
  };
  const hslHex = (h, s, l) => { s /= 100; l /= 100; const f = n => { const k = (n + h / 30) % 12, c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  /* 테마의 지금 색 → {hex, label} */
  function colorOf(t) {
    const cur = doc.palette[t.id], P = PM.palette;
    if (t.id === 'rider') {
      const hex = (cur && cur.accent) || t.TEAMS[0][1], m = t.TEAMS.find(x => x[1].toLowerCase() === hex.toLowerCase());
      return { hex, label: m ? m[0] : '직접 고른 색' };
    }
    const key = (cur && cur.key) || (cur && typeof cur.hue === 'number' ? null : t.defaultTone);
    const pre = key && P.TONE_PRESETS.find(x => x[0] === key);
    return pre ? { hex: pre[2], label: pre[1] } : { hex: hslHex(cur.hue, 60, 72), label: '직접 고른 색' };
  }
  /* ── 색: 내용 구성 맨 위 색 칩(메인 서비스 .colorf) → 팝오버 안에 프리셋 + 직접 고르기 ── */
  function colorSection() {
    const t = PM.themeOf(doc), c = colorOf(t);
    return `<section class="pm-psec pm-csec"><h3>${t.id === 'rider' ? 'Team color' : 'Color'}</h3><button type="button" class="pm-colorf" aria-haspopup="dialog" aria-expanded="false"><span class="sw" style="background:${esc(c.hex)}"></span><span class="lbl"><b>${esc(c.label)}</b><span class="hex">${esc(c.hex.toUpperCase())}</span></span></button></section>`;
  }
  let popEl = null;
  function closeColor() {
    if (!popEl) return;
    popEl.mask.remove(); popEl.remove(); popEl = null;
    removeEventListener('keydown', onPopKey, true);
    panel.querySelector('.pm-colorf')?.setAttribute('aria-expanded', 'false');
  }
  function onPopKey(e) { if (e.key === 'Escape') { e.stopPropagation(); closeColor(); } }
  function openColor(anchor) {
    if (!window.HubUI || !HubUI.colorPicker) return;
    closeColor();
    const t = PM.themeOf(doc), P = PM.palette;
    let presets, toPal;
    if (t.id === 'rider') {
      presets = t.TEAMS.map(x => x[1]);
      toPal = hex => { const m = t.TEAMS.find(x => x[1].toLowerCase() === hex.toLowerCase()); return { team: m ? m[0] : 'CUSTOM', accent: hex.toLowerCase() }; };
    } else {
      presets = P.TONE_PRESETS.map(x => x[2]);
      toPal = hex => { const m = P.TONE_PRESETS.find(x => x[2].toLowerCase() === hex.toLowerCase()); return m ? { key: m[0] } : { hue: Math.round(P.hueOf(hex)) }; };
    }
    const apply = pal => { const el = mount.firstElementChild; if (el) t.applyPalette(el, { ...doc, palette: { ...doc.palette, [t.id]: pal } }); };
    const mask = document.createElement('div'); mask.className = 'pm-popmask';
    const pop = document.createElement('div'); pop.className = 'pm-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '색 고르기');
    pop.mask = mask; mask.onclick = () => { apply(doc.palette[t.id]); closeColor(); };
    document.body.append(mask, pop); popEl = pop;
    HubUI.colorPicker(pop, {
      value: colorOf(t).hex, presets, title: t.id === 'rider' ? '팀' : '프리셋', live: true,
      onInput: hex => apply(toPal(hex)),
      onPick: hex => { doc.palette[t.id] = toPal(hex); commit(true); apply(doc.palette[t.id]); closeColor(); renderPanel(); },
    });
    /* 칩 아래(공간이 없으면 위)에 붙인다 */
    const r = anchor.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    const left = Math.max(8, Math.min(r.left, innerWidth - pw - 8));
    const top = r.bottom + 8 + ph > innerHeight - 8 ? Math.max(8, r.top - 8 - ph) : r.bottom + 8;
    Object.assign(pop.style, { left: left + 'px', top: top + 'px' });
    anchor.setAttribute('aria-expanded', 'true');
    addEventListener('keydown', onPopKey, true);
  }
  function renderPanel() {
    if (!panel) return;
    closeColor();
    const body = tab === 'theme' ? themeTab() : contentTab();
    panel.innerHTML = `<div class="tabs" data-local role="tablist"><span class="tab-ink"></span><button type="button" class="tab${tab === 'theme' ? ' on' : ''}" data-tab="theme">테마</button><button type="button" class="tab${tab === 'content' ? ' on' : ''}" data-tab="content">내용 구성</button></div><div class="pm-pbody">${body}</div>`;
    if (uiCleanup) uiCleanup();
    uiCleanup = window.HubUI ? HubUI.init(panel) : null;
  }
  async function onPanel(e) {
    const t = e.target;
    const tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; renderPanel(); panel.scrollTop = 0; return; }
    const cf = t.closest('.pm-colorf'); if (cf) { openColor(cf); return; }
    const del = t.closest('[data-pact2="del"]'); if (del) { e.stopPropagation(); await deleteBlock(del.closest('[data-row]').dataset.row); return; }
    const add = t.closest('[data-add]');
    if (add) { const b = D.addBlock(doc, add.dataset.add); commit(true); sel = { block: b.id, card: null }; await redraw(); renderPanel(); mount.querySelector(`[data-block="${CSS.escape(b.id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    const th = t.closest('[data-theme]'); if (th && !th.disabled) { await switchTheme(th.dataset.theme); return; }
    const b = curBlock();
    const ba = t.closest('[data-bact]');
    if (ba && b) {
      const a = ba.dataset.bact;
      if (a === 'add-card') D.addCard(b);
      else if (a === 'add-item') b.items.push({ id: D.uid(), photo: null, title: '', by: '' });
      else if (a === 'add-row') b.rows.push({ id: D.uid(), label: '', value: '' });
      else if (a === 'del-row') b.rows.pop();
      commit(true); await redraw(); renderPanel(); return;
    }
    const bt = t.closest('[data-btoggle]'); if (bt && b) { b[bt.dataset.btoggle] = !b[bt.dataset.btoggle]; commit(true); await redraw(); return; }
    const row = t.closest('[data-row]'); if (row && !t.closest('.pm-grip')) { select(row.dataset.row); mount.querySelector(`[data-block="${CSS.escape(row.dataset.row)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  /* 패널 블록 목록: 손잡이를 끌어 순서 바꾸기 */
  function onPanelPointer(e) {
    const grip = e.target.closest('.pm-grip'); if (!grip) return;
    e.preventDefault();
    const row = grip.closest('[data-row]'), list = row.parentElement; row.classList.add('is-dragging');
    const move = ev => {
      const rows = [...list.children].filter(r => r !== row);
      const after = rows.find(r => { const rr = r.getBoundingClientRect(); return ev.clientY < rr.top + rr.height / 2; });
      list.insertBefore(row, after || null);
    };
    const up = async () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      row.classList.remove('is-dragging');
      D.moveBlock(doc, row.dataset.row, [...list.children].indexOf(row)); commit(true); await redraw(); renderPanel();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }

  async function switchTheme(id) {
    if (!PM.themes[id] || id === doc.theme) return;
    const ae = document.activeElement; if (ae && ae.isContentEditable) onInput({ target: ae });
    D.setTheme(doc, id); PM.ensureShell(doc); commit(true);
    sel = { block: null, card: null };
    if (PM.editor.onTheme) PM.editor.onTheme(doc);
    await redraw(); renderPanel();
  }

  /* ── 상단 도구 ── */
  function topActions(box) {
    box.innerHTML = `<button type="button" class="btn sm glass-b pm-clear" data-top="clear">전부 지우기</button><button type="button" class="btn sm pri" data-top="png">PNG 만들기</button>`;
    let armed = null;
    box.addEventListener('click', async e => {
      const b = e.target.closest('[data-top]'); if (!b) return;
      if (b.dataset.top === 'png') {
        b.disabled = true; const label = b.textContent; b.textContent = 'PNG 만드는 중…';
        try { await PM.exportPng(doc, mount, { filename: 'profile-' + doc.theme + '.png' }); b.textContent = '저장 완료 ✓'; }
        catch (err) { console.error(err); b.textContent = '실패 · 다시 시도'; toast(err.message || 'PNG 를 만들지 못했어요'); }
        finally { setTimeout(() => { b.disabled = false; b.textContent = label; }, 1600); }
        return;
      }
      if (!armed) { b.classList.add('armed'); b.textContent = '한 번 더 누르면 지워져요'; armed = setTimeout(() => { armed = null; b.classList.remove('armed'); b.textContent = '전부 지우기'; }, 3000); return; }
      clearTimeout(armed); armed = null; b.classList.remove('armed'); b.textContent = '전부 지우기';
      await clearAll();
    });
  }
  async function clearAll() {
    try {
      await S.clearAll();
      const theme = PM.themeOf(doc), fresh = D.createDoc(theme.id, theme.defaultBlocks());
      Object.keys(doc).forEach(k => delete doc[k]); Object.assign(doc, fresh); PM.ensureShell(doc);
      sel = { block: null, card: null }; S.saveNow(doc);
      await redraw(); renderPanel();
    } catch (e) { fail(e); }
  }

  function start(d, m, p) {
    doc = d; mount = m; panel = p; stage = m.closest('.pm-stage') || m.parentElement;
    floatEl = document.createElement('div'); floatEl.className = 'pm-float'; floatEl.hidden = true; stage.append(floatEl);
    floatEl.addEventListener('click', onFloat);
    fileInput = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true });
    fileInput.addEventListener('change', () => { const f = fileInput.files[0], bind = fileBind; fileBind = null; if (f && bind) setPhotoFile(bind, f); });
    document.body.append(fileInput);
    mount.addEventListener('input', onInput);
    mount.addEventListener('paste', onPaste);
    mount.addEventListener('focusout', onFocusOut);
    mount.addEventListener('click', onClick);
    mount.addEventListener('pointerdown', onPointerDown);
    addEventListener('pointerup', () => { pointerDown = false; if (pendingRedraw) setTimeout(() => pendingRedraw && redraw()); });
    addEventListener('keydown', onKey);
    stage.addEventListener('click', e => { if (!mount.contains(e.target) && !floatEl.contains(e.target) && sel.block) select(null); });
    addEventListener('resize', placeFloat);
    addEventListener('beforeunload', () => { try { S.flush(); } catch (e) { /* 닫히는 중 */ } });
    if (panel) {
      panel.addEventListener('click', onPanel); panel.addEventListener('pointerdown', onPanelPointer);
      panel.addEventListener('click', e => { if (matchMedia('(max-width:900px)').matches && e.target === panel) panel.classList.toggle('min'); });
    }
    const top = document.getElementById('pm-actions'); if (top) topActions(top);
    S.onError = fail;
    addEventListener('storage', onStorage);
    decorate(); renderPanel();
  }
  /* 다른 탭(다른 허브 카드)이 같은 문서를 저장하면 그 문서로 바꿔 그린다. 테마는 이 탭 것을 유지(저장하지 않음) */
  function onStorage(e) {
    if (e.key !== S.KEY || !e.newValue) return;
    let nd = null; try { nd = D.normalizeDoc(JSON.parse(e.newValue)); } catch (_) { return; }
    if (!nd) return;
    S.cancelPending();
    nd.theme = doc.theme; PM.ensureShell(nd);
    doc = nd; sel = { block: null, card: null };
    redraw().then(renderPanel);
  }

  PM.editor = Object.assign(PM.editor || {}, { start, redraw, select, switchTheme, setPhotoFile, renderPanel });
  Object.defineProperty(PM.editor, 'doc', { get: () => doc, configurable: true });
})();
