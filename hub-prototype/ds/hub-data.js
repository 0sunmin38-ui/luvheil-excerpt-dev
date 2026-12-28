/* 허브 데이터 읽기: data/*.json → 화면이 쓰는 모양. 브라우저: window.HubData / node: require */
(function (root) {
  'use strict';
  const dot = d => String(d == null ? '' : d).replace(/-/g, '.');

  /* 페어 JSON → 화면용 Pair. images 는 예전 생성 규칙 그대로.
     사진마다 gift: true 면 «선물» (폴더 사진 > 선물에 모이고 포토부스에서는 빠진다).
     사진이 없을 때 쓰는 표지 12컷은 마지막 3컷을 선물로 보여 준다 (선물 폴더 견본) */
  const SAMPLE_GIFTS = 3;
  function toPair(j) {
    const photos = Array.isArray(j.photos) ? j.photos : [];
    const has = photos.length > 0;
    const images = Array.from({ length: has ? photos.length : 12 }, (_, i) => has
      ? { i, src: photos[i].src, gift: photos[i].gift === true }
      : { i, src: undefined, gift: i >= 12 - SAMPLE_GIFTS });
    const out = Object.assign({}, j, {
      images,
      prompts: Array.isArray(j.prompts) ? j.prompts : [],
      posts: (j.posts || []).map(po => Object.assign({}, po, { date: dot(po.date) })),
    });
    if (has) out.photos = photos.map(p => p.src); else delete out.photos;
    return out;
  }

  /* 정적 폴더(cms/build_static.py)에는 데이터와 점 그림 원본이 hub-files.js 하나에 들어 있다: {경로: 내용}.
     더블클릭해 연 화면(file://)에서는 fetch 도, 그림의 색 읽기도 막히기 때문이다. 없으면 늘 하던 대로 파일을 읽는다 */
  const packed = (root && root.HUB_FILES) || {};
  const img = src => packed[src] || src;

  const getJson = async url => {
    if (packed[url]) return JSON.parse(JSON.stringify(packed[url]));
    const r = await fetch(url);
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return r.json();
  };

  async function load(base = '') {
    const site = await getJson(base + 'data/site.json');
    const pairs = (await Promise.all(site.pairs.map(id => getJson(base + 'data/pairs/' + id + '.json')))).map(toPair);
    return { site, pairs };
  }

  const cache = new Map();
  function post(pairId, postId, base = '') {
    const k = base + '|' + pairId + '/' + postId;
    if (!cache.has(k)) {
      const p = getJson(base + 'data/posts/' + pairId + '/' + postId + '.json');
      p.catch(() => cache.delete(k));
      cache.set(k, p);
    }
    return cache.get(k);
  }

  const api = { toPair, load, post, img };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HubData = api;
})(typeof window !== 'undefined' ? window : this);
