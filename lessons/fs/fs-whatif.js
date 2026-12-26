/* A small folder C:\demo with three files. The pattern *log* also catches blog.txt; *.log does not.
   "What if:" and Confirm wording follow Microsoft Learn (Everything about ShouldProcess). */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const whatIf = (name) => out('What if: Performing the operation "Remove File" on target "C:\\demo\\' + name + '".', 'warn');
  const LIST = [cmd('Get-ChildItem -Name'), out('app.log'), out('blog.txt'), out('notes.txt')];
  const left = (value, tone) => [{ label: 'files left', value, tone }];

  PSG.lesson({
    id: 'fs-whatif',

    lead: 'Add <code>-WhatIf</code> to a command that changes things and it tells you what it <i>would</i> do, without doing it. Add <code>-Confirm</code> and it asks you before each change.',
    why: '<code>Remove-Item</code> does not put files in the Recycle Bin, and by default it does not ask before deleting a file. One letter wrong in a pattern and files you needed are gone. A preview takes two seconds and shows you the exact list first.',

    visual: {
      lanes: [
        { label: 'Just run it', type: 'terminal', steps: [
          { h: 250, title: 'pwsh', prompt: 'PS> ', add: LIST, meters: left(3, '') },
          { add: [cmd('Remove-Item -Path *log*')], meters: left(1, 'bad') },
          { add: [cmd('Get-ChildItem -Name'), out('notes.txt', 'err')] },
          { add: [cmd('Get-Content -Path blog.txt'), out("Get-Content: Cannot find path 'C:\\demo\\blog.txt' because it does not exist.", 'err')] },
          {}
        ] },
        { label: '-WhatIf first', type: 'terminal', steps: [
          { h: 250, title: 'pwsh', prompt: 'PS> ', add: LIST, meters: left(3, '') },
          { clear: true, add: [cmd('Remove-Item -Path *log* -WhatIf'), whatIf('app.log'), whatIf('blog.txt')], meters: left(3, 'good') },
          { add: [cmd('Remove-Item -Path *.log -WhatIf'), whatIf('app.log')] },
          { clear: true, add: [cmd('Remove-Item -Path *.log'), cmd('Get-ChildItem -Name'), out('blog.txt', 'ok'), out('notes.txt', 'ok')], meters: left(2, 'good') },
          { clear: true, add: [cmd('Remove-Item -Path notes.txt -Confirm'), out('Confirm'), out('Are you sure you want to perform this action?'), out('Performing the operation "Remove File" on target "C:\\demo\\notes.txt".'), out('[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "Y"): N', 'warn')], meters: left(2, 'good') }
        ] }
      ],
      captions: [
        'The same folder on both sides. The job: delete the log files, which here means just <code>app.log</code>.',
        'Both use the pattern <code>*log*</code>. Left: it runs at once and says nothing. Right: <code>-WhatIf</code> prints one line for each file it would delete, and <code>blog.txt</code> should not be there.',
        'Left: <code>blog.txt</code> went as well, because its name also contains "log". Right: nothing was deleted, so fix the pattern to <code>*.log</code> and preview again. Now only <code>app.log</code> is listed.',
        'Left: the blog post cannot be found any more. Right: the preview was correct, so run the same line without <code>-WhatIf</code>. Only <code>app.log</code> is gone.',
        'Right: <code>-Confirm</code> stops and asks before each file. Answer <kbd>N</kbd> and <code>notes.txt</code> stays.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: hope for the best', lang: 'ps', src: `# deletes every match straight away, blog.txt included
Remove-Item -Path C:\\demo\\*log*` },
      { label: 'After: preview, then run', lang: 'ps', src: `# 1. preview: nothing is deleted
Remove-Item -Path C:\\demo\\*.log -WhatIf
# What if: Performing the operation "Remove File" on target "C:\\demo\\app.log".

# 2. the list is right? run the same line without -WhatIf
Remove-Item -Path C:\\demo\\*.log` },
      { label: 'Only that one command', lang: 'ps', src: `# -WhatIf covers the command it is on, not the rest of the script
Remove-Item -Path C:\\demo\\*.log -WhatIf

# this line still runs for real
Add-Content -Path C:\\demo\\history.txt -Value 'Logs deleted'` },
      { label: 'A dry run for a whole script', lang: 'ps', src: `# turns on -WhatIf for built-in cmdlets like these two
$WhatIfPreference = $true

Remove-Item -Path C:\\demo\\*.log
Stop-Process -Name notepad

$WhatIfPreference = $false   # back to normal` }
    ],

    tips: [
      'Preview, press the <kbd>Up</kbd> arrow, delete <code>-WhatIf</code> from the end, run. <b>Why</b> you run exactly the line you just checked, with no chance of a new typing mistake.',
      'At a <code>-Confirm</code> question, do not just press <kbd>Enter</kbd>. <b>Why</b> the default answer is <b>Yes</b>, so <kbd>Enter</kbd> goes ahead with the change.',
      'Look for <code>-WhatIf</code> on commands that change things, such as <code>Remove-Item</code>, <code>Stop-Service</code> and <code>Set-Content</code>. <b>Why</b> commands that only read, such as <code>Get-ChildItem</code> and <code>Get-Process</code>, do not have it. There is nothing to preview, and adding it gives an error.',
      'Treat the preview as a plan, not a promise. <b>Why</b> the change is never tried, so a file that is locked or that you are not allowed to delete can look fine in the preview and still fail in the real run.'
    ],

    commands: [
      { cmd: 'Stop-Service -Name Spooler -WhatIf', why: 'Shows which service would be stopped, so you do not switch off the wrong one. (Windows only.)' },
      { cmd: 'Get-ChildItem -Path C:\\demo -Filter *.log -Recurse | Remove-Item -WhatIf', why: 'Previews a clean-up that reaches into subfolders, which is where surprises hide.' },
      { cmd: 'Remove-Item -Path C:\\demo\\*.log -Confirm', why: 'Asks about each file. Good for a short list. For a long one, use <code>-WhatIf</code> instead.' },
      { cmd: 'Get-Command -ParameterName WhatIf', why: 'Lists commands with a <code>-WhatIf</code>, so you know where the safety net is. It only looks in modules that are already loaded.' }
    ],

    gotcha: 'Putting <code>-WhatIf</code> on the first line of a script and thinking the whole script is now safe. It covers only the command it is on. The next line still runs, and it may write "Logs deleted" to your history when nothing was deleted. For a whole script, set <code>$WhatIfPreference = $true</code>, and remember that programs, and some commands from modules, ignore it and still run for real.',

    quiz: [
      { q: 'What does <code>Remove-Item -Path *.log -WhatIf</code> do?',
        options: ['Deletes the files and lists them', 'Lists what would be deleted and deletes nothing', 'Asks about each file', 'Moves the files to the Recycle Bin'], answer: 1,
        why: '<code>-WhatIf</code> prints a "What if:" line for each file and stops there. The one that asks questions is <code>-Confirm</code>.' },
      { q: 'A script has <code>Remove-Item *.log -WhatIf</code> on line 1 and <code>Stop-Service Spooler</code> on line 2. What happens?',
        options: ['Both are only previewed', 'Neither one runs', 'The delete is previewed, and the service is really stopped'], answer: 2,
        why: '<code>-WhatIf</code> belongs to the one command it is written on. Line 2 has no <code>-WhatIf</code>, so it runs for real.' },
      { q: 'You see <code>[Y] Yes  [A] Yes to All  [N] No  [L] No to All</code> and press <kbd>Enter</kbd>. What happens?',
        options: ['The change goes ahead', 'The change is skipped', 'Nothing, it asks again', 'All the remaining files are skipped'], answer: 0,
        why: 'The prompt ends with <code>(default is "Y")</code>, so an empty answer counts as Yes. Type <kbd>N</kbd> to skip this one, or <kbd>L</kbd> to skip all the rest.' }
    ]
  });
})();
