# CLAUDE.md — PowerShell Field Guide

## Scope note

This is a **personal learning project**, meant to live in its own repository.

The ticket-based conventions in `Claude/Code/CLAUDE.md` **do not apply here**:
- no ticket-number markers in code
- no ticket changelog lines
- no spec files
- no asking for ticket numbers

Write normal comments. The access rules still apply: no git, nothing run against real systems. Sample PowerShell in lessons is teaching text; the sandbox is a simulation in the browser.

## What it is

A static, visual site of PowerShell tips, tricks, commands and techniques, from beginner to advanced.
- Every lesson has an animation you step through to see the difference.
- Hands-on lessons add a **sandbox**: a simulated PowerShell with missions.
- The **Fix-it lab** (`#/fix`) has broken scripts to edit and repair in that simulated PowerShell.

**`PLAN.md` is the source of truth** for decisions, curriculum, phases, open questions and the subagent workflow for writing lessons.

## Structure

| File | Holds |
|---|---|
| `index.html` | Shell, plus one `<script>` per written lesson under its track comment. `app.js` loads last. |
| `css/styles.css` | Tokens (light and both dark blocks), layout, player, one block per primitive, sandbox |
| `js/core.js` | `window.PSG` registry (`plan`, `lesson`, `visual`), `h()` DOM builder, `highlight()` (ps, json, xml, csv, sh), `codeBlock()`, `store` (localStorage in try/catch, keys `psg.*`) |
| `js/player.js` | `PSG.Player(host, spec)` and `PSG.keyed()` (keyed enter/leave diff) |
| `js/visuals/*.js` | Primitives: `pipeline`, `table`, `flow`, `timeline`, `terminal`. Each file's header comment documents its state shape. |
| `js/shell.js` | `PSG.Shell()`: the simulated PowerShell (parser, cmdlets, sample data, Out-Default formatting). No DOM. Header lists what it supports. |
| `js/sandbox.js` | `PSG.Sandbox(host, opts)`: terminal input, missions, live board (stage counts + `table` of results). Header documents options and the mission `test(e)` contract. |
| `js/lab.js` | `PSG.labDemos` (one per primitive) + `PSG.labCode`. Used at `#/lab` and as the preview on planned lessons. |
| `js/study.js` | `PSG.Study`: answer log with spaced review, text search, and the Search / Progress / Review pages. No DOM work at load, because `check.js` runs it. Header documents the saved keys. |
| `js/fixit.js` | `PSG.Fixit`: the Fix-it lab pages (case list, script editor, goals, suspects, clues) and `play(case, script)`, which runs a script against the goals without a DOM |
| `lessons/fixit.js` | `PSG.fixit`: the cases. Its header comment documents the schema. |
| `js/app.js` | Hash router (`#/`, `#/lesson/<id>[/<part>]`, `#/lab`, `#/play`, `#/cheatsheet`, `#/search/<words>`, `#/progress`, `#/review`, `#/fix[/<case>]`), nav, roadmap, lesson renderer, code compare, quiz, cheat sheet, playground, theme |
| `lessons/manifest.js` | Tracks and all planned lessons: `{ id, track, level b/i/a, title, since, visual, interactive, what, idea }`. Array order is reading order. |
| `lessons/_template.js` | Lesson schema. Not loaded. |
| `tools/check.js` | Pre-deploy check, also run in CI. Also runs every mission hint through the shell and replays every Fix-it case. Draft mode: `node tools/check.js lessons/<track>/<id>.js` |
| `tools/build-artifact.js` | Inlines everything into `dist/powershell-field-guide.html` |

No build step, no dependencies. Only external resource: Google Fonts, with system fallbacks.

## Engine rules

The engine is copied from `docker-field-guide` (itself from `angular-field-guide`), renamed `DKG` → `PSG`. Fixes to the shared parts (`player.js`, `flow`, `timeline`, `terminal`, `app.js`, `study.js`, `check.js`) can be ported both ways.

- **A visual is a list of states.**
  - The player reduces each step over the one before it (shallow merge; `terminal` appends lines).
  - `render(ctx, state, {dir, jump, animate})` must be **idempotent**, because back and dot-clicks jump.
