/* Sandbox: hands-on lessons. A terminal wired to the simulated PowerShell in js/shell.js, missions, and a live board:
   every pipeline you run shows how many objects went in and out of each stage, and the result as an object table.
   PSG.Sandbox(host, {
     title: 'Try it',
     suggest: ['Get-Process'],                       // chips that fill the prompt (they don't run)
     setup: ['$procs = Get-Process'],                // optional: run silently first
     files: { 'servers.xml': '<servers/>' },         // optional: extra sample files in C:\demo, for this lesson only
     missions: [{ text: 'html', hint: 'Get-Process', test: (e) => bool }],
     best: 3,                                        // optional: missions done on an earlier visit (shown next to the count)
     onMissions: (n) => {},                          // optional: called with the number done each time one is completed
     // for the Fix-it lab (js/fixit.js):
     above: el, side: el,                            // extra elements: over the terminal, and in place of the missions
     bare: true, intro: 'text',                      // no title row and no board; first line in the terminal
     script: { name: 'a.ps1', run: () => res }       // typing .\a.ps1 shows the result of run(), a shell.run() result
   })
   A mission's test gets e = { line, ok, err, cmds, stages, out, vars, has(cmdName) } after every command:
     cmds   = canonical cmdlet names used, in order ('gps' → 'Get-Process')
     stages = [{ cmd, raw, in, out }] object counts per pipeline stage
     out    = the result values (objects keep their properties: e.out[0].Name)
     text   = what Get-Help or Get-Command -Syntax printed (a string)
     shown  = everything the command put on the screen, as one string (errors, warnings and Write-Host text too)
     vars   = session variables, lower-case names ($Procs → e.vars.procs)
   Each mission completes at most once, in any order. */
