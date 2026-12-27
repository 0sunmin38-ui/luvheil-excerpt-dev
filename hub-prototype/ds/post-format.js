/* 글 형식: 붙여넣기 → 블록, 서식 기호 → 태그, 글 → HTML. 브라우저: window.PostFormat / node: require */
(function (root) {
  'use strict';
  const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => MAP[c]);
  const HL_DEFAULT = '#FFE38A';
  const HL_RE = /==(?:\[(hl[123])?(#[0-9A-Fa-f]{6})?\])?([\s\S]+?)==/g;

  /* 줄마다 판정: `이름 : 글`(콜론 앞 1~10자) = 대사, 나머지 = 지문, 빈 줄은 버림.
     opts.post (글 붙여 넣기): ``` 로 감싼 줄 = 코드 블록(글자 그대로), 빈 줄 없이 이어진 지문 줄 = 한 지문(줄바꿈 유지),
     --- (또는 *** · ___) 만 있는 줄 = 구분선, 빈 줄 두 개 이상 = 여백 한 칸 */
  function parsePaste(text, opts) {
    const post = !!(opts && opts.post);
    const out = [];
    let code = null, prevNarr = false, blanks = 0;
    const gap = () => { if (post && blanks >= 2 && out.length) out.push({ t: 'space' }); blanks = 0; };
    String(text == null ? '' : text).split(/\r\n|\r|\n/).forEach(raw => {
      if (post && /^\s*```/.test(raw)) {
        if (code) { out.push({ t: 'code', text: code.join('\n') }); code = null; }
        else { gap(); code = []; }
        prevNarr = false;
        return;
      }
      if (code) { code.push(raw); return; }
      if (!raw.trim()) { prevNarr = false; blanks++; return; }
      gap();
      if (post && /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(raw)) { out.push({ t: 'rule' }); prevNarr = false; return; }
      const m = /^\s*([^:：]{1,10}?)\s*[:：]\s*(.*)$/.exec(raw);
      if (m) { out.push({ t: 'line', who: m[1], text: m[2] }); prevNarr = false; return; }
      if (post && prevNarr) out[out.length - 1].text += '\n' + raw.trim();
      else out.push({ t: 'line', who: '', text: raw.trim() });
      prevNarr = true;
    });
    if (code) out.push({ t: 'code', text: code.join('\n') });
    return out;
  }

  /* `코드` 는 서식 없이 글자 그대로, 나머지는 main 의 applyInline 과 같은 순서: *** → ** → * → ~~ → ++ → == → [#] → <small> */
  const CODE_RE = /(`[^`\n]+`)/;
  /* opts.paren: 괄호 ( ) · （ ） 로 싼 부분(괄호 포함)을 <small> 로. 이미 <small> 안이거나 `코드` 안이면 그대로 */
  function inline(text, opts) {
    const paren = !!(opts && opts.paren);
    return String(text == null ? '' : text).split(CODE_RE)
      .map((part, i) => i % 2 ? `<code>${esc(part.slice(1, -1))}</code>` : marks(part, paren)).join('');
  }
  const PAREN_RE = /[(（][^()（）\n]*[)）]/g;
  const smallParens = t => t.split(/(&lt;small&gt;[\s\S]*?&lt;\/small&gt;)/i)
    .map((s, i) => i % 2 ? s : s.replace(PAREN_RE, m => `&lt;small&gt;${m}&lt;/small&gt;`)).join('');
  function marks(text, paren) {
    let t = esc(text);
    if (paren) t = smallParens(t);
    t = t.replace(/\*\*\*([^*]+)\*\*\*/g, '<b><i>$1</i></b>');
    t = t.replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>');
    t = t.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<i>$1</i>');
    t = t.replace(/~~([^~]+)~~/g, '<s>$1</s>');
    t = t.replace(/\+\+([\s\S]+?)\+\+/g, '<u>$1</u>');
    t = t.replace(HL_RE, (w, kind, hex, body) =>
      `<mark class="hl ${kind || 'hl2'}" style="--hl:${hex ? hex.toUpperCase() : HL_DEFAULT}">${body}</mark>`);
    t = t.replace(/\[#([0-9A-Fa-f]{6})\]([\s\S]*?)\[\/\]/g, '<span style="color:#$1">$2</span>');
    t = t.replace(SMALL_ESC_RE, '<small>$1</small>');
    return t;
  }
  const SMALL_ESC_RE = /&lt;small&gt;([\s\S]*?)&lt;\/small&gt;/gi;
  const SMALL_RE = /<small>([\s\S]*?)<\/small>/gi;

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
    t = t.replace(SMALL_RE, '$1');
    t = t.replace(/`([^`\n]+)`/g, '$1');
    return t;
  }

  function renderPost(post, opts) {
    const base = (opts && opts.base) || '';
    const io = { paren: !!(post && post.type && post.type.paren === true) };
    /* 대사 색: type.colors = { 이름: '#RRGGBB', '': 지문 색 } */
    const colors = (post && post.type && post.type.colors) || {};
    const tint = who => { const c = colors[who || '']; return /^#[0-9A-Fa-f]{6}$/.test(c || '') ? ` style="color:${c}"` : ''; };
    const rows = ((post && post.blocks) || []).map(b => {
      if (b.t === 'image') return `<figure class="pimg"><img src="${esc(base + b.src)}" alt="${esc(b.alt)}" loading="lazy"></figure>`;
      if (b.t === 'space') return '<div class="pspace" aria-hidden="true"></div>';
      if (b.t === 'rule') return '<hr class="prule">';
      if (b.t === 'code') return `<pre class="pcode"><code>${esc(b.text)}</code></pre>`;
      const narr = b.who ? '' : ' narr';
      const c = tint(b.who); // 이름과 대사를 같은 색으로
      return `<div class="pl${narr}"><span class="who"${c}>${esc(b.who)}</span><span class="say"${c}>${inline(b.text, io).replace(/\n/g, '<br>')}</span></div>`;
    });
    return `<div class="post-body">${rows.join('')}</div>`;
  }

  /* 빈 값(빈 글자·null·undefined)은 defaults. 글자 크기 · 문단 간격은 둘 다 없으면 빼서 CSS 기본값을 쓴다 */
  function typeVars(type, defaults) {
    const has = (o, k) => o && o[k] !== '' && o[k] != null;
    const pick = k => has(type, k) ? type[k] : (defaults || {})[k];
    const opt = (k, v) => has(type, k) || has(defaults, k) ? `;${v}:${pick(k)}px` : '';
    return `--post-font:${pick('font')};--post-track:${pick('tracking')}em;--post-lead:${pick('leading')};--post-width:${pick('width')}px`
      + opt('size', '--post-size') + opt('gap', '--post-gap');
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
