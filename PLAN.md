# PowerShell Field Guide: Plan

_Status 25/12/2026: all phases (0 to 6) are built and approved. All 69 lessons are written, 30 of them hands-on. Phase 6 added the Fix-it lab with 80 broken scripts._

## 1. Goal

A static, visual guide to PowerShell tips, tricks, commands and techniques, from beginner to advanced.

- **Every lesson shows the difference.** A step-through animation compares before vs after, or A vs B. Below it are the commands and scripts.
- **Hands-on where it helps.** Some lessons add a **sandbox**: a simulated PowerShell in the browser with missions. You type real pipelines and watch objects flow, drop and re-sort. Nothing runs on your machine.
- **Light and easy to deploy.** Plain files, no build, no dependencies.

## 2. Decisions

| Decision | Choice | Why |
|---|---|---|
| Stack | Vanilla HTML, CSS, JS. No framework, no npm, no build step | Open `index.html` and it works. Any static host serves it. Nothing to upgrade. |
| Engine | Reused from `docker-field-guide` (player, flow, timeline, terminal, app shell, check, build), renamed `PSG` | Proven in two guides: steps are states, stepping back is free, honours reduced motion. |
| New primitives | `pipeline` and `table` | PowerShell's big idea is objects in a pipeline. Those two pictures carry most lessons. |
| Hands-on | `js/shell.js`: a real little PowerShell parser + fake data (processes, services, files). `js/sandbox.js`: terminal, missions, live board | Practice the actual syntax with zero setup and zero risk. Works offline and on phones. |
| Animations | Each step is a **state**; CSS transitions animate between states | Back / jump just re-render. No animation library. |
| Lesson loading | One `<script>` per lesson calling `PSG.lesson({...})` | Works from `file://` (JSON `fetch()` doesn't). |
| Curriculum | One `lessons/manifest.js` with all 69 lessons | Roadmap, nav, search and level filter exist before content does. |
| Routing | Hash routes: `#/`, `#/lesson/<id>[/<part>]`, `#/lab`, `#/play`, `#/cheatsheet`, `#/search/<words>`, `#/progress`, `#/review`, `#/fix[/<case>]` | No server rewrites: GitHub Pages, IIS, a file share all work. |
| Target version | **PowerShell 7** (current LTS), with Windows PowerShell 5.1 differences called out | 7 is where new features land; 5.1 is still what many Windows servers run. Re-check exact versions on learn.microsoft.com when writing. |
| Look | Light/dark tokens; Space Grotesk, Figtree, JetBrains Mono; royal blue + violet; the terminal uses the classic navy console colour | Same build as the other field guides, own identity. No Microsoft logos or branding. |

## 3. Folder layout

```
powershell-field-guide/
  index.html              shell + script tags (one per written lesson)
  css/styles.css          tokens, layout, player, one block per primitive, sandbox
  js/core.js              PSG registry, DOM helper h(), highlighter (ps, json, xml, csv, sh), store
  js/player.js            step player (play/pause/step/back/speed, lanes, meters) + keyed diff
  js/visuals/*.js         primitives: pipeline, table, flow, timeline, terminal
  js/shell.js             simulated PowerShell engine (no DOM): parser, cmdlets, sample data, formatting
  js/sandbox.js           terminal + missions + live board (stage counts and object table)
  js/study.js             search, progress, review quiz, saved answers and missions
  js/fixit.js             Fix-it lab pages, and play() which runs a script against a case's goals
  js/lab.js               one demo per primitive (Visual Lab + preview on planned lessons)
  js/app.js               router, nav, roadmap, lesson renderer, code compare, quiz, playground, theme
  lessons/manifest.js     curriculum: 8 tracks, 69 lessons
  lessons/fixit.js        Fix-it lab: 80 broken scripts with goals, clues, good fixes and wrong fixes
  lessons/_template.js    lesson schema (copy this; not loaded)
  lessons/<track>/*.js    written lessons (start, pipe, fs, lang, fn, err, data, auto)
  tools/check.js          pre-deploy check (syntax, assets, lessons vs manifest, quiz, mission hints); CI runs it
  tools/build-artifact.js inline everything into one HTML file (dist/)
  .github/workflows/deploy.yml   check → stage → GitHub Pages
```

## 4. How a lesson is built

1. **Why**: one plain-language reason it matters (what breaks, slows down or bites you).
2. **Live model**: 3–6 step animation, one caption per step. Two lanes for A vs B.
3. **Try it** (hands-on lessons only): sandbox with 4–10 missions, each with a hint.
4. **Code**: commands and scripts. Tabs for before vs after, with a side-by-side toggle.
5. **Tips & commands**: each with its own Why.
6. **Gotcha**: the mistake people actually make.
7. **Check**: 3 quiz questions, each with a why; vary the correct index.

The pilot `lessons/pipe/pipe-filter-sort-select.js` shows every part.

## 5. Visual primitives

| Primitive | Status | Shows | Lessons |
|---|---|---|---|
| `pipeline` | built | Stage headers (`Get-Process`, `Where-Object ...`) with object cards sliding left to right. Cards drop out (filter), shrink (Select-Object), flatten to text (Format-*). Live count per stage. (A "pile up at a blocking cmdlet" state is an engine wish.) | 9 |
| `table` | built | Objects as rows, properties as columns. Rows enter/leave and re-sort with a slide (FLIP); columns shrink away; group header rows; hot column with sort arrow. Also the sandbox result board. | 14 |
| `flow` | built | Boxes + arrows: remoting, scopes, providers, modules, execution policy, error paths | 17 |
| `timeline` | built | Bars on a time axis: one by one vs parallel, jobs, += vs List, fast vs slow file reads | 8 |
| `terminal` | built | Typed command playback with a PowerShell prompt; discovery, help, -WhatIf | 21 |

Two lanes of `pipeline` stack vertically (they need the width); other primitives sit side by side and switch to a compact layout under 460px via container queries.

Build a new primitive only if these five can't tell the lesson. Candidates if needed later: `scope` (nested scope boxes with variables), `streams` (six coloured output streams and redirection).

## 6. The simulated shell (hands-on lessons)

- **Engine** `PSG.Shell()` in `js/shell.js` (no DOM, so `node` and `tools/check.js` can run it): `run(line)` returns `{ ok, err, out, lines, stages, cmds }`.
- **Sample data** (illustrative): 12 processes (`Name Id CPU WS Handles Company`), 11 services (`Status Name DisplayName StartType`), a `C:\demo` folder with files and two subfolders.
- **Cmdlets**: `Get-Process`, `Get-Service`, `Get-ChildItem` (`-Filter -Include -Recurse -File -Directory -Name`), `Where-Object` (script block and simplified syntax), `Select-Object` (`-First -Last -Skip -ExpandProperty -Unique -ExcludeProperty`, wildcards, calculated properties), `Sort-Object` (`-Descending -Unique -Top -Bottom`, several keys), `ForEach-Object`, `Measure-Object`, `Group-Object` (`-AsHashTable -AsString`), `Out-Null`, `Format-Table`, `Format-List`, `Get-Member`, `Get-Command`, `Get-Help`, `Get-Alias`, `Write-Output`, `Write-Host`, `Get-Location`, `Get-Date` (fixed clock: 22 December 2026, 9:30), `ConvertTo-Csv`, `Get-History`, `Out-Host`, `Clear-Host`, `Get-Content` (`-Raw -TotalCount -Tail`), `Get-Item`, `Test-Path`, `Import-Csv`, `ConvertFrom-Csv`, `ConvertFrom-Json`, `ConvertTo-Json` (`-Depth -Compress -AsArray`), `Compare-Object`, `Write-Error`, `Write-Warning`, `Write-Verbose`, plus the common aliases. `-ErrorAction` and `-ErrorVariable` work on every cmdlet. Parameter names can be shortened (`-desc`) like the real thing. `Get-Help` has `-Examples`, `-Parameter`, `-Detailed`, `-Full`, `-Online` (note only) and `about_` topics; `Get-Command` has `-Verb`, `-Noun`, `-Module`, `-Syntax`.
- **Catalog-only commands**: about 85 real commands (`Stop-Service`, `Export-Csv`...) show up in `Get-Command` and `Get-Help` lists but answer "(simulated) ... this sandbox does not run it" when run.
- **Language**: `$var = ...`, `+=`, `(pipeline).Prop`, member enumeration (`$p.Name`), `$_` / `$PSItem`, comparison operators (case-insensitive, `-c` variants, filter when the left side is an array), `-and -or -not`, arithmetic with `1MB` suffixes, ranges `1..5`, `-f`, `-replace -split -join`, `$Matches`, casts `[int] [long] [double] [string] [bool] [datetime] [array] [ordered] [pscustomobject]`, typed variables (`[int]$n = 5` keeps its type), `$n++`, `$obj.Prop = ...`, `$list[0] = ...`, hashtables (`$h.Key`, `$h['Key']`, `.ContainsKey()`), `.GetType()`, `-is -isnot -as`, date methods and date subtraction, `$env:USERNAME`, `$PSVersionTable`, `[math]::Round`, `@()` and `@{}`, string methods, `"double quotes"` expanding `$var` and `$(...)`.
- **Statements** (phase 3): `;` and new lines, `if/elseif/else`, `foreach`, `for`, `while`, `break`, `continue`, `try/catch [type]/finally`, `throw`, `return`, `# comments`, `& { }`. Functions with `param()`, defaults, typed and `[switch]` parameters, `[Parameter(Mandatory)]`, `ValidateSet/Range/Length/Pattern/Script/NotNullOrEmpty` (with `ErrorMessage`), `$args`, `begin/process/end`, `$script:` scope. `$ErrorActionPreference`, `$Error`, `$?`.
- **PowerShell 7 operators** (phase 3): `? :`, `??`, `??=`, `${x}?.Prop`, `&&`, `||`. Also splatting `@params`, `$a, $b = 1, 2`, `[System.Collections.ArrayList]::new()`, `List[T]`, `.ForEach({})`, `.Where({})`, `-f` with widths (`{0,-10}`) and formats.
- **Text and XML** (phase 4): named regex groups, `-replace` with `${name}` and with a script block, `[regex]::Matches/Match/IsMatch/Replace/Split/Escape`, `Select-String` (`-SimpleMatch -CaseSensitive -NotMatch -AllMatches -Raw -List -Quiet -Context`), `[xml]` with dot access, attributes, `SelectNodes()` and `SelectSingleNode()`, `Select-Xml` with the common XPath forms (`//b`, `@x`, `[2]`, `[@x='1']`, `contains()`).
- **Pipeline binding** (phase 4): `Get-Process`, `Get-Service`, `Get-Content`, `Get-Item`, `Test-Path`, `Get-ChildItem` and `Import-Csv` take pipeline input by value or by property name like the real ones, with the real "input object cannot be bound" error. Functions too: `ValueFromPipelineByPropertyName`, `[Alias()]`, `SupportsShouldProcess` (`-WhatIf`; `-Confirm` answers Yes by itself).
- **Streams** (phase 4): `Write-Debug`, `Write-Information`, `-Debug`, `-WarningAction`, `-InformationAction`, and redirection: `2>$null`, `3>&1`, `*>&1`, `> file.txt`, `2>> errors.txt`. Files are kept in memory until Reset.
- **Strict mode and collections** (phase 4): `Set-StrictMode -Version 1.0|2.0|3.0|Latest` and `-Off`, scoped to the block it runs in. `HashSet[T]` and `Dictionary[K,V]` with `[StringComparer]::OrdinalIgnoreCase`, `.GetEnumerator()`.
- **Extra sample files for one lesson** (phase 4): `sandbox: { files: { 'servers.xml': '...' } }`. A file with the name of a built-in one replaces it (phase 6).
- **For the Fix-it lab** (phase 6): unary `+`, `-split` with `'SimpleMatch'`, `.IndexOf()`, `.LastIndexOf()`, pipeline input for a function with only an `end` block. `.Item` on a list gives a "(simulated)" message, because a real array has its own `Item`. Second round: `Set-Content`, `Add-Content`, `Clear-Content` and `Out-File` (in memory), `.TrimEnd()` and friends with a set of characters, `.Clone()`, adding hashtables, `.BaseName`, `.PSObject.Copy()`, `[math]::Truncate`, `[bool]::Parse`, `[datetime]::ParseExact` and `::Parse`, `[System.IO.Path]` names, `-CaseInsensitive`, and `Name(a, b)` handing over one list. Third round: `New-TimeSpan`, `Sort-Object -Stable`, `-split $line` without a separator, `.Split()` with `RemoveEmptyEntries`. Fourth round: `[version]`, `.Date` on a date, `[double]::Parse()` with a culture, and in lab runs only (`PSG.Shell({ redirect: true })`) `if ($qty > 100)` really writes a file called `100`; elsewhere `>` with a number still shows a message. Fifth round: `Get-Unique`, and a backtick before `[`, `]`, `*` or `?` in a wildcard pattern.
- **File contents**: `report.csv` (Item, Shelf, Qty, Price; 5 rows), `data.json` (nested shop settings, 4 levels), `notes.txt`, `app.log`, `error.log`.
- **Error handling is real**: cmdlet problems (missing process, service or path) are non-terminating, so the next statement runs and `catch` is skipped unless the action is `Stop`. Expression errors (`1/0`, bad casts, unknown commands) stop one statement and are caught by `try`. `throw` stops everything.
- **Real gotchas it reproduces**: `ArrayList.Add()` leaks its index into a function's output while `List[T].Add()` does not; a variable changed in a function is unchanged outside; `ConvertTo-Json` squashes level 3 and warns; `5 + 'abc'` is an error but `'5' + 5` is `55`; `'10' -gt 9` is False; `[int]2.5` is 2; `[bool]'false'` is True; `5 > 3` explains that `>` writes a file; adding a new property with `$obj.New = ...` fails on a `[pscustomobject]` but works on a hashtable; `Format-Table | ConvertTo-Csv` gives layout junk; Select before Where returns nothing silently; `Format-Table | Sort-Object` throws the out-lineoutput error; `Format-Table | Where-Object` returns nothing; `"$_.Name"` expands only `$_`; `"$name?"` prints nothing and `"$name: x"` is an error (use `${name}`); `-Include` without `-Recurse` or a wildcard returns nothing; the short `Where-Object` form rejects `-and`; `Get-Member` lists `Name`, `WS`, `CPU` as Alias/ScriptProperty, so `-MemberType Property` hides them; `$array -eq $x` filters; `$null -eq $array` is a boolean; `Write-Host` output can't be counted; single results unroll; misspelt cmdlets and parameters give PowerShell 7 style errors.
- **Board**: after each command the sandbox shows the object count per pipeline stage (with how many were dropped) and the result as an object table, highlighting the column you filtered or sorted on.
- **Missions**: `{ text, hint, test(e) }`, `e = { line, ok, err, cmds, stages, out, text, shown, vars, has(name) }` (`text` = what `Get-Help` or `Get-Command -Syntax` printed). `tools/check.js` runs every hint through the shell and fails if a hint doesn't pass its own test.
- **Not simulated** (say so if a lesson needs it): changes to real files (writing to a file works, in memory), `Stop-Process`, `-Parallel`, jobs, remoting, `switch`, `do`, classes, here-strings (the prompt takes one line), typing a value for a missing mandatory parameter (it shows the prompt, then stops), `Set-Alias`, `Add-Member`, `Get-Verb`, `Get-Error`. Lessons on those use animations only, or the shell gets extended first (§8).
- Output is trimmed and labelled "simulated". Never claim it is byte-exact.

## 7. Curriculum (full list in `lessons/manifest.js`, rendered at `#/`)

| Track | Beginner | Intermediate | Advanced | Total | Hands-on |
|---|---|---|---|---|---|
| Getting started & discovery | 7 | 2 | 0 | 9 | 4 |
| The pipeline & objects | 4 | 6 | 1 | 11 | 6 |
| Files, paths & providers | 4 | 2 | 1 | 7 | 1 |
| Variables, types & operators | 5 | 6 | 1 | 12 | 8 |
| Scripts & functions | 2 | 5 | 2 | 9 | 4 |
| Errors & debugging | 0 | 4 | 3 | 7 | 4 |
| Data formats & web | 3 | 2 | 1 | 6 | 2 |
| Automation & advanced | 0 | 3 | 5 | 8 | 1 |
| **Total** | **25** | **30** | **14** | **69** | **30** |

**Top gotchas the curriculum must land:**

- objects, not text (stop parsing columns)
- Format-* in the middle of a pipeline
- Select-Object before Where-Object / Sort-Object
- filter left (`-Filter`, `-Name`) vs fetching everything
- `"$obj.Prop"` in double quotes
- `$null` on the left of `-eq`
- single results unrolling (`@()`)
- `+=` on arrays in loops
- Write-Host vs Write-Output, and stray output from functions
- try/catch without `-ErrorAction Stop`
- `ConvertTo-Json` default depth of 2
- aliases in shared scripts
- `-Path` wildcards vs `-LiteralPath`
- encodings: 5.1 vs 7 defaults

**Do NOT teach as current:**

- PowerShell ISE for PowerShell 7 work (it only hosts 5.1; use VS Code with the PowerShell extension)
- `Get-WmiObject` (not in PowerShell 7; use `Get-CimInstance`)
- PowerShell workflows (`workflow {}`), not in PowerShell 7
- PowerShell 6.x / "PowerShell Core" naming (out of support)
- `Set-ExecutionPolicy Unrestricted` as the fix for "cannot run scripts"
- `ConvertTo-SecureString -AsPlainText` with a hard-coded password as a way to store secrets
- `-ErrorAction SilentlyContinue` everywhere as error handling

## 8. Phases

| Phase | Scope | Done when |
|---|---|---|
| 0 ✅ | Scaffold, engine, `pipeline` + `table` primitives, simulated shell + sandbox, roadmap, Visual Lab, Playground, interactive pilot `pipe-filter-sort-select` | Runs from `file://` and a static server; no console errors; no horizontal scroll at 375px; `node tools/check.js` passes |
| 1 ✅ | **Pilots, one per track** (non-pipeline tracks): `start-get-member`, `fs-childitem`, `lang-quotes`, `fn-write-host-output`, `err-try-catch`, `data-json`, `auto-parallel` | You approve: schema and look are locked |
| 2 ✅ | All Beginner lessons (25) | Written, fact-checked, tested in the browser |
| 3 ✅ | All Intermediate (30) + shell: `try/catch`, `function` and `param()`, `ConvertFrom-Json`/`ConvertTo-Json`, `Import-Csv` on sample data | Same |
| 4 ✅ | All Advanced (14; `auto-parallel` came in phase 1) + shell: regex, XML, pipeline binding, streams and redirection, strict mode, `-WhatIf`, HashSet and Dictionary | Same |
| 5 ✅ | Polish: search across lesson text, printable cheat sheet from every lesson's `commands`, progress page with backup, review quiz and command cards (`js/study.js`) | All pages clean at 1280px and 375px; answers and missions still there after a reload |
| 6 ✅ | Fix-it lab (`js/fixit.js`, `lessons/fixit.js`): 80 broken scripts (29 beginner, 31 intermediate, 20 advanced), written in five rounds of 16. Edit the script, run it, name the cause. Filter by topic and "not fixed yet" | Every solution, other good fix and wrong fix replayed by `tools/check.js`; all cases played in the browser at 1280px and 375px |

## 9. Writing lessons with subagents

Per batch (5–8 lessons):

1. **Writer subagents**, one per track, run in parallel. Each gets:
   - this PLAN.md and CLAUDE.md
   - `lessons/_template.js` and the pilot `lessons/pipe/pipe-filter-sort-select.js`
   - its manifest entries
   - the header comments of `js/visuals/*.js`
   - for hands-on lessons, the headers of `js/shell.js` and `js/sandbox.js` (what the shell supports)

   Each writes `lessons/<track>/<id>.js` and runs `node tools/check.js lessons/<track>/<id>.js` (draft mode) until it passes. Writers do not touch engine files: shell gaps go in CLAUDE.md "Engine wishes".
2. **Fact-check subagent** (fresh context, no writer notes):
   - checks every command, parameter, version tag and claim against learn.microsoft.com
   - does not open git hosting sites (root `CLAUDE.md` rule); anything it cannot settle on Microsoft pages is reported as unverified
   - runs nothing on the real machine; reports anything wrong with the source URL
3. **Main session**:
   - applies fixes
   - adds the script tags to `index.html`
   - runs `node tools/check.js`
   - previews each lesson (no `.err`, no console errors, no horizontal scroll at 375px)

## 10. Deploy

- **GitHub Pages:**
  - Make this folder its own repo.
  - `.github/workflows/deploy.yml` runs the check, then stages `index.html css js lessons` into `_site/`.
  - Set Pages Source to "GitHub Actions".
- **Anywhere else:** copy `index.html`, `css/`, `js/` and `lessons/` to any static host (IIS, Netlify, S3, a file share).
- **Single file:** `node tools/build-artifact.js` writes `dist/powershell-field-guide.html` with everything inlined. Use it for email or a claude.ai artifact.
- Never use root-absolute paths (`/css/...`).

## 11. Open questions

- Baseline version: teach "PowerShell 7.x LTS" generally, or pin an exact version (and re-check every `since` tag)?
- Windows-only topics (registry, services, scheduled tasks, CIM): keep them in their tracks with a "Windows" badge, or a separate track?
- ~~Should hands-on progress persist?~~ Settled in phase 5: the best mission count per lesson is saved (`psg.missions`). The sandbox itself still starts fresh, because a mission can depend on variables from an earlier one.
