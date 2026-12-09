/* mac 테마(옛 browser_room). 1단: 왼쪽 프로필 창은 껍데기, 오른쪽 갤러리에 블록(대화 · 메인 커플 · 앨범) */
(function () {
  'use strict';
  const PM = window.PM, esc = PM.esc, D = PM.doc;
  const LIGHTS = '<span class="popup-lights" aria-hidden="true"><i></i><i></i><i></i></span>';

  function defaultBlocks() {
    /* 옛 갤러리를 둘로: 위 메인 커플(큰 사진 2장), 아래 앨범(작은 칸 4개) */
    const main = D.newBlock('main'); main.title = '';
    const albums = D.newBlock('list'); albums.title = '';
    albums.items = Array.from({ length: 4 }, () => ({ id: D.uid(), photo: null, title: '', by: '' }));
    return [main, albums];
  }
  const render = {
    main(b, h) {
      return h.main(b, c => h.photo(`card:${b.id}:${c.id}.photo`, c.photo, '사진', 'image-slot main-photo')
        + `<div class="main-caption pm-over">${h.edit(`card:${b.id}:${c.id}.title`, c.title, '제목', 'h3')}${h.edit(`card:${b.id}:${c.id}.by`, c.by, '설명', 'span')}</div>`, 'main-card pm-grad');
    },
    list(b, h) {
      const items = b.items.map(i => `<article class="album pm-grad" data-item="${esc(i.id)}">${h.photo(`item:${b.id}:${i.id}.photo`, i.photo, '사진', 'image-slot')}<div class="album-caption pm-over">${h.edit(`item:${b.id}:${i.id}.title`, i.title, '이름', 'h3')}${h.edit(`item:${b.id}:${i.id}.by`, i.by, '제작자', 'p')}</div></article>`).join('');
      return `<div class="pm-list-grid">${items}</div>`;
    },
    talk(b, h) { return `<div class="about-card pm-mac-talk"><div class="about-heading">${LIGHTS}</div>${PM.bubbles(b, h)}</div>`; },
  };

  function shell(doc, slots, h, ctx) {
    const p = doc.profile, s = ctx.shell;
    return `<div class="desktop-surface"><main class="sheet">
<div class="browser-top"><div class="traffic-lights" aria-hidden="true"><i></i><i></i><i></i></div>${h.edit('shell.mac.title', s.title, '창 제목', 'div', 'window-title')}</div>
<div class="browser-panel"><div class="browser-nav"><div class="nav-arrows" aria-hidden="true"><span class="browser-icon"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></span><span class="browser-icon"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></span></div><div class="address-wrap"><span class="browser-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span>${h.edit('shell.mac.address', s.address, '주소를 입력하세요', 'div', 'address')}</div><div class="nav-actions" aria-hidden="true"><span class="browser-icon"><svg viewBox="0 0 24 24"><path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg></span><span class="browser-icon"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg></span></div></div></div>
<div class="room-content"><section class="profile-panel"><div class="identity"><div class="identity-heading">${LIGHTS}</div><div class="profile-header" aria-hidden="true"></div>${h.photo('profile.photo', p.photo, '프로필 사진', 'image-slot t-cover')}${h.edit('profile.name', p.name, '이름', 'h1')}${h.edit('profile.handle', p.handle, '@아이디', 'div', 'profile-id')}</div><div class="about-card"><div class="about-heading">${LIGHTS}</div><div class="about-copy">${h.edit('profile.about', p.about, '프로필 내용을 입력하세요', 'div')}</div></div></section>
<section class="gallery" aria-label="이미지 갤러리">${slots.main}</section></div>
</main></div>`;
  }

  PM.themes.mac = {
    id: 'mac', name: 'Mac', cols: 4, slots: ['main'], width: 1080, bg: '#e6e7e9',
    blocks: ['talk', 'main', 'list'],
    palettes: PM.palette.TONE_PRESETS, defaultTone: 'gray',
    defaultBlocks, defaultShell: () => ({ title: '', address: '' }),
    shell, render,
    applyPalette(sheet, doc) { PM.palette.applyTones(sheet, doc.palette.mac, 'gray'); },
    mounted(sheet, ctx) { if (!ctx.exporting) PM.talkToggle(sheet); },
  };
})();
