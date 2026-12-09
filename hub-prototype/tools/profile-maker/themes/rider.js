/* 라이더 테마 — 옛 motivo1_profile.html. 2단(left · right) */
(function () {
  'use strict';
  const PM = window.PM;
  const esc = PM.esc;
  const TEAMS = [
    ['RAVEN', '#17181b'], ['ARDOR', '#c81e2c'], ['ZENITH', '#8f7fd8'], ['SEIKA', '#18264a'],
    ['NOVARA', '#3c1f6e'], ['ATLAS', '#3c4a44'], ['ORIGIN', '#6b7178'], ['LIBERTY', '#8c7a55'],
    ['VECTOR', '#4f8fc0'], ['TITAN', '#cc1f7e'], ['FALCON', '#3f9a86'],
  ];

  /* 바코드: @id 로 정해지는 막대들(옛 drawBarcode 와 같은 식) */
  function barcode(s) {
    s = (s || '').trim() || 'motivo1';
    let h = 2166136261;
    for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
    const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
    let out = '', total = 0;
    while (total < 300) { const w = 1 + Math.floor(rnd() * 3), g = 1 + Math.floor(rnd() * 3); out += `<i style="width:${w}px;--g:${g}px"></i>`; total += w + g; }
    return out;
  }
  const wave = () => Array.from({ length: 18 }, (_, i) => `<i style="height:${(3 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * .41)) * 14).toFixed(2)}px"></i>`).join('');
  const numOf = shell => String(shell.no || '').trim().replace(/^#/, '');

  /* 팀 라디오: "이름: 대사" 한 줄씩 → 화자 태그 + 대사 */
  function radioView(raw) {
    const lines = String(raw || '').split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '<div class="empty">RIDER: 대사<br>CREW: 대사</div>';
    const speakers = [];
    return lines.map(l => {
      const m = l.match(/^\[?([^\]:：]{1,20})\]?\s*[:：]\s*(.+)$/);
      if (!m) return `<div class="note">${esc(l)}</div>`;
      const who = m[1].trim(); if (!speakers.includes(who)) speakers.push(who);
      return `<div class="msg${speakers.indexOf(who) % 2 ? ' b' : ''}"><span class="who">${esc(who)}</span><span class="txt">${esc(m[2])}</span></div>`;
    }).join('');
  }

  const secHead = (b, h, meta = '') => `<header class="sec-head"><span class="r-tab"></span>${h.edit(`block:${b.id}.title`, b.title, 'TITLE', 'h2')}${meta ? `<span class="r-meta">${meta}</span>` : ''}</header>`;

  const render = {
    talk(b, h, ctx) {
      const no = numOf(ctx.shell);
      return `<div class="r-radio"><div class="radio-head"><span class="r-dot"></span>${h.edit(`block:${b.id}.title`, b.title, 'TEAM RADIO', 'h2')}<span class="wave" aria-hidden="true">${wave()}</span><span class="r-chip">${no ? '#' + esc(no) : '#—'}</span></div>`
        + `<div class="radio-body"><div class="radio-view">${radioView(b.raw)}</div>${h.edit(`block:${b.id}.raw`, b.raw, 'RIDER: 대사\nCREW: 대사', 'div', 'radio-raw', { rerender: true })}</div>`
        + `<div class="radio-hint">클릭해서 편집 · "이름: 대사" 한 줄씩</div></div>`;
    },
    banner(b, h) {
      const inner = (b.live ? '<span class="live pm-over" aria-hidden="true"><i></i>LIVE</span>' : '')
        + (b.bug ? '<span class="bug pm-over" aria-hidden="true"><b>M1</b><span>MOTIVO1</span></span>' : '')
        + (b.l3 ? `<span class="l3 pm-over">${h.edit(`block:${b.id}.kind`, b.kind, 'Paddock Interview', 'span', 'r-kind')}${h.edit(`block:${b.id}.who`, b.who, '캐릭터', 'span', 'who')}${h.edit(`block:${b.id}.line`, b.line, '한마디', 'span', 'line')}</span>` : '');
      return h.photo(`block:${b.id}.photo`, b.photo, '인터뷰 화면 사진', 'image-slot banner pm-grad', inner);
    },
    /* 메인 커플: 1~3장 한 줄, 사진마다 P# 자막 */
    main(b, h) {
      return `<section>${secHead(b, h, 'Pole position')}` + h.main(b, (c, i) =>
        h.photo(`card:${b.id}:${c.id}.photo`, c.photo, '사진', 'image-slot pm-grad')
        + `<div class="caption pm-over"><span class="no">P${i + 1}</span>${h.edit(`card:${b.id}:${c.id}.title`, c.title, '이름', 'h3')}${h.edit(`card:${b.id}:${c.id}.by`, c.by, '@제작자', 'span', 'r-by')}</div>`) + '</section>';
    },
    list(b, h) {
      const items = b.items.map(i => `<article class="album" data-item="${esc(i.id)}">${h.photo(`item:${b.id}:${i.id}.photo`, i.photo, '앨범 사진', 'image-slot')}`
        + `<div class="strip"><span class="rnd pm-over"></span><div class="txt">${h.edit(`item:${b.id}:${i.id}.title`, i.title, '이름', 'h3')}${h.edit(`item:${b.id}:${i.id}.by`, i.by, '@제작자', 'p')}</div></div></article>`).join('');
      return `<section class="albums-sec">${secHead(b, h)}<div class="albums">${items}</div></section>`;
    },
  };

  function shell(doc, slots, h, ctx) {
    const p = doc.profile, s = ctx.shell, no = numOf(s);
    const serial = 'M1-2026-' + ((no.replace(/\D/g, '') || '0').padStart(4, '0').slice(-4));
    return `<div class="topbar"><div class="mark">M1</div><div class="title">MOTIVO1 WORLD CHAMPIONSHIP</div><div class="rule"></div><div class="lights" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></div></div>
<div class="checker"></div>
<div class="cols">
  <div class="col col-l">
    <div class="lanyard" aria-hidden="true"><div class="strap"><span>MOTIVO1 · MOTIVO1</span></div><div class="clip"></div></div>
    <div class="pass">
      <div class="hole"><i></i></div>
      <div class="pass-band"><div class="en">Paddock Pass</div><div class="yr">2026</div></div>
      <div class="pass-body">
        ${h.photo('profile.photo', p.photo, '프로필 사진', 'image-slot pass-photo')}
        <div class="fields">
          <div class="r-field"><small>Name</small>${h.edit('profile.name', p.name, '닉네임', 'div', 'v name')}</div>
          <div class="r-field"><small>ID</small>${h.edit('profile.handle', p.handle, '@id', 'div', 'v r-mono', { rerender: true })}</div>
          <div class="field-row">
            <div class="r-field"><small>Team</small>${h.edit('shell.rider.team', s.team, 'TEAM', 'div', 'v')}</div>
            <div class="r-field"><small>No.</small><div class="v">${h.edit('shell.rider.no', s.no, '00', 'span', 'numtag', { rerender: true })}</div></div>
          </div>
        </div>
      </div>
      ${h.edit('profile.about', p.about, 'About me.', 'div', 'pass-desc')}
      <div class="notice"><span class="notice-head">NOTICE</span>${h.edit('shell.rider.notice', s.notice, 'Notice.', 'div', 'notice-body')}</div>
      <div class="barcode" aria-hidden="true">${barcode(p.handle)}</div>
      <div class="serial"><span>${esc(serial)}</span><span>NON-TRANSFERABLE</span></div>
    </div>
    ${slots.left}
  </div>
  <div class="col col-r">${slots.right}</div>
</div>
<div class="footer"><span class="l">MOTIVO1 · 2026 WORLD GUIDE</span></div>`;
  }

  function applyPalette(sheet, doc) {
    const pal = doc.palette.rider || {};
    const accent = /^#[0-9a-f]{6}$/i.test(pal.accent || '') ? pal.accent : TEAMS[0][1];
    const v = PM.palette.teamVars(accent);
    sheet.style.setProperty('--team', v.team); sheet.style.setProperty('--team-ink', v.teamInk); sheet.style.setProperty('--team-hi', v.teamHi);
  }

  /* 그린 뒤: 앨범 글자가 한 줄에 안 들어가면 두 줄로(옛 fitAlbums), 라디오 클릭 시 원문 편집 */
  function fitAlbums(box) {
    box.classList.remove('stacked'); box.classList.add('measure');
    const over = [...box.querySelectorAll('.album .txt')].some(t => {
      const cs = getComputedStyle(t), avail = t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return t.querySelector('h3').getBoundingClientRect().width + 6 + t.querySelector('p').getBoundingClientRect().width > avail + 0.5;
    });
    box.classList.remove('measure'); box.classList.toggle('stacked', over);
  }
  function mounted(sheet, ctx) {
    const fit = () => sheet.querySelectorAll('.albums').forEach(fitAlbums);
    fit(); if (document.fonts) document.fonts.ready.then(fit);
    if (ctx.exporting) return;
    sheet.addEventListener('input', e => { if (e.target.closest('.album')) fit(); });
    sheet.querySelectorAll('.r-radio').forEach(radio => {
      const raw = radio.querySelector('.radio-raw');
      radio.querySelector('.radio-body').addEventListener('click', () => {
        if (radio.classList.contains('editing')) return;
        radio.classList.add('editing'); raw.focus();
        const sel = getSelection(); sel.selectAllChildren(raw); sel.collapseToEnd();
      });
      raw.addEventListener('blur', () => radio.classList.remove('editing'));
    });
  }

  PM.themes.rider = {
    id: 'rider', name: 'Rider', cols: 4, slots: ['left', 'right'], width: 1200, bg: '#0c0e12',
    /* 추가할 수 있는 블록. 대화는 늘 왼쪽(패스 아래), 나머지는 늘 오른쪽 */
    blocks: ['banner', 'talk', 'main', 'list'],
    slotFor: b => (b.type === 'talk' ? 'left' : 'right'),
    TEAMS, palettes: TEAMS,
    defaultBlocks: () => PM.migrate.riderDefaultBlocks(),
    defaultShell: () => ({ team: 'RAVEN', no: '9', notice: '' }),
    shell, render, applyPalette, mounted,
  };
})();
