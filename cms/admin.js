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

  /* 색 칸: <input type=color> 는 소문자로 바꿔 버리니, 안 건드린 색은 파일 글자 그대로 돌려준다 */
  function colorInput(name, value) {
    const orig = /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#000000';
    const hex = h('span', { class: 'hex mono' }, orig.toUpperCase());
    const el = h('input', { type: 'color', name, value: orig.toLowerCase(), dataset: { orig } });
    el.addEventListener('input', () => { hex.textContent = el.value.toUpperCase(); });
    return h('label', { class: 'swatch-in' }, el, hex);
  }
  const colorVal = el => (el.value.toLowerCase() === el.dataset.orig.toLowerCase() ? el.dataset.orig : el.value.toUpperCase());

  /* ---------- 상태 ---------- */
  const state = { site: null, pairs: {}, dirty: false, save: null, saving: false, edits: 0, hash: null };
  const views = {};
  const SUBS = { info: 'pairInfo', photos: 'photos', posts: 'posts', talk: 'talk' };
  const SUB_LABEL = { info: '정보', photos: '사진', posts: '글', talk: '대화' };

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
      await state.save();
      if (hash !== state.hash) return;
      if (seq === state.edits) { state.dirty = false; setStatus('저장됨', 'ok'); }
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
    const addBtn = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => { const r = add(); ctx.dirty(); const f = r.querySelector('input:not([type=color])'); if (f) f.focus(); } }, '+ ' + addLabel);
    return h('div', { class: 'rows-wrap' }, list, addBtn);
  }

  /* ---------- About ---------- */
  views.about = async (box, ctx) => {
    const site = await Api.get('data/site.json');
    const a = site.about || {};
    const chars = rowList('char', a.chars, c => h('div', {},
      colorInput('color', (c && c.color) || '#84BF93'),
      input('cname', c ? c.name : '', { placeholder: '캐릭터 이름', 'aria-label': '캐릭터 이름' })), '캐릭터 추가', ctx);
    box.append(
      card('프로필',
        h('div', { class: 'grid2' },
          field('이름', input('name', a.name)),
          field('아이디', input('handle', a.handle, { placeholder: 'nineaftereight' }), '@ 없이 적어요')),
        field('소개', textarea('intro', a.intro, { rows: 3 }), '줄바꿈이 허브에서도 그대로 보여요')),
      card('캐릭터', chars));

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

  views.defaults = async (box, ctx) => {
    const site = await Api.get('data/site.json');
    const t = site.type || {};
    const fonts = FONT_LIST();
    const sel = h('select', { class: 'select', name: 'font' },
      fonts.map(f => h('option', { value: f.family }, f.label + ' · ' + f.family)));
    if (t.font && !fonts.some(f => f.family === t.font)) sel.append(h('option', { value: t.font }, t.font));
    sel.value = t.font || 'Pretendard';
    const num = (name, v, step, unit) => h('div', { class: 'unit' }, input(name, v, { type: 'number', step, inputmode: 'decimal' }), h('span', { class: 'mono' }, unit));
    const preview = h('div', { class: 'preview' });
    preview.innerHTML = PostFormat.renderPost(SAMPLE);
    const read = () => ({
      font: sel.value,
      tracking: parseFloat($('[name=tracking]', box).value),
      leading: parseFloat($('[name=leading]', box).value),
      width: parseFloat($('[name=width]', box).value),
    });
    const paint = () => {
      const v = read();
      loadFont(v.font);
      $('.post-body', preview).setAttribute('style', PostFormat.typeVars(v, t));
    };
    box.append(
      card('글 기본값', h('p', { class: 'lead' }, '글마다 따로 정하지 않으면 이 값으로 보여요.'),
        h('div', { class: 'grid4' },
          field('글꼴', sel),
          field('자간', num('tracking', t.tracking, '0.005', 'em')),
          field('행간', num('leading', t.leading, '0.05', '배')),
          field('문단 너비', num('width', t.width, '10', 'px')))),
      card('미리보기', preview));
    box.addEventListener('input', paint);
    box.addEventListener('change', paint);
    paint();

    ctx.onSave(async () => {
      const v = read();
      if (![v.tracking, v.leading, v.width].every(Number.isFinite)) throw new Error('자간 · 행간 · 너비에 숫자를 넣어 주세요');
      const latest = await Api.get('data/site.json');
      latest.type = v;
      await Api.put('data/site.json', latest);
      state.site = latest;
    });
  };

  /* ---------- 페어 정보 ---------- */
  views.pairInfo = async (box, ctx) => {
    const id = ctx.pair, path = 'data/pairs/' + id + '.json';
    const p = await Api.get(path);
    let cover = p.cover || '';

    const whoList = h('datalist', { id: 'who-' + id }, [p.a, p.b].filter(Boolean).map(n => h('option', { value: n })));
    const radio = rowList('radio', p.radio, r => h('div', {},
      input('who', r ? r[0] : '', { list: 'who-' + id, placeholder: '누가', 'aria-label': '누가', class: 'input who' }),
      input('line', r ? r[1] : '', { placeholder: '대사', 'aria-label': '대사' })), '줄 추가', ctx);

    const img = h('img', { alt: '표지 사진', src: media(cover) || null });
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    const pick = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => file.click() }, '바꾸기');
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f) return;
      pick.disabled = true;
      setStatus('사진 올리는 중…', 'busy');
      try {
        const r = await Api.upload(id, f);
        cover = r.path;
        img.src = media(cover);
        markDirty();
      } catch (e) {
        setStatus('사진을 올리지 못했어요 · ' + e.message, 'err');
      } finally { pick.disabled = false; }
    });

    const colors = (name, arr, n) => h('div', { class: 'swatches' }, Array.from({ length: n }, (_, i) => colorInput(name, (arr || [])[i])));

    box.append(
      card('기본 정보',
        h('div', { class: 'grid2' },
          field('페어 이름', input('name', p.name)),
          field('만든 사람', input('owner', p.owner), '@ 없이 적어요'),
          field('A', input('a', p.a)),
          field('B', input('b', p.b), '대화에서 오른쪽에 서요'),
          field('시작일', input('since', p.since, { type: 'date' }), '허브에 D+ 로 보여요')),
        field('관계 요약', textarea('rel', p.rel, { rows: 3 }))),
      card('색',
        h('div', { class: 'color-fields' },
          field('페어 색 4', colors('pal', p.pal, 4)),
          field('클로버 색 2', colors('grad', p.grad, 2)))),
      card('표지 사진', h('div', { class: 'cover' }, h('div', { class: 'cover-img' }, img), h('div', { class: 'cover-side' }, pick, h('span', { class: 'hint' }, 'JPG · PNG · HEIC. 큰 사진은 줄여서 올려요')), file)),
      card('대표 대사', whoList, radio));

    ctx.onSave(async () => {
      const val = n => $(`[name=${n}]`, box).value.trim();
      const fields = {
        name: val('name'), a: val('a'), b: val('b'), owner: val('owner').replace(/^@/, ''), since: val('since'),
        pal: $$('[name=pal]', box).map(colorVal),
        grad: $$('[name=grad]', box).map(colorVal),
        rel: $('[name=rel]', box).value.trim(),
        radio: $$('.radio-row', box).map(r => [$('[name=who]', r).value.trim(), $('[name=line]', r).value.trim()]).filter(r => r[1]),
        cover,
      };
      if (!fields.name) throw new Error('페어 이름을 적어 주세요');
      if (fields.since && !/^\d{4}-\d{2}-\d{2}$/.test(fields.since)) throw new Error('시작일을 확인해 주세요');
      const latest = await Api.get(path);
      Object.assign(latest, fields);
      await Api.put(path, latest);
      state.pairs[id] = latest;
      const head = $(`#nav [data-pair-head="${CSS.escape(id)}"]`);
      if (head) head.textContent = latest.name;
      ctx.setTitle(latest.name + ' · 정보');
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

  window.Admin = { views, state, h, field, input, textarea, card, colorInput, colorVal, rowList, media, markDirty, setStatus, navTo, render };
  window.adminReady = boot();
})();
