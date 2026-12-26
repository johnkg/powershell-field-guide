/* Files are the sandbox's sample folder C:\demo: two .log files, one .csv, no .xyz.
   Top lane: plain assignment. Bottom lane: the same command inside @( ). */
(function () {
  const PLAIN = (f) => "Get-ChildItem -Filter " + f + ' -Name';
  const stage = (cmd, s, note) => [{ k: 'cmd', cmd, s: s || '', note: note || '' }];
  const card = (k, label, at, type, s) => ({ k, label, type, at, s: s || '', props: {} });
  const m = (label, value, tone) => ({ label, value, tone });
  const LOGS = [['app', 'app.log'], ['err', 'error.log']];

  // a mission result must be a real list, not one bare value
  const isList = (v, joined) => Array.isArray(v) && v.join() === joined;

  PSG.lesson({
    id: 'lang-array-unrolling',

    lead: 'A command that finds several things gives you a list (an array). A command that finds <b>one</b> thing gives you just that thing, without a list around it. This is called <b>unrolling</b>. Put the command in <code>@( )</code> and you get a list every time.',
    why: 'You test your script in a folder with three files and it works. Then a folder has only one file, and <code>$names[0]</code> gives you the letter <code>r</code> instead of <code>report.csv</code>, or <code>+=</code> glues two names into one. Often there is no error, so you find out late.',

    visual: {
      lanes: [
        { label: 'Plain: $names = ...', type: 'pipeline', steps: [
          { out: '$names', stages: stage(PLAIN('*.log'), 'hot'), items: LOGS.map(([k, l]) => card(k, l, 0, 'String')) },
          { stages: stage(PLAIN('*.log')), items: LOGS.map(([k, l], n) => card(k, l, 1, 'item [' + n + ']', 'new')), meters: [m('$names is', 'a list', 'good'), m('$names[0]', 'app.log', 'good')] },
          { stages: stage(PLAIN('*.csv'), 'hot', 'finds one file'), items: [card('rep', 'report.csv', 1, 'bare text', 'hot')], meters: [m('$names is', 'one text', 'warn')] },
          { stages: stage(PLAIN('*.csv')), items: [card('rep', 'report.csv', 1, 'bare text', 'bad')], meters: [m('$names is', 'one text', 'warn'), m('$names[0]', 'r', 'bad')] },
          { stages: stage(PLAIN('*.csv'), '', "then += 'new.csv'"), items: [card('rep', 'report.csvnew.csv', 1, 'bare text', 'bad')], meters: [m('$names is', 'one text', 'bad')] },
          { stages: stage(PLAIN('*.xyz'), 'hot', 'finds nothing'), items: [], meters: [m('$names is', '$null', 'warn')] }
        ] },
        { label: 'Wrapped: $names = @( ... )', type: 'pipeline', steps: [
          { out: '$names', stages: stage('@(' + PLAIN('*.log') + ')', 'hot'), items: LOGS.map(([k, l]) => card(k, l, 0, 'String')) },
          { stages: stage('@(' + PLAIN('*.log') + ')'), items: LOGS.map(([k, l], n) => card(k, l, 1, 'item [' + n + ']', 'new')), meters: [m('$names is', 'a list', 'good'), m('$names[0]', 'app.log', 'good')] },
          { stages: stage('@(' + PLAIN('*.csv') + ')', 'hot', 'finds one file'), items: [card('rep', 'report.csv', 1, 'item [0]', 'new')], meters: [m('$names is', 'a list of 1', 'good')] },
          { stages: stage('@(' + PLAIN('*.csv') + ')'), items: [card('rep', 'report.csv', 1, 'item [0]', 'new')], meters: [m('$names is', 'a list of 1', 'good'), m('$names[0]', 'report.csv', 'good')] },
          { stages: stage('@(' + PLAIN('*.csv') + ')', '', "then += 'new.csv'"), items: [card('rep', 'report.csv', 1, 'item [0]', 'new'), card('new', 'new.csv', 1, 'item [1]', 'new')], meters: [m('$names is', 'a list of 2', 'good')] },
          { stages: stage('@(' + PLAIN('*.xyz') + ')', 'hot', 'finds nothing'), items: [], meters: [m('$names is', 'an empty list', 'good')] }
        ] }
      ],
      captions: [
        'Both ask for the names of the <code>.log</code> files. There are two. The bottom one has <code>@( )</code> around the command.',
        'Two results: no difference. PowerShell puts them in a list in both cases, and <code>$names[0]</code> is the first name.',
        'Now ask for <code>.csv</code> files. There is only one. Top: you get the bare text. Bottom: you get a list with one item.',
        'Ask for the first item. Top: <code>[0]</code> on a piece of text gives its first <b>letter</b>. Bottom: the first name, as you wanted.',
        'Add another name with <code>+=</code>. Top: text plus text makes one long text. Bottom: the list gets a second item.',
        'No match at all. Top: the variable is <code>$null</code>. Bottom: an empty list, so it is still a list and you can add to it.'
      ],
      interval: 3000
    },

    sandbox: {
      title: 'Try it: one result, two results, none',
      suggest: ['Get-ChildItem -Name', '$csv.GetType().Name', '$csv[0]', '$csv.Count', 'ConvertTo-Json -InputObject'],
      missions: [
        { text: 'Save the names of the <code>.log</code> files in <code>$logs</code> with <code>Get-ChildItem -Filter *.log -Name</code>. Then show <code>$logs[0]</code>.', hint: '$logs = Get-ChildItem -Filter *.log -Name; $logs[0]',
          test: (e) => e.ok && isList(e.vars.logs, 'app.log,error.log') && e.out.join() === 'app.log' },
        { text: 'Do the same for <code>.csv</code> files, in <code>$csv</code>. There is only one, so do <b>not</b> wrap it yet. What is <code>$csv[0]</code>?', hint: '$csv = Get-ChildItem -Filter *.csv -Name; $csv[0]',
          test: (e) => e.ok && e.vars.csv === 'report.csv' && e.out.length === 1 && e.out[0] === 'r' },
        { text: 'Fix it. Fill <code>$csv</code> again so that <code>$csv[0]</code> shows the whole file name.', hint: '$csv = @(Get-ChildItem -Filter *.csv -Name); $csv[0]',
          test: (e) => e.ok && isList(e.vars.csv, 'report.csv') && /\$csv\s*\[\s*(0|-1)\s*\]/i.test(e.line) && e.out.join() === 'report.csv' },
        { text: 'Break <code>+=</code> on purpose. Put the <code>.csv</code> name in <code>$list</code> without <code>@( )</code>, then add <code>\'new.csv\'</code> with <code>+=</code> and show <code>$list</code>.', hint: "$list = Get-ChildItem -Filter *.csv -Name; $list += 'new.csv'; $list",
          test: (e) => e.ok && e.vars.list === 'report.csvnew.csv' && e.out.join() === 'report.csvnew.csv' },
        { text: 'Now do it right: <code>$list</code> should hold two separate names, <code>report.csv</code> and <code>new.csv</code>. Show it.', hint: "$list = @(Get-ChildItem -Filter *.csv -Name); $list += 'new.csv'; $list",
          test: (e) => e.ok && isList(e.vars.list, 'report.csv,new.csv') && e.out.length === 2 && e.out.join() === 'report.csv,new.csv' },
        { text: 'There are no <code>.xyz</code> files. Save the search in <code>$none</code> so that <code>$none.GetType().Name</code> still says <code>Object[]</code> (a list) and does not fail.', hint: '$none = @(Get-ChildItem -Filter *.xyz -Name); $none.GetType().Name',
          test: (e) => e.ok && Array.isArray(e.vars.none) && e.vars.none.length === 0 && e.out.join() === 'Object[]' },
        { text: 'Make JSON of <b>one</b> process, <code>notepad</code>, with only its <code>Name</code>. The JSON must be a list, so it starts with <code>[</code>.', hint: 'ConvertTo-Json -InputObject @(Get-Process -Name notepad | Select-Object Name)',
          test: (e) => { if (!e.ok || !e.has('ConvertTo-Json') || e.out.length !== 1) return false; try { const j = JSON.parse(e.out[0]); return Array.isArray(j) && j.length === 1 && Object.keys(j[0]).join() === 'Name' && j[0].Name === 'notepad'; } catch (x) { return false; } } },
        { text: 'Challenge, on one line: <code>function Get-Csv { return @(Get-ChildItem -Filter *.csv -Name) }; (Get-Csv).GetType().Name</code> says <code>String</code>, so the function lost the list. Change <b>the function</b> so that it says <code>Object[]</code>.', hint: 'function Get-Csv { $list = @(Get-ChildItem -Filter *.csv -Name); return ,$list }; (Get-Csv).GetType().Name',
          test: (e) => e.ok && /function\s+Get-Csv\b[^;]*\{[\s\S]*\*?\.csv/i.test(e.line) && !/@\(\s*Get-Csv\b/i.test(e.line) && !/\[(array|object\[\]|string\[\])\]\s*(\$\w+\s*=\s*)?\(?\s*Get-Csv\b/i.test(e.line) && !/\*\.(log|\*)/.test(e.line) && !/\.csv['"]?\s*,/.test(e.line) && /Get-Csv\s*\)?\s*(\.GetType|;)/i.test(e.line) && e.out.join() === 'Object[]' }
      ]
    },

    code: [
      { label: 'Before: works with two', lang: 'ps', src: `$names = Get-ChildItem -Path ./inbox -Filter *.csv -Name

# two files or more: fine
# one file, report.csv: this says "First: r"
"First: $($names[0])"

# one file: this makes the text report.csvextra.csv
$names += 'extra.csv'` },
      { label: 'After: always a list', lang: 'ps', src: `$names = @(Get-ChildItem -Path ./inbox -Filter *.csv -Name)

if ($names.Count -eq 0) { 'Nothing to do'; return }

"First: $($names[0])"      # First: report.csv
$names += 'extra.csv'      # two items` },
      { label: 'JSON keeps its [ ]', lang: 'ps', src: `$one = Get-Process -Id $PID | Select-Object -Property Name

$one | ConvertTo-Json                      # { "Name": ... }

# a list with one item, in 5.1 and in 7
ConvertTo-Json -InputObject @($one)        # [ { "Name": ... } ]

# the same, PowerShell 7 only
$one | ConvertTo-Json -AsArray` },
      { label: 'Functions unroll too', lang: 'ps', src: `function Get-Inbox {
    # the @( ) does not survive the trip out of the function
    return @(Get-ChildItem -Path ./inbox -Filter *.csv)
}

# usual fix: wrap it where you call it
$files = @(Get-Inbox)

# other fix: the comma packs the list in a second list,
# and only that outer one is unrolled
function Get-InboxList {
    $list = @(Get-ChildItem -Path ./inbox -Filter *.csv)
    return ,$list
}
$files = Get-InboxList     # do not add @( ) here` }
    ],

    tips: [
      'Wrap a command in <code>@( )</code> when you need the result as a list: for <code>[0]</code> or for <code>+=</code>. <b>Why</b> you often cannot know if it will find none, one or many, and with <code>@( )</code> the same code works for all three. For JSON, also use <code>ConvertTo-Json -InputObject @($item)</code>: a pipe unrolls the list again.',
      'You do not need <code>@( )</code> if you only loop: <code>foreach ($file in $files)</code> is fine without it. <b>Why</b> <code>foreach</code> runs once for a single thing and not at all for <code>$null</code>.',
      'Do not worry if the result is already a list. <b>Why</b> <code>@( )</code> does not put a list inside another list: <code>@($names)</code> with three names is still three names. The exception is a function that uses <code>return ,$list</code>: there <code>@( )</code> does give you a list inside a list.',
      'To count results, write <code>@(Get-Something).Count</code>. <b>Why</b> a single result usually answers <code>1</code> by itself, but not in every case: one hashtable gives its number of keys, and in Windows PowerShell 5.1 one <code>[pscustomobject]</code> gives nothing at all.',
      'Inside a function, just output the items and let the caller write <code>@(Get-Inbox)</code>. <b>Why</b> that is how most cmdlets work, so your function also behaves normally in a pipeline. Use <code>return ,$list</code> only when the list must stay in one piece.'
    ],

    commands: [
      { cmd: '$names = @(Get-ChildItem -Filter *.csv -Name)', why: 'Gives you a list for zero, one or many files, so <code>$names[0]</code> is a file name and not a letter.' },
      { cmd: '$names.GetType().Name', why: 'Shows what you really have: <code>Object[]</code> is a list, <code>String</code> is one text. If the variable is <code>$null</code>, you get an error.' },
      { cmd: '[array]$names = Get-ChildItem -Filter *.csv -Name', why: 'Also makes a list out of one result. The variable keeps its type, so it still makes a list when you fill it again later in the session or script.' },
      { cmd: 'ConvertTo-Json -InputObject @($item)', why: 'Keeps the <code>[ ]</code> around a single item, so a program that expects a list can read it.' }
    ],

    gotcha: 'Using <code>.Length</code> to count files. With several files you get the number of files. With <b>one</b> file you get the size of that file in bytes, because a file has its own <code>Length</code>. So "7340032 files found" really means one file of 7 MB. Write <code>@(Get-ChildItem -Filter *.zip).Count</code>.',

    quiz: [
      { q: 'A folder has one file, <code>report.csv</code>. You run <code>$n = Get-ChildItem -Name</code>. What is <code>$n[0]</code>?',
        options: ['<code>report.csv</code>', '<code>r</code>', '<code>$null</code>', 'An error'], answer: 1,
        why: 'There was one result, so <code>$n</code> is a plain text, not a list. <code>[0]</code> on a text gives the first letter. With <code>@( )</code> around the command you get <code>report.csv</code>.' },
      { q: 'A search finds nothing. What is in <code>$r</code> after <code>$r = @(Get-ChildItem -Filter *.xyz)</code>?',
        options: ['An empty list', '<code>$null</code>', 'A list with one empty item', 'An empty text'], answer: 0,
        why: '<code>@( )</code> gives you a list with as many items as there were results, and here that is 0. Without <code>@( )</code> the variable would be <code>$null</code>.' },
      { q: 'A function ends with <code>return @($files)</code> and there is one file. What does <code>$x = Get-MyFile</code> put in <code>$x</code>?',
        options: ['A list with one file', 'A list inside a list', 'Only the text of the file name', 'The file itself, without a list'], answer: 3,
        why: 'Output from a function is unrolled as well, so the list around the one file is gone. Write <code>$x = @(Get-MyFile)</code>, or <code>return ,$files</code> in the function if <code>$files</code> is already a list.' }
    ]
  });
})();