- **Animate only with CSS** transitions or keyframes. Respect `animate: false` (jumps, reduced motion).
- **Lanes** (`spec.lanes`) step in sync. Use them for every A vs B. Lanes must set `type`. `pipeline` lanes stack vertically (CSS `:has`).
- **Single-lane specs** without a `type` take the manifest's `visual` (lessons) or the demo's `type` (lab).
- **`state.meters`** = `[{label, value, tone: good|bad|warn}]` on any lane.
- **`table` is shared with the sandbox.** `js/sandbox.js` calls its `mount`/`render` directly, so keep its state shape stable.
- **`table` column widths:** `weights: { Definition: 1.8 }` sets relative widths (default 1). Use it when a key word gets cut off. On phones, lesson tables wrap their cells.
- **`pipeline` cards** need stable `k` keys across steps or they won't slide. `at` = column (a stage index; `stages.length` = the output tray).
- **New primitive:** add `js/visuals/<name>.js` and its script tag, a CSS block, a lab demo, and list it in `PLAN.md` §5.
- **New shell cmdlet:** add it to `CMDS` (synopsis, params, switches, positional, syntax), to the `exec()` switch, to `HELP`, and to `PLAN.md` §6. `$PID` is preset to the sample pwsh process. Test it in node: `PSG.Shell().run('...')` (set `global.window = global` first). Output must stay plausible and is labelled simulated.
- **`terminal` extras:** `h: 320` in the first step makes the box taller; `{ t: 'key', keys: 'Ctrl+R', text: '...' }` draws keycaps for keys the learner presses.
- **Terminal output rows** carry class `tm-out` like the container; `.tm-l.tm-out` resets them. Don't remove that rule.
- **Grid overflow:** lesson grids use `minmax(0,1fr)` with `min-width:0` children, or a long code line widens the page on phones.
- **Saved progress** lives in localStorage under `psg.learned`, `psg.review`, `psg.missions`, `psg.fixit` (best try per case) and `psg.scripts` (unfinished lab scripts, not in the backup). Never rename a lesson `id` without moving its saved data.
- **Lesson parts** carry `data-part` (`why`, `tips.2`, `commands.0`, `quiz`). Search results link to them, so a new lesson section needs one too, plus an entry in `study.js` `PART` and `WEIGHT`.
- **The search box sits in the side menu**; on phones, Fix-it lab, Review and Progress are there too, because the top bar has no room at 375px.
- **Cache when previewing:** `python -m http.server` lets the browser cache JS. After editing, force a refetch (`fetch(url, {cache:'reload'})` per asset, then reload) or a hard reload.

## Engine wishes (not built yet)

- Shell: `Get-ChildItem -Force` and `-Depth`, `Add-Member`, `Set-Alias`, `Get-Verb`, `Get-Variable`, `Get-Member -InputObject`, `Get-Error`, `Read-Host`, `switch`, `-WhatIf` on a fake `Remove-Item`.
- `pipeline`: a "blocking" state where cards pile up at a stage until the last one arrives (for `pipe-streaming-vs-blocking`).
- `pipeline`: a grey "layout" card style.
- Shell: XPath with a condition inside a condition, `Select-Xml -Namespace`, `Trace-Command`, `Tee-Object`, `Get-Command <own function> -Syntax`, `$obj.PSObject.Properties`, `ConfirmImpact`.
- Shell: commands inside `( )` and inside functions are missing from `e.cmds` / `e.has()`, so test `e.line` for those. `Group-Object -AsHashTable` works only with `-AsString`.
- `terminal`: a ghost-text style for grey predictions.
- `table`: a value-change flash on a cell (for calculated properties and type casts).

## Fix-it cases

- **New case:** add it to `lessons/fixit.js`. The list, search, progress count and the "Fix it" links on lessons pick it up from there.
- **Topics** on the lab page come from the lessons a case links to (`TOPICS` in `js/fixit.js`). `check.js` fails when a linked lesson is in no topic.
- **The report gives the symptom, never the cause.** The person who complains does not know the cause.
- **Goals check what the script puts out, not how it is written**, so every correct fix counts. A case closes when one run meets all goals and the reader has named the cause.
- **Give most cases a goal with its own `files`.** **Why:** a fix that only fits today's data passes otherwise, such as `Select-Object -Skip 2` for two stray numbers.
- **Every case needs `solve`, `alts` and `traps`.** `check.js` replays them all: good fixes must pass, wrong ones must fail, and a trap must not fail just because the shell lacks something.
- **The script must fail in real PowerShell in the same way.** The simulated shell can be wrong, so reason it through or check the docs.
- **The script runs in a fresh shell**, like a real `.ps1` with its own scope: its variables are not in the terminal afterwards. Do not write a clue that needs them there.
- `$global:x` in a lab script is kept apart from the script's own `$x` (see `own()` in `js/fixit.js`), because the simulated shell has only one top scope.

## Content rules (staple)

