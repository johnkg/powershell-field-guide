// Pre-deploy check, no dependencies: node tools/check.js
// 1. every JS file parses   2. every local <script>/<link> in index.html exists
// 3. lessons match the manifest, are loaded, use known visuals, and have a "why" + valid quiz answers + sandbox missions
// 4. every sandbox mission hint solves its own mission in the simulated shell (js/shell.js)
// 5. Fix-it cases are complete, and replaying them proves that the solution and the other good fixes work and the wrong fixes do not
// 6. searching for a lesson's title finds that lesson first (js/study.js)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const rel = (p) => path.relative(root, p).replace(/\\/g, '/');
let failures = 0;
const fail = (msg) => { console.error('✗ ' + msg); failures++; };

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.js') ? [p] : [];
  });
}

// 1. syntax
const jsFiles = ['js', 'lessons', 'tools'].flatMap((d) => walk(path.join(root, d)));
for (const f of jsFiles) {
  try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: rel(f) }); }      // parses, does not run
  catch (e) { fail('syntax: ' + rel(f) + '\n' + String(e.stack).split('\n').slice(0, 4).join('\n')); }
}

// 2. local assets referenced by index.html
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((s) => !/^https?:|^\/\//.test(s));
const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]).filter((s) => !/^https?:|^\/\//.test(s));
for (const s of [...scripts, ...styles]) if (!fs.existsSync(path.join(root, s))) fail('index.html references missing file: ' + s);
// draft mode: `node tools/check.js lessons/basics/x.js ...` also checks lesson files not yet in index.html
const drafts = process.argv.slice(2).map((p) => rel(path.resolve(p)));
for (const d of drafts) if (!fs.existsSync(path.join(root, d))) fail('draft not found: ' + d); else if (!scripts.includes(d)) scripts.push(d);

// 3. run everything except the DOM shell (app.js) in a sandbox and check the data
const ctx = { console, setTimeout, clearTimeout };
ctx.window = ctx;
vm.createContext(ctx);
for (const s of scripts.filter((s) => s !== 'js/app.js')) {
  try { vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s }); }
  catch (e) { fail('runtime: ' + s + ': ' + e.message); }
}
const PSG = ctx.PSG;
if (PSG) {
  const byId = new Map(PSG.manifest.map((m) => [m.id, m]));
  if (byId.size !== PSG.manifest.length) fail('manifest has duplicate ids');
  const loaded = new Set(scripts);
  for (const f of walk(path.join(root, 'lessons'))) {
    const r = rel(f);
    if (!drafts.length && /^lessons\/[^/]+\/[^/]+\.js$/.test(r) && !loaded.has(r)) fail('lesson file not loaded in index.html: ' + r);
  }
  for (const [id, c] of Object.entries(PSG.content)) {
    const m = byId.get(id);
    if (!m) { fail('lesson "' + id + '" has no manifest entry'); continue; }
    if (!scripts.includes('lessons/' + m.track + '/' + id + '.js')) fail('lesson "' + id + '" should live at lessons/' + m.track + '/' + id + '.js');
    if (!c.why) fail('lesson "' + id + '" has no why');
    if (c.visual) {
      const lanes = c.visual.lanes || [{ type: c.visual.type || m.visual, steps: c.visual.steps }];
      lanes.forEach((l, n) => {
        if (!PSG.visuals[l.type]) fail('lesson "' + id + '" lane ' + n + ' uses unknown visual "' + l.type + '"');
        if (!Array.isArray(l.steps) || !l.steps.length) fail('lesson "' + id + '" lane ' + n + ' has no steps');
      });
    }
    // HTML fields: a raw "<" that is not one of our inline tags gets swallowed by the browser (write &lt;)
    const ALLOWED = /^<\/?(code|b|i|em|strong|a|br|kbd|small|span)\b[^>]*>/i;
    const htmlFields = [['lead', c.lead], ['why', c.why], ['gotcha', c.gotcha]]
      .concat((c.tips || []).map((t, n) => ['tip ' + (n + 1), t]))
      .concat((c.commands || []).map((x, n) => ['command ' + (n + 1) + ' why', x.why]))
      .concat(((c.visual && c.visual.captions) || []).map((t, n) => ['caption ' + (n + 1), t]))
      .concat(((c.visual && (c.visual.steps || (c.visual.lanes || []).flatMap((l) => l.steps))) || []).filter((s) => s && s.caption).map((s, n) => ['step caption ' + (n + 1), s.caption]))
      .concat(((c.sandbox && c.sandbox.missions) || []).map((x, n) => ['mission ' + (n + 1), x.text]))
      .concat((c.quiz || []).flatMap((q, n) => [['quiz ' + (n + 1) + ' q', q.q], ['quiz ' + (n + 1) + ' why', q.why]].concat(q.options.map((o, k) => ['quiz ' + (n + 1) + ' option ' + (k + 1), o]))));
    for (const [name, val] of htmlFields) {
      if (typeof val !== 'string') continue;
      for (let i = val.indexOf('<'); i !== -1; i = val.indexOf('<', i + 1)) {
        if (!ALLOWED.test(val.slice(i))) { fail('lesson "' + id + '" ' + name + ': raw "<" near "' + val.slice(i, i + 24) + '" (escape as &lt;)'); break; }
      }
    }
    if (m.interactive && !c.sandbox) fail('lesson "' + id + '" is marked interactive in the manifest but has no sandbox');
    if (c.sandbox && !m.interactive) fail('lesson "' + id + '" has a sandbox: set interactive: true in the manifest');
    ((c.sandbox && c.sandbox.missions) || []).forEach((x, n) => {
      if (!x.text) fail('lesson "' + id + '" mission ' + (n + 1) + ' has no text');
      if (typeof x.test !== 'function') fail('lesson "' + id + '" mission ' + (n + 1) + ' has no test function');
    });
    (c.quiz || []).forEach((q, n) => {
      if (!(q.answer >= 0 && q.answer < q.options.length)) fail('lesson "' + id + '" quiz ' + (n + 1) + ' answer index out of range');
      if (!q.why) fail('lesson "' + id + '" quiz ' + (n + 1) + ' has no why');
    });
  }
  for (const m of PSG.manifest) {
    if (!PSG.visuals[m.visual]) fail('manifest "' + m.id + '" uses unknown visual "' + m.visual + '"');
    if (!PSG.tracks.some((t) => t.id === m.track)) fail('manifest "' + m.id + '" has unknown track "' + m.track + '"');
  }
  // every mission hint must solve its own mission in the simulated shell (catches typos in hints and tests)
  if (PSG.Shell) for (const [id, c] of Object.entries(PSG.content)) {
    if (!c.sandbox) continue;
    const sh = PSG.Shell({ files: c.sandbox.files });
    (c.sandbox.setup || []).forEach((l) => sh.run(l));
    (c.sandbox.missions || []).forEach((x, n) => {
      if (!x.hint) return fail('lesson "' + id + '" mission ' + (n + 1) + ' has no hint');
      const r = sh.run(x.hint);
      const e = { line: x.hint, ok: r.ok, err: r.err, cmds: r.cmds, stages: r.stages, out: r.out, text: r.text, shown: r.lines.map((l) => l.text).join('\n'), vars: sh.vars, has: (k) => r.cmds.includes(k) };
      let pass = false;
      try { pass = !!x.test(e); } catch (err) { fail('lesson "' + id + '" mission ' + (n + 1) + ' test threw: ' + err.message); }
      if (!pass) fail('lesson "' + id + '" mission ' + (n + 1) + ' hint does not pass its own test: ' + x.hint + (r.err ? ' (' + r.err + ')' : ''));
    });
  }
  // Fix-it lab
  const cases = PSG.fixit || [], seen = new Set(); let good = 0, wrong = 0;
  for (const c of cases) {
    const bad = (m) => fail('fix-it case "' + c.id + '": ' + m);
    if (seen.has(c.id)) bad('duplicate id'); seen.add(c.id);
    for (const k of ['title', 'report', 'name', 'script', 'cause', 'prevent', 'solve']) if (!c[k]) bad('no ' + k);
    if (!PSG.LEVELS[c.level]) bad('unknown level');
    if (c.suspects.filter((s) => s.right).length !== 1) bad('needs exactly one right suspect');
    if (c.suspects.some((s) => !s.why)) bad('a suspect has no why');
    if (!c.goals.length || !c.clues.length || !c.alts.length || !c.traps.length) bad('needs goals, clues, alts and traps');
    if (!/<b>Why<\/b>/.test(c.prevent)) bad('prevent has no Why');
    c.lessons.filter((l) => !PSG.content[l]).forEach((l) => bad('unknown lesson ' + l));
    c.lessons.filter((l) => !PSG.Fixit.topicOf(l)).forEach((l) => bad('lesson ' + l + ' is in no topic (TOPICS in js/fixit.js)'));
    for (const v of [c.report, c.cause, c.prevent, ...c.clues, ...c.goals.map((g) => g.text), ...c.suspects.flatMap((s) => [s.text, s.why])]) for (let i = v.indexOf('<'); i !== -1; i = v.indexOf('<', i + 1)) if (!/^<\/?(code|b)>/.test(v.slice(i))) { bad('raw "<" near "' + v.slice(i, i + 24) + '"'); break; }
    const play = (src) => PSG.Fixit.play(c, src), shown = (p) => p.goals.map((x, n) => (x.ok ? '✓' : '✗') + (n + 1) + ' ' + JSON.stringify(x.r.screen)).join('  ');
    if (play(c.script).ok) bad('the broken script already meets every goal');
    [c.solve, ...c.alts].forEach((s, n) => { good++; const p = play(s); if (!p.ok) bad((n ? 'alt ' + n : 'solve') + ' does not meet every goal: ' + shown(p)); });
    c.traps.forEach((s, n) => { wrong++; const p = play(s); if (p.ok) bad('trap ' + (n + 1) + ' meets every goal'); if (/\(simulated\)/.test(p.main.screen)) bad('trap ' + (n + 1) + ' only fails because the shell does not know something: ' + p.main.screen); });
  }
  if (cases.length) console.log('Fix-it cases: ' + cases.length + ' replayed, ' + good + ' good fixes and ' + wrong + ' wrong ones');
  if (PSG.Study) for (const id of Object.keys(PSG.content)) {
    const m = byId.get(id), top = m && PSG.Study.find(m.title)[0];
    if (m && (!top || top.m.id !== id)) fail('search for "' + m.title + '" does not find lesson "' + id + '" first');
  }
  console.log('Lessons: ' + Object.keys(PSG.content).length + ' written / ' + PSG.manifest.length + ' planned');
}

console.log(failures ? failures + ' problem(s) found' : '✓ All checks passed (' + jsFiles.length + ' JS files)');
process.exit(failures ? 1 : 0);