(function () {
  'use strict';
  const { h } = PSG;
  const PROMPT = 'PS C:\\demo> ';
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  PSG.Sandbox = function (host, opts) {
    opts = opts || {};
    const fresh = () => PSG.Shell({ files: opts.files });
    let shell = fresh();
    const hist = [];
    let hi = 0;
    let best = opts.best || 0;
    const missions = (opts.missions || []).map((m) => Object.assign({ done: false }, m));

    /* terminal */
    const out = h('div', { class: 'tm-out sb-out', role: 'log', 'aria-live': 'polite' });
    const input = h('input', { class: 'sb-in', type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-label': 'PowerShell command', placeholder: 'Type a command, e.g. Get-Process  (help for the list)' });
    const form = h('form', { class: 'sb-form', onsubmit: (e) => { e.preventDefault(); submit(); } }, h('span', { class: 'tm-ps' }, PROMPT), input);
    const term = h('div', { class: 'tm-win sb-term' }, h('div', { class: 'tm-bar' }, h('i'), h('i'), h('i'), h('span', { class: 'tm-title' }, 'pwsh · simulated')), out, form);
    const chips = h('div', { class: 'sb-chips' }, (opts.suggest || []).map((s) => h('button', { type: 'button', class: 'sb-chip', onclick: () => { input.value = s; input.focus(); } }, s)));

    /* missions */
    const mlist = h('ol', { class: 'sb-missions' });
    const prog = h('span', { class: 'sb-prog' });
    const mbox = opts.side ? opts.side : missions.length ? h('div', { class: 'sb-mbox' }, h('div', { class: 'sb-h' }, 'Missions ', prog), mlist) : null;

    /* board: stage counts + result table */
    const stages = h('ol', { class: 'sb-stages' });
    const tableHost = h('div', { class: 'pl-body pl-table' });
    const board = h('div', { class: 'sb-board' }, h('div', { class: 'sb-h' }, 'Last pipeline: objects in each stage'), stages, tableHost);
    const tprim = PSG.visuals.table, tctx = tprim.mount(tableHost, {});

    const reset = h('button', { type: 'button', class: 'chip', onclick: restart }, '↺ Reset');
    const root = h('div', { class: 'sandbox' },
      opts.bare ? null : h('div', { class: 'sb-top' }, h('b', null, opts.title || 'Try it'), h('span', { class: 'muted' }, 'Simulated PowerShell in your browser. Nothing runs on your machine.'), reset),
      h('div', { class: 'sb-grid' + (mbox ? '' : ' solo') }, h('div', { class: 'sb-left' }, opts.above, term, chips), mbox),
      opts.bare ? null : board);
    host.append(root);

    function restart() { shell = fresh(); out.textContent = ''; missions.forEach((m) => (m.done = false)); boot(); }

    function print(t, text, prompt) {
      const row = h('div', { class: 'tm-l tm-' + t });
      if (prompt) row.append(h('span', { class: 'tm-ps' }, prompt));
      row.append(h('span', null, text));
      out.append(row);
      while (out.childElementCount > 400) out.firstChild.remove();
      out.scrollTop = out.scrollHeight;
    }

    function renderMissions() {
      if (!missions.length) return;
      const next = missions.findIndex((m) => !m.done);
      mlist.textContent = '';
      missions.forEach((m, n) => {
        const hint = m.hint ? h('button', { type: 'button', class: 'sb-hint', onclick: () => { input.value = m.hint; input.focus(); } }, 'Hint: fill it in') : null;
        mlist.append(h('li', { class: m.done ? 'done' : n === next ? 'next' : '' }, h('span', { class: 'sb-tick' }, m.done ? '✓' : String(n + 1)), h('div', null, h('p', { html: m.text }), hint)));
      });
      const done = missions.filter((m) => m.done).length;
      best = Math.min(Math.max(best, done), missions.length);
      prog.textContent = done + ' / ' + missions.length + (best > done ? ' · best ' + best : '');
      if (done === missions.length) mlist.append(h('li', { class: 'sb-win' }, 'All missions done. Keep experimenting: the sandbox is yours.'));
    }

    function hotOf(st) {
      const raw = st && st.raw || '';
      if (/^(Sort-Object|sort)\b/i.test(raw) || st.cmd === 'Sort-Object') {
        const m = /^\S+\s+(?:-Property\s+)?([A-Za-z]\w*)/i.exec(raw.replace(/\s-(Descending|Unique|Top\s+\d+|Bottom\s+\d+|desc\w*)\b/gi, ''));
        return { hot: m && m[1], sort: /-desc/i.test(raw) ? 'desc' : 'asc' };
      }
      if (st.cmd === 'Where-Object') {
        const m = /\$(?:_|PSItem)\.(\w+)/i.exec(raw) || /^\S+\s+(?:-Property\s+)?([A-Za-z]\w*)/i.exec(raw);
        return { hot: m && m[1] };
      }
      return {};
    }

    function renderBoard(res) {
      stages.textContent = '';
      res.stages.forEach((s, n) => {
        const lost = s.in - s.out;
        stages.append(h('li', { class: 'sb-st' + (n === res.stages.length - 1 && !res.ok ? ' bad' : '') },
          h('code', { html: PSG.highlight(s.cmd, 'ps') }), h('b', null, String(s.out)),
          n > 0 && lost > 0 ? h('small', { class: 'lost' }, '−' + lost) : n > 0 && lost < 0 ? h('small', { class: 'gain' }, '+' + -lost) : null));
      });
      if (!res.ok) stages.append(h('li', { class: 'sb-st bad' }, h('code', null, 'error'), h('b', null, '✗')));
      const vals = res.out;
      const last = res.stages[res.stages.length - 1] || {};
      let state;
      if (vals.some((v) => v && v.__fmt)) {
        state = { cols: ['(display records)'], rows: [], note: 'Format-* output: display records, not your objects. Nothing downstream can filter or sort them.' };
      } else if (vals.length && isObj(vals[0])) {
        const cols = shell.viewCols(vals).slice(0, 6);
        const rows = vals.slice(0, 10).map((o, n) => ({ k: (o.__k || 'o') + ':' + n, cells: Object.fromEntries(cols.map((c) => [c, PSG.Shell.getProp(o, c)])) }));
        state = Object.assign({ cols, rows, title: PSG.Shell.typeName(vals[0]), note: vals.length > 10 ? 'showing 10 of ' + vals.length + ' objects' : null }, hotOf(last));
      } else if (vals.length) {
        state = { cols: ['Value'], rows: vals.slice(0, 10).map((v, n) => ({ k: 'v' + n + ':' + String(v), cells: { Value: Array.isArray(v) ? v : v } })), title: PSG.Shell.typeName(vals[0]), note: vals.length > 10 ? 'showing 10 of ' + vals.length : null };
      } else {
        state = { cols: [], rows: [], note: res.ok ? 'No objects came out of the pipeline.' : res.err };
      }
      tprim.render(tctx, state, { animate: !PSG.reduced() });
    }

    /* print a result that was made elsewhere, as if `line` had been typed here */
    function show(line, res) { print('cmd', line, PROMPT); res.lines.forEach((l) => print(l.t, l.text)); }
    const isScript = (line) => opts.script && line.replace(/^&\s*/, '').replace(/^(['"])(.*)\1$/, '$2').replace(/^\.[\\/]/, './').toLowerCase() === './' + opts.script.name.toLowerCase();

    function run(line, silent) {
      const res = shell.run(line);
      if (!silent) {
        print('cmd', line, PROMPT);
        if (res.clear) out.textContent = '';
        res.lines.forEach((l) => print(l.t === 'host' ? 'host' : l.t, l.text));
        if (res.stages.length) renderBoard(res);
      }
      return res;
    }

    function submit() {
      const line = input.value.trim();
      input.value = '';
      if (!line) { print('cmd', '', PROMPT); return; }
      hist.push(line); hi = hist.length;
      if (/^(help|\?)$/i.test(line)) { print('cmd', line, PROMPT); shell.run('Get-Help').lines.forEach((l) => print('dim', l.text)); return; }
      if (isScript(line)) { show(line, opts.script.run()); return; }
      const res = run(line);
      const e = { line, ok: res.ok, err: res.err, cmds: res.cmds, stages: res.stages, out: res.out, text: res.text, shown: res.lines.map((l) => l.text).join('\n'), vars: shell.vars, has: (n) => res.cmds.includes(n) };
      let changed = false;
      missions.forEach((m) => { if (!m.done) { try { if (m.test(e)) { m.done = changed = true; } } catch (x) { /* a mission test must never break the shell */ } } });
      if (changed) { renderMissions(); if (opts.onMissions) opts.onMissions(missions.filter((m) => m.done).length); }
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') { if (hi > 0) { hi--; input.value = hist[hi]; } e.preventDefault(); }
      else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
      else if (e.key === 'Tab') {             // Tab cycles through matching cmdlet names, like PowerShell
        let t = input._tab;
        if (!t) {
          const pos = input.selectionStart, before = input.value.slice(0, pos);
          const m = /([A-Za-z]+-?[A-Za-z]*)$/.exec(before);
          const list = m ? shell.complete(m[1]) : [];
          if (!list.length) return;
          t = input._tab = { head: before.slice(0, -m[1].length), tail: input.value.slice(pos), list, n: -1 };
        }
        e.preventDefault();
        t.n = (t.n + 1) % t.list.length;
        input.value = t.head + t.list[t.n] + t.tail;
        const caret = (t.head + t.list[t.n]).length;
        input.setSelectionRange(caret, caret);
        return;
      } else if (e.key === 'Shift') return;
      else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.textContent = ''; }
      else input._tab = null;
    });
    term.addEventListener('click', (e) => { if (!window.getSelection().toString() && e.target.tagName !== 'BUTTON') input.focus(); });

    function boot() {
      (opts.setup || []).forEach((l) => run(l, true));
      print('dim', opts.intro || 'PowerShell 7 (simulated). Type help for what works here. Sample processes, services and files live in memory.');
      renderMissions();
      renderBoard({ ok: true, stages: [], out: [] });
    }
    boot();
    /* change a sample file: Get-Content sees the new text, also after a reset */
    const write = (name, text) => { opts.files = Object.assign({}, opts.files, { [name]: text }); shell.content[name] = text; };
    return { el: root, run: (l) => run(l), show, write, keep: (name, text) => shell.saveFile(name, text.split('\n'), false), reset: restart, destroy: () => root.remove() };
  };
})();
