/*
 * The one state every page reads and writes, saved to localStorage.
 * Saved data is validated field by field; verdicts are never stored, only
 * which (scene, level) pairs the reader reviewed.
 */
(function (global) {
  'use strict';

  var KEY = 'clearscene.v1';
  // Scene 14 erases its target at L3: the clearest first story.
  function defaults() {
    return { scene: 13, level: 0, galleryLevel: 3, filter: 'all', decisions: {}, visited: {} };
  }
  function int(v, lo, hi) { return typeof v === 'number' && v % 1 === 0 && v >= lo && v <= hi; }
  function isObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  function merge(state, patch) {
    if (!isObject(patch)) return state;
    if (int(patch.scene, 0, 23)) state.scene = patch.scene;
    if (int(patch.level, 0, 3)) state.level = patch.level;
    if (int(patch.galleryLevel, 1, 3)) state.galleryLevel = patch.galleryLevel;
    if (['all', 'clearer', 'abstain', 'signal-lost'].indexOf(patch.filter) >= 0) state.filter = patch.filter;
    ['decisions', 'visited'].forEach(function (field) {
      if (!isObject(patch[field])) return;
      var pattern = field === 'decisions' ? /^(\d|1\d|2[0-3]):[123]$/ : /^[a-z]+$/;
      var clean = {};
      Object.keys(patch[field]).forEach(function (k) {
        if (pattern.test(k) && patch[field][k] === true) clean[k] = true;
      });
      state[field] = clean;
    });
    return state;
  }

  function create(storage) {
    var state = defaults(), saved = true, listeners = [];
    try {
      merge(state, JSON.parse(storage.getItem(KEY)));
    } catch (err) { /* unreadable or blocked: start fresh */ }

    function commit() {
      try { storage.setItem(KEY, JSON.stringify(state)); saved = true; }
      catch (err) { saved = false; }
      listeners.forEach(function (fn) { fn(state); });
    }
    function copy(map) { return Object.assign({}, map); }

    return {
      get: function () { return state; },
      set: function (patch) { merge(state, patch); commit(); },
      record: function (scene, level) {
        var next = copy(state.decisions);
        next[scene + ':' + level] = true;
        this.set({ decisions: next });
      },
      unrecord: function (scene, level) {
        var next = copy(state.decisions);
        delete next[scene + ':' + level];
        this.set({ decisions: next });
      },
      visit: function (page) {
        var next = copy(state.visited);
        next[page] = true;
        this.set({ visited: next });
      },
      reset: function () { state = defaults(); commit(); },
      saved: function () { return saved; },
      on: function (fn) { listeners.push(fn); }
    };
  }

  var api = { create: create };
  (global.CS = global.CS || {}).storeLib = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
