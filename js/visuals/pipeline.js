/* pipeline: objects travelling left to right through pipeline stages. The core PowerShell picture: real objects, not text.
   state = {
     stages: [{ k, cmd: 'Where-Object CPU -gt 10', s: ''|'hot'|'dim'|'bad', note: 'waits for all input' }],
     out: 'Output',                        // label of the output tray after the last stage ('' = no tray)
     items: [{ k,
               at: 0..stages.length,       // column: a stage index, or stages.length = the output tray
               label: 'pwsh',              // bold first line (omit to show only props)
               props: { Id: 4120, CPU: 12.5 },   // key: value rows. Fewer props after Select-Object = the card shrinks
               type: 'Process',            // small type tag
               s: ''|'hot'|'new'|'drop'|'text'|'bad' }]   // drop = filtered out (faded, struck, sinks below its column)
   }                                       // text = flattened to a plain string (what Format-* / Out-String hand on)
   Cards are absolutely placed and slide between columns with CSS transitions, so going back and forth just re-renders. */
(function () {
  const { h } = PSG;
  const LINE = 15, PAD = 30, GAP = 8;   // px: one prop row, card chrome, gap between cards

  PSG.visual('pipeline', {
    mount(el) {
      const head = h('ol', { class: 'pp-head' });
      const lane = h('div', { class: 'pp-lane' });
      el.append(head, lane);
      return { head, lane };
    },
    render(ctx, state, opt) {
      ctx.lane.classList.toggle('no-anim', !opt.animate);
      const stages = state.stages || [];
      const cols = stages.length + (state.out === '' ? 0 : 1);
      ctx.head.style.setProperty('--pp-cols', cols);
      ctx.lane.style.setProperty('--pp-cols', cols);
      const items = state.items || [];
      const live = (it) => it.s !== 'drop';

      const heads = stages.map((s, n) => Object.assign({ n }, s));
      if (state.out !== '') heads.push({ k: '__out', cmd: state.out || 'Output', tray: true, n: stages.length });
      PSG.keyed(ctx.head, heads, (s) => s.k,
        () => h('li', { class: 'pp-st' }, h('code'), h('small', { class: 'pp-note' }), h('b', { class: 'pp-n' })),
        (el, s) => {
          el.className = 'pp-st' + (s.tray ? ' pp-tray' : '') + (s.s ? ' s-' + s.s : '') + (el.classList.contains('entering') ? ' entering' : '');
          const html = s.tray ? PSG.esc(s.cmd) : PSG.highlight(s.cmd, 'ps');
          if (el.firstChild.innerHTML !== html) el.firstChild.innerHTML = html;
          el.children[1].textContent = s.note || '';
          const n = items.filter((it) => it.at === s.n && live(it)).length;
          el.lastChild.textContent = n ? String(n) : '';
        });

      // row height fits the tallest live card so every column lines up
      const lines = (it) => (it.s === 'text' ? 0 : Object.keys(it.props || {}).length) + (it.label != null ? 1 : 0);
      const rowH = PAD + LINE * Math.max(1, ...items.map(lines)) + GAP;
      const perCol = {};
      const placed = [];
      [false, true].forEach((dropped) => items.forEach((it) => {   // live cards first, dropped ones sink below
        if (live(it) === dropped) return;
        const row = perCol[it.at] = (perCol[it.at] || 0);
        perCol[it.at]++;
        placed.push({ it, row });
      }));
      ctx.lane.style.height = (Math.max(1, ...Object.values(perCol)) * rowH + 4) + 'px';

      PSG.keyed(ctx.lane, placed, (p) => p.it.k,
        () => h('div', { class: 'pp-card' }, h('div', { class: 'pp-top' }, h('b'), h('small')), h('dl')),
        (el, p) => {
          const it = p.it;
          el.className = 'pp-card' + (it.s ? ' s-' + it.s : '') + (el.classList.contains('entering') ? ' entering' : '');
          el.style.left = 'calc(' + it.at + ' * 100% / var(--pp-cols) + 4px)';
          el.style.top = p.row * rowH + 'px';
          el.style.height = (rowH - GAP) + 'px';
          el.firstChild.firstChild.textContent = it.label != null ? String(it.label) : '';
          el.firstChild.lastChild.textContent = it.type || '';
          const dl = el.lastChild;
          const html = it.s === 'text' ? ''
            : Object.entries(it.props || {}).map(([k, v]) => '<div><dt>' + PSG.esc(k) + '</dt><dd>' + PSG.esc(v == null ? '' : v) + '</dd></div>').join('');
          if (dl.innerHTML !== html) dl.innerHTML = html;
        });
    }
  });
})();
