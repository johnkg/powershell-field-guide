# PowerShell Field Guide — Change Memory

Running log of changes made in this project, grouped by page/area.

Format:
- Each page/area is a `##` header.
- Each change is a bullet: short summary (personal project: no Jira ticket).

---

## Engine & site shell
- Scaffolded the static site: player, 5 visuals (`pipeline` and `table` new), simulated PowerShell, sandbox with missions, 69-lesson roadmap, plan. (phase 0)
- Added optional column widths (`weights`) to the `table` visual; lesson tables wrap on phones. (phase 1)
- `terminal` visual: optional box height `h` and `key` lines that draw keycaps. (phase 2)
- Fixed bold words in Why/Gotcha boxes showing as headings; `pipeline` card labels wrap on phones. (phase 3)
- Added search inside lessons, printable cheat sheet, progress page with backup, review quiz and command cards; answers and best mission counts are saved in the browser. (phase 5)

## Simulated shell
- Fixed method arguments with commas, `-in`/`-contains`, `${name}`, `Get-Member` kinds, `-Include` rule; short `Where-Object` rejects `-and`. (phase 1)
- Added types and casts, hashtables, dates, property and index assignment, `ConvertTo-Csv`, richer `Get-Help`/`Get-Command`; missions can test `e.text`. (phase 2)
- Added statements, functions with `param()` and validation, `try/catch`, `$Error`, splatting, PowerShell 7 operators, JSON/CSV and file cmdlets, `Compare-Object`; missions can test `e.shown`. (phase 3)
- Added regex and `Select-String`, `[xml]` and `Select-Xml`, pipeline binding, streams and redirection, `Set-StrictMode`, `-WhatIf` in functions, `HashSet`/`Dictionary`; a lesson can bring sample files with `sandbox.files`. (phase 4)
- Added file writing in memory, dates with cultures, `[version]`, `New-TimeSpan`, `Get-Unique`, and `>` in an `if` for lab runs; a list of objects now turns into empty text, as in real PowerShell. (phase 6)

## Lessons
- First interactive pilot: `pipe-filter-sort-select`. (phase 0)
- One pilot per track: `start-get-member`, `fs-childitem`, `lang-quotes`, `fn-write-host-output`, `err-try-catch`, `data-json`, `auto-parallel`; format approved by the user. (phase 1)
- The other 20 beginner lessons, 7 hands-on; all 25 beginner lessons are now written. (phase 2)
- The other 28 intermediate lessons, 10 hands-on; `err-try-catch` and `data-json` became hands-on. All 30 intermediate lessons are now written. (phase 3)
- The last 13 advanced lessons, 7 hands-on; all 69 lessons are now written, 30 hands-on. (phase 4)
- Corrected the `-join` comment in `pipe-select-expand`: a list of objects gives only commas. (phase 6)
- Rechecked all 69 lessons on 26/12/2026: small fixes in 19, mostly for PowerShell 7.7 (`-NoTypeInformation` only warns, no MSI, MSIX limits). (recheck)

## Fix-it lab
- New page `#/fix` with 80 broken scripts to repair (29 beginner, 31 intermediate, 20 advanced), with goals, suspects and clues; linked from lessons, search and progress. (phase 6)
- Added a filter by topic (10 topics, taken from the linked lessons) and "Not fixed yet"; previous/next stay inside the chosen topic. (phase 6)
