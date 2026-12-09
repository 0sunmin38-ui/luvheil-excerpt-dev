/* 시트 그리기: 테마 레지스트리(PM.themes)로 문서를 HTML 로. 브라우저: PM.render / node: { esc } */
(function () {
  'use strict';
  const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => MAP[c]);
  if (typeof window === 'undefined') { module.exports = { esc }; return; }
  const PM = window.PM;
  PM.themes ||= {};

  const tf = v => `translate(${+v.x || 0}%,${+v.y || 0}%) scale(${+v.s || 1})`;

  function makeH(ctx) {
    const editing = !ctx.exporting;
    const h = {
      esc,
      /* 글자 칸. opt.rerender: 칸을 떠날 때 시트를 다시 그림(바코드·번호처럼 다른 곳에 반영되는 값) */
      edit(bind, text, placeholder = '', tag = 'div', cls = '', opt = {}) {
        const a = editing ? ' contenteditable="plaintext-only" spellcheck="false"' : '';
        const r = opt.rerender ? ' data-rerender' : '';
        return `<${tag} class="${esc(cls)}" data-bind="${esc(bind)}" data-placeholder="${esc(placeholder)}"${a}${r}>${esc(text)}</${tag}>`;
      },
      /* 사진 칸. inner = 사진 위에 얹는 요소(자막 등, 바깥에서 이스케이프한 HTML) */
      photo(bind, photoId, label, cls = '', inner = '') {
        const a = editing ? ' role="button" tabindex="0"' : '';
        return `<div class="pm-photo ${esc(cls)}${photoId ? '' : ' is-empty'}" data-bind="${esc(bind)}" data-photo="${esc(photoId || '')}" aria-label="${esc(label)}"${a}>`
          + (editing ? '<span class="plus pm-plus" aria-hidden="true">＋</span>' : '') + inner + '</div>';
      },
      /* 메인 커플: 사진 1~3장을 한 줄에 같은 폭으로. cardInner(card, index) 가 카드 안쪽, cardClass 는 카드에 더할 클래스. PNG 에서는 사진 없는 카드를 뺀다 */
      main(block, cardInner, cardClass = '') {
        const cards = ctx.exporting ? block.cards.filter(c => c.photo) : block.cards;
        return `<div class="pm-main n-${cards.length}">` + cards.map((c, i) => `<div class="pm-card ${esc(cardClass)}${c.photo ? '' : ' is-empty'}" data-card="${esc(c.id)}">${cardInner(c, i)}</div>`).join('') + '</div>';
      },
    };
    return h;
  }

  /* 테마에 렌더러가 없을 때 공통 모양 */
  function generic(b, h) {
    let body = '';
    if (b.type === 'text') body = h.edit(`block:${b.id}.body`, b.body, '내용', 'div', 'pm-generic-body');
    else if (b.type === 'talk') body = h.edit(`block:${b.id}.raw`, b.raw, '이름: 대사', 'div', 'pm-generic-body');
    else if (b.type === 'info') body = b.rows.map((r, i) => `<div class="pm-generic-row">${h.edit(`row:${b.id}:${i}.label`, r.label, '항목', 'span')}${h.edit(`row:${b.id}:${i}.value`, r.value, '내용', 'span')}</div>`).join('');
    else if (b.type === 'main') body = h.main(b, c => h.photo(`card:${b.id}:${c.id}.photo`, c.photo, '사진'));
    else if (b.type === 'list') body = b.items.map(i => `<div class="pm-generic-item" data-item="${esc(i.id)}">${h.photo(`item:${b.id}:${i.id}.photo`, i.photo, '사진')}${h.edit(`item:${b.id}:${i.id}.title`, i.title, '이름')}</div>`).join('');
    else if (b.type === 'banner') body = h.photo(`block:${b.id}.photo`, b.photo, '배너 사진');
    return `<section class="pm-generic">${b.title !== undefined ? h.edit(`block:${b.id}.title`, b.title, '제목', 'h2') : ''}${body}</section>`;
  }

  /* PNG 에서 통째로 빠지는 블록: 사진이 하나도 없는 메인 커플, 항목이 없는 목록 */
  const emptyForExport = b => (b.type === 'main' && !b.cards.some(c => c.photo)) || (b.type === 'list' && !b.items.length);
  /* 이 테마에서 쓰는 블록인가(아니면 숨기고 문서에는 보관) */
  const allowed = (theme, b) => !theme.blocks || theme.blocks.includes(b.type);
  /* 자리는 테마가 정한다(라이더: 대화만 왼쪽) */
  const slotOf = (theme, b) => (theme.slotFor ? theme.slotFor(b) : theme.slots[0]);
  const themeOf = doc => PM.themes[doc.theme] || PM.themes.rider || Object.values(PM.themes)[0];
  function ensureShell(doc) {
    const t = themeOf(doc);
    if (!doc.shell[t.id] || typeof doc.shell[t.id] !== 'object') doc.shell[t.id] = t.defaultShell ? t.defaultShell() : {};
    return doc.shell[t.id];
  }

  async function render(doc, mount, { exporting = false } = {}) {
    const seq = (mount.__pmSeq = (mount.__pmSeq || 0) + 1);
    const theme = themeOf(doc);
    const ctx = { doc, theme, exporting, shell: doc.shell[theme.id] || (theme.defaultShell ? theme.defaultShell() : {}) };
    const h = makeH(ctx);
    const slots = Object.fromEntries(theme.slots.map(s => [s, '']));
    ctx.parts = [];   /* 블록별 HTML — 껍데기가 특정 블록을 다른 자리에 둘 때(뮤직 맨 위 배너) */
    for (const b of doc.blocks) {
      if (!allowed(theme, b) || (exporting && emptyForExport(b))) continue;
      const fn = theme.render[b.type] || generic;
      const html = `<div class="pm-block pm-b-${b.type}" data-block="${esc(b.id)}" data-type="${b.type}">${fn(b, h, ctx)}</div>`;
      const slot = slotOf(theme, b);
      ctx.parts.push({ id: b.id, type: b.type, slot, html });
      slots[slot] += html;
    }
    mount.innerHTML = `<div class="pm-sheet theme-${theme.id} ${exporting ? 'is-exporting' : 'is-editing'}" style="width:${theme.width}px">${theme.shell(doc, slots, h, ctx)}</div>`;
    const sheet = mount.firstElementChild;
    theme.applyPalette(sheet, doc);
    if (theme.mounted) theme.mounted(sheet, ctx);
    await fillPhotos(sheet, () => mount.__pmSeq === seq);
    return sheet;
  }

  async function fillPhotos(sheet, alive) {
    const els = [...sheet.querySelectorAll('.pm-photo[data-photo]')].filter(el => el.dataset.photo);
    await Promise.all(els.map(async el => {
      let rec; try { rec = await PM.store.getPhoto(el.dataset.photo); } catch (e) { console.warn('[profile-maker] 사진 불러오기 실패', e); }
      if (!alive() || !rec || !rec.src) return;
      const img = new Image();
      img.alt = el.getAttribute('aria-label') || '사진';
      img.draggable = false;
      Object.assign(img.dataset, { x: +rec.x || 0, y: +rec.y || 0, s: +rec.s || 1 });
      img.style.transform = tf(rec);
      img.src = rec.src;
      el.classList.add('has-photo'); el.classList.remove('is-empty');
      el.append(img);
    }));
  }

  /* "이름: 대사" 한 줄씩 → [{who, txt, alt}] / 형식 밖 줄은 {note} */
  function parseTalk(raw) {
    const speakers = [];
    return String(raw || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const m = l.match(/^\[?([^\]:：]{1,20})\]?\s*[:：]\s*(.+)$/);
      if (!m) return { note: l };
      const who = m[1].trim(); if (!speakers.includes(who)) speakers.push(who);
      return { who, txt: m[2], alt: speakers.indexOf(who) % 2 === 1 };
    });
  }
  /* mac·album 공용 대화: 제목 없이 아이메시지처럼. 이름은 말풍선 위(같은 사람이 이어 말하면 생략),
     첫 사람은 회색 말풍선(왼쪽), 둘째 사람은 테마 색 기반 어두운 말풍선 + 흰 글자(오른쪽) */
  function bubbles(b, h) {
    let prev = null;
    const rows = parseTalk(b.raw).map(r => {
      if (r.note) { prev = null; return `<div class="pm-note">${esc(r.note)}</div>`; }
      const name = r.who !== prev ? `<b class="pm-who">${esc(r.who)}</b>` : ''; prev = r.who;
      return `<div class="pm-msg${r.alt ? ' alt' : ''}">${name}<div class="pm-bubble">${esc(r.txt)}</div></div>`;
    }).join('');
    return `<div class="pm-talk"><div class="pm-talk-view">${rows || '<div class="pm-note">이름: 대사</div>'}</div>${h.edit(`block:${b.id}.raw`, b.raw, '이름: 대사\n이름: 대사', 'div', 'pm-talk-raw', { rerender: true })}</div>`;
  }
  render.esc = esc;
  Object.assign(PM, { render, esc, tf, parseTalk, bubbles, themeOf, ensureShell, slotOf, allowed, emptyForExport });
})();
/* 1단 테마 말풍선: 누르면 원문 편집, 떠나면 다시 그림(data-rerender) */
if (typeof window !== 'undefined') window.PM.talkToggle = function (sheet) {
  sheet.querySelectorAll('.pm-talk').forEach(t => {
    const raw = t.querySelector('.pm-talk-raw');
    t.querySelector('.pm-talk-view').addEventListener('click', () => {
      if (t.classList.contains('editing')) return;
      t.classList.add('editing'); raw.focus();
      const s = getSelection(); s.selectAllChildren(raw); s.collapseToEnd();
    });
    raw.addEventListener('blur', () => t.classList.remove('editing'));
  });
};
