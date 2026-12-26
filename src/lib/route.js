/* Hash routes: #/lab?scene=14&level=3. Unknown or malformed input is ignored. */
(function (global) {
  'use strict';

  var PAGES = [
    { id: 'mission', name: 'Start' },
    { id: 'own', name: 'Check yours' },
    { id: 'lab', name: 'Try a scene' },
    { id: 'gallery', name: 'All scenes' },
    { id: 'tradeoff', name: 'Chart' },
    { id: 'failures', name: 'What gets lost' },
    { id: 'method', name: 'How it works' },
    { id: 'export', name: 'Checklist' }
  ];
  var FIELDS = {
    scene: function (v) { return /^([1-9]|1\d|2[0-4])$/.test(v) ? +v - 1 : undefined; },
    level: function (v) { return /^[0-3]$/.test(v) ? +v : undefined; },
    filter: function (v) { return /^(all|clearer|abstain|signal-lost)$/.test(v) ? v : undefined; },
    ref: function (v) { return /^([1-9]|1[01])$/.test(v) ? +v : undefined; }
  };

  function parse(hash) {
    var m = /^#\/([a-z]*)(?:\?(.*))?$/.exec(hash || '');
    var name = m ? m[1] : '';
    var page = PAGES.some(function (p) { return p.id === name; }) ? name : 'mission';
    var params = {};
    if (m && m[2]) {
      m[2].split('&').forEach(function (pair) {
        var kv = pair.split('=');
        if (!Object.prototype.hasOwnProperty.call(FIELDS, kv[0])) return;
        var value = FIELDS[kv[0]](kv[1] || '');
        if (value !== undefined) params[kv[0]] = value;
      });
    }
    return { page: page, params: params };
  }

  function build(page, params) {
    var query = Object.keys(params || {}).map(function (k) {
      return k + '=' + (k === 'scene' ? params[k] + 1 : params[k]);
    }).join('&');
    return '#/' + page + (query ? '?' + query : '');
  }

  var api = { PAGES: PAGES, parse: parse, build: build };
  (global.CS = global.CS || {}).route = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
