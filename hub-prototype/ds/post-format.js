/* 글 형식: 붙여넣기 → 블록, 서식 기호 → 태그, 글 → HTML. 브라우저: window.PostFormat / node: require */
(function (root) {
  'use strict';
  const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => MAP[c]);
  const HL_DEFAULT = '#FFE38A';
  const HL_RE = /==(?:\[(hl[123])?(#[0-9A-Fa-f]{6})?\])?([\s\S]+?)==/g;

  /* 줄마다 판정: `이름 : 글`(콜론 앞 1~10자) = 대사, 나머지 = 지문, 빈 줄은 버림 */
  function parsePaste(text) {
    const out = [];
    String(text == null ? '' : text).split(/\r\n|\r|\n/).forEach(raw => {
      if (!raw.trim()) return;
      const m = /^\s*([^:：]{1,10}?)\s*[:：]\s*(.*)$/.exec(raw);
      out.push(m ? { t: 'line', who: m[1], text: m[2] } : { t: 'line', who: '', text: raw.trim() });
    });
    return out;
  }

  /* main 의 applyInline 과 같은 순서: *** → ** → * → ~~ → ++ → == → [#] */
  function inline(text) {
    let t = esc(text);
    t = t.replace(/\*\*\*([^*]+)\*\*\*/g, '<b><i>$1</i></b>');
    t = t.replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>');
    t = t.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<i>$1</i>');
    t = t.replace(/~~([^~]+)~~/g, '<s>$1</s>');
    t = t.replace(/\+\+([\s\S]+?)\+\+/g, '<u>$1</u>');
    t = t.replace(HL_RE, (w, kind, hex, body) =>
      `<mark class="hl ${kind || 'hl2'}" style="--hl:${hex ? hex.toUpperCase() : HL_DEFAULT}">${body}</mark>`);
    t = t.replace(/\[#([0-9A-Fa-f]{6})\]([\s\S]*?)\[\/\]/g, '<span style="color:#$1">$2</span>');
    return t;
  }

  /* 서식 기호를 걷은 글자(이스케이프 안 함 — 글자 그대로 쓰는 곳용) */
  function plain(text) {
    let t = String(text == null ? '' : text);
    t = t.replace(/\*\*\*([^*]+)\*\*\*/g, '$1');
    t = t.replace(/\*\*([\s\S]+?)\*\*/g, '$1');
    t = t.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '$1');
    t = t.replace(/~~([^~]+)~~/g, '$1');
    t = t.replace(/\+\+([\s\S]+?)\+\+/g, '$1');
    t = t.replace(HL_RE, (w, k, h, body) => body);
    t = t.replace(/\[#[0-9A-Fa-f]{6}\]([\s\S]*?)\[\/\]/g, '$1');
    return t;
  }

  function renderPost(post, opts) {
    const base = (opts && opts.base) || '';
    const rows = ((post && post.blocks) || []).map(b => {
      if (b.t === 'image') return `<figure class="pimg"><img src="${esc(base + b.src)}" alt="${esc(b.alt)}" loading="lazy"></figure>`;
      const narr = b.who ? '' : ' narr';
      return `<div class="pl${narr}"><span class="who">${esc(b.who)}</span><span class="say">${inline(b.text)}</span></div>`;
    });
    return `<div class="post-body">${rows.join('')}</div>`;
  }

  /* 빈 값(빈 글자·null·undefined)은 defaults */
  function typeVars(type, defaults) {
    const pick = k => (type && type[k] !== '' && type[k] != null) ? type[k] : defaults[k];
    return `--post-font:${pick('font')};--post-track:${pick('tracking')}em;--post-lead:${pick('leading')};--post-width:${pick('width')}px`;
  }

  function logLines(post) {
    return ((post && post.blocks) || [])
      .filter(b => b.t === 'line')
      .map(b => plain(b.text))
      .filter(s => s.trim());
  }

  const api = { parsePaste, inline, plain, renderPost, typeVars, logLines, esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PostFormat = api;
})(typeof window !== 'undefined' ? window : this);
