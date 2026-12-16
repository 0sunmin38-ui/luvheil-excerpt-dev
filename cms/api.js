/* 저장 서버(cms/server.py) 부르기. 전역 Api. 모두 Promise, 실패하면 Error(서버가 준 문구) */
(function (root) {
  'use strict';
  const enc = encodeURIComponent;

  async function call(method, url, body, raw) {
    const opts = { method, cache: 'no-store', headers: { 'X-Hub-CMS': '1' } };
    if (body !== undefined) {
      opts.body = raw ? body : JSON.stringify(body);
      if (!raw) opts.headers['Content-Type'] = 'application/json';
    }
    let r;
    try { r = await fetch(url, opts); }
    catch (e) { throw new Error('저장 서버에 닿지 않아요 (serve.sh 가 켜져 있나요?)'); }
    const txt = await r.text();
    let data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) { /* JSON 아님 */ }
    if (!r.ok) throw new Error((data && data.error) || (r.status + ' ' + r.statusText));
    return data;
  }

  root.Api = {
    get: path => call('GET', '/api/file?path=' + enc(path)),
    put: (path, obj) => call('PUT', '/api/file?path=' + enc(path), obj),
    del: path => call('DELETE', '/api/file?path=' + enc(path)),
    list: dir => call('GET', '/api/list?dir=' + enc(dir)),
    /* name: Blob(자른 사진 등)처럼 이름이 없을 때 붙일 파일 이름 */
    upload: (pair, file, name) => call('POST', '/api/media?pair=' + enc(pair) + '&name=' + enc(name || file.name || 'img'), file, true),
    remove: mediaPath => call('DELETE', '/api/media?path=' + enc(mediaPath)),
    publish: (pair, id) => call('POST', '/api/publish', { pair, id }),
    unpublish: (pair, id) => call('POST', '/api/unpublish', { pair, id }),
  };
})(window);
