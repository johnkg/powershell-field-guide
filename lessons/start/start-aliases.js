/* Aliases lesson: short names are used on purpose here. Process names and numbers are illustrative; the Windows ones match the sandbox. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const busy = () => ['chrome', 'Code', 'explorer', 'Spotify'].map((n) => out(n));
  const LINUX = 'PS /home/sam> ';
  const FULL3 = 'chrome,Code,explorer';
  const names = (e) => e.out.map((o) => PSG.Shell.getProp(o, 'Name')).join();

  PSG.lesson({
    id: 'start-aliases',

    lead: 'An alias is a short name for a command: <code>gci</code> runs <code>Get-ChildItem</code> and <code>?</code> runs <code>Where-Object</code>. Aliases are great for quick typing. In a script you keep or share, write the full names.',
    why: 'You type a command once, but a script is read many times, often by someone who does not know your short names. Worse, a few aliases do not mean the same everywhere: <code>curl</code>, <code>sc</code>, <code>ls</code> and <code>ps</code> can run something else in another version of PowerShell or on another system. The full name runs the command you meant, or tells you it is missing.',

    visual: {
      lanes: [
        { label: 'Short names', type: 'terminal', steps: [
          { title: 'Windows', prompt: 'PS> ', add: [out('(names only)', 'dim'), cmd('ps | ? CPU -gt 100')].concat(busy()) },
          { clear: true, add: [cmd('Get-Alias ps'), out('ps -> Get-Process', 'ok'), cmd('Get-Alias -Definition Where-Object'), out('? -> Where-Object', 'ok'), out('where -> Where-Object')] },
          { clear: true, title: 'Linux', prompt: LINUX, add: [cmd('ps | ? CPU -gt 100'), out('(no output, and no error)', 'err')] },
          { add: [cmd('Get-Command ps'), out('Application   ps   /usr/bin/ps', 'warn')] }
        ] },
        { label: 'Full names', type: 'terminal', steps: [
          { title: 'Windows', prompt: 'PS> ', add: [out('(names only)', 'dim'), cmd('Get-Process | Where-Object CPU -gt 100')].concat(busy()) },
          { add: [out('(nothing to look up)', 'dim')] },
          { clear: true, title: 'Linux', prompt: LINUX, add: [cmd('Get-Process | Where-Object CPU -gt 100'), out('code'), out('firefox')] },
          { add: [cmd('Get-Command Get-Process'), out('Cmdlet   Get-Process', 'ok')] }
        ] }
      ],
      captions: [
        'On Windows both lines do the same job and find the same four processes. The left one is quicker to type.',
        'To read the left line you must know what <code>ps</code> and <code>?</code> stand for. <code>Get-Alias</code> translates; the right line explains itself.',
        'Now a friend runs both on Linux. Right works. Left finds nothing, and there is no error to warn you.',
        'The reason: on Linux and macOS PowerShell leaves the name <code>ps</code> to the system\'s own program. That program sends lines of text, and text has no <code>CPU</code> property to test.'
      ],
      interval: 2800
    },

    sandbox: {
      title: 'Try it: short and long',
      suggest: ['Get-Alias', 'Get-Alias gm', 'Get-Alias -Definition Get-Process', 'gcm *service*', 'Where-Object Status -eq Stopped'],
      missions: [
        { text: 'You see <code>gps</code> in an old script. Which command does it run? Look it up.', hint: 'Get-Alias gps',
          test: (e) => e.ok && (e.has('Get-Alias') || e.has('Get-Command')) && e.out.length === 1 && e.out[0] != null && (e.out[0].Definition === 'Get-Process' || e.out[0] === 'Get-Process') },
        { text: 'Now the other way round: list all the short names for <code>Get-ChildItem</code>.', hint: 'Get-Alias -Definition Get-ChildItem',
          test: (e) => e.ok && e.has('Get-Alias') && e.out.length === 3 && e.out.every((a) => (a.Definition === 'Get-ChildItem' || /^(gci|ls|dir)$/.test(a))) },
        { text: 'Find the short name for <code>Get-Service</code>, then use it to list the services.', hint: 'gsv',
          test: (e) => e.ok && e.cmds.join() === 'Get-Service' && !/Get-Service/i.test(e.line) && e.out.length === 11 },
        { text: 'Make this line ready for a script by writing the full command names: <code>gsv | ? Status -eq Stopped</code>', hint: 'Get-Service | Where-Object Status -eq Stopped',
          test: (e) => e.ok && /^\s*Get-Service\s*\|\s*Where-Object\s/i.test(e.line) && e.cmds.length === 2 && e.out.length === 4 && e.out.every((o) => o.Status === 'Stopped') },
        { text: 'Same job, with a sign you will meet a lot. Write this in full: <code>gci | % { $_.Name }</code>', hint: 'Get-ChildItem | ForEach-Object { $_.Name }',
          test: (e) => e.ok && /^\s*Get-ChildItem\s*\|\s*ForEach-Object\s/i.test(e.line) && e.cmds.length === 2 && e.out.length === 9 && e.out.includes('app.log') },
        { text: 'A small trap: look up <code>?</code> the same way you looked up <code>gps</code>. You get more than one answer, because <code>?</code> is also the wildcard for "any one character".', hint: 'Get-Alias ?',
          test: (e) => e.ok && e.has('Get-Alias') && e.out.length > 1 && e.out.every((a) => /^\S$/.test(a.Name)) && e.out.some((a) => a.Name === '?') },
        { text: 'You are in a hurry. Show the 3 processes with the most <code>CPU</code>, using <b>only short command names</b>. Parameter names can be shortened too, like <code>-desc</code>.', hint: 'gps | sort CPU -desc | select -First 3',
          test: (e) => e.ok && !/\b(Get-Process|Sort-Object|Select-Object)\b/i.test(e.line) && e.has('Get-Process') && e.has('Sort-Object') && names(e) === FULL3 },
        { text: 'Challenge: that line was useful, so you want to save it in a script. Write it again with every command name <b>and</b> every parameter name in full.', hint: 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 3',
          test: (e) => e.ok && /^\s*Get-Process\s*\|\s*Sort-Object\s/i.test(e.line) && /\s-Descending(\s|\||$)/i.test(e.line) && names(e) === FULL3
            && e.line.split('|').slice(1).every((s) => /^\s*(Sort|Select|Where)-Object\s/i.test(s)) && (e.line.match(/\s-[a-z]+/gi) || []).every((p) => /^\s-(Property|Descending|First|Top)$/i.test(p)) }
      ]
    },

    code: [
      { label: 'At the prompt', lang: 'ps', src: `# quick to type, fine for a one-time look
gci -Recurse | ? Length -gt 1MB | sort Length -desc | select -First 5` },
      { label: 'In a script', lang: 'ps', src: `# the same pipeline, readable without a dictionary
Get-ChildItem -Recurse |
    Where-Object Length -gt 1MB |
    Sort-Object Length -Descending |
    Select-Object -First 5` },
      { label: 'Names that change meaning', lang: 'ps', src: `# curl and wget
#   Windows PowerShell 5.1: aliases for Invoke-WebRequest
#   PowerShell 7:           not aliases, so the real program runs if you have it
curl.exe https://example.com            # .exe = always the program (Windows)
Invoke-WebRequest https://example.com   # always the PowerShell command

# sc
#   Windows PowerShell 5.1: alias for Set-Content (writes to a file!)
#   PowerShell 7:           not an alias, so Windows runs its own sc.exe
sc.exe query Spooler
Set-Content -Path .\\note.txt -Value 'hello'` },
      { label: 'Make your own', lang: 'ps', src: `# lasts until you close this window
Set-Alias -Name np -Value notepad.exe

# an alias cannot hold parameters, so put them in a function
function Get-LogFile { Get-ChildItem -Filter *.log }
Set-Alias -Name glog -Value Get-LogFile` }
    ],

    tips: [
      'Look up any short name with <code>Get-Alias gci</code>, or the other way round with <code>Get-Alias -Definition Get-ChildItem</code>. <b>Why</b> you can translate an old script yourself instead of guessing what it does.',
      'Be careful with <code>ls</code>, <code>cat</code>, <code>cp</code>, <code>rm</code>, <code>ps</code> and <code>sort</code>. <b>Why</b> on Windows they are aliases for PowerShell commands, but on Linux and macOS they run the system\'s own programs, which give text and take different options.',
      'Want to keep your own alias? Put the <code>Set-Alias</code> line in your profile, the script that runs when PowerShell starts. <b>Why</b> an alias you make at the prompt is gone when you close the window. But do not use it in shared scripts: other people do not have it.',
      'Write parameter names in full in scripts too: <code>-Descending</code>, not <code>-desc</code>. <b>Why</b> a short form works only while a single parameter starts that way. If a later version adds another one, your script stops with an "ambiguous" error.',
      'Let a tool check for you: the <code>PSScriptAnalyzer</code> module has a rule that warns about aliases. <b>Why</b> it is easy to miss a <code>?</code> or <code>%</code> when you turn a quick line into a script.'
    ],

    commands: [
      { cmd: 'Get-Alias gps', why: 'Shows which command a short name runs.' },
      { cmd: 'Get-Alias -Definition Where-Object', why: 'Shows the short names of a command. It is also the clean way to find <code>?</code>, which <code>Get-Alias ?</code> treats as a wildcard.' },
      { cmd: 'Get-Command curl', why: 'Tells you whether a name is an alias or a real program on this computer, before you run it.' },
      { cmd: 'Invoke-ScriptAnalyzer -Path .\\cleanup.ps1', why: 'Warns about aliases and other common problems in a script. You need to install the <code>PSScriptAnalyzer</code> module first.' }
    ],

    gotcha: 'Pasting a <code>curl</code> command from a website into Windows PowerShell 5.1. There, <code>curl</code> is an alias for <code>Invoke-WebRequest</code>, which does not know the options of the real curl, so you get a confusing error about parameters. Type <code>curl.exe</code> to run the real program.',

    quiz: [
      { q: 'You want to share a script with your class. Which line belongs in it?',
        options: ['<code>gsv | ? Status -eq Running</code>', '<code>Get-Service | ? Status -eq Running</code>', '<code>gsv | where Status -eq Running</code>', '<code>Get-Service | Where-Object Status -eq Running</code>'], answer: 3,
        why: 'All four can work at a Windows prompt, but only the last one can be read without knowing any short names.' },
      { q: 'What does <code>curl</code> run in Windows PowerShell 5.1, with the built-in aliases?',
        options: ['<code>Invoke-WebRequest</code>', 'Always the real curl program', 'Nothing, it is an error', '<code>Set-Content</code>'], answer: 0,
        why: 'In 5.1 <code>curl</code> and <code>wget</code> are aliases for <code>Invoke-WebRequest</code>. PowerShell 7 dropped them, so there the name runs the real program if it is installed.' },
      { q: 'You want a short name for <code>Get-ChildItem -Filter *.log</code>, with the filter included. What do you do?',
        options: ["<code>Set-Alias glog 'Get-ChildItem -Filter *.log'</code>", 'Rename <code>Get-ChildItem</code>', 'Write a function that runs the command with its parameters', 'It cannot be done'], answer: 2,
        why: 'An alias is only another name for a command; it cannot hold parameters. A function can, and you may then give that function an alias.' }
    ]
  });
})();
