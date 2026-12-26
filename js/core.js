/* PowerShell Field Guide: registry + helpers. Loaded first; visuals, lessons and the sandbox register into window.PSG. */
(function () {
  'use strict';
  const PSG = (window.PSG = window.PSG || {});

  PSG.tracks = [];      // [{ id, name, blurb }]
  PSG.manifest = [];    // planned lessons, in reading order: [{ id, track, level, title, since, visual, what, idea, interactive }]
  PSG.content = {};     // written lessons by id (schema: lessons/_template.js)
  PSG.visuals = {};     // animation primitives by name
  PSG.LEVELS = { b: 'Beginner', i: 'Intermediate', a: 'Advanced' };

  PSG.plan = function (p) {
    PSG.tracks = p.tracks || [];
    PSG.manifest = p.lessons || [];
  };
  PSG.lesson = function (o) { PSG.content[o.id] = o; };
  PSG.visual = function (name, impl) { PSG.visuals[name] = impl; };

  /* tiny DOM builder: h('div', {class:'x', onclick: fn}, child, 'text') */
  PSG.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
    return el;
  };

  PSG.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  PSG.reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  PSG.sleep = (ms) => new Promise((r) => setTimeout(r, PSG.reduced() ? 0 : ms));

  /* localStorage can throw (private mode, blocked storage): never let it break the page */
  PSG.store = {
    get(k, d) { try { const v = localStorage.getItem('psg.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('psg.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  /* Syntax highlighter: one regex per language, named groups become t-<group> classes */
  const RULES = {
    // PowerShell: comments, here-strings, strings, prompt, [types], $variables, -operators, -Parameters, Verb-Noun cmdlets, keywords, numbers (1MB)
    ps: /(?<com><#[\s\S]*?#>|#[^\n]*)|(?<str>@"[\s\S]*?"@|@'[\s\S]*?'@|"(?:`.|[^"`])*"|'(?:''|[^'])*')|(?<prompt>^PS [^>\n]*> )|(?<type>\[[A-Za-z][\w.]*(?:\[[\w.,\s]*\])?\])|(?<var>\$(?:\{[^}]+\}|[\w:?^]+))|(?<op>-[ci]?(?:eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|notin|replace|split)\b|-(?:and|or|not|xor|join|is|isnot|as|f)\b)|(?<flag>-[A-Za-z]\w*)|(?<cmd>\b[A-Za-z]+-[A-Za-z]\w*\b)|(?<kw>\b(?:if|else|elseif|foreach|for|while|do|until|switch|function|param|return|try|catch|finally|throw|break|continue|begin|process|end|filter|in|class|enum|using)\b)|(?<num>\b\d+(?:\.\d+)?(?:KB|MB|GB|TB)?\b)/gim,
    sh: /(?<com>#[^\n]*)|(?<prompt>^[$>] )|(?<str>"[^"]*"|'[^']*')|(?<flag>--?[A-Za-z][\w-]*(?:=\S+)?)|(?<num>\b\d+\b)/gm,
    xml: /(?<com><!--[\s\S]*?-->)|(?<tag><\/?[\w:.-]+|\/?>)|(?<attr>\b[\w:.-]+(?==))|(?<str>"[^"]*")/g,
    csv: /(?<str>"[^"\n]*")|(?<num>\b\d+(?:\.\d+)?\b)/g,
    json: /(?<attr>"(?:\\.|[^"\\])*"(?=\s*:))|(?<str>"(?:\\.|[^"\\])*")|(?<kw>\b(?:true|false|null)\b)|(?<num>-?\b\d+(?:\.\d+)?\b)/g
  };
  RULES.powershell = RULES.pwsh = RULES.ps;
  RULES.bash = RULES.sh;
  PSG.highlight = function (src, lang) {
    const re = RULES[lang];
    if (!re) return PSG.esc(src);
    re.lastIndex = 0;
    let out = '', i = 0;
    src.replace(re, (m, ...args) => {
      const groups = args[args.length - 1], at = args[args.length - 3];
      const kind = Object.keys(groups).find((k) => groups[k] !== undefined);
      out += PSG.esc(src.slice(i, at)) + '<span class="t-' + kind + '">' + PSG.esc(m) + '</span>';
      i = at + m.length;
      return m;
    });
    return out + PSG.esc(src.slice(i));
  };

  /* <pre> with highlight + copy button */
  PSG.codeBlock = function (src, lang) {
    const code = PSG.h('code', { class: 'lang-' + lang, html: PSG.highlight(src.replace(/^\n+|\s+$/g, ''), lang) });
    const btn = PSG.h('button', { class: 'copy', type: 'button', 'aria-label': 'Copy code' }, 'Copy');
    btn.addEventListener('click', () => {
      const done = () => { btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = 'Copy'), 1200); };
      if (navigator.clipboard) navigator.clipboard.writeText(code.textContent).then(done, () => {});
    });
    return PSG.h('div', { class: 'codewrap' }, btn, PSG.h('pre', null, code));
  };
})();
