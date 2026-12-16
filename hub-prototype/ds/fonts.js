/* 글에 고를 수 있는 글꼴 목록 (메인 서비스 FONTS 에서 가져옴). 브라우저: window.FONTS / node: require
   css 가 http 로 시작하지 않으면 hub-prototype 기준 상대 경로다 (fonts/ 파일은 나중에 옮겨 온다) */
(function (root) {
  'use strict';
  const FONTS = [
    { family: 'Pretendard',         label: '프리텐다드',        css: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css' },
    { family: 'Noto Sans KR',       label: '본고딕',            css: 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;800&display=swap' },
    { family: 'KoPubWorld Dotum',   label: '코펍월드돋움',      css: 'fonts/kopubworld-dotum.css' },
    { family: 'Nanum Myeongjo',     label: '나눔명조',          css: 'https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700;800&display=swap' },
    { family: 'Noto Serif KR',      label: '본명조',            css: 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700;800&display=swap' },
    { family: 'MaruBuri',           label: '마루 부리',         css: 'fonts/maru-buri.css' },
    { family: 'Chosun Myungjo',     label: '조선일보명조',      css: 'fonts/chosun-myungjo.css' },
    { family: 'Chosun Sinmyungjo',  label: '조선신명조',        css: 'fonts/chosun-sinmyungjo.css' },
    { family: 'Bookk Myungjo',      label: '부크크명조',        css: 'fonts/bookk-myungjo.css' },
    { family: 'Ownglyph Wiseelist', label: '온글잎 현명한목록', css: 'fonts/hand-wiseelist.css' },
    { family: 'Nanum Kyuri',        label: '규리의 일기',       css: 'fonts/hand-kyuri.css' },
    { family: 'Nanum Summer',       label: '여름편지',          css: 'fonts/hand-summer.css' },
    { family: 'Nanum Chulpil',      label: '철필글씨',          css: 'fonts/hand-chulpil.css' },
    { family: 'Galmuri11',          label: '갈무리11',          css: 'fonts/galmuri.css' },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = FONTS;
  else root.FONTS = FONTS;
})(typeof window !== 'undefined' ? window : this);
