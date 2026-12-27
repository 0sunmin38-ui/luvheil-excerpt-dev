/* 허브 관리 페이지. 화면 하나 = views[name](container, ctx).
   ctx: { pair, sub, args, site, pairs, dirty(), onSave(fn), setTitle(text), status(text, kind) }
   onSave 로 넘긴 함수가 저장 버튼에 걸린다. 실패하면 throw — 입력 칸은 그대로 두고 상태 글자에 문구를 띄운다. */
(function () {
  'use strict';

  /* ---------- 작은 도구 ---------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

  /* h('div', {class:'x', onclick: fn}, '글자', child) — 글자는 늘 textContent 로 들어간다 */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
    return el;
  }
  const field = (label, control, hint) => h('div', { class: 'field' }, h('label', {}, label), control, hint ? h('span', { class: 'hint' }, hint) : null);
  const input = (name, value, attrs) => h('input', Object.assign({ class: 'input', name, value: value == null ? '' : value }, attrs));
  const textarea = (name, value, attrs) => h('textarea', Object.assign({ class: 'textarea', name, value: value == null ? '' : value }, attrs));
  const card = (title, ...kids) => h('section', { class: 'card glass' }, title ? h('h2', {}, title) : null, ...kids);
  const media = p => (!p ? '' : /^(https?:|data:|blob:|\/)/.test(p) ? p : '/' + p);

  /* 색 팝오버: 채팅 발췌기 openColorPop 을 옮긴 HubUI.colorPicker 를 버튼 아래에 띄운다.
     1단계 팔레트(허브 색 + 내가 더한 색, + 로 더하고 × 로 빼기) → 2단계 직접 고르기(사각 · 띠 · HEX · 스포이드).
     내가 더한 색은 이 브라우저에 남는다 (localStorage hubcms.palette) */
  const PALETTE_BASE = [
    '#FFFFFF', '#D1D1D6', '#636366', '#1C1C1E', '#C75B58', '#F3A6B8',
    '#F3EEB6', '#D6CF7A', '#84BF93', '#356344', '#8FB2FF', '#2C4BE0',
  ];
  let pop = null;
  function closeColorPop() {
    if (!pop) return;
    const { el, anchor, off } = pop;
    pop = null;
    off();
    el.remove();
    if (anchor.isConnected) anchor.setAttribute('aria-expanded', 'false');
  }
  function openColorPop(anchor, value, title, onPick) {
    const again = pop && pop.anchor === anchor;
    closeColorPop();
    if (again) return;   // 같은 칸을 다시 누르면 닫기만
    const el = h('div', { class: 'cp-pop', role: 'dialog', 'aria-label': title || '색 고르기' });
    document.body.append(el);
    HubUI.colorPicker(el, {
      value, title: title || '팔레트', presets: PALETTE_BASE, storageKey: 'hubcms.palette',
      onPick: c => { closeColorPop(); onPick(c); anchor.focus(); },
    });
    /* 처음 열 때 아래/위를 정하고, 단계가 바뀌어 키가 달라져도 그쪽을 지킨다(넘치면 화면 안으로 민다) — 판이 튀지 않게 */
    let side = null;
    const place = () => {
      const r = anchor.getBoundingClientRect(), w = el.offsetWidth, ht = el.offsetHeight, m = 8;
      el.style.left = Math.min(Math.max(m, r.left), innerWidth - w - m) + 'px';
      if (!side) side = r.bottom + 6 + ht <= innerHeight - m || r.top - 6 - ht < m ? 'below' : 'above';
      const top = side === 'below' ? Math.min(r.bottom + 6, innerHeight - m - ht) : Math.max(m, r.top - 6 - ht);
      el.style.top = Math.max(m, top) + 'px';
    };
    // 단계가 바뀌면 높이가 달라지니 다시 잰다
    const ro = new ResizeObserver(place);
    ro.observe(el);
    const outside = e => { if (!el.contains(e.target) && !anchor.contains(e.target)) closeColorPop(); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); closeColorPop(); anchor.focus(); } };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', key, true);
    window.addEventListener('resize', closeColorPop);
    window.addEventListener('hashchange', closeColorPop);
    pop = { el, anchor, off() {
      ro.disconnect();
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', key, true);
      window.removeEventListener('resize', closeColorPop);
      window.removeEventListener('hashchange', closeColorPop);
    } };
    anchor.setAttribute('aria-expanded', 'true');
    place();
  }

  /* 색 칸: 누르면 팝오버. 값은 data-value 에, 처음 값은 data-orig 에 —
     안 건드린 색은 파일 글자 그대로(소문자 #84bf93 도 그대로) 돌려준다.
     고르면 input 이벤트를 띄워서 "저장 안 됨" · 미리보기가 다른 칸과 똑같이 움직인다.
     opts.compact: 글자 없이 동그란 점만 (서식 툴바) */
  function colorInput(name, value, opts) {
    opts = opts || {};
    const orig = /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#000000';
    const chip = h('span', { class: 'chip-c' });
    const hex = opts.compact ? null : h('span', { class: 'hex mono' });
    const label = opts.label || '색';
    const btn = h('button', { type: 'button', class: opts.compact ? 'fmt-swatch' : 'swatch-in', name, title: opts.compact ? label : null,
      'aria-haspopup': 'dialog', 'aria-expanded': 'false', dataset: { orig, value: orig } }, chip, hex);
    const paint = () => {
      const v = btn.dataset.value.toUpperCase();
      chip.style.background = v;
      if (hex) hex.textContent = v;
      btn.setAttribute('aria-label', label + ' ' + v);
    };
    btn.addEventListener('click', () => openColorPop(btn, btn.dataset.value, label, v => {
      if (v.toUpperCase() === btn.dataset.value.toUpperCase()) return;
      btn.dataset.value = v;
      paint();
      btn.dispatchEvent(new Event('input', { bubbles: true }));
    }));
    paint();
    return btn;
  }
  const colorVal = el => (el.dataset.value.toLowerCase() === el.dataset.orig.toLowerCase() ? el.dataset.orig : el.dataset.value.toUpperCase());

  /* 숫자 칸 + − / + (채팅 발췌기 .step). 칸은 글자 칸이라 비워 둘 수 있다.
     o: { label, step, min, max, placeholder, base() } — 빈 칸에서 −/+ 를 누르면 base()(기본값)에서 한 칸 움직인다 */
  function stepper(name, value, o) {
    const dec = (String(o.step).split('.')[1] || '').length;
    const inp = h('input', { class: 'input', name, id: 'st-' + name, type: 'text', inputmode: 'decimal', autocomplete: 'off',
      value: value == null ? '' : String(value), placeholder: o.placeholder == null ? null : String(o.placeholder) });
    const bump = d => {
      const cur = parseFloat(inp.value);
      let v = Number.isFinite(cur) ? cur : Number((o.base && o.base()) || 0);
      v = Math.min(o.max == null ? Infinity : o.max, Math.max(o.min == null ? -Infinity : o.min, v + d * o.step));
      inp.value = String(+v.toFixed(dec));
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    };
    return h('div', { class: 'step' },
      h('button', { type: 'button', class: 'step-minus', 'aria-label': o.label + ' 줄이기', onclick: () => bump(-1) }, '−'),
      inp,
      h('button', { type: 'button', class: 'step-plus', 'aria-label': o.label + ' 늘리기', onclick: () => bump(1) }, '+'));
  }
  /* 이름 왼쪽 · 숫자 칸 오른쪽 한 줄 (채팅 발췌기 .steph) */
  const stepRow = (label, unit, name, value, o) => h('div', { class: 'steph' },
    h('label', { class: 'lab', for: 'st-' + name }, label, unit ? h('span', { class: 'lab-unit mono' }, unit) : null),
    stepper(name, value, Object.assign({ label }, o)));
  /* 글 간격 세 칸: 자간 0.01em · 행간 0.05 · 문단 너비 10px */
  const TYPE_STEPS = {
    size: { label: '글자 크기', unit: 'px', step: 0.5, min: 11, max: 22 },
    tracking: { label: '자간', unit: 'em', step: 0.01, min: -0.2, max: 0.5 },
    leading: { label: '행간', unit: '배', step: 0.05, min: 1, max: 3 },
    width: { label: '문단 너비', unit: 'px', step: 10, min: 280, max: 1200 },
    gap: { label: '문단 간격', unit: 'px', step: 2, min: 0, max: 60 },
  };
  const typeSteps = (vals, opts) => h('div', { class: 'steps' }, Object.entries(TYPE_STEPS).map(([k, s]) =>
    stepRow(s.label, s.unit, k, vals[k], Object.assign({}, s, opts ? opts(k) : null))));

  /* ---------- 상태 ---------- */
  const state = { site: null, pairs: {}, dirty: false, save: null, saving: false, edits: 0, hash: null };
  const views = {};
  const SUBS = { info: 'pairInfo', prompts: 'prompts', photos: 'photos', posts: 'posts', talk: 'talk' };
  const SUB_LABEL = { info: '정보', prompts: '프롬프트', photos: '사진', posts: '글', talk: '대화' };

  const statusEl = () => $('#saveStatus');
  function setStatus(text, kind) {
    const el = statusEl();
    el.textContent = text || '';
    el.dataset.kind = kind || '';
  }
  function markDirty() {
    state.dirty = true;
    state.edits++;
    setStatus('저장 안 됨', 'dirty');
  }

  async function save() {
    if (!state.save || state.saving) return;
    const seq = state.edits, hash = state.hash;
    state.saving = true;
    $('#saveBtn').disabled = true;
    setStatus('저장하는 중…', 'busy');
    try {
      const note = await state.save();
      if (hash !== state.hash) return;
      if (seq === state.edits) { state.dirty = false; setStatus(typeof note === 'string' && note ? note : '저장됨', 'ok'); }
      else setStatus('저장 안 됨', 'dirty');
    } catch (e) {
      if (hash === state.hash) setStatus('저장하지 못했어요 · ' + (e && e.message ? e.message : e), 'err');
    } finally {
      state.saving = false;
      $('#saveBtn').disabled = !state.save;
    }
  }

  /* ---------- 길 찾기 ---------- */
  function parse(hash) {
    const p = String(hash || '').replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    if (p[0] === 'pair' && state.pairs[p[1]]) {
      const sub = SUBS[p[2]] ? p[2] : 'info';
      let name = SUBS[sub];
      if (sub === 'posts' && p[3]) name = 'postEdit';
      return { name, pair: p[1], sub, args: p.slice(3) };
    }
    if (p[0] === 'defaults') return { name: 'defaults' };
    return { name: 'about' };
  }

  function navTo(hash) {
    if (location.hash === hash) render(); else location.hash = hash;
  }

  window.addEventListener('hashchange', () => {
    if (location.hash === state.hash) return;
    if (state.dirty && !window.confirm('저장하지 않은 내용이 있어요. 그래도 다른 화면으로 갈까요?')) {
      history.replaceState(null, '', state.hash || '#/about');
      return;
    }
    render();
  });
  window.addEventListener('beforeunload', e => {
    if (!state.dirty) return;
    e.preventDefault();
    e.returnValue = '';
  });

  function render() {
    const route = parse(location.hash);
    state.hash = location.hash;
    state.dirty = false;
    state.save = null;
    setStatus('');
    $('#saveBtn').disabled = true;

    const pair = route.pair ? state.pairs[route.pair] : null;
    $('#hubLink').setAttribute('href', pair ? '/#/pair/' + route.pair : '/');
    $$('#nav a[href^="#/"]:not(.brand)').forEach(a => {
      const r = parse(a.getAttribute('href'));
      a.classList.toggle('on', r.name === route.name && r.pair === route.pair || (route.name === 'postEdit' && r.name === 'posts' && r.pair === route.pair));
    });

    const view = $('#view');
    view.replaceChildren();
    const box = h('div', { class: 'view', dataset: { view: route.name } });
    view.append(box);

    const ctx = {
      pair: route.pair, sub: route.sub, args: route.args || [],
      site: state.site, pairs: state.pairs,
      dirty: markDirty,
      onSave(fn) { state.save = fn; $('#saveBtn').disabled = !fn; },
      setTitle(t) { $('#viewTitle').textContent = t; document.title = t + ' · 허브 관리'; },
      status: setStatus,
      go: navTo,
    };
    ctx.setTitle(pair ? pair.name + ' · ' + SUB_LABEL[route.sub] : route.name === 'defaults' ? '기본 설정' : 'About');

    const fn = views[route.name] || placeholder;
    Promise.resolve().then(() => fn(box, ctx)).catch(e => {
      box.replaceChildren(h('p', { class: 'empty err' }, '화면을 열지 못했어요 · ' + (e && e.message ? e.message : e)));
    });
  }

  function placeholder(box) {
    box.append(card(null, h('p', { class: 'empty' }, '준비 중이에요.')));
  }

  /* 입력 칸이 바뀌면 "저장 안 됨" (파일 고르기 칸은 올리기가 따로 알린다) */
  document.addEventListener('input', e => {
    if (e.target.closest('#view') && e.target.type !== 'file' && !e.target.closest('[data-nodirty]')) markDirty();
  });

  /* 줄 추가/삭제 목록: rows 에 줄 하나를 그리는 make(value) */
  function rowList(cls, values, make, addLabel, ctx) {
    const list = h('div', { class: 'rows ' + cls + '-list' });
    const add = v => {
      const row = make(v || null);
      row.classList.add(cls + '-row', 'row');
      row.append(h('button', { type: 'button', class: 'icon-btn del', 'aria-label': '이 줄 지우기', onclick: () => { row.remove(); ctx.dirty(); } }, '✕'));
      list.append(row);
      return row;
    };
    (values || []).forEach(add);
    const addBtn = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => { const r = add(); ctx.dirty(); const f = r.querySelector('input'); if (f) f.focus(); } }, '+ ' + addLabel);
    return h('div', { class: 'rows-wrap' }, list, addBtn);
  }

  /* ---------- About ---------- */
  views.about = async (box, ctx) => {
    const site = await Api.get('data/site.json');
    const a = site.about || {};
    const chars = rowList('char', a.chars, c => h('div', {},
      colorInput('color', (c && c.color) || '#84BF93', { label: '플랫폼 색' }),
      input('cname', c ? c.name : '', { placeholder: '플랫폼 이름', 'aria-label': '플랫폼 이름' })), '플랫폼 추가', ctx);
    box.append(
      card('프로필',
        h('div', { class: 'grid2' },
          field('이름', input('name', a.name)),
          field('아이디', input('handle', a.handle, { placeholder: 'nineaftereight' }))),
        field('소개', textarea('intro', a.intro, { rows: 3 }))),
      card('플랫폼', chars));

    ctx.onSave(async () => {
      const about = {
        name: $('[name=name]', box).value.trim(),
        handle: $('[name=handle]', box).value.trim().replace(/^@/, ''),
        chars: $$('.char-row', box).map(r => ({ name: $('[name=cname]', r).value.trim(), color: colorVal($('[name=color]', r)) })).filter(c => c.name),
        intro: $('[name=intro]', box).value.replace(/\s+$/, ''),
      };
      const latest = await Api.get('data/site.json');
      latest.about = about;
      await Api.put('data/site.json', latest);
      state.site = latest;
    });
  };

  /* ---------- 기본 설정 ---------- */
  const FONT_LIST = () => window.FONTS || [];
  function loadFont(family) {
    const f = FONT_LIST().find(x => x.family === family);
    if (!f || document.querySelector(`link[data-font="${CSS.escape(family)}"]`)) return;
    document.head.append(h('link', { rel: 'stylesheet', href: /^https?:/.test(f.css) ? f.css : '/' + f.css, dataset: { font: family } }));
  }
  const SAMPLE = { blocks: [
    { t: 'line', who: 'Cloud', text: '자? 오늘 하늘이 **아홉 시** 같았어.' },
    { t: 'line', who: 'Nine', text: '아니. 근데 너 그 말 할 줄 알았어.' },
    { t: 'line', who: '', text: '창밖으로 늦은 버스가 지나가고, 둘은 한동안 아무 말도 하지 않았다. 글 본문은 이 글꼴과 간격으로 보여요.' },
  ] };

  /* 글 기본값의 처음 값 (site.json 을 처음 만들 때 넣은 값과 같다) */
  const FACTORY_TYPE = { font: 'Pretendard', size: 14, tracking: 0, leading: 1.85, width: 560, gap: 10 };

  views.defaults = async (box, ctx) => {
    const site = await Api.get('data/site.json');
    const t = site.type || {};
    const fonts = FONT_LIST();
    const sel = h('select', { class: 'select', name: 'font' },
      fonts.map(f => h('option', { value: f.family }, f.label + ' · ' + f.family)));
    if (t.font && !fonts.some(f => f.family === t.font)) sel.append(h('option', { value: t.font }, t.font));
    sel.value = t.font || 'Pretendard';
    const preview = h('div', { class: 'preview' });
    preview.innerHTML = PostFormat.renderPost(SAMPLE, { defaults: t });
    const read = () => ({
      font: sel.value,
      size: parseFloat($('[name=size]', box).value),
      tracking: parseFloat($('[name=tracking]', box).value),
      leading: parseFloat($('[name=leading]', box).value),
      width: parseFloat($('[name=width]', box).value),
      gap: parseFloat($('[name=gap]', box).value),
    });
    const paint = () => {
      const v = read();
      loadFont(v.font);
      $('.post-body', preview).setAttribute('style', PostFormat.typeVars(v, t));
    };
    /* 초기화: 처음 값으로 칸만 돌린다. 저장은 저장 버튼으로 */
    const reset = () => {
      sel.value = FACTORY_TYPE.font;
      for (const k of ['size', 'tracking', 'leading', 'width', 'gap']) $(`[name=${k}]`, box).value = String(FACTORY_TYPE[k]);
      paint();
      ctx.dirty();
    };
    box.append(
      card(null,
        h('div', { class: 'card-head' }, h('h2', {}, '글 기본값'), h('span', { class: 'grow' }),
          h('button', { type: 'button', class: 'btn glass-b sm type-reset', onclick: reset }, '초기화')),
        h('div', { class: 'type-grid' }, field('글꼴', sel), typeSteps(t))),
      card('미리보기', preview));
    box.addEventListener('input', paint);
    box.addEventListener('change', paint);
    paint();

    ctx.onSave(async () => {
      const v = read();
      if (![v.size, v.tracking, v.leading, v.width, v.gap].every(Number.isFinite)) throw new Error('글자 크기 · 자간 · 행간 · 너비 · 문단 간격에 숫자를 넣어 주세요');
      const latest = await Api.get('data/site.json');
      latest.type = Object.assign({}, latest.type, v); // 괄호 작게 · 대사 색 같은 다른 기본값은 그대로 둔다
      await Api.put('data/site.json', latest);
      state.site = latest;
    });
  };

  /* ---------- 페어 정보 ---------- */
  views.pairInfo = async (box, ctx) => {
    const id = ctx.pair, path = 'data/pairs/' + id + '.json';
    const p = await Api.get(path);
    let cover = p.cover || '';
    // 표지 원본과 자른 자리: 다시 편집할 때 원본에서 다시 자른다 (없으면 지금 표지가 원본)
    let coverSrc = p.coverSrc || '', coverCrop = p.coverCrop || null;

    const whoList = h('datalist', { id: 'who-' + id }, [p.a, p.b].filter(Boolean).map(n => h('option', { value: n })));
    const radio = rowList('radio', p.radio, r => h('div', {},
      input('who', r ? r[0] : '', { list: 'who-' + id, placeholder: '누가', 'aria-label': '누가', class: 'input who' }),
      input('line', r ? r[1] : '', { placeholder: '대사', 'aria-label': '대사' })), '줄 추가', ctx);

    /* 표지: 사진(또는 바꾸기)을 누르면 편집 창(채팅 발췌기 캐릭터 이미지 창)이 뜨고, 확인하면 16:9(바탕 맥 창 비율)로 자른 JPEG 를 올린다.
       원본도 함께 올려 두고(coverSrc) 자른 자리(coverCrop)를 남긴다 — 다음에 열면 원본에서 그 자리부터 다시 조정한다 */
    const hash = state.hash;
    const img = h('img', { alt: '표지 사진', src: media(cover) || null });
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    const pick = h('button', { type: 'button', class: 'btn glass-b sm cover-pick', onclick: () => file.click() }, '바꾸기');
    const edit = h('button', { type: 'button', class: 'btn glass-b sm cover-edit', hidden: !cover, onclick: () => editCover(null) }, '편집');
    const coverBox = h('button', { type: 'button', class: 'cover-img', 'aria-label': '표지 사진 편집', onclick: () => (cover ? editCover(null) : file.click()) }, img);
    async function editCover(f) {
      const res = await Admin.openImageEditor({ title: '표지 사진', ratio: 16 / 9, maxW: 1920, file: f,
        src: media(coverSrc || cover), crop: coverSrc ? coverCrop : null, hint: '끌어서 위치 · 휠이나 슬라이더로 확대' });
      if (!res || res.unchanged || res.removed || state.hash !== hash) return;
      pick.disabled = edit.disabled = true;
      setStatus('사진 올리는 중…', 'busy');
      try {
        if (res.raw) {
          const r = await Api.upload(id, res.file, res.file.name);
          if (state.hash !== hash) return;
          cover = r.path; coverSrc = ''; coverCrop = null;
        } else {
          // 원본: 새로 고른 파일이면 올리고, 아니면 지금 원본(없으면 지금 표지)을 그대로
          const src = res.file ? (await Api.upload(id, res.file, res.file.name)).path : (coverSrc || cover);
          const r = await Api.upload(id, res.blob, 'cover.jpg');
          if (state.hash !== hash) return;
          cover = r.path; coverSrc = src; coverCrop = res.crop;
        }
        img.src = media(cover);
        edit.hidden = false;
        markDirty();
      } catch (e) {
        if (state.hash === hash) setStatus('사진을 올리지 못했어요 · ' + errMsg(e), 'err');
      } finally { pick.disabled = edit.disabled = false; }
    }
    file.addEventListener('change', () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (f) editCover(f);
    });

    const colors = (name, arr, n, label) => h('div', { class: 'swatches' }, Array.from({ length: n }, (_, i) => colorInput(name, (arr || [])[i], { label: label + ' ' + (i + 1) })));

    box.append(
      card('기본 정보',
        h('div', { class: 'grid2' },
          field('페어 이름', input('name', p.name)),
          field('제작자', input('owner', p.owner)),
          field('페소', input('a', p.a)),
          field('캐릭터', input('b', p.b)),
          field('시작일', input('since', p.since, { type: 'date' }))),
        field('관계 요약', textarea('rel', p.rel, { rows: 3 }))),
      card('배경 큰 글자',
        h('div', { class: 'grid2' },
          field('위', input('bigTop', p.bigTop || '', { placeholder: p.a || '' })),
          field('아래', input('bigBottom', p.bigBottom || '', { placeholder: p.b || '' })))),
      card('색',
        h('div', { class: 'color-fields' },
          field('페어 색 4', colors('pal', p.pal, 4, '페어 색')),
          field('클로버 색 2', colors('grad', p.grad, 2, '클로버 색')))),
      card('표지 사진', h('div', { class: 'cover' }, coverBox, h('div', { class: 'cover-side' }, pick, edit, h('span', { class: 'hint' }, '16:9 · 바탕 점묘 · 사진을 누르면 편집')), file)),
      card(null, h('div', { class: 'card-head' }, h('h2', {}, '페어 페이지 문구'), h('span', { class: 'hint' }, '첫 줄은 맨 위, 마지막 줄은 맨 아래')), whoList, radio));

    ctx.onSave(async () => {
      const val = n => $(`[name=${n}]`, box).value.trim();
      const fields = {
        name: val('name'), a: val('a'), b: val('b'), owner: val('owner').replace(/^@/, ''), since: val('since'),
        pal: $$('[name=pal]', box).map(colorVal),
        grad: $$('[name=grad]', box).map(colorVal),
        rel: $('[name=rel]', box).value.trim(),
        bigTop: val('bigTop'), bigBottom: val('bigBottom'),
        radio: $$('.radio-row', box).map(r => [$('[name=who]', r).value.trim(), $('[name=line]', r).value.trim()]).filter(r => r[1]),
        cover, coverSrc, coverCrop,
      };
      if (!fields.name) throw new Error('페어 이름을 적어 주세요');
      if (!fields.since) throw new Error('시작일을 넣어 주세요');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.since)) throw new Error('시작일을 확인해 주세요');
      const latest = await Api.get(path);
      /* 페소(a)·캐릭터(b) 이름을 바꾸면 대화 줄(who)과 페어 페이지 문구(radio[][0])도 같은 저장에서 새 이름으로 — 안 그러면 페소의 줄이 왼쪽으로 간다.
         두 이름을 맞바꿔도 되도록 한 번에 옮긴다 */
      const ren = new Map();
      if (latest.a && fields.a && latest.a !== fields.a) ren.set(latest.a, fields.a);
      if (latest.b && fields.b && latest.b !== fields.b) ren.set(latest.b, fields.b);
      const swap = w => (ren.has(w) ? ren.get(w) : w);
      let renamed = false;
      if (ren.size) {
        if (fields.radio.some(r => ren.has(r[0]))) renamed = true;
        fields.radio = fields.radio.map(r => [swap(r[0]), r[1]]);
        const lines = latest.talk && Array.isArray(latest.talk.lines) ? latest.talk.lines : [];
        for (const l of lines) if (l && ren.has(l.who)) { l.who = ren.get(l.who); renamed = true; }
      }
      Object.assign(latest, fields);
      if (!latest.coverSrc) { delete latest.coverSrc; delete latest.coverCrop; }
      await Api.put(path, latest);
      state.pairs[id] = latest;
      if (ren.size) {
        $$('.radio-row [name=who]', box).forEach(el => { el.value = swap(el.value.trim()); });
        whoList.replaceChildren(...[latest.a, latest.b].filter(Boolean).map(n => h('option', { value: n })));
      }
      const head = $(`#nav [data-pair-head="${CSS.escape(id)}"]`);
      if (head) head.textContent = latest.name;
      ctx.setTitle(latest.name + ' · 정보');
      return renamed ? '저장됨 · 대화·페어 페이지 문구의 이름도 함께 바꿨어요' : '';
    });
  };

  /* 이 페어의 공개 글·임시저장 글 중 하나라도 src 를 쓰면 true. 못 읽은 파일이 있으면 지우지 않도록 true */
  async function usedByPosts(pair, posts, src) {
    const needle = JSON.stringify(src);
    try {
      const paths = (posts || []).filter(x => x && x.id).map(x => 'data/posts/' + pair + '/' + x.id + '.json');
      for (const n of await Api.list('drafts/' + pair)) paths.push('drafts/' + pair + '/' + n);
      for (const p of paths) if (JSON.stringify(await Api.get(p)).includes(needle)) return true;
      return false;
    } catch (e) { return true; }
  }

  /* 줄·칸 순서 바꾸기: el 을 앞(-1)이나 뒤(+1)로 한 칸 */
  function moveEl(el, dir) {
    const to = dir < 0 ? el.previousElementSibling : el.nextElementSibling;
    if (!to) return false;
    if (dir < 0) to.before(el); else to.after(el);
    return true;
  }
  const errMsg = e => (e && e.message ? e.message : String(e));

  /* ---------- 사진 ---------- */
  views.photos = async (box, ctx) => {
    const id = ctx.pair, path = 'data/pairs/' + id + '.json';
    const p = await Api.get(path);
    const hash = state.hash;
    const here = () => state.hash === hash;

    const grid = h('div', { class: 'photo-grid' });
    const count = h('span', { class: 'hint' });
    const empty = h('p', { class: 'empty' }, '아직 사진이 없어요. 사진을 이 칸에 끌어다 놓거나 추가 버튼을 눌러요.');
    const sync = () => {
      const n = grid.children.length, g = $$('.photo-tile.is-gift', grid).length;
      count.textContent = n ? n + '장' + (g ? ' · 선물 ' + g : '') : '';
      empty.hidden = n > 0;
      [...grid.children].forEach((t, i) => {
        $('button.left', t).disabled = i === 0;
        $('button.right', t).disabled = i === n - 1;
      });
    };

    let dragTile = null;
    /* 선물 표시: 켜면 허브 폴더의 사진 > 선물에 모이고 포토부스에서는 빠진다 (photos[].gift) */
    const giftBtn = t => {
      const on = () => t.classList.contains('is-gift');
      const b = h('button', { type: 'button', class: 'icon-btn gift', 'aria-label': '선물로 표시', title: '선물', 'aria-pressed': String(on()),
        onclick: () => { t.classList.toggle('is-gift'); b.setAttribute('aria-pressed', String(on())); sync(); ctx.dirty(); } }, '🎁');
      return b;
    };
    function tile(ph) {
      const t = h('figure', { class: 'photo-tile' + (ph.gift === true ? ' is-gift' : ''), draggable: 'true', dataset: { src: ph.src } });
      const move = dir => { if (moveEl(t, dir)) { sync(); ctx.dirty(); $(dir < 0 ? 'button.left' : 'button.right', t).focus(); } };
      t.append(
        h('div', { class: 'photo-img' }, h('img', { src: media(ph.src), alt: '', loading: 'lazy', draggable: 'false' })),
        h('figcaption', {},
          h('div', { class: 'photo-tools' },
            h('button', { type: 'button', class: 'icon-btn left', 'aria-label': '앞으로', onclick: () => move(-1) }, '←'),
            h('button', { type: 'button', class: 'icon-btn right', 'aria-label': '뒤로', onclick: () => move(1) }, '→'),
            h('span', { class: 'photo-tools-gap' }),
            giftBtn(t),
            h('button', { type: 'button', class: 'icon-btn del', 'aria-label': '사진 지우기', onclick: () => remove(t) }, '✕'))));
      // 버튼 위에서 누르면 끌지 않는다
      t.addEventListener('pointerdown', e => { t.draggable = !e.target.closest('input, button'); });
      t.addEventListener('dragstart', e => {
        dragTile = t;
        t.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', ph.src);
      });
      t.addEventListener('dragend', () => { t.classList.remove('dragging'); dragTile = null; });
      return t;
    }
    grid.addEventListener('dragover', e => {
      if (!dragTile) return;
      e.preventDefault();
      const over = e.target.closest('.photo-tile');
      if (!over || over === dragTile) return;
      const r = over.getBoundingClientRect();
      const after = e.clientX > r.left + r.width / 2;
      const before = after ? over.nextElementSibling : over;
      if (before === dragTile || before === dragTile.nextElementSibling) return;
      grid.insertBefore(dragTile, before);
      sync();
      ctx.dirty();
    });
    (p.photos || []).forEach(ph => grid.append(tile(ph)));

    /* 지우기: 묻고 → 페어 파일에서 빼서 저장 → 저장되면 media/ 파일도 지운다. 표지 사진은 거절 */
    async function remove(t) {
      const src = t.dataset.src;
      const cur = state.pairs[id] || p;
      if (src === cur.cover || src === cur.coverSrc) { setStatus('표지로 쓰는 사진이에요 · 정보에서 표지를 바꾼 뒤 지워 주세요', 'err'); return; }
      if (state.saving) return;
      if (!window.confirm('이 사진을 지울까요?')) return;
      state.saving = true;
      $('#saveBtn').disabled = true;
      setStatus('사진 지우는 중…', 'busy');
      try {
        const latest = await Api.get(path);
        if (latest.cover === src || latest.coverSrc === src) throw new Error('표지로 쓰는 사진이에요');
        latest.photos = (latest.photos || []).filter(x => x.src !== src);
        await Api.put(path, latest);
        state.pairs[id] = latest;
        $$('.photo-tile', grid).filter(x => x.dataset.src === src).forEach(x => x.remove());
        sync();
        // 다른 칸(프로필 사진 등)이나 글(공개·임시저장)이 아직 쓰는 파일이면 남긴다
        if (/^media\//.test(src) && !JSON.stringify(latest).includes(JSON.stringify(src))
            && !(await usedByPosts(id, latest.posts, src))) await Api.remove(src);
        if (here()) setStatus(state.dirty ? '저장 안 됨' : '사진을 지웠어요', state.dirty ? 'dirty' : 'ok');
      } catch (e) {
        if (here()) setStatus('사진을 지우지 못했어요 · ' + errMsg(e), 'err');
      } finally {
        state.saving = false;
        if (here()) $('#saveBtn').disabled = !state.save;
      }
    }

    /* 추가: 여러 장을 차례로 올린다. 실패한 파일은 이름과 문구를 모아 보여 주고 나머지는 계속 */
    const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
    const pick = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => file.click() }, '+ 사진 추가');
    let uploading = false;
    async function addFiles(files) {
      files = [...files];
      if (!files.length || uploading) return;
      uploading = true;
      pick.disabled = true;
      const failed = [];
      let added = 0;
      for (let i = 0; i < files.length; i++) {
        if (here()) setStatus('사진 올리는 중… ' + (i + 1) + '/' + files.length, 'busy');
        try {
          const r = await Api.upload(id, files[i]);
          if (!here()) continue;
          grid.append(tile({ src: r.path }));
          added++;
          sync();
        } catch (e) {
          failed.push(files[i].name + ' (' + errMsg(e) + ')');
        }
      }
      uploading = false;
      pick.disabled = false;
      if (!here()) return;
      if (added) markDirty();
      if (failed.length) setStatus('올리지 못한 사진 · ' + failed.join(', '), 'err');
      else if (!added) setStatus(state.dirty ? '저장 안 됨' : '', state.dirty ? 'dirty' : '');
    }
    file.addEventListener('change', () => { const fs = [...(file.files || [])]; file.value = ''; addFiles(fs); });

    const drop = card(null,
      h('div', { class: 'card-head' }, h('h2', {}, '사진'), count, h('span', { class: 'grow' }), pick, file),
      empty, grid);
    drop.classList.add('photo-drop');
    const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    drop.addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', e => { if (!drop.contains(e.relatedTarget)) drop.classList.remove('over'); });
    drop.addEventListener('drop', e => {
      drop.classList.remove('over');
      if (!hasFiles(e)) return;
      e.preventDefault();
      addFiles(e.dataTransfer.files);
    });
    box.append(drop);
    sync();

    ctx.onSave(async () => {
      // 사진마다 파일에 있던 다른 값은 남기고 src 순서 · gift 만 고친다
      const latest = await Api.get(path);
      const old = new Map((latest.photos || []).map(x => [x.src, x]));
      const photos = $$('.photo-tile', grid).map(t => {
        const ph = Object.assign({}, old.get(t.dataset.src), { src: t.dataset.src });
        if (t.classList.contains('is-gift')) ph.gift = true; else delete ph.gift;
        return ph;
      });
      latest.photos = photos;
      await Api.put(path, latest);
      state.pairs[id] = latest;
    });
  };

  /* ---------- 프롬프트 ----------
     허브 폴더의 페어 > 프롬프트 (아이폰 메모 앱 창으로 열린다). 데이터: 페어 파일 prompts[] = { id, title, date, body }.
     허브 목록은 날짜 최신순이고, 같은 날짜끼리는 여기 적힌 순서를 따른다 */
  const today = () => new Date().toLocaleDateString('sv-SE');
  const newPromptId = used => { let i = used.size + 1, id; do id = 'prompt-' + (i++); while (used.has(id)); return id; };
  views.prompts = async (box, ctx) => {
    const id = ctx.pair, path = 'data/pairs/' + id + '.json';
    const p = await Api.get(path);
    const list = h('div', { class: 'rows prompt-list' });
    const count = h('span', { class: 'hint' });
    const empty = h('p', { class: 'empty' }, '아직 프롬프트가 없어요. 추가를 눌러 시작해요.');
    const syncAll = () => {
      const rs = $$('.prompt-row', list);
      rs.forEach((r, i) => { $('button.up', r).disabled = i === 0; $('button.down', r).disabled = i === rs.length - 1; });
      count.textContent = rs.length ? rs.length + '개' : '';
      empty.hidden = rs.length > 0;
    };
    function promptRow(q) {
      const row = h('div', { class: 'prompt-row', dataset: { id: q ? q.id : '' } });
      const move = dir => { if (moveEl(row, dir)) { syncAll(); ctx.dirty(); $(dir < 0 ? 'button.up' : 'button.down', row).focus(); } };
      row.append(
        h('div', { class: 'prompt-head' },
          input('title', q ? q.title : '', { placeholder: '제목 (예: 캐릭터 이름)', 'aria-label': '제목' }),
          input('date', q ? q.date : today(), { type: 'date', 'aria-label': '날짜', class: 'input date' }),
          h('button', { type: 'button', class: 'icon-btn up', 'aria-label': '위로', onclick: () => move(-1) }, '↑'),
          h('button', { type: 'button', class: 'icon-btn down', 'aria-label': '아래로', onclick: () => move(1) }, '↓'),
          h('button', { type: 'button', class: 'icon-btn del', 'aria-label': '이 프롬프트 지우기', onclick: () => { row.remove(); syncAll(); ctx.dirty(); } }, '✕')),
        textarea('body', q ? q.body : '', { rows: 4, placeholder: '본문 — 허브에서 복사 버튼으로 이 글자를 그대로 복사해요', 'aria-label': '본문' }));
      return row;
    }
    (p.prompts || []).forEach(q => list.append(promptRow(q)));
    const add = h('button', { type: 'button', class: 'btn glass-b sm add-prompt', onclick: () => { const r = promptRow(); list.prepend(r); syncAll(); ctx.dirty(); $('[name=title]', r).focus(); } }, '+ 프롬프트 추가');
    box.append(card(null,
      h('div', { class: 'card-head' }, h('h2', {}, '프롬프트'), count, h('span', { class: 'grow' }), add),
      empty, list));
    syncAll();

    ctx.onSave(async () => {
      const rows = $$('.prompt-row', list).map(r => ({ r, id: r.dataset.id, title: $('[name=title]', r).value.trim(), date: $('[name=date]', r).value.trim(), body: $('[name=body]', r).value.replace(/\s+$/, '') }));
      const kept = rows.filter(x => x.title || x.body.trim());   // 아무것도 안 쓴 줄은 버린다
      const bad = kept.find(x => !x.title || !x.body.trim() || (x.date && !/^\d{4}-\d{2}-\d{2}$/.test(x.date)));
      if (bad) {
        bad.r.scrollIntoView({ block: 'center' });
        $(!bad.title ? '[name=title]' : !bad.body.trim() ? '[name=body]' : '[name=date]', bad.r).focus();
        throw new Error(!bad.title ? '제목 없는 프롬프트가 있어요' : !bad.body.trim() ? '본문 없는 프롬프트가 있어요' : '날짜를 확인해 주세요');
      }
      const latest = await Api.get(path);
      const used = new Set(kept.map(x => x.id).filter(Boolean));
      latest.prompts = kept.map(x => {
        if (!x.id) { x.id = newPromptId(used); used.add(x.id); x.r.dataset.id = x.id; }
        return { id: x.id, title: x.title, date: x.date, body: x.body };
      });
      rows.filter(x => !kept.includes(x)).forEach(x => x.r.remove());
      syncAll();
      await Api.put(path, latest);
      state.pairs[id] = latest;
    });
  };

  /* ---------- 대화 ---------- */
  views.talk = async (box, ctx) => {
    const id = ctx.pair, path = 'data/pairs/' + id + '.json';
    const p = await Api.get(path);
    const t = p.talk || {};
    const hash = state.hash;
    const here = () => state.hash === hash;
    const A = () => (state.pairs[id] || p).a;

    /* 캐릭터 프로필 사진 하나 (talk.avatar): 누르면 편집 창(정사각 · 위치 · 확대), 비우기(비우면 허브가 페어 표지를 쓴다).
       표지처럼 원본(avatarSrc)과 자른 자리(avatarCrop)를 남겨 다시 조정할 수 있게 한다.
       예전 파일의 avatarA/avatarB 는 처음 값으로만 읽고, 저장하면 avatar 하나로 옮긴다 */
    const avatars = { avatar: t.avatar || t.avatarA || t.avatarB || '', avatarSrc: t.avatarSrc || '', avatarCrop: t.avatarCrop || null };
    function avatarField(key, who) {
      const img = h('span', { class: 'av-img' });
      const paint = () => {
        // 비어 있으면 허브처럼 페어 표지를 흐리게 보여 준다 (표지도 없으면 첫 글자)
        const src = avatars[key] || p.cover;
        img.style.backgroundImage = src ? 'url("' + media(src).replace(/"/g, '%22') + '")' : '';
        img.classList.toggle('is-fallback', !avatars[key]);
        img.textContent = src ? '' : [...(who || '?')][0] || '?';
        clear.disabled = !avatars[key];
      };
      // 비어 있으면 편집 창이 빈 틀로 열린다 (틀을 누르면 사진 고르기)
      const face = h('button', { type: 'button', class: 'av-btn', 'aria-label': (who || '캐릭터') + ' 프로필 사진 편집', onclick: () => editAvatar() }, img);
      const pick = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => editAvatar() }, '편집');
      const clear = h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { avatars[key] = ''; avatars.avatarSrc = ''; avatars.avatarCrop = null; paint(); ctx.dirty(); } }, '비우기');
      async function editAvatar() {
        const res = await Admin.openImageEditor({ title: (who || '캐릭터') + ' 프로필', ratio: 1, maxW: 512, maxH: 512, removable: true,
          src: media(avatars.avatarSrc || avatars[key]), crop: avatars.avatarSrc ? avatars.avatarCrop : null });
        if (!res || res.unchanged || !here()) return;
        if (res.removed) { avatars[key] = ''; avatars.avatarSrc = ''; avatars.avatarCrop = null; paint(); markDirty(); return; }
        pick.disabled = true;
        setStatus('사진 올리는 중…', 'busy');
        try {
          if (res.raw) {
            const r = await Api.upload(id, res.file, res.file.name);
            if (!here()) return;
            avatars[key] = r.path; avatars.avatarSrc = ''; avatars.avatarCrop = null;
          } else {
            const src = res.file ? (await Api.upload(id, res.file, res.file.name)).path : (avatars.avatarSrc || avatars[key]);
            const r = await Api.upload(id, res.blob, 'avatar.jpg');
            if (!here()) return;
            avatars[key] = r.path; avatars.avatarSrc = src; avatars.avatarCrop = res.crop;
          }
          paint();
          markDirty();
        } catch (e) {
          if (here()) setStatus('사진을 올리지 못했어요 · ' + errMsg(e), 'err');
        } finally { pick.disabled = false; }
      }
      paint();
      return h('div', { class: 'av-field' }, face, h('div', { class: 'av-side' }, h('strong', {}, who || key), h('div', { class: 'av-btns' }, pick, clear)));
    }

    /* 대사 목록 */
    const whoId = 'talk-who-' + id;
    const whoList = h('datalist', { id: whoId }, [p.a, p.b].filter(Boolean).map(n => h('option', { value: n })));
    const list = h('div', { class: 'rows talk-list' });
    const lineCount = h('span', { class: 'hint' });
    const mark = row => {
      const who = $('[name=who]', row).value.trim();
      row.classList.toggle('noname', !who);
      row.classList.toggle('is-me', !!who && who === A());
    };
    const syncAll = () => {
      const rs = $$('.talk-row', list);
      rs.forEach((r, i) => { mark(r); $('button.up', r).disabled = i === 0; $('button.down', r).disabled = i === rs.length - 1; });
      lineCount.textContent = rs.length + '줄';
    };
    function lineRow(l) {
      const row = h('div', { class: 'talk-row row' });
      const move = dir => { if (moveEl(row, dir)) { syncAll(); ctx.dirty(); $(dir < 0 ? 'button.up' : 'button.down', row).focus(); } };
      row.append(
        input('who', l ? l.who : '', { list: whoId, placeholder: '누가', 'aria-label': '누가', class: 'input who' }),
        // 여러 줄 대사: Enter · Shift+Enter 로 줄바꿈 (허브 말풍선도 줄을 그대로 보여 준다)
        textarea('text', l ? l.text : '', { rows: 1, placeholder: '대사', 'aria-label': '대사', class: 'textarea text' }),
        h('button', { type: 'button', class: 'icon-btn up', 'aria-label': '위로', onclick: () => move(-1) }, '↑'),
        h('button', { type: 'button', class: 'icon-btn down', 'aria-label': '아래로', onclick: () => move(1) }, '↓'),
        h('button', { type: 'button', class: 'icon-btn del', 'aria-label': '이 줄 지우기', onclick: () => { row.remove(); syncAll(); ctx.dirty(); } }, '✕'));
      $('[name=who]', row).addEventListener('input', () => mark(row));
      return row;
    }
    (t.lines || []).forEach(l => list.append(lineRow(l)));
    const addLine = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => { const r = lineRow(); list.append(r); syncAll(); ctx.dirty(); $('[name=who]', r).focus(); } }, '+ 줄 추가');

    /* 붙여 넣기: "이름 : 대사" 한 줄에 하나 */
    const paste = textarea('paste', '', { rows: 5, placeholder: (p.a || 'A') + ' : 자?\n' + (p.b || 'B') + ' : 아니' });
    const take = replace => {
      const blocks = PostFormat.parsePaste(paste.value).filter(b => b.t === 'line');
      if (!blocks.length) { paste.focus(); return; }
      if (replace && list.children.length && !window.confirm('지금 목록을 붙여 넣은 대사로 바꿀까요?')) return;
      if (replace) list.replaceChildren();
      blocks.forEach(b => list.append(lineRow({ who: b.who, text: b.text })));
      paste.value = '';
      syncAll();
      ctx.dirty();
    };

    box.append(
      card('대화방',
        h('div', { class: 'grid2' },
          field('상태 메시지', input('status', t.status)),
          field('날짜', input('date', t.date, { type: 'date' }), '대화방 맨 위 날짜 칩. 비우면 그날 날짜')),
        h('div', { class: 'grid2' },
          field('대화방 이름', input('talkName', t.name || '', { placeholder: p.name || '' }), '대화 목록 · 방 제목 · 알림에만. 비우면 페어 이름'),
          field('캐릭터 표시 이름', input('talkNick', t.nick || '', { placeholder: p.b || '' }), '말풍선 위 ' + (p.b || '캐릭터') + ' 이름. 비우면 그대로')),
        h('div', { class: 'grid2' },
          field('캐릭터 프로필', avatarField('avatar', p.b), '비우면 페어 표지 사진'))),
      card('대사 붙여 넣기',
        h('div', { dataset: { nodirty: '' } }, paste),
        h('div', { class: 'btns' },
          h('button', { type: 'button', class: 'btn glass-b sm paste-replace', onclick: () => take(true) }, '목록 바꾸기'),
          h('button', { type: 'button', class: 'btn glass-b sm paste-append', onclick: () => take(false) }, '끝에 더하기'))),
      card(null,
        h('div', { class: 'card-head' }, h('h2', {}, '대사'), lineCount),
        whoList,
        h('div', { class: 'rows-wrap' }, list, addLine)));
    syncAll();

    ctx.onSave(async () => {
      const lines = $$('.talk-row', list)
        .map(r => ({ who: $('[name=who]', r).value.trim(), text: $('[name=text]', r).value.trim() }))
        .filter(l => l.who || l.text);
      syncAll();
      if (lines.some(l => !l.who)) {
        const first = $$('.talk-row.noname', list).find(r => $('[name=text]', r).value.trim());
        if (first) { first.scrollIntoView({ block: 'center' }); $('[name=who]', first).focus(); }
        throw new Error('이름 없는 줄이 있어요');
      }
      const date = $('[name=date]', box).value.trim();
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('날짜를 확인해 주세요');
      const latest = await Api.get(path);
      latest.talk = Object.assign({}, latest.talk, {
        status: $('[name=status]', box).value.trim(),
        date,
        name: $('[name=talkName]', box).value.trim(),
        nick: $('[name=talkNick]', box).value.trim(),
        avatar: avatars.avatar,
        avatarSrc: avatars.avatarSrc,
        avatarCrop: avatars.avatarCrop,
        lines,
      });
      delete latest.talk.avatarA;
      delete latest.talk.avatarB;
      if (!latest.talk.name) delete latest.talk.name;
      if (!latest.talk.nick) delete latest.talk.nick;
      if (!latest.talk.avatar || !latest.talk.avatarSrc) { delete latest.talk.avatarSrc; delete latest.talk.avatarCrop; }
      await Api.put(path, latest);
      state.pairs[id] = latest;
    });
  };

  /* ---------- 시작 ---------- */
  function buildNav() {
    const wrap = $('#navPairs');
    wrap.replaceChildren(...state.site.pairs.filter(id => state.pairs[id]).map(id => h('div', { class: 'nav-group' },
      h('div', { class: 'nav-head', dataset: { pairHead: id } }, state.pairs[id].name),
      Object.keys(SUBS).map(sub => h('a', { href: '#/pair/' + id + '/' + sub }, SUB_LABEL[sub])))));
  }

  async function boot() {
    $('#saveBtn').addEventListener('click', save);
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save(); }
    });
    try {
      state.site = await Api.get('data/site.json');
      const list = await Promise.all(state.site.pairs.map(id => Api.get('data/pairs/' + id + '.json').catch(() => null)));
      list.forEach((p, i) => { if (p) state.pairs[state.site.pairs[i]] = p; });
    } catch (e) {
      $('#view').replaceChildren(h('p', { class: 'empty err' }, '데이터를 읽지 못했어요 · ' + e.message));
      throw e;
    }
    buildNav();
    if (!location.hash) history.replaceState(null, '', '#/about');
    render();
  }

  window.Admin = { views, state, h, field, input, textarea, card, colorInput, colorVal, stepper, stepRow, typeSteps, TYPE_STEPS, rowList, moveEl, media, markDirty, setStatus, navTo, render, loadFont, errMsg };
  window.adminReady = boot();
})();
