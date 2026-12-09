/* 색 계산: 라이더 팀 색 파생값, 룸·뮤직 색상 돌리기. 브라우저: PM.palette / node: module.exports */
(function () {
  'use strict';
  const rgbOf = hex => { let v = String(hex).replace('#', ''); if (v.length <= 4) v = [...v].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16)); };
  /* 옛 applyTeam: 밝으면 글자 검정, 아주 어두우면 강조색을 밝은 회색, 어두운 색은 흰색과 반쯤 섞음 */
  function teamVars(hex) {
    const rgb = rgbOf(hex), L = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    const mix = t => '#' + rgb.map(c => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0')).join('');
    return { team: hex, teamInk: L > 0.6 ? '#0c0e12' : '#fff', teamHi: L < 0.12 ? '#f2f2f2' : Math.max(...rgb) < 150 ? mix(0.5) : hex };
  }
  function hueOf(hex) {
    const [r, g, b] = rgbOf(hex).map(c => c / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!d) return 0;
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60; return h < 0 ? h + 360 : h;
  }
  /* 옛 applyPalette: hsla(새 색상, 원래 채도, 원래 밝기, 원래 알파) */
  function toneVar(hex, hue, gray = false) {
    let v = String(hex).replace('#', ''); if (v.length <= 4) v = [...v].map(c => c + c).join('');
    const [r, g, b] = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    const a = v.length === 8 ? parseInt(v.slice(6, 8), 16) / 255 : 1;
    return `hsla(${hue},${gray ? 0 : s * 100}%,${l * 100}%,${a})`;
  }
  /* 룸·뮤직 공용: 옛 파일의 --tone-* 색 목록과 프리셋 */
  const TONES = ["#00000006", "#00000008", "#0000000a", "#00000014", "#0002", "#0008", "#171717", "#17171725", "#191919", "#211b17", "#211d19", "#222", "#222220", "#23252a", "#242024", "#242421", "#262226", "#272127", "#272725", "#2b2b28", "#2b2b4512", "#2e252c", "#30232c70", "#30282e", "#30302c", "#343430", "#34343c", "#352c33", "#35332b", "#373730", "#382b24", "#383835", "#39232b30", "#393935", "#393936", "#3a3a34", "#3b3b35", "#3c2e37", "#3e323a", "#3e3e38", "#40243618", "#41413b", "#44333d", "#45453f", "#47313d08", "#48343f", "#484840", "#49303944", "#49313b0c", "#494047", "#50444b", "#51404a", "#51404b", "#51434a", "#53515f", "#565651", "#575052", "#582e22", "#5a3b4b", "#5b2e4208", "#5c344617", "#5c4652", "#5f4252", "#6044529c", "#624553", "#62455500", "#634554", "#64405004", "#656571", "#66545b", "#67627d18", "#68515e", "#69374b0a", "#6e4b5e", "#70405518", "#715b64", "#72726b", "#737184", "#73747c", "#75546735", "#777083", "#777580", "#777780", "#78556805", "#787482", "#787683", "#7b798a", "#7c7b74", "#7e7d8b", "#7f6873", "#80596b", "#806875", "#806a75", "#806b75", "#849171", "#855c72", "#868175", "#87806f", "#879473", "#88767e", "#88816f", "#898391", "#8a717b", "#8a737e", "#8a91bb", "#8c687a", "#8c8c96", "#8d7e85", "#8d8676", "#8d88a8", "#8e6b7e", "#8e6e7a", "#8e7381", "#909197", "#918ba5", "#91918b", "#91a176", "#926d7e", "#929087", "#92928e", "#96858d", "#9690a0", "#969286", "#9895a4", "#997689", "#99818c", "#9997a5", "#9997a6", "#9a7389", "#9b7389", "#9c6682", "#9c7688", "#9c8991", "#9e6884", "#9e8792", "#9eae84", "#9f7e90", "#a09ca9", "#a1748a12", "#a17d8f", "#a18a96", "#a28c95", "#a2989b", "#a29baa", "#a29c8d", "#a2ad91", "#a2b183", "#a36e8710", "#a36f8815", "#a3768b0a", "#a5b18d", "#a66d89", "#a6b194", "#a7819510", "#a8708d", "#a88a9a", "#a8a0b6", "#a8b58f", "#aa7c8e", "#aa8498", "#aa8f9b", "#aaa2b4", "#aaa2bc", "#aaa69a", "#ab8e9d", "#ab8e9e", "#ad8b9b0a", "#adada5", "#ae8b9f", "#af779011", "#af8e9f", "#b08698", "#b08b9b", "#b092a2", "#b095a3", "#b09ba4", "#b17e97", "#b1859c", "#b1869b", "#b2919f", "#b293a3", "#b2acbc", "#b2c18e", "#b37998", "#b3889a08", "#b38a9d", "#b38a9e", "#b3b1c3", "#b4839c", "#b4879b", "#b490a1", "#b490a2", "#b49aa7", "#b49ba9", "#b4b0a5", "#b57b95", "#b57f94", "#b5819807", "#b58b9f", "#b59aa8", "#b59fa9", "#b5a2ac", "#b5b6cd", "#b6809a", "#b68b9f", "#b6a28c", "#b88c9f", "#b89aa8", "#b89aaa", "#b89ba8", "#b8b3a5", "#b97c9510", "#b9809910", "#b98ba0", "#ba89a1", "#ba9aab", "#bac4d8", "#bc7d97", "#bc809f", "#bc8da2", "#bca2ae", "#bd8ba5", "#bd8fa2", "#bd91a6", "#bd98ab", "#be83a0", "#be91a6", "#be96ac", "#be9ba9", "#bf86a2", "#bf88a4", "#bf90a7", "#bf9dae", "#c2acb8", "#c384a3", "#c38fa9", "#c39aad", "#c3acb7", "#c48ba8", "#c499ae", "#c49aaf", "#c4bfae", "#c58da7", "#c5abb8", "#c5d1b0", "#c68ca8", "#c7889b", "#c78eaa", "#ca92ad", "#cba1b4", "#cbcbd4", "#cda0b5", "#cf88ab", "#cfa4b9", "#cfacbc", "#d0a3b8", "#d1a3ba", "#d1a5bb", "#d1d0c8", "#d1ddc0", "#d2cbbb", "#d3ddc1", "#d493b1", "#d497b3", "#d4a2b9", "#d4a7b9", "#d4cfe5", "#d4d3cc", "#d5a3bb", "#d5d2df", "#d6a0bb", "#d6a3b9", "#d6a5b9", "#d6bcb0", "#d6d2e1", "#d6d3c6", "#d6dfc366", "#d7c2ca60", "#d7d7e2", "#d8d3c5", "#d8d4c7", "#d995b4", "#d99dbb", "#d9d9e1", "#dcdce5", "#dce4ce", "#deddea", "#dedee8", "#dfe7d1", "#e0ced5", "#e0e7d5", "#e1e1e5", "#e1e5ed", "#e1e7d5", "#e1e8d5", "#e2a7bf", "#e2a9c4", "#e2aec6", "#e2e5eb", "#e2e6ed", "#e2e7d7", "#e3aac5", "#e3e8d8", "#e3ebd6", "#e4e4ee", "#e4e7ef", "#e59bb8", "#e5ced7", "#e5d7de", "#e6ccd9", "#e7d7de", "#e7dce3", "#e7e4da", "#e7e5ec", "#e7e7ec", "#e7e7ee", "#e8bed2", "#e8cedb", "#e8e3d3", "#e8e7ee", "#e8e7f1", "#e8ecdE", "#e8f0d8", "#e9acc5", "#e9d6df77", "#e9dade", "#e9e4ec", "#e9e8e1", "#e9e8ee", "#ead1dd", "#ead8df", "#ead9e2", "#eadce2", "#eadde3", "#eadde5", "#eaf0df", "#ebd7e0", "#ecc4d7", "#edbed4", "#edc5d6", "#edcbd9", "#edcfdd", "#edcfdd88", "#edd4df", "#eddcda", "#eddce4", "#eddee4", "#edf1e4", "#eedfe6", "#eee", "#eee2e8", "#eee9db35", "#eeece3", "#efb4cb", "#efd0de", "#efd4df", "#efd5e1", "#efd9e3", "#efdae4", "#efdce5", "#efdee5", "#f0bfd3", "#f0c9dc", "#f0cddd", "#f0cfdf", "#f0d2e0", "#f0d3df", "#f0d5e2", "#f0dce5", "#f0dce6", "#f0e0e9", "#f0e1e8", "#f0e6ed", "#f0eef4", "#f0f0f5", "#f1cedd", "#f1cede", "#f1d3df", "#f1d5e2", "#f1d6e2", "#f1d9e3", "#f1dbe5", "#f1dce5", "#f1dce6", "#f1e0e8", "#f1e3e9", "#f1e4eb", "#f1e9ec", "#f1eee3", "#f2d8e5", "#f2dae6", "#f2dce5", "#f2dde7", "#f2dfe8", "#f2e0e9", "#f2e1e9", "#f2e3ea", "#f2e4eb", "#f3f0e6", "#f3f1e9", "#f3f6eb", "#f4d6e3", "#f4d8e4", "#f4e1e9", "#f4e5ec", "#f5d4e3", "#f5d5e4", "#f5dce7", "#f5e0e9", "#f5e3ec", "#f5e9e8", "#f5f4f0", "#f6d9e6", "#f7c6dc", "#f7dce7", "#f7e0ea", "#f7e3ec", "#f7e6ed", "#f7e6ee", "#f7f9f2", "#f8e1eb", "#f8e1ec", "#f8e5ed", "#f8e5ee", "#f8e9f0", "#f8edf3", "#f8f8fb", "#f9e8ee", "#f9e8f0", "#f9edf2", "#f9f7ff", "#faeff4", "#fafafa", "#fbe5ee", "#fbe7f0", "#ff5b35", "#ff613b", "#ff633e", "#ff7959", "#ff8a66", "#ffe2ee", "#ffedf5", "#fff", "#fff0f5", "#fff0f6", "#fff1f6", "#fff2f6", "#fff2f630", "#fff2f6a1", "#fff2f7", "#fff2f9ed", "#fff4f6", "#fff4f900", "#fff5f9", "#fff5fa", "#fff6df", "#fff6fa", "#fff7fa", "#fff7fbc9", "#fff8", "#fff8fb", "#fff8fc", "#fff8fce3", "#fff9", "#fff9fb", "#fff9fc", "#fff9fccc", "#fffafa", "#fffafbe8", "#fffafbea", "#fffafc", "#fffafd", "#fffbfc", "#fffbfd", "#fffcfd", "#fffdfd", "#ffffff04", "#ffffff06", "#ffffff0b", "#ffffff15", "#ffffff20", "#ffffff50", "#ffffff60", "#ffffff80", "#ffffff90", "#ffffff99", "#ffffffa8", "#ffffffaa", "#ffffffb0", "#ffffffc0", "#ffffffdd"];
  const TONE_PRESETS = [['pink', '핑크', '#e9acc5', null], ['blue', '블루', '#a6c9e9', 210], ['mint', '민트', '#acd8c6', 155], ['lavender', '라벤더', '#c5b4e4', 270], ['peach', '피치', '#edb99c', 25], ['gray', '모노', '#b5b5b5', 0]];
  const ROOM_HUES = { pink: 335, blue: 210, mint: 165, lavender: 244, peach: 23, gray: 0 };
  /* sel = {key} 또는 {hue}. 시트 요소에만 변수를 쓴다 */
  function applyTones(el, sel, fallbackKey) {
    const preset = TONE_PRESETS.find(t => t[0] === (sel && sel.key)) || (sel && typeof sel.hue === 'number' ? null : TONE_PRESETS.find(t => t[0] === fallbackKey));
    const hue = preset ? preset[3] : sel.hue, gray = !!preset && preset[0] === 'gray';
    el.style.setProperty('--room-hue', preset ? ROOM_HUES[preset[0]] : Math.round(hue));
    el.style.setProperty('--room-sat', gray ? '0%' : '76%');
    for (const hex of TONES) {
      const prop = '--tone-' + hex.slice(1);
      if (hue == null) el.style.removeProperty(prop); else el.style.setProperty(prop, toneVar(hex, hue, gray));
    }
  }
  const api = { teamVars, hueOf, toneVar, TONES, TONE_PRESETS, ROOM_HUES, applyTones };
  if (typeof window !== 'undefined') (window.PM ||= {}).palette = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
