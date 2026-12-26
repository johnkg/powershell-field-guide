/* Fix-it lab: #/fix (list) and #/fix/<id> (one case). Cases and their schema live in lessons/fixit.js.
   The reader edits a broken script. Run plays it in a fresh simulated shell, once for the screen and once more for every goal that brings its own files.
   A case closes when one run meets every goal AND the reader has named the cause. No DOM work at load time: tools/check.js replays the cases with PSG.Fixit.play(). */
(function () {
  'use strict';
  const { h, LEVELS } = PSG;
  const cases = () => PSG.fixit || [];
  const lvl = (l) => h('span', { class: 'lvl lvl-' + l }, LEVELS[l]);
  const count = (n, one) => n + ' ' + one + (n === 1 ? '' : 's');

  /* ---------- running a script ---------- */
  /* in a script file $global:x is not the script's own $x, but the simulated shell has one scope at the top: keep them apart */
  const own = (src) => src.replace(/\$global:(\w+)/gi, '$$global_$1').replace(/\$\{global:(\w+)\}/gi, '${global_$1}');
  /* → { ok, text (what came out), screen (everything shown, errors too), lines, raw } */
  function runScript(src, files) {
    const sh = PSG.Shell({ files, redirect: true }), before = Object.assign({}, sh.content), raw = sh.run(own(src));
    const wrote = Object.keys(sh.content).filter((k) => sh.content[k] !== before[k]).map((k) => [k, sh.content[k]]);
    return { ok: raw.ok, text: raw.lines.filter((l) => l.t === 'out').map((l) => l.text).join('\n'), screen: raw.lines.map((l) => l.text).join('\n'), lines: raw.lines, raw, wrote };
  }
  const passes = (g, r) => { try { return !!g.test(r); } catch (e) { return false; } };
  /* → { main, goals: [{ g, r, ok }], ok }. A goal with its own files gets its own run; its files replace the case's files. */
  function play(c, src) {
    const main = runScript(src, c.files);
    const goals = c.goals.map((g) => { const r = g.files ? runScript(src, g.files) : main; return { g, r, ok: passes(g, r) }; });
    return { main, goals, ok: goals.every((x) => x.ok) };
  }

  /* Topics come from the lessons a case links to, so a new case needs no extra field. tools/check.js reports a lesson that is in no topic.
     The filter lives until the page is reloaded; prev/next in a case stay inside the chosen topic. */
  const TOPICS = [
    ['data', 'CSV, JSON & XML', /^data-(csv|json|xml)$/], ['files', 'Files', /^fs-/], ['text', 'Text & patterns', /^(data-strings|lang-regex|lang-quotes)$/], ['dates', 'Dates', /^data-dates$/],
    ['compare', 'Comparing', /^lang-(comparison|null-left)$/], ['values', 'Variables & numbers', /^lang-variables$/], ['lists', 'Lists & loops', /^(lang-(arr|plus|pscustom)|auto-collections|pipe-foreach)/],
    ['pipe', 'Sorting & pipeline', /^pipe-(?!foreach)/], ['fn', 'Functions', /^fn-/], ['err', 'Errors', /^err-/]
  ].map(([id, name, re]) => ({ id, name, re }));
  const about = (c, t) => !t || c.lessons.some((l) => t.re.test(l));
  let topic = null, open = false;                   // open = only the cases that are not fixed yet

  /* ---------- list ---------- */
  function viewList(host) {
    const done = PSG.Study.fixes(), n = cases().filter((c) => done[c.id]).length;
    const start = h('a', { class: 'btn' }), found = h('p', { class: 'muted', role: 'status' }), out = h('div');
    const pick = (label, on, set) => { const num = h('small'), b = h('button', { type: 'button', class: 'chip', onclick: () => { set(); draw(); } }, label, num); return { b, draw: (k) => { b.setAttribute('aria-pressed', String(on())); num.textContent = k; } }; };
    const topics = [null].concat(TOPICS).map((t) => ({ t, p: pick(t ? t.name : 'All topics', () => topic === t, () => { topic = t; }) }));
    const todo = pick('Not fixed yet', () => open, () => { open = !open; });
    host.append(
      h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Fix-it lab'), h('h1', null, 'This script is wrong'),
        h('p', { class: 'lede' }, 'Each case is a short script that gives a wrong answer, and a person who noticed. Run it, find the cause, change the script. It runs in the simulated PowerShell, so nothing real can break. The simulation knows the common commands, not all of them: if it does not know yours, try a more common way.'),
        h('div', { class: 'cta' }, start, h('span', { class: 'muted fx-count' }, n + ' of ' + cases().length + ' fixed'))),
      h('div', { class: 'fx-filter', role: 'group', 'aria-label': 'Filter by topic' }, topics.map((x) => x.p.b)), h('div', { class: 'fx-filter fx-found' }, found, todo.b), out);
    function draw() {
      const shown = (t, o) => cases().filter((c) => about(c, t) && !(o && done[c.id])), now = shown(topic, open), next = now.find((c) => !done[c.id]);
      topics.forEach((x) => x.p.draw(shown(x.t, open).length)); todo.draw(shown(topic, true).length);
      start.hidden = !next; if (next) { start.href = '#/fix/' + next.id; start.textContent = (n ? 'Next case' : 'First case') + ' →'; }
      found.textContent = now.length ? 'Showing ' + count(now.length, 'case') : 'Nothing left here: every case in this list is fixed.';
      out.replaceChildren(); ['b', 'i', 'a'].forEach((l) => level(l, now.filter((c) => c.level === l)));
    }
    function level(l, list) {
      if (!list.length) return;
      out.append(h('section', { class: 'sec' }, h('h2', null, LEVELS[l]), h('div', { class: 'fx-list' }, list.map((c) => h('a', { class: 'fx-card' + (done[c.id] ? ' done' : ''), href: '#/fix/' + c.id },
        h('b', null, c.title), h('span', { html: c.report }), h('small', null, done[c.id] ? '✓ Fixed in ' + count(done[c.id].n, 'run') + (done[c.id].clues ? ', ' + count(done[c.id].clues, 'clue') : ', no clues') : 'Open case'))))));
    }
    draw();
  }

  /* textarea on top of highlighted text; both grow with the content, so only the frame scrolls sideways */
  function editor(label, value, onInput, onRun) {
    const nums = h('pre', { class: 'fx-ln', 'aria-hidden': 'true' }), code = h('code'), hl = h('pre', { class: 'fx-hl', 'aria-hidden': 'true' }, code);
    const area = h('textarea', { 'aria-label': label, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off' });
    const draw = () => {
      code.innerHTML = PSG.highlight(area.value, 'ps') + '\n';
      const n = area.value.split('\n').length; area.rows = n; nums.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
    };
    area.value = value;
    area.addEventListener('input', () => { draw(); onInput(); });
    area.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); onRun(); return; }
      const before = area.value.slice(0, area.selectionStart), pad = /^[ \t]*/.exec(before.slice(before.lastIndexOf('\n') + 1))[0];
      if (pad && !e.shiftKey && document.execCommand('insertText', false, '\n' + pad)) e.preventDefault();  // keep the indent; execCommand keeps Ctrl+Z working
    });
    draw();
    return { el: h('div', { class: 'fx-code' }, nums, h('div', { class: 'fx-stack' }, hl, area)), get: () => area.value, set: (v) => { area.value = v; draw(); } };
  }

  /* ---------- one case ---------- */
  function viewCase(host, id) {
    const c = cases().find((x) => x.id === id); if (!c) return null;
    const within = about(c, topic) ? topic : null, set = cases().filter((x) => about(x, within)), idx = set.indexOf(c), prev = set[idx - 1], next = set[idx + 1], drafts = () => PSG.store.get('scripts', {}) || {};
    let runs = 0, clues = 0, named = false, solved = false, last = null, stale = false;

    const file = editor(c.name, drafts()[id] || c.script, typed, () => run());
    const save = () => { const d = drafts(); if (solved || file.get() === c.script) delete d[id]; else d[id] = file.get(); PSG.store.set('scripts', d); };
    const status = h('p', { class: 'fx-status', role: 'status' });
    const goals = h('ul', { class: 'sb-missions fx-goals' });
    const changedNote = h('p', { class: 'muted fx-changed', hidden: true }, 'You changed the script. Run it again to check.');
    function typed() { save(); box.write(c.name, file.get()); if (last && !solved) { stale = true; changedNote.hidden = false; } }

    const clueList = h('ol', { class: 'fx-clues' });
    const clueBtn = h('button', { type: 'button', class: 'chip', onclick: () => {
      if (clues < c.clues.length) clueList.append(h('li', { html: c.clues[clues] }));
      else clueList.after(h('div', { class: 'fx-sol' }, PSG.codeBlock(c.solve, 'ps')));
      clues++; clueText();
    } });
    const clueText = () => { const left = c.clues.length - clues; clueBtn.hidden = left < 0; clueBtn.textContent = left > 0 ? (clues ? 'Another clue (' + left + ' left)' : 'Give me a clue') : 'Show one solution (counts as a clue)'; };

    const suspects = h('div', { class: 'qz-opts' }, c.suspects.map((s) => {
      const why = h('p', { class: 'fx-why', hidden: true, html: s.why });
      const b = h('button', { type: 'button', class: 'qz-opt', html: s.text, onclick: () => {
        b.classList.add(s.right ? 'right' : 'wrong'); b.disabled = true; why.hidden = false;
        if (s.right) { named = true; suspects.querySelectorAll('button').forEach((x) => (x.disabled = true)); draw(); }
      } });
      return h('div', null, b, why);
    }));

    const side = h('div', { class: 'fx-side' },
      h('div', { class: 'sb-mbox' }, h('div', { class: 'sb-h' }, 'Fixed when'), goals, changedNote),
      h('div', { class: 'sb-mbox' }, h('div', { class: 'sb-h' }, 'What is the cause?'), suspects),
      h('div', { class: 'sb-mbox' }, h('div', { class: 'sb-h' }, 'Stuck?'), clueList, clueBtn));

    const end = h('section', { class: 'fx-end', tabindex: '-1', hidden: true });
    const newFiles = (g) => Object.keys(g.files || {}).filter((f) => g.files[f] !== (c.files || {})[f]);
    function draw() {
      const open = [...goals.querySelectorAll('details')].map((d) => d.open); let k = 0;
      goals.textContent = '';
      c.goals.forEach((g, n) => {
        const x = last && last.goals[n], ok = x && x.ok, extra = newFiles(g);
        goals.append(h('li', { class: 'next' + (ok ? ' ok' : '') }, h('span', { class: 'sb-tick' }, ok ? '✓' : ''), h('div', null,
          h('p', null, h('span', { html: g.text }), h('span', { class: 'sr-only' }, ok ? ' (met)' : ' (not yet)')),
          extra.length ? h('details', { open: open[k++] }, h('summary', null, 'See the other ' + extra.join(', ')), extra.map((f) => h('pre', null, g.files[f]))) : null,
          x && !ok && g.files ? h('p', { class: 'fx-got' }, 'With those files your script printed: ', h('code', null, x.r.screen.trim().split('\n').slice(0, 3).join(' ⏎ ') || '(nothing)')) : null)));
      });
      const met = last ? last.goals.filter((x) => x.ok).length : 0, fixed = last && last.ok && !stale;
      status.className = 'fx-status' + (solved || fixed ? ' good' : '');
      status.textContent = solved ? 'Case closed.' : fixed && !named ? 'The script is right now. Name the cause to close the case: a fix you cannot explain tends to come back.'
        : last ? met + ' of ' + c.goals.length + ' goals met.' + (named ? ' You found the cause. Now change the script.' : '') : named ? 'You found the cause. Now change the script and run it.' : 'Run the script first, to see what goes wrong.';
      if (fixed && named && !solved) close();
    }
    function play1() {                                    // what the terminal shows for .\<script>
      runs++; stale = false; changedNote.hidden = true;
      last = play(c, file.get());
      last.main.wrote.forEach(([name, text]) => box.keep(name, text));      // a file the script made is there for the terminal too
      setTimeout(draw, 0);
      return last.main.raw;
    }
    function run() { box.show('.\\' + c.name, play1()); }
    function close() {
      solved = true; PSG.Study.recordFix(c.id, runs, clues); save(); // a closed case opens fresh next time
      status.className = 'fx-status good'; status.textContent = 'Case closed.';
      end.hidden = false;
      end.append(h('p', { class: 'eyebrow' }, 'Case closed'), h('h2', null, 'Fixed in ' + count(runs, 'run') + (clues ? ' with ' + count(clues, 'clue') : ', no clues')),
        h('p', { class: 'why', html: '<b>What happened</b>' + c.cause }), h('p', { class: 'why', html: '<b>Next time</b>' + c.prevent }),
        h('details', null, h('summary', null, 'Compare with one solution'), PSG.codeBlock(c.solve, 'ps')),
        h('div', { class: 'cs-from' }, c.lessons.map((l) => PSG.manifest.find((m) => m.id === l)).filter(Boolean).map((m) => h('a', { class: 'lvl lvl-' + m.level, href: '#/lesson/' + m.id }, m.title))),
        h('div', { class: 'cta' }, next ? h('a', { class: 'btn', href: '#/fix/' + next.id }, 'Next case: ' + next.title + ' →') : null, h('a', { class: 'btn ghost', href: '#/fix' }, 'All cases')));
      end.focus({ preventScroll: true }); end.scrollIntoView({ block: 'nearest' });
    }
    function again() {
      file.set(c.script); save(); last = null; stale = false; changedNote.hidden = true; if (!solved) runs = 0;
      box.write(c.name, c.script); box.reset(); draw();
    }

    const above = h('div', { class: 'fx-main' }, h('div', { class: 'fx-file' }, c.name), file.el,
      h('div', { class: 'fx-bar' }, h('button', { type: 'button', class: 'btn', onclick: run }, '▶ Run the script'), h('button', { type: 'button', class: 'chip', onclick: again }, '↺ Start over'), h('span', { class: 'muted' }, 'or Ctrl+Enter')), status);
    const area = h('div', { class: 'block' });
    host.append(h('article', { class: 'lesson fx' },
      h('p', { class: 'crumb' }, h('a', { href: '#/fix' }, 'Fix-it lab'), ' / ' + (within ? within.name + ' / ' : '') + 'case ' + (idx + 1) + ' of ' + set.length),
      h('h1', null, c.title), h('div', { class: 'badges' }, lvl(c.level)),
      h('blockquote', { class: 'fx-report', html: c.report }), area, end,
      h('nav', { class: 'pager' }, prev ? h('a', { href: '#/fix/' + prev.id }, '← ', prev.title) : h('span'), next ? h('a', { href: '#/fix/' + next.id }, next.title, ' →') : h('span'))));
    const box = PSG.Sandbox(area, { files: Object.assign({}, c.files, { [c.name]: file.get() }), suggest: ['.\\' + c.name].concat(c.look || []), above, side, bare: true,
      intro: 'Simulated PowerShell. Use this prompt to look around, for example at the files the script reads.', script: { name: c.name, run: play1 } });
    clueText(); draw();
    return box;
  }

  PSG.Fixit = { play, viewList, viewCase, topicOf: (lesson) => TOPICS.find((t) => t.re.test(lesson)), forLesson: (id) => cases().filter((c) => c.lessons.includes(id)) };
})();
