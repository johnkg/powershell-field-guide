/* Files are the sandbox's sample folder C:\demo. "path typed" counts how often -Path C:\demo was written so far in that lane. */
(function () {
  // first line gets the normal prompt, the following lines the >> prompt
  const block = (...lines) => lines.map((text, n) => (n ? { t: 'cmd', prompt: '>> ', text } : { t: 'cmd', text }));
  const out = (...names) => names.map((text) => ({ t: 'out', text }));
  const typed = (value, tone) => [{ label: 'path typed', value, tone }];
  const TOP = ['app.log', 'error.log'], ALL = TOP.concat('logs\\2026-11.log', 'logs\\2026-12.log'), PS1 = ['setup.ps1', 'scripts\\cleanup.ps1'];

  // the array or hashtable that was splatted in this line, or undefined
  const splat = (e) => { const m = e.line.match(/\s@([a-z_]\w*)/i); return m ? e.vars[m[1].toLowerCase()] : undefined; };
  const isHash = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const key = (v, name) => { const k = Object.keys(v || {}).find((x) => x.toLowerCase() === name); return k && v[k]; };
  const names = (e) => e.out.map((x) => (x && typeof x === 'object' ? x.Name : String(x).split('\\').pop())).join();
  const LOGS2 = 'app.log,error.log', LOGS4 = 'app.log,error.log,2026-11.log,2026-12.log';

  PSG.lesson({
    id: 'lang-splatting',

    lead: 'Splatting means: put the parameters of a command in a hashtable, then hand over the whole set with an <code>@</code>. You write <code>$find = @{ Filter = \'*.log\' }</code> and then <code>Get-ChildItem @find</code>.',
    why: 'Long commands run off the screen, and breaking them with backticks is fragile: one space after a backtick breaks the command, and you cannot see it. When a parameter is only needed sometimes, people copy the whole command into an <code>if</code> and an <code>else</code>. Later they fix one copy and forget the other.',

    visual: {
      lanes: [
        { label: 'Backticks', type: 'terminal', steps: [
          { h: 340, title: 'pwsh', prompt: 'PS> ', add: block('Get-ChildItem `', '  -Path C:\\demo `', '  -Filter *.log `', '  -Recurse `', '  -Name'), meters: typed(1, '') },
          { add: out(...ALL) },
          { clear: true, add: [...block('Get-ChildItem `', '  -Path C:\\demo `', '  -Filter *.log `', '  -Name'), ...out(...TOP)], meters: typed(2, 'warn') },
          { clear: true, add: [...block('$deep = $true'), ...block('if ($deep) {', '  Get-ChildItem `', '    -Path C:\\demo `', '    -Filter *.log `', '    -Recurse -Name', '} else {', '  Get-ChildItem `', '    -Path C:\\demo `', '    -Filter *.log -Name', '}'), ...out(...ALL)], meters: typed(4, 'bad') },
          { clear: true, add: [...block('Get-ChildItem `', '  -Path C:\\demo `', '  -Filter *.ps1 `', '  -Recurse `', '  -Name'), ...out(...PS1)], meters: typed(5, 'bad') }
        ] },
        { label: 'Splatting', type: 'terminal', steps: [
          { h: 340, title: 'pwsh', prompt: 'PS> ', add: block('$find = @{', "  Path    = 'C:\\demo'", "  Filter  = '*.log'", '  Recurse = $true', '  Name    = $true', '}'), meters: typed(1, '') },
          { add: [...block('Get-ChildItem @find'), ...out(...ALL)] },
          { clear: true, add: [...block('$find.Recurse = $false'), ...block('Get-ChildItem @find'), ...out(...TOP)], meters: typed(1, 'good') },
          { clear: true, add: [...block('$deep = $true'), ...block('if ($deep) {', '  $find.Recurse = $true', '}'), ...block('Get-ChildItem @find'), ...out(...ALL)], meters: typed(1, 'good') },
          { clear: true, add: [...block('Get-ChildItem @find -Filter *.ps1'), ...out(...PS1)], meters: typed(1, 'good') }
        ] }
      ],
      captions: [
        'The same search, written two ways. <code>-Recurse</code> and <code>-Name</code> are switches (on or off), so in the hashtable they get the value <code>$true</code>.',
        'Run it. On the right it is <code>@find</code> with an <code>@</code>, not <code>$find</code>. Both sides find the same four files.',
        'Now without the subfolders. Left: type the command again. Right: change one value, then run the same short line.',
        'Subfolders only when <code>$deep</code> is <code>$true</code>. Left: the whole command stands there twice. Right: the <code>if</code> sets one key, and there is still only one call.',
        'One time, look for scripts instead. Left: type it all again. Right: add <code>-Filter</code> to the call. It wins over the one in <code>$find</code> (PowerShell 7.1 and newer).'
      ],
      interval: 3200
    },

    sandbox: {
      title: 'Try it: hand over parameters as a set',
      setup: ["function Get-Big { param([int]$Mb = 200, [string]$Like = '*') Get-Process | Where-Object { $_.WS -gt ($Mb * 1MB) -and $_.Name -like $Like } }"],
      suggest: ["$params = @{ Name = 'chrome' }", 'Get-Process @params', "$find = @{ Filter = '*.log'; Recurse = $true }", 'Get-ChildItem @find', '$find'],
      missions: [
        { text: 'Make <code>$params = @{ Name = \'chrome\' }</code>. Then use it to get the <code>chrome</code> processes, with an <code>@</code>.', hint: "$params = @{ Name = 'chrome' }; Get-Process @params",
          test: (e) => e.ok && isHash(splat(e)) && e.has('Get-Process') && e.out.length === 3 && e.out.every((p) => p.Name === 'chrome') },
        { text: 'Make the classic mistake: use <code>$params</code> with a <code>$</code> in the call. Read the error. Which name did it look for?', hint: "$params = @{ Name = 'chrome' }; Get-Process $params",
          test: (e) => !e.ok && /Get-Process\s+(-Name\s+)?\$\w+/i.test(e.line) && /name "System\.Collections\.Hashtable"/.test(e.err || '') },
        { text: 'Put two parameters in <code>$find</code>: <code>Filter</code> is <code>\'*.log\'</code>, and the switch <code>Recurse</code> is on. Run <code>Get-ChildItem</code> with it. You should get 4 files.', hint: "$find = @{ Filter = '*.log'; Recurse = $true }; Get-ChildItem @find",
          test: (e) => e.ok && isHash(splat(e)) && key(splat(e), 'filter') === '*.log' && key(splat(e), 'recurse') === true && names(e) === LOGS4 },
        { text: 'Switch <code>Recurse</code> off inside <code>$find</code>, and run the same call again. Now you get 2 files.', hint: '$find.Recurse = $false; Get-ChildItem @find',
          test: (e) => e.ok && isHash(splat(e)) && !key(splat(e), 'recurse') && !/-Recurse/i.test(e.line) && names(e) === LOGS2 },
        { text: 'Add a parameter only when you need it. Start with only <code>Filter</code> in <code>$find</code>, set <code>$deep = $true</code>, and use an <code>if</code> to add <code>Recurse</code>. Then run it.', hint: "$find = @{ Filter = '*.log' }; $deep = $true; if ($deep) { $find.Recurse = $true }; Get-ChildItem @find",
          test: (e) => e.ok && /\bif\s*\(\s*\$deep\b/i.test(e.line) && e.vars.deep === true && isHash(splat(e)) && key(splat(e), 'recurse') === true && names(e) === LOGS4 },
        { text: 'Mix both styles: splat <code>Filter</code> and <code>Recurse</code> from <code>$find</code>, but write <code>-Filter *.ps1</code> after it in the call to replace the filter just this once.', hint: "$find = @{ Filter = '*.log'; Recurse = $true }; Get-ChildItem @find -Filter *.ps1",
          test: (e) => e.ok && isHash(splat(e)) && key(splat(e), 'filter') === '*.log' && names(e) === 'setup.ps1,cleanup.ps1' },
        { text: 'Splat in the middle of a pipeline: sort all processes by <code>CPU</code>, highest first, with <code>Property</code> and <code>Descending</code> in a hashtable. Keep the first 3.', hint: "$sort = @{ Property = 'CPU'; Descending = $true }; Get-Process | Sort-Object @sort | Select-Object -First 3",
          test: (e) => e.ok && /Sort(-Object)?\s+@[a-z_]/i.test(e.line) && isHash(splat(e)) && e.out.length === 3 && names(e) === 'chrome,Code,explorer' },
        { text: 'This sandbox has a small function, <code>Get-Big</code>. Its first value is a size in MB, its second a name pattern. Call it with <code>100</code> and <code>\'c*\'</code> from an <b>array</b>: no names, only the right order.', hint: "$values = 100, 'c*'; Get-Big @values",
          test: (e) => e.ok && /Get-Big\s+@[a-z_]/i.test(e.line) && Array.isArray(splat(e)) && names(e) === 'chrome,chrome,Code' }
      ]
    },

    code: [
      { label: 'Before: backticks', lang: 'ps', src: `# every backtick must be the very last character on its line
Copy-Item \`
    -Path ./reports \`
    -Destination D:/Backup/reports \`
    -Recurse \`
    -Force \`
    -ErrorAction Stop` },
      { label: 'After: splatting', lang: 'ps', src: `$copy = @{
    Path        = './reports'
    Destination = 'D:/Backup/reports'
    Recurse     = $true              # a switch: $true is on, $false is off
    Force       = $true
    ErrorAction = 'Stop'
}
Copy-Item @copy` },
      { label: 'Only when needed', lang: 'ps', src: `$request = @{ Uri = 'https://example.com/api/report' }

# add a key only if there is something to add
if ($token) { $request.Headers = @{ Authorization = "Bearer $token" } }
if ($proxy) { $request.Proxy = $proxy }

Invoke-RestMethod @request` },
      { label: 'Share and mix', lang: 'ps', src: `$common = @{ Path = 'C:/demo'; Recurse = $true; File = $true }

# one set, two commands, each with its own extra parameter
Get-ChildItem @common -Filter *.log
Get-ChildItem @common -Filter *.csv

# replace one value for one call (PowerShell 7.1 and newer)
Get-ChildItem @common -Path C:/temp` },
      { label: 'Arrays: by position', lang: 'ps', src: `# no names, so the order must be right
$files = 'report.csv', 'report-copy.csv'
Copy-Item @files

# handy for programs, which do not know PowerShell parameters
$options = '/E', '/R:2', '/W:5'
robocopy .\\reports D:\\Backup\\reports @options` }
    ],

    tips: [
      'Write one parameter per line in the hashtable. <b>Why</b> you can read it from top to bottom, put a comment behind a line, or switch one line off with <code>#</code>. With backticks, a comment in the middle breaks the command.',
      'Leave out the dash: the key is <code>Recurse</code>, not <code>-Recurse</code>. <b>Why</b> the key is the name of the parameter. The dash is only how you type it on a command line.',
      'Set up the hashtable first, then use <code>if</code> to add keys. <b>Why</b> there is one call to read and one call to fix, instead of a copy in every branch.',
      'You can mix: <code>Get-ChildItem @find -File</code>. If the same parameter is in both places, the one you typed wins in PowerShell 7.1 and newer. <b>Why</b> to be careful: in Windows PowerShell 5.1 the same line is an error, because the parameter is given twice.',
      'Prefer a hashtable to an array for cmdlets. <b>Why</b> an array only has positions, so two values in the wrong order go to the wrong parameters. With names, the order does not matter.'
    ],

    commands: [
      { cmd: 'Get-ChildItem @find', why: 'Runs the command with each key in <code>$find</code> as a parameter. Note the <code>@</code> in place of the <code>$</code>.' },
      { cmd: '$find.Recurse = $true', why: 'Adds the parameter, or changes it if it is already there.' },
      { cmd: "$find.Remove('Recurse')", why: 'Takes the parameter out again, so the command uses its own default.' },
      { cmd: 'Get-Command -Name Copy-Item -Syntax', why: 'Lists the parameter names, so you know which keys you can use.' }
    ],

    gotcha: 'Typing <code>Get-Process $params</code> instead of <code>Get-Process @params</code>. With a <code>$</code>, the whole hashtable goes in as <b>one</b> value for the first position. <code>Get-Process</code> then looks for a process called "System.Collections.Hashtable". Strange errors with the word <code>Hashtable</code> in them usually mean a <code>$</code> where you need an <code>@</code>.',

    quiz: [
      { q: 'You have <code>$opt = @{ Path = \'C:/demo\'; Recurse = $true }</code>. How do you use it?',
        options: ['<code>Get-ChildItem $opt</code>', '<code>Get-ChildItem @opt</code>', '<code>Get-ChildItem @{opt}</code>', '<code>Get-ChildItem @$opt</code>'], answer: 1,
        why: 'The <code>@</code> takes the place of the <code>$</code>. With <code>$opt</code> the command gets the hashtable as one single value.' },
      { q: 'How do you put the switch <code>-Force</code> in a hashtable for splatting?',
        options: ['<code>-Force = $true</code>', '<code>Force = \'\'</code>', '<code>Force</code>, without a value', '<code>Force = $true</code>'], answer: 3,
        why: 'A key needs a value, so a switch gets <code>$true</code> for on or <code>$false</code> for off. The dash is not part of the name.' },
      { q: '<code>$find</code> has <code>Filter = \'*.log\'</code>. What does <code>Get-ChildItem @find -Filter *.csv</code> do in PowerShell 7.1 or newer?',
        options: ['Finds the <code>.csv</code> files', 'Finds the <code>.log</code> files', 'Finds both kinds', 'Changes <code>$find</code> to <code>*.csv</code>'], answer: 0,
        why: 'A parameter that you type in the call wins over the splatted one, for that call only. <code>$find</code> itself stays the same.' }
    ]
  });
})();
