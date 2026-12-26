/* All timings and memory sizes are illustrative: a 500 MB log with 5 million lines of about 100 characters.
   Step 1 zooms in on one line (microseconds). Steps 2-6 show the whole file on one 60 second axis.
   10 us x 5 million lines = 50 s, 1.6 us x 5 million = 8 s. .NET keeps text at 2 bytes per character, so 500 MB of plain text is about 1 GB as one string. */
(function () {
  const bar = (k, label, start, end, kind, note) => ({ k, label, start, end, kind, note: note || '' });
  const meter = (label, value, tone) => ({ label, value, tone: tone || '' });
  const slow = (end, note) => bar('gc', 'all lines', 0, end, end >= 50 ? 'bad' : 'run', note);
  const sw = bar('sw', 'switch', 0, 8, 'run', '8 s');

  PSG.lesson({
    id: 'fs-big-files',

    lead: 'Plain <code>Get-Content</code> turns every line into an object with extra information, and sends it down the pipeline alone. With millions of lines that gets slow. <code>switch -File</code>, <code>[System.IO.File]::ReadLines()</code> and <code>-ReadCount</code> do much less work for each line.',
    why: 'A script that is fine on your 1 MB test file can take minutes on the real log. And if you save the whole file in a variable, it can use up the memory of the server. Often you only have to change the line that reads the file.',

    visual: {
      lanes: [
        { label: 'Get-Content, line by line', type: 'timeline', steps: [
          { total: 10, unit: 'µs', cursor: 10, bars: [bar('read', 'read', 0, 1, 'net'), bar('info', 'add info', 1, 5, 'wait', 'extra'), bar('send', 'send on', 5, 8, 'wait', 'extra'), bar('test', 'check', 8, 10, 'run')], meters: [meter('one line', '10 µs', 'bad')] },
          { total: 60, unit: 's', cursor: 8, bars: [slow(8, 'working')], meters: [meter('lines checked', '0.8 million', 'warn')] },
          { cursor: 50, bars: [slow(50, '50 s')], meters: [meter('total', '50 s', 'bad')] },
          { cursor: 50, bars: [slow(50, '50 s')], meters: [meter('total', '50 s', 'bad')] },
          { cursor: 55, bars: [bar('var', 'in $lines', 0, 55, 'bad', '55 s')], meters: [meter('memory', '2 GB or more', 'bad')] },
          { cursor: 50, bars: [bar('last', 'last 10', 0, 50, 'bad', '50 s')], meters: [meter('lines sent on', '5 million', 'bad')] }
        ] },
        { label: 'Less work per line', type: 'timeline', steps: [
          { total: 10, unit: 'µs', cursor: 1.6, bars: [bar('read', 'read', 0, 1, 'net'), bar('test', 'check', 1, 1.6, 'run')], meters: [meter('one line', '1.6 µs', 'good')] },
          { total: 60, unit: 's', cursor: 8, bars: [bar('sw', 'switch', 0, 8, 'run', 'done')], meters: [meter('lines checked', '5 million', 'good')] },
          { cursor: 8, bars: [sw], meters: [meter('total', '8 s', 'good')] },
          { cursor: 14, bars: [sw, bar('rl', 'ReadLines', 0, 6, 'run', '6 s'), bar('sr', 'Reader', 0, 6, 'run', '6 s'), bar('rc', 'ReadCount', 0, 14, 'cache', '14 s')], meters: [meter('total', '6 to 14 s', 'good')] },
          { cursor: 6, bars: [bar('raw', '-Raw', 0, 2, 'wait', '2 s'), bar('rl', 'ReadLines', 0, 6, 'run', '6 s')], meters: [meter('-Raw memory', '~1 GB', 'warn'), meter('ReadLines memory', 'a few MB', 'good')] },
          { cursor: 1, bars: [bar('tail', '-Tail 10', 0, 0.5, 'run', 'under 1 s')], meters: [meter('lines sent on', '10', 'good')] }
        ] }
      ],
      captions: [
        'One line of a big log, very close up (all numbers here are illustrative). Left: <code>Get-Content</code> reads the line, adds information such as the file path and the line number, and sends it down the pipeline. Right: <code>switch -File</code> reads the line and checks it.',
        'Now the whole file: 500 MB, 5 million lines. We look for <code>ERROR</code>. After 8 seconds the right side is done, and the left side has checked fewer than 1 million lines.',
        'Left: the small extra cost, 5 million times, adds up to 50 seconds. Both sides find the same lines.',
        'Other fast ways, same search. <code>ReadLines</code> and <code>StreamReader</code> (the "Reader" bar) come from .NET. <code>-ReadCount 1000</code> is still <code>Get-Content</code>, but it sends 1,000 lines at a time.',
        'Now look at memory. Left: <code>$lines = Get-Content ...</code> keeps every line. Right: <code>-Raw</code> is quick, but keeps the whole file as one string. <code>ReadLines</code> in a loop holds only a small part at a time.',
        'Do you need only the end? Left: <code>Select-Object -Last 10</code> has to wait for all 5 million lines. Right: <code>-Tail 10</code> gives you just the last ten.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: line by line', lang: 'ps', src: `$log = 'C:\\logs\\app.log'

# easy to read, and fine for small files
$errors = Get-Content -Path $log | Where-Object { $_ -match 'ERROR' }` },
      { label: 'After: switch -File', lang: 'ps', src: `$log = 'C:\\logs\\app.log'

# reads one line at a time; $_ is the line
$errors = switch -Regex -File $log {
    'ERROR' { $_ }
}` },
      { label: 'ReadLines', lang: 'ps', src: `# .NET needs the full path, and Convert-Path gives it to you
$log = Convert-Path -LiteralPath .\\app.log

$errors = foreach ($line in [System.IO.File]::ReadLines($log)) {
    if ($line -match 'ERROR') { $line }
}` },
      { label: 'StreamReader', lang: 'ps', src: `# more code, more control: here we stop at the first error
$log = Convert-Path -LiteralPath .\\app.log
$reader = [System.IO.StreamReader]::new($log)
try {
    while ($null -ne ($line = $reader.ReadLine())) {
        if ($line -match 'ERROR') {
            $line
            break
        }
    }
}
finally {
    $reader.Dispose()    # closes the file, even after an error
}` },
      { label: '-ReadCount', lang: 'ps', src: `$log = 'C:\\logs\\app.log'

# wrong: $_ is now a group of 1000 lines, so one match lets all 1000 through
Get-Content -Path $log -ReadCount 1000 | Where-Object { $_ -match 'ERROR' }

# right: on a group, -match gives back only the lines that match
Get-Content -Path $log -ReadCount 1000 | ForEach-Object { $_ -match 'ERROR' }` }
    ],

    tips: [
      'For a small file, stay with <code>Get-Content</code>. <b>Why</b> with a few thousand lines you will hardly notice the difference, and the short version is easier for others to read.',
      'Only searching for text? Try <code>Select-String -Path</code> first. <b>Why</b> it opens the file itself, so you do not send every line through the pipeline. It also tells you the line number of each match.',
      'Do not put a huge file in a variable. Loop over it and keep only the lines you need. <b>Why</b> everything in the variable stays in memory. <code>-Raw</code> and <code>-ReadCount 0</code> also load the whole file, and one string cannot hold more than about 1 billion characters.',
      'Give .NET methods a full path: <code>Convert-Path -LiteralPath .\\app.log</code>. <b>Why</b> <code>cd</code> changes the folder of PowerShell, but not the folder of the process, and .NET uses that one. So <code>ReadLines(\'app.log\')</code> may look in the wrong folder.',
      'In Windows PowerShell 5.1, check names with accents after you switch to <code>ReadLines</code>. <b>Why</b> for a file without an encoding mark, <code>Get-Content</code> in 5.1 uses the old Windows encoding, but <code>ReadLines</code> uses UTF-8. In PowerShell 7 both use UTF-8.'
    ],

    commands: [
      { cmd: "Select-String -Path .\\app.log -Pattern 'ERROR' -SimpleMatch", why: 'Finds the lines and shows their line numbers. <code>-SimpleMatch</code> looks for the plain text, so characters such as <code>[</code> or <code>.</code> have no special meaning.' },
      { cmd: 'Get-Content -Path .\\app.log -Tail 50', why: 'Shows the last 50 lines, usually where the newest problem is, without sending you the whole file.' },
      { cmd: "Get-Content -Path .\\app.log -Tail 0 -Wait | Where-Object { $_ -match 'ERROR' }", why: 'Shows only new errors, while they are being written. New lines arrive slowly, so plain <code>Get-Content</code> is fast enough. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> to stop.' },
      { cmd: '$n = 0; switch -File .\\app.log { default { $n++ } }; $n', why: 'Counts the lines without keeping them in memory. <code>(Get-Content .\\app.log).Count</code> has to keep them all first.' },
      { cmd: 'Measure-Command { Get-Content -Path .\\app.log -ReadCount 1000 }', why: 'Times one way of reading. Test on your own file, because the difference depends on the lines, the disk and the PowerShell version.' }
    ],

    gotcha: 'Adding <code>-ReadCount 1000</code> to a pipeline that ends with <code>Where-Object { $_ -match \'ERROR\' }</code>. It runs without an error, but <code>$_</code> is now 1,000 lines. If one of them matches, <code>Where-Object</code> lets the whole group through, so you get up to 1,000 lines for each real match. Use <code>ForEach-Object { $_ -match \'ERROR\' }</code> instead: with a group on the left, <code>-match</code> returns only the matching lines.',

    quiz: [
      { q: 'A log has 5,000 lines, and <b>one</b> of them contains ERROR. What does <code>Get-Content app.log -ReadCount 1000 | Where-Object { $_ -match \'ERROR\' }</code> return?',
        options: ['Just that one line', 'Nothing at all', 'A group of 1,000 lines', 'All 5,000 lines'], answer: 2,
        why: 'Each <code>$_</code> is a group of 1,000 lines. One group has a match, so <code>Where-Object</code> lets that whole group through. The other four are dropped.' },
      { q: 'You run <code>cd C:\\logs</code>. <code>Get-Content app.log</code> works, but <code>[System.IO.File]::ReadLines(\'app.log\')</code> cannot find the file. Why?',
        options: ['.NET looks in the folder of the process, not in <code>C:\\logs</code>', 'The file is too big for <code>ReadLines</code>', '<code>ReadLines</code> can only read <code>.txt</code> files', '<code>Get-Content</code> still has the file open'], answer: 0,
        why: '<code>cd</code> moves PowerShell, but the process keeps its own current folder. Use the full path, for example with <code>Convert-Path</code>.' },
      { q: 'You want to count the error lines in a 20 GB log on a server with 8 GB of memory. Which one is safe?',
        options: ['<code>$all = Get-Content big.log</code>', '<code>Get-Content big.log -Raw</code>', '<code>Get-Content big.log -ReadCount 0</code>', '<code>switch -Regex -File big.log { \'ERROR\' { $n++ } }</code>'], answer: 3,
        why: '<code>switch -File</code> handles one line at a time and keeps only the counter. The other three try to hold the whole file in memory.' }
    ]
  });
})();
