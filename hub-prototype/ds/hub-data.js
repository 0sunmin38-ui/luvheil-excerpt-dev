/* 허브 데이터 읽기: data/*.json → 화면이 쓰는 모양. 브라우저: window.HubData / node: require */
(function (root) {
  'use strict';
  const dot = d => String(d == null ? '' : d).replace(/-/g, '.');

  /* 페어 JSON → 화면용 Pair. images 는 예전 생성 규칙 그대로 */
  function toPair(j) {
    const photos = Array.isArray(j.photos) ? j.photos : [];
    const has = photos.length > 0;
    const images = Array.from({ length: has ? photos.length : 12 }, (_, i) => has
      ? { i, by: photos[i].by || '@' + j.owner, src: photos[i].src }
      : { i, by: '@artist', src: undefined });
    const out = Object.assign({}, j, {
      images,
      posts: (j.posts || []).map(po => Object.assign({}, po, { date: dot(po.date) })),
    });
    if (has) out.photos = photos.map(p => p.src); else delete out.photos;
    return out;
  }

  const getJson = async url => {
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

  const api = { toPair, load, post };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HubData = api;
})(typeof window !== 'undefined' ? window : this);
