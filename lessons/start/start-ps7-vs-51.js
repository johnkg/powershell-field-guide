/* Same four boxes in both lanes: program (top) -> its .NET and its module folder (middle) -> the same script (bottom). */
(function () {
  const POS = {
    exe: { x: 300, y: 50, w: 280, h: 76 },
    net: { x: 150, y: 195, w: 264, h: 84, label: 'built on' },
    mod: { x: 450, y: 195, w: 264, h: 84, label: 'your modules' },
    scr: { x: 300, y: 345, w: 300, h: 84, label: 'hello.ps1' }
  };
  const PATHS = { en: ['exe', 'net'], em: ['exe', 'mod'], es: ['exe', 'scr'] };
  const step = (n, e, meters) => ({
    h: 400,
    nodes: Object.keys(n).map((k) => Object.assign({ k }, POS[k], n[k])),
    edges: Object.keys(e || {}).map((k) => ({ from: PATHS[k][0], to: PATHS[k][1], s: e[k] })),
    meters: meters || []
  });
  const lane = (label, t) => {
    const exe = (s) => ({ label: t.exe, val: t.version, s });
    const net = (s) => ({ val: t.net, s });
    const mod = (s) => ({ val: t.mod, s });
    return { label, type: 'flow', steps: [
      step({ exe: exe('hot') }),
      step({ exe: exe(), net: net('hot') }, { en: 'pulse' }),
      step({ exe: exe(), net: net(), mod: mod('hot') }, { en: '', em: 'pulse' }),
      step({ exe: exe(), net: net('dim'), mod: mod('dim'), scr: { val: 'uses ??', s: 'hot' } }, { en: 'dim', em: 'dim', es: 'pulse' }),
      step({ exe: exe(), net: net('dim'), mod: mod('dim'), scr: { val: t.result, s: t.good ? 'ok' : 'bad' } }, { en: 'dim', em: 'dim', es: t.good ? '' : 'bad' },
        [{ label: 'script ran', value: t.good ? 'yes' : 'no', tone: t.good ? 'good' : 'bad' }])
    ] };
  };

  PSG.lesson({
    id: 'start-ps7-vs-51',

    lead: 'Windows comes with <b>Windows PowerShell 5.1</b>, which you start with <code>powershell.exe</code>. <b>PowerShell 7</b> is a separate program, <code>pwsh.exe</code>, that you install next to it. Both can live on the same PC, and they are not the same.',
    why: 'If you do not know which one you are in, scripts seem to break at random. One that works in your PowerShell 7 window can fail on a server that only has 5.1. A module you installed in one can be missing in the other.',

    visual: {
      lanes: [
        lane('Windows PowerShell', { exe: 'powershell.exe', version: '5.1', net: '.NET Framework', mod: 'WindowsPowerShell', result: 'syntax error', good: false }),
        lane('PowerShell 7', { exe: 'pwsh.exe', version: '7', net: 'newer .NET', mod: 'PowerShell', result: 'works', good: true })
      ],
      captions: [
        'One PC, two programs: installing PowerShell 7 does not remove or replace 5.1.',
        'Each one is built on its own .NET, the code library underneath. 5.1 uses the old, Windows-only .NET Framework. 7 uses the newer .NET, which also runs on macOS and Linux.',
        'Modules you install for yourself go to separate folders inside Documents: <code>WindowsPowerShell\\Modules</code> for 5.1 and <code>PowerShell\\Modules</code> for 7.',
        'Now give both the same script. It uses <code>??</code>, which means "if the left side is empty (<code>$null</code>), use the right side". This was added in PowerShell 7.0.',
        '5.1 does not know <code>??</code>, so it rejects the whole file before running any of it. PowerShell 7 runs it.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Only works in 7', lang: 'ps', src: `# hello.ps1
'Starting'
$name = $env:NICKNAME      # $null if you never set it
$name ?? 'guest'           # if $name is $null, use 'guest'

# PowerShell 7 prints:
#   Starting
#   guest

# Windows PowerShell 5.1 prints an error like this, and no 'Starting':
#   Unexpected token '??' in expression or statement.` },
      { label: 'Works in both', lang: 'ps', src: `# hello.ps1
'Starting'
$name = $env:NICKNAME      # $null if you never set it
if ($null -eq $name) { 'guest' } else { $name }

# Both versions print:
#   Starting
#   guest` },
      { label: 'Which one am I in?', lang: 'ps', src: `$PSVersionTable.PSVersion      # the version number
$PSVersionTable.PSEdition      # Desktop = Windows PowerShell 5.1
                               # Core    = PowerShell 7` }
    ],

    tips: [
      'Something odd? Check <code>$PSVersionTable</code> first. <b>Why</b> the two windows look much alike, and half the puzzle is often that you are in the other one.',
      'Start PowerShell 7 with <code>pwsh</code>, also in shortcuts and scheduled tasks. <b>Why</b> <code>powershell.exe</code> still means 5.1 after you install 7, so an old shortcut keeps opening the old version.',
      'Put <code>#Requires -Version 7.0</code> in a script that needs 7. <b>Why</b> anyone who opens the file sees what it needs, and an older version refuses to run it instead of failing halfway.',
      'Install a module from the version you will use it in. <b>Why</b> by default 5.1 does not look in PowerShell 7\'s folders. PowerShell 7 does look in the shared folders of 5.1, but not in the one in your Documents, and some old modules only work properly in 5.1.',
      'Moving an old script to 7? Look for <code>Get-WmiObject</code> and use <code>Get-CimInstance</code> instead. <b>Why</b> <code>Get-WmiObject</code> was removed from PowerShell 7, while <code>Get-CimInstance</code> works on Windows in both.'
    ],

    commands: [
      { cmd: '$PSVersionTable.PSVersion', why: 'Shows the version of the window you are in, so you stop guessing.' },
      { cmd: 'pwsh -File .\\hello.ps1', why: 'Runs a script in PowerShell 7, even if you type it in a 5.1 window. Handy for testing. Use <code>powershell -File</code> to test the same script in 5.1.' },
      { cmd: 'winget install --id Microsoft.PowerShell --source winget', why: 'Installs PowerShell 7 on a Windows PC that has <code>winget</code>. Your 5.1 stays where it is, so older scripts that call it keep working. Since 7.6 you get an MSIX package by default, and Microsoft says remoting and Task Scheduler do not work with that kind yet.' },
      { cmd: "$env:PSModulePath -split ';'", why: 'Lists the folders this version searches for modules. Run it in both windows to see why one of them cannot find your module.' }
    ],

    gotcha: 'Installing PowerShell 7 and expecting everything to use it. Shortcuts, scheduled tasks and batch files that say <code>powershell.exe</code> still start 5.1. Your script then works when you test it in the 7 window and fails at night in the scheduled task. Change the task to <code>pwsh.exe</code> and check that the account it runs under can start it, or keep the script free of 7-only features.',

    quiz: [
      { q: 'You install PowerShell 7. A scheduled task runs <code>powershell.exe -File backup.ps1</code>. What runs the script?',
        options: ['PowerShell 7, because it is newer', 'Nothing: 7 removed the old program', 'Windows PowerShell 5.1', 'Whichever window you used last'], answer: 2,
        why: '<code>powershell.exe</code> is the name of Windows PowerShell 5.1. PowerShell 7 has its own name, <code>pwsh.exe</code>, and does not replace the old one.' },
      { q: 'Line 10 of a script uses <code>??</code>. What happens when you run the script in 5.1?',
        options: ['None of it runs, and you get a syntax error', 'Lines 1 to 9 run, then it stops', 'Line 10 is skipped and the rest runs', 'It works, because 5.1 updates itself'], answer: 0,
        why: 'PowerShell reads the whole file before it runs the first line. 5.1 cannot understand <code>??</code>, so it rejects the file.' },
      { q: 'In PowerShell 7 you install a module just for yourself. In a 5.1 window it cannot be found. Why?',
        options: ['5.1 cannot use modules', 'You must restart Windows first', 'The module was deleted when you closed the 7 window', 'It went into PowerShell 7\'s own module folder'], answer: 3,
        why: '7 saves your modules in <code>Documents\\PowerShell\\Modules</code>. By default 5.1 looks in <code>Documents\\WindowsPowerShell\\Modules</code> and not in the other folder.' }
    ]
  });
})();
