/* Run with: agent-browser --session pm open "http://127.0.0.1:8766/hub-prototype/tools/profile-maker/index.html" && agent-browser --session pm eval --stdin < tests/profile-maker/browser/render.js */
(async () => {
  const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
  const D = PM.doc, S = PM.store;
  const mount = document.createElement('div'); document.body.append(mount);
  try {
    // 1) 새 라이더 문서: 블록 4개, 메인 커플 3장 한 줄, 대화만 왼쪽
    const doc = D.createDoc('rider', PM.themes.rider.defaultBlocks()); PM.ensureShell(doc);
    await PM.render(doc, mount);
    assert(mount.querySelectorAll('.pm-sheet.theme-rider [data-block]').length === 4, '블록 4개');
    const col = doc.blocks.find(b => b.type === 'main');
    assert(mount.querySelector('.pm-main.n-3') && mount.querySelectorAll('.pm-main>[data-card]').length === 3, '메인 커플 3장');
    const tops = [...mount.querySelectorAll('.pm-main>[data-card]')].map(e => Math.round(e.getBoundingClientRect().top));
    assert(new Set(tops).size === 1, '한 줄');
    const r0 = mount.querySelector('.pm-main>[data-card]').getBoundingClientRect();
    assert(r0.height < r0.width, '가로형(위아래로 길지 않음)');
    assert(mount.querySelector('.pm-b-talk').closest('.col-l') && mount.querySelector('.pm-b-banner').closest('.col-r'), '대화 왼쪽, 나머지 오른쪽');
    doc.blocks.find(b => b.type === 'talk').slot = 'right'; await PM.render(doc, mount);
    assert(mount.querySelector('.pm-b-talk').closest('.col-l'), '옛 slot 값은 무시(대화는 늘 왼쪽)');

    // 2) 사용자 글자는 실행되지 않음
    doc.profile.name = '<img src=x onerror="window.__pwn=1">';
    await PM.render(doc, mount);
    assert(!mount.querySelector('.r-field img') && mount.querySelector('[data-bind="profile.name"]').textContent === doc.profile.name, '이스케이프');

    // 3) 색 변수는 시트에만
    doc.palette.rider = { team: 'ARDOR', accent: '#c81e2c' };
    await PM.render(doc, mount);
    assert(mount.firstElementChild.style.getPropertyValue('--team') === '#c81e2c', '시트에 팀 색');
    assert(document.documentElement.style.getPropertyValue('--team') === '', '루트에는 안 씀');

    // 4) 빠른 연속 렌더: 오래된 사진 응답이 새 시트에 붙지 않음
    const id = await S.putPhoto({ src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', x: 0, y: 0, s: 1 });
    const withPhoto = structuredClone(doc); withPhoto.profile.photo = id;
    const noPhoto = structuredClone(doc);
    await Promise.all([PM.render(withPhoto, mount), PM.render(noPhoto, mount)]);
    assert(!mount.querySelector('.pm-photo img'), '오래된 사진 안 붙음');
    await PM.render(withPhoto, mount);
    assert(mount.querySelector('[data-bind="profile.photo"] img'), '최신 렌더는 사진 붙음');
    await S.deletePhoto(id);

    // 5) 내보내기: 사진 없는 콜라주·빈 목록은 빠지고 글자 칸은 편집 불가
    await PM.render(doc, mount, { exporting: true });
    assert(!mount.querySelector('.pm-b-main') && !mount.querySelector('.pm-b-list'), '빈 콜라주·목록 숨김');
    assert(!mount.querySelector('[contenteditable]') && !mount.querySelector('.pm-plus'), '편집 표시 없음');
    await PM.render(doc, mount);
    assert(mount.querySelector('.pm-b-main'), '편집으로 돌아오면 다시 보임');

    // 6) 이 테마에서 못 쓰는 블록(글)은 숨기고 문서에는 보관. PNG 에서 사진 없는 카드는 빠짐
    const t = D.addBlock(doc, 'text'); await PM.render(doc, mount);
    assert(!mount.querySelector(`[data-block="${t.id}"]`) && D.findBlock(doc, t.id), '못 쓰는 블록 숨김·보관');
    const pid = await S.putPhoto({ src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', x: 0, y: 0, s: 1 });
    col.cards[1].photo = pid; await PM.render(doc, mount, { exporting: true });
    assert(mount.querySelectorAll('.pm-main>[data-card]').length === 1 && mount.querySelector('.pm-main.n-1'), 'PNG: 사진 있는 카드만');
    await S.deletePhoto(pid);
    return 'ok';
  } finally { mount.remove(); }
})();
