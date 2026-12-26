/* Same four commands in both lanes; only the strict mode line differs. Folder and files are made up. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text) => ({ t: 'out', text });
  const err = (text) => ({ t: 'err', text });
  const dim = (text) => ({ t: 'dim', text });
  const m = (label, value, tone) => ({ label, value, tone });
  const TYPO = 'Remove-Item "$root\\$foldr" -Recurse';
  const GOOD = 'Remove-Item "$root\\$folder" -Recurse';
  const LIST = 'Get-ChildItem $root -Name';

  const unset = /variable '\$\w+' cannot be retrieved because it has not been set/;
  const texts = (e) => e.out.filter((x) => typeof x === 'string');

  PSG.lesson({
    id: 'err-strict-mode',

    lead: 'By default, a variable you never set is just <code>$null</code>, with no message. <code>Set-StrictMode -Version Latest</code> turns that into an error. If you mistype a name when you read it, you see it as soon as that line runs.',
    why: 'One wrong letter in <code>"$root\\$foldr"</code> leaves only the first part of the path. A script that should delete one small folder then deletes the big folder around it. Strict mode stops that line <b>before</b> it runs.',

    visual: {
      lanes: [
        { label: 'Strict mode off (default)', type: 'terminal', steps: [
          { h: 380, prompt: '> ', title: 'cleanup', add: [dim('# strict mode is off'), cmd("$root = 'C:\\demo'"), cmd("$folder = 'logs'")], meters: [] },
          { add: [cmd(TYPO), dim('(no message at all)')], meters: [m('path used', 'C:\\demo\\', 'bad')] },
          { add: [cmd(LIST), err("Cannot find path 'C:\\demo' because it does not exist.")], meters: [m('deleted', 'all of C:\\demo', 'bad')] },
          { add: [cmd(GOOD), err("Cannot find path 'C:\\demo\\logs' because it does not exist.")], meters: [m('deleted', 'all of C:\\demo', 'bad')] }
        ] },
        { label: 'Strict mode on', type: 'terminal', steps: [
          { h: 380, prompt: '> ', title: 'cleanup', add: [cmd('Set-StrictMode -Version Latest'), cmd("$root = 'C:\\demo'"), cmd("$folder = 'logs'")], meters: [] },
          { add: [cmd(TYPO), err("The variable '$foldr' cannot be retrieved because it has not been set.")], meters: [m('path used', 'none', 'good')] },
          { add: [cmd(LIST), out('logs'), out('scripts'), out('report.csv')], meters: [m('deleted', 'nothing', 'good')] },
          { add: [cmd(GOOD), cmd(LIST), out('scripts'), out('report.csv')], meters: [m('deleted', 'only logs', 'good')] }
        ] }
      ],
      captions: [
        'The job: delete the folder <code>C:\\demo\\logs</code>. The only difference is the first line on the right.',
        'The same typing mistake on both sides: <code>$foldr</code> instead of <code>$folder</code>. Left: <code>$foldr</code> was never set and adds nothing, so the path is just <code>C:\\demo\\</code>. Right: an error, and <code>Remove-Item</code> never starts.',
        'Look at what is left. Left: the whole folder is gone, and there was no warning. Right: everything is still there.',
        'Fix the name and run it again. Right: only <code>logs</code> is deleted, as planned. Left: too late.'
      ],
      interval: 3400
    },

    sandbox: {
      title: 'Try it: let PowerShell find your typing mistakes',
      setup: ["$folder = 'logs'"],
      suggest: ['Get-ChildItem "C:\\demo\\$folder" -Name', 'Set-StrictMode -Version Latest', 'Set-StrictMode -Off', '$foldr', 'Get-ChildItem -Filter report*'],
      missions: [
        { text: '<code>$folder</code> holds <code>logs</code>. Run <code>Get-ChildItem "C:\\demo\\$foldr" -Name</code>, with the typing mistake. Which folder do you see? Imagine it was <code>Remove-Item</code>.', hint: 'Get-ChildItem "C:\\demo\\$foldr" -Name',
          test: (e) => e.ok && /\$(?!folder\b)\w+/i.test(e.line) && e.out.some((x) => /app\.log/.test(String(x && x.Name || x))) && e.out.some((x) => /^scripts$/.test(String(x && x.Name || x))) },
        { text: 'Turn strict mode on with <code>-Version Latest</code>, and run the same line again.', hint: 'Set-StrictMode -Version Latest; Get-ChildItem "C:\\demo\\$foldr" -Name',
          test: (e) => unset.test(e.err || '') && /demo/i.test(e.line) && e.out.length === 0 },
        { text: 'Does an error like this stop everything? With strict mode on, run <code>$foldr; \'next line\'</code>.', hint: "Set-StrictMode -Version Latest; $foldr; 'next line'",
          test: (e) => unset.test(e.err || '') && e.out.length === 1 && e.out[0] === 'next line' },
        { text: 'To react to the mistake, use <code>try</code> and <code>catch</code>. Read <code>$foldr</code> in <code>try</code>, and show <code>"Caught: $_"</code> in <code>catch</code>. There must be no red text.', hint: 'Set-StrictMode -Version Latest; try { $foldr } catch { "Caught: $_" }',
          test: (e) => e.ok && /\bcatch\b/i.test(e.line) && texts(e).some((x) => unset.test(x)) },
        { text: 'Strict mode also checks <b>properties</b>. Ask for <code>(Get-Item app.log).Lenght</code> with strict mode on, and read the message. The real name is <code>Length</code>.', hint: 'Set-StrictMode -Version Latest; (Get-Item app.log).Lenght',
          test: (e) => /The property '\w+' cannot be found/.test(e.err || '') && e.out.length === 0 },
        { text: 'A side effect: with strict mode on, <code>(Get-ChildItem -Filter report*).Count</code> is an error, because one single file has no <code>Count</code> of its own. Repair it with <code>@( )</code>.', hint: 'Set-StrictMode -Version Latest; @(Get-ChildItem -Filter report*).Count',
          test: (e) => e.ok && e.out.length === 1 && e.out[0] === 1 && (/@\(/.test(e.line) || Object.values(e.vars).some((v) => Array.isArray(v) && v.length === 1 && v[0] && v[0].Name === 'report.csv')) },
        { text: 'Challenge: strict mode only counts in the block where you turn it on, and in the scripts and functions that block calls (not in functions from a module). Turn it <b>off</b>, then on inside <code>&amp; { }</code>. Read <code>$foldr</code> inside, and then outside with <code>"outside: $foldr"</code>, all in one line. Only the first one may fail.', hint: 'Set-StrictMode -Off; & { Set-StrictMode -Version Latest; $foldr }; "outside: $foldr"',
          test: (e) => unset.test(e.err || '') && /&\s*\{|\bfunction\b/i.test(e.line) && texts(e).some((x) => /^outside:?\s*$/.test(x)) },
        { text: 'Challenge: this line should add up a column, but it shows 0: <code>$total = 0; foreach ($row in Import-Csv report.csv) { $totl += $row.Qyt }; $total</code>. Run it with strict mode on, and repair what PowerShell complains about, one mistake at a time.', hint: '$total = 0; foreach ($row in Import-Csv report.csv) { $total += $row.Qty }; $total',
          test: (e) => e.ok && e.out.length === 1 && Number(e.out[0]) === 444 && /Qty/i.test(e.line) }
      ]
    },

    code: [
      { label: 'Before: silent', lang: 'ps', src: `$root   = 'D:\\Backup'
$folder = 'old'

# a typing mistake: $foldr was never set, so the path is D:\\Backup\\
Remove-Item -Path "$root\\$foldr" -Recurse

# also silent: files have no property called Lenght, so this is $null
$file = Get-Item -Path ./report.csv
if ($file.Lenght -gt 1MB) { 'big' }` },
      { label: 'After: strict and careful', lang: 'ps', src: `# cleanup.ps1
Set-StrictMode -Version 3.0          # reading a wrong name is an error
$ErrorActionPreference = 'Stop'      # and an error ends the script

$root   = 'D:\\Backup'
$folder = 'old'

Remove-Item -Path "$root\\$folder" -Recurse` },
      { label: 'What each version checks', lang: 'ps', src: `$file = Get-Item -Path ./report.csv

Set-StrictMode -Version 1.0
$typo                    # error: this variable was never set
"text $typo"             # still allowed in version 1.0

Set-StrictMode -Version 2.0
"text $typo"             # now an error too
$file.Lenght             # error: no such property
# also an error: calling your function like a method, add(3, 4) instead of add 3 4

Set-StrictMode -Version 3.0
$days = 'Mon', 'Tue'
$days[5]                 # error: the list has no item 5

Set-StrictMode -Off      # back to the default` },
      { label: 'Values that may be missing', lang: 'ps', src: `Set-StrictMode -Version 3.0
$config = Get-Content -Path ./config.json -Raw | ConvertFrom-Json

# Port may be missing in the file, so $config.Port could be an error.
# Ask first:
$port = 8080
if ($config.PSObject.Properties['Port']) { $port = $config.Port }

# a hashtable: use [ ] or ContainsKey(), not a dot
$stock = @{ pens = 4 }
$stock['glue']                 # $null, no error
$stock.ContainsKey('glue')     # False` }
    ],

    tips: [
      'Put <code>Set-StrictMode</code> and <code>$ErrorActionPreference = \'Stop\'</code> together at the top of a script. <b>Why</b> by default, a strict mode error stops only that one statement, and the next line still runs. With <code>Stop</code>, the script ends there, before it can do more harm.',
      'In a script you share, write <code>-Version 3.0</code> instead of <code>Latest</code>. <b>Why</b> <code>Latest</code> may get stricter in a future PowerShell, and then your script could suddenly fail on another computer. Today both do the same.',
      'Set a starting value before you count or add: <code>$total = 0</code>. <b>Why</b> with strict mode on, <code>$total += 5</code> is an error if <code>$total</code> does not exist yet.',
      'Turn it on for new scripts, and try it on old scripts with care. <b>Why</b> an old script may depend on missing properties being <code>$null</code>. It worked, and now it shows errors in places that did no harm.',
      'Use <code>-WhatIf</code> as well before you delete things. <b>Why</b> strict mode finds names that do not exist. It cannot know that you picked the wrong folder, if that variable is really there.'
    ],

    commands: [
      { cmd: 'Set-StrictMode -Version Latest', why: 'Turns on all the checks this PowerShell knows. Good at the prompt while you try something out.' },
      { cmd: 'Set-StrictMode -Version 3.0', why: 'Turns on the 3.0 checks and stays with them. <code>Latest</code> does the same today, but can get stricter in a new version, so use the number in script files.' },
      { cmd: 'Set-StrictMode -Off', why: 'Back to the default. If you turned it on at the prompt, it stays on in that window until you do this or close it.' },
      { cmd: '@(Get-ChildItem -Filter *.log).Count', why: 'Counts correctly for 0, 1 or many files, with strict mode on or off. <code>@( )</code> always makes a list.' }
    ],

    gotcha: 'Thinking strict mode catches every typing mistake. It checks when you <b>read</b> a variable, not when you write to it. <code>$totl = 5</code> makes a new variable with the wrong name, and strict mode says nothing. It also checks a line only when that line runs, so a mistake in a rarely used <code>catch</code> can hide for months. The PowerShell extension for VS Code warns about variables that you set but never use.',

    quiz: [
      { q: 'Strict mode is off. <code>$root</code> is <code>D:\\Data</code>, and <code>$foldr</code> was never set. What does <code>Remove-Item "$root\\$foldr" -Recurse</code> try to delete?',
        options: ['Nothing: PowerShell asks for the missing name', 'A folder that is called <code>$foldr</code>', 'The whole folder <code>D:\\Data</code>', 'Only the files in <code>D:\\Data</code>, not the folders'], answer: 2,
        why: 'An unset variable is empty text inside <code>" "</code>, so the path becomes <code>D:\\Data\\</code>. <code>-Recurse</code> then takes what is inside too. Only hidden and read-only files would need <code>-Force</code>.' },
      { q: 'Strict mode is on and everything else has default settings. Line 5 of a script reads a variable that does not exist. What happens?',
        options: ['Line 5 shows an error, and line 6 runs', 'The script stops at line 5', 'The script does not start at all', 'Line 5 gives <code>$null</code> with a warning'], answer: 0,
        why: 'Only that statement stops. To end the script at the first problem, set <code>$ErrorActionPreference = \'Stop\'</code> as well. To handle it yourself, use <code>try</code> and <code>catch</code>.' },
      { q: 'Which mistake does strict mode <b>not</b> report?',
        options: ['<code>$file.Lenght</code>', '<code>"Hello $nmae"</code>', '<code>$days[9]</code> in a list of 2', '<code>$coutn = 0</code>'], answer: 3,
        why: 'Writing to a new name just makes a new variable, and that is allowed. The other three read something that does not exist, and <code>-Version 3.0</code> reports all of them.' }
    ]
  });
})();
