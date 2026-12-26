/* Sizes come from the sandbox's sample processes. Illustrative. */
(function () {
  const MB = 1024 * 1024;
  const P = [['chrome', 412], ['notepad', 18], ['Code', 388], ['pwsh', 98], ['OneDrive', 74]];
  const by = (order) => order.map((n) => P.find((p) => p[0] === n));
  const rows = (list, make, s) => list.map((p) => ({ k: p[0], s: s || '', cells: Object.assign({ Name: p[0] }, make(p)) }));

  // for the missions
  const col = (o, name) => { const k = Object.keys(o || {}).find((x) => x.toLowerCase() === name); return k === undefined ? undefined : o[k]; };
  const names = (o) => Object.keys(o || {}).map((k) => k.toLowerCase()).join();
  const nums = (a) => a.map(Number).sort((x, y) => x - y);
  const ALL_MB = [0, 12, 18, 29, 61, 74, 98, 182, 236, 296, 388, 412];
  const near = (a, b, d) => typeof a === 'number' && Math.abs(a - b) <= d;

  PSG.lesson({
    id: 'pipe-calculated-props',

    lead: 'A calculated property is a column you make yourself. You give it a <b>Name</b> and an <b>Expression</b>, a small piece of code that runs once for every object: <code>@{ Name = \'MB\'; Expression = { $_.WS / 1MB } }</code>.',
    why: 'Commands give you the values they have, not always the values you want to read. <code>Get-Process</code> gives memory in bytes, so you get <code>432013312</code> and must work out in your head that this is 412 MB. With a calculated property the result already has a readable <code>MB</code> column, and you can sort, filter and export it like any other column.',

    visual: {
      steps: [
        { title: 'Select-Object Name, WS', cols: ['Name', 'WS'], hot: 'WS', rows: rows(P, (p) => ({ WS: p[1] * MB })), note: 'WS is memory in bytes',
          caption: 'Five processes with their memory use in <code>WS</code>. The numbers are bytes, so they are hard to read.' },
        { title: 'Select-Object Name, WS, @{ MB... }', cols: ['Name', 'WS', 'MB'], hot: 'MB', rows: rows(P, (p) => ({ WS: p[1] * MB, MB: p[1] }), 'new'), note: 'MB = { $_.WS / 1MB }',
          caption: 'Add a calculated property called <code>MB</code>. For each row, <code>$_</code> is that process, and <code>$_.WS / 1MB</code> is worked out for it.' },
        { title: 'Select-Object Name, @{ MB... }', cols: ['Name', 'MB'], hot: 'MB', rows: rows(P, (p) => ({ MB: p[1] })), note: 'same objects, one readable column',
          caption: 'You do not have to show the old column. Leave <code>WS</code> out of the list and keep only the new one.' },
        { title: '... | Sort-Object MB -Descending', cols: ['Name', 'MB'], hot: 'MB', sort: 'desc', rows: rows(by(['chrome', 'Code', 'pwsh', 'OneDrive', 'notepad']), (p) => ({ MB: p[1] })), note: 'numbers sort by size',
          caption: '<code>MB</code> is now a real property, so the next command can sort on it. The values are numbers, so 412 comes first.' },
        { title: "MB made with '{0:N0}' -f ...", cols: ['Name', 'MB'], hot: 'MB', sort: 'desc', rows: rows(by(['pwsh', 'OneDrive', 'chrome', 'Code', 'notepad']), (p) => ({ MB: String(p[1]) }), 'bad'), note: 'text sorts letter by letter',
          caption: 'The same sort, but here the expression used <code>-f</code>, which makes <b>text</b>. Text is sorted letter by letter, so <code>98</code> comes before <code>412</code>.' },
        { title: 'Expression = { $_.WS / 0 }', cols: ['Name', 'MB'], hot: 'MB', rows: rows(P, () => ({ MB: '' }), 'bad'), note: 'no error message on the screen',
          caption: 'If the code in <code>Expression</code> fails, <code>Select-Object</code> does not tell you. The column is just empty.' }
      ],
      interval: 2900
    },

    sandbox: {
      title: 'Try it: make your own columns',
      suggest: ['Get-Process | Select-Object Name, WS', "@{ Name = 'MB'; Expression = { $_.WS / 1MB } }", '[math]::Round($_.Length / 1KB, 1)', 'Import-Csv report.csv', 'Sort-Object MB -Descending'],
      missions: [
        { text: 'List every process with two columns: <code>Name</code>, and a new column <code>MB</code> that shows <code>WS</code> in megabytes.', hint: "Get-Process | Select-Object Name, @{ Name = 'MB'; Expression = { $_.WS / 1MB } }",
          test: (e) => e.ok && e.out.length === 12 && e.out.every((o) => names(o) === 'name,mb') && nums(e.out.map((o) => col(o, 'mb'))).join() === ALL_MB.join() },
        { text: 'Rename a column. List every service with <code>Service</code> (the value of <code>Name</code>) and <code>Status</code>.', hint: "Get-Service | Select-Object @{ Name = 'Service'; Expression = { $_.Name } }, Status",
          test: (e) => e.ok && e.out.length === 11 && e.out.every((o) => names(o).split(',').sort().join() === 'service,status' && /^(Running|Stopped)$/.test(col(o, 'status'))) && e.out.some((o) => col(o, 'service') === 'Spooler') },
        { text: 'List the files with <code>Name</code> and <code>KB</code>: the <code>Length</code> in kilobytes, rounded to 1 decimal with <code>[math]::Round</code>.', hint: "Get-ChildItem -File | Select-Object Name, @{ Name = 'KB'; Expression = { [math]::Round($_.Length / 1KB, 1) } }",
          test: (e) => e.ok && [['app.log', 47.1], ['backup.zip', 7168], ['data.json', 2.2]].every(([f, v]) => e.out.some((o) => col(o, 'name') === f && col(o, 'kb') === v)) },
        { text: 'Show the 3 processes that use the most memory, with <code>Name</code> and <code>MB</code>, biggest first.', hint: "Get-Process | Select-Object Name, @{ Name = 'MB'; Expression = { $_.WS / 1MB } } | Sort-Object MB -Descending | Select-Object -First 3",
          test: (e) => e.ok && e.out.map((o) => col(o, 'name') + Number(col(o, 'mb'))).join() === 'chrome412,Code388,Spotify296' },
        { text: 'Now make the mistake on purpose. Build <code>MB</code> as text with <code>\'{0:N0}\' -f ($_.WS / 1MB)</code>, then sort all processes on it, biggest first. Who is on top?', hint: "Get-Process | Select-Object Name, @{ Name = 'MB'; Expression = { '{0:N0}' -f ($_.WS / 1MB) } } | Sort-Object MB -Descending",
          test: (e) => e.ok && e.out.length === 12 && e.out.every((o) => typeof col(o, 'mb') === 'string') && col(e.out[0], 'mb') === '98' && col(e.out[3], 'mb') === '412' },
        { text: 'Make an expression that must fail: divide <code>WS</code> by <code>0</code> in a column called <code>Oops</code>. Look for the error message.', hint: "Get-Process | Select-Object Name, @{ Name = 'Oops'; Expression = { $_.WS / 0 } }",
          test: (e) => e.ok && e.out.length > 0 && /\$(_|PSItem)\.WS\s*\/\s*0(?![\d.])/i.test(e.line) && e.out.every((o) => names(o).split(',').includes('oops') && col(o, 'oops') == null) },
        { text: 'Read <code>report.csv</code> and show <code>Item</code> and <code>Total</code>, which is <code>Qty</code> times <code>Price</code>. Values from a CSV are text, so turn them into numbers with <code>[int]</code> and <code>[double]</code>.', hint: "Import-Csv report.csv | Select-Object Item, @{ Name = 'Total'; Expression = { [int]$_.Qty * [double]$_.Price } }",
          test: (e) => e.ok && e.out.length === 5 && [['Paper', 1125], ['Glue', 24.75], ['Rulers', 22.5], ['Staples', 186]].every(([i, v]) => e.out.some((o) => col(o, 'item') === i && near(col(o, 'total'), v, 0.001))) },
        { text: 'Challenge: show the files with <code>Name</code> and <code>Days</code>, how many days ago each one was changed, oldest first. <code>(Get-Date) - $_.LastWriteTime</code> gives a time span, and that has a <code>.Days</code> property.', hint: "Get-ChildItem -File | Select-Object Name, @{ Name = 'Days'; Expression = { ((Get-Date) - $_.LastWriteTime).Days } } | Sort-Object Days -Descending",
          test: (e) => e.ok && e.out.length >= 7 && col(e.out[0], 'name') === 'notes.txt' && near(col(e.out[0], 'days'), 21, 0.5) && col(e.out[1], 'name') === 'backup.zip' && near(col(e.out[1], 'days'), 20, 0.5) && e.out.every((o, n, a) => n === 0 || col(a[n - 1], 'days') >= col(o, 'days')) }
      ]
    },

    code: [
      { label: 'Before: raw bytes', lang: 'ps', src: `# 432013312 bytes: is that a lot?
Get-Process | Select-Object Name, WS

# a loop that prints text: readable, but you cannot sort or export it
foreach ($p in Get-Process) {
    Write-Host "$($p.Name) uses $($p.WS / 1MB) MB"
}` },
      { label: 'After: a new column', lang: 'ps', src: `# write the column once, give it a name, reuse it
$mb = @{ Name = 'MB'; Expression = { [math]::Round($_.WS / 1MB, 1) } }

Get-Process |
    Select-Object Name, $mb |
    Sort-Object MB -Descending |
    Select-Object -First 5` },
      { label: 'Only for the screen', lang: 'ps', src: `# Format-Table knows extra keys: FormatString, Width and Alignment.
# It is the last step, so making things pretty does no harm here.
$mb = @{
    Name         = 'MB'
    Expression   = { $_.WS / 1MB }
    FormatString = 'N1'
    Width        = 10
    Alignment    = 'Right'
}

Get-Process |
    Sort-Object WS -Descending |
    Format-Table Name, $mb` },
      { label: 'Sort and group', lang: 'ps', src: `# no name needed: the code only decides the order or the group
Get-ChildItem -File | Sort-Object { $_.Name.Length }
Get-Process | Group-Object { $_.WS -gt 100MB }

# two sort keys in different directions
Get-Service | Sort-Object @{ Expression = 'Status'; Descending = $true },
                          @{ Expression = 'Name' }` }
    ],

    tips: [
      'Round with <code>[math]::Round($_.WS / 1MB, 1)</code>, not with <code>-f</code> or <code>.ToString(\'N1\')</code>, if anything comes after this step. <b>Why</b> <code>[math]::Round</code> gives a number. The other two give text, and text sorts <code>98</code> above <code>412</code>.',
      'Save the hashtable in a variable: <code>$mb = @{ Name = \'MB\'; Expression = { $_.WS / 1MB } }</code>, then write <code>Select-Object Name, $mb</code>. <b>Why</b> the line stays short, and you can use the same column again in the next command.',
      'After <code>Select-Object</code>, use the <b>new</b> name: <code>Sort-Object MB</code>. <b>Why</b> if you did not select <code>WS</code>, it is gone. Sorting on it gives no error, but the order means nothing.',
      'For <code>Sort-Object</code> and <code>Group-Object</code> you can write just the script block: <code>Sort-Object { $_.Name.Length }</code>. <b>Why</b> these commands do not make a new column, so there is nothing to name.',
      'You will see <code>@{n=\'MB\';e={...}}</code> and <code>Label</code> in other people\'s code. <code>n</code> and <code>e</code> are short for <code>Name</code> and <code>Expression</code>, and <code>Label</code> means the same as <code>Name</code>. <b>Why</b> it helps to read them, but in a script the full words are clearer for the next person.'
    ],

    commands: [
      { cmd: "Get-Process | Select-Object Name, @{ Name = 'MB'; Expression = { [math]::Round($_.WS / 1MB, 1) } }", why: 'Memory in megabytes with one decimal, and still a number you can sort.' },
      { cmd: "Get-Service | Select-Object @{ Name = 'Service'; Expression = 'Name' }, Status", why: 'Only renames a column. When <code>Expression</code> is text, it is read as the name of a property.' },
      { cmd: "Get-Process | Format-Table Name, @{ Name = 'MB'; Expression = { $_.WS / 1MB }; FormatString = 'N1' }", why: 'Shows one decimal on the screen. Good as the last step, because nothing works with the values afterwards.' },
      { cmd: 'Get-ChildItem -File | Sort-Object { $_.Name.Length }', why: 'Sorts by a value that is not a column, here how long the file name is.' }
    ],

    gotcha: 'An error inside <code>Expression</code> is silent. In <code>Select-Object</code> you see no red text, only an empty column, so you may think "there is no data". A typing mistake such as <code>$_.WSS</code> is quiet too: there is no such property, so it counts as nothing. To see the real error, run the same code in <code>ForEach-Object</code>: <code>Get-Process | ForEach-Object { $_.WS / 0 }</code>.',

    quiz: [
      { q: 'What is <code>$_</code> inside <code>Expression = { $_.WS / 1MB }</code>?',
        options: ['The whole list of processes', 'The name of the new column', 'The one object that is being handled right now', 'The last error'], answer: 2,
        why: 'The code runs once for each object, and <code>$_</code> is that object. That is why every row gets its own value.' },
      { q: 'A column was made with <code>\'{0:N1}\' -f ($_.WS / 1MB)</code>. You sort it with the biggest on top, and <code>98.0</code> comes before <code>412.0</code>. Why?',
        options: ['The values are text, so they are compared letter by letter', '<code>Sort-Object</code> cannot sort calculated properties', '<code>-Descending</code> does not work on decimals', 'The division gave the wrong number'], answer: 0,
        why: '<code>-f</code> always returns text. The letter <code>9</code> comes after <code>4</code>, so <code>98.0</code> counts as bigger. Use <code>[math]::Round</code> to keep a number.' },
      { q: 'Your new column is empty in every row and there is no error message. What is a good first check?',
        options: ['Restart PowerShell', 'Add <code>Format-Table</code> at the end', 'Remove the <code>Name</code> key', 'Run the same code in <code>ForEach-Object</code> to see if it fails'], answer: 3,
        why: '<code>Select-Object</code> hides errors from the expression. <code>ForEach-Object</code> shows them. Also check the property name for typing mistakes with <code>Get-Member</code>.' }
    ]
  });
})();
