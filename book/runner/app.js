// Holy Crab app shell (local book, one person, no login): the top bar (crab + wordmark, search, theme) and the left rail.
// Same look as the chapter pages. The pages that use it: Today (/), Learn (/learn), Practice (/practice), Settings (/learn/settings), Donate (/donate).
// Search reads /api/learn/overview (the chapters the runner already lists). No external request: the "new version" bar asks the runner,
// and the runner (version.js) asks GitHub once a day.
(function () {
  const THEMES = ['system', 'light', 'dark'];
  const ICONS = {
    today: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8 14h2M14 14h2"/>',
    learn: '<path d="M4.5 5.2A2.2 2.2 0 0 1 6.7 3H20v15.5H6.7a2.2 2.2 0 0 0-2.2 2.2z"/><path d="M4.5 5.2v15.5"/><path d="M8.5 7.5h7"/>',
    practice: '<rect x="6" y="6" width="3" height="12" rx="1"/><rect x="15" y="6" width="3" height="12" rx="1"/><path d="M9 12h6M3.5 9.5v5M20.5 9.5v5"/>',
    settings: '<circle cx="12" cy="12" r="2.8"/><path d="M9.6 5.1L10.1 2.6L13.9 2.6L14.4 5.1L15.1 5.4L17.3 4L20 6.7L18.6 8.9L18.9 9.6L21.4 10.1L21.4 13.9L18.9 14.4L18.6 15.1L20 17.3L17.3 20L15.1 18.6L14.4 18.9L13.9 21.4L10.1 21.4L9.6 18.9L8.9 18.6L6.7 20L4 17.3L5.4 15.1L5.1 14.4L2.6 13.9L2.6 10.1L5.1 9.6L5.4 8.9L4 6.7L6.7 4L8.9 5.4z"/>',
    stats: '<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="5.5" width="3" height="11.5" rx="1"/><rect x="15.5" y="8.5" width="3" height="8.5" rx="1"/>',
    donate: '<path d="M12 20.5s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.7c0 5.5-7.5 10.1-7.5 10.1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m16.2 16.2 4 4"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"/>',
    moon: '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/>',
  };
  const svg = (name) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  const MAIN = [['/', 'Today', 'today'], ['/learn', 'Learn', 'learn'], ['/practice', 'Practice', 'practice'], ['/stats', 'Stats', 'stats']];
  const FOOT = [['/learn/settings', 'Settings', 'settings'], ['/donate', 'Donate', 'donate']];
  const NAMES = { today: 'Today', learn: 'Learn', practice: 'Practice', stats: 'Stats', settings: 'Settings', donate: 'Donate' };

  function setTabIcon() {
    if (document.querySelector('link[rel="icon"]')) return;
    const l = document.createElement('link'); l.rel = 'icon'; l.type = 'image/png'; l.href = '/learn/crab-32.png';
    document.head.appendChild(l);
    const a = document.createElement('link'); a.rel = 'apple-touch-icon'; a.href = '/learn/crab-180.png';
    document.head.appendChild(a);
  }

  function theme() {
    let t = 'system';
    try { t = localStorage.getItem('bb_theme') || 'system'; } catch { /* private mode */ }
    return THEMES.includes(t) ? t : 'system';
  }
  function resolvedTheme() {
    const t = theme();
    if (t !== 'system') return t;
    try { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch { return 'light'; }
  }
  function paintThemeButton() {
    const b = document.getElementById('theme-toggle');
    if (!b) return;
    const dark = resolvedTheme() === 'dark';
    b.innerHTML = svg(dark ? 'moon' : 'sun');
    b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    b.title = b.getAttribute('aria-label');
  }
  function applyTheme(value) {
    const t = THEMES.includes(value) ? value : theme();
    try { localStorage.setItem('bb_theme', t); } catch { /* ignore */ }
    if (t === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
    paintThemeButton();
    try { document.dispatchEvent(new CustomEvent('bb-theme', { detail: t })); } catch { /* ignore */ }
    return t;
  }

  async function api(path, opts) {
    const o = opts || {};
    const headers = Object.assign({}, o.headers || {});
    if (o.body !== undefined) { headers['Content-Type'] = 'application/json'; headers['X-BB'] = '1'; }
    const r = await fetch(path, { method: o.method || 'GET', headers, body: o.body !== undefined ? JSON.stringify(o.body) : undefined, cache: 'no-store' });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw Object.assign(new Error((j && (j.error && j.error.message || j.error)) || ('HTTP ' + r.status)), { status: r.status, body: j });
    return j;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function active(path) {
    const forced = document.body && document.body.dataset.nav;
    if (forced) return forced;
    if (path === '/' || path === '') return 'today';
    if (path.startsWith('/learn/settings')) return 'settings';
    if (path.startsWith('/donate')) return 'donate';
    if (path.startsWith('/practice')) return 'practice';
    if (path.startsWith('/stats')) return 'stats';
    if (path.startsWith('/learn')) return 'learn';
    return '';
  }

  // The chapter list for search and for the Learn page: one flat list of { number, title, state, lesson }.
  function chapterNumber(title) {
    const m = /^Ch\s*(\d+)(?:\s*[–-]\s*(\d+))?/.exec(title || '');
    return m ? Number(m[2] || m[1]) : 0;
  }
  function chapterTitle(title) { return String(title || '').replace(/^Ch\s*\d+(?:\s*[–-]\s*\d+)?\s*/, '').replace(/\s*\(skim\)\s*$/, ''); }
  let overview = null;
  function loadOverview() {
    if (!overview) overview = api('/api/learn/overview').then((o) => {
      const books = [];
      for (const d of o.domains || []) {
        const items = [];
        for (const s of d.sections || []) for (const it of s.items || []) {
          items.push({ number: chapterNumber(it.title), title: chapterTitle(it.title), fullTitle: it.title, state: it.state, frac: it.frac || 0, progress: it.progress, lesson: it.lesson });
        }
        if (items.length) books.push({ id: d.id, label: d.label || d.id, items });
      }
      return books;
    });
    return overview;
  }
  const label = (it) => 'Ch ' + String(it.number).padStart(2, '0') + ' ' + it.title;
  let index = null;
  function loadIndex() {
    return loadOverview().then((books) => {
      index = [];
      for (const b of books) for (const it of b.items) if (it.lesson) index.push({ kind: b.label, title: label(it), href: it.lesson });
      return index;
    });
  }
  function find(text) {
    const words = String(text || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length || !index) return [];
    const hits = [];
    for (const it of index) {
      const hay = (it.kind + ' ' + it.title).toLowerCase();
      if (words.every((w) => hay.includes(w))) hits.push(it);
      if (hits.length >= 9) break;
    }
    return hits;
  }

  function wireSearch() {
    const input = document.getElementById('search-input');
    const pop = document.getElementById('search-pop');
    const list = document.getElementById('search-list');
    const box = document.getElementById('search-wrap');
    if (!input || !pop || !list || !box) return;
    let hits = [], selected = -1;
    const close = () => { pop.hidden = true; input.setAttribute('aria-expanded', 'false'); selected = -1; };
    const open = () => { pop.hidden = false; input.setAttribute('aria-expanded', 'true'); };
    const render = () => {
      list.replaceChildren();
      if (!hits.length) {
        const e = document.createElement('div'); e.className = 'search-empty';
        e.textContent = input.value.trim() ? 'No chapter matches.' : 'Type a chapter name.';
        list.append(e); open(); return;
      }
      hits.forEach((hit, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'search-hit'; b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', String(i === selected));
        const k = document.createElement('span'); k.className = 'sh-kind'; k.textContent = hit.kind;
        const t = document.createElement('span'); t.className = 'sh-title'; t.textContent = hit.title;
        b.append(k, t);
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('click', () => { location.href = hit.href; });
        list.append(b);
      });
      open();
    };
    const search = () => {
      const q = input.value.trim();
      if (!q) { close(); return; }
      if (!index) { loadIndex().then(() => { hits = find(input.value); selected = -1; render(); }).catch(() => { box.remove(); }); return; }
      hits = find(q); selected = -1; render();
    };
    input.addEventListener('focus', () => { if (input.value.trim()) search(); });
    input.addEventListener('input', search);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (pop.hidden) { search(); return; }
        e.preventDefault();
        selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(hits.length, 1);
        render();
      } else if (e.key === 'Enter') {
        if (pop.hidden) return;
        e.preventDefault();
        const hit = hits[selected >= 0 ? selected : 0];
        if (hit) location.href = hit.href;
      } else if (e.key === 'Escape') {
        input.value = ''; close(); input.blur();
      }
    });
    document.addEventListener('click', (e) => { if (!box.contains(e.target)) close(); });
    const toggle = document.getElementById('search-toggle');
    if (toggle) {
      const setOpen = (on) => {
        box.classList.toggle('open', on);
        toggle.setAttribute('aria-expanded', String(on));
        if (on) input.focus(); else close();
      };
      toggle.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!box.classList.contains('open')); });
      document.addEventListener('click', (e) => { if (!box.contains(e.target) && e.target !== toggle) setOpen(false); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    }
    const focus = () => { if (box.isConnected) { input.focus(); input.select(); } };
    document.addEventListener('keydown', (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement && document.activeElement.tagName) || '');
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); focus(); }
      else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); focus(); }
    });
  }

  function shell() {
    const host = document.getElementById('appbar');
    if (!host) return;
    const cur = active(location.pathname);
    const name = (host.dataset.pageName) || NAMES[cur] || '';
    let crumbs = [];
    try { crumbs = JSON.parse(host.dataset.crumbs || '[]'); } catch { crumbs = []; }
    const crumbHtml = crumbs.length ? `<nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([label, href], i) => (i ? '<span class="csep" aria-hidden="true">/</span>' : '') + (href ? `<a href="${esc(href)}">${esc(label)}</a>` : `<span>${esc(label)}</span>`)).join('')}</nav>` : '';
    const link = ([href, text, key]) => `<a class="item" href="${href}"${key === cur ? ' aria-current="page"' : ''}>${svg(key)}<span>${text}</span></a>`;
    host.outerHTML = `<header class="topbar">
      <div class="topbar-left">
        <a class="wordmark" href="/" aria-label="Holy Crab home"><img class="mark" src="/learn/crab-128.png" alt="" width="49" height="36"><span>Holy <i>Crab</i></span></a>
        ${crumbs.length ? '<span class="sep" aria-hidden="true">/</span>' + crumbHtml : (name ? `<span class="sep" aria-hidden="true">/</span><span class="page-name">${esc(name)}</span>` : '')}
      </div>
      <div class="topbar-right">
        <button class="search-btn" id="search-toggle" type="button" aria-label="Search chapters" aria-expanded="false">${svg('search')}</button>
        <div class="search-wrap" id="search-wrap">
          <div class="search">
            ${svg('search')}
            <input id="search-input" type="search" placeholder="Search chapters" aria-label="Search chapters" role="combobox" aria-expanded="false" aria-controls="search-list" autocomplete="off" spellcheck="false">
            <kbd aria-hidden="true">⌘K</kbd>
          </div>
          <div class="search-pop" id="search-pop" hidden><div id="search-list" role="listbox" aria-label="Search results"></div></div>
        </div>
        <button class="theme-btn" id="theme-toggle" type="button" aria-label="Switch to dark theme">${svg('moon')}</button>
      </div>
    </header>
    <aside class="rail" aria-label="Main">
      <nav class="rail-nav">${MAIN.map(link).join('')}</nav>
      <div class="rail-foot">${FOOT.map(link).join('')}</div>
    </aside>`;
    paintThemeButton();
    wireSearch();
    const toggle = document.getElementById('theme-toggle');
    if (toggle) toggle.addEventListener('click', () => { applyTheme(resolvedTheme() === 'dark' ? 'light' : 'dark'); });
    try { const mq = matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', paintThemeButton); } catch { /* ignore */ }
  }

  // A new version of the book is out: one bar at the top of the app pages (never inside a chapter). "Not now" hides it until the next version.
  function paintUpdate(v) {
    const old = document.getElementById('update-bar');
    if (old) old.remove();
    const wrap = document.querySelector('main.wrap');
    if (!wrap || !v || !v.newer || v.hidden || active(location.pathname) === 'settings') return; // Settings has its own section
    const bar = document.createElement('section');
    bar.id = 'update-bar'; bar.className = 'update-bar'; bar.setAttribute('aria-label', 'New version');
    bar.innerHTML = `<div><b>Holy Crab ${esc(v.latest.version)} is out.</b> <span>You have ${esc(v.version)}. Your progress stays.</span></div>
      <div class="hrow"><a class="btn small-btn" href="/learn/settings#updates">What is new and how to update</a><button class="btn ghost small-btn" type="button">Not now</button></div>`;
    bar.querySelector('button').addEventListener('click', () => { bar.remove(); api('/api/learn/version', { method: 'POST', body: { hide: v.latest.version } }).catch(() => { /* it comes back on the next page */ }); });
    wrap.prepend(bar);
  }
  function askVersion() {
    const get = () => api('/api/learn/version').then((v) => { paintUpdate(v); return v; });
    get().then((v) => { if (v.checking) setTimeout(() => { get().catch(() => {}); }, 4000); }).catch(() => { /* an older runner, or none: no bar */ });
  }

  applyTheme();
  setTabIcon();
  const boot = () => { shell(); askVersion(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();


  // ---- numbers about the learner (GET /api/learn/stats), shared by Today and the Stats page. Pure string builders; every label goes through esc().
  const STATS = (() => {
    const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    const weeksText = (w) => (w == null ? '' : w > 52 ? 'more than a year' : plural(w, 'week'));
    const etaText = (w) => (w > 52 ? 'More than a year to the end' : 'About ' + plural(w, 'week') + ' to the end');
    const load = () => api('/api/learn/stats');
    const headline = (s) => {
      if (!s.hasData) return 'Your numbers start with your first study session.';
      const e = s.effort, r = s.reviews.pass.rate, g = s.gotchas.byChapter[0];
      return (e.activeDays35 >= 20 ? 'You are steady.' : e.activeDays35 >= 8 ? 'You are building the habit.' : 'You are getting started.')
        + (r == null ? '' : r >= 80 ? ' Reviews are strong.' : r >= 60 ? ' Reviews are holding.' : ' Reviews need more attention.')
        + (g && g.open >= 3 ? ' Chapter ' + g.chapter + ' is where you slip.' : '');
    };
    const cellOpacity = (m) => (m > 0 ? (0.3 + Math.min(m, 60) / 60 * 0.62).toFixed(2) : '0.12');
    const dayHeader = (first) => '<div class="st-cal-days">' + [0, 1, 2, 3, 4, 5, 6].map((i) => '<span>' + DAY_LETTERS[(first + i) % 7] + '</span>').join('') + '</div>';
    const heat = (cells, extraClass) => '<div class="st-cal ' + (extraClass || '') + '" role="img" aria-label="Study minutes for each of the last 35 days">'
      + cells.map((m, i) => '<i' + (i === cells.length - 1 ? ' class="now"' : '') + ' style="opacity:' + cellOpacity(m) + '" title="' + m + ' min"></i>').join('') + '</div>';
    const bars = (vals, labels, hi, h) => {
      const mx = Math.max(1, ...vals);
      return '<div class="st-bars">' + vals.map((v, i) => '<div><i' + (i === hi ? ' class="hi"' : '') + ' style="height:' + Math.max(4, Math.round(v / mx * (h || 90))) + 'px" title="' + v + ' min"></i><span>' + esc(labels[i]) + '</span></div>').join('') + '</div>';
    };
    const hbars = (rows, cls) => '<div class="st-hbars ' + (cls || '') + '">' + rows.map(([label, pct, value]) => '<div class="st-hb"><span>' + esc(label) + '</span><span class="tr"><b style="width:' + Math.max(0, Math.min(100, pct || 0)) + '%"></b></span><span>' + esc(value) + '</span></div>').join('') + '</div>';
    const ladder = (counts, mastered) => {
      const all = counts.concat([mastered]), mx = Math.max(1, ...all), names = ['D1', 'D3', 'D7', 'D14', 'D30', 'DONE'];
      return '<div class="st-ladder">' + all.map((c, i) => '<div><b>' + c + '</b><i style="height:' + Math.max(6, Math.round(c / mx * 80)) + 'px"></i><span>' + names[i] + '</span></div>').join('') + '</div>';
    };
    const chapterMap = (chs, cls) => '<div class="st-cmap ' + (cls || '') + '" role="img" aria-label="Progress in each chapter">' + chs.map((c) => '<em title="Chapter ' + c.n + ': ' + c.done + ' of ' + c.total + ' parts"><u style="height:' + Math.round(c.frac * 100) + '%"></u></em>').join('') + '</div>';
    return { load, etaText, headline, dayHeader, heat, bars, hbars, ladder, chapterMap, plural, weeksText };
  })();

  window.BBApp = { stats: STATS, api, esc, applyTheme, theme, resolvedTheme, THEMES, loadOverview, chapterNumber };
})();
