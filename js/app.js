/* App shell: hash router (#/, #/lesson/<id>[/<part>], #/lab, #/play, #/cheatsheet, #/search/<words>, #/progress, #/review, #/fix[/<case>]), side nav with level filter + search,
   lesson renderer, cheat sheet, theme, learned state. Search, progress and review live in study.js, the Fix-it lab in fixit.js. */
(function () {
  'use strict';
  const { h, LEVELS, Study } = PSG;
  const $ = (s) => document.querySelector(s);
  const main = $('#main'), nav = $('#nav'), search = $('#search');
  const learned = new Set(PSG.store.get('learned', []));
  let level = PSG.store.get('level', 'all');
  let query = '';
  let players = [];
  let sandboxes = [];

  const trackOf = (id) => PSG.tracks.find((t) => t.id === id) || { name: id, short: id };
  const isReady = (m) => !!PSG.content[m.id];
  const lvlBadge = (l) => h('span', { class: 'lvl lvl-' + l }, LEVELS[l]);
  const verBadge = (v) => (v ? h('span', { class: 'ver' }, v) : null);

  /* ---------- nav ---------- */
  function matches(m) {
    if (level !== 'all' && m.level !== level) return false;
    if (!query) return true;
    const text = (m.title + ' ' + (m.what || '') + ' ' + (m.since || '')).toLowerCase();
    return query.split(/\s+/).every((w) => text.includes(w));
  }
  function buildNav(currentId) {
    nav.textContent = '';
    const cur = PSG.manifest.find((m) => m.id === currentId);
    PSG.tracks.forEach((t) => {
      const items = PSG.manifest.filter((m) => m.track === t.id && matches(m));
      if (!items.length) return;
      const det = h('details', { class: 'nv-track', open: !!query || (cur ? cur.track === t.id : false) },
        h('summary', null, h('span', null, t.name), h('small', null, items.filter(isReady).length + '/' + items.length)));
      ['b', 'i', 'a'].forEach((l) => {
        const lv = items.filter((m) => m.level === l);
        if (!lv.length) return;
        det.append(h('div', { class: 'nv-lvl' }, LEVELS[l]),
          h('ul', null, lv.map((m) => h('li', null, h('a', {
            href: '#/lesson/' + m.id,
            class: (m.id === currentId ? 'on ' : '') + (isReady(m) ? 'ready' : 'planned') + (learned.has(m.id) ? ' done' : '')
          }, m.title)))));
      });
      nav.append(det);
    });
    if (!nav.children.length) nav.append(h('p', { class: 'nv-empty' }, 'No lesson title matches.'));
    if (query.length > 1) nav.append(textHits());
  }
  /* what the lessons say, below the titles that match */
  function textHits() {
    const found = Study.find(query, level), res = found.map((r) => ({ m: r.m, hits: r.hits.filter((x) => x.part !== 'title') })).filter((r) => r.hits.length);
    const all = found.reduce((n, r) => n + r.hits.length, 0), top = res.slice(0, 6);
    return h('section', { class: 'nv-hits', 'aria-label': 'Matches inside lessons' }, h('div', { class: 'nv-lvl' }, 'Inside lessons'),
      top.length ? h('ul', null, top.map((r) => h('li', null, h('a', { href: Study.hitUrl(r.m, r.hits[0]) }, h('b', null, r.m.title), h('small', null, Study.PART[r.hits[0].part], ': ', Study.snippet(r.hits[0].text, query, 74)))))) : h('p', { class: 'nv-empty' }, 'No match in the text either.'),
      all > top.length ? h('a', { class: 'nv-all', href: '#/search/' + encodeURIComponent(query) }, 'All ' + all + ' matches (Enter) →') : null);
  }

  /* ---------- views ---------- */
  function clear() { players.forEach((p) => p.destroy()); players = []; sandboxes.forEach((s) => s.destroy()); sandboxes = []; main.textContent = ''; window.scrollTo(0, 0); }
  function player(host, spec) { try { players.push(PSG.Player(host, spec)); } catch (e) { host.append(h('p', { class: 'err' }, String(e.message))); } }
  const labSpec = (d) => (d.spec.lanes || d.spec.type ? d.spec : Object.assign({ type: d.type }, d.spec));
  function sandbox(host, spec, id) { if (id) spec = Object.assign({}, spec, { best: Study.missionsDone(id), onMissions: (n) => Study.recordMissions(id, n) }); try { sandboxes.push(PSG.Sandbox(host, spec)); } catch (e) { host.append(h('p', { class: 'err' }, String(e.message))); } }
  const PLAY = {
    title: 'Playground: a simulated PowerShell',
    suggest: ['Get-Process', 'Get-Process | Get-Member', 'Get-Service | Where-Object Status -eq Stopped', 'ls -Recurse -Filter *.log', 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 3', 'Get-Service | Group-Object Status', '$p = Get-Process; $p.Count', 'help']
  };

  function viewHome() {
    clear();
    document.title = 'PowerShell Field Guide';
    const total = PSG.manifest.length, ready = PSG.manifest.filter(isReady).length, next = learned.size ? Study.nextLesson() : null;
    main.append(
      h('header', { class: 'hero' },
        h('p', { class: 'eyebrow' }, 'Tips · tricks · commands · techniques'),
        h('h1', null, 'PowerShell ', h('span', { class: 'amp' }, 'Field'), h('br'), 'Guide'),
        h('p', { class: 'lede' }, 'From your first Get-Help to parallel, remote automation. Every lesson shows the difference with a step-through animation, and the hands-on ones give you a simulated PowerShell to try it yourself.'),
        h('div', { class: 'cta' }, next ? h('a', { class: 'btn', href: '#/lesson/' + next.id }, 'Continue: ' + next.title + ' →') : learned.size ? h('a', { class: 'btn', href: '#/review' }, 'Keep it fresh: review →') : h('a', { class: 'btn', href: '#/lesson/' + PSG.manifest[0].id }, 'Start with the first lesson →'),
          h('a', { class: 'btn ghost', href: '#/fix' }, 'Fix a broken script'), h('a', { class: 'btn ghost', href: '#/play' }, 'Open the playground'), h('a', { class: 'btn ghost', href: '#/cheatsheet' }, 'Cheat sheet')),
        h('div', { class: 'stats' },
          stat(ready, 'lessons'), ready < total ? stat(total - ready, 'planned') : null, stat(PSG.manifest.filter((m) => m.interactive).length, 'hands-on'), stat(PSG.fixit.length, 'broken scripts'), stat(PSG.tracks.length, 'tracks'), stat(Object.keys(PSG.visuals).length, 'visual types'))),
      h('section', { class: 'sec' }, h('h2', null, 'Roadmap'),
        h('p', { class: 'muted' }, 'Each track runs beginner to advanced. A green dot is a lesson you marked learned; ' + (ready < total ? 'a hollow one is planned; ' : '') + '▶ marks a hands-on lesson.'),
        board()),
      h('section', { class: 'sec' }, h('h2', null, 'How a lesson is built'), anatomy()),
      h('section', { class: 'sec' }, h('h2', null, 'Visual types'),
        h('p', { class: 'muted' }, 'Lessons reuse a small set of animation primitives. Try them in the ', h('a', { href: '#/lab' }, 'Visual Lab'), '.'),
        h('div', { class: 'prims' }, (PSG.labDemos || []).map((d) => h('a', { class: 'prim', href: '#/lab/' + d.type },
          h('b', null, d.name), h('span', null, d.blurb), h('small', null, PSG.manifest.filter((m) => m.visual === d.type).length + ' lessons'))),
        h('a', { class: 'prim', href: '#/play' }, h('b', null, 'Sandbox'), h('span', null, 'A simulated PowerShell with missions. Type real pipelines, watch objects flow and drop.'),
          h('small', null, PSG.manifest.filter((m) => m.interactive).length + ' lessons')))));
    buildNav();
  }
  function stat(n, l) { return h('div', { class: 'stat' }, h('b', null, n), h('span', null, l)); }
  function board() {
    return h('div', { class: 'board' }, PSG.tracks.map((t) => h('article', { class: 'bd-track' },
      h('header', null, h('h3', null, t.name), h('p', null, t.blurb)),
      h('div', { class: 'bd-cols' }, ['b', 'i', 'a'].map((l) => {
        const ls = PSG.manifest.filter((m) => m.track === t.id && m.level === l);
        return h('div', { class: 'bd-col' }, h('h4', null, LEVELS[l], h('small', null, ls.length)),
          h('ul', null, ls.map((m) => h('li', null, h('a', { href: '#/lesson/' + m.id, class: (isReady(m) ? 'ready' : 'planned') + (learned.has(m.id) ? ' done' : '') }, m.title, m.interactive ? h('span', { class: 'play-mark', title: 'Hands-on' }, ' ▶') : null)))));
      })))));
  }
  function anatomy() {
    const parts = [
      ['Why', 'One plain-language reason it matters: what breaks, slows down or bites you without it.'],
      ['Live model', 'Step-through animation. Play, pause, step back. Two lanes when comparing A vs B.'],
      ['Try it', 'Hands-on lessons add a simulated PowerShell with missions. Type real commands, the board reacts.'],
      ['Code', 'Commands and scripts, before vs after. Copy button on every block.'],
      ['Tips & commands', 'Short tricks and CLI commands, each with its own why.'],
      ['Gotcha', 'The mistake people actually make in real codebases.'],
      ['Check', 'Three quick questions with the reason behind each answer.']
    ];
    return h('ol', { class: 'anat' }, parts.map(([a, b], n) => h('li', null, h('span', null, String(n + 1).padStart(2, '0')), h('b', null, a), h('p', null, b))));
  }

  function viewLesson(id, part) {
    const m = PSG.manifest.find((x) => x.id === id);
    if (!m) return notFound();
    clear();
    document.title = m.title + ' · PowerShell Field Guide';
    const c = PSG.content[id];
    const t = trackOf(m.track);
    const art = h('article', { class: 'lesson' },
      h('p', { class: 'crumb' }, h('a', { href: '#/' }, 'Roadmap'), ' / ', t.name, ' / ', LEVELS[m.level]),
      h('h1', null, m.title),
      h('div', { class: 'badges' }, lvlBadge(m.level), verBadge(m.since), m.visual ? h('span', { class: 'vis' }, m.visual) : null, m.interactive ? h('span', { class: 'vis hands' }, '▶ hands-on') : null));
    main.append(art);

    if (!c) {
      art.append(h('div', { class: 'planned-card' },
        h('p', { class: 'eyebrow' }, 'Planned'),
        h('p', { class: 'lede' }, m.what || ''),
        h('p', { class: 'muted' }, 'Visual idea: ', m.idea || '—')));
      const demo = (PSG.labDemos || []).find((d) => d.type === m.visual);
      if (demo) {
        const box = h('div', { class: 'block' }, h('h2', null, 'Preview of the ', h('code', null, m.visual), ' visual'), h('p', { class: 'muted' }, 'Placeholder data from the Visual Lab, not this lesson.'));
        art.append(box); player(box, labSpec(demo));
      } else {
        art.append(h('p', { class: 'muted' }, 'The ', h('code', null, m.visual), ' visual is planned and not built yet (see PLAN.md §5).'));
      }
    } else {
      if (c.lead) art.append(h('p', { class: 'lede', html: c.lead }));
      if (c.why) art.append(h('p', { class: 'why', 'data-part': 'why', html: '<b>Why</b>' + c.why }));
      if (c.visual) {
        const box = h('div', { class: 'block', 'data-part': 'visual' }, h('h2', null, 'Live model')); art.append(box);
        player(box, c.visual.lanes || c.visual.type ? c.visual : Object.assign({ type: m.visual }, c.visual)); // single lane defaults to the manifest's visual
      }
      if (c.sandbox) {
        const box = h('div', { class: 'block', 'data-part': 'sandbox' }, h('h2', null, 'Try it')); art.append(box);
        sandbox(box, c.sandbox, id);
      }
      if (c.code && c.code.length) art.append(h('div', { class: 'block', 'data-part': 'code' }, h('h2', null, 'Code'), codeCompare(c.code)));
      if (c.tips && c.tips.length) art.append(h('div', { class: 'block' }, h('h2', null, 'Tips'), h('ul', { class: 'tips' }, c.tips.map((x, n) => h('li', { 'data-part': 'tips.' + n, html: x })))));
      if (c.commands && c.commands.length) art.append(h('div', { class: 'block' }, h('h2', null, 'Commands'),
        h('dl', { class: 'cmds' }, c.commands.map((x, n) => [h('dt', { 'data-part': 'commands.' + n }, PSG.codeBlock(x.cmd, 'ps')), h('dd', { html: '<b>Why</b>' + x.why })]))));
      if (c.gotcha) art.append(h('aside', { class: 'gotcha', 'data-part': 'gotcha', html: '<b>Gotcha</b>' + c.gotcha }));
      if (c.quiz && c.quiz.length) art.append(quiz(c.quiz, id));
      const broken = PSG.Fixit.forLesson(id);
      if (broken.length) art.append(h('div', { class: 'block' }, h('h2', null, 'Fix it'), h('p', { class: 'muted' }, 'Broken scripts where this lesson helps.'), h('div', { class: 'cs-from' }, broken.map((x) => h('a', { class: 'lvl lvl-' + x.level, href: '#/fix/' + x.id }, x.title)))));
      const btn = h('button', { type: 'button', class: 'learn' + (learned.has(id) ? ' on' : ''), onclick: () => {
        learned.has(id) ? learned.delete(id) : learned.add(id);
        PSG.store.set('learned', [...learned]);
        btn.classList.toggle('on'); btn.textContent = learned.has(id) ? '✓ Learned' : 'Mark learned';
        buildNav(id);
        showDue();
      } }, learned.has(id) ? '✓ Learned' : 'Mark learned');
      art.append(btn);
    }
    const idx = PSG.manifest.indexOf(m), prev = PSG.manifest[idx - 1], next = PSG.manifest[idx + 1];
    art.append(h('nav', { class: 'pager' },
      prev ? h('a', { href: '#/lesson/' + prev.id }, '← ', prev.title) : h('span'),
      next ? h('a', { href: '#/lesson/' + next.id }, next.title, ' →') : h('span')));
    buildNav(id);
    if (part) showPart(art, part);
  }

  /* open a lesson at one part, e.g. #/lesson/data-csv/tips.2 (search results and the progress page link this way) */
  function showPart(art, part) {
    const [name, n] = part.split('.');
    if (name === 'code' && n) { const tab = art.querySelectorAll('.cmp-tabs [role=tab]')[n]; if (tab) tab.click(); }
    if (name === 'visual' && n) { const dot = art.querySelectorAll('.pl-dot')[n]; if (dot) dot.click(); }
    const el = [...art.querySelectorAll('[data-part]')].find((x) => x.dataset.part === part || x.dataset.part === name);
    if (!el) return;
    el.scrollIntoView();
    if (name !== 'visual' && name !== 'sandbox') el.classList.add('found');
  }

  function codeCompare(list) {
    if (list.length === 1) return PSG.codeBlock(list[0].src, list[0].lang);
    const panes = list.map((x, n) => h('div', { class: 'cmp-pane', hidden: n > 0 }, h('div', { class: 'cmp-h' }, x.label), PSG.codeBlock(x.src, x.lang)));
    const tabs = list.map((x, n) => h('button', { type: 'button', role: 'tab', class: n ? '' : 'on', onclick: () => {
      tabs.forEach((b, k) => b.classList.toggle('on', k === n)); panes.forEach((p, k) => (p.hidden = k !== n && !wrap.classList.contains('side')));
    } }, x.label));
    const side = h('label', { class: 'cmp-side' }, h('input', { type: 'checkbox', onchange: (e) => {
      wrap.classList.toggle('side', e.target.checked);
      panes.forEach((p, k) => (p.hidden = !e.target.checked && !tabs[k].classList.contains('on')));
    } }), ' Side by side');
    const wrap = h('div', { class: 'cmp' }, h('div', { class: 'cmp-tabs', role: 'tablist' }, tabs, side), h('div', { class: 'cmp-panes' }, panes));
    return wrap;
  }

  function quiz(qs, id) {
    const box = h('div', { class: 'block quiz', 'data-part': 'quiz' }, h('h2', null, 'Check'));
    qs.forEach((q, qi) => {
      const why = h('p', { class: 'qz-why', hidden: true, html: '<b>Why</b>' + q.why });
      const opts = q.options.map((o, oi) => h('button', { type: 'button', class: 'qz-opt', onclick: () => {
        opts.forEach((b, k) => { b.disabled = true; b.classList.toggle('right', k === q.answer); b.classList.toggle('wrong', k === oi && oi !== q.answer); });
        why.hidden = false;
        Study.record(id + ':' + qi, oi === q.answer);
      }, html: o }));
      box.append(h('div', { class: 'qz', 'data-part': 'quiz.' + qi }, h('p', { class: 'qz-q', html: (qi + 1) + '. ' + q.q }), h('div', { class: 'qz-opts' }, opts), why));
    });
    return box;
  }

  function viewLab(focus) {
    clear();
    document.title = 'Visual Lab · PowerShell Field Guide';
    main.append(h('header', { class: 'hero small' },
      h('p', { class: 'eyebrow' }, 'Visual Lab'),
      h('h1', null, 'Animation primitives'),
      h('p', { class: 'lede' }, 'Every lesson visual is built from one of these. Placeholder data, real engine. Use ← → or Space when a player is focused.')));
    (PSG.labDemos || []).forEach((d) => {
      const sec = h('section', { class: 'sec', id: 'lab-' + d.type }, h('h2', null, d.name, ' ', h('code', null, d.type)), h('p', { class: 'muted' }, d.blurb));
      main.append(sec); player(sec, labSpec(d));
    });
    main.append(h('section', { class: 'sec', id: 'lab-compare' }, h('h2', null, 'Code compare'), h('p', { class: 'muted' }, 'Before vs after, as tabs or side by side on wide screens.'), codeCompare(PSG.labCode || [])));
    buildNav();
    if (focus) { const el = document.getElementById('lab-' + focus); if (el) el.scrollIntoView(); }
  }

  function viewPlay() {
    clear();
    document.title = 'Playground · PowerShell Field Guide';
    main.append(h('header', { class: 'hero small' },
      h('p', { class: 'eyebrow' }, 'Playground'),
      h('h1', null, 'Break things safely'),
      h('p', { class: 'lede' }, 'A simulated PowerShell that runs in your browser. Nothing touches your machine: processes, services and files are sample data. Try the commands from any lesson and watch objects flow through the pipeline.')));
    const sec = h('section', { class: 'sec' }); main.append(sec);
    sandbox(sec, PLAY);
    buildNav();
  }

  /* ---------- cheat sheet: every written lesson's commands, grouped by track, deduped, searchable, printable ---------- */
  function cheatRows() {
    const byCmd = new Map();
    PSG.manifest.forEach((m) => {
      const c = PSG.content[m.id];
      if (!c || !c.commands) return;
      c.commands.forEach((x) => {
        const key = x.cmd.trim();
        if (byCmd.has(key)) { const r = byCmd.get(key); if (!r.lessons.includes(m)) r.lessons.push(m); return; }
        byCmd.set(key, { cmd: key, why: x.why, track: m.track, lessons: [m] });
      });
    });
    return [...byCmd.values()];
  }
  function viewCheat() {
    clear();
    document.title = 'Cheat sheet · PowerShell Field Guide';
    const rows = cheatRows(), plain = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; };
    rows.forEach((r) => (r.text = (r.cmd + ' ' + plain(r.why) + ' ' + r.lessons.map((m) => m.title).join(' ')).toLowerCase()));
    const lessonCount = new Set(rows.flatMap((r) => r.lessons.map((m) => m.id))).size;
    const q = h('input', { type: 'search', class: 'cs-q', placeholder: 'Filter commands, e.g. csv, sort, -WhatIf', 'aria-label': 'Filter commands' });
    const count = h('span', { class: 'muted cs-count' });
    const body = h('div', { class: 'cs-body' });
    main.append(
      h('header', { class: 'hero small' },
        h('p', { class: 'eyebrow' }, 'Cheat sheet'),
        h('h1', null, 'Every command in one place'),
        h('p', { class: 'lede' }, 'The commands from every lesson, each with its why and a link back to the lesson that animates it. Filter first to print only what you need.'),
        h('div', { class: 'cs-bar' }, q, h('button', { type: 'button', class: 'btn ghost', onclick: () => window.print() }, 'Print'), count)),
      h('section', { class: 'sec cs' }, body));
    function draw() {
      const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const shown = rows.filter((r) => words.every((w) => r.text.includes(w)));
      body.textContent = '';
      PSG.tracks.forEach((t) => {
        const list = shown.filter((r) => r.track === t.id);
        if (!list.length) return;
        body.append(h('section', { class: 'cs-track' },
          h('h2', null, t.name, h('small', { class: 'muted' }, ' ' + list.length)),
          h('ul', { class: 'cs-list' }, list.map((r) => h('li', { class: 'cs-row' },
            h('div', { class: 'cs-cmd' }, h('code', { class: 'lang-ps', html: PSG.highlight(r.cmd, 'ps') }),
              h('button', { type: 'button', class: 'copy', 'aria-label': 'Copy command', onclick: (e) => {
                const b = e.currentTarget;
                if (navigator.clipboard) navigator.clipboard.writeText(r.cmd).then(() => { b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1200); }, () => {});
              } }, 'Copy')),
            h('p', { class: 'cs-why', html: r.why }),
            h('p', { class: 'cs-from' }, r.lessons.map((m) => h('a', { href: '#/lesson/' + m.id, class: 'lvl lvl-' + m.level }, m.title))))))));
      });
      if (!shown.length) body.append(h('p', { class: 'muted' }, 'No command matches "' + q.value + '".'));
      count.textContent = shown.length === rows.length ? rows.length + ' commands from ' + lessonCount + ' lessons' : shown.length + ' of ' + rows.length + ' commands';
    }
    q.addEventListener('input', draw);
    draw();
    buildNav();
  }

  function notFound() { clear(); main.append(h('div', { class: 'hero small' }, h('h1', null, 'Not found'), h('p', null, h('a', { href: '#/' }, 'Back to the roadmap')))); buildNav(); }

  const dec = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  function page(title, view) {
    clear();
    document.title = title + ' · PowerShell Field Guide';
    const p = view(main); if (p) sandboxes.push(p); // destroyed on the next page change, like a sandbox
    buildNav();
  }
  function showDue() {
    const n = Study.dueCount();
    document.querySelectorAll('.due').forEach((el) => { el.hidden = !n; el.textContent = n; el.setAttribute('aria-label', n + ' due'); });
  }

  function route() {
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    if (parts[0] === 'lesson' && parts[1]) viewLesson(dec(parts[1]), dec(parts[2] || ''));
    else if (parts[0] === 'search') { const q = dec(parts[1] || ''); page('Search', (host) => Study.viewSearch(host, q, level)); }
    else if (parts[0] === 'progress') page('Progress', Study.viewProgress);
    else if (parts[0] === 'review') page('Review', Study.viewReview);
    else if (parts[0] === 'fix' && parts[1]) { const c = PSG.fixit.find((x) => x.id === dec(parts[1])); c ? page(c.title, (host) => PSG.Fixit.viewCase(host, c.id)) : notFound(); }
    else if (parts[0] === 'fix') page('Fix-it lab', PSG.Fixit.viewList);
    else if (parts[0] === 'lab') viewLab(parts[1]);
    else if (parts[0] === 'play') viewPlay();
    else if (parts[0] === 'cheatsheet') viewCheat();
    else viewHome();
    document.body.classList.remove('nav-open');
  }

  /* ---------- chrome ---------- */
  document.querySelectorAll('[data-level]').forEach((b) => {
    b.classList.toggle('on', b.dataset.level === level);
    b.addEventListener('click', () => {
      level = b.dataset.level; PSG.store.set('level', level);
      document.querySelectorAll('[data-level]').forEach((x) => x.classList.toggle('on', x === b));
      if (/^#\/search\//.test(location.hash)) route(); else buildNav((location.hash.match(/lesson\/([^/]+)/) || [])[1]);
    });
  });
  search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); buildNav((location.hash.match(/lesson\/([^/]+)/) || [])[1]); });
  search.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || query.length < 2) return;
    const to = '#/search/' + encodeURIComponent(query);
    if (location.hash === to) document.body.classList.remove('nav-open'); else location.hash = to;
  });
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); document.body.classList.add('nav-open'); search.focus(); }
    if (e.key === 'Escape') document.body.classList.remove('nav-open');
  });
  $('#menu').addEventListener('click', () => document.body.classList.toggle('nav-open'));

  const themes = ['auto', 'light', 'dark'];
  let theme = PSG.store.get('theme', 'auto');
  const themeBtn = $('#theme');
  function applyTheme() {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = theme;
    themeBtn.textContent = { auto: '◐ Auto', light: '☀ Light', dark: '☾ Dark' }[theme];
  }
  themeBtn.addEventListener('click', () => { theme = themes[(themes.indexOf(theme) + 1) % 3]; PSG.store.set('theme', theme); applyTheme(); });
  applyTheme();

  Study.onChange(showDue);
  window.addEventListener('hashchange', route);
  route();
  showDue();
})();
