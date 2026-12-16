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
      if (!fields.since) throw new Error('시작일을 넣어 주세요');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.since)) throw new Error('시작일을 확인해 주세요');
      const latest = await Api.get(path);
      /* A·B 이름을 바꾸면 대화 줄(who)과 대표 대사(radio[][0])도 같은 저장에서 새 이름으로 — 안 그러면 B 의 줄이 왼쪽으로 간다.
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
      await Api.put(path, latest);
      state.pairs[id] = latest;
      if (ren.size) {
        $$('.radio-row [name=who]', box).forEach(el => { el.value = swap(el.value.trim()); });
        whoList.replaceChildren(...[latest.a, latest.b].filter(Boolean).map(n => h('option', { value: n })));
      }
      const head = $(`#nav [data-pair-head="${CSS.escape(id)}"]`);
      if (head) head.textContent = latest.name;
      ctx.setTitle(latest.name + ' · 정보');
      return renamed ? '저장됨 · 대화·대표 대사의 이름도 함께 바꿨어요' : '';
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
    const defaultBy = p.owner ? '@' + p.owner : '';

    const grid = h('div', { class: 'photo-grid' });
    const count = h('span', { class: 'hint' });
    const empty = h('p', { class: 'empty' }, '아직 사진이 없어요. 사진을 이 칸에 끌어다 놓거나 추가 버튼을 눌러요.');
    const sync = () => {
      const n = grid.children.length;
      count.textContent = n ? n + '장' : '';
      empty.hidden = n > 0;
      [...grid.children].forEach((t, i) => {
        $('button.left', t).disabled = i === 0;
        $('button.right', t).disabled = i === n - 1;
      });
    };

    let dragTile = null;
    function tile(ph) {
      const t = h('figure', { class: 'photo-tile', draggable: 'true', dataset: { src: ph.src } });
      const move = dir => { if (moveEl(t, dir)) { sync(); ctx.dirty(); $(dir < 0 ? 'button.left' : 'button.right', t).focus(); } };
      t.append(
        h('div', { class: 'photo-img' }, h('img', { src: media(ph.src), alt: '', loading: 'lazy', draggable: 'false' })),
        h('figcaption', {},
          input('by', ph.by, { placeholder: '크레딧', 'aria-label': '크레딧' }),
          h('div', { class: 'photo-tools' },
            h('button', { type: 'button', class: 'icon-btn left', 'aria-label': '앞으로', onclick: () => move(-1) }, '←'),
            h('button', { type: 'button', class: 'icon-btn right', 'aria-label': '뒤로', onclick: () => move(1) }, '→'),
            h('span', { class: 'photo-tools-gap' }),
            h('button', { type: 'button', class: 'icon-btn del', 'aria-label': '사진 지우기', onclick: () => remove(t) }, '✕'))));
      // 크레딧 칸에서 글자를 고를 수 있게, 칸·버튼 위에서 누르면 끌지 않는다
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
      const cover = (state.pairs[id] || p).cover;
      if (src === cover) { setStatus('표지로 쓰는 사진이에요 · 정보에서 표지를 바꾼 뒤 지워 주세요', 'err'); return; }
      if (state.saving) return;
      if (!window.confirm('이 사진을 지울까요?')) return;
      state.saving = true;
      $('#saveBtn').disabled = true;
      setStatus('사진 지우는 중…', 'busy');
      try {
        const latest = await Api.get(path);
        if (latest.cover === src) throw new Error('표지로 쓰는 사진이에요');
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
          grid.append(tile({ src: r.path, by: defaultBy }));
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
      h('p', { class: 'lead' }, '끌어서 순서를 바꿔요. 사진 파일을 이 칸에 끌어다 놓으면 추가돼요. 큰 사진은 줄여서 올려요.'),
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
      const photos = $$('.photo-tile', grid).map(t => ({ src: t.dataset.src, by: $('[name=by]', t).value.trim() }));
      const latest = await Api.get(path);
      latest.photos = photos;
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
    const B = () => (state.pairs[id] || p).b;

    /* 프로필 사진 A/B: 바꾸기 · 비우기(비우면 허브가 기본 모양을 쓴다) */
    const avatars = {};
    function avatarField(key, who) {
      avatars[key] = t[key] || '';
      const img = h('span', { class: 'av-img' });
      const paint = () => {
        img.style.backgroundImage = avatars[key] ? 'url("' + media(avatars[key]).replace(/"/g, '%22') + '")' : '';
        img.textContent = avatars[key] ? '' : [...(who || '?')][0] || '?';
        clear.disabled = !avatars[key];
      };
      const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
      const pick = h('button', { type: 'button', class: 'btn glass-b sm', onclick: () => file.click() }, '바꾸기');
      const clear = h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { avatars[key] = ''; paint(); ctx.dirty(); } }, '비우기');
      file.addEventListener('change', async () => {
        const f = file.files && file.files[0];
        file.value = '';
        if (!f) return;
        pick.disabled = true;
        setStatus('사진 올리는 중…', 'busy');
        try {
          const r = await Api.upload(id, f);
          if (!here()) return;
          avatars[key] = r.path;
          paint();
          markDirty();
        } catch (e) {
          if (here()) setStatus('사진을 올리지 못했어요 · ' + errMsg(e), 'err');
        } finally { pick.disabled = false; }
      });
      paint();
      return h('div', { class: 'av-field' }, img, h('div', { class: 'av-side' }, h('strong', {}, who || key), h('div', { class: 'av-btns' }, pick, clear)), file);
    }

    /* 대사 목록 */
    const whoId = 'talk-who-' + id;
    const whoList = h('datalist', { id: whoId }, [p.a, p.b].filter(Boolean).map(n => h('option', { value: n })));
    const list = h('div', { class: 'rows talk-list' });
    const lineCount = h('span', { class: 'hint' });
    const mark = row => {
      const who = $('[name=who]', row).value.trim();
      row.classList.toggle('noname', !who);
      row.classList.toggle('is-b', !!who && who === B());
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
        input('text', l ? l.text : '', { placeholder: '대사', 'aria-label': '대사' }),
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
          field('A 프로필', avatarField('avatarA', p.a), '비우면 페어 표지 사진'),
          field('B 프로필', avatarField('avatarB', p.b), '비우면 페어 색 + 첫 글자'))),
      card('대사 붙여 넣기',
        h('p', { class: 'lead' }, '한 줄에 하나씩 이름 : 대사 로 적어요. ' + (p.b || 'B') + ' 의 줄은 오른쪽 노란 말풍선, 나머지는 왼쪽에 서요.'),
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
        avatarA: avatars.avatarA,
        avatarB: avatars.avatarB,
        lines,
      });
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

  window.Admin = { views, state, h, field, input, textarea, card, colorInput, colorVal, rowList, moveEl, media, markDirty, setStatus, navTo, render, loadFont, errMsg };
  window.adminReady = boot();
})();
