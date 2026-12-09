/* album 테마(옛 music). 1단: 맨 위 배너(첫 블록일 때) → 커버 + 닉네임·아이디·소개 → 파형(늘 프로필 바로 아래) → 블록 */
(function () {
  'use strict';
  const PM = window.PM, esc = PM.esc, D = PM.doc;
  const WAVE = Array.from({ length: 115 }, (_, i) => `<i style="height:${(5 + Math.abs(Math.sin(i * 2.3) * Math.cos(i * .37)) * 27).toFixed(2)}px"></i>`).join('');
  const WAVE_ROW = `<div class="wave-row" aria-hidden="true"><div class="wave">${WAVE}</div><div class="wave-marks"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3C10.9 19.6 3 14.8 3 9.1 3 3.5 9.4 2.4 12 6.5c2.6-4.1 9-3 9 2.6 0 5.7-7.9 10.5-9 11.2Z" fill="currentColor"/></svg></div></div>`;

  function defaultBlocks() {
    const banner = D.newBlock('banner');
    const main = D.newBlock('main'); main.title = 'Main';
    const albums = D.newBlock('list'); albums.items = Array.from({ length: 6 }, () => ({ id: D.uid(), photo: null, title: '', by: '' }));
    return [banner, main, albums];
  }
  const head = (b, h, meta = '') => `<header class="section-title">${h.edit(`block:${b.id}.title`, b.title, 'TITLE', 'h2')}${meta ? `<span>${meta}</span>` : ''}</header>`;
  const render = {
    /* 배너는 늘 있고, 사진은 고를 때만. 사진이 없으면 테마 색 배너(PNG 도 그대로) */
    banner(b, h, ctx) {
      const bind = `block:${b.id}.photo`;
      if (b.photo) return h.photo(bind, b.photo, '배너 사진', 'banner image-slot pm-grad');
      return `<div class="banner t-banner-tone">${ctx.exporting ? '' : `<button type="button" class="t-banner-pick" data-pick="${esc(bind)}">＋ 배너 사진</button>`}</div>`;
    },
    main(b, h) {
      return `<section class="t-main">${head(b, h)}` + h.main(b, c => h.photo(`card:${b.id}:${c.id}.photo`, c.photo, '사진', 'image-slot main-photo')
        + `<div class="main-caption">${h.edit(`card:${b.id}:${c.id}.title`, c.title, '커플링', 'h3')}${h.edit(`card:${b.id}:${c.id}.by`, c.by, '@제작자', 'span')}</div>`, 'main-card') + '</section>';
    },
    list(b, h) {
      const items = b.items.map(i => `<article class="album pm-grad" data-item="${esc(i.id)}">${h.photo(`item:${b.id}:${i.id}.photo`, i.photo, '사진', 'image-slot')}${h.edit(`item:${b.id}:${i.id}.title`, i.title, '이름', 'h3', 'pm-over')}${h.edit(`item:${b.id}:${i.id}.by`, i.by, '제작자', 'p', 'pm-over')}</article>`).join('');
      return `<section class="album-section">${head(b, h, 'FAVORITES')}<div class="albums">${items}</div></section>`;
    },
    talk(b, h) { return `<section class="t-talk">${PM.bubbles(b, h)}</section>`; },
  };

  function shell(doc, slots, h, ctx) {
    const p = doc.profile, parts = ctx.parts.slice();
    const top = parts[0] && parts[0].type === 'banner' ? parts.shift().html : '';
    return `<main class="sheet">${top}<section class="hero">${h.photo('profile.photo', p.photo, '앨범 커버', 'image-slot t-cover')}<div class="hero-content">${h.edit('profile.name', p.name, '닉네임', 'h1')}${h.edit('profile.handle', p.handle, '@id', 'div', 'profile-id')}${h.edit('profile.about', p.about, '간단한 소개', 'p', 't-intro')}</div></section>${WAVE_ROW}${parts.map(x => x.html).join('')}<div class="t-end" aria-hidden="true"></div></main>`;
  }

  PM.themes.album = {
    id: 'album', name: 'Album', cols: 4, slots: ['main'], width: 720, bg: '#191919',
    blocks: ['banner', 'talk', 'main', 'list'],
    palettes: PM.palette.TONE_PRESETS, defaultTone: 'pink',
    defaultBlocks, defaultShell: () => ({}),
    shell, render,
    applyPalette(sheet, doc) { PM.palette.applyTones(sheet, doc.palette.album, 'pink'); },
    mounted(sheet, ctx) { if (!ctx.exporting) PM.talkToggle(sheet); },
  };
})();
