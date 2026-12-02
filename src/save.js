/* ===========================================================================
   save.js - Mid-chapter checkpoint system for "The Call in the Woods"
   - Stores ONE checkpoint (the latest) in localStorage, with an in-memory
     fallback if storage is blocked (private mode, some file:// setups).
   - It does NOT touch the existing "unlocked chapters" save.
   - The game supplies two callbacks:
       capture() -> plain object describing the state worth saving
                    (MUST include `chapter`, a number)
       apply(data) -> puts the game back into that state
   =========================================================================== */
const SaveSystem = (() => {
  'use strict';

  const KEY = 'callInTheWoods.checkpoint';
  const SCHEMA = 1;            // bump this when the shape of captured data changes
  const MIN_INTERVAL = 4000;   // ms between autosaves (event saves can pass {force:true})

  let capture = null;
  let apply = null;
  let isSafe = () => true;
  let lastSave = 0;
  let memory = null;           // fallback copy

  function storage() {
    try {
      const s = window.localStorage;
      s.setItem('__ck_test', '1');
      s.removeItem('__ck_test');
      return s;
    } catch (e) {
      return null;
    }
  }

  // Wire the system to the game. Call once at startup.
  //   isSafe(): return false while it would be unfair to save
  //             (enemy chasing / very close, hiding, cutscene, dead, transition...)
  function configure(opts) {
    capture = opts.capture;
    apply = opts.apply;
    if (typeof opts.isSafe === 'function') isSafe = opts.isSafe;
  }

  // Save a checkpoint. Returns true if something was written.
  //   reason: short label ('chapter-start', 'item', 'journal', 'zone', 'auto'...)
  //   opts.force: skip the MIN_INTERVAL throttle (the safety check still applies)
  function save(reason = 'auto', opts = {}) {
    if (!capture) return false;
    const t = Date.now();
    if (!opts.force && t - lastSave < MIN_INTERVAL) return false;
    if (!isSafe()) return false;

    let data;
    try {
      data = capture();
    } catch (e) {
      console.warn('[SaveSystem] capture failed', e);
      return false;
    }
    if (!data || typeof data.chapter !== 'number') return false;

    const record = { schema: SCHEMA, savedAt: t, reason, data };
    try {
      memory = JSON.parse(JSON.stringify(record));   // deep copy, so later game changes can't alter it
    } catch (e) {
      console.warn('[SaveSystem] state is not serializable', e);
      return false;
    }
    lastSave = t;

    const s = storage();
    if (s) {
      try { s.setItem(KEY, JSON.stringify(record)); } catch (e) { /* quota or blocked: memory copy still works */ }
    }
    return true;
  }

  function read() {
    let rec = null;
    const s = storage();
    if (s) {
      try {
        const raw = s.getItem(KEY);
        if (raw !== null) rec = JSON.parse(raw);
      } catch (e) {
        rec = null;
      }
      if (rec && (rec.schema !== SCHEMA || !rec.data || typeof rec.data.chapter !== 'number')) {
        try { s.removeItem(KEY); } catch (_) {}
        rec = null;
      }
    }
    if (!rec) rec = memory;
    if (!rec || rec.schema !== SCHEMA || !rec.data || typeof rec.data.chapter !== 'number') {
      if (s) { try { s.removeItem(KEY); } catch (_) {} }
      memory = null;
      return null;
    }
    return rec;
  }

  // Is there a checkpoint? Pass a chapter number to require that exact chapter.
  function has(chapter) {
    const rec = read();
    return !!rec && (chapter == null || rec.data.chapter === chapter);
  }

  // Info for the menu ("Continue - Chapter 3, 5 minutes ago").
  function info() {
    const rec = read();
    if (!rec) return null;
    return {
      chapter: rec.data.chapter,
      savedAt: rec.savedAt,
      reason: rec.reason,
      ageMs: Date.now() - rec.savedAt,
    };
  }

  // Load the checkpoint into the game. Returns true on success.
  function resume() {
    const rec = read();
    if (!rec || !apply) return false;
    try {
      apply(JSON.parse(JSON.stringify(rec.data)));   // hand the game its own copy
      return true;
    } catch (e) {
      console.warn('[SaveSystem] apply failed, discarding bad checkpoint', e);
      clear();
      return false;
    }
  }

  // Delete the checkpoint (chapter finished, "New Game", or a corrupt save).
  function clear() {
    memory = null;
    lastSave = 0;
    const s = storage();
    if (s) { try { s.removeItem(KEY); } catch (e) { /* ignore */ } }
  }

  // "just now" / "5 minutes ago" / "2 hours ago" / "3 days ago"
  function formatAge(ms) {
    const m = Math.floor(ms / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + (m === 1 ? ' minute ago' : ' minutes ago');
    const h = Math.floor(m / 60);
    if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    const d = Math.floor(h / 24);
    return d + (d === 1 ? ' day ago' : ' days ago');
  }

  return { configure, save, has, info, resume, clear, formatAge };
})();
