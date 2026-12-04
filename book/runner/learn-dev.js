// Learn dev tools, shared by the dashboard, the lesson pages and the settings page.
// Adds a Settings link in the header, keeps Developer mode in sync, and offers LearnDev.widget(key, label):
// a Feedback box under a section. Boxes show only in Developer mode; the text stays saved when it is off.
// Saved by the runner (state/learn-dev.json), not in your notes.
(function () {
  'use strict';
  var KEY = 'learn-dev', root = document.documentElement;
  // Where "Send" opens a prefilled GitHub issue. Empty = the box only saves a draft on this computer (the make-public script fills it in).
  var ISSUES = window.BB_ISSUES_URL || 'https://github.com/setmax/holy-crab/issues/new';
  var fbs = {}, subs = [];
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* ignore */ } return null; }
  function setDev(on) { root.dataset.dev = on ? '1' : '0'; }
  setDev(ls(KEY) === '1');

  function pull() {
    return fetch('/api/learn/dev', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      fbs = d.feedback || {};
      ls(KEY, d.devMode ? '1' : '0');
      setDev(!!d.devMode);
      subs = subs.filter(function (f) { return f(); });
    }).catch(function () { /* runner offline: keep what we have */ });
  }
  function post(body) {
    return fetch('/api/learn/dev', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error('save failed'); return r.json(); });
  }

  var css = document.createElement('style');
  css.textContent = [
    '.fbw{display:none;margin:14px 0 6px}',
    'html[data-dev="1"] .fbw{display:block}',
    '.fbw .fbtn,.fbw .fbox button{font:inherit;font-size:12.5px;cursor:pointer;border:1px solid var(--line,#d8dbe3);background:transparent;color:var(--muted,#636977);border-radius:8px;padding:4px 10px}',
    '.fbw .fbtn:hover,.fbw .fbox button:hover:not(:disabled){color:var(--text,var(--ink,#23262d));border-color:var(--line2,var(--line,#b8bdc9))}',
    '.fbw .fbtn.has{color:var(--text,var(--ink,#23262d));border-color:var(--accent,#3a5bd9)}',
    '.fbw .fbox{margin-top:8px;padding:10px 12px;border:1px dashed var(--line2,var(--line,#b8bdc9));border-radius:10px;background:var(--panel2,var(--panel-2,#f0f2f6))}',
    '.fbw .fbox[hidden]{display:none}',
    '.fbw .fbox b{display:block;font-size:12.5px;margin-bottom:6px;color:var(--head,var(--ink,#14171f))}',
    '.fbw textarea{width:100%;min-height:78px;resize:vertical;font:inherit;font-size:14px;color:var(--text,var(--ink,#23262d));background:var(--panel,#fff);border:1px solid var(--line,#d8dbe3);border-radius:8px;padding:8px}',
    '.fbw textarea:read-only{opacity:.85}',
    '.fbw .fbrow{display:flex;gap:8px;align-items:center;margin-top:8px}',
    '.fbw .fbox button:disabled{opacity:.4;cursor:default}',
    '.fbw .fbox button{white-space:nowrap}',
    '.fbw .fbmsg{font-size:12px;color:var(--muted,#636977)}',
    '.lsgear{font-size:13px;border:1px solid var(--line,#d8dbe3);border-radius:8px;padding:6px 10px;color:var(--muted,#636977);margin-right:8px;text-decoration:none;display:inline-block;line-height:1.2}',
    '.lsgear:hover{color:var(--text,#23262d);border-color:var(--line2,#b8bdc9)}',
    // E4 daily-mode popup (one per day, only when today has no mode yet)
    '.lpmode{position:fixed;inset:0;z-index:100000;background:rgba(10,12,16,.48);display:flex;align-items:center;justify-content:center;padding:16px}',
    '.lpmode .lpc{position:relative;width:100%;max-width:420px;background:var(--panel,var(--card,#fff));color:var(--text,var(--ink,#23262d));border:1px solid var(--line,#d8dbe3);border-radius:14px;padding:22px 22px 16px;box-shadow:0 18px 50px rgba(0,0,0,.35)}',
    '.lpmode h2{font:600 19px var(--headf,var(--sans,system-ui));color:var(--head,var(--ink,#14171f));margin:0 30px 14px 0}',
    '.lpmode .lpx{position:absolute;top:8px;right:8px;border:0;background:transparent;color:var(--muted,#636977);font-size:20px;line-height:1;padding:6px 9px;border-radius:8px;cursor:pointer}',
    '.lpmode .lpx:hover{background:var(--panel2,var(--code-bg,#eef0f4));color:var(--text,var(--ink,#23262d))}',
    '.lpmode .lpbtns{display:flex;gap:10px;flex-wrap:wrap}',
    '.lpmode .lpbtn{flex:1 1 140px;font:inherit;font-weight:600;padding:10px 16px;border-radius:9px;border:1px solid var(--line,#d8dbe3);background:transparent;color:var(--text,var(--ink,#23262d));cursor:pointer}',
    '.lpmode .lpbtn:hover{border-color:var(--accent,#3a5bd9)}',
    '.lpmode .lpbtn.primary{background:var(--accent,#3a5bd9);border-color:var(--accent,#3a5bd9);color:var(--on-accent,#fff)}',
    '.lpmode .lpbtn.primary:hover{filter:brightness(1.08)}',
    '.lpmode p{margin:14px 0 0;font-size:13.5px;line-height:1.5;color:var(--muted,#636977)}',
    '.lpmode p b{color:var(--text,var(--ink,#23262d))}'
  ].join('\n');
  document.head.appendChild(css);

  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  // --- feedback as a GitHub issue: no key, no server. The browser opens GitHub's "new issue" page with the text filled in; the
  // person presses "Submit new issue" there. The page then clears the box.
  function chapterName() {
    var D = window.DATA;
    if (D && D.chapter != null) return D.chapter + (D.title ? ' · ' + D.title : '');
    return (document.title || '').replace(/\s+·\s+.*$/, '') || 'unknown';
  }
  function systemName() {
    var p = '';
    try { p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''; } catch (e) { /* ignore */ }
    return (p || 'unknown') + ', ' + (navigator.language || '?');
  }
  function issueUrl(key, label, text) {
    var chap = chapterName(), clip = text.length > 3500 ? text.slice(0, 3500) + '\n\n[cut here: please write the rest in the issue]' : text;
    var first = text.replace(/\s+/g, ' ').slice(0, 60);
    var title = '[Feedback] ' + (window.DATA && window.DATA.chapter != null ? 'ch' + window.DATA.chapter + ' · ' : '') + label + ': ' + first + (text.length > 60 ? '…' : '');
    var body = '**Chapter:** ' + chap + '\n**Section:** ' + label + '\n**Where in the book:** `' + key + '`\n**System:** ' + systemName() + '\n\n## What I wrote\n\n' + clip + '\n\n---\n_Sent from the Feedback box in the book._\n';
    return ISSUES + '?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body) + '&labels=feedback';
  }

  function widget(key, label) {
    var w = h('div', 'fbw'), btn = h('button', 'fbtn'), box = h('div', 'fbox'), ta = h('textarea'); ta.dir = 'auto';
    var save = h('button', '', 'Save'), edit = h('button', '', 'Edit'), msg = h('span', 'fbmsg');
    btn.type = save.type = edit.type = 'button';
    box.hidden = true;
    var send = h('button', '', 'Send as GitHub issue'); send.type = 'button';
    box.append(h('b', '', 'Feedback: ' + label), ta, (function () { var r = h('div', 'fbrow'); if (ISSUES) r.append(send, msg); else r.append(save, edit, msg); return r; })());
    w.append(btn, box);
    var editing = false;
    function paint() {
      var saved = fbs[key] && fbs[key].text;
      btn.textContent = 'Feedback' + (saved ? ' ●' : '');
      btn.className = 'fbtn' + (saved ? ' has' : '');
      if (!editing && !ISSUES) ta.value = saved || '';
      var lock = !ISSUES && !!saved && !editing;
      ta.readOnly = lock; save.disabled = lock; edit.disabled = !lock;
      return w.isConnected || !w.parentNode;
    }
    if (ISSUES) {
      ta.placeholder = 'What is wrong or unclear here? A wrong fact, a confusing step, a bug.';
      send.addEventListener('click', function () {
        var text = ta.value.trim();
        if (text.length < 3) { msg.textContent = 'Write at least a few words first.'; return; }
        var win = null;
        try { win = window.open(issueUrl(key, label, text), '_blank', 'noopener'); } catch (e) { win = null; }
        if (!win) { msg.textContent = 'Your browser blocked the new tab. Allow pop-ups for this page and press Send again. Your text is kept.'; return; }
        // sent: clear the box and forget any saved copy
        ta.value = '';
        msg.textContent = 'GitHub opened in a new tab. Press "Submit new issue" there to send it.';
        if (fbs[key]) post({ key: key, text: '' }).then(function (d) { fbs = d.feedback || {}; subs = subs.filter(function (f) { return f(); }); }).catch(function () { /* nothing to remove */ });
        setTimeout(function () { box.hidden = true; msg.textContent = ''; }, 4000);
      });
    }
    btn.addEventListener('click', function () { box.hidden = !box.hidden; if (!box.hidden && !ta.readOnly) ta.focus(); });
    edit.addEventListener('click', function () { editing = true; paint(); ta.focus(); });
    save.addEventListener('click', function () {
      var text = ta.value.trim();
      msg.textContent = 'Saving…';
      post({ key: key, text: text }).then(function (d) {
        fbs = d.feedback || {}; editing = false; msg.textContent = text ? 'Saved' : 'Removed';
        subs = subs.filter(function (f) { return f(); });
        setTimeout(function () { msg.textContent = ''; }, 1500);
      }).catch(function () { msg.textContent = 'Not saved. Is the runner running?'; });
    });
    ta.addEventListener('input', function () { msg.textContent = ''; });
    subs.push(paint); paint();
    return w;
  }

  // --- E4: daily mode popup (any Learn page; once per day, only when today has no mode yet) -----
  function plannerPost(mode) {
    return fetch('/api/learn/planner/mode', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: mode }) })
      .then(function (r) { if (!r.ok) throw new Error('save failed'); return r.json(); });
  }
  function showModePopup(onDone) {
    if (document.querySelector('.lpmode') || !document.body) return;
    var back = h('div', 'lpmode'), card = h('div', 'lpc');
    back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-labelledby', 'lpmode-title');
    var x = h('button', 'lpx', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close and use Free');
    var title = h('h2', '', 'How do you want to study today?'); title.id = 'lpmode-title';
    var free = h('button', 'lpbtn', 'Free'); free.type = 'button';
    var planned = h('button', 'lpbtn primary', 'Go to planner'); planned.type = 'button';
    var txt = h('p'); txt.innerHTML = '<b>Free:</b> pick anything yourself.<br><b>Planner:</b> a list that fits your time, one item at a time.';
    var btns = h('div', 'lpbtns'); btns.append(free, planned);
    card.append(x, title, btns, txt); back.append(card); document.body.append(back);
    var closed = false;
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); close('free'); } }
    function close(mode) {
      if (closed) return;
      closed = true;
      back.remove();
      document.removeEventListener('keydown', key);
      var go = function () {
        window.dispatchEvent(new CustomEvent('learnplanner:mode', { detail: mode }));
        if (typeof onDone === 'function') { onDone(mode); return; }
        if (mode === 'planner') location.href = '/planner';
        else if (location.pathname === '/dashboard' || location.pathname === '/') location.href = '/learn';
      };
      plannerPost(mode).then(go, go);
    }
    x.addEventListener('click', function () { close('free'); });
    free.addEventListener('click', function () { close('free'); });
    planned.addEventListener('click', function () { close('planner'); });
    back.addEventListener('click', function (e) { if (e.target === back) close('free'); });
    document.addEventListener('keydown', key);
    setTimeout(function () { try { planned.focus(); } catch (e) { /* ignore */ } }, 0);
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) { setDev(e.newValue === '1'); pull(); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) pull(); });
  window.addEventListener('focus', pull);

  document.addEventListener('DOMContentLoaded', function () {
    var theme = document.getElementById('theme');
    if (theme && false && !document.querySelector('.lsgear') && !document.querySelector('.side')) {
      var a = h('a', 'lsgear', 'Settings'); a.href = '/learn/settings'; a.title = 'Settings';
      theme.parentNode.insertBefore(a, theme);
    }
  });
  pull();
  window.LearnDev = { widget: widget, pull: pull, post: post, openModePopup: showModePopup, get feedback() { return fbs; } };
})();