- **Every lesson, tip and command gets a plain-language "Why"** that names the concrete consequence.
- **PowerShell 7 first.** Call out where Windows PowerShell 5.1 differs. Never teach the items in `PLAN.md` §7 "Do NOT teach as current".
- **Full cmdlet names and parameter names** in code blocks and commands; aliases only in the aliases lesson and sandbox hints where shortness is the point.
- **Re-check versions** and parameters against learn.microsoft.com when writing. `since` tags only where a feature arrived in a known version.
- **Animations:** 3–6 steps, one caption sentence per step.
- **Quizzes:** 3 questions with a `why` each; vary the correct index. Add a new question at the END of the array: saved answers use its position.
- **Commands** also appear on the cheat sheet and as review cards, away from their lesson, so each `cmd` and `why` must make sense alone.
- **Sandbox missions:** 4–10 per lesson, each with a `hint` that passes its own `test` (check.js enforces it). Tests read `e.out`, `e.cmds`, `e.stages`, `e.vars`, `e.shown` (all text on the screen). `e.ok` is false as soon as an error was shown.
- **Escape `<` as `&lt;`** in HTML string fields. Code `src` fields are raw, because the highlighter escapes them.
- **Extra sample files** for one lesson: `sandbox: { files: { 'servers.xml': '...' } }`.
- **Sample data and output are illustrative.** Keep them labelled as such.
- **Mistakes the fact-checks caught before (check your draft for these):**
  - "always", "never", "nothing", "only": usually false somewhere. Say "by default" or name the case.
  - A missing property reads as `$null`: `-gt` then matches nothing, but `-ne` matches everything, and a sort keeps every object.
  - A tip that contradicts another tip, a caption or the quiz in the same lesson.
  - Program exit codes: 0 is not success for every program (`robocopy` uses 0 to 7).
  - Totals that skip hidden files (`-Force`), commands that return several objects where the text assumes one, and numbers that are only tidy in the sample data.
  - Meters and "on screen" labels that leave out part of what a real console would show.
  - Code comments that show output from PowerShell 7 when 5.1 prints something different.
  - "Stops with an error": by default most errors stop only that one line, and the script carries on.
  - `[ordered]@{}` has `.Contains()`, not `.ContainsKey()`. `$WhatIfPreference` does not reach functions from modules.
  - A syntax error (`foreach (...) { } | Sort-Object`, `??` in 5.1) stops the whole file from starting, so show it as a comment in a code block.
  - Saying "empty" when you mean `$null`: `@()` and `''` are not `$null`.
  - `Test-Path` is also true for a folder. Add `-PathType Leaf` when you mean a file.
  - PowerShell 7 features without a version note (`-Parallel`, `? :`, `$PSStyle`).
  - Code tabs where the variable in the last line is not the one built above it. `check.js` does not catch that.
  - `Get-Credential -UserName` needs `-Message` in 5.1. `Enable-PSRemoting` in PowerShell 7 does not open the 5.1 endpoint that `-ComputerName` uses by default.
  - `@($doc.a.b).Count` is 1 when the element is missing (`@($null)`). Redirecting a script does not catch a `throw` that ends it.
  - `$rows.Item` on a list: an array has its own member called `Item`, so use `Select-Object -ExpandProperty Item`. The same goes for `Length` and `Count`. The sandbox stops with a message for `.Item`.
  - Rows as text: one `[pscustomobject]` in a string gives `@{Name=x}`, but in a list (`"$list"`, `$list -join ', '`) each one becomes empty text.
  - PowerShell 7.7 (November 2026): `-NoTypeInformation` only shows a warning, so keep it for 5.1 notes. There is no MSI, and the MSIX package does not support remoting or Task Scheduler yet.
  - Captions with stacked `pipeline` lanes say Top and Bottom, not Left and Right.
  - Made-up help text or examples must be labelled as samples, not as shortened real text.
- **Fit:** two lanes are about 300px wide each. In a `flow` with three columns, keep box labels to about 12 characters. Keep terminal lines under about 38 characters and table cells short, or use `weights`.

## Deploy

See `PLAN.md` §10. GitHub Pages workflow is in `.github/workflows/deploy.yml`.
- Never use root-absolute paths.
- A new top-level folder the site needs must be added to the workflow's **Stage site** `cp` line.
- Per the root rules, Claude runs no git commands here. Push steps are in `README.md` for the user to run.

## Verify after changes

- `node tools/check.js` exits 0.
- Preview config `powershell-field-guide` in `Code/.claude/launch.json`, port 8773.
- `#/lab`, `#/play`, `#/cheatsheet`, `#/progress`, `#/review`, `#/search/csv`, `#/fix`, one `#/fix/<case>` and each edited lesson have:
  - no `.err` elements
  - no console errors
  - no horizontal scroll at 375px

### Before starting work here

- Read this `CLAUDE.md` and `PLAN.md` first.
- In `memory.md`, read the `##` headers only. If the area you're working on has a header, read its bullets; if not, don't read further.
