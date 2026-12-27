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

  /* 말풍선 좌우: type.sides[이름] = 'L' | 'R'. 정하지 않으면 페어의 A = 오른쪽, 그 밖(B 포함) = 왼쪽 */
  function sideOf(who, sides, pair) {
    const s = sides && sides[who];
    if (s === 'L' || s === 'R') return s;
    return pair && pair.a && who === pair.a ? 'R' : 'L';
  }

  /* opts: { base, defaults = 사이트 기본 서식(site.json type), pair = { a, b } (말풍선 기본 좌우), style = .post-body 에 붙일 style (typeVars) } */
  function renderPost(post, opts) {
    const base = (opts && opts.base) || '';
    /* 글에서 정하지 않은 괄호 작게 · 대사 색 · 대화 모양은 기본값을 따른다 */
    const t = (post && post.type) || {}, d = (opts && opts.defaults) || {};
    const io = { paren: typeof t.paren === 'boolean' ? t.paren : d.paren === true };
    /* 대사 색: type.colors = { 이름: '#RRGGBB', '': 지문 색 } — 기본값 위에 글의 색을 덮는다 */
    const colors = Object.assign({}, d.colors, t.colors);
    const hex = who => { const c = colors[who || '']; return /^#[0-9A-Fa-f]{6}$/.test(c || '') ? c : ''; };
    const tint = who => hex(who) ? ` style="color:${hex(who)}"` : '';
    /* 대화 모양: 'side' = 이름 옆에 대사(기본), 'bubble' = 좌우 말풍선 */
    const bubble = (t.layout || d.layout) === 'bubble';
    /* 같은 사람이 이어 말하면 한 묶음: 이름은 첫 말풍선(cont 아님)에만, end = 묶음의 끝 (붙는 쪽 모서리 모양용) */
    const blocks = (post && post.blocks) || [];
    const same = (x, y) => x && y && x.t === 'line' && y.t === 'line' && x.who && x.who === y.who;
    const rows = blocks.map((b, i) => {
      const said = b.t === 'line' && b.who;
      const cont = bubble && said && same(blocks[i - 1], b);
      const end = bubble && said && !same(b, blocks[i + 1]);
      if (b.t === 'image') return `<figure class="pimg"><img src="${esc(base + b.src)}" alt="${esc(b.alt)}" loading="lazy"></figure>`;
      if (b.t === 'space') return '<div class="pspace" aria-hidden="true"></div>';
      if (b.t === 'rule') return '<hr class="prule">';
      if (b.t === 'code') return `<pre class="pcode"><code>${esc(b.text)}</code></pre>`;
      const say = inline(b.text, io).replace(/\n/g, '<br>');
      if (bubble && said) {
        const c = hex(b.who), side = sideOf(b.who, t.sides, opts && opts.pair);
        return `<div class="pl pbub ${side}${cont ? ' cont' : ''}${end ? ' end' : ''}"${c ? ` style="--bc:${c}"` : ''}><span class="who">${esc(b.who)}</span><span class="say">${say}</span></div>`;
      }
      const narr = b.who ? '' : ' narr';
      const c = tint(b.who); // 이름과 대사를 같은 색으로
      return `<div class="pl${narr}"><span class="who"${c}>${esc(b.who)}</span><span class="say"${c}>${say}</span></div>`;
    });
    const style = opts && opts.style ? ` style="${esc(opts.style)}"` : '';
    return `<div class="post-body${bubble ? ' bubbles' : ''}"${style}>${rows.join('')}</div>`;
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

  const api = { parsePaste, inline, plain, renderPost, sideOf, typeVars, logLines, esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PostFormat = api;
})(typeof window !== 'undefined' ? window : this);
