/* Folder C:\demo with notes.txt, report1.txt, report[1].txt, report[2].txt. There is no report2.txt: that is why step 3 is silent on the left.
   Get-Item output is shortened to size and name. Bracket rules: about_Wildcards on learn.microsoft.com. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const LIST = [cmd('Get-ChildItem -Name'), out('notes.txt'), out('report1.txt'), out('report[1].txt'), out('report[2].txt')];
  const m = (value, tone) => [{ label: 'result', value, tone }];
  const whatIf = (name, tone) => out('What if: Performing the operation "Remove File" on target "C:\\demo\\' + name + '".', tone);

  PSG.lesson({
    id: 'fs-literalpath',

    lead: 'On most commands, <code>-Path</code> reads <code>*</code>, <code>?</code> and <code>[ ]</code> as wildcards. <code>-LiteralPath</code> takes the name exactly as you typed it. For a file called <code>report[1].txt</code>, that is the difference between the right file, the wrong file and no file.',
    why: 'Some programs save copies with names like <code>report[1].txt</code>. With <code>-Path</code>, PowerShell looks for <code>report1.txt</code> instead. If that file exists, you read or delete the wrong one. If it does not, <code>Get-Item</code> prints nothing at all, not even an error, so a script carries on as if all is well.',

    visual: {
      lanes: [
        { label: '-Path', type: 'terminal', steps: [
          { h: 250, title: 'pwsh', prompt: 'PS> ', add: LIST },
          { clear: true, add: [cmd("Get-Item -Path 'report[1].txt'"), out('  120  report1.txt', 'err')], meters: m('wrong file', 'bad') },
          { add: [cmd("Get-Item -Path 'report[2].txt'")], meters: m('silence', 'bad') },
          { add: [cmd("Test-Path -Path 'report[2].txt'"), out('False', 'err')], meters: m('not true', 'bad') },
          { clear: true, add: [cmd("Remove-Item -Path 'report[1].txt' -WhatIf"), whatIf('report1.txt', 'err')], meters: m('wrong file', 'bad') }
        ] },
        { label: '-LiteralPath', type: 'terminal', steps: [
          { h: 250, title: 'pwsh', prompt: 'PS> ', add: LIST },
          { clear: true, add: [cmd("Get-Item -LiteralPath 'report[1].txt'"), out('  845  report[1].txt', 'ok')], meters: m('right file', 'good') },
          { add: [cmd("Get-Item -LiteralPath 'report[2].txt'"), out('  310  report[2].txt', 'ok')], meters: m('right file', 'good') },
          { add: [cmd("Test-Path -LiteralPath 'report[2].txt'"), out('True', 'ok')], meters: m('true', 'good') },
          { clear: true, add: [cmd("Remove-Item -LiteralPath 'report[1].txt' -WhatIf"), whatIf('report[1].txt', 'ok')], meters: m('right file', 'good') }
        ] }
      ],
      captions: [
        'The same folder on both sides. Two files have square brackets in their name. There is a <code>report1.txt</code>, but no <code>report2.txt</code>.',
        'Ask for <code>report[1].txt</code> (output shortened to size and name). Left: <code>[1]</code> means "one character, and it must be 1", so you get <code>report1.txt</code>. Right: you get the file you typed.',
        'Now <code>report[2].txt</code>. Left: the pattern wants <code>report2.txt</code>, which does not exist, so nothing is printed. No error either. Right: found.',
        '<code>Test-Path</code> has the same problem. Left: <code>False</code>, although you can see the file in the folder. Right: <code>True</code>.',
        'This is where it gets dangerous. Left: the delete would hit <code>report1.txt</code>, a different file. Right: it would hit the one you mean. <code>-WhatIf</code> only shows the plan.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: brackets as a pattern', lang: 'ps', src: `$name = 'report[1].txt'

# looks for report1.txt, not for report[1].txt
if (Test-Path -Path $name) {
    Remove-Item -Path $name      # may delete the wrong file
}` },
      { label: 'After: the exact name', lang: 'ps', src: `$name = 'report[1].txt'

# looks for report[1].txt and for no other file
if (Test-Path -LiteralPath $name) {
    Remove-Item -LiteralPath $name
}` },
      { label: 'In a loop', lang: 'ps', src: `# -Name gives plain text, so pass each name to -LiteralPath
foreach ($name in Get-ChildItem -Name) {
    Copy-Item -LiteralPath $name -Destination C:\\backup
}

# or pipe the file objects: they bring their own literal path
Get-ChildItem -File | Copy-Item -Destination C:\\backup` },
      { label: 'When you want a pattern', lang: 'ps', src: `# -Path is right here: these ARE patterns
Get-Item -Path 'report*.txt'       # any text after "report"
Get-Item -Path 'report[1-3].txt'   # report1, report2 or report3

# a pattern AND a real bracket: put a backtick before the bracket
Get-Item -Path 'report\`[*.txt'     # starts with report[ and ends with .txt` }
    ],

    tips: [
      'Is the path in a variable, a CSV file or typed by a user? Use <code>-LiteralPath</code>. <b>Why</b> you do not control the name. It works for months, and then one file with <code>[</code> in its name is skipped or mixed up with another.',
      'Write <code>-LiteralPath</code> in full each time. <b>Why</b> a path without a parameter name goes to <code>-Path</code>, so <code>Get-Item $name</code> reads brackets as a pattern.',
      'Pipe file <b>objects</b>, not names: <code>Get-ChildItem -File | Copy-Item -Destination C:\\backup</code> is fine, <code>Get-ChildItem -Name | Copy-Item -Destination C:\\backup</code> is not. <b>Why</b> a file object is matched to <code>-LiteralPath</code> for you. A piped piece of text goes to <code>-Path</code>, with wildcards.',
      'Want a script to stop when a file is missing? Use <code>Get-Item -LiteralPath $name -ErrorAction Stop</code>. <b>Why</b> with a pattern, "no match" is a normal answer and not an error, so there is nothing to stop on or to catch.'
    ],

    commands: [
      { cmd: "Get-Item -LiteralPath 'report[1].txt'", why: 'Gets exactly this file. If it is not there, you see an error instead of silence.' },
      { cmd: "Set-Location -LiteralPath 'C:\\demo\\[old]'", why: 'Goes into a folder with brackets in its name.' },
      { cmd: "Get-ChildItem | Where-Object Name -like '*`[*'", why: 'Finds the names with a <code>[</code> in this folder, so you know if you have the problem. The backtick means "a real bracket".' },
      { cmd: '[WildcardPattern]::Escape($name)', why: 'Puts the backticks in for you when a name goes into a <code>-Path</code> that reads wildcards. Not for <code>New-Item</code>: its <code>-Path</code> already takes the name exactly.' }
    ],

    gotcha: 'Changing every <code>-Path</code> to <code>-LiteralPath</code> and keeping the star. <code>Remove-Item -LiteralPath *.log</code> does not delete your logs: it looks for one file whose name is really <code>*.log</code>, and you get an error. Use <code>-Path</code> for a pattern and <code>-LiteralPath</code> for an exact name.',

    quiz: [
      { q: 'A folder has only one file: <code>photo[3].jpg</code>. What does <code>Get-Item -Path \'photo[3].jpg\'</code> print?',
        options: ['The file photo[3].jpg', 'A red "cannot find path" error', 'Every .jpg file', 'Nothing, and no error'], answer: 3,
        why: 'The pattern matches <code>photo3.jpg</code>, which is not there. For <code>Get-Item</code>, a pattern without a match gives an empty result, not an error.' },
      { q: 'Which file name does the pattern <code>report[12].txt</code> match?',
        options: ['report12.txt', 'report2.txt', 'report[12].txt', 'report[1].txt'], answer: 1,
        why: 'Brackets stand for <b>one</b> character from the list. So the pattern matches <code>report1.txt</code> and <code>report2.txt</code>, and nothing else.' },
      { q: 'You want to delete all <code>.tmp</code> files in the current folder. Which line works?',
        options: ['Remove-Item -Path *.tmp', 'Remove-Item -LiteralPath *.tmp', "Remove-Item -LiteralPath '*.tmp'", 'Remove-Item -Path [*].tmp'], answer: 0,
        why: 'Here you want the wildcard, so <code>-Path</code> is right. <code>-LiteralPath</code> would look for a file whose name is really <code>*.tmp</code>, with or without quotes.' }
    ]
  });
})();
