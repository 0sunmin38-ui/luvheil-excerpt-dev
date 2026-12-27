/* 관리 페이지 글: 글 목록(views.posts) · 글 편집(views.postEdit). admin.js 다음에 부른다 (window.Admin).
   임시저장 = drafts/<pair>/<id>.json, 공개 = data/posts/<pair>/<id>.json + 페어 파일 posts 목록(서버 publish 가 맞춘다) */
(function () {
  'use strict';
  const { views, state, h, field, input, textarea, card, media, markDirty, setStatus, moveEl, loadFont, errMsg, colorInput, typeSteps } = window.Admin;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

    const COLOR_DEFAULT = { color: '#C75B58', hl1: '#8FB2FF', hl2: '#FFE38A', hl3: '#F3A6B8' };
  const pairPath = pair => 'data/pairs/' + pair + '.json';
  const draftPath = (pair, id) => 'drafts/' + pair + '/' + id + '.json';
  const pubPath = (pair, id) => 'data/posts/' + pair + '/' + id + '.json';
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fileId = f => f.replace(/\.json$/, '');

  async function loadPair(pair) {
    const [p, drafts, pubs] = await Promise.all([Api.get(pairPath(pair)), Api.list('drafts/' + pair), Api.list('data/posts/' + pair)]);
    return { p, drafts, pubs };
  }
  /* 새 글 id: 공개 목록 + 공개 파일 + 초안 파일에서 가장 큰 번호 + 1 */
  function nextId(p, drafts, pubs) {
    const ns = [...(p.posts || []).map(x => x.id + '.json'), ...drafts, ...pubs].map(f => +((/^p(\d+)\.json$/.exec(f) || [0, 0])[1]));
    return 'p' + (Math.max(0, ...ns) + 1);
  }

  /* ---------- 글 목록 ---------- */
  views.posts = async (box, ctx) => {
    const pair = ctx.pair;
    const hash = state.hash;
    const { p, drafts, pubs } = await loadPair(pair);
    const draftItems = await Promise.all(drafts.map(f => Api.get(draftPath(pair, fileId(f)))
      .then(d => ({ id: fileId(f), title: d.title, date: d.date, public: false }))
      .catch(() => ({ id: fileId(f), title: '', date: '', public: false, broken: true }))));
    if (state.hash !== hash) return;
    const items = [...(p.posts || []).map(x => Object.assign({}, x, { public: true })), ...draftItems];
    items.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(a.id).localeCompare(String(b.id)));

    const row = it => h('a', { class: 'post-item', href: '#/pair/' + pair + '/posts/' + encodeURIComponent(it.id) },
      h('span', { class: 'pi-title' + (it.title ? '' : ' untitled') }, it.broken ? '읽지 못한 글 · ' + it.id : it.title || '제목 없음'),
      h('span', { class: 'pi-date mono' }, it.date || ''),
      h('span', { class: 'pi-state' + (it.public ? ' on' : '') }, it.public ? '공개' : '임시저장'));

    const newBtn = h('button', { type: 'button', class: 'btn pri sm new-post', onclick: () => ctx.go('#/pair/' + pair + '/posts/' + nextId(p, drafts, pubs)) }, '+ 새 글');
    box.append(card(null,
      h('div', { class: 'card-head' }, h('h2', {}, '글'), h('span', { class: 'hint' }, items.length ? '공개 ' + (p.posts || []).length + ' · 임시저장 ' + draftItems.length : ''), h('span', { class: 'grow' }), newBtn),
      items.length ? h('div', { class: 'post-list' }, items.map(row)) : h('p', { class: 'empty' }, '아직 글이 없어요. 새 글을 눌러 시작해요.')));
  };

  /* ---------- 글 편집 ---------- */
  views.postEdit = async (box, ctx) => {
    const pair = ctx.pair, pid = ctx.args[0] || '';
    if (!/^[A-Za-z0-9_-]+$/.test(pid)) throw new Error('글 id 가 이상해요 · ' + pid);
    const hash = state.hash;
    const here = () => state.hash === hash;
    const { p, drafts, pubs } = await loadPair(pair);
    let isPublic = pubs.includes(pid + '.json');
    let isDraft = !isPublic && drafts.includes(pid + '.json');
    let post = isPublic ? await Api.get(pubPath(pair, pid))
      : isDraft ? await Api.get(draftPath(pair, pid))
      : { id: pid, title: '', date: today(), public: false, noti: true, notice: '', type: { font: '', size: '', tracking: '', leading: '', width: '', gap: '' }, blocks: [] };
    if (!here()) return;
    const siteType = () => (state.site && state.site.type) || {};
    const tp = post.type || {};
    const setTitle = () => { const t = $('[name=title]', box); ctx.setTitle(p.name + ' · ' + ((t ? t.value.trim() : post.title) || '새 글')); };

    /* 머리: 목록으로 · 상태 · 공개하기/임시저장으로 돌리기 · 지우기 */
    const badge = h('span', { class: 'pi-state' });
    const actSlot = h('span', { class: 'btns' });
    const delBtn = h('button', { type: 'button', class: 'btn ghost danger sm delete-post', onclick: () => removePost() }, '글 지우기');
    function syncState() {
      badge.textContent = isPublic ? '공개' : '임시저장';
      badge.classList.toggle('on', isPublic);
      actSlot.replaceChildren(isPublic
        ? h('button', { type: 'button', class: 'btn glass-b sm unpublish', onclick: () => unpublish() }, '임시저장으로 돌리기')
        : h('button', { type: 'button', class: 'btn solid sm publish', onclick: () => publish() }, '공개하기'));
    }

    /* 글 정보 · 글 설정 */
    const fonts = window.FONTS || [];
    const fontSel = h('select', { class: 'select', name: 'font' },
      h('option', { value: '' }, '기본 · ' + (siteType().font || '')),
      fonts.map(f => h('option', { value: f.family }, f.label + ' · ' + f.family)));
    if (tp.font && !fonts.some(f => f.family === tp.font)) fontSel.append(h('option', { value: tp.font }, tp.font));
    fontSel.value = tp.font || '';
    /* 글자 크기 · 자간 · 행간 · 너비 · 문단 간격: 비우면 기본 설정 값 (칸에 흐리게 보인다). 빈 칸에서 −/+ 는 그 값에서 시작 */
    /* 괄호 안 작게: 켜면 ( ) 로 싼 부분이 자동으로 <small> */
    const parenBtn = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-labelledby': 'post-paren-' + pid,
      'aria-checked': String(typeof tp.paren === 'boolean' ? tp.paren : siteType().paren === true), onclick: () => { parenBtn.setAttribute('aria-checked', String(parenBtn.getAttribute('aria-checked') !== 'true')); ctx.dirty(); paint(); } });
    const parenField = h('div', { class: 'field' },
      h('span', { class: 'noti-toggle' }, h('span', { id: 'post-paren-' + pid, onclick: () => parenBtn.click() }, '괄호 ( ) 안은 작게'), parenBtn),
      h('span', { class: 'hint' }, '켜면 (속삭임) 처럼 괄호로 싼 부분이 작은 글씨가 돼요'));
    /* 대사 색: 본문에 나오는 이름마다(+ 지문) 글자색. 안 고르면 기본색. 이름이 바뀌어도 고른 색은 기억해 둔다 */
    const voice = Object.assign({}, tp.colors || {});
    const voiceBox = h('div', { class: 'voice-list' });
    let voiceKey = null;
    /* 대화 모양: 이름 옆(기본) / 말풍선. 말풍선이면 이름마다 왼쪽 · 오른쪽 (정하지 않으면 A = 오른쪽, 그 밖 = 왼쪽) */
    const sides = Object.assign({}, tp.sides || {});
    const pairNames = { a: p.a, b: p.b };
    const layoutSel = h('select', { class: 'select', name: 'layout' },
      h('option', { value: '' }, '이름 옆에 대사' + ((siteType().layout || 'side') === 'side' ? ' (기본)' : '')),
      h('option', { value: 'bubble' }, '좌우 말풍선' + (siteType().layout === 'bubble' ? ' (기본)' : '')));
    layoutSel.value = tp.layout === 'bubble' ? 'bubble' : '';
    const isBubble = () => (layoutSel.value || siteType().layout) === 'bubble';
    layoutSel.addEventListener('change', () => { voiceKey = null; });
    function speakers() {
      const names = $$('.post-row.line-row:not(.narr) [name=who]', list).map(i => i.value.trim()).filter(Boolean);
      return [...new Set([...names, ...Object.keys(voice).filter(k => k)])].concat(['']);
    }
    function paintVoices() {
      const ks = speakers();
      const key = JSON.stringify(ks) + isBubble();
      if (key === voiceKey) return;
      voiceKey = key;
      voiceBox.replaceChildren(...ks.map(k => {
        const label = k || '지문';
        const chip = h('div', { class: 'voice' }, h('span', { class: 'voice-name' + (k ? '' : ' narr') }, label));
        const base = ((siteType().colors || {})[k]) || '#2C2C30'; // 안 고르면 기본 서식의 색
        const pick = colorInput(null, voice[k] || base, { compact: true, label: label + ' 글자' });
        const tail = h('span', { class: 'voice-tail' });
        /* 색 칸은 그대로 두고 뒤쪽(기본 / ✕)만 바꾼다 — 고르는 창이 열린 채로 다시 그리지 않게 */
        const mark = () => {
          chip.classList.toggle('on', !!voice[k]);
          tail.replaceChildren(voice[k]
            ? h('button', { type: 'button', class: 'icon-btn voice-x', title: '기본색으로', 'aria-label': label + ' 기본색으로',
                onclick: () => { delete voice[k]; pick.dataset.value = pick.dataset.orig = base; pick.firstChild.style.background = base; mark(); ctx.dirty(); paint(); } }, '✕')
            : h('span', { class: 'hint' }, '기본'));
        };
        pick.addEventListener('input', e => { e.stopPropagation(); voice[k] = pick.dataset.value.toUpperCase(); mark(); ctx.dirty(); paint(); });
        mark();
        chip.append(pick, tail);
        /* 말풍선일 때만: 왼쪽 / 오른쪽 (지문은 말풍선이 아니라 없음) */
        if (k && isBubble()) {
          const sideBtn = h('button', { type: 'button', class: 'voice-side', title: '말풍선 위치 바꾸기' });
          const showSide = () => {
            const s = PostFormat.sideOf(k, sides, pairNames);
            sideBtn.textContent = s === 'R' ? '오른쪽 ▶' : '◀ 왼쪽';
            sideBtn.setAttribute('aria-label', label + ' 말풍선 ' + (s === 'R' ? '오른쪽' : '왼쪽') + ' (누르면 바꿔요)');
          };
          sideBtn.addEventListener('click', () => { sides[k] = PostFormat.sideOf(k, sides, pairNames) === 'R' ? 'L' : 'R'; showSide(); ctx.dirty(); paint(); });
          showSide();
          chip.append(sideBtn);
        }
        return chip;
      }));
    }
    const steps = typeSteps({ size: tp.size, tracking: tp.tracking, leading: tp.leading, width: tp.width, gap: tp.gap }, k => ({
      placeholder: siteType()[k] == null ? '' : siteType()[k],
      base: () => siteType()[k],
    }));

    /* 붙여 넣기 */
    const paste = textarea('paste', '', { rows: 5, placeholder: (p.a || 'A') + ' : 자?\n' + (p.b || 'B') + ' : 아니\n창밖에 비가 왔다.\n빈 줄 없이 이어진 지문은 한 덩어리로 남아요.\n```\n``` 사이는 코드 블록\n```' });
    const split = () => {
      const blocks = PostFormat.parsePaste(paste.value, { post: true });
      if (!blocks.length) { paste.focus(); return; }
      blocks.forEach(b => list.append(blockRow(b)));
      paste.value = '';
      sync(); ctx.dirty(); paint();
    };

    /* 줄 목록 */
    const whoId = 'post-who-' + pair;
    const whoList = h('datalist', { id: whoId }, [p.a, p.b].filter(Boolean).map(n => h('option', { value: n })));
    const list = h('div', { class: 'rows post-rows' });
    const count = h('span', { class: 'hint' });
    const sync = () => {
      const rs = $$('.post-row', list);
      rs.forEach((r, i) => { $('button.up', r).disabled = i === 0; $('button.down', r).disabled = i === rs.length - 1; });
      count.textContent = rs.length ? rs.length + '줄' : '';
      empty.hidden = rs.length > 0;
    };
    const empty = h('p', { class: 'empty' }, '아직 줄이 없어요. 위에 붙여 넣거나 줄을 추가해요.');
    const tools = row => {
      const move = dir => { if (moveEl(row, dir)) { sync(); ctx.dirty(); paint(); $(dir < 0 ? 'button.up' : 'button.down', row).focus(); } };
      return [
        h('button', { type: 'button', class: 'icon-btn up', 'aria-label': '위로', onclick: () => move(-1) }, '↑'),
        h('button', { type: 'button', class: 'icon-btn down', 'aria-label': '아래로', onclick: () => move(1) }, '↓'),
        h('button', { type: 'button', class: 'icon-btn del', 'aria-label': '이 줄 지우기', onclick: () => { row.remove(); sync(); ctx.dirty(); paint(); } }, '✕'),
      ];
    };
    /* 끌어서 옮기기: 줄 왼쪽 손잡이를 잡고 위아래로. 손가락(터치)도 같은 포인터 이벤트로 */
    function grip(row) {
      const g = h('span', { class: 'grip', title: '끌어서 옮기기', 'aria-hidden': 'true' }, '⠿');
      let moved = false, timer = 0, lastY = 0;
      const place = y => {
        const rest = $$('.post-row', list).filter(r => r !== row);
        const next = rest.find(r => { const b = r.getBoundingClientRect(); return y < b.top + b.height / 2; });
        if (next ? row.nextElementSibling !== next : list.lastElementChild !== row) { list.insertBefore(row, next || null); moved = true; }
      };
      /* 화면 끝에 가까우면 저절로 스크롤 */
      const edge = () => {
        const d = lastY < 70 ? -14 : lastY > window.innerHeight - 70 ? 14 : 0;
        if (d) { window.scrollBy(0, d); place(lastY); }
        timer = requestAnimationFrame(edge);
      };
      /* 잡은 동안만 창 전체에서 포인터를 따라간다 (손잡이 밖으로 나가도 계속) */
      const move = e => { lastY = e.clientY; place(lastY); };
      const end = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        cancelAnimationFrame(timer);
        row.classList.remove('dragging'); list.classList.remove('sorting');
        if (moved) { sync(); ctx.dirty(); paint(); }
      };
      g.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault();
        moved = false; lastY = e.clientY;
        row.classList.add('dragging'); list.classList.add('sorting');
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
        timer = requestAnimationFrame(edge);
      });
      return g;
    }
    function imagePicker(anchor) {
      const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
      file.addEventListener('change', () => uploadAfter(file, anchor()));
      return file;
    }
    function lineRow(b) {
      b = b || { who: '', text: '' };
      const row = h('div', { class: 'post-row line-row row' });
      const who = input('who', b.who, { list: whoId, placeholder: '누가', 'aria-label': '누가', class: 'input who' });
      const toggle = h('button', { type: 'button', class: 'kind-toggle', title: '대사 / 지문 바꾸기' });
      const setNarr = n => {
        row.classList.toggle('narr', n);
        who.hidden = n;
        toggle.textContent = n ? '지문' : '대사';
        toggle.setAttribute('aria-label', n ? '지문 (누르면 대사)' : '대사 (누르면 지문)');
      };
      toggle.addEventListener('click', () => { const n = !row.classList.contains('narr'); setNarr(n); ctx.dirty(); paint(); if (!n) who.focus(); });
      setNarr(!b.who);
      const ta = textarea('text', b.text, { rows: 1, class: 'textarea text', 'aria-label': '내용', placeholder: '내용' });
      const file = imagePicker(() => row);
      row.append(grip(row), toggle, who, ta,
        h('div', { class: 'row-tools' },
          h('button', { type: 'button', class: 'icon-btn img-add', title: '아래에 이미지 넣기', 'aria-label': '아래에 이미지 넣기', onclick: () => file.click() }, '+ 이미지'),
          tools(row)),
        file);
      return row;
    }
    /* 코드 블록: 글자 그대로 (서식 기호 · 공백 · 줄바꿈 모두 그대로 보인다) */
    function codeRow(b) {
      const row = h('div', { class: 'post-row is-code row' });
      const ta = textarea('code', b.text, { rows: 3, class: 'textarea code', 'aria-label': '코드', placeholder: '코드 블록 — 글자 그대로 보여요', spellcheck: false });
      row.append(grip(row), h('span', { class: 'kind-tag' }, '코드'), ta, h('div', { class: 'row-tools' }, tools(row)));
      return row;
    }
    /* 여백 · 구분선: 내용 없이 자리만 차지하는 줄 */
    function markRow(t) {
      const row = h('div', { class: 'post-row is-mark row', dataset: { t } });
      row.append(grip(row), h('span', { class: 'kind-tag' }, t === 'rule' ? '구분선' : '여백'),
        h('span', { class: 'mark-line ' + t, 'aria-hidden': 'true' }),
        h('div', { class: 'row-tools' }, tools(row)));
      return row;
    }
    const blockRow = b => b.t === 'image' ? imageRow(b) : b.t === 'code' ? codeRow(b) : b.t === 'space' || b.t === 'rule' ? markRow(b.t) : lineRow(b);
    function imageRow(b) {
      const row = h('div', { class: 'post-row is-image row', dataset: { src: b.src } });
      row.append(grip(row),
        h('span', { class: 'pimg-thumb' }, h('img', { src: media(b.src), alt: '' })),
        input('alt', b.alt, { placeholder: '사진 설명 (읽어 주는 글, 비워도 돼요)', 'aria-label': '사진 설명' }),
        h('div', { class: 'row-tools' }, tools(row)));
      return row;
    }
    async function uploadAfter(file, anchor) {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f) return;
      setStatus('사진 올리는 중…', 'busy');
      try {
        const r = await Api.upload(pair, f);
        if (!here()) return;
        const row = imageRow({ src: r.path, alt: '' });
        if (anchor && anchor.isConnected) anchor.after(row); else list.append(row);
        sync(); markDirty(); paint();
      } catch (e) {
        if (here()) setStatus('사진을 올리지 못했어요 · ' + errMsg(e), 'err');
      }
    }
    (post.blocks || []).forEach(b => list.append(blockRow(b)));
    const addLine = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => { const r = lineRow({ who: '', text: '' }); list.append(r); sync(); ctx.dirty(); $('[name=text]', r).focus(); } }, '+ 줄 추가');
    /* 코드 · 여백 · 구분선은 마지막으로 만진 줄 아래에 (만진 줄이 없으면 맨 끝) */
    let lastRow = null;
    list.addEventListener('focusin', e => { const r = e.target.closest('.post-row'); if (r) lastRow = r; });
    const insert = r => { if (lastRow && lastRow.isConnected) lastRow.after(r); else list.append(r); lastRow = r; sync(); ctx.dirty(); paint(); };
    const addCode = h('button', { type: 'button', class: 'btn glass-b sm add-code', onmousedown: e => e.preventDefault(), onclick: () => { const r = codeRow({ text: '' }); insert(r); $('[name=code]', r).focus(); } }, '+ 코드 블록');
    const addSpace = h('button', { type: 'button', class: 'btn glass-b sm add-space', title: '마지막으로 고른 줄 아래에 넣어요', onmousedown: e => e.preventDefault(), onclick: () => insert(markRow('space')) }, '+ 여백');
    const addRule = h('button', { type: 'button', class: 'btn glass-b sm add-rule', title: '마지막으로 고른 줄 아래에 넣어요', onmousedown: e => e.preventDefault(), onclick: () => insert(markRow('rule')) }, '+ 구분선');
    const endPicker = imagePicker(() => null);
    const addImg = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => endPicker.click() }, '+ 이미지 추가');

    /* 서식 툴바: 마지막으로 만진 내용 칸의 선택 영역을 기호로 감싼다. 선택이 없으면 그대로 */
    let lastTa = null;
    list.addEventListener('focusin', e => { if (e.target.matches('textarea[name=text]')) lastTa = e.target; });
    function wrap(ta, open, close) {
      if (!ta || !ta.isConnected) return false;
      const s = ta.selectionStart, e = ta.selectionEnd;
      if (s === e) return false;
      const v = ta.value;
      ta.value = v.slice(0, s) + open + v.slice(s, e) + close + v.slice(e);
      ta.focus();
      ta.setSelectionRange(s + open.length, e + open.length);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
    const colors = {};
    const hex = k => colors[k].dataset.value.toUpperCase();
    const FMT = {
      b: () => ['**', '**'], i: () => ['*', '*'], u: () => ['++', '++'], s: () => ['~~', '~~'],
      small: () => ['<small>', '</small>'], code: () => ['`', '`'],
      color: () => ['[' + hex('color') + ']', '[/]'],
      hl1: () => ['==[hl1' + hex('hl1') + ']', '=='], hl2: () => ['==[hl2' + hex('hl2') + ']', '=='], hl3: () => ['==[hl3' + hex('hl3') + ']', '=='],
    };
    const apply = k => { const [o, c] = FMT[k](); wrap(lastTa, o, c); };
    const fbtn = (k, label, body) => h('button', { type: 'button', class: 'fmt-btn fmt-' + k, dataset: { fmt: k }, title: label, 'aria-label': label,
      onmousedown: e => e.preventDefault(), onclick: () => apply(k) }, body);
    const picker = (k, label, onPick) => {
      const el = colorInput(null, COLOR_DEFAULT[k], { compact: true, label: label + ' 색' });
      el.dataset.color = k;
      colors[k] = el;
      el.addEventListener('input', () => onPick && onPick(hex(k)));
      return el;
    };
    const hlSample = k => h('mark', { class: 'hl ' + k, style: '--hl:' + COLOR_DEFAULT[k] }, '형광펜');
    const samples = { hl1: hlSample('hl1'), hl2: hlSample('hl2'), hl3: hlSample('hl3') };
    const colorSample = h('span', { class: 'fmt-sample', style: 'color:' + COLOR_DEFAULT.color }, '글자색');
    const bar = h('div', { class: 'fmt-bar', role: 'toolbar', 'aria-label': '서식', dataset: { nodirty: '' } },
      fbtn('b', '굵게', h('b', {}, '가')), fbtn('i', '기울임', h('i', {}, '가')), fbtn('u', '밑줄', h('u', {}, '가')), fbtn('s', '취소선', h('s', {}, '가')),
      fbtn('small', '작게', h('small', {}, '작게')), fbtn('code', '코드', h('code', {}, '`코드`')),
      h('span', { class: 'sep' }),
      h('span', { class: 'fmt-pair' }, fbtn('color', '글자색', colorSample), picker('color', '글자색', v => { colorSample.style.color = v; })),
      h('span', { class: 'sep' }),
      ['hl1', 'hl2', 'hl3'].map((k, i) => h('span', { class: 'fmt-pair' },
        fbtn(k, '형광펜 ' + (i + 1), samples[k]), picker(k, '형광펜 ' + (i + 1), v => samples[k].style.setProperty('--hl', v)))),
      h('span', { class: 'grow' }),
      h('span', { class: 'hint' }, '글자를 고르고 누르세요'));
    list.addEventListener('keydown', e => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || !e.target.matches('textarea[name=text]')) return;
      const k = { b: 'b', i: 'i', u: 'u' }[e.key.toLowerCase()];
      if (!k) return;
      e.preventDefault();
      lastTa = e.target;
      apply(k);
    });

    /* 미리보기 */
    const preview = h('div', { class: 'preview post-preview' });
    const numVal = (name, strict, label) => {
      const v = $(`[name=${name}]`, box).value.trim();
      if (v === '') return '';
      const n = parseFloat(v);
      if (!Number.isFinite(n)) { if (strict) throw new Error(label + '에 숫자를 넣어 주세요'); return ''; }
      return n;
    };
    function collect(strict) {
      const val = n => $(`[name=${n}]`, box).value.trim();
      return Object.assign({}, post, {
        id: pid,
        title: val('title'),
        date: val('date'),
        public: isPublic,
        notice: val('notice'),
        noti: notiOn(),
        type: { font: fontSel.value, size: numVal('size', strict, '글자 크기'), tracking: numVal('tracking', strict, '자간'), leading: numVal('leading', strict, '행간'), width: numVal('width', strict, '문단 너비'), gap: numVal('gap', strict, '문단 간격'), paren: parenBtn.getAttribute('aria-checked') === 'true', colors: Object.assign({}, voice), layout: layoutSel.value, sides: Object.assign({}, sides) },
        blocks: $$('.post-row', list).map(r => r.classList.contains('is-image')
          ? { t: 'image', src: r.dataset.src, alt: $('[name=alt]', r).value.trim() }
          : r.classList.contains('is-mark') ? { t: r.dataset.t }
          : r.classList.contains('is-code')
          ? { t: 'code', text: $('[name=code]', r).value.replace(/^\n+|\s+$/g, '') }
          : { t: 'line', who: r.classList.contains('narr') ? '' : $('[name=who]', r).value.trim(), text: $('[name=text]', r).value.trim() })
          .filter(b => b.t !== 'line' && b.t !== 'code' || b.text),
      });
    }
    let painting = 0;
    function paint() {
      if (painting) return;
      painting = requestAnimationFrame(() => {
        painting = 0;
        const d = collect(false);
        paintVoices();
        preview.innerHTML = PostFormat.renderPost(d, { base: '/', defaults: siteType(), pair: pairNames });
        const body = $('.post-body', preview);
        body.setAttribute('style', PostFormat.typeVars(d.type, siteType()));
        if (!d.blocks.length) body.append(h('p', { class: 'empty' }, '줄을 넣으면 여기에 글이 보여요.'));
        loadFont(d.type.font || siteType().font);
      });
    }

    /* 알림 한마디: 대화 알림에 띄우는 한 줄 */
    /* 알림에 띄울지: 끄면(noti: false) 허브 상단 알림 후보에서 이 글을 뺀다. 없던 글은 켜진 것으로 본다 */
    const notiOn = () => notiBtn.getAttribute('aria-checked') === 'true';
    const noticeIn = input('notice', post.notice, { placeholder: '알림에 띄울 한 줄 (비우면 본문에서 아무 줄이나)' });
    const setNoti = on => { notiBtn.setAttribute('aria-checked', String(on)); noticeIn.disabled = !on; };
    const notiBtn = h('button', { type: 'button', class: 'switch', role: 'switch', name: 'noti', 'aria-labelledby': 'post-noti-' + pid,
      onclick: () => { setNoti(!notiOn()); ctx.dirty(); } });
    setNoti(post.noti !== false);
    const noticeField = h('div', { class: 'field notice-field' },
      h('div', { class: 'notice-head' },
        h('label', { for: 'post-notice-' + pid }, '알림 한마디'),
        h('span', { class: 'noti-toggle' }, h('span', { id: 'post-noti-' + pid, onclick: () => notiBtn.click() }, '알림에 띄우기'), notiBtn)),
      Object.assign(noticeIn, { id: 'post-notice-' + pid }));
    /* 넓은 화면(1100px 이상)에서는 두 칸: 왼쪽 = 정보 · 설정 · 붙여 넣기 · 본문, 오른쪽 = 미리보기(따라 내려온다) */
    box.classList.add('post-edit');
    const previewCard = card('미리보기', preview);
    previewCard.classList.add('pe-side');
    box.append(h('div', { class: 'pe-main' },
      card(null,
        h('div', { class: 'post-head' },
          h('a', { class: 'back', href: '#/pair/' + pair + '/posts' }, '← 글 목록'),
          badge, h('span', { class: 'mono hint' }, pid), h('span', { class: 'grow' }), actSlot, delBtn),
        h('div', { class: 'grid-meta' },
          field('제목', input('title', post.title, { placeholder: '제목' })),
          field('날짜', input('date', post.date, { type: 'date' }))),
        noticeField),
      card('글 설정',
        field('대화 모양', layoutSel),
        h('div', { class: 'field voice-field' }, h('label', {}, '대사 색 · 말풍선 위치'), voiceBox,
          h('span', { class: 'hint' }, '이름을 넣으면 여기 생겨요. 지운 이름의 색은 그 이름을 ✕ 로 지울 때까지 남아요')),
        h('div', { class: 'type-grid' }, h('div', { class: 'type-side' }, field('글꼴', fontSel), parenField), steps)),
      card('붙여 넣기',
        h('div', { dataset: { nodirty: '' } }, paste),
        h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn glass-b sm paste-split', onclick: split }, '줄로 나누기'))),
      card(null,
        h('div', { class: 'card-head' }, h('h2', {}, '본문'), count),
        bar, whoList, empty,
        h('div', { class: 'rows-wrap' }, list, h('div', { class: 'btns' }, addLine, addCode, addSpace, addRule, addImg, endPicker)))),
      previewCard);
    syncState();
    sync();
    paint();
    setTitle();
    $('[name=title]', box).addEventListener('input', setTitle);
    box.addEventListener('input', paint);
    box.addEventListener('change', paint);

    /* 저장: 임시저장이면 drafts, 공개 글이면 그 자리(data/posts) + publish 로 목록 줄 갱신 */
    function build() {
      const d = collect(true);
      if (d.date && !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) throw new Error('날짜를 확인해 주세요');
      return d;
    }
    const refreshPair = async () => { state.pairs[pair] = await Api.get(pairPath(pair)); };
    async function writeDraft() { const d = build(); d.public = false; await Api.put(draftPath(pair, pid), d); post = d; isDraft = true; }
    ctx.onSave(async () => {
      if (!isPublic) return writeDraft();
      const d = build();
      if (!d.title) throw new Error('공개 글은 제목이 있어야 해요');
      d.public = true;
      await Api.put(pubPath(pair, pid), d);
      post = d;
      await Api.publish(pair, pid);
      await refreshPair();
    });

    /* 공개하기 · 돌리기 · 지우기: 저장과 같은 잠금. 하는 동안 고친 내용이 있으면 "저장 안 됨" 으로 남긴다 */
    async function act(busy, fail, done, fn) {
      if (state.saving) return;
      const seq = state.edits;
      state.saving = true;
      $('#saveBtn').disabled = true;
      setStatus(busy, 'busy');
      try {
        const msg = await fn();
        if (!here()) return;
        syncState();
        if (seq === state.edits) { state.dirty = false; setStatus(msg || done, 'ok'); } else setStatus('저장 안 됨', 'dirty');
      } catch (e) {
        if (here()) setStatus(fail + ' · ' + errMsg(e), 'err');
      } finally {
        state.saving = false;
        if (here()) $('#saveBtn').disabled = !state.save;
      }
    }
    const publish = () => act('공개하는 중…', '공개하지 못했어요', '공개했어요', async () => {
      if (!$('[name=title]', box).value.trim()) throw new Error('제목을 적어 주세요');
      await writeDraft();
      await Api.publish(pair, pid);
      isPublic = true; isDraft = false; post.public = true;
      await refreshPair();
    });
    const unpublish = () => act('되돌리는 중…', '임시저장으로 돌리지 못했어요', '임시저장으로 돌렸어요', async () => {
      const d = build();
      d.public = true;
      await Api.put(pubPath(pair, pid), d);
      post = d;
      await Api.unpublish(pair, pid);
      isPublic = false; isDraft = true; post.public = false;
      await refreshPair();
    });
    function removePost() {
      if (!window.confirm('이 글을 지울까요? 되돌릴 수 없어요.')) return;
      act('지우는 중…', '글을 지우지 못했어요', '글을 지웠어요', async () => {
        if (isPublic) { await Api.unpublish(pair, pid); isPublic = false; isDraft = true; await refreshPair(); }
        if (isDraft) { await Api.del(draftPath(pair, pid)); isDraft = false; }
        state.dirty = false;
        ctx.go('#/pair/' + pair + '/posts');
      });
    }
  };
})();
