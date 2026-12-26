/* table: a grid of objects (rows) and properties (columns). Rows enter, leave and re-sort with a slide (FLIP);
   columns shrink away when Select-Object drops them. Covers filtering, sorting, Select-Object, calculated properties,
   Group-Object, Compare-Object, -eq on arrays. Also the sandbox's result board.
   state = {
     title: '$procs',                       // optional label over the grid
     cols: ['Name', 'Id', 'CPU'],
     weights: { Id: 0.5 },                  // optional relative column widths (default 1 each)
     rows: [{ k, cells: { Name: 'pwsh', CPU: 12.5 }, s: ''|'hot'|'new'|'dim'|'drop'|'bad',
              head: 'Status: Running (3)' }], // head = a group header row across all columns (no cells)
     hot: 'CPU',                            // highlighted column (the filter or sort key)
     sort: 'asc'|'desc',                    // arrow on the hot column
     note: 'text under the grid'            // default: "N objects" ('' hides it)
   } */
(function () {
  const { h } = PSG;
  const isNum = (v) => typeof v === 'number';
  const show = (v) => (v == null ? '' : typeof v === 'boolean' ? (v ? 'True' : 'False') : typeof v === 'object' && !Array.isArray(v) && PSG.Shell ? PSG.Shell.str(v) : Array.isArray(v) ? '{' + v.slice(0, 3).map(show).join(', ') + (v.length > 3 ? '…' : '') + '}' : isNum(v) && !Number.isInteger(v) ? String(+v.toFixed(2)) : String(v));
  PSG.tableCell = show;

  PSG.visual('table', {
    mount(el) {
      const title = h('div', { class: 'tb-title' });
      const head = h('div', { class: 'tb-r tb-hd' });
      const body = h('div', { class: 'tb-body' });
      const note = h('div', { class: 'tb-note' });
      el.append(title, h('div', { class: 'tb-grid' }, head, body), note);
      return { title, head, body, note };
    },
    render(ctx, state, opt) {
      const cols = state.cols || [];
      const rows = state.rows || [];
      const weigh = (el, c) => { const w = (state.weights || {})[c]; if (w) el.style.setProperty('--w', w); else el.style.removeProperty('--w'); };
      ctx.body.classList.toggle('no-anim', !opt.animate);
      ctx.head.classList.toggle('no-anim', !opt.animate);
      ctx.title.hidden = !state.title;
      ctx.title.textContent = state.title || '';
      ctx.head.parentNode.hidden = !cols.length;

      PSG.keyed(ctx.head, cols, (c) => c, () => h('span', { class: 'tb-c' }), (el, c) => {
        el.textContent = c + (c === state.hot && state.sort ? (state.sort === 'desc' ? ' ↓' : ' ↑') : '');
        el.classList.toggle('hot', c === state.hot);
        weigh(el, c);
      });

      // FLIP: remember where each row was, update, then slide rows from their old spot
      const before = new Map();
      if (ctx.body._keyed) for (const [k, el] of ctx.body._keyed) before.set(k, el.offsetTop);
      PSG.keyed(ctx.body, rows, (r) => r.k,
        (r) => h('div', { class: 'tb-r' }),
        (el, r) => {
          el.className = 'tb-r' + (r.head ? ' tb-g' : '') + (r.s ? ' s-' + r.s : '') + (el.classList.contains('entering') ? ' entering' : '');
          if (r.head) { el.textContent = r.head; el._keyed = null; return; }
          const cells = cols.map((c) => ({ c, v: r.cells ? r.cells[c] : undefined }));
          PSG.keyed(el, cells, (x) => x.c, () => h('span', { class: 'tb-c' }), (cel, x) => {
            cel.textContent = show(x.v);
            cel.classList.toggle('num', isNum(x.v));
            cel.classList.toggle('hot', x.c === state.hot);
            weigh(cel, x.c);
          });
        });
      if (opt.animate) for (const [k, el] of ctx.body._keyed) {
        if (!before.has(k) || el.classList.contains('leaving')) continue;
        const d = before.get(k) - el.offsetTop;
        if (!d) continue;
        el.style.transition = 'none';
        el.style.transform = 'translateY(' + d + 'px)';
        requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = ''; el.style.transform = ''; }));
      }

      const n = rows.filter((r) => !r.head && r.s !== 'drop').length;
      const text = state.note != null ? state.note : n + (n === 1 ? ' object' : ' objects');
      ctx.note.hidden = !text;
      ctx.note.textContent = text;
    }
  });
})();
