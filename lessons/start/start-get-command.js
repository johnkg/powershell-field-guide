/* The names in the right lane match the sandbox's sample catalogue (js/shell.js); a real computer has more. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const names = (list, hit) => list.split(' ').map((n) => out(n, n === hit ? 'ok' : 'out'));
  const left = (value, tone) => [{ label: 'names to read', value, tone }];

  PSG.lesson({
    id: 'start-get-command',

    lead: '<code>Get-Command</code> searches the commands on your computer. Give it a verb, a noun, or part of a name with <code>*</code> around it, and a very long list shrinks to a few names.',
    why: 'You do not have to remember command names, only how to look them up. Without this you guess, or you copy a command from the web and find out that it is not installed here. <code>Get-Command</code> answers for <b>this</b> computer: if a name is in the list, you have it.',

    visual: {
      lanes: [
        { label: 'Scroll the full list', type: 'terminal', steps: [
          { h: 250, prompt: 'PS> ', title: 'pwsh (sample, names only)', add: [cmd('Get-Command')].concat(names('Add-Content Clear-Content Clear-Host Compare-Object Copy-Item')), meters: left('hundreds', 'bad') },
          { add: names('Export-Csv ForEach-Object Format-Table Get-ChildItem Get-Command') },
          { add: names('Get-Process Get-Service Import-Csv Move-Item New-Item') },
          { add: names('Start-Process Stop-Computer Stop-Job Stop-Process', 'Stop-Process') }
        ] },
        { label: 'Search', type: 'terminal', steps: [
          { h: 250, prompt: 'PS> ', title: 'pwsh (sample, names only)', add: [cmd('Get-Command *process*')].concat(names('Debug-Process Enter-PSHostProcess Exit-PSHostProcess Get-PSHostProcessInfo Get-Process Start-Process Stop-Process Wait-Process')), meters: left(8, 'good') },
          { clear: true, add: [cmd('Get-Command -Noun Process')].concat(names('Debug-Process Get-Process Start-Process Stop-Process Wait-Process')), meters: left(5, 'good') },
          { clear: true, add: [cmd('Get-Command -Verb Stop -Noun Process')].concat(names('Stop-Process', 'Stop-Process')), meters: left(1, 'good') },
          { add: [cmd('Get-Command Stop-Process -Syntax'), out('Stop-Process [-Id] <int[]> [-PassThru]'), out('  [-Force] [-WhatIf] [-Confirm] ...'), out('(more ways to call it follow)', 'dim')] }
        ] }
      ],
      captions: [
        'You want to stop a program that hangs. Left: <code>Get-Command</code> alone lists every PowerShell command. Right: the stars in <code>*process*</code> mean "any name with process in it".',
        'Right: <code>-Noun Process</code> wants that exact noun, so names like <code>Enter-PSHostProcess</code> are gone.',
        'Right: add <code>-Verb Stop</code> and one name is left. Left is still scrolling.',
        'Left gets there in the end. Right already uses <code>-Syntax</code> to see how the command is written.'
      ],
      interval: 2800
    },

    sandbox: {
      title: 'Try it: find the command',
      suggest: ['Get-Command *service*', 'Get-Command -Noun Service', 'Get-Command -Verb Get', 'Get-Command Get-Process -Syntax', 'Measure-Object'],
      missions: [
        { text: 'List every command this sandbox knows. (It is a small sample of about 100. A real computer has far more.)', hint: 'Get-Command',
          test: (e) => e.ok && e.cmds.join() === 'Get-Command' && e.out.length > 100 },
        { text: 'That is too much to read. List only the commands with <code>process</code> <b>anywhere</b> in the name.', hint: 'Get-Command *process*',
          test: (e) => e.ok && e.has('Get-Command') && e.out.length >= 8 && e.out.every((c) => /process/i.test(c.Name)) },
        { text: 'Still some odd ones, like <code>Enter-PSHostProcess</code>. List only the commands whose noun is <b>exactly</b> <code>Process</code>.', hint: 'Get-Command -Noun Process',
          test: (e) => e.ok && e.has('Get-Command') && e.out.length >= 5 && e.out.every((c) => /^\w+-Process$/i.test(c.Name)) },
        { text: 'With one search, find the two commands that <b>start</b> and <b>stop</b> a service. Nothing else should be in the list.', hint: 'Get-Command -Verb Start, Stop -Noun Service',
          test: (e) => e.ok && e.has('Get-Command') && e.out.map((c) => c.Name).sort().join() === 'Start-Service,Stop-Service' },
        { text: 'You found <code>Get-Service</code>. Now show only how to write it: its syntax, without the rest of the help page.', hint: 'Get-Command Get-Service -Syntax',
          test: (e) => e.ok && e.has('Get-Command') && /^\s*Get-Service \[/.test(e.text) },
        { text: 'A friend says there is a command called <code>Restart-Process</code>. Check whether that is true, <b>without</b> running it.', hint: 'Get-Command Restart-Process',
          test: (e) => /^\s*(Get-Command|gcm)\b/i.test(e.line) && /restart/i.test(e.line) && /process/i.test(e.line) && (e.ok ? e.has('Get-Command') && e.out.length === 0 && !e.text : /not recognized/.test(e.err)) },
        { text: 'You want to make a zip file. You do not know the command, but you know that another word for a zip file is an "archive". Find the two commands.', hint: 'Get-Command *archive*',
          test: (e) => e.ok && e.has('Get-Command') && e.out.map((c) => c.Name).sort().join() === 'Compress-Archive,Expand-Archive' },
        { text: 'Challenge: the results are objects, so you can count them. How many commands in this sandbox have the verb <code>Get</code>? Print only the count.', hint: '(Get-Command -Verb Get).Count',
          test: (e) => {
            const n = PSG.Shell().run('Get-Command -Verb Get').out.length;
            return e.ok && /Get-Command|gcm/i.test(e.line) && e.out.length === 1 && (e.out[0] === n || (e.out[0] != null && e.out[0].Count === n));
          } }
      ]
    },

    code: [
      { label: 'Guessing', lang: 'ps', src: `# sounds right, but these commands do not come with PowerShell
Restart-Process -Name notepad
Create-Zip -Path .\\logs` },
      { label: 'Searching', lang: 'ps', src: `# part of a name: put * on both sides
Get-Command *archive*

# everything you can do to a service
Get-Command -Noun Service

# everything that stops something
Get-Command -Verb Stop

# how do I write it?
Get-Command Compress-Archive -Syntax` },
      { label: 'What will really run?', lang: 'ps', src: `# CommandType tells you what a name is:
# Cmdlet or Function = a PowerShell command
# Alias              = a short name for another command
# Application        = a separate program, such as ping.exe
Get-Command ping
Get-Command dir` }
    ],

    tips: [
      'Start with the noun: <code>Get-Command -Noun Service</code>. <b>Why</b> you nearly always know the <b>thing</b> you are working on, and the list then shows every action you can take on it.',
      'Too many programs in a <code>*</code> search? Add <code>-CommandType Cmdlet, Function</code>. <b>Why</b> a name with stars can also match programs such as <code>.exe</code> files, and this keeps only PowerShell commands. (Not in the sandbox.)',
      'A command from a module you have not used yet still shows up. <b>Why</b> <code>Get-Command</code> looks at the modules installed on the computer, not only the loaded ones. PowerShell normally loads the module for you when you first use the command.',
      'Found a name? Go on with <code>Get-Help</code> and <code>-Examples</code>. <b>Why</b> <code>Get-Command</code> tells you a command exists and how to write it, but not what it does or when to use it.'
    ],

    commands: [
      { cmd: 'Get-Command *archive*', why: 'Finds commands when you only know part of the name.' },
      { cmd: 'Get-Command -Verb Stop', why: 'Lists everything that stops something, so you can pick the right one.' },
      { cmd: 'Get-Command -Noun Service', why: 'Lists every action for one kind of thing.' },
      { cmd: 'Get-Command Get-Service -Syntax', why: 'Shows the parameters in a few lines. It reads them from the command itself, so it works without the help files.' }
    ],

    gotcha: 'Forgetting the stars. <code>Get-Command archive</code> looks for a command called exactly <code>archive</code> and gives an error, even though <code>Compress-Archive</code> is right there. Write <code>*archive*</code> to find it anywhere in the name. The same goes for <code>-Noun</code> and <code>-Verb</code>: they match the whole word unless you add a star.',

    quiz: [
      { q: 'Which command lists everything you can do to a scheduled task (noun: <code>ScheduledTask</code>)?',
        options: ['<code>Get-Command -Verb ScheduledTask</code>', '<code>Get-Command ScheduledTask</code>', '<code>Get-Command -Noun ScheduledTask</code>', '<code>Get-Help -Noun ScheduledTask</code>'], answer: 2,
        why: 'The noun is the thing, so <code>-Noun ScheduledTask</code> finds <code>Get-</code>, <code>Start-</code>, <code>Stop-</code> and the rest. Without stars, a plain name must match exactly.' },
      { q: 'A command is in a module that is installed but not loaded yet. Does <code>Get-Command</code> list it?',
        options: ['Yes, by default it also searches installed modules', 'No, you must load the module first', 'Only if you run as administrator', 'Only in Windows PowerShell 5.1'], answer: 0,
        why: 'By default it lists commands from the modules installed on the computer, loaded or not. A command from a module you have not installed will not be there.' },
      { q: 'What does <code>Get-Command Stop-Process -Syntax</code> do?',
        options: ['Stops a process and shows the result', 'Shows how the command is written, without running it', 'Shows examples', 'Checks your script for typing mistakes'], answer: 1,
        why: '<code>Get-Command</code> only looks things up. <code>-Syntax</code> prints the parameters. For examples, use <code>Get-Help Stop-Process -Examples</code>.' }
    ]
  });
})();
