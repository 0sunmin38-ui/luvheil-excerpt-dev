/* 옛 motivo1_profile.html 저장 → 새 문서. 브라우저: PM.migrate / node: module.exports */
(function () {
  'use strict';
  const D = typeof module !== 'undefined' && typeof require === 'function' && typeof window === 'undefined' ? require('./doc.js') : window.PM.doc;

  /* 옛 fixedEds() 순서(옛 HTML 의 contenteditable 등장 순서, 앨범 제외). 값 = [새 자리, 옛 기본 글자] */
  const RIDER_FIXED_MAP = [
    ['profile.name', '닉네임'], ['profile.handle', '@id'], ['shell.team', null], ['shell.no', null],
    ['profile.about', null], ['shell.notice', null], ['talk.raw', 'RIDER: 내용\nCREW CHIEF: 내용'],
    ['banner.who', '캐릭터'], ['banner.line', '한마디'], ['card0.title', '이름'], ['card0.by', '@제작자'],
  ];
  /* 옛 fixedSlots() 순서: f0 패스 사진 · f1 배너 · f2 메인 · f3 샷1 · f4 샷2 */
  const RIDER_PHOTO_MAP = ['profile', 'banner', 'card0', 'card1', 'card2'];
  const HIDE = { 'hide-live': 'live', 'hide-bug': 'bug', 'hide-l3': 'l3' };

  function riderDefaultBlocks() {
    /* 라이더: 대화는 늘 왼쪽, 나머지는 오른쪽(테마가 정함) */
    const talk = D.newBlock('talk');
    const banner = D.newBlock('banner');
    const collage = D.newBlock('main'); collage.cards = [D.newCard(), D.newCard(), D.newCard()];
    const list = D.newBlock('list'); list.title = 'Standings';
    return [talk, banner, collage, list];
  }

  const parse = s => { try { return typeof s === 'string' ? JSON.parse(s) : null; } catch (e) { return null; } };
  const clean = (v, def) => (typeof v !== 'string' || v === def ? '' : v);

  function fromRider({ text, team, photos }) {
    const blocks = riderDefaultBlocks();
    const doc = D.createDoc('rider', blocks);
    doc.shell.rider = { team: 'RAVEN', no: '9', notice: '' };
    const [talk, banner, collage, list] = blocks;
    const pid = k => (photos && photos.has(k) && photos.get(k) && photos.get(k).src ? 'old:' + k : null);
    const st = parse(text);
    const t = parse(team);
    if (Array.isArray(t) && typeof t[0] === 'string' && /^#[0-9a-f]{6}$/i.test(t[1] || '')) doc.palette.rider = { team: t[0], accent: t[1] };

    if (st && typeof st === 'object') {
      (Array.isArray(st.fixed) ? st.fixed : []).forEach((v, i) => {
        const m = RIDER_FIXED_MAP[i]; if (!m || typeof v !== 'string') return;
        const val = clean(v, m[1]); const [where, field] = m[0].split('.');
        if (where === 'profile') doc.profile[field] = val;
        else if (where === 'shell') doc.shell.rider[field] = val;
        else if (where === 'talk') talk[field] = val;
        else if (where === 'banner') banner[field] = val;
        else if (where === 'card0') collage.cards[0][field] = val;
      });
      if (Array.isArray(st.albums)) list.items = st.albums.filter(a => a && typeof a === 'object').map(a => ({
        id: typeof a.id === 'string' && a.id ? a.id : D.uid(), photo: pid('a' + a.id), title: clean(a.t, '이름'), by: clean(a.c, '@제작자'),
      }));
      (Array.isArray(st.hide) ? st.hide : []).forEach(h => { if (HIDE[h]) banner[HIDE[h]] = false; });
    }
    RIDER_PHOTO_MAP.forEach((where, i) => {
      const id = pid('f' + i); if (!id) return;
      if (where === 'profile') doc.profile.photo = id;
      else if (where === 'banner') banner.photo = id;
      else collage.cards[+where.slice(4)].photo = id;
    });
    return doc;
  }

  const api = { RIDER_FIXED_MAP, RIDER_PHOTO_MAP, riderDefaultBlocks, fromRider };
  if (typeof window !== 'undefined') (window.PM ||= {}).migrate = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
