/* The log lines are the sandbox's own app.log and error.log (made up). The table shows the date only where it matters. */
(function () {
  const LOG = [
    ['a', '07:40', 'INFO', 'Started'], ['b', '07:41', 'INFO', 'Loaded settings'], ['c', '07:55', 'ERROR', 'Database is not answering'],
    ['d', '07:56', 'INFO', 'Trying again'], ['e', '08:01', 'INFO', 'Connected']
  ];
  const text = (marks) => LOG.map((l) => ({ k: l[0], s: (marks || {})[l[0]] || '', cells: { Line: l[1] + ' ' + l[2] + ' ' + l[3] } }));
  const objs = (marks) => LOG.map((l) => ({ k: l[0], s: (marks || {})[l[0]] || '', cells: { Time: l[1], Level: l[2], Message: l[3] } }));
  const W = { Message: 2, Text: 2, Pattern: 1.2 };
  const groups = (n) => [
    { k: 'g1', s: n > 0 ? 'new' : 'dim', cells: { Name: 'time', Pattern: '\\d\\d:\\d\\d', Text: n > 0 ? '07:55' : '' } },
    { k: 'g2', s: n > 1 ? 'new' : 'dim', cells: { Name: 'level', Pattern: '\\w+', Text: n > 1 ? 'ERROR' : '' } },
    { k: 'g3', s: n > 2 ? 'new' : 'dim', cells: { Name: 'msg', Pattern: '.+', Text: n > 2 ? 'Database is not answering' : '' } }
  ];

  const LINE = '2026-12-22 07:55 ERROR Database is not answering';
  const same = (e, ...want) => e.ok && e.out.map(String).join('|') === want.join('|');

  PSG.lesson({
    id: 'lang-regex',

    lead: 'A regular expression (regex) is a pattern for text. With <code>-match</code> you can pull named pieces out of a line, with <code>-replace</code> you can rearrange a text, and with <code>Select-String</code> you can search whole files.',
    why: 'Logs and old program output are plain text, with no properties to dot into. If you cut them up by position or by spaces, one extra space gives you the wrong word, and no error. A pattern says what each piece looks like. With a careful pattern you get the right piece, or no match.',

    visual: {
      steps: [
        { title: 'app.log (text)', cols: ['Line'], weights: W, rows: text(), note: '5 lines of text, no columns',
          caption: 'Five lines from a log. PowerShell sees only text here: there is no <code>Level</code> to filter on.' },
        { rows: text({ a: 'dim', b: 'dim', c: 'hot', d: 'dim', e: 'dim' }), note: 'three pieces: a time, a word, the rest',
          caption: 'Look at one line. You can see three pieces in it: a time, one word for the level, and the rest is the message.' },
        { title: '$line -match (one line)', cols: ['Name', 'Pattern', 'Text'], rows: groups(3), hot: 'Text', note: 'saved in $Matches: time, level, msg',
          caption: 'Write one group for each piece: <code>(?&lt;time>...)</code> means "catch this and call it time". After a match, the pieces are in <code>$Matches</code>.' },
        { title: 'the same pattern on every line', cols: ['Time', 'Level', 'Message'], hot: null, rows: objs(), note: '5 objects with 3 properties',
          caption: 'Use the pattern on every line and build an object from the pieces. The names of your groups become columns.' },
        { title: "Where-Object Level -eq 'ERROR'", hot: 'Level', rows: objs({ a: 'drop', b: 'drop', c: 'new', d: 'drop', e: 'drop' }), note: '1 object left',
          caption: 'Now the text works like any other PowerShell data. You can filter, sort, count or export it.' },
        { title: "Select-String -Path *.log -Pattern 'ERROR'", cols: ['Filename', 'LineNumber', 'Line'], weights: { Line: 2, LineNumber: 0.8 }, hot: 'Filename', note: '3 matches in 2 files',
          rows: [
            { k: 'm1', s: 'new', cells: { Filename: 'app.log', LineNumber: 3, Line: '… Database is not answering' } },
            { k: 'm2', s: 'new', cells: { Filename: 'error.log', LineNumber: 1, Line: '… Disk almost full' } },
            { k: 'm3', s: 'new', cells: { Filename: 'error.log', LineNumber: 2, Line: '… Database is not answering' } }
          ],
          caption: 'Do you only need to find something? <code>Select-String</code> searches many files at once and tells you the file and the line number.' }
      ],
      interval: 3000
    },

    sandbox: {
      title: 'Try it: catch, rearrange and search text',
      setup: ["$line = '" + LINE + "'", "$text = 'Paper 4.50, Pens 1.20, Glue 2.75'"],
      suggest: ['$line', "$line -match '(?<time>\\d\\d:\\d\\d)'", '$Matches', '$text', 'Get-Content app.log', "Select-String -Path app.log -Pattern 'INFO'"],
      missions: [
        { text: '<code>$line</code> holds one log line. Use <code>-match</code> to catch the time in a group called <code>time</code> and the word after it in a group called <code>level</code>. Then look at <code>$Matches</code>.', hint: "$line -match '(?<time>\\d\\d:\\d\\d) (?<level>\\w+)'; $Matches",
          test: (e) => e.ok && !!e.vars.matches && e.vars.matches.time === '07:55' && e.vars.matches.level === 'ERROR' },
        { text: 'Turn the date <code>22/12/2026</code> into <code>2026-12-22</code>. Catch the three numbers in <code>( )</code>, and use <code>$1</code>, <code>$2</code> and <code>$3</code> in the new text. Keep the new text in <b>single</b> quotes.', hint: "'22/12/2026' -replace '(\\d+)/(\\d+)/(\\d+)', '$3-$2-$1'",
          test: (e) => same(e, '2026-12-22') && /-[ci]?replace/i.test(e.line) && /\$(\d|\{\w+\})/.test(e.line) },
        { text: 'Make <code>report.2026.csv</code> into <code>report_2026_csv</code> with <code>-replace</code>. Try the pattern <code>\'.\'</code> first and see what goes wrong.', hint: "'report.2026.csv' -replace '\\.', '_'",
          test: (e) => same(e, 'report_2026_csv') && /-[ci]?replace/i.test(e.line) && /report\.2026\.csv/.test(e.line) },
        { text: '<code>-match</code> stops at the first match. Get <b>all three</b> prices out of <code>$text</code> with <code>[regex]::Matches(text, pattern)</code>. The found text is in <code>.Value</code>.', hint: "[regex]::Matches($text, '\\d+\\.\\d+').Value",
          test: (e) => same(e, '4.50', '1.20', '2.75') && !/4\.50/.test(e.line) },
        { text: 'Search all the <code>.log</code> files in this folder for <code>ERROR</code> with <code>Select-String</code>. How many lines do you get, and from which files?', hint: "Select-String -Path *.log -Pattern 'ERROR'",
          test: (e) => e.ok && /Select-String|\bsls\b/i.test(e.line) && e.out.length === 3 && e.out.every((m) => m && /ERROR/.test(m.Line)) && e.out.some((m) => m.Filename === 'app.log') && e.out.some((m) => m.Filename === 'error.log') },
        { text: 'Search <code>report.csv</code> for the price <code>4.50</code>. Here the dot is just a dot: add the switch that turns the pattern off, <code>-SimpleMatch</code>.', hint: "Select-String -Path report.csv -Pattern '4.50' -SimpleMatch",
          test: (e) => e.ok && /(Select-String|\bsls)\b.*-Sim/i.test(e.line) && e.out.length === 1 && /4\.50/.test(e.out[0].Line) },
        { text: 'Challenge: make <code>img7.png, img12.png</code> into <code>img007.png, img012.png</code>. Give <code>-replace</code> a script block (PowerShell 7, not 5.1). In it, <code>$_.Value</code> is the found number, and <code>\'{0:d3}\' -f [int]$_.Value</code> gives it three digits.', hint: "'img7.png, img12.png' -replace '\\d+', { '{0:d3}' -f [int]$_.Value }",
          test: (e) => same(e, 'img007.png, img012.png') && /-[ci]?replace/i.test(e.line) && /\$_|\$PSItem/i.test(e.line) },
        { text: 'Challenge: make an object with <code>Time</code> and <code>Level</code> from <b>every</b> line in <code>app.log</code>. Use a <code>foreach</code> loop, an <code>if</code> with <code>-match</code>, and <code>[pscustomobject]@{ }</code>.', hint: "foreach ($l in Get-Content app.log) { if ($l -match '(?<time>\\d\\d:\\d\\d) (?<level>\\w+)') { [pscustomobject]@{ Time = $Matches.time; Level = $Matches.level } } }",
          test: (e) => e.ok && e.out.length === 5 && e.out.map((o) => o && o.Time + ' ' + o.Level).join() === '07:40 INFO,07:41 INFO,07:55 ERROR,07:56 INFO,08:01 INFO' }
      ]
    },

    code: [
      { label: 'Before: cut at spaces', lang: 'ps', src: `$line  = '2026-12-22 07:55 ERROR Database is not answering'
$parts = $line -split ' '

$parts[1]     # 07:55
$parts[2]     # ERROR
$parts[3]     # Database      (the rest of the message is lost)

# one more space in the log, and every number after it is wrong
$parts = '2026-12-22  07:55 ERROR Disk full' -split ' '
$parts[2]     # 07:55         (you wanted ERROR)` },
      { label: 'After: named groups', lang: 'ps', src: `$pattern = '(?<time>\\d\\d:\\d\\d)\\s+(?<level>\\w+)\\s+(?<msg>.+)'

$entries = foreach ($line in Get-Content -Path ./app.log) {
    if ($line -match $pattern) {
        [pscustomobject]@{
            Time    = $Matches.time
            Level   = $Matches.level
            Message = $Matches.msg
        }
    }
}

$entries | Where-Object Level -eq 'ERROR'` },
      { label: 'Rearrange with -replace', lang: 'ps', src: `# groups by number
'22/12/2026' -replace '(\\d+)/(\\d+)/(\\d+)', '$3-$2-$1'          # 2026-12-22

# groups by name
'Cruz, Ana' -replace '(?<last>\\w+), (?<first>\\w+)', '\${first} \${last}'   # Ana Cruz

# no new text: the match is taken out
'web01.local' -replace '\\.local$'                              # web01

# PowerShell 7: a script block works out the new text for each match
'img7.png' -replace '\\d+', { '{0:d3}' -f [int]$_.Value }       # img007.png` },
      { label: 'Search files', lang: 'ps', src: `$found = Get-ChildItem -Path . -Filter *.log -Recurse |
    Select-String -Pattern 'ERROR\\s+(?<msg>.+)'

# each result knows its file, its line number and its groups
$found | ForEach-Object {
    [pscustomobject]@{
        File    = $_.Filename
        Line    = $_.LineNumber
        Message = $_.Matches[0].Groups['msg'].Value
    }
}` }
    ],

    tips: [
      'Give your groups names: <code>(?&lt;level>\\w+)</code>, not <code>(\\w+)</code>. <b>Why</b> numbers change when you add a group in front, so <code>$Matches[2]</code> suddenly means something else. <code>$Matches.level</code> stays correct.',
      'Is the text you search for just text? Use <code>-SimpleMatch</code> with <code>Select-String</code>, or <code>[regex]::Escape($text)</code> with <code>-match</code> and <code>-replace</code>. <b>Why</b> signs like <code>.</code> <code>(</code> <code>+</code> and <code>\\</code> mean something in a pattern. The pattern <code>4.50</code> also finds <code>4850</code>.',
      'Add a <code>?</code> to stop early: <code>.+?</code> instead of <code>.+</code>. <b>Why</b> <code>.+</code> takes as much as it can. In <code>"red" and "blue"</code>, the pattern <code>".+"</code> catches everything from the first quote to the last. <code>".+?"</code> catches only <code>"red"</code>.',
      'Need every match in one text? Use <code>[regex]::Matches()</code>, or <code>Select-String -AllMatches</code>. <b>Why</b> <code>-match</code> keeps only the first one. Note that <code>[regex]</code> cares about capital letters, and <code>-match</code> does not.',
      'Test your pattern on a line that should <b>not</b> match, too. <b>Why</b> a pattern that is too loose, like <code>\\w+ \\w+</code>, finds something in almost every line. You then collect wrong data and see no error.'
    ],

    commands: [
      { cmd: "Select-String -Path *.log -Pattern 'ERROR' -Context 1,2", why: 'Also shows 1 line before and 2 lines after each match. The reason for an error is often in the line above it.' },
      { cmd: "Select-String -Path *.log -Pattern 'ERROR' -List", why: 'Stops at the first match in each file. Good when you only want to know <b>which</b> files have the problem.' },
      { cmd: "Select-String -Path app.log -Pattern 'ERROR' -Raw", why: 'Gives only the matching lines as text, without file name and line number. Handy for saving them to a new file. PowerShell 7 and later.' },
      { cmd: "'Total: 45 USD' -replace '\\D'", why: 'Takes out everything that is not a digit and leaves <code>45</code>. <code>\\D</code> with a capital means "not a digit".' },
      { cmd: "[regex]::Escape('C:\\demo\\app.log')", why: 'Puts a <code>\\</code> in front of each special sign, so you can use a path or a file name safely inside a pattern.' }
    ],

    gotcha: 'Double quotes around the new text. In <code>-replace \'(\\d+)/(\\d+)/(\\d+)\', "$3-$2-$1"</code>, PowerShell thinks <code>$3</code> is one of <b>your</b> variables and fills it in first. You never set it, so nothing is filled in. The result is just <code>--</code>, and you see no error. Use single quotes: <code>\'$3-$2-$1\'</code>. And if a digit comes right after a group, write <code>${1}0</code>, because <code>$10</code> means group 10.',

    quiz: [
      { q: 'What does <code>\'a.b\' -replace \'.\', \'-\'</code> give you?',
        options: ['<code>a-b</code>', '<code>---</code>', '<code>a.b</code>', 'An error'], answer: 1,
        why: 'In a pattern, a dot means "any one character", so all three characters are replaced. For a real dot, write <code>\'\\.\'</code>.' },
      { q: 'You run <code>\'web01: 40 GB\' -match \'(?&lt;name>\\w+): (?&lt;gb>\\d+)\'</code>. How do you get the <code>40</code>?',
        options: ['<code>$Matches[2]</code>', '<code>$gb</code>', '<code>$Matches[0]</code>', '<code>$Matches.gb</code>'], answer: 3,
        why: 'A group with a name is stored under that name, and not under a number. <code>$Matches[0]</code> is the whole match: <code>web01: 40</code>.' },
      { q: 'You want to know in which log files, and on which lines, the word <code>timeout</code> appears. What is the shortest way?',
        options: ["<code>Select-String -Path *.log -Pattern 'timeout'</code>", "<code>Get-Content *.log | Where-Object { $_ -match 'timeout' }</code>", "<code>Get-ChildItem -Filter '*timeout*'</code>", "<code>'*.log' -match 'timeout'</code>"], answer: 0,
        why: 'Each result of <code>Select-String</code> has a <code>Filename</code> and a <code>LineNumber</code>. The second option finds the lines, but by default shows only the text. The third one looks at file names, and the last one tests the text <code>*.log</code> itself.' }
    ]
  });
})();
