/* terminal: CLI playback. Steps append lines; going forward types the command, going back re-renders instantly.
   step = { add: [{ t: 'cmd'|'out'|'ok'|'warn'|'err'|'dim', text }], clear: true, title: 'pwsh', prompt: 'PS C:\\demo> ' }
   { t: 'key', keys: 'Ctrl+R', text: 'then type: logs' } shows what the learner presses, with the keys drawn as keycaps.
   h: 320 in the first step makes the box taller (px, default 220). Use it when the last steps would scroll the first lines away.
   A cmd line may carry its own prompt (l.prompt). Also has a file panel: step.files = ['src/app/user/user.ts', ...] marks generated files ('+ ' prefix = new). */
PSG.visual('terminal', {
  init: () => ({ lines: [], files: null, title: 'pwsh', prompt: 'PS C:\\> ' }),
  reduce(prev, step) {
    const lines = step.clear ? [] : prev.lines.slice();
    if (step.add) lines.push(...step.add);
    return Object.assign({}, prev, step, { lines, add: undefined });
  },
  mount(el) {
    const title = PSG.h('div', { class: 'tm-title' });
    const out = PSG.h('div', { class: 'tm-out', role: 'log' });
    const files = PSG.h('ul', { class: 'tm-files' });
    el.append(PSG.h('div', { class: 'tm-win' }, PSG.h('div', { class: 'tm-bar' }, PSG.h('i'), PSG.h('i'), PSG.h('i'), title), out), files);
    return { out, files, title, shown: [], token: 0 };
  },
  render(ctx, state, opt) {
    ctx.title.textContent = state.title;
    ctx.out.style.height = state.h ? state.h + 'px' : '';
    const token = ++ctx.token;
    const extends_ = state.lines.length >= ctx.shown.length && ctx.shown.every((l, n) => l === state.lines[n]);
    if (!extends_ || !opt.animate) {
      ctx.out.textContent = '';
      state.lines.forEach((l) => ctx.out.append(line(l, l.text)));
    } else {
      (async () => {
        for (const l of state.lines.slice(ctx.shown.length)) {
          if (token !== ctx.token) return;
          if (l.t === 'cmd') {
            const row = line(l, ''), span = row.lastChild;
            ctx.out.append(row);
            for (const ch of l.text) { if (token !== ctx.token) return; span.textContent += ch; await PSG.sleep(18); }
            await PSG.sleep(160);
          } else { ctx.out.append(line(l, l.text)); await PSG.sleep(60); }
          ctx.out.scrollTop = ctx.out.scrollHeight;
        }
      })();
    }
    ctx.shown = state.lines.slice();
    ctx.out.scrollTop = ctx.out.scrollHeight;
    ctx.files.hidden = !state.files;
    if (state.files) PSG.keyed(ctx.files, state.files, (f) => f.replace(/^\+ /, ''),
      () => PSG.h('li'),
      (el, f) => { el.textContent = f.replace(/^\+ /, ''); el.classList.toggle('new', f.startsWith('+ ')); });

    function line(l, text) {
      const row = PSG.h('div', { class: 'tm-l tm-' + (l.t || 'out') });
      if (l.t === 'cmd') row.append(PSG.h('span', { class: 'tm-ps' }, l.prompt || state.prompt));
      if (l.t === 'key') (l.keys || '').split('+').filter(Boolean).forEach((k, n) => row.append(n ? '+' : '', PSG.h('kbd', null, k)));
      row.append(PSG.h('span', null, text || ''));
      return row;
    }
  }
});
