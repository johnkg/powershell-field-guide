/* Learning tools: answer log with spaced review, full-text search, and the Search / Progress / Review pages.
   No DOM work at load time (tools/check.js runs this file without a DOM).

   Storage (all under psg.*):
     learned   [lessonId]
     review    { key: { s: step, at: due time, ok: 0|1 } }   key = "<lessonId>:<quiz index>" or "c:<command text>"
     missions  { lessonId: most missions done in one go }
     fixit     { caseId: { n: runs, clues } }                 best try of each Fix-it case (fewest clues, then runs)
   Quiz keys use the index, so add new questions at the END of a lesson's quiz array. */
(function () {
  'use strict';
  const { h, store, LEVELS } = PSG;
  const STEPS = [1, 3, 7, 16, 35]; // days until a right answer is asked again
  const SIZE = 10;                 // questions per review round

  const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ', rarr: '→', larr: '←', times: '×', hellip: '…', mdash: '—', ndash: '–' };
  const plain = (html) => String(html == null ? '' : html).replace(/<[^>]+>/g, '').replace(/&(#\d+|\w+);/g, (m, e) => (e[0] === '#' ? String.fromCodePoint(+e.slice(1)) : ENT[e] || m)).replace(/\s+/g, ' ').trim();
  const written = () => PSG.manifest.filter((m) => PSG.content[m.id]);
  const trackName = (id) => (PSG.tracks.find((t) => t.id === id) || { name: id }).name;
  const lvl = (m) => h('span', { class: 'lvl lvl-' + m.level }, LEVELS[m.level]);

  /* ---------- state ---------- */
  const mem = {}; // keeps the page usable when storage is blocked
  const load = (k, d) => { const v = store.get(k, mem[k] === undefined ? d : mem[k]); return v && typeof v === 'object' ? v : d; };
  const save = (k, v) => { mem[k] = v; store.set(k, v); };
  const inDays = (n, now) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime(); }; // from midnight, so "tomorrow" is due all day
  const listeners = [];
  const changed = () => listeners.forEach((f) => f());

  /* right: next step, unless it was not due yet. wrong: back to the start and due at once. */
  function record(key, ok, now) {
    now = now || Date.now();
    const log = load('review', {}), r = log[key];
    if (ok && r && r.ok && r.at > now) return;
    const s = ok && r && r.ok ? Math.min(r.s + 1, STEPS.length - 1) : 0;
    log[key] = { s, at: ok ? inDays(STEPS[s], now) : now, ok: ok ? 1 : 0 };
    save('review', log); changed();
  }
  function recordMissions(id, n) {
    const all = load('missions', {});
    if ((all[id] || 0) >= n) return;
    all[id] = n; save('missions', all); changed();
  }

  function recordFix(id, n, clues) {
    const all = load('fixit', {}), old = all[id];
    if (old && (old.clues < clues || (old.clues === clues && old.n <= n))) return;
    all[id] = { n, clues }; save('fixit', all); changed();
  }

  /* ---------- review items ---------- */
  function items(mode) {
    if (mode !== 'cards') return written().flatMap((m) => (PSG.content[m.id].quiz || []).map((q, i) => ({ key: m.id + ':' + i, m, q })));
    const seen = new Set();
    return written().flatMap((m) => (PSG.content[m.id].commands || []).filter((c) => !seen.has(c.cmd.trim()) && seen.add(c.cmd.trim())).map((c) => ({ key: 'c:' + c.cmd.trim(), m, c })));
  }
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function pool(o, now) {
    now = now || Date.now();
    const log = load('review', {}), learned = new Set(load('learned', []));
    const all = items(o.mode).filter((x) => (!o.track || x.m.track === o.track) && (!o.learnedOnly || learned.has(x.m.id)));
    const due = all.filter((x) => log[x.key] && log[x.key].at <= now).sort((a, b) => log[a.key].ok - log[b.key].ok || log[a.key].at - log[b.key].at);
    const later = all.filter((x) => log[x.key] && log[x.key].at > now);
    return { all, due, fresh: all.filter((x) => !log[x.key]), next: later.length ? Math.min(...later.map((x) => log[x.key].at)) : null };
  }
  const dueCount = () => pool({ mode: 'quiz' }).due.length + pool({ mode: 'cards' }).due.length;

  /* ---------- stats ---------- */
  function lessonStats(m) {
    const c = PSG.content[m.id] || {}, log = load('review', {}), qs = c.quiz || [];
    const missions = c.sandbox && c.sandbox.missions ? c.sandbox.missions.length : 0;
    const ans = qs.map((q, i) => log[m.id + ':' + i]).filter(Boolean);
    return { m, learned: load('learned', []).includes(m.id), quiz: qs.length, right: ans.filter((r) => r.ok).length, wrong: ans.filter((r) => !r.ok).length, missions, done: Math.min(load('missions', {})[m.id] || 0, missions) };
  }
  const sum = (list, k) => list.reduce((n, x) => n + (+x[k] || 0), 0);
  const nextLesson = () => { const l = new Set(load('learned', [])); return written().find((m) => !l.has(m.id)) || null; };

  /* ---------- search ---------- */
  const PART = { title: 'Lesson', lead: 'Intro', why: 'Why', visual: 'Animation', sandbox: 'Mission', code: 'Code', tips: 'Tip', commands: 'Command', gotcha: 'Gotcha', quiz: 'Question' };
  const WEIGHT = { title: 40, commands: 9, lead: 7, tips: 6, gotcha: 6, why: 5, code: 4, sandbox: 3, visual: 3, quiz: 2 };
  let index = null;
  function buildIndex() {
    return written().map((m) => {
      const c = PSG.content[m.id], e = [], add = (part, n, text) => { if (text) e.push({ part, sec: n == null ? part : part + '.' + n, text, low: text.toLowerCase() }); };
      add('title', null, m.title + ' · ' + plain(m.what));
      add('lead', null, plain(c.lead)); add('why', null, plain(c.why)); add('gotcha', null, plain(c.gotcha));
      const v = c.visual || {}, caps = v.captions || ((v.lanes || [v])[0].steps || []).map((s) => s.caption);
      (caps || []).forEach((t, i) => add('visual', i, plain(t)));
      ((c.sandbox && c.sandbox.missions) || []).forEach((x) => add('sandbox', null, plain(x.text) + ' ' + (x.hint || '')));
      (c.code || []).forEach((x, i) => add('code', i, (x.label ? x.label + ': ' : '') + String(x.src).replace(/\s+/g, ' ').trim()));
      (c.tips || []).forEach((t, i) => add('tips', i, plain(t)));
      (c.commands || []).forEach((x, i) => add('commands', i, x.cmd.replace(/\s+/g, ' ').trim() + ' · ' + plain(x.why)));
      (c.quiz || []).forEach((x, i) => add('quiz', i, plain(x.q))); // the question only: options and reasons would give answers away
      return { m, entries: e, title: m.title.toLowerCase() };
    });
  }
  const wordsOf = (q) => q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  /* a hit is one part of a lesson that holds every word (words in the lesson title count too) */
  function find(q, level) {
    const words = wordsOf(q), phrase = words.join(' ');
    if (phrase.length < 2) return [];
    index = index || buildIndex();
    return index.filter((l) => !level || level === 'all' || l.m.level === level).map((l) => {
      const hits = l.entries.map((e) => {
        const inText = words.filter((w) => e.low.includes(w));
        if (!inText.length || !words.every((w) => inText.includes(w) || l.title.includes(w))) return null;
        const starts = words.filter((w) => { const i = e.low.indexOf(w); return i === 0 || (i > 0 && !/[a-z0-9]/.test(e.low[i - 1])); }).length;
        return Object.assign({ score: WEIGHT[e.part] + (e.low.includes(phrase) && words.length > 1 ? 10 : 0) + starts * 2 + (e.part === 'title' && words.every((w) => l.title.includes(w)) ? 60 : 0) }, e);
      }).filter(Boolean).sort((a, b) => b.score - a.score);
      return hits.length ? { m: l.m, hits, score: hits[0].score + Math.min(hits.length, 8) } : null;
    }).filter(Boolean).sort((a, b) => b.score - a.score);
  }
  /* text around the first match, with every match marked */
  function snippet(text, q, len) {
    const words = wordsOf(q), low = text.toLowerCase(), at = Math.min(...words.map((w) => low.indexOf(w)).filter((i) => i >= 0), text.length);
    let a = at === text.length || at < len * 0.4 ? 0 : text.indexOf(' ', at - Math.round(len * 0.3)) + 1;
    if (a > at) a = at;
    let b = Math.min(text.length, a + len); if (b < text.length) { const s = text.lastIndexOf(' ', b); if (s > at) b = s; }
    const part = text.slice(a, b), re = new RegExp('(' + words.slice().sort((x, y) => y.length - x.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    return [a ? '… ' : ''].concat(part.split(re).map((s, i) => (i % 2 ? h('mark', null, s) : s)), b < text.length ? ' …' : '');
  }
  const hitUrl = (m, hit) => '#/lesson/' + m.id + (hit.part === 'title' ? '' : '/' + hit.sec);

  function viewSearch(host, q, level) {
    const res = find(q, level), n = res.reduce((k, r) => k + r.hits.length, 0);
    const box = h('input', { type: 'search', class: 'cs-q', value: q, placeholder: 'Search every lesson, e.g. ErrorAction Stop', 'aria-label': 'Search all lessons' });
    host.append(
      h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Search'), h('h1', null, q ? '“' + q + '”' : 'Search every lesson'),
        h('form', { class: 'cs-bar', onsubmit: (e) => { e.preventDefault(); location.hash = '#/search/' + encodeURIComponent(box.value.trim()); } }, box, h('button', { class: 'btn', type: 'submit' }, 'Search'),
          q ? h('span', { class: 'muted cs-count', role: 'status' }, n + (n === 1 ? ' match in ' : ' matches in ') + res.length + (res.length === 1 ? ' lesson' : ' lessons') + (level && level !== 'all' ? ' · ' + LEVELS[level] + ' only' : '')) : null)));
    if (q && !res.length) host.append(h('section', { class: 'sec' }, h('p', { class: 'muted' }, 'Nothing found. Every word has to appear in the same part of a lesson, so try fewer words' + (level && level !== 'all' ? ', or set the level filter back to All' : '') + '.')));
    const words = wordsOf(q), broken = words.join('').length < 2 ? [] : (PSG.fixit || []).filter((c) => (!level || level === 'all' || c.level === level) && words.every((w) => (c.title + ' ' + plain(c.report)).toLowerCase().includes(w)));
    if (broken.length) host.append(h('section', { class: 'sec' }, h('h2', null, 'Practise it in the Fix-it lab'), h('div', { class: 'cs-from' }, broken.map((c) => h('a', { class: 'lvl lvl-' + c.level, href: '#/fix/' + c.id }, c.title)))));
    host.append(h('section', { class: 'sec sr' }, res.map((r) => {
      const more = r.hits.slice(4), list = h('ul', null, r.hits.slice(0, 4).map(li));
      function li(x) { return h('li', null, h('a', { href: hitUrl(r.m, x) }, h('small', null, PART[x.part]), h('span', null, snippet(x.text, q, 170)))); }
      return h('article', { class: 'sr-l' }, h('header', null, h('h2', null, h('a', { href: '#/lesson/' + r.m.id }, r.m.title)), lvl(r.m), h('span', { class: 'muted' }, trackName(r.m.track))), list,
        more.length ? h('button', { type: 'button', class: 'chip', onclick: (e) => { list.append(...more.map(li)); e.currentTarget.remove(); } }, more.length + ' more') : null);
    })));
  }

  /* ---------- progress page ---------- */
  function bar(label, n, of) {
    return of ? h('div', { class: 'pg-bar' }, h('span', null, label), h('i', { role: 'img', 'aria-label': label + ': ' + n + ' of ' + of }, h('b', { style: { width: (n / of) * 100 + '%' } })), h('small', null, n + '/' + of)) : null;
  }
  function viewProgress(host) {
    const all = written().map(lessonStats), next = nextLesson(), due = dueCount(), weak = all.filter((x) => x.wrong);
    const num = (n, of, l) => h('div', { class: 'stat' }, h('b', null, n, h('small', null, ' / ' + of)), h('span', null, l));
    const fixes = (PSG.fixit || []).filter((c) => load('fixit', {})[c.id]).length, any = fixes || all.some((x) => x.learned || x.right || x.wrong || x.done);
    const log = load('review', {}), cards = items('cards');
    host.append(
      h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Progress'), h('h1', null, any ? 'Where you are' : 'Nothing here yet'),
        h('p', { class: 'lede' }, any ? 'Saved in this browser only. Nothing is sent anywhere.' : 'Mark a lesson learned, answer its questions or finish its missions, and it shows up here. It is saved in this browser only.'),
        h('div', { class: 'stats' }, num(sum(all, 'learned'), all.length, 'lessons learned'), num(sum(all, 'right'), sum(all, 'quiz'), 'questions right'), num(sum(all, 'done'), sum(all, 'missions'), 'missions done'), num(cards.filter((x) => log[x.key] && log[x.key].ok).length, cards.length, 'commands known'), num(fixes, (PSG.fixit || []).length, 'scripts fixed')),
        h('div', { class: 'cta' }, next ? h('a', { class: 'btn', href: '#/lesson/' + next.id }, 'Next: ' + next.title + ' →') : h('a', { class: 'btn', href: '#/review' }, 'All lessons learned. Keep them fresh →'), h('a', { class: 'btn ghost', href: '#/review' }, due ? 'Review ' + due + ' due' : 'Review'), h('a', { class: 'btn ghost', href: '#/fix' }, 'Fix-it lab'))));
    if (weak.length) host.append(h('section', { class: 'sec' }, h('h2', null, 'Worth another look'), h('p', { class: 'muted' }, 'You got a question wrong here and have not fixed it yet.'),
      h('div', { class: 'cs-from' }, weak.map((x) => h('a', { class: 'lvl lvl-' + x.m.level, href: '#/lesson/' + x.m.id + '/quiz' }, x.m.title)))));
    host.append(h('section', { class: 'sec' }, h('h2', null, 'By track'), h('div', { class: 'pg' }, PSG.tracks.map((t) => {
      const l = all.filter((x) => x.m.track === t.id);
      return h('article', { class: 'bd-track' }, h('h3', null, t.name), bar('Learned', sum(l, 'learned'), l.length), bar('Questions', sum(l, 'right'), sum(l, 'quiz')), bar('Missions', sum(l, 'done'), sum(l, 'missions')),
        h('details', null, h('summary', null, 'Lessons'), h('ul', { class: 'pg-l' }, l.map((x) => h('li', null, h('a', { href: '#/lesson/' + x.m.id, class: 'ready' + (x.learned ? ' done' : '') }, x.m.title, x.learned ? h('span', { class: 'sr-only' }, ' (learned)') : null), h('small', null, x.right + '/' + x.quiz + ' quiz' + (x.missions ? ' · ' + x.done + '/' + x.missions + ' missions' : '')))))));
    }))));
    host.append(backup());
  }
  function backup() {
    const msg = h('p', { class: 'muted', role: 'status' });
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => {
      const f = file.files[0]; if (!f) return;
      f.text().then((t) => { restore(t); location.reload(); }).catch(() => { msg.textContent = 'That file is not a PowerShell Field Guide backup. Nothing was changed.'; file.value = ''; });
    } });
    let armed = false;
    const reset = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
      if (!armed) { armed = true; reset.textContent = 'Really erase? Click again'; msg.textContent = 'This erases learned marks, answers, missions and fixed scripts in this browser. It cannot be undone, so save a backup first if you may want them back.'; setTimeout(() => { armed = false; reset.textContent = 'Reset progress'; }, 6000); return; }
      ['learned', 'review', 'missions', 'fixit', 'scripts'].forEach((k) => save(k, k === 'learned' ? [] : {})); location.reload();
    } }, 'Reset progress');
    return h('section', { class: 'sec' }, h('h2', null, 'Backup'), h('p', { class: 'muted' }, 'Clearing browser data erases your progress. A backup file also moves it to another computer.'),
      h('div', { class: 'cta' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => {
        const a = h('a', { href: URL.createObjectURL(new Blob([dump()], { type: 'application/json' })), download: 'powershell-field-guide-progress.json' });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); msg.textContent = 'Backup saved to your downloads.';
      } }, 'Save backup'), h('button', { type: 'button', class: 'btn ghost', onclick: () => file.click() }, 'Load backup'), reset, file), msg);
  }
  const dump = () => JSON.stringify({ app: 'powershell-field-guide', learned: load('learned', []), review: load('review', {}), missions: load('missions', {}), fixit: load('fixit', {}) });
  /* takes only what it understands, so a damaged or edited file cannot break the pages */
  function restore(text) {
    const d = JSON.parse(text), ids = new Set(PSG.manifest.map((m) => m.id));
    if (!d || d.app !== 'powershell-field-guide') throw new Error('not a backup');
    const review = {}, missions = {}, fixit = {}, known = new Set((PSG.fixit || []).map((c) => c.id));
    Object.entries(d.review || {}).forEach(([k, r]) => { if (r && Number.isFinite(r.at)) review[k] = { s: Math.max(0, Math.min(STEPS.length - 1, r.s | 0)), at: r.at, ok: r.ok ? 1 : 0 }; });
    Object.entries(d.missions || {}).forEach(([k, n]) => { if (ids.has(k) && n > 0) missions[k] = n | 0; });
    Object.entries(d.fixit || {}).forEach(([k, r]) => { if (known.has(k) && r && r.n > 0) fixit[k] = { n: r.n | 0, clues: Math.max(0, r.clues | 0) }; });
    save('fixit', fixit); save('learned', (Array.isArray(d.learned) ? d.learned : []).filter((x) => ids.has(x))); save('review', review); save('missions', missions);
  }

  /* ---------- review page ---------- */
  function viewReview(host) {
    const o = Object.assign({ mode: 'quiz', track: '', learnedOnly: false, flip: false }, load('reviewOpts', {}));
    if (o.track && !PSG.tracks.some((t) => t.id === o.track)) o.track = '';
    const stage = h('section', { class: 'sec rv' });
    let onKey = null;
    host.append(h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Review'), h('h1', null, 'Remember it next month'),
      h('p', { class: 'lede' }, 'Right answers come back after 1, 3, 7, 16 and 35 days. Wrong ones come back in the same round, then again the next day. Answers you give inside a lesson count too.')), stage);
    const key = (e) => { if (onKey && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) onKey(e); };
    document.addEventListener('keydown', key);
    setup();

    function setup() {
      onKey = null; stage.textContent = '';
      const learnedAny = load('learned', []).length > 0; if (!learnedAny) o.learnedOnly = false;
      const p = pool(o), keep = () => { save('reviewOpts', o); setup(); };
      const seg = (v, label) => h('button', { type: 'button', class: o.mode === v ? 'on' : '', 'aria-pressed': String(o.mode === v), onclick: () => { o.mode = v; keep(); } }, label);
      const check = (k, label, off) => h('label', { class: 'rv-c' }, h('input', { type: 'checkbox', checked: o[k], disabled: off, onchange: (e) => { o[k] = e.target.checked; keep(); } }), ' ' + label);
      const round = p.due.concat(shuffle(p.fresh)).slice(0, SIZE);
      stage.append(h('div', { class: 'rv-box' },
        h('div', { class: 'levels', role: 'group', 'aria-label': 'What to review' }, seg('quiz', 'Quiz questions'), seg('cards', 'Command cards')),
        h('label', { class: 'rv-c' }, 'Track ', h('select', { onchange: (e) => { o.track = e.target.value; keep(); } }, [{ id: '', name: 'All tracks' }].concat(PSG.tracks).map((t) => h('option', { value: t.id, selected: t.id === o.track }, t.name)))),
        check('learnedOnly', 'Only lessons I marked learned' + (learnedAny ? '' : ' (none yet)'), !learnedAny),
        o.mode === 'cards' ? check('flip', 'Show the why first, guess the command') : null,
        h('p', { class: 'rv-n', role: 'status' }, h('b', null, p.due.length), ' due · ', h('b', null, p.fresh.length), ' new · ', h('b', null, p.all.length), ' in all'),
        round.length ? h('button', { type: 'button', class: 'btn', onclick: () => run(round) }, 'Start ' + round.length)
          : h('div', null, h('p', { class: 'muted' }, p.all.length ? 'All caught up. The next one is due ' + new Date(p.next).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + '.' : 'Nothing matches these choices.'),
            p.all.length ? h('button', { type: 'button', class: 'btn ghost', onclick: () => run(shuffle(p.all).slice(0, SIZE)) }, 'Practise anyway') : null)));
    }

    function run(list) {
      const queue = list.map((x) => ({ x, again: false })), missed = []; let right = 0, i = 0;
      step();
      function step() {
        stage.textContent = ''; onKey = null;
        if (i >= queue.length) return finish();
        const { x, again } = queue[i];
        const next = h('button', { type: 'button', class: 'btn', onclick: () => { i++; step(); } }, i + 1 < queue.length ? 'Next' : 'See result');
        const after = h('div', { class: 'rv-after', hidden: true });
        const card = h('div', { class: 'rv-box' }, h('div', { class: 'rv-top' }, h('span', null, i + 1 + ' / ' + queue.length + (again ? ' · again' : '')), h('button', { type: 'button', class: 'chip', onclick: () => { i = queue.length; step(); } }, 'Stop')),
          h('i', { class: 'rv-line', 'aria-hidden': 'true' }, h('b', { style: { width: (i / queue.length) * 100 + '%' } })));
        const answered = (ok) => {
          if (!again) { record(x.key, ok); if (ok) right++; else { missed.push(x); queue.push({ x, again: true }); } } else if (ok) record(x.key, true);
          next.textContent = i + 1 < queue.length ? 'Next' : 'See result'; // a wrong answer just made the queue longer
        };
        const lesson = h('a', { href: '#/lesson/' + x.m.id }, x.m.title);
        x.q ? quizCard(card, x, after, answered, next, lesson) : cmdCard(card, x, after, answered, next, lesson);
        card.append(after); stage.append(card);
        const head = card.querySelector('.rv-q'); head.tabIndex = -1; head.focus({ preventScroll: true });
        if (card.getBoundingClientRect().top < 60) card.scrollIntoView();
      }
      function finish() {
        const asked = Math.min(i, list.length), seen = right + missed.length;
        stage.append(h('div', { class: 'rv-box' }, h('h2', { class: 'rv-q', tabindex: '-1' }, seen ? right + ' of ' + seen + ' right first time' : 'Stopped before the first answer'),
          missed.length ? h('div', null, h('p', { class: 'muted' }, 'You will see these again soon. The lesson explains each one:'), h('div', { class: 'cs-from' }, [...new Set(missed.map((x) => x.m))].map((m) => h('a', { class: 'lvl lvl-' + m.level, href: '#/lesson/' + m.id }, m.title)))) : asked && seen ? h('p', { class: 'muted' }, 'Clean round. Each of these waits longer before it comes back.') : null,
          h('div', { class: 'cta' }, h('button', { type: 'button', class: 'btn', onclick: setup }, 'Another round'), h('a', { class: 'btn ghost', href: '#/progress' }, 'See progress'))));
        stage.querySelector('.rv-q').focus({ preventScroll: true });
      }
    }
    function quizCard(card, x, after, answered, next, lesson) {
      let done = false;
      const opts = x.q.options.map((t, k) => h('button', { type: 'button', class: 'qz-opt', onclick: () => pick(k), html: '<kbd>' + (k + 1) + '</kbd> ' + t }));
      card.append(h('p', { class: 'qz-q rv-q', html: x.q.q }), h('div', { class: 'qz-opts' }, opts));
      function pick(k) {
        if (done) return; done = true;
        const ok = k === x.q.answer;
        opts.forEach((b, n) => { b.disabled = true; b.classList.toggle('right', n === x.q.answer); b.classList.toggle('wrong', n === k && !ok); });
        after.append(h('p', { class: 'qz-why', role: 'status' }, h('b', null, ok ? 'Right' : 'Not quite'), h('span', { html: x.q.why })), h('p', { class: 'muted' }, 'From ', lesson), next);
        after.hidden = false; answered(ok); next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' });
      }
      onKey = (e) => { const n = +e.key; if (!done && n >= 1 && n <= opts.length) { e.preventDefault(); pick(n - 1); } };
    }
    function cmdCard(card, x, after, answered, next, lesson) {
      const cmd = () => PSG.codeBlock(x.c.cmd, 'ps'), why = () => h('p', { class: 'rv-why', html: x.c.why });
      let shown = false, done = false;
      const show = h('button', { type: 'button', class: 'btn', onclick: reveal }, 'Show answer');
      card.append(h('p', { class: 'qz-q rv-q' }, o.flip ? 'Which command is this about?' : 'What does this do, and why would you use it?'), o.flip ? why() : cmd(), show);
      const rate = (ok) => { if (done) return; done = true; answered(ok); next.click(); };
      function reveal() {
        if (shown) return; shown = true; show.remove();
        const knew = h('button', { type: 'button', class: 'btn', onclick: () => rate(true) }, h('kbd', null, '2'), ' Knew it');
        after.append(o.flip ? cmd() : why(), h('p', { class: 'muted' }, 'From ', lesson), h('div', { class: 'cta' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => rate(false) }, h('kbd', null, '1'), ' Not yet'), knew));
        after.hidden = false; knew.focus({ preventScroll: true }); knew.scrollIntoView({ block: 'nearest' });
      }
      onKey = (e) => { if (shown && (e.key === '1' || e.key === '2')) { e.preventDefault(); rate(e.key === '2'); } else if (!shown && (e.key === ' ' || e.key === 'Enter') && document.activeElement !== show) { e.preventDefault(); reveal(); } };
    }
    return { destroy: () => document.removeEventListener('keydown', key) };
  }

  PSG.Study = { record, recordMissions, recordFix, fixes: () => load('fixit', {}), missionsDone: (id) => load('missions', {})[id] || 0, pool, items, dueCount, lessonStats, nextLesson, find, snippet, hitUrl, PART, dump, restore, plain, onChange: (f) => listeners.push(f), viewSearch, viewProgress, viewReview };
})();
