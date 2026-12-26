/* Fix-it lab cases (#/fix). js/fixit.js draws them; tools/check.js replays every solve, alt and trap.
   {
     id, level: 'b' | 'i' | 'a', title,
     report: 'html',                 // what the person who noticed says. The symptom only, never the cause
     name: 'order-list.ps1', script, // the broken script
     files: { 'stock.csv': '...' },  // sample files the script reads (on top of the built-in C:\demo files)
     look: ['Get-Content .\\stock.csv'],            // optional chips for the terminal
     goals: [{ text: 'html', files?, test: (r) => bool }],
        r = { ok, text, screen }: ok = no error shown, text = what the script put out, screen = everything shown (errors too).
        A goal with files runs the script again with THOSE files instead of the case's. Use one to catch fixes that only fit today's data.
     suspects: [{ text: 'html', right?: true, why: 'html' }],   // exactly one right
     clues: ['html'],                // from a nudge to nearly the answer
     cause, prevent: 'html',         // shown when the case closes. prevent has a <b>Why</b>
     lessons: ['data-csv'],
     solve,                          // one good fix
     alts: [], traps: []             // other fixes that must pass; plausible wrong fixes that must not
   } */
(function () {
  'use strict';
  const has = (r, re) => re.test(r.text);
  /* the words of `want` appear, in this order, and no other word of `all` does */
  const inOrder = (r, all, want) => { const t = r.text, seen = all.filter((w) => t.includes(w)).sort((a, b) => t.indexOf(a) - t.indexOf(b)); return seen.join() === want.join(); };
  const ITEMS = ['Paper', 'Pens', 'Glue', 'Rulers', 'Staples'];
  const STOCK = 'Item,Shelf,Qty\nPaper,A1,250\nPens,B2,100\nGlue,B1,9\nRulers,C1,25\nStaples,A1,60';
  const GOODS = ['Paper', 'Pens', 'Glue', 'Tape'], SHOPS = ['North', 'South', 'East', 'West'], SERVICES = ['Spooler', 'Fax', 'BITS'], PEOPLE = ['Anna', 'Ben', 'Carla'];
  const advice = (r) => r.text.trim().split(/\s*\n\s*/).join('|');
  const mails = (r) => (r.text.match(/\S+@\S+/g) || []).map((x) => x.toLowerCase()).sort();
  /* the items of a JSON list, or null when it is not a list */
  const jsonItems = (r) => { const v = json(r); return Array.isArray(v) ? v.map((x) => x && x.Item).join() : null; };
  const json = (r) => { try { return JSON.parse(r.text); } catch (e) { return null; } };

  PSG.fixit = [
    /* ---------- beginner ---------- */
    {
      id: 'order-list', level: 'b', title: 'The order list skips the item that is running out',
      report: 'Every Monday this script lists the two items we have least of. We are down to 9 bottles of glue, and it tells me to order pens. We have 100 pens!',
      name: 'order-list.ps1', files: { 'stock.csv': STOCK }, look: ['Import-Csv .\\stock.csv', 'Import-Csv .\\stock.csv | Get-Member'],
      script: `$items = Import-Csv -Path .\\stock.csv
$lowest = $items | Sort-Object -Property Qty | Select-Object -First 2

foreach ($item in $lowest) {
    Write-Output "$($item.Item): $($item.Qty) left"
}`,
      goals: [
        { text: 'It lists Glue first, then Rulers, and nothing else.', test: (r) => inOrder(r, ITEMS, ['Glue', 'Rulers']) },
        { text: 'It is also right for the next stock count: Paper, then Rulers.', files: { 'stock.csv': 'Item,Shelf,Qty\nPaper,A1,8\nPens,B2,100\nGlue,B1,30\nRulers,C1,25\nStaples,A1,1000' }, test: (r) => inOrder(r, ITEMS, ['Paper', 'Rulers']) }
      ],
      suspects: [
        { text: 'The numbers in the file are wrong', why: 'Look at the file: Glue has 9 and Pens has 100. The data is fine.' },
        { text: 'The quantities are sorted as text, not as numbers', right: true, why: '<code>Import-Csv</code> gives you every value as text. Text is compared letter by letter, so <code>100</code> comes before <code>25</code>, and <code>9</code> comes last.' },
        { text: 'The list is sorted from high to low', why: 'Nothing in the script asks for that: there is no <code>-Descending</code>. And the highest number, Paper with 250, is not on the list.' }
      ],
      clues: [
        'Run <code>Import-Csv .\\stock.csv | Sort-Object Qty</code>. In what order do the quantities come?',
        'Run <code>Import-Csv .\\stock.csv | Get-Member</code>. What type is <code>Qty</code>?',
        '<code>Sort-Object</code> also takes a script block. In there you can turn the text into a number with <code>[int]</code>.'
      ],
      cause: 'A CSV file has no types, so <code>Import-Csv</code> makes every column text. Sorted as text, the order is 100, 25, 250, 60, 9. The smallest number came last.',
      prevent: 'Convert numbers and dates from a CSV before you sort or compare them. <b>Why</b> PowerShell shows no error for text that looks like a number. You only get a wrong list.',
      lessons: ['data-csv', 'pipe-filter-sort-select'],
      solve: `$items = Import-Csv -Path .\\stock.csv
$lowest = $items | Sort-Object -Property { [int]$_.Qty } | Select-Object -First 2

foreach ($item in $lowest) {
    Write-Output "$($item.Item): $($item.Qty) left"
}`,
      alts: [
        `$items = Import-Csv -Path .\\stock.csv | Select-Object -Property Item, @{ Name = 'Qty'; Expression = { [int]$_.Qty } }
$lowest = $items | Sort-Object -Property Qty | Select-Object -First 2
foreach ($item in $lowest) { "$($item.Item): $($item.Qty) left" }`,
        `$items = Import-Csv -Path .\\stock.csv
foreach ($i in $items) { $i.Qty = [int]$i.Qty }
$lowest = $items | Sort-Object -Property Qty | Select-Object -First 2
foreach ($item in $lowest) { "$($item.Item): $($item.Qty) left" }`
      ],
      traps: [
        `$items = Import-Csv -Path .\\stock.csv
$lowest = $items | Sort-Object -Property Qty -Descending | Select-Object -First 2
foreach ($item in $lowest) { "$($item.Item): $($item.Qty) left" }`,
        `$items = Import-Csv -Path .\\stock.csv
$lowest = $items | Sort-Object -Property { $_.Qty.Length } | Select-Object -First 2
foreach ($item in $lowest) { "$($item.Item): $($item.Qty) left" }`
      ]
    },
    {
      id: 'size-message', level: 'b', title: 'The message shows code instead of values',
      report: 'I want two lines for my daily mail: the name of the log file and its size. What I get looks like a piece of the script.',
      name: 'log-size.ps1', look: ['Get-Item .\\app.log', '(Get-Item .\\app.log).Length'],
      script: `$file = Get-Item -Path .\\app.log

Write-Output 'Log file: $($file.Name)'
Write-Output "Size: $file.Length bytes"`,
      goals: [
        { text: 'The first line is <code>Log file: app.log</code>', test: (r) => has(r, /^Log file: app\.log\s*$/m) },
        { text: 'The second line is <code>Size: 48213 bytes</code>', test: (r) => has(r, /^Size: 48213 bytes\s*$/m) }
      ],
      suspects: [
        { text: '<code>Get-Item</code> did not find the file', why: 'Then you would see a red error. Type <code>Get-Item .\\app.log</code> to check.' },
        { text: '<code>Write-Output</code> cannot print variables', why: 'It prints whatever text you give it. The text is already wrong before it gets there.' },
        { text: 'The quotes do not fill in what the author expected', right: true, why: 'Single quotes fill in nothing. Double quotes fill in <code>$file</code> but stop there, so <code>.Length</code> stays plain text.' }
      ],
      clues: [
        'Both lines have a problem, but not the same one. Compare the quotes.',
        'Single quotes keep the text exactly as you typed it. The first line needs double quotes.',
        'Inside double quotes, a property needs <code>$( )</code> around it. The first line already has that part right.'
      ],
      cause: 'Line one used single quotes, which never fill in a variable. Line two used double quotes, but <code>"$file.Length"</code> means "the file, then the text .Length".',
      prevent: 'Use double quotes when you want values in a text, and write <code>$($file.Length)</code> for a property. <b>Why</b> PowerShell shows no error here, so the wrong text goes out in your mail.',
      lessons: ['lang-quotes', 'data-strings'],
      solve: `$file = Get-Item -Path .\\app.log

Write-Output "Log file: $($file.Name)"
Write-Output "Size: $($file.Length) bytes"`,
      alts: [
        `$file = Get-Item -Path .\\app.log
$name = $file.Name
$size = $file.Length
"Log file: $name"
"Size: $size bytes"`,
        `$file = Get-Item -Path .\\app.log
Write-Output ('Log file: ' + $file.Name)
Write-Output ('Size: {0} bytes' -f $file.Length)`
      ],
      traps: [
        `$file = Get-Item -Path .\\app.log
Write-Output "Log file: $file.Name"
Write-Output "Size: $file.Length bytes"`,
        `$file = Get-Item -Path .\\app.log
Write-Output "Log file: $($file.Name)"
Write-Output "Size: $\{file}.Length bytes"`
      ]
    },
    {
      id: 'all-down', level: 'b', title: 'Every service is reported as down',
      report: 'This script checks three services. It says all of them are down, but printing works fine, so the Spooler must be running.',
      name: 'check-services.ps1', look: ['Get-Service -Name Spooler, Dnscache, Fax'],
      script: `foreach ($name in 'Spooler', 'Dnscache', 'Fax') {
    $status = (Get-Service -Name $name).Status

    if ($status = 'Stopped') {
        Write-Output "$name is down"
    }
    else {
        Write-Output "$name is up"
    }
}`,
      goals: [
        { text: 'Spooler and Dnscache are reported as up.', test: (r) => has(r, /^Spooler is up\s*$/m) && has(r, /^Dnscache is up\s*$/m) && !has(r, /(Spooler|Dnscache) is down/) },
        { text: 'Fax is reported as down.', test: (r) => has(r, /^Fax is down\s*$/m) && !has(r, /Fax is up/) }
      ],
      suspects: [
        { text: 'The <code>if</code> does not compare, it changes <code>$status</code>', right: true, why: 'One <code>=</code> always means "put this value in". The <code>if</code> then looks at the text <code>Stopped</code>, and any text that is not empty counts as true.' },
        { text: '<code>Get-Service</code> returns old information', why: 'Run <code>Get-Service -Name Spooler</code> yourself. It says Running.' },
        { text: 'The <code>else</code> part belongs to the wrong <code>if</code>', why: 'There is only one <code>if</code>, and the brackets are in the right place.' }
      ],
      clues: [
        'Check one service by hand with <code>Get-Service -Name Spooler</code>. So the information is right, and the test is not.',
        'Add a line with <code>$status</code> after the closing bracket of the <code>else</code>. It says Stopped every time. Who changed it?',
        'PowerShell compares with words that start with a dash. "Is equal to" is <code>-eq</code>.'
      ],
      cause: '<code>if ($status = \'Stopped\')</code> stores the word Stopped in <code>$status</code> and then checks whether that word is empty. It never is, so the first branch always ran.',
      prevent: 'Use <code>-eq</code> to compare. <b>Why</b> <code>=</code> inside an <code>if</code> is allowed, so PowerShell does not warn you, and it overwrites your variable too.',
      lessons: ['lang-comparison', 'lang-variables'],
      solve: `foreach ($name in 'Spooler', 'Dnscache', 'Fax') {
    $status = (Get-Service -Name $name).Status

    if ($status -eq 'Stopped') {
        Write-Output "$name is down"
    }
    else {
        Write-Output "$name is up"
    }
}`,
      alts: [
        `foreach ($name in 'Spooler', 'Dnscache', 'Fax') {
    $status = (Get-Service -Name $name).Status
    if ($status -ne 'Running') { "$name is down" } else { "$name is up" }
}`,
        `foreach ($name in 'Spooler', 'Dnscache', 'Fax') {
    if ('Stopped' -eq (Get-Service -Name $name).Status) { "$name is down" } else { "$name is up" }
}`
      ],
      traps: [
        `foreach ($name in 'Spooler', 'Dnscache', 'Fax') {
    $status = (Get-Service -Name $name).Status
    if ($status = 'Running') { "$name is up" } else { "$name is down" }
}`,
        `foreach ($name in 'Spooler', 'Dnscache', 'Fax') {
    $status = (Get-Service -Name $name).Status
    if ($status -ne 'Stopped') { "$name is down" } else { "$name is up" }
}`
      ]
    },
    {
      id: 'empty-shelf', level: 'b', title: 'Shelf A1 is full, but the script finds nothing',
      report: 'I only want the items on shelf A1. I can see paper and staples there with my own eyes. The script says 0 items.',
      name: 'shelf.ps1', files: { 'stock.csv': STOCK }, look: ['Import-Csv .\\stock.csv', 'Import-Csv .\\stock.csv | Format-Table | Get-Member'],
      script: `$rows = Import-Csv -Path .\\stock.csv | Format-Table -Property Item, Shelf, Qty

$found = @($rows | Where-Object Shelf -eq 'A1')
Write-Output "Items on shelf A1: $($found.Count)"
$found`,
      goals: [
        { text: 'It says <code>Items on shelf A1: 2</code>', test: (r) => has(r, /^Items on shelf A1: 2\s*$/m) },
        { text: 'It lists Paper and Staples, and no other item.', test: (r) => inOrder(r, ITEMS, ['Paper', 'Staples']) }
      ],
      suspects: [
        { text: 'The shelf name in the file has a space in it', why: 'Look at the file: it is plain <code>A1</code>.' },
        { text: '<code>Format-Table</code> comes too early', right: true, why: 'It turns the rows into layout for the screen. Those pieces have no <code>Shelf</code> property, so nothing can match.' },
        { text: '<code>@( )</code> empties the list', why: '<code>@( )</code> only makes sure you have a list. It never drops anything.' }
      ],
      clues: [
        'Run <code>Import-Csv .\\stock.csv | Where-Object Shelf -eq \'A1\'</code>. That works. What is different in the script?',
        'Run <code>Import-Csv .\\stock.csv | Format-Table | Get-Member</code>. Are those still your rows?',
        'Do the filtering first. If you want a table, make it in the very last step.'
      ],
      cause: '<code>Format-Table</code> stood in the first line, so <code>$rows</code> held screen layout instead of stock items. The filter looked for a <code>Shelf</code> property that was no longer there.',
      prevent: 'Put <code>Format-*</code> commands last, or leave them out. <b>Why</b> after them you have pieces of layout, not your rows. A filter finds nothing, and an exported file is full of strange codes.',
      lessons: ['pipe-format-right', 'pipe-objects-not-text'],
      solve: `$rows = Import-Csv -Path .\\stock.csv

$found = @($rows | Where-Object Shelf -eq 'A1')
Write-Output "Items on shelf A1: $($found.Count)"
$found | Format-Table -Property Item, Shelf, Qty`,
      alts: [
        `$rows = Import-Csv -Path .\\stock.csv | Select-Object -Property Item, Shelf, Qty
$found = @($rows | Where-Object Shelf -eq 'A1')
Write-Output "Items on shelf A1: $($found.Count)"
$found`,
        `$found = @(Import-Csv -Path .\\stock.csv | Where-Object { $_.Shelf -like 'A1' })
"Items on shelf A1: $($found.Count)"
$found | Select-Object -ExpandProperty Item`
      ],
      traps: [
        `$rows = Import-Csv -Path .\\stock.csv | Format-Table -Property Item, Shelf, Qty
$found = @($rows | Where-Object Shelf -like '*A1*')
Write-Output "Items on shelf A1: $($found.Count)"
$found`,
        `$rows = Import-Csv -Path .\\stock.csv | Format-List -Property Item, Shelf, Qty
$found = @($rows | Where-Object Shelf -eq 'A1')
Write-Output "Items on shelf A1: $($found.Count)"
$found`
      ]
    },
    {
      id: 'empty-order', level: 'b', title: 'The names are on the screen, but the order is empty',
      report: 'The function finds the right items, I can see them scroll by. Then the order line at the end is empty.',
      name: 'order-line.ps1', files: { 'stock.csv': STOCK }, look: ['Import-Csv .\\stock.csv'],
      script: `function Get-LowItem {
    param($Path)
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) {
            Write-Host $row.Item
        }
    }
}

$low = Get-LowItem -Path .\\stock.csv
Write-Output "To order: $($low -join ', ')"`,
      goals: [
        { text: 'The order line is <code>To order: Glue, Rulers</code>', test: (r) => has(r, /^To order: Glue, Rulers\s*$/m) },
        { text: 'The names do not appear a second time on lines of their own.', test: (r) => !/^\s*(Glue|Rulers)\s*$/m.test(r.screen) }
      ],
      suspects: [
        { text: 'The function shows the names instead of returning them', right: true, why: '<code>Write-Host</code> writes to the screen, not to the output. Nothing comes out of the function, so <code>$low</code> stays empty.' },
        { text: '<code>-join</code> needs numbers', why: '<code>-join</code> glues any list together. Try <code>\'a\', \'b\' -join \', \'</code>.' },
        { text: 'A function cannot be stored in a variable', why: '<code>$low = Get-LowItem</code> stores what the function puts out. That is normal and works.' }
      ],
      clues: [
        'What does <code>$low</code> hold? The names on the screen did not come from the last line.',
        'Text for the eyes and output for the next command are two different things in PowerShell.',
        'Swap the command inside the <code>if</code>. <code>Write-Output</code>, or just the value on a line of its own, comes out of the function.'
      ],
      cause: '<code>Write-Host</code> painted the names on the screen. They never became output, so there was nothing to store in <code>$low</code>.',
      prevent: 'Let a function put out its result, and keep <code>Write-Host</code> for messages to a person. <b>Why</b> <code>$x = ...</code>, a pipe or <code>&gt;</code> does not pick up <code>Write-Host</code> text by default, so the caller gets nothing to work with.',
      lessons: ['fn-write-host-output', 'fn-functions'],
      solve: `function Get-LowItem {
    param($Path)
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) {
            Write-Output $row.Item
        }
    }
}

$low = Get-LowItem -Path .\\stock.csv
Write-Output "To order: $($low -join ', ')"`,
      alts: [
        `function Get-LowItem {
    param($Path)
    Import-Csv -Path $Path | Where-Object { [int]$_.Qty -lt 50 } | Select-Object -ExpandProperty Item
}
$low = Get-LowItem -Path .\\stock.csv
Write-Output "To order: $($low -join ', ')"`,
        `function Get-LowItem {
    param($Path)
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) { $row.Item }
    }
}
$low = Get-LowItem -Path .\\stock.csv
Write-Host "To order: $($low -join ', ')"
"To order: $($low -join ', ')"`
      ],
      traps: [
        `function Get-LowItem {
    param($Path)
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) { return $row.Item }
    }
}
$low = Get-LowItem -Path .\\stock.csv
Write-Output "To order: $($low -join ', ')"`,
        `function Get-LowItem {
    param($Path)
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) { $low = $row.Item }
    }
}
$low = Get-LowItem -Path .\\stock.csv
Write-Output "To order: $($low -join ', ')"`
      ]
    },

    {
      id: 'double-order', level: 'b', title: 'Twice 9 is 99',
      report: 'This month we order twice the usual amount. We usually take 9 bottles of glue and 40 pens. The script wants 99 bottles and 4040 pens!',
      name: 'double-order.ps1', files: { 'orders.csv': 'Item,Qty\nGlue,9\nPens,40' }, look: ['Import-Csv .\\orders.csv', '\'9\' * 2'],
      script: `$items = Import-Csv -Path .\\orders.csv

foreach ($item in $items) {
    $double = $item.Qty * 2
    Write-Output "$($item.Item): order $double"
}`,
      goals: [
        { text: 'It says <code>Glue: order 18</code> and <code>Pens: order 80</code>', test: (r) => has(r, /^Glue: order 18\s*$/m) && has(r, /^Pens: order 80\s*$/m) },
        { text: 'It is also right for another order: 250 becomes 500, and 5 becomes 10.', files: { 'orders.csv': 'Item,Qty\nPaper,250\nTape,5' }, test: (r) => has(r, /^Paper: order 500\s*$/m) && has(r, /^Tape: order 10\s*$/m) }
      ],
      suspects: [
        { text: 'The star should be a plus', why: 'With <code>+ 2</code> you would get <code>92</code>: the text 9 with a 2 behind it.' },
        { text: 'The quantity is a text, and a text times 2 is that text twice', right: true, why: '<code>Import-Csv</code> gives you text. PowerShell repeats a text when you multiply it.' },
        { text: 'The file already holds the double amounts', why: 'Look at the file: it says 9 and 40.' }
      ],
      clues: [
        'Type <code>\'9\' * 2</code> in the terminal, and then <code>9 * 2</code>.',
        'Which of the two does the script do? Run <code>Import-Csv .\\orders.csv | Get-Member</code> to see the type of <code>Qty</code>.',
        'Turn the text into a number before you multiply: <code>[int]</code>.'
      ],
      cause: 'The quantity from the CSV file was the text <code>9</code>. A text times 2 is the same text written twice, so 9 became 99.',
      prevent: 'Turn a value from a CSV file into a number before you calculate with it: <code>[int]</code> for whole numbers, <code>[decimal]</code> for prices. <b>Why</b> the left side decides what <code>*</code> and <code>+</code> do. With a text on the left you get more text, without an error.',
      lessons: ['data-csv', 'lang-variables'],
      solve: `$items = Import-Csv -Path .\\orders.csv

foreach ($item in $items) {
    $double = [int]$item.Qty * 2
    Write-Output "$($item.Item): order $double"
}`,
      alts: [
        `foreach ($item in Import-Csv -Path .\\orders.csv) {
    $double = 2 * $item.Qty
    "$($item.Item): order $double"
}`,
        `foreach ($item in Import-Csv -Path .\\orders.csv) {
    [int]$amount = $item.Qty
    "$($item.Item): order $($amount * 2)"
}`,
        `foreach ($item in Import-Csv -Path .\\orders.csv) {
    "$($item.Item): order $([int]$item.Qty + [int]$item.Qty)"
}`
      ],
      traps: [
        `foreach ($item in Import-Csv -Path .\\orders.csv) {
    $double = $item.Qty + $item.Qty
    "$($item.Item): order $double"
}`,
        `foreach ($item in Import-Csv -Path .\\orders.csv) {
    $double = [int]($item.Qty * 2)
    "$($item.Item): order $double"
}`
      ]
    },
    {
      id: 'always-alarm', level: 'b', title: 'The alarm goes off for everything',
      report: 'I want a warning for services that are stopped or paused. I also get one for the Spooler, and that one is running fine.',
      name: 'check-services.ps1', files: { 'services.csv': 'Name,Status\nSpooler,Running\nFax,Stopped\nBITS,Paused' }, look: ['Import-Csv .\\services.csv', '\'Running\' -eq \'Stopped\''],
      script: `foreach ($service in Import-Csv -Path .\\services.csv) {
    if ($service.Status -eq 'Stopped' -or 'Paused') {
        Write-Output "$($service.Name) needs a look"
    }
}`,
      goals: [
        { text: 'It warns about Fax and BITS, and not about Spooler.', test: (r) => inOrder(r, SERVICES, ['Fax', 'BITS']) },
        { text: 'When only Spooler is stopped, it warns about Spooler only.', files: { 'services.csv': 'Name,Status\nSpooler,Stopped\nFax,Running\nBITS,Running' }, test: (r) => inOrder(r, SERVICES, ['Spooler']) }
      ],
      suspects: [
        { text: '<code>\'Paused\'</code> stands alone after <code>-or</code>, and that counts as true', right: true, why: 'PowerShell does not repeat <code>$service.Status -eq</code> for you. It asks "is the text Paused true?", and any text that is not empty is.' },
        { text: '<code>-eq</code> thinks <code>Running</code> and <code>Stopped</code> are the same', why: 'Type <code>\'Running\' -eq \'Stopped\'</code>. It says False.' },
        { text: 'The status in the file is out of date', why: 'Look at the file: Spooler is Running there. The script reads that and still warns.' }
      ],
      clues: [
        'Type <code>\'Running\' -eq \'Stopped\' -or \'Paused\'</code> in the terminal.',
        'Now type <code>$false -or \'Paused\'</code>. The text alone is enough to make it true.',
        'Compare twice, once on each side of <code>-or</code>. Or ask if the status is in a list: <code>-in \'Stopped\', \'Paused\'</code>.'
      ],
      cause: 'The test read as "the status is Stopped, or the text Paused". A text that is not empty counts as true, so the test was true for every service.',
      prevent: 'Write the full comparison on both sides of <code>-or</code>, or use <code>-in</code> with a list. <b>Why</b> PowerShell accepts half a comparison without an error, and an alarm that always goes off is soon ignored.',
      lessons: ['lang-comparison', 'pipe-filter-sort-select'],
      solve: `foreach ($service in Import-Csv -Path .\\services.csv) {
    if ($service.Status -in 'Stopped', 'Paused') {
        Write-Output "$($service.Name) needs a look"
    }
}`,
      alts: [
        `foreach ($service in Import-Csv -Path .\\services.csv) {
    if ($service.Status -eq 'Stopped' -or $service.Status -eq 'Paused') {
        "$($service.Name) needs a look"
    }
}`,
        `$bad = 'Stopped', 'Paused'
Import-Csv -Path .\\services.csv | Where-Object { $bad -contains $_.Status } | ForEach-Object { "$($_.Name) needs a look" }`,
        `foreach ($service in Import-Csv -Path .\\services.csv) {
    if ($service.Status -match '^(Stopped|Paused)$') { "$($service.Name) needs a look" }
}`
      ],
      traps: [
        `foreach ($service in Import-Csv -Path .\\services.csv) {
    if ($service.Status -eq ('Stopped' -or 'Paused')) { "$($service.Name) needs a look" }
}`,
        `foreach ($service in Import-Csv -Path .\\services.csv) {
    if ($service.Status -eq 'Stopped', 'Paused') { "$($service.Name) needs a look" }
}`,
        `foreach ($service in Import-Csv -Path .\\services.csv) {
    if ($service.Status -eq 'Stopped' -and 'Paused') { "$($service.Name) needs a look" }
}`
      ]
    },
    {
      id: 'last-line', level: 'b', title: 'Three things to order, one line in the file',
      report: 'We need glue, pens and tape. The order file only has the tape in it.',
      name: 'write-order.ps1', files: { 'orders.csv': 'Item,Qty\nGlue,9\nPens,40\nTape,5' }, look: ['Import-Csv .\\orders.csv', 'Get-Content .\\to-order.txt'],
      script: `foreach ($row in Import-Csv -Path .\\orders.csv) {
    "$($row.Item): $($row.Qty)" | Set-Content -Path .\\to-order.txt
}

Get-Content -Path .\\to-order.txt`,
      goals: [
        { text: 'The file has all three lines: Glue, Pens, Tape.', test: (r) => inOrder(r, GOODS, ['Glue', 'Pens', 'Tape']) },
        { text: 'If yesterday\'s file is still there with Paper in it, the new file has Glue and Tape, and no Paper.', files: { 'orders.csv': 'Item,Qty\nGlue,9\nTape,5', 'to-order.txt': 'Paper: 3' }, test: (r) => inOrder(r, GOODS, ['Glue', 'Tape']) }
      ],
      suspects: [
        { text: 'The loop stops after one item', why: 'Then you would see Glue, the first one. The file has Tape, the last one.' },
        { text: '<code>Get-Content</code> shows only the last line', why: 'It shows the whole file. The other lines are really not in there.' },
        { text: '<code>Set-Content</code> starts the file again in every round', right: true, why: 'It replaces everything that was in the file. After the last round only the last line is left.' }
      ],
      clues: [
        'Which item is left, the first or the last? What does that tell you about the ones before it?',
        '<code>Set-Content</code> replaces the file. <code>Add-Content</code> adds to it. But then what happens to the lines from yesterday?',
        'Collect all lines first, and write the file once, after the loop. You can put <code>$lines =</code> in front of <code>foreach</code>.'
      ],
      cause: '<code>Set-Content</code> was inside the loop. Every round replaced the whole file, so each item wiped out the one before it.',
      prevent: 'Collect the lines first and write the file once. <b>Why</b> with <code>Set-Content</code> in a loop you keep only the last line, and with <code>Add-Content</code> the old lines pile up every time you run the script.',
      lessons: ['fs-content', 'pipe-foreach-three-ways'],
      solve: `$lines = foreach ($row in Import-Csv -Path .\\orders.csv) {
    "$($row.Item): $($row.Qty)"
}
$lines | Set-Content -Path .\\to-order.txt

Get-Content -Path .\\to-order.txt`,
      alts: [
        `Import-Csv -Path .\\orders.csv |
    ForEach-Object { "$($_.Item): $($_.Qty)" } |
    Set-Content -Path .\\to-order.txt
Get-Content -Path .\\to-order.txt`,
        `Set-Content -Path .\\to-order.txt -Value $null
foreach ($row in Import-Csv -Path .\\orders.csv) {
    "$($row.Item): $($row.Qty)" | Add-Content -Path .\\to-order.txt
}
Get-Content -Path .\\to-order.txt`,
        `$lines = foreach ($row in Import-Csv -Path .\\orders.csv) { "$($row.Item): $($row.Qty)" }
$lines | Out-File -FilePath .\\to-order.txt
Get-Content -Path .\\to-order.txt`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\orders.csv) {
    "$($row.Item): $($row.Qty)" | Add-Content -Path .\\to-order.txt
}
Get-Content -Path .\\to-order.txt`,
        `foreach ($row in Import-Csv -Path .\\orders.csv) {
    "$($row.Item): $($row.Qty)" | Out-File -FilePath .\\to-order.txt
}
Get-Content -Path .\\to-order.txt`
      ]
    },
    {
      id: 'wrong-winners', level: 'b', title: 'The cake goes to the wrong shops',
      report: 'The two shops with the highest sales get a cake. The script picked North and South. East sold far more than both of them together!',
      name: 'best-shops.ps1', files: { 'sales.csv': 'Shop,Sales\nNorth,120\nSouth,80\nEast,950\nWest,400' }, look: ['Import-Csv .\\sales.csv', 'Import-Csv .\\sales.csv | Select-Object -First 2'],
      script: `Import-Csv -Path .\\sales.csv |
    Select-Object -First 2 |
    Sort-Object -Property { [int]$_.Sales } -Descending |
    ForEach-Object { "Cake for $($_.Shop)" }`,
      goals: [
        { text: 'It names East first, then West.', test: (r) => inOrder(r, SHOPS, ['East', 'West']) },
        { text: 'It is also right for the next month: North, then West.', files: { 'sales.csv': 'Shop,Sales\nNorth,700\nSouth,300\nEast,100\nWest,500' }, test: (r) => inOrder(r, SHOPS, ['North', 'West']) }
      ],
      suspects: [
        { text: 'The sales are sorted as text', why: 'The <code>[int]</code> in the script block makes them numbers. The sorting itself is fine.' },
        { text: '<code>-Descending</code> puts the lowest number first', why: 'It puts the highest first, and that is what you want here.' },
        { text: 'The first two are taken before the list is sorted', right: true, why: 'A pipeline works from left to right. The sort only gets North and South, the first two shops in the file.' }
      ],
      clues: [
        'Which two shops come first in the file?',
        'Run only the first two steps: <code>Import-Csv .\\sales.csv | Select-Object -First 2</code>. Is East still in there?',
        'Change the order of the steps: sort first, then take two.'
      ],
      cause: '<code>Select-Object -First 2</code> came before the sort. It kept the first two shops in the file, and East was gone before anybody looked at its sales.',
      prevent: 'Read a pipeline from left to right, and sort before you take the first few. <b>Why</b> every step only sees what the step before it lets through.',
      lessons: ['pipe-filter-sort-select', 'pipe-streaming-vs-blocking'],
      solve: `Import-Csv -Path .\\sales.csv |
    Sort-Object -Property { [int]$_.Sales } -Descending |
    Select-Object -First 2 |
    ForEach-Object { "Cake for $($_.Shop)" }`,
      alts: [
        `$sorted = Import-Csv -Path .\\sales.csv | Sort-Object -Property { [int]$_.Sales } -Descending
foreach ($shop in $sorted[0..1]) { "Cake for $($shop.Shop)" }`,
        `Import-Csv -Path .\\sales.csv |
    Sort-Object -Property { [int]$_.Sales } -Descending -Top 2 |
    ForEach-Object { "Cake for $($_.Shop)" }`
      ],
      traps: [
        `Import-Csv -Path .\\sales.csv |
    Select-Object -Last 2 |
    Sort-Object -Property { [int]$_.Sales } -Descending |
    ForEach-Object { "Cake for $($_.Shop)" }`,
        `Import-Csv -Path .\\sales.csv |
    Sort-Object -Property { [int]$_.Sales } |
    Select-Object -First 2 |
    ForEach-Object { "Cake for $($_.Shop)" }`
      ]
    },
    {
      id: 'no-shelf', level: 'b', title: 'The label forgets the shelf',
      report: 'The labels should say "Paper goes on shelf A1". They say "Paper A1 goes on shelf", and then nothing.',
      name: 'labels.ps1', files: { 'stock.csv': 'Item,Shelf\nPaper,A1\nGlue,B1' }, look: ['Import-Csv .\\stock.csv', '(\'Paper\', \'A1\').Count'],
      script: `function Show-Label {
    param($Item, $Shelf)

    Write-Output "$Item goes on shelf $Shelf"
}

foreach ($row in Import-Csv -Path .\\stock.csv) {
    Show-Label($row.Item, $row.Shelf)
}`,
      goals: [
        { text: 'It says <code>Paper goes on shelf A1</code> and <code>Glue goes on shelf B1</code>', test: (r) => has(r, /^Paper goes on shelf A1\s*$/m) && has(r, /^Glue goes on shelf B1\s*$/m) },
        { text: 'It is also right for other items: <code>Tape goes on shelf C3</code>', files: { 'stock.csv': 'Item,Shelf\nTape,C3' }, test: (r) => has(r, /^Tape goes on shelf C3\s*$/m) }
      ],
      suspects: [
        { text: 'The shelf is missing in the file', why: 'It is there. You can even see it on the label, in the wrong place.' },
        { text: 'The brackets and the comma make one list, and the list goes into <code>$Item</code>', right: true, why: 'In PowerShell a comma makes a list. The function gets one value with two things in it, and nothing for <code>$Shelf</code>.' },
        { text: '<code>param</code> needs a type for each value, like <code>[string]</code>', why: 'Types are allowed, not required. With them you would get the same labels.' }
      ],
      clues: [
        'Where does the shelf show up on the label? So which parameter got it?',
        'How do you call other commands, like <code>Get-Item</code>? Do you use brackets and commas there?',
        'Put a space between the values: <code>Show-Label $row.Item $row.Shelf</code>.'
      ],
      cause: 'Many languages call a function as <code>Name(a, b)</code>. In PowerShell that hands over one list. <code>$Item</code> got both values, and <code>$Shelf</code> stayed empty.',
      prevent: 'Call your own functions like any other command, best with names: <code>Show-Label -Item $a -Shelf $b</code>. <b>Why</b> with brackets and a comma you often get no error, only values in the wrong place.',
      lessons: ['fn-functions', 'fn-param'],
      solve: `function Show-Label {
    param($Item, $Shelf)

    Write-Output "$Item goes on shelf $Shelf"
}

foreach ($row in Import-Csv -Path .\\stock.csv) {
    Show-Label -Item $row.Item -Shelf $row.Shelf
}`,
      alts: [
        `function Show-Label { param($Item, $Shelf) "$Item goes on shelf $Shelf" }
foreach ($row in Import-Csv -Path .\\stock.csv) { Show-Label $row.Item $row.Shelf }`,
        `function Show-Label { param($Item, $Shelf) "$Item goes on shelf $Shelf" }
foreach ($row in Import-Csv -Path .\\stock.csv) {
    $label = @{ Item = $row.Item; Shelf = $row.Shelf }
    Show-Label @label
}`
      ],
      traps: [
        `function Show-Label { param($Item, $Shelf) "$Item goes on shelf $Shelf" }
foreach ($row in Import-Csv -Path .\\stock.csv) { Show-Label $row.Item, $row.Shelf }`,
        `function Show-Label { param([string]$Item, [string]$Shelf) "$Item goes on shelf $Shelf" }
foreach ($row in Import-Csv -Path .\\stock.csv) { Show-Label($row.Item, $row.Shelf) }`
      ]
    },
    {
      id: 'month-47', level: 'b', title: 'There is no month 47',
      report: 'The report was made on 5 December 2026. The script wants to call it sales-2026-47-05.csv.',
      name: 'report-name.ps1', files: { 'made.txt': '2026-12-05 08:47' }, look: ['Get-Content .\\made.txt'],
      script: `$made = [datetime](Get-Content -Path .\\made.txt)
$day = $made.ToString('yyyy-mm-dd')

Write-Output "File name: sales-$day.csv"`,
      goals: [
        { text: 'The name is <code>sales-2026-12-05.csv</code>', test: (r) => has(r, /sales-2026-12-05\.csv\s*$/m) },
        { text: 'A report from 9 March 2026 is called <code>sales-2026-03-09.csv</code>', files: { 'made.txt': '2026-03-09 14:05' }, test: (r) => has(r, /sales-2026-03-09\.csv\s*$/m) }
      ],
      suspects: [
        { text: 'The date in the file is wrong', why: 'It says 2026-12-05 08:47. That is the right day.' },
        { text: '<code>[datetime]</code> mixes up the parts of the date', why: 'It reads year-month-day correctly. Look closer at the 47: where is it in the file?' },
        { text: 'Small <code>mm</code> means minutes', right: true, why: 'The report was made at 08:47. Months are <code>MM</code>, in capitals.' }
      ],
      clues: [
        'Where in <code>made.txt</code> do you see the number 47?',
        'In a date format, capitals matter. One of the letters does not mean what the author thinks.',
        '<code>mm</code> is minutes, <code>MM</code> is the month.'
      ],
      cause: 'In a date format <code>mm</code> means minutes. The report was made at 08:47, so 47 landed where the month should be.',
      prevent: 'Write <code>yyyy-MM-dd</code>, with a capital M for the month. <b>Why</b> between minute 1 and minute 12 the wrong name even looks like a real date, so you may not notice it.',
      lessons: ['data-dates'],
      solve: `$made = [datetime](Get-Content -Path .\\made.txt)
$day = $made.ToString('yyyy-MM-dd')

Write-Output "File name: sales-$day.csv"`,
      alts: [
        `$made = Get-Content -Path .\\made.txt
$day = Get-Date -Date $made -Format 'yyyy-MM-dd'
"File name: sales-$day.csv"`,
        `$made = [datetime](Get-Content -Path .\\made.txt)
'File name: sales-{0:yyyy-MM-dd}.csv' -f $made`,
        `$day = (Get-Content -Path .\\made.txt).Substring(0, 10)
"File name: sales-$day.csv"`
      ],
      traps: [
        `$made = [datetime](Get-Content -Path .\\made.txt)
$day = $made.ToString('yyyy-12-dd')
"File name: sales-$day.csv"`,
        `$made = [datetime](Get-Content -Path .\\made.txt)
$day = $made.ToString('YYYY-MM-DD')
"File name: sales-$day.csv"`
      ]
    },
    {
      id: 'all-empty', level: 'b', title: 'A full file, and every line is empty',
      report: 'The new supplier sent us a stock file. The script finds two rows, but no name and no number: only "is left" twice.',
      name: 'supplier.ps1', files: { 'supplier.csv': 'Item;Qty\nGlue;9\nPens;40' }, look: ['Get-Content .\\supplier.csv', 'Import-Csv .\\supplier.csv | Get-Member'],
      script: `foreach ($row in Import-Csv -Path .\\supplier.csv) {
    Write-Output "$($row.Item) $($row.Qty) is left"
}`,
      goals: [
        { text: 'It says <code>Glue 9 is left</code> and <code>Pens 40 is left</code>', test: (r) => has(r, /^Glue 9 is left\s*$/m) && has(r, /^Pens 40 is left\s*$/m) },
        { text: 'It also works for the next file of this supplier: <code>Tape 5 is left</code>', files: { 'supplier.csv': 'Item;Qty\nTape;5' }, test: (r) => has(r, /^Tape 5 is left\s*$/m) }
      ],
      suspects: [
        { text: 'The columns have other names in this file', why: 'Look at the first line: Item and Qty. The names are the same.' },
        { text: 'The file uses <code>;</code> between the values, not a comma', right: true, why: '<code>Import-Csv</code> looks for commas by default. It found none, so each line became one single column called "Item;Qty".' },
        { text: 'The file is empty', why: 'Then the loop would not run at all. It ran twice, once for each row.' }
      ],
      clues: [
        'Type <code>Get-Content .\\supplier.csv</code>. What is between the values?',
        'Run <code>Import-Csv .\\supplier.csv | Get-Member</code>. How many columns does PowerShell see, and what is the name?',
        '<code>Import-Csv</code> has a parameter for this: <code>-Delimiter</code>.'
      ],
      cause: 'The file has semicolons. <code>Import-Csv</code> looked for commas and made one column called "Item;Qty". There was no column <code>Item</code>, and a missing column gives nothing, without an error.',
      prevent: 'Look at a new file with <code>Get-Content</code> before you import it, and use <code>-Delimiter \';\'</code> when you need it. <b>Why</b> Excel saves CSV files with semicolons in many countries, so you will meet them.',
      lessons: ['data-csv'],
      solve: `foreach ($row in Import-Csv -Path .\\supplier.csv -Delimiter ';') {
    Write-Output "$($row.Item) $($row.Qty) is left"
}`,
      alts: [
        `$rows = Get-Content -Path .\\supplier.csv | ConvertFrom-Csv -Delimiter ';'
foreach ($row in $rows) { "$($row.Item) $($row.Qty) is left" }`,
        `foreach ($line in Get-Content -Path .\\supplier.csv | Select-Object -Skip 1) {
    $item, $qty = $line -split ';'
    "$item $qty is left"
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\supplier.csv -Delimiter ',') {
    "$($row.Item) $($row.Qty) is left"
}`,
        `foreach ($row in Import-Csv -Path .\\supplier.csv) {
    "$($row.'Item;Qty') is left"
}`
      ]
    },
    {
      id: 'same-file', level: 'b', title: 'All shops write to the same file',
      report: 'North and South should each get their own file, with the shop and the year in the name. Both get sales-2026.csv, so one wipes out the other.',
      name: 'file-names.ps1', files: { 'shops.csv': 'Shop,Year\nNorth,2026\nSouth,2026' }, look: ['Import-Csv .\\shops.csv', '$a = \'one\'; "[$a_]"; "[$a-]"'],
      script: `foreach ($row in Import-Csv -Path .\\shops.csv) {
    $shop = $row.Shop
    $year = $row.Year
    Write-Output "sales-$shop_$year.csv"
}`,
      goals: [
        { text: 'The names are <code>sales-North_2026.csv</code> and <code>sales-South_2026.csv</code>', test: (r) => has(r, /^sales-North_2026\.csv\s*$/m) && has(r, /^sales-South_2026\.csv\s*$/m) },
        { text: 'Next year East gets <code>sales-East_2027.csv</code>', files: { 'shops.csv': 'Shop,Year\nEast,2027' }, test: (r) => has(r, /^sales-East_2027\.csv\s*$/m) }
      ],
      suspects: [
        { text: 'The column <code>Shop</code> is empty', why: 'Look at the file: North and South are there.' },
        { text: 'PowerShell reads <code>$shop_</code> as the name of the variable', right: true, why: 'An underscore can be part of a name. There is no variable called <code>$shop_</code>, so nothing is filled in.' },
        { text: 'Only one variable is filled in per text', why: 'There is no such limit. You can put as many as you like in one text.' }
      ],
      clues: [
        'What is missing in the file name? The shop, the underscore, or both?',
        'Type <code>$a = \'one\'; "[$a_]"; "[$a-]"</code>. Why does the second one work?',
        'Show PowerShell where the name ends: <code>$($shop)</code> or <code>$\{shop}</code>.'
      ],
      cause: 'Letters, numbers and the underscore can all be part of a variable name. So <code>"$shop_"</code> asked for a variable called <code>shop_</code>. It does not exist, and that gives an empty text.',
      prevent: 'Write <code>$\{shop}_</code> when a letter, a number or an underscore comes right after a variable. <b>Why</b> by default PowerShell does not complain about a variable that does not exist. <code>Set-StrictMode -Version Latest</code> makes it complain.',
      lessons: ['lang-quotes', 'err-strict-mode'],
      solve: `foreach ($row in Import-Csv -Path .\\shops.csv) {
    $shop = $row.Shop
    $year = $row.Year
    Write-Output "sales-$\{shop}_$year.csv"
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\shops.csv) {
    "sales-$($row.Shop)_$($row.Year).csv"
}`,
        `foreach ($row in Import-Csv -Path .\\shops.csv) {
    'sales-{0}_{1}.csv' -f $row.Shop, $row.Year
}`,
        `foreach ($row in Import-Csv -Path .\\shops.csv) {
    $shop = $row.Shop
    $year = $row.Year
    'sales-' + $shop + '_' + $year + '.csv'
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\shops.csv) {
    $shop = $row.Shop
    $year = $row.Year
    'sales-$shop_$year.csv'
}`,
        `foreach ($row in Import-Csv -Path .\\shops.csv) {
    $shop = $row.Shop
    $year = $row.Year
    "sales-$shop _$year.csv"
}`
      ]
    },
    {
      id: 'never-urgent', level: 'b', title: 'Nothing is ever urgent',
      report: 'Below 100 we order soon. Below 10 we order today. We have 9 bottles of glue, and the script says "order soon".',
      name: 'when-to-order.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,250\nGlue,9\nRulers,25' }, look: ['Import-Csv .\\stock.csv', '9 -lt 100', '9 -lt 10'],
      script: `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty

    if ($qty -lt 100) {
        Write-Output "$($row.Item): order soon"
    }
    elseif ($qty -lt 10) {
        Write-Output "$($row.Item): order today"
    }
    else {
        Write-Output "$($row.Item): fine"
    }
}`,
      goals: [
        { text: 'Paper is fine, Glue is "order today", Rulers is "order soon". One line for each.', test: (r) => advice(r) === 'Paper: fine|Glue: order today|Rulers: order soon' },
        { text: 'It is also right at the edges: 10 is "order soon", 100 is "fine".', files: { 'stock.csv': 'Item,Qty\nPens,10\nTape,100\nPaper,3' }, test: (r) => advice(r) === 'Pens: order soon|Tape: fine|Paper: order today' }
      ],
      suspects: [
        { text: 'The first test also catches the numbers below 10', right: true, why: '9 is below 100 too. PowerShell takes the first test that is true and skips the rest.' },
        { text: '<code>9</code> is compared as text', why: '<code>[int]</code> makes it a number, right at the top of the loop.' },
        { text: 'You can only have one <code>elseif</code>', why: 'You can have as many as you like, and there is only one here.' }
      ],
      clues: [
        'Follow the 9 through the script by hand. Which test is the first to say yes?',
        'Can any number at all reach the line with "order today"?',
        'Put the strictest test first: below 10, then below 100.'
      ],
      cause: 'Every number below 10 is also below 100. The first test caught them all, so the second one never got a turn.',
      prevent: 'Order your tests from strict to loose. <b>Why</b> <code>if</code> and <code>elseif</code> stop at the first test that is true, and nothing warns you about a branch that no value can reach.',
      lessons: ['lang-comparison'],
      solve: `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty

    if ($qty -lt 10) {
        Write-Output "$($row.Item): order today"
    }
    elseif ($qty -lt 100) {
        Write-Output "$($row.Item): order soon"
    }
    else {
        Write-Output "$($row.Item): fine"
    }
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty
    if ($qty -ge 10 -and $qty -lt 100) { "$($row.Item): order soon" }
    elseif ($qty -lt 10) { "$($row.Item): order today" }
    else { "$($row.Item): fine" }
}`,
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $advice = 'fine'
    if ([int]$row.Qty -lt 100) { $advice = 'order soon' }
    if ([int]$row.Qty -lt 10) { $advice = 'order today' }
    "$($row.Item): $advice"
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty
    if ($qty -lt 100) { "$($row.Item): order soon" }
    if ($qty -lt 10) { "$($row.Item): order today" }
    if ($qty -ge 100) { "$($row.Item): fine" }
}`,
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty
    if ($qty -le 10) { "$($row.Item): order today" }
    elseif ($qty -le 100) { "$($row.Item): order soon" }
    else { "$($row.Item): fine" }
}`
      ]
    },
    {
      id: 'old-prices', level: 'b', title: 'The new prices are the old prices',
      report: 'From Monday everything costs 2 euros more. The script runs without a problem, but the prices are still 10, 20 and 30.',
      name: 'new-prices.ps1', files: { 'prices.txt': '10\n20\n30' }, look: ['Get-Content .\\prices.txt', '$n = 1, 2; foreach ($x in $n) { $x = 5 }; $n'],
      script: `$prices = Get-Content -Path .\\prices.txt | ForEach-Object { [int]$_ }

foreach ($price in $prices) {
    $price = $price + 2
}

Write-Output "New prices: $($prices -join ', ')"`,
      goals: [
        { text: 'It says <code>New prices: 12, 22, 32</code>', test: (r) => has(r, /^New prices: 12, 22, 32\s*$/m) },
        { text: 'It is also right for other prices: 5 and 8 become 7 and 10.', files: { 'prices.txt': '5\n8' }, test: (r) => has(r, /^New prices: 7, 10\s*$/m) }
      ],
      suspects: [
        { text: 'The prices are text, so you cannot add to them', why: '<code>[int]</code> in the first line makes them numbers.' },
        { text: 'The loop does not run', why: 'It runs three times. Put <code>Write-Output $price</code> below the sum, and you see 12, 22 and 32.' },
        { text: '<code>$price</code> gets a new value, but the list <code>$prices</code> does not', right: true, why: '<code>$price</code> is a variable of its own. Giving it a new number does not change the number in the list.' }
      ],
      clues: [
        'Put <code>Write-Output $price</code> in the loop, below the sum. Is the sum right?',
        'So the new numbers exist for a moment. Where do they go?',
        'Collect what comes out of the loop: <code>$new = foreach ($price in $prices) { $price + 2 }</code>'
      ],
      cause: 'In every round <code>$price</code> got the right new number, and in the next round it was overwritten. Nothing put it back in the list.',
      prevent: 'Let the loop put out the new values, and store them: <code>$new = foreach (...) { ... }</code>. <b>Why</b> the loop variable is a separate variable. A new value for it is lost when the next round starts.',
      lessons: ['pipe-foreach-three-ways', 'lang-arrays-hashtables'],
      solve: `$prices = Get-Content -Path .\\prices.txt | ForEach-Object { [int]$_ }

$new = foreach ($price in $prices) {
    $price + 2
}

Write-Output "New prices: $($new -join ', ')"`,
      alts: [
        `$prices = Get-Content -Path .\\prices.txt | ForEach-Object { [int]$_ + 2 }
"New prices: $($prices -join ', ')"`,
        `$prices = @(Get-Content -Path .\\prices.txt | ForEach-Object { [int]$_ })
for ($i = 0; $i -lt $prices.Count; $i++) { $prices[$i] = $prices[$i] + 2 }
"New prices: $($prices -join ', ')"`
      ],
      traps: [
        `$prices = Get-Content -Path .\\prices.txt | ForEach-Object { [int]$_ }
foreach ($price in $prices) { $price += 2 }
"New prices: $($prices -join ', ')"`,
        `$prices = Get-Content -Path .\\prices.txt
$new = foreach ($price in $prices) { $price + 2 }
"New prices: $($new -join ', ')"`
      ]
    },
    {
      id: 'no-paper', level: 'b', title: 'We have two kinds of paper, the search finds none',
      report: 'I search for "Paper" and get nothing. We have Paper A4 and Paper A3 on the shelf!',
      name: 'search.ps1', files: { 'stock.csv': 'Item,Qty\nPaper A4,250\nGlue,9\nPaper A3,40' }, look: ['Import-Csv .\\stock.csv', '\'Paper A4\' -like \'Paper\'', '\'Paper A4\' -like \'Paper*\''],
      script: `$word = 'Paper'

foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Item -like $word) {
        Write-Output "Found: $($row.Item)"
    }
}`,
      goals: [
        { text: 'It finds Paper A4 and Paper A3, and not Glue.', test: (r) => inOrder(r, ['Paper A4', 'Paper A3', 'Glue'], ['Paper A4', 'Paper A3']) },
        { text: 'It also finds the word at the end of a name: "Photo Paper". And it does not find Pens.', files: { 'stock.csv': 'Item,Qty\nPens,12\nPhoto Paper,30' }, test: (r) => inOrder(r, ['Pens', 'Photo Paper'], ['Photo Paper']) }
      ],
      suspects: [
        { text: '<code>-like</code> without a star only finds the exact word', right: true, why: 'Without a <code>*</code> the whole name has to be "Paper", from the first letter to the last.' },
        { text: '<code>-like</code> minds capital letters', why: 'It does not. And the P is a capital on both sides here.' },
        { text: 'You cannot use a variable after <code>-like</code>', why: 'You can. The pattern may come from a variable.' }
      ],
      clues: [
        'Type <code>\'Paper A4\' -like \'Paper\'</code> and then <code>\'Paper A4\' -like \'Paper*\'</code>.',
        'The star means "anything, or nothing". Where can there be other text: after the word, before it, or both?',
        'Put a star on both sides: <code>"*$word*"</code>. Use double quotes, or the variable is not filled in.'
      ],
      cause: '<code>-like</code> compares the whole text with the pattern. Without a star the pattern "Paper" only fits an item that is called exactly Paper.',
      prevent: 'Put stars in the pattern where other text may be: <code>-like "*$word*"</code>. <b>Why</b> without a star <code>-like</code> works just like <code>-eq</code> for a normal word, and you get an empty answer without an error.',
      lessons: ['lang-comparison'],
      solve: `$word = 'Paper'

foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Item -like "*$word*") {
        Write-Output "Found: $($row.Item)"
    }
}`,
      alts: [
        `$word = 'Paper'
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Item -match $word) { "Found: $($row.Item)" }
}`,
        `$word = 'Paper'
Import-Csv -Path .\\stock.csv | Where-Object { $_.Item.Contains($word) } | ForEach-Object { "Found: $($_.Item)" }`
      ],
      traps: [
        `$word = 'Paper'
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Item -like "$word*") { "Found: $($row.Item)" }
}`,
        `$word = 'Paper'
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Item -contains $word) { "Found: $($row.Item)" }
}`,
        `$word = 'Paper'
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Item -like '*$word*') { "Found: $($row.Item)" }
}`
      ]
    },
    {
      id: 'glued-names', level: 'b', title: 'Three items became one long word',
      report: 'The list should say that three items are low. It says "1 low: GlueRulersTape".',
      name: 'low-list.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,250\nGlue,9\nRulers,25\nTape,5' }, look: ['Import-Csv .\\stock.csv', '$x = \'\'; $x += \'a\'; $x += \'b\'; $x', '$x = @(); $x += \'a\'; $x += \'b\'; $x'],
      script: `$low = ''

foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -lt 50) {
        $low += $row.Item
    }
}

Write-Output "$($low.Count) low: $($low -join ', ')"`,
      goals: [
        { text: 'It says <code>3 low: Glue, Rulers, Tape</code>', test: (r) => has(r, /^3 low: Glue, Rulers, Tape\s*$/m) },
        { text: 'It also counts right on another day: <code>2 low: Paper, Pens</code>', files: { 'stock.csv': 'Item,Qty\nPaper,20\nPens,30\nGlue,90' }, test: (r) => has(r, /^2 low: Paper, Pens\s*$/m) }
      ],
      suspects: [
        { text: '<code>-join</code> forgets the comma', why: 'It puts a comma between the items of a list. Here it got one single text, so there was nothing to put it between.' },
        { text: '<code>$low</code> starts as a text, so <code>+=</code> sticks the names together', right: true, why: 'The first line makes it an empty text. Text plus text is one longer text, not a list.' },
        { text: '<code>+=</code> does not work inside a loop', why: 'It does. All three names arrived, only not as a list.' }
      ],
      clues: [
        'Type <code>$x = \'\'; $x += \'a\'; $x += \'b\'; $x</code>. What do you get?',
        'What <code>+=</code> does depends on what is already in the variable: a text, a number or a list.',
        'Start with an empty list: <code>$low = @()</code>.'
      ],
      cause: '<code>\'\'</code> is an empty text. From then on <code>+=</code> added text to text, and the three names became one word.',
      prevent: 'Start a list with <code>@()</code>, or let the loop fill it: <code>$low = @(foreach (...) { ... })</code>. <b>Why</b> the first value decides what <code>+=</code> does, and gluing text together gives no error.',
      lessons: ['lang-plus-equals', 'lang-arrays-hashtables'],
      solve: `$low = @()

foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -lt 50) {
        $low += $row.Item
    }
}

Write-Output "$($low.Count) low: $($low -join ', ')"`,
      alts: [
        `$low = @(foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -lt 50) { $row.Item }
})
"$($low.Count) low: $($low -join ', ')"`,
        `$low = [System.Collections.Generic.List[string]]::new()
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -lt 50) { $low.Add($row.Item) }
}
"$($low.Count) low: $($low -join ', ')"`
      ],
      traps: [
        `$low = $null
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -lt 50) { $low += $row.Item }
}
"$($low.Count) low: $($low -join ', ')"`,
        `[array]$low = ''
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -lt 50) { $low += $row.Item }
}
"$($low.Count) low: $($low -join ', ')"`,
        `$low = ''
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -lt 50) { $low += $row.Item + ', ' }
}
"$($low.Count) low: $low"`
      ]
    },
    {
      id: 'tiny-total', level: 'b', title: 'The total is far too low',
      report: 'We sold 12 on Monday, 8 on Tuesday and 5 on Wednesday. The script says that is 5 in total.',
      name: 'week-total.ps1', files: { 'sales.csv': 'Day,Sold\nMonday,12\nTuesday,8\nWednesday,5' }, look: ['Import-Csv .\\sales.csv', '$n = 0; $n += 12; $n += 8; $n'],
      script: `foreach ($row in Import-Csv -Path .\\sales.csv) {
    $total = 0
    $total += [int]$row.Sold
}

Write-Output "Total: $total"`,
      goals: [
        { text: 'It says <code>Total: 25</code>', test: (r) => advice(r) === 'Total: 25' },
        { text: 'It is also right for another week: <code>Total: 111</code>', files: { 'sales.csv': 'Day,Sold\nMonday,100\nTuesday,10\nWednesday,1' }, test: (r) => advice(r) === 'Total: 111' }
      ],
      suspects: [
        { text: 'The loop only reads the last row', why: 'It reads all three. Put <code>Write-Output $row.Day</code> in the loop, and you see every day.' },
        { text: '<code>$total</code> goes back to 0 in every round', right: true, why: 'The line <code>$total = 0</code> is inside the loop. So each day wipes out the days before it.' },
        { text: '<code>+=</code> replaces the old value', why: 'It adds to the old value. Type <code>$n = 0; $n += 12; $n += 8; $n</code> and you get 20.' }
      ],
      clues: [
        'Which number do you get? Look for it in the file.',
        'Put <code>Write-Output $total</code> as the last line inside the loop. How does the total grow?',
        'Which lines should run once, and which ones for every day?'
      ],
      cause: '<code>$total = 0</code> was inside the loop. Every day started again at 0, so only the last day was left.',
      prevent: 'Set a total to 0 above the loop. <b>Why</b> everything between the braces runs again for each row, also the line that is only meant as a start.',
      lessons: ['pipe-foreach-three-ways', 'lang-plus-equals'],
      solve: `$total = 0

foreach ($row in Import-Csv -Path .\\sales.csv) {
    $total += [int]$row.Sold
}

Write-Output "Total: $total"`,
      alts: [
        `$total = (Import-Csv -Path .\\sales.csv | Measure-Object -Property Sold -Sum).Sum
"Total: $total"`,
        `$total = 0
Import-Csv -Path .\\sales.csv | ForEach-Object { $total += [int]$_.Sold }
"Total: $total"`
      ],
      traps: [
        `$total = 0
foreach ($row in Import-Csv -Path .\\sales.csv) { $total = [int]$row.Sold }
"Total: $total"`,
        `$total = ''
foreach ($row in Import-Csv -Path .\\sales.csv) { $total += $row.Sold }
"Total: $total"`,
        `$total = 0
foreach ($row in Import-Csv -Path .\\sales.csv) {
    $total += [int]$row.Sold
    "Total: $total"
}`
      ]
    },
    {
      id: 'spaces-stay', level: 'b', title: 'The spaces do not go away',
      report: 'File names may not have spaces. I see "Anna-Smith" on the screen, and right below it the name of the file: "Anna Smith.txt", with the space still in it.',
      name: 'clean-names.ps1', files: { 'names.txt': 'Anna Smith\nBen Jones' }, look: ['Get-Content .\\names.txt', '$a = \'x y\'; $a.Replace(\' \', \'-\'); $a'],
      script: `foreach ($name in Get-Content -Path .\\names.txt) {
    $name.Replace(' ', '-')
    Write-Output "$name.txt"
}`,
      goals: [
        { text: 'It shows <code>Anna-Smith.txt</code> and <code>Ben-Jones.txt</code>, and nothing else.', test: (r) => advice(r) === 'Anna-Smith.txt|Ben-Jones.txt' },
        { text: 'It also works for a name with two spaces: <code>Carla-de-Vries.txt</code>', files: { 'names.txt': 'Carla de Vries' }, test: (r) => advice(r) === 'Carla-de-Vries.txt' }
      ],
      suspects: [
        { text: '<code>.Replace()</code> cannot replace a space', why: 'It can. The line with "Anna-Smith" on the screen comes from it.' },
        { text: 'The new text is shown, but not stored', right: true, why: '<code>.Replace()</code> gives you a new text and leaves <code>$name</code> as it was. Nobody caught the new one, so it went to the screen.' },
        { text: '<code>"$name.txt"</code> asks for a property called <code>txt</code>', why: 'Inside double quotes only <code>$name</code> is filled in. The <code>.txt</code> stays as it is, and here that is what you want.' }
      ],
      clues: [
        'Type <code>$a = \'x y\'; $a.Replace(\' \', \'-\'); $a</code>. What is in <code>$a</code> at the end?',
        'Where does the line "Anna-Smith" on the screen come from?',
        'Put the result back in the variable: <code>$name = $name.Replace(...)</code>'
      ],
      cause: '<code>.Replace()</code> does not change the text, it gives back a new one. The script did not store it, so it landed on the screen and <code>$name</code> stayed the same.',
      prevent: 'Store what a text method gives back: <code>$name = $name.Replace(...)</code>. <b>Why</b> a text in PowerShell cannot be changed. The same goes for <code>.Trim()</code> and <code>.ToUpper()</code>.',
      lessons: ['data-strings', 'fn-output-trap'],
      solve: `foreach ($name in Get-Content -Path .\\names.txt) {
    $name = $name.Replace(' ', '-')
    Write-Output "$name.txt"
}`,
      alts: [
        `foreach ($name in Get-Content -Path .\\names.txt) {
    "$($name.Replace(' ', '-')).txt"
}`,
        `foreach ($name in Get-Content -Path .\\names.txt) {
    $clean = $name -replace ' ', '-'
    "$clean.txt"
}`,
        `Get-Content -Path .\\names.txt | ForEach-Object { $_.Replace(' ', '-') + '.txt' }`
      ],
      traps: [
        `foreach ($name in Get-Content -Path .\\names.txt) {
    $null = $name.Replace(' ', '-')
    "$name.txt"
}`,
        `foreach ($name in Get-Content -Path .\\names.txt) {
    $name.Replace(' ', '-')
}`,
        `foreach ($name in Get-Content -Path .\\names.txt) {
    $first, $last = $name -split ' '
    "$first-$last.txt"
}`
      ]
    },
    {
      id: 'strange-file', level: 'b', title: 'A strange file, and 250 is not enough',
      report: 'When we have more than 100 of something, that is plenty. We have 250 packs of paper, and the script still says "order". There is also a new file in the folder, and its name is just 100.',
      name: 'enough.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,250\nTape,100\nGlue,9' }, look: ['Import-Csv .\\stock.csv', 'Get-ChildItem', 'Get-Content .\\100'],
      script: `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty

    if ($qty > 100) {
        Write-Output "$($row.Item): plenty"
    }
    else {
        Write-Output "$($row.Item): order"
    }
}`,
      goals: [
        { text: 'Paper is "plenty", Tape and Glue are "order". Exactly 100 is not more than 100.', test: (r) => advice(r) === 'Paper: plenty|Tape: order|Glue: order' },
        { text: 'It is also right for another list: 101 is plenty, 20 is not.', files: { 'stock.csv': 'Item,Qty\nPens,101\nRulers,20' }, test: (r) => advice(r) === 'Pens: plenty|Rulers: order' }
      ],
      suspects: [
        { text: '<code>$qty</code> is a text', why: '<code>[int]</code> makes it a number, one line above the test.' },
        { text: '<code>if</code> and <code>else</code> are the wrong way round', why: 'Then Glue would be "plenty". Here nothing is, not even the 250.' },
        { text: '<code>&gt;</code> writes to a file, it does not compare', right: true, why: 'In PowerShell <code>&gt; 100</code> means "save this in a file called 100". After that there is nothing left to test, and nothing counts as false.' }
      ],
      clues: [
        'Run the script, and then <code>Get-Content .\\100</code>. Where have you seen that number before?',
        'Which line of the script mentions 100? What else can the sign in front of it mean?',
        'PowerShell compares with letters: <code>-gt</code> is "greater than", <code>-lt</code> is "less than".'
      ],
      cause: '<code>&gt;</code> sends output to a file. The quantity went into a file called 100, and the <code>if</code> got nothing to test. That counts as false, every time.',
      prevent: 'Compare with <code>-gt</code>, <code>-lt</code>, <code>-ge</code> and <code>-le</code>. <b>Why</b> <code>&gt;</code> is the sign for "greater than" in many other languages, and here it gives no error. If a file with that name was already there, it is overwritten.',
      lessons: ['lang-comparison'],
      solve: `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty

    if ($qty -gt 100) {
        Write-Output "$($row.Item): plenty"
    }
    else {
        Write-Output "$($row.Item): order"
    }
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -le 100) { "$($row.Item): order" } else { "$($row.Item): plenty" }
}`,
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $advice = if ([int]$row.Qty -gt 100) { 'plenty' } else { 'order' }
    "$($row.Item): $advice"
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Qty -gt 100) { "$($row.Item): plenty" } else { "$($row.Item): order" }
}`,
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty
    if ($qty -ge 100) { "$($row.Item): plenty" } else { "$($row.Item): order" }
}`,
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $qty = [int]$row.Qty
    if ($qty > 100) { "$($row.Item): order" } else { "$($row.Item): plenty" }
}`
      ]
    },
    {
      id: 'ghost-guest', level: 'b', title: 'The list has a guest without a name',
      report: 'Three people are coming. The list has four numbers, and behind the last one there is no name.',
      name: 'guest-list.ps1', files: { 'guests.txt': 'Anna\nBen\nCarla' }, look: ['Get-Content .\\guests.txt', '$a = \'x\', \'y\'; $a.Count; $a[0]; $a[1]; $a[2]'],
      script: `$guests = @(Get-Content -Path .\\guests.txt)

for ($i = 0; $i -le $guests.Count; $i++) {
    Write-Output "$($i + 1). $($guests[$i])"
}`,
      goals: [
        { text: 'It shows <code>1. Anna</code>, <code>2. Ben</code> and <code>3. Carla</code>, and stops there.', test: (r) => advice(r) === '1. Anna|2. Ben|3. Carla' },
        { text: 'With two guests it shows two lines.', files: { 'guests.txt': 'Dora\nEmil' }, test: (r) => advice(r) === '1. Dora|2. Emil' }
      ],
      suspects: [
        { text: 'The file ends with an empty line', why: 'Look at the file: three lines, and no empty one.' },
        { text: 'The loop runs one time too many', right: true, why: '<code>$i</code> runs from 0 to 3. That is four rounds. The places in the list are 0, 1 and 2.' },
        { text: '<code>.Count</code> counts one too many', why: 'Type <code>@(Get-Content .\\guests.txt).Count</code>. It says 3.' }
      ],
      clues: [
        'Type <code>$a = \'x\', \'y\'; $a.Count; $a[0]; $a[1]; $a[2]</code>. What do you get for the last one?',
        'Counting starts at 0. What is the number of the last guest?',
        'The loop has to stop before it reaches <code>.Count</code>. Which operator says "less than"?'
      ],
      cause: 'The places in a list start at 0, so three guests have the places 0, 1 and 2. <code>-le</code> also let 3 through, and on that place there is nothing.',
      prevent: 'Write <code>$i -lt $list.Count</code>, or use <code>foreach</code>, which needs no numbers. <b>Why</b> by default PowerShell gives you nothing for a place that does not exist, and no error.',
      lessons: ['lang-arrays-hashtables', 'pipe-foreach-three-ways'],
      solve: `$guests = @(Get-Content -Path .\\guests.txt)

for ($i = 0; $i -lt $guests.Count; $i++) {
    Write-Output "$($i + 1). $($guests[$i])"
}`,
      alts: [
        `$number = 0
foreach ($guest in Get-Content -Path .\\guests.txt) {
    $number++
    "$number. $guest"
}`,
        `$guests = @(Get-Content -Path .\\guests.txt)
for ($i = 1; $i -le $guests.Count; $i++) {
    "$i. $($guests[$i - 1])"
}`
      ],
      traps: [
        `$guests = @(Get-Content -Path .\\guests.txt)
for ($i = 1; $i -le $guests.Count; $i++) {
    "$i. $($guests[$i])"
}`,
        `$guests = @(Get-Content -Path .\\guests.txt)
for ($i = 0; $i -lt 3; $i++) {
    "$($i + 1). $($guests[$i])"
}`
      ]
    },
    {
      id: 'never-closed', level: 'b', title: 'We are open on Sunday, it says',
      report: 'We are closed on Saturday and Sunday. The script says "open" for every day in the list.',
      name: 'open-days.ps1', files: { 'days.txt': 'Friday\nSaturday\nSunday\nMonday' }, look: ['Get-Content .\\days.txt', '\'Sunday\' -ne \'Saturday\'', '\'Sunday\' -ne \'Sunday\''],
      script: `foreach ($day in Get-Content -Path .\\days.txt) {
    if ($day -ne 'Saturday' -or $day -ne 'Sunday') {
        Write-Output "$($day): open"
    }
    else {
        Write-Output "$($day): closed"
    }
}`,
      goals: [
        { text: 'Friday and Monday are open, Saturday and Sunday are closed.', test: (r) => advice(r) === 'Friday: open|Saturday: closed|Sunday: closed|Monday: open' },
        { text: 'It is also right for other days: Sunday closed, Tuesday open.', files: { 'days.txt': 'Sunday\nTuesday' }, test: (r) => advice(r) === 'Sunday: closed|Tuesday: open' }
      ],
      suspects: [
        { text: '<code>-ne</code> does not work with text', why: 'Type <code>\'Sunday\' -ne \'Sunday\'</code>. It says False, and that is right.' },
        { text: 'Every day is "not Saturday" or "not Sunday"', right: true, why: 'Sunday is not Saturday, so the first half is already true. With <code>-or</code> one half is enough.' },
        { text: 'The names of the days are spelled differently in the file', why: 'Look at the file: Saturday and Sunday, just as in the script.' }
      ],
      clues: [
        'Take Sunday, and answer the two halves of the test one by one.',
        'Which day could make both halves false at the same time?',
        'We are open when it is not Saturday <b>and</b> not Sunday.'
      ],
      cause: 'No day is Saturday and Sunday at once. So at least one half of the test was true every time, and with <code>-or</code> that is enough.',
      prevent: 'Join two "not equal" tests with <code>-and</code>, or write <code>$day -notin \'Saturday\', \'Sunday\'</code>. <b>Why</b> in speech we say "not Saturday or Sunday", but as a test that is true for every day.',
      lessons: ['lang-comparison'],
      solve: `foreach ($day in Get-Content -Path .\\days.txt) {
    if ($day -ne 'Saturday' -and $day -ne 'Sunday') {
        Write-Output "$($day): open"
    }
    else {
        Write-Output "$($day): closed"
    }
}`,
      alts: [
        `foreach ($day in Get-Content -Path .\\days.txt) {
    if ($day -notin 'Saturday', 'Sunday') { "$($day): open" } else { "$($day): closed" }
}`,
        `foreach ($day in Get-Content -Path .\\days.txt) {
    if ($day -eq 'Saturday' -or $day -eq 'Sunday') { "$($day): closed" } else { "$($day): open" }
}`
      ],
      traps: [
        `foreach ($day in Get-Content -Path .\\days.txt) {
    if ($day -eq 'Saturday' -and $day -eq 'Sunday') { "$($day): closed" } else { "$($day): open" }
}`,
        `foreach ($day in Get-Content -Path .\\days.txt) {
    if ($day -ne 'Saturday', 'Sunday') { "$($day): open" } else { "$($day): closed" }
}`
      ]
    },
    {
      id: 'lost-shops', level: 'b', title: 'After the closed shop, the list stops',
      report: 'South was closed, so we skip it. But East and West were open, and they are not in the list either.',
      name: 'shop-list.ps1', files: { 'shops.csv': 'Shop,Open,Sold\nNorth,yes,5\nSouth,no,0\nEast,yes,7\nWest,yes,4' }, look: ['Import-Csv .\\shops.csv', 'foreach ($n in 1, 2, 3) { if ($n -eq 2) { continue }; $n }'],
      script: `foreach ($row in Import-Csv -Path .\\shops.csv) {
    if ($row.Open -eq 'no') {
        break
    }

    Write-Output "$($row.Shop) sold $($row.Sold)"
}`,
      goals: [
        { text: 'It shows North, East and West, and not South.', test: (r) => advice(r) === 'North sold 5|East sold 7|West sold 4' },
        { text: 'When North is closed, it shows South and East.', files: { 'shops.csv': 'Shop,Open,Sold\nNorth,no,0\nSouth,yes,3\nEast,yes,8' }, test: (r) => advice(r) === 'South sold 3|East sold 8' }
      ],
      suspects: [
        { text: '<code>break</code> ends the whole loop', right: true, why: 'It does not skip one shop, it leaves the loop. The shops behind it get no turn.' },
        { text: 'East and West are marked as closed', why: 'Look at the file: both say yes.' },
        { text: 'A 0 in the column Sold stops the loop', why: 'The script does not test that column. It only looks at Open.' }
      ],
      clues: [
        'Which shop is the first one missing, and what is special about it?',
        'There are two words to use inside a loop: one says "stop", the other one "on to the next".',
        'Type <code>foreach ($n in 1, 2, 3) { if ($n -eq 2) { continue }; $n }</code>'
      ],
      cause: '<code>break</code> stops the whole loop. The script met South, left the loop, and never got to East and West.',
      prevent: 'Use <code>continue</code> to skip one item, and <code>break</code> to stop looking. <b>Why</b> the mistake stays hidden as long as the item to skip is the last one in the file.',
      lessons: ['pipe-foreach-three-ways'],
      solve: `foreach ($row in Import-Csv -Path .\\shops.csv) {
    if ($row.Open -eq 'no') {
        continue
    }

    Write-Output "$($row.Shop) sold $($row.Sold)"
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\shops.csv) {
    if ($row.Open -ne 'no') { "$($row.Shop) sold $($row.Sold)" }
}`,
        `Import-Csv -Path .\\shops.csv | Where-Object { $_.Open -eq 'yes' } | ForEach-Object { "$($_.Shop) sold $($_.Sold)" }`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\shops.csv) {
    if ($row.Open -eq 'no') { return }
    "$($row.Shop) sold $($row.Sold)"
}`,
        `foreach ($row in Import-Csv -Path .\\shops.csv) {
    "$($row.Shop) sold $($row.Sold)"
}`
      ]
    },
    {
      id: 'dear-everyone', level: 'b', title: 'Every letter is for everybody',
      report: 'I wanted three letters, each with one name. All three start with "Dear Anna Ben Carla". The cities are right.',
      name: 'letters.ps1', files: { 'people.csv': 'Name,City\nAnna,Oslo\nBen,Rome\nCarla,Paris' }, look: ['Import-Csv .\\people.csv', '(Import-Csv .\\people.csv).Name'],
      script: `$people = Import-Csv -Path .\\people.csv

foreach ($person in $people) {
    Write-Output "Dear $($people.Name), see you in $($person.City)"
}`,
      goals: [
        { text: 'Anna is invited to Oslo, Ben to Rome and Carla to Paris, each in a letter of their own.', test: (r) => advice(r) === 'Dear Anna, see you in Oslo|Dear Ben, see you in Rome|Dear Carla, see you in Paris' },
        { text: 'It also works for another list: Dora in Berlin, Emil in Madrid.', files: { 'people.csv': 'Name,City\nDora,Berlin\nEmil,Madrid' }, test: (r) => advice(r) === 'Dear Dora, see you in Berlin|Dear Emil, see you in Madrid' }
      ],
      suspects: [
        { text: 'All names are in one row of the file', why: 'Look at the file: every person has a row of their own.' },
        { text: 'The text uses <code>$people</code>, the whole list, instead of <code>$person</code>', right: true, why: 'The two names look alike. <code>$people.Name</code> gives the names of all people, in every round.' },
        { text: 'The loop runs only once', why: 'It runs three times: there are three letters, each with its own city.' }
      ],
      clues: [
        'The city is right and the name is wrong. Compare the two parts of the text.',
        'Type <code>(Import-Csv .\\people.csv).Name</code>. How many names do you get?',
        'Inside the loop you want the one person of this round. What is that variable called?'
      ],
      cause: '<code>$people</code> is the whole list and <code>$person</code> is one row. When you ask a list for <code>.Name</code>, PowerShell gives you the name of every row in it.',
      prevent: 'Give the list and the item names that look different, like <code>$guestList</code> and <code>$guest</code>. <b>Why</b> asking a list for a property is allowed, so a mix-up gives no error, only too many values.',
      lessons: ['pipe-foreach-three-ways', 'lang-arrays-hashtables'],
      solve: `$people = Import-Csv -Path .\\people.csv

foreach ($person in $people) {
    Write-Output "Dear $($person.Name), see you in $($person.City)"
}`,
      alts: [
        `Import-Csv -Path .\\people.csv | ForEach-Object { "Dear $($_.Name), see you in $($_.City)" }`,
        `$people = @(Import-Csv -Path .\\people.csv)
for ($i = 0; $i -lt $people.Count; $i++) {
    "Dear $($people[$i].Name), see you in $($people[$i].City)"
}`
      ],
      traps: [
        `$people = Import-Csv -Path .\\people.csv
foreach ($person in $people) { "Dear $($people[0].Name), see you in $($person.City)" }`,
        `$people = Import-Csv -Path .\\people.csv
foreach ($person in $people) { "Dear $person.Name, see you in $($person.City)" }`
      ]
    },
    {
      id: 'order-everything', level: 'b', title: 'We have 250 packs, and it orders more',
      report: 'It should only order what is below 50. It orders everything, also the paper, and we have 250 packs of that.',
      name: 'below-50.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,250\nGlue,9\nTape,60' }, look: ['Import-Csv .\\stock.csv', '$x = [pscustomobject]@{ A = 1 }; $null -eq $x.B', '$null -lt 50'],
      script: `foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Quantity -lt 50) {
        Write-Output "Order $($row.Item)"
    }
}`,
      goals: [
        { text: 'It only orders Glue.', test: (r) => advice(r) === 'Order Glue' },
        { text: 'On another day it orders Pens and Rulers, and not Paper.', files: { 'stock.csv': 'Item,Qty\nPens,12\nPaper,80\nRulers,49' }, test: (r) => advice(r) === 'Order Pens|Order Rulers' }
      ],
      suspects: [
        { text: '<code>-lt</code> means "larger than"', why: 'It means "less than". For larger there is <code>-gt</code>.' },
        { text: 'The file has a space behind the numbers', why: '<code>[int]</code> would not mind. And 250 with a space is still not below 50.' },
        { text: 'There is no column called <code>Quantity</code>', right: true, why: 'The column is called <code>Qty</code>. A column that does not exist gives nothing, and <code>[int]</code> makes a 0 of nothing.' }
      ],
      clues: [
        'Put <code>Write-Output "[$($row.Quantity)]"</code> in the loop. What is between the brackets?',
        'Compare the names in the script with the first line of the file, letter by letter.',
        'The column is called <code>Qty</code>.'
      ],
      cause: 'The script asked for a column that is not in the file. That gives nothing, without an error. As a number it became 0, and 0 is below 50 for every item.',
      prevent: 'Copy the column names from the file, or put <code>Set-StrictMode -Version Latest</code> at the top of the script. <b>Why</b> with strict mode a wrong property name gives an error, and not a quiet 0.',
      lessons: ['err-strict-mode', 'data-csv'],
      solve: `foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Qty -lt 50) {
        Write-Output "Order $($row.Item)"
    }
}`,
      alts: [
        `Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 50 } | ForEach-Object { "Order $($_.Item)" }`,
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    $quantity = [int]$row.Qty
    if ($quantity -lt 50) { "Order $($row.Item)" }
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Quantity -lt 50) { "Order $($row.Item)" }
}`,
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ([int]$row.Quantity -gt 50) { "Order $($row.Item)" }
}`,
        `foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($row.Qty -lt 50) { "Order $($row.Item)" }
}`
      ]
    },
    {
      id: 'high-marks', level: 'b', title: 'An average of 11 out of 10',
      report: 'Marks go from 1 to 10. Anna has an 8 and a 6, so her average is 7. The script says 11.',
      name: 'average.ps1', files: { 'marks.csv': 'Name,First,Second\nAnna,8,6\nBen,5,9' }, look: ['Import-Csv .\\marks.csv', '8 + 6 / 2', '(8 + 6) / 2'],
      script: `foreach ($row in Import-Csv -Path .\\marks.csv) {
    $first = [int]$row.First
    $second = [int]$row.Second

    $average = $first + $second / 2
    Write-Output "$($row.Name): $average"
}`,
      goals: [
        { text: 'Anna and Ben both have a 7.', test: (r) => advice(r) === 'Anna: 7|Ben: 7' },
        { text: 'A 10 and a 4 also make a 7, and two sixes make a 6.', files: { 'marks.csv': 'Name,First,Second\nCarla,10,4\nDora,6,6' }, test: (r) => advice(r) === 'Carla: 7|Dora: 6' }
      ],
      suspects: [
        { text: 'The division is done before the plus', right: true, why: 'Only the second mark is divided by 2: 8 plus 3 is 11. The first mark counts in full.' },
        { text: 'The marks are glued together as text', why: 'Then you would see something like 83. And <code>[int]</code> makes numbers of them.' },
        { text: '<code>/</code> rounds the answer up', why: 'It does not round at all. Type <code>7 / 2</code> and you get 3.5.' }
      ],
      clues: [
        'Do it by hand for Anna: 8 + 6 / 2. How can that become 11?',
        'It is the same rule as at school: divide and multiply first, then plus and minus.',
        'Put brackets around the part that has to be done first.'
      ],
      cause: 'PowerShell divides before it adds. So it took half of the second mark and added the whole first one.',
      prevent: 'Put brackets around the sum: <code>($first + $second) / 2</code>. <b>Why</b> brackets cost nothing and show what you mean, also to the next person who reads it.',
      lessons: ['lang-variables', 'pipe-group-measure'],
      solve: `foreach ($row in Import-Csv -Path .\\marks.csv) {
    $first = [int]$row.First
    $second = [int]$row.Second

    $average = ($first + $second) / 2
    Write-Output "$($row.Name): $average"
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\marks.csv) {
    $average = ([int]$row.First, [int]$row.Second | Measure-Object -Average).Average
    "$($row.Name): $average"
}`,
        `foreach ($row in Import-Csv -Path .\\marks.csv) {
    $sum = [int]$row.First + [int]$row.Second
    "$($row.Name): $($sum / 2)"
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\marks.csv) {
    $average = [int]$row.First / 2 + [int]$row.Second
    "$($row.Name): $average"
}`,
        `foreach ($row in Import-Csv -Path .\\marks.csv) {
    $average = ($row.First + $row.Second) / 2
    "$($row.Name): $average"
}`
      ]
    },
    {
      id: 'lost-zeros', level: 'b', title: 'Part 0042 is now part 42',
      report: 'Our part numbers have four digits, like 0042. On the labels it says 42, and the scanner does not know that number.',
      name: 'labels.ps1', files: { 'parts.csv': 'Code,Item\n0042,Glue\n0107,Tape' }, look: ['Import-Csv .\\parts.csv', '[int]\'0042\''],
      script: `foreach ($row in Import-Csv -Path .\\parts.csv) {
    $code = [int]$row.Code
    Write-Output "$code $($row.Item)"
}`,
      goals: [
        { text: 'It shows <code>0042 Glue</code> and <code>0107 Tape</code>', test: (r) => advice(r) === '0042 Glue|0107 Tape' },
        { text: 'It is also right for 0007 and for 1200.', files: { 'parts.csv': 'Code,Item\n0007,Pens\n1200,Paper' }, test: (r) => advice(r) === '0007 Pens|1200 Paper' }
      ],
      suspects: [
        { text: '<code>Import-Csv</code> takes the zeros off', why: 'It leaves the zeros alone. Run the first command below the terminal: the zeros are still there.' },
        { text: 'As a number, 0042 is just 42', right: true, why: '<code>[int]</code> makes a number of the code. A number has no zeros in front.' },
        { text: 'The zeros are not in the file', why: 'Look at the file: 0042 and 0107.' }
      ],
      clues: [
        'Up to which line of the script are the zeros still there?',
        'Type <code>[int]\'0042\'</code>.',
        'Do you calculate with a part number? If not, it can stay a text.'
      ],
      cause: 'A part number looks like a number, but it is a name made of digits. <code>[int]</code> turned it into a real number, and the zeros in front were lost.',
      prevent: 'Only make a number of something you want to calculate with. Keep codes, phone numbers and postcodes as text. <b>Why</b> once the zeros are gone, the number does not tell you how many there were.',
      lessons: ['data-csv', 'lang-variables'],
      solve: `foreach ($row in Import-Csv -Path .\\parts.csv) {
    $code = $row.Code
    Write-Output "$code $($row.Item)"
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\parts.csv) {
    '{0:D4} {1}' -f [int]$row.Code, $row.Item
}`,
        `foreach ($row in Import-Csv -Path .\\parts.csv) {
    $code = ([int]$row.Code).ToString('0000')
    "$code $($row.Item)"
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\parts.csv) {
    $code = [int]$row.Code
    "00$code $($row.Item)"
}`,
        `foreach ($row in Import-Csv -Path .\\parts.csv) {
    $code = [string][int]$row.Code
    "$code $($row.Item)"
}`
      ]
    },
    {
      id: 'never-sold', level: 'b', title: 'Nothing was sold, it says',
      report: 'Glue and pens were sold today. The script says "not sold" for every item on the shelf.',
      name: 'sold-today.ps1', files: { 'shelf.txt': 'Paper\nGlue\nTape\nPens', 'sold.txt': 'Glue\nPens' }, look: ['Get-Content .\\sold.txt', '\'a\' -contains \'a\', \'b\'', '\'a\', \'b\' -contains \'a\''],
      script: `$sold = Get-Content -Path .\\sold.txt

foreach ($item in Get-Content -Path .\\shelf.txt) {
    if ($item -contains $sold) {
        Write-Output "$($item): sold"
    }
    else {
        Write-Output "$($item): not sold"
    }
}`,
      goals: [
        { text: 'Glue and Pens are "sold", Paper and Tape are "not sold".', test: (r) => advice(r) === 'Paper: not sold|Glue: sold|Tape: not sold|Pens: sold' },
        { text: 'On another day Paper and Tape were sold.', files: { 'shelf.txt': 'Paper\nGlue\nTape', 'sold.txt': 'Tape\nPaper' }, test: (r) => advice(r) === 'Paper: sold|Glue: not sold|Tape: sold' }
      ],
      suspects: [
        { text: 'The list and the item are on the wrong side of <code>-contains</code>', right: true, why: 'Read it out loud: "the item contains the list". It should be: the list contains the item.' },
        { text: '<code>-contains</code> only works with numbers', why: 'It works with text too. Type <code>\'a\', \'b\' -contains \'a\'</code>.' },
        { text: 'The names are spelled differently in the two files', why: 'Look at both files: Glue and Pens are spelled the same.' }
      ],
      clues: [
        'Which one is the box, and which one do you want to find in it?',
        'Type the second and the third command below the terminal: one says False, the other one True.',
        'The list goes on the left of <code>-contains</code>. With <code>-in</code> it goes on the right.'
      ],
      cause: '<code>-contains</code> wants the list on the left. Here the left side was a single name, and the name Glue is not equal to the whole list.',
      prevent: 'Use <code>$item -in $sold</code>: it reads just as you say it. <b>Why</b> the wrong order gives no error, only False.',
      lessons: ['lang-comparison'],
      solve: `$sold = Get-Content -Path .\\sold.txt

foreach ($item in Get-Content -Path .\\shelf.txt) {
    if ($sold -contains $item) {
        Write-Output "$($item): sold"
    }
    else {
        Write-Output "$($item): not sold"
    }
}`,
      alts: [
        `$sold = Get-Content -Path .\\sold.txt
foreach ($item in Get-Content -Path .\\shelf.txt) {
    if ($item -in $sold) { "$($item): sold" } else { "$($item): not sold" }
}`,
        `$sold = Get-Content -Path .\\sold.txt
foreach ($item in Get-Content -Path .\\shelf.txt) {
    if ($sold -eq $item) { "$($item): sold" } else { "$($item): not sold" }
}`
      ],
      traps: [
        `$sold = Get-Content -Path .\\sold.txt
foreach ($item in Get-Content -Path .\\shelf.txt) {
    if ($item -eq $sold) { "$($item): sold" } else { "$($item): not sold" }
}`,
        `$sold = Get-Content -Path .\\sold.txt
foreach ($item in Get-Content -Path .\\shelf.txt) {
    if ($item -contains $sold[0]) { "$($item): sold" } else { "$($item): not sold" }
}`
      ]
    },
    {
      id: 'unknown-label', level: 'b', title: 'The function is right there, and PowerShell does not know it',
      report: 'I get a red error: "The term \'Get-Label\' is not recognized". But I can see the function in my own script!',
      name: 'price-label.ps1', files: { 'item.txt': 'Glue' }, look: ['Get-Content .\\item.txt', 'Get-Command Get-Label'],
      script: `$item = Get-Content -Path .\\item.txt
Get-Label -Name $item

function Get-Label {
    param([string]$Name)
    "*** $Name ***"
}`,
      goals: [
        { text: 'It shows <code>*** Glue ***</code>, and no error.', test: (r) => r.ok && advice(r) === '*** Glue ***' },
        { text: 'It also works for tape: <code>*** Tape ***</code>', files: { 'item.txt': 'Tape' }, test: (r) => r.ok && advice(r) === '*** Tape ***' }
      ],
      suspects: [
        { text: 'The name of the function is spelled differently', why: 'Compare them: <code>Get-Label</code>, two times the same.' },
        { text: 'The function is used before the line that makes it has run', right: true, why: 'A script runs from top to bottom. On line 2 the function does not exist yet. It is only made below that.' },
        { text: 'You cannot make your own functions in a script', why: 'You can, as many as you like.' }
      ],
      clues: [
        'Follow the script line by line, in the order PowerShell runs it. What does it know when it comes to line 2?',
        'Which line makes the function, and which one uses it?',
        'Move the function to the top.'
      ],
      cause: 'PowerShell runs a script from top to bottom, and a function starts to exist at the line where it is written. The call came first.',
      prevent: 'Put your functions at the top of the script and the work below them. <b>Why</b> in some other languages the order does not matter, in PowerShell it does.',
      lessons: ['fn-functions'],
      solve: `function Get-Label {
    param([string]$Name)
    "*** $Name ***"
}

$item = Get-Content -Path .\\item.txt
Get-Label -Name $item`,
      alts: [
        `$item = Get-Content -Path .\\item.txt
function Get-Label {
    param([string]$Name)
    "*** $Name ***"
}
Get-Label -Name $item`,
        `$item = Get-Content -Path .\\item.txt
"*** $item ***"`
      ],
      traps: [
        `$item = Get-Content -Path .\\item.txt
Get-Label $item
function Get-Label {
    param([string]$Name)
    "*** $Name ***"
}`,
        `function Get-Label {
    param([string]$Name)
    "*** $Name ***"
}
$item = Get-Content -Path .\\item.txt
Get-Label -Name item`
      ]
    },
    /* ---------- intermediate ---------- */
    {
      id: 'no-server-list', level: 'i', title: 'The backup plan never starts',
      report: 'If the server list is missing, the script should check SQL01 on its own. The list is missing today. I get a red error and "Checking 0 servers".',
      name: 'check-servers.ps1', look: ['Test-Path .\\servers.txt'],
      script: `try {
    $servers = @(Get-Content -Path .\\servers.txt)
    Write-Output "Checking $($servers.Count) servers"
}
catch {
    Write-Output 'No list found. Checking SQL01 only.'
}`,
      goals: [
        { text: 'Without a list it says <code>No list found. Checking SQL01 only.</code> and nothing else.', test: (r) => r.ok && r.screen.trim() === 'No list found. Checking SQL01 only.' },
        { text: 'With a list of two it says <code>Checking 2 servers</code>', files: { 'servers.txt': 'web01\nweb02' }, test: (r) => r.ok && r.screen.trim() === 'Checking 2 servers' }
      ],
      suspects: [
        { text: 'The <code>catch</code> needs the exact error type', why: 'A plain <code>catch</code> takes every error that reaches it.' },
        { text: 'The error does not stop the command, so <code>catch</code> never sees it', right: true, why: 'A missing file is a non-terminating error. PowerShell shows it and goes on with the next line in the <code>try</code>.' },
        { text: '<code>Get-Content</code> makes an empty file', why: '<code>Get-Content</code> only reads. Check with <code>Test-Path .\\servers.txt</code>.' }
      ],
      clues: [
        'The line after the error ran as well. So did the <code>try</code> block really stop?',
        '<code>catch</code> only reacts to errors that stop. Many cmdlet errors do not, unless you ask for it.',
        'Look at the <code>-ErrorAction</code> parameter of <code>Get-Content</code>.'
      ],
      cause: '<code>Get-Content</code> reported the missing file as a non-terminating error. The <code>try</code> block carried on, counted an empty list and never reached <code>catch</code>.',
      prevent: 'Add <code>-ErrorAction Stop</code> to the cmdlet inside <code>try</code> whose failure matters. <b>Why</b> without it, your backup plan is code that never runs, and you find out on the day you need it.',
      lessons: ['err-try-catch', 'err-terminating'],
      solve: `try {
    $servers = @(Get-Content -Path .\\servers.txt -ErrorAction Stop)
    Write-Output "Checking $($servers.Count) servers"
}
catch {
    Write-Output 'No list found. Checking SQL01 only.'
}`,
      alts: [
        `$ErrorActionPreference = 'Stop'
try {
    $servers = @(Get-Content -Path .\\servers.txt)
    Write-Output "Checking $($servers.Count) servers"
}
catch {
    Write-Output 'No list found. Checking SQL01 only.'
}`,
        `if (Test-Path -Path .\\servers.txt) {
    $servers = @(Get-Content -Path .\\servers.txt)
    Write-Output "Checking $($servers.Count) servers"
}
else {
    Write-Output 'No list found. Checking SQL01 only.'
}`
      ],
      traps: [
        `try {
    $servers = @(Get-Content -Path .\\servers.txt -ErrorAction SilentlyContinue)
    Write-Output "Checking $($servers.Count) servers"
}
catch {
    Write-Output 'No list found. Checking SQL01 only.'
}`,
        `Write-Output 'No list found. Checking SQL01 only.'`
      ]
    },
    {
      id: 'one-letter', level: 'i', title: 'It worked for months, now it orders a "G"',
      report: 'The script tells me what to order first. Today it says "Order first: G". Yesterday, with more items on the list, it was fine.',
      name: 'order-first.ps1', files: { 'stock.csv': STOCK }, look: ['Import-Csv .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }'],
      script: `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }
$names = $low | Select-Object -ExpandProperty Item

Write-Output "Order first: $($names[0])"`,
      goals: [
        { text: 'Today it says <code>Order first: Glue</code>', test: (r) => has(r, /^Order first: Glue\s*$/m) },
        { text: 'With two low items it still names only the first: <code>Order first: Pens</code>', files: { 'stock.csv': 'Item,Shelf,Qty\nPaper,A1,250\nPens,B2,12\nGlue,B1,9\nRulers,C1,25' }, test: (r) => has(r, /^Order first: Pens\s*$/m) }
      ],
      suspects: [
        { text: 'The name in the file is cut off', why: 'Look at the file: it says Glue.' },
        { text: '<code>[0]</code> should be <code>[1]</code>', why: 'Lists start at 0 in PowerShell. With <code>[1]</code> you would get the letter "l".' },
        { text: 'With one item, <code>$names</code> is a text and not a list', right: true, why: 'PowerShell unpacks a list of one into the item itself. <code>[0]</code> of a text is its first letter.' }
      ],
      clues: [
        'How many items are below 20 today? How many were there yesterday?',
        'Type <code>\'Glue\'[0]</code> in the terminal.',
        'Make sure you always have a list: <code>@( )</code> does that, also for one item.'
      ],
      cause: 'Only one item was low today. So <code>$names</code> was the text <code>Glue</code> instead of a list with one name, and <code>[0]</code> took the letter G.',
      prevent: 'Wrap a command in <code>@( )</code> when you want to use <code>[0]</code> on its results. <b>Why</b> with two texts you get the first one, but with a single text you get its first letter.',
      lessons: ['lang-array-unrolling', 'lang-arrays-hashtables'],
      solve: `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }
$names = @($low | Select-Object -ExpandProperty Item)

Write-Output "Order first: $($names[0])"`,
      alts: [
        `$low = @(Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 })
Write-Output "Order first: $($low[0].Item)"`,
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 } | Select-Object -First 1
Write-Output "Order first: $($low.Item)"`,
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }
[array]$names = $low | Select-Object -ExpandProperty Item
Write-Output "Order first: $($names[0])"`
      ],
      traps: [
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }
$names = $low | Select-Object -ExpandProperty Item
Write-Output "Order first: $names"`,
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }
$names = $low | Select-Object -ExpandProperty Item
Write-Output "Order first: $($names[1])"`
      ]
    },
    {
      id: 'extra-numbers', level: 'i', title: 'Where do the 0 and the 1 come from?',
      report: 'Two items are low. The script says there are four, and the first two are called "0" and "1".',
      name: 'low-items.ps1', files: { 'stock.csv': STOCK }, look: ['Import-Csv .\\stock.csv'],
      script: `function Get-LowItem {
    param($Path)
    $list = [System.Collections.ArrayList]::new()
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) {
            $list.Add($row.Item)
        }
    }
    return $list
}

$low = Get-LowItem -Path .\\stock.csv
Write-Output "Low items ($($low.Count)): $($low -join ', ')"`,
      goals: [
        { text: 'It says <code>Low items (2): Glue, Rulers</code>', test: (r) => r.ok && r.screen.trim() === 'Low items (2): Glue, Rulers' },
        { text: 'It counts right when three items are low: Pens, Glue and Rulers.', files: { 'stock.csv': 'Item,Shelf,Qty\nPaper,A1,250\nPens,B2,12\nGlue,B1,9\nRulers,C1,25' }, test: (r) => r.ok && r.screen.trim() === 'Low items (3): Pens, Glue, Rulers' }
      ],
      suspects: [
        { text: 'The CSV file has two extra lines', why: 'Look at the file. The numbers 0 and 1 are not in it.' },
        { text: '<code>.Add()</code> gives back a number, and that number is output too', right: true, why: '<code>ArrayList.Add()</code> returns the position of the new item. In a function, every value that you do not catch comes out.' },
        { text: '<code>return</code> sends the list twice', why: 'Then you would see the names twice. They are there once.' }
      ],
      clues: [
        '0 and 1 are positions in a list. Which line knows about positions?',
        'Type <code>$l = [System.Collections.ArrayList]::new()</code> and then <code>$l.Add(\'Glue\')</code> in the terminal. Something comes back.',
        'Throw that value away: <code>[void]</code>, <code>$null =</code> or <code>| Out-Null</code>.'
      ],
      cause: 'Each <code>$list.Add()</code> put a position number on the output of the function. <code>return</code> added the list after that, but it did not remove what was already out.',
      prevent: 'Catch or discard values you do not need inside a function. <b>Why</b> in PowerShell a value that you do not store or throw away is output, and <code>return</code> does not change that.',
      lessons: ['fn-output-trap', 'auto-collections'],
      solve: `function Get-LowItem {
    param($Path)
    $list = [System.Collections.ArrayList]::new()
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) {
            [void]$list.Add($row.Item)
        }
    }
    return $list
}

$low = Get-LowItem -Path .\\stock.csv
Write-Output "Low items ($($low.Count)): $($low -join ', ')"`,
      alts: [
        `function Get-LowItem {
    param($Path)
    $list = [System.Collections.ArrayList]::new()
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) { $null = $list.Add($row.Item) }
    }
    $list
}
$low = Get-LowItem -Path .\\stock.csv
Write-Output "Low items ($($low.Count)): $($low -join ', ')"`,
        `function Get-LowItem {
    param($Path)
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) { $row.Item }
    }
}
$low = Get-LowItem -Path .\\stock.csv
Write-Output "Low items ($($low.Count)): $($low -join ', ')"`,
        `function Get-LowItem {
    param($Path)
    $list = [System.Collections.Generic.List[string]]::new()
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) { $list.Add($row.Item) }
    }
    return $list
}
$low = Get-LowItem -Path .\\stock.csv
Write-Output "Low items ($($low.Count)): $($low -join ', ')"`
      ],
      traps: [
        `function Get-LowItem {
    param($Path)
    $list = [System.Collections.ArrayList]::new()
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) { $list.Add($row.Item) }
    }
}
$low = Get-LowItem -Path .\\stock.csv
Write-Output "Low items ($($low.Count)): $($low -join ', ')"`,
        `function Get-LowItem {
    param($Path)
    $list = [System.Collections.ArrayList]::new()
    foreach ($row in Import-Csv -Path $Path) {
        if ([int]$row.Qty -lt 50) { $list.Add($row.Item) }
    }
    return $list
}
$low = Get-LowItem -Path .\\stock.csv | Select-Object -Skip 2
Write-Output "Low items ($($low.Count)): $($low -join ', ')"`
      ]
    },
    {
      id: 'lost-day', level: 'i', title: 'A setting gets lost in the copy',
      report: 'I make a copy of our settings for the test server. Only the name should change. But the backup day is no longer a real setting: it says <code>@{day=Fri}</code>.',
      name: 'copy-settings.ps1', look: ['Get-Content .\\data.json'],
      script: `$config = Get-Content -Path .\\data.json -Raw | ConvertFrom-Json
$config.name = 'shop-test'

$config | ConvertTo-Json`,
      goals: [
        { text: 'The name in the copy is <code>shop-test</code>', test: (r) => (json(r) || {}).name === 'shop-test' },
        { text: '<code>schedule</code> still holds <code>"day": "Fri"</code>, like in the original.', test: (r) => json(r).database.backup.schedule.day === 'Fri' },
        { text: 'The other settings are still there.', test: (r) => { const d = json(r).database; return d.server === 'SQL01' && d.backup.keep === 14; } }
      ],
      suspects: [
        { text: 'The original file is damaged', why: 'Run <code>Get-Content .\\data.json</code>. The day is there.' },
        { text: '<code>-Raw</code> loses part of the file', why: '<code>-Raw</code> reads the whole file as one text. That is what you want for JSON.' },
        { text: '<code>ConvertTo-Json</code> stops after a few levels', right: true, why: 'By default it goes 2 levels deep. An object below that becomes one line of text.' }
      ],
      clues: [
        'Did you see the yellow warning? Windows PowerShell 5.1 does not even show that one.',
        'Count the levels in the file: <code>database</code>, then <code>backup</code>, then <code>schedule</code>.',
        '<code>ConvertTo-Json</code> has a <code>-Depth</code> parameter.'
      ],
      cause: '<code>ConvertTo-Json</code> writes 2 levels below the top by default. <code>schedule</code> is on level 3, so it was flattened into the text <code>@{day=Fri}</code>.',
      prevent: 'Give <code>ConvertTo-Json</code> a <code>-Depth</code> that is as deep as your data, or deeper. <b>Why</b> the result is still valid JSON, so the program that reads it may only fail much later.',
      lessons: ['data-json'],
      solve: `$config = Get-Content -Path .\\data.json -Raw | ConvertFrom-Json
$config.name = 'shop-test'

$config | ConvertTo-Json -Depth 10`,
      alts: [
        `$config = Get-Content -Path .\\data.json -Raw | ConvertFrom-Json
$config.name = 'shop-test'
ConvertTo-Json -InputObject $config -Depth 3`,
        `$text = Get-Content -Path .\\data.json -Raw
$text -replace '"name": "shop"', '"name": "shop-test"'`
      ],
      traps: [
        `$config = Get-Content -Path .\\data.json -Raw | ConvertFrom-Json
$config.name = 'shop-test'
$config | ConvertTo-Json -Depth 2`,
        `$config = Get-Content -Path .\\data.json -Raw | ConvertFrom-Json
$config.name = 'shop-test'
$config | ConvertTo-Json -Compress`,
        `Get-Content -Path .\\data.json -Raw`
      ]
    },
    {
      id: 'missing-year', level: 'i', title: 'The year is always empty',
      report: 'I sort our sales files by the year in the name. The script cannot find a year in any of them, and it is right there between the dots.',
      name: 'file-year.ps1', look: ["'sales.2026.csv' -split '.'"],
      script: `foreach ($name in 'sales.2025.csv', 'sales.2026.csv') {
    $parts = $name -split '.'
    $year = $parts[1]
    Write-Output "$name belongs to year [$year]"
}`,
      goals: [
        { text: 'The first line ends with <code>year [2025]</code>', test: (r) => has(r, /^sales\.2025\.csv belongs to year \[2025\]\s*$/m) },
        { text: 'The second line ends with <code>year [2026]</code>', test: (r) => has(r, /^sales\.2026\.csv belongs to year \[2026\]\s*$/m) }
      ],
      suspects: [
        { text: 'The dot means "any character" here', right: true, why: '<code>-split</code> takes a regex. In a regex a dot matches every character, so the name is cut at each letter and only empty pieces are left.' },
        { text: 'The year is in <code>$parts[2]</code>', why: 'With a correct split you get sales, 2025 and csv. The year is number 1, because counting starts at 0.' },
        { text: '<code>-split</code> only works with spaces', why: 'A space is only the default. You can split on anything.' }
      ],
      clues: [
        'Type <code>(\'sales.2026.csv\' -split \'.\').Count</code>. How many pieces did you expect?',
        '<code>-split</code>, <code>-match</code> and <code>-replace</code> all read their pattern as a regex. Some characters have a special meaning there.',
        'Put a backslash in front of the dot.'
      ],
      cause: 'In a regex, <code>.</code> stands for any character. Every letter became a place to cut, and between the cuts there was nothing left.',
      prevent: 'Write <code>-split \'\\.\'</code> for a real dot, or use <code>.Split(\'.\')</code>, which takes plain text. <b>Why</b> the same rule bites with <code>-replace</code>, where a lone dot replaces your whole text.',
      lessons: ['data-strings', 'lang-regex'],
      solve: `foreach ($name in 'sales.2025.csv', 'sales.2026.csv') {
    $parts = $name -split '\\.'
    $year = $parts[1]
    Write-Output "$name belongs to year [$year]"
}`,
      alts: [
        `foreach ($name in 'sales.2025.csv', 'sales.2026.csv') {
    $year = $name.Split('.')[1]
    Write-Output "$name belongs to year [$year]"
}`,
        `foreach ($name in 'sales.2025.csv', 'sales.2026.csv') {
    $parts = $name -split [regex]::Escape('.')
    Write-Output "$name belongs to year [$($parts[1])]"
}`,
        `foreach ($name in 'sales.2025.csv', 'sales.2026.csv') {
    if ($name -match '\\d{4}') { $year = $Matches[0] }
    Write-Output "$name belongs to year [$year]"
}`
      ],
      traps: [
        `foreach ($name in 'sales.2025.csv', 'sales.2026.csv') {
    $parts = $name -split '.'
    $year = $parts[2]
    Write-Output "$name belongs to year [$year]"
}`,
        `foreach ($name in 'sales.2025.csv', 'sales.2026.csv') {
    $parts = $name -split ','
    $year = $parts[1]
    Write-Output "$name belongs to year [$year]"
}`
      ]
    },
    {
      id: 'no-errors', level: 'i', title: 'The log has an error, the script says 0',
      report: 'The database was down this morning, and it is in the log. This script is supposed to find such lines. It says "Errors found: 0".',
      name: 'find-errors.ps1', look: ['Get-Content .\\app.log'],
      script: `$found = 0
foreach ($line in Get-Content -Path .\\app.log) {
    if ($line -contains 'ERROR') {
        Write-Output $line
        $found++
    }
}
Write-Output "Errors found: $found"`,
      goals: [
        { text: 'It shows the line about the database.', test: (r) => has(r, /ERROR Database is not answering/) && !has(r, /INFO/) },
        { text: 'It says <code>Errors found: 1</code>', test: (r) => has(r, /^Errors found: 1\s*$/m) },
        { text: 'It counts right in a log with two errors.', files: { 'app.log': '08:00 INFO  Started\n08:05 ERROR Disk almost full\n08:07 INFO  Trying again\n08:09 ERROR Disk full' }, test: (r) => has(r, /^Errors found: 2\s*$/m) }
      ],
      suspects: [
        { text: 'The comparison is case-sensitive', why: 'PowerShell operators ignore upper and lower case by default. And the log says ERROR in capitals anyway.' },
        { text: '<code>-contains</code> does not look inside a text', right: true, why: 'It asks "does this list have an item that is exactly ERROR?". The line is one item, and it holds more than that word.' },
        { text: '<code>Get-Content</code> reads the file as one text', why: 'Without <code>-Raw</code> you get one text per line, and that is what the loop needs.' }
      ],
      clues: [
        'Type <code>\'08:00 ERROR Disk full\' -contains \'ERROR\'</code> in the terminal.',
        '<code>-contains</code> is for lists: <code>\'a\', \'b\' -contains \'b\'</code>. You need an operator that looks at a part of a text.',
        'Two operators can do it: <code>-match</code>, or <code>-like</code> with stars.'
      ],
      cause: '<code>-contains</code> checks whether a list has a certain item. A log line is one item, and it is never exactly the word ERROR.',
      prevent: 'Use <code>-match</code> or <code>-like \'*word*\'</code> for a part of a text, and <code>-contains</code> for lists. <b>Why</b> the wrong one gives False and no error, so "0 errors" looks like good news.',
      lessons: ['lang-comparison', 'fs-content'],
      solve: `$found = 0
foreach ($line in Get-Content -Path .\\app.log) {
    if ($line -match 'ERROR') {
        Write-Output $line
        $found++
    }
}
Write-Output "Errors found: $found"`,
      alts: [
        `$found = 0
foreach ($line in Get-Content -Path .\\app.log) {
    if ($line -like '*ERROR*') { $line; $found++ }
}
Write-Output "Errors found: $found"`,
        `$found = 0
foreach ($line in Get-Content -Path .\\app.log) {
    if ($line.Contains('ERROR')) { $line; $found++ }
}
Write-Output "Errors found: $found"`,
        `$lines = @(Get-Content -Path .\\app.log | Where-Object { $_ -match 'ERROR' })
$lines
Write-Output "Errors found: $($lines.Count)"`
      ],
      traps: [
        `$found = 0
foreach ($line in Get-Content -Path .\\app.log) {
    if ($line -eq 'ERROR') { $line; $found++ }
}
Write-Output "Errors found: $found"`,
        `$found = 0
foreach ($line in Get-Content -Path .\\app.log) {
    if ($line -like 'ERROR') { $line; $found++ }
}
Write-Output "Errors found: $found"`,
        `$found = 0
foreach ($line in Get-Content -Path .\\app.log) {
    if ($line -notcontains 'ERROR') { $line; $found++ }
}
Write-Output "Errors found: $found"`
      ]
    },
    {
      id: 'stuck-counter', level: 'i', title: 'The counter stays at 0',
      report: 'The function adds one for every low item. I checked the numbers by hand: two items are below 50. At the end the counter is still 0.',
      name: 'count-low.ps1', files: { 'stock.csv': STOCK }, look: ['Import-Csv .\\stock.csv'],
      script: `$low = 0

function Add-LowItem {
    param($Row)
    if ([int]$Row.Qty -lt 50) {
        $low++
    }
}

foreach ($row in Import-Csv -Path .\\stock.csv) {
    Add-LowItem -Row $row
}
Write-Output "Low items: $low"`,
      goals: [
        { text: 'It says <code>Low items: 2</code>', test: (r) => has(r, /^Low items: 2\s*$/m) },
        { text: 'It says 3 for another file, where three items are low.', files: { 'stock.csv': 'Item,Shelf,Qty\nPaper,A1,250\nPens,B2,12\nGlue,B1,9\nRulers,C1,25' }, test: (r) => has(r, /^Low items: 3\s*$/m) }
      ],
      suspects: [
        { text: 'The function counts in its own copy of <code>$low</code>', right: true, why: 'Setting a variable inside a function makes a new one there. It disappears when the function ends.' },
        { text: '<code>$low++</code> does not work on a 0', why: 'It does. Try <code>$n = 0; $n++; $n</code> in the terminal.' },
        { text: 'The quantities are text, so <code>-lt</code> is wrong', why: 'The script already has <code>[int]</code> in front, so they are compared as numbers.' }
      ],
      clues: [
        'Put a line with <code>$low</code> right after <code>$low++</code>, inside the function. It says 1 every time, and never 2.',
        'A function can read the variables of the script, but when it writes one, it gets its own.',
        'Either say which one you mean, <code>$script:low</code>, or let the function put out a value and count outside.'
      ],
      cause: '<code>$low++</code> read the 0 of the script, added 1 and stored the result in a new <code>$low</code> that belongs to the function. The one in the script never changed.',
      prevent: 'Let functions put out results, and count or store them outside. <b>Why</b> a function that changes variables of the script is hard to test, and it can break when you move it into a module.',
      lessons: ['fn-scope', 'fn-functions'],
      solve: `function Test-LowItem {
    param($Row)
    [int]$Row.Qty -lt 50
}

$low = 0
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if (Test-LowItem -Row $row) {
        $low++
    }
}
Write-Output "Low items: $low"`,
      alts: [
        `$low = 0
function Add-LowItem {
    param($Row)
    if ([int]$Row.Qty -lt 50) { $script:low++ }
}
foreach ($row in Import-Csv -Path .\\stock.csv) { Add-LowItem -Row $row }
Write-Output "Low items: $low"`,
        `$low = @(Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 50 }).Count
Write-Output "Low items: $low"`
      ],
      traps: [
        `$low = 0
function Add-LowItem {
    param($Row)
    if ([int]$Row.Qty -lt 50) { $global:low++ }
}
foreach ($row in Import-Csv -Path .\\stock.csv) { Add-LowItem -Row $row }
Write-Output "Low items: $low"`,
        `$low = 0
function Add-LowItem {
    param($Row)
    if ([int]$Row.Qty -lt 50) { $low = $low + 1 }
}
foreach ($row in Import-Csv -Path .\\stock.csv) { Add-LowItem -Row $row }
Write-Output "Low items: $low"`
      ]
    },

    {
      id: 'false-is-true', level: 'i', title: 'Ben left, but he still gets the mail',
      report: 'Ben left the company in June. He still gets our newsletter, and the user file says he is not active.',
      name: 'newsletter.ps1', files: { 'users.csv': 'Name,Active\nAnna,True\nBen,False\nCarla,True' }, look: ['Import-Csv .\\users.csv', '[bool]\'False\''],
      script: `$users = Import-Csv -Path .\\users.csv
$active = $users | Where-Object { $_.Active }

foreach ($user in $active) {
    Write-Output "Mail to $($user.Name)"
}`,
      goals: [
        { text: 'Anna and Carla get mail, Ben does not.', test: (r) => inOrder(r, PEOPLE, ['Anna', 'Carla']) },
        { text: 'When only Ben is active, only Ben gets mail.', files: { 'users.csv': 'Name,Active\nAnna,False\nBen,True\nCarla,False' }, test: (r) => inOrder(r, PEOPLE, ['Ben']) }
      ],
      suspects: [
        { text: 'The file still says that Ben is active', why: 'Look at the file: Ben has False.' },
        { text: 'The text <code>False</code> counts as true', right: true, why: 'From a CSV file you get the text False, not the value <code>$false</code>. Any text that is not empty counts as true.' },
        { text: '<code>Where-Object</code> cannot work without a comparison', why: 'It can. It keeps everything for which the script block gives something that counts as true.' }
      ],
      clues: [
        'Type <code>[bool]\'False\'</code> in the terminal. Surprised?',
        'Run <code>Import-Csv .\\users.csv | Get-Member</code>. Is <code>Active</code> a yes/no value or a text?',
        'Compare the text with a text: <code>-eq \'True\'</code>.'
      ],
      cause: 'The value in <code>Active</code> was the five letters of the word False. PowerShell only asks if a text is empty, and it was not, so Ben passed the filter.',
      prevent: 'Compare yes/no columns from a file with the text you expect, like <code>-eq \'True\'</code>. <b>Why</b> <code>[bool]</code> does not help here: it turns the text False into true as well.',
      lessons: ['data-csv', 'lang-comparison'],
      solve: `$users = Import-Csv -Path .\\users.csv
$active = $users | Where-Object { $_.Active -eq 'True' }

foreach ($user in $active) {
    Write-Output "Mail to $($user.Name)"
}`,
      alts: [
        `$active = Import-Csv -Path .\\users.csv | Where-Object { [bool]::Parse($_.Active) }
foreach ($user in $active) { "Mail to $($user.Name)" }`,
        `$active = Import-Csv -Path .\\users.csv | Where-Object Active -ne 'False'
foreach ($user in $active) { "Mail to $($user.Name)" }`,
        `foreach ($user in Import-Csv -Path .\\users.csv) {
    if ([System.Convert]::ToBoolean($user.Active)) { "Mail to $($user.Name)" }
}`
      ],
      traps: [
        `$active = Import-Csv -Path .\\users.csv | Where-Object { [bool]$_.Active }
foreach ($user in $active) { "Mail to $($user.Name)" }`,
        `$active = Import-Csv -Path .\\users.csv | Where-Object { $null -ne $_.Active }
foreach ($user in $active) { "Mail to $($user.Name)" }`,
        `$active = Import-Csv -Path .\\users.csv | Where-Object { $true -eq $_.Active }
foreach ($user in $active) { "Mail to $($user.Name)" }`
      ]
    },
    {
      id: 'short-names', level: 'i', title: 'The catalog became a "cata"',
      report: 'The script takes ".log" off the file names. For app.log that works. But catalog.log turns into "cata", and blog.log is only a "b".',
      name: 'log-names.ps1', files: { 'names.txt': 'app.log\ncatalog.log\nblog.log' }, look: ['Get-Content .\\names.txt', '\'catalog.log\'.TrimEnd(\'.log\')'],
      script: `foreach ($file in Get-Content -Path .\\names.txt) {
    $name = $file.TrimEnd('.log')
    Write-Output "Log of $name"
}`,
      goals: [
        { text: 'The names are app, catalog and blog.', test: (r) => ['app', 'catalog', 'blog'].every((n) => has(r, new RegExp('^Log of ' + n + '\\s*$', 'm'))) },
        { text: 'It also works for dialog.log and tool.log.', files: { 'names.txt': 'dialog.log\ntool.log' }, test: (r) => ['dialog', 'tool'].every((n) => has(r, new RegExp('^Log of ' + n + '\\s*$', 'm'))) }
      ],
      suspects: [
        { text: '<code>.TrimEnd()</code> removes letters, not a word', right: true, why: 'It takes away every <code>.</code>, <code>l</code>, <code>o</code> and <code>g</code> at the end, until it meets another letter.' },
        { text: '<code>.TrimEnd()</code> cuts the name at a fixed length', why: 'Then <code>blog</code> would keep more than one letter, because <code>cata</code> has four. Look at which letters are gone.' },
        { text: 'The names in the file are not complete', why: 'Look at the file: catalog.log and blog.log are there in full.' }
      ],
      clues: [
        'Which letters disappeared from the end of "catalog"? Compare them with the letters in <code>.log</code>.',
        'The text you give to <code>.TrimEnd()</code> is a set of letters. The order does not matter.',
        '<code>-replace</code> can remove an ending: <code>\'\\.log$\'</code> means "a dot, then log, at the end".'
      ],
      cause: '<code>.TrimEnd(\'.log\')</code> means "remove any of these four characters from the end". After <code>.log</code> it went on with the g, o and l of catalog, and stopped at the a.',
      prevent: 'Use <code>-replace \'\\.log$\'</code> to remove an ending, or <code>.BaseName</code> when you have a real file from <code>Get-ChildItem</code>. <b>Why</b> <code>.TrimEnd()</code> looks right in every test with a name like app.',
      lessons: ['data-strings', 'lang-regex'],
      solve: `foreach ($file in Get-Content -Path .\\names.txt) {
    $name = $file -replace '\\.log$'
    Write-Output "Log of $name"
}`,
      alts: [
        `foreach ($file in Get-Content -Path .\\names.txt) {
    $name = [System.IO.Path]::GetFileNameWithoutExtension($file)
    "Log of $name"
}`,
        `foreach ($file in Get-Content -Path .\\names.txt) {
    $name = $file.Substring(0, $file.Length - 4)
    "Log of $name"
}`,
        `foreach ($file in Get-Content -Path .\\names.txt) {
    $name = $file.Replace('.log', '')
    "Log of $name"
}`
      ],
      traps: [
        `foreach ($file in Get-Content -Path .\\names.txt) {
    $name = $file -replace '.log', ''
    "Log of $name"
}`,
        `foreach ($file in Get-Content -Path .\\names.txt) {
    $name = $file.Trim('.log')
    "Log of $name"
}`
      ]
    },
    {
      id: 'live-changed', level: 'i', title: 'I changed the test settings, and the live shop broke',
      report: 'I only wanted another server for the test. Now the script says that the live shop uses SQL-TEST too.',
      name: 'settings.ps1', look: ['$a = @{ Color = \'red\' }; $b = $a; $b.Color = \'blue\'; $a.Color'],
      script: `$live = @{ Server = 'SQL01'; Keep = 14 }

$test = $live
$test.Server = 'SQL-TEST'

Write-Output "Live: $($live.Server), keep $($live.Keep) days"
Write-Output "Test: $($test.Server), keep $($test.Keep) days"`,
      goals: [
        { text: 'Live is still <code>SQL01</code>, keep 14 days', test: (r) => has(r, /^Live: SQL01, keep 14 days\s*$/m) },
        { text: 'Test uses <code>SQL-TEST</code>, and has the other setting too: keep 14 days', test: (r) => has(r, /^Test: SQL-TEST, keep 14 days\s*$/m) }
      ],
      suspects: [
        { text: 'The two lines at the end print the same variable', why: 'The first one prints <code>$live</code>, the second one <code>$test</code>.' },
        { text: '<code>$test</code> and <code>$live</code> are two names for one hashtable', right: true, why: '<code>$test = $live</code> does not copy the settings. Both names point to the same one, so a change shows up in both.' },
        { text: 'A hashtable cannot change after you made it', why: 'It can, and it did. That is why the server name is different now.' }
      ],
      clues: [
        'Try it small: <code>$a = @{ Color = \'red\' }; $b = $a; $b.Color = \'blue\'; $a.Color</code>',
        'After <code>$test = $live</code>, how many hashtables are there? One or two?',
        'A hashtable has a method that makes a copy: <code>.Clone()</code>.'
      ],
      cause: '<code>$test = $live</code> gave the same hashtable a second name. There was only one, so the new server name was in "both".',
      prevent: 'Copy a hashtable with <code>.Clone()</code> before you change it. <b>Why</b> with numbers and texts <code>=</code> works like a copy, so it is easy to expect the same here. Note: a list or hashtable inside the copy is still shared, and an <code>[ordered]</code> one has no <code>.Clone()</code>.',
      lessons: ['lang-arrays-hashtables', 'lang-variables'],
      solve: `$live = @{ Server = 'SQL01'; Keep = 14 }

$test = $live.Clone()
$test.Server = 'SQL-TEST'

Write-Output "Live: $($live.Server), keep $($live.Keep) days"
Write-Output "Test: $($test.Server), keep $($test.Keep) days"`,
      alts: [
        `$live = @{ Server = 'SQL01'; Keep = 14 }
$test = @{ Server = 'SQL-TEST'; Keep = $live.Keep }
"Live: $($live.Server), keep $($live.Keep) days"
"Test: $($test.Server), keep $($test.Keep) days"`,
        `$live = @{ Server = 'SQL01'; Keep = 14 }
$test = $live + @{}
$test.Server = 'SQL-TEST'
"Live: $($live.Server), keep $($live.Keep) days"
"Test: $($test.Server), keep $($test.Keep) days"`
      ],
      traps: [
        `$live = @{ Server = 'SQL01'; Keep = 14 }
$test = @{}
$test.Server = 'SQL-TEST'
"Live: $($live.Server), keep $($live.Keep) days"
"Test: $($test.Server), keep $($test.Keep) days"`,
        `$live = @{ Server = 'SQL01'; Keep = 14 }
[hashtable]$test = $live
$test.Server = 'SQL-TEST'
"Live: $($live.Server), keep $($live.Keep) days"
"Test: $($test.Server), keep $($test.Keep) days"`
      ]
    },
    {
      id: 'one-box-short', level: 'i', title: 'Always one box short. Well, not always',
      report: 'Ten pens fit in a box. For 25 pens the script says 2 boxes, so 5 pens stay on the table. For 27 pens it was right last week!',
      name: 'boxes.ps1', files: { 'orders.csv': 'Order,Pens\n1001,25\n1002,30\n1003,12' }, look: ['Import-Csv .\\orders.csv', '25 / 10', '[int]2.5'],
      script: `foreach ($order in Import-Csv -Path .\\orders.csv) {
    $boxes = [int]($order.Pens / 10)
    Write-Output "Order $($order.Order): $boxes boxes"
}`,
      goals: [
        { text: 'Order 1001 needs 3 boxes, 1002 needs 3, 1003 needs 2.', test: (r) => has(r, /1001: 3 boxes/) && has(r, /1002: 3 boxes/) && has(r, /1003: 2 boxes/) },
        { text: 'It is also right for other orders: 41 pens need 5 boxes, 40 need 4, 3 need 1.', files: { 'orders.csv': 'Order,Pens\n2001,41\n2002,40\n2003,3' }, test: (r) => has(r, /2001: 5 boxes/) && has(r, /2002: 4 boxes/) && has(r, /2003: 1 boxes/) }
      ],
      suspects: [
        { text: 'The number of pens is text, so the division goes wrong', why: '<code>/</code> turns the text into a number first. Type <code>\'25\' / 10</code>: it says 2.5.' },
        { text: 'PowerShell drops everything after the point when it divides', why: 'Type <code>25 / 10</code>. It says 2.5, so nothing is lost there.' },
        { text: '<code>[int]</code> rounds to the nearest number, and not up', right: true, why: '2.7 becomes 3, but 1.2 becomes 1. A half goes to the even number, so 2.5 becomes 2.' }
      ],
      clues: [
        'Type <code>[int]2.7</code>, <code>[int]2.5</code> and <code>[int]1.2</code>. What do you get?',
        'Five pens need a box too. So which way should the script round, every time?',
        '<code>[math]::Ceiling()</code> always rounds up.'
      ],
      cause: '<code>[int]</code> rounds to the nearest whole number, and a half goes to the even one. So 2.7 became 3 by luck, and 2.5 and 1.2 lost their last box.',
      prevent: 'Say which way to round: <code>[math]::Ceiling()</code> for up, <code>[math]::Floor()</code> for down. <b>Why</b> <code>[int]</code> is right for some numbers and wrong for others, so a quick test can miss it.',
      lessons: ['lang-variables'],
      solve: `foreach ($order in Import-Csv -Path .\\orders.csv) {
    $boxes = [math]::Ceiling($order.Pens / 10)
    Write-Output "Order $($order.Order): $boxes boxes"
}`,
      alts: [
        `foreach ($order in Import-Csv -Path .\\orders.csv) {
    $boxes = [math]::Floor(([int]$order.Pens + 9) / 10)
    "Order $($order.Order): $boxes boxes"
}`,
        `foreach ($order in Import-Csv -Path .\\orders.csv) {
    $boxes = [math]::Floor($order.Pens / 10)
    if ($order.Pens % 10 -gt 0) { $boxes = $boxes + 1 }
    "Order $($order.Order): $boxes boxes"
}`
      ],
      traps: [
        `foreach ($order in Import-Csv -Path .\\orders.csv) {
    $boxes = [math]::Round($order.Pens / 10)
    "Order $($order.Order): $boxes boxes"
}`,
        `foreach ($order in Import-Csv -Path .\\orders.csv) {
    $boxes = [int]($order.Pens / 10) + 1
    "Order $($order.Order): $boxes boxes"
}`
      ]
    },
    {
      id: 'nothing-is-off', level: 'i', title: 'The Fax is off, but the list is empty',
      report: 'This script should list everything that is not running. The Fax has been off all day, and I get an empty list.',
      name: 'not-running.ps1', files: { 'services.csv': 'Name,Status\nSpooler,Running\nFax,Stopped\nBITS,Paused' }, look: ['Import-Csv .\\services.csv', '-not \'Stopped\''],
      script: `$services = Import-Csv -Path .\\services.csv
$off = $services | Where-Object { -not $_.Status -eq 'Running' }

foreach ($service in $off) {
    Write-Output "$($service.Name) is not running"
}`,
      goals: [
        { text: 'It lists Fax and BITS, and not Spooler.', test: (r) => inOrder(r, SERVICES, ['Fax', 'BITS']) },
        { text: 'When only Spooler is stopped, it lists Spooler only.', files: { 'services.csv': 'Name,Status\nSpooler,Stopped\nFax,Running\nBITS,Running' }, test: (r) => inOrder(r, SERVICES, ['Spooler']) }
      ],
      suspects: [
        { text: '<code>-not</code> only works inside <code>if</code>', why: 'It works wherever you can write an expression, also in <code>Where-Object</code>.' },
        { text: '<code>-not</code> is done first, before <code>-eq</code>', right: true, why: 'PowerShell reads <code>(-not $_.Status) -eq \'Running\'</code>. The left side is False for every status that is not empty.' },
        { text: 'The status has a capital letter in the file', why: '<code>-eq</code> does not mind capitals. And both sides are written the same way here.' }
      ],
      clues: [
        'Type <code>-not \'Stopped\'</code> in the terminal. What comes out?',
        'So what does the script compare with <code>\'Running\'</code>? Not the status any more.',
        'Put brackets around the comparison, or use the operator that already means "is not": <code>-ne</code>.'
      ],
      cause: '<code>-not</code> goes before <code>-eq</code>. It turned the status into False, and "False equals Running" is not true for any service.',
      prevent: 'Use <code>-ne</code>, or put brackets around what you want to turn around: <code>-not ($a -eq $b)</code>. <b>Why</b> without them you get an empty list, and that looks like good news.',
      lessons: ['lang-comparison', 'pipe-filter-sort-select'],
      solve: `$services = Import-Csv -Path .\\services.csv
$off = $services | Where-Object { $_.Status -ne 'Running' }

foreach ($service in $off) {
    Write-Output "$($service.Name) is not running"
}`,
      alts: [
        `$off = Import-Csv -Path .\\services.csv | Where-Object { -not ($_.Status -eq 'Running') }
foreach ($service in $off) { "$($service.Name) is not running" }`,
        `$off = Import-Csv -Path .\\services.csv | Where-Object Status -ne 'Running'
foreach ($service in $off) { "$($service.Name) is not running" }`
      ],
      traps: [
        `$off = Import-Csv -Path .\\services.csv | Where-Object { !$_.Status -eq 'Running' }
foreach ($service in $off) { "$($service.Name) is not running" }`,
        `$off = Import-Csv -Path .\\services.csv | Where-Object { -not $_.Status -ne 'Running' }
foreach ($service in $off) { "$($service.Name) is not running" }`
      ]
    },
    {
      id: 'mail-twice', level: 'i', title: 'Anna gets every mail twice',
      report: 'The script should take double addresses off the list. Anna still got the mail two times.',
      name: 'mail-list.ps1', files: { 'mail.txt': 'anna@shop.test\nben@shop.test\nAnna@shop.test' }, look: ['Get-Content .\\mail.txt', '\'a\', \'A\' | Select-Object -Unique'],
      script: `$list = Get-Content -Path .\\mail.txt | Select-Object -Unique

foreach ($address in $list) {
    Write-Output "Mail to $address"
}`,
      goals: [
        { text: 'Two mails go out: one to Anna and one to Ben.', test: (r) => mails(r).join() === 'anna@shop.test,ben@shop.test' },
        { text: 'It is also right for another list: one mail to Carla and one to Dora.', files: { 'mail.txt': 'CARLA@shop.test\ndora@shop.test\ncarla@shop.test\nDora@shop.test' }, test: (r) => mails(r).join() === 'carla@shop.test,dora@shop.test' }
      ],
      suspects: [
        { text: 'For <code>Select-Object -Unique</code>, <code>anna</code> and <code>Anna</code> are different', right: true, why: 'It minds capital letters. Most of PowerShell does not, so this is easy to miss.' },
        { text: '<code>-Unique</code> only compares lines that are next to each other', why: 'That is how <code>Get-Unique</code> works. <code>Select-Object -Unique</code> looks at the whole list.' },
        { text: '<code>-Unique</code> only works with objects, not with text', why: 'It works with text too. Type <code>\'a\', \'a\' | Select-Object -Unique</code>.' }
      ],
      clues: [
        'Look at the two addresses of Anna in the file, letter by letter.',
        'Type <code>\'a\', \'A\' | Select-Object -Unique</code>. You get both.',
        '<code>Sort-Object -Unique</code> does not mind capitals. Or make everything small first with <code>.ToLower()</code>.'
      ],
      cause: 'One address had a capital A. <code>Select-Object -Unique</code> minds capitals, so it saw two different addresses and kept both.',
      prevent: 'Remove double text with <code>Sort-Object -Unique</code>, or bring it to small letters first. <b>Why</b> <code>-eq</code> and <code>Sort-Object</code> do not mind capitals, but <code>Select-Object -Unique</code> does. From PowerShell 7.4 it has <code>-CaseInsensitive</code>.',
      lessons: ['pipe-filter-sort-select', 'data-strings'],
      solve: `$list = Get-Content -Path .\\mail.txt | Sort-Object -Unique

foreach ($address in $list) {
    Write-Output "Mail to $address"
}`,
      alts: [
        `$list = Get-Content -Path .\\mail.txt | ForEach-Object { $_.ToLower() } | Select-Object -Unique
foreach ($address in $list) { "Mail to $address" }`,
        `$list = Get-Content -Path .\\mail.txt | Select-Object -Unique -CaseInsensitive
foreach ($address in $list) { "Mail to $address" }`,
        `foreach ($group in Get-Content -Path .\\mail.txt | Group-Object) { "Mail to $($group.Name)" }`
      ],
      traps: [
        `$list = Get-Content -Path .\\mail.txt | Sort-Object | Select-Object -Unique
foreach ($address in $list) { "Mail to $address" }`,
        `$list = Get-Content -Path .\\mail.txt | ForEach-Object { $_.Trim() } | Select-Object -Unique
foreach ($address in $list) { "Mail to $address" }`
      ]
    },
    {
      id: 'lost-glue', level: 'i', title: 'The glue is in the file, but it cannot be found',
      report: 'I open the stock file and I see glue on shelf B1. The script says "Glue not found".',
      name: 'find-shelf.ps1', files: { 'stock.csv': 'Item,Shelf\n"Paper","A1"\n"Glue ","B1"\n"Tape","C3"' }, look: ['Get-Content .\\stock.csv', 'Import-Csv .\\stock.csv | ForEach-Object { "[$($_.Item)]" }'],
      script: `$wanted = 'Glue'
$found = Import-Csv -Path .\\stock.csv | Where-Object { $_.Item -eq $wanted }

if ($found) {
    Write-Output "$wanted is on shelf $($found.Shelf)"
}
else {
    Write-Output "$wanted not found"
}`,
      goals: [
        { text: 'It says <code>Glue is on shelf B1</code>', test: (r) => has(r, /^Glue is on shelf B1\s*$/m) },
        { text: 'It is not fooled by "Glue stick" on shelf A2: <code>Glue is on shelf C3</code>', files: { 'stock.csv': 'Item,Shelf\n"Glue stick","A2"\n" Glue","C3"' }, test: (r) => has(r, /^Glue is on shelf C3\s*$/m) }
      ],
      suspects: [
        { text: 'There is a space behind the name in the file', right: true, why: '"Glue " and "Glue" look the same in a table, but for <code>-eq</code> they are two different texts.' },
        { text: '<code>-eq</code> cannot compare text', why: 'It can. Search for Tape, and you get shelf C3.' },
        { text: 'The quotes in the file belong to the name', why: '<code>Import-Csv</code> takes the quotes off. For Tape it works, and Tape has quotes too.' }
      ],
      clues: [
        'Change the first line to <code>$wanted = \'Tape\'</code> and run it. That one works. So what is different about Glue?',
        'Put brackets around every name to see where it ends: <code>Import-Csv .\\stock.csv | ForEach-Object { "[$($_.Item)]" }</code>',
        '<code>.Trim()</code> takes the spaces off both ends of a text.'
      ],
      cause: 'Somebody typed a space behind Glue. <code>-eq</code> ignores capitals, but not spaces: a space is a character too.',
      prevent: 'Use <code>.Trim()</code> on names that people typed by hand. <b>Why</b> a space at the end of a name is easy to miss, so you keep looking at a file that seems to be right.',
      lessons: ['data-strings', 'data-csv'],
      solve: `$wanted = 'Glue'
$found = Import-Csv -Path .\\stock.csv | Where-Object { $_.Item.Trim() -eq $wanted }

if ($found) {
    Write-Output "$wanted is on shelf $($found.Shelf)"
}
else {
    Write-Output "$wanted not found"
}`,
      alts: [
        `$wanted = 'Glue'
$rows = Import-Csv -Path .\\stock.csv
foreach ($row in $rows) { $row.Item = $row.Item.Trim() }
$found = $rows | Where-Object Item -eq $wanted
if ($found) { "$wanted is on shelf $($found.Shelf)" } else { "$wanted not found" }`,
        `$wanted = 'Glue'
$found = Import-Csv -Path .\\stock.csv | Where-Object { $_.Item -match "^\\s*$wanted\\s*$" }
if ($found) { "$wanted is on shelf $($found.Shelf)" } else { "$wanted not found" }`
      ],
      traps: [
        `$wanted = 'Glue'
$found = Import-Csv -Path .\\stock.csv | Where-Object { $_.Item -like "$wanted*" }
if ($found) { "$wanted is on shelf $($found.Shelf)" } else { "$wanted not found" }`,
        `$wanted = 'Glue '
$found = Import-Csv -Path .\\stock.csv | Where-Object { $_.Item -eq $wanted }
if ($found) { "$($wanted.Trim()) is on shelf $($found.Shelf)" } else { "$wanted not found" }`
      ]
    },
    {
      id: 'lost-word', level: 'i', title: 'The last word is there for errors only',
      report: 'I want the time and what happened. For the error at 08:05 I get "Stopped". For the other lines I only get the time.',
      name: 'short-log.ps1', files: { 'jobs.log': '08:01 INFO  Started\n08:05 ERROR Stopped\n08:09 WARN  Slow' }, look: ['Get-Content .\\jobs.log', '\'a  b\' -split \' \' | ForEach-Object { "[$_]" }'],
      script: `foreach ($line in Get-Content -Path .\\jobs.log) {
    $parts = $line -split ' '
    Write-Output "$($parts[0]) $($parts[2])"
}`,
      goals: [
        { text: 'It says <code>08:01 Started</code>, <code>08:05 Stopped</code> and <code>08:09 Slow</code>', test: (r) => has(r, /^08:01 Started\s*$/m) && has(r, /^08:05 Stopped\s*$/m) && has(r, /^08:09 Slow\s*$/m) },
        { text: 'It also works with more spaces: <code>10:00 Done</code> and <code>10:02 Full</code>', files: { 'jobs.log': '10:00 INFO     Done\n10:02 ERROR    Full' }, test: (r) => has(r, /^10:00 Done\s*$/m) && has(r, /^10:02 Full\s*$/m) }
      ],
      suspects: [
        { text: 'The log has no word on those lines', why: 'Look at the log: Started and Slow are there.' },
        { text: 'Two spaces in a row give an extra, empty part', right: true, why: 'INFO has two spaces behind it, to line up the columns. <code>-split \' \'</code> cuts at each of them, and between the two there is nothing.' },
        { text: 'Counting starts at 0, so <code>[2]</code> is the second part', why: 'Number 2 is the third part: time, level, word. For the error line that is right.' }
      ],
      clues: [
        'Compare the line of 08:01 with the line of 08:05. Count the spaces.',
        'Type <code>\'a  b\' -split \' \' | ForEach-Object { "[$_]" }</code>. How many parts are there?',
        '<code>-split</code> takes a pattern. <code>\'\\s+\'</code> means "one or more spaces".'
      ],
      cause: 'The log uses extra spaces to line up its columns. <code>-split \' \'</code> cut at every single space, so part number 2 was the empty text between two spaces.',
      prevent: 'Split a log or a text table with <code>-split \'\\s+\'</code>. <b>Why</b> the number of spaces differs from line to line, so a test with one line tells you little.',
      lessons: ['data-strings', 'lang-regex'],
      solve: `foreach ($line in Get-Content -Path .\\jobs.log) {
    $parts = $line -split '\\s+'
    Write-Output "$($parts[0]) $($parts[2])"
}`,
      alts: [
        `foreach ($line in Get-Content -Path .\\jobs.log) {
    $time, $level, $word = -split $line
    "$time $word"
}`,
        `foreach ($line in Get-Content -Path .\\jobs.log) {
    if ($line -match '^(\\S+)\\s+\\S+\\s+(\\S+)') { "$($Matches[1]) $($Matches[2])" }
}`,
        `foreach ($line in Get-Content -Path .\\jobs.log) {
    $parts = @($line -split ' ' | Where-Object { $_ })
    "$($parts[0]) $($parts[2])"
}`
      ],
      traps: [
        `foreach ($line in Get-Content -Path .\\jobs.log) {
    $parts = $line -split ' '
    "$($parts[0]) $($parts[3])"
}`,
        `foreach ($line in Get-Content -Path .\\jobs.log) {
    $parts = $line -split '  '
    "$($parts[0]) $($parts[1])"
}`
      ]
    },
    {
      id: 'no-commas', level: 'i', title: 'I asked for commas and got spaces',
      report: 'The script clearly says to put a comma between the items. The order still reads "Glue Pens Tape".',
      name: 'order-line.ps1', files: { 'order.txt': 'Glue\nPens\nTape' }, look: ['Get-Content .\\order.txt', '\'a\', \'b\' -join \', \'', '\'x: \' + (\'a\', \'b\')'],
      script: `$items = Get-Content -Path .\\order.txt
$line = 'Order: ' + $items -join ', '

Write-Output $line`,
      goals: [
        { text: 'It says <code>Order: Glue, Pens, Tape</code>', test: (r) => has(r, /^Order: Glue, Pens, Tape\s*$/m) },
        { text: 'It is also right for another order: <code>Order: Paper, Rulers</code>', files: { 'order.txt': 'Paper\nRulers' }, test: (r) => has(r, /^Order: Paper, Rulers\s*$/m) }
      ],
      suspects: [
        { text: '<code>-join</code> only works with numbers', why: 'Type <code>\'a\', \'b\' -join \', \'</code>. It works with text.' },
        { text: 'The file has all items on one line', why: 'Look at the file: there are three lines, so you get a list of three.' },
        { text: '<code>+</code> is done before <code>-join</code>', right: true, why: '"Order: " plus the list becomes one text first, with spaces between the items. After that there is no list left to join.' }
      ],
      clues: [
        'Type <code>\'x: \' + (\'a\', \'b\')</code>. What does PowerShell put between a and b?',
        'Two things happen on that line: a plus and a join. Which one goes first?',
        'Put brackets around the part that has to be done first: <code>($items -join \', \')</code>.'
      ],
      cause: 'PowerShell does <code>+</code> before <code>-join</code>. Text plus a list gives one text with spaces. Joining one single text changes nothing.',
      prevent: 'Put <code>-join</code> in brackets when there is more on the line. <b>Why</b> the result still looks like a list of items, so the missing commas are easy to overlook.',
      lessons: ['data-strings', 'lang-arrays-hashtables'],
      solve: `$items = Get-Content -Path .\\order.txt
$line = 'Order: ' + ($items -join ', ')

Write-Output $line`,
      alts: [
        `$items = Get-Content -Path .\\order.txt
"Order: $($items -join ', ')"`,
        `$items = (Get-Content -Path .\\order.txt) -join ', '
'Order: ' + $items`,
        `$items = Get-Content -Path .\\order.txt
'Order: {0}' -f ($items -join ', ')`
      ],
      traps: [
        `$items = Get-Content -Path .\\order.txt
$line = ('Order: ' + $items) -join ', '
$line`,
        `$items = Get-Content -Path .\\order.txt
$line = "Order: $items" -join ', '
$line`
      ]
    },
    {
      id: 'short-backup', level: 'i', title: 'The backup that took "2 hours"',
      report: 'The backup started on Tuesday at 22:00 and was ready on Thursday at 00:30. The report says it took 2 hours.',
      name: 'job-times.ps1', files: { 'runs.csv': 'Job,Start,End\nBackup,2026-12-01 22:00,2026-12-03 00:30\nReport,2026-12-02 08:00,2026-12-02 11:00' }, look: ['Import-Csv .\\runs.csv', '[datetime]\'2026-12-03 00:30\' - [datetime]\'2026-12-01 22:00\''],
      script: `foreach ($run in Import-Csv -Path .\\runs.csv) {
    $time = [datetime]$run.End - [datetime]$run.Start
    Write-Output "$($run.Job): $($time.Hours) hours"
}`,
      goals: [
        { text: 'The backup took 26 or 26.5 hours, the report 3 hours.', test: (r) => has(r, /^Backup: 26(\.5)? hours\s*$/m) && has(r, /^Report: 3 hours\s*$/m) },
        { text: 'A job of exactly two days took 48 hours.', files: { 'runs.csv': 'Job,Start,End\nCopy,2026-12-05 09:00,2026-12-07 09:00' }, test: (r) => has(r, /^Copy: 48 hours\s*$/m) }
      ],
      suspects: [
        { text: 'You cannot subtract two dates', why: 'You can. You get a piece of time with days, hours and minutes.' },
        { text: 'The end is before the start', why: 'Then you would get a number with a minus in front of it.' },
        { text: '<code>.Hours</code> leaves out the whole days', right: true, why: 'The time is 1 day, 2 hours and 30 minutes. <code>.Hours</code> is only the 2 in the middle.' }
      ],
      clues: [
        'Type <code>[datetime]\'2026-12-03 00:30\' - [datetime]\'2026-12-01 22:00\'</code> and look at all the lines.',
        'There are two kinds of names in that list: <code>Hours</code> and <code>TotalHours</code>.',
        '<code>.TotalHours</code> is the whole time, counted in hours.'
      ],
      cause: '<code>.Hours</code> is like a 24-hour digital clock: after 23 it starts again at 0. The backup took 1 day and 2.5 hours, and the day was left out.',
      prevent: 'Use <code>.TotalHours</code>, <code>.TotalMinutes</code> or <code>.TotalSeconds</code> when you want the whole time. <b>Why</b> for a job of a few hours <code>.Hours</code> looks right, so the mistake waits for your longest job.',
      lessons: ['data-dates'],
      solve: `foreach ($run in Import-Csv -Path .\\runs.csv) {
    $time = [datetime]$run.End - [datetime]$run.Start
    Write-Output "$($run.Job): $($time.TotalHours) hours"
}`,
      alts: [
        `foreach ($run in Import-Csv -Path .\\runs.csv) {
    $time = New-TimeSpan -Start $run.Start -End $run.End
    "$($run.Job): $([math]::Floor($time.TotalHours)) hours"
}`,
        `foreach ($run in Import-Csv -Path .\\runs.csv) {
    $time = [datetime]$run.End - [datetime]$run.Start
    $hours = $time.Days * 24 + $time.Hours
    "$($run.Job): $hours hours"
}`
      ],
      traps: [
        `foreach ($run in Import-Csv -Path .\\runs.csv) {
    $time = [datetime]$run.End - [datetime]$run.Start
    "$($run.Job): $($time.Hours + 24) hours"
}`,
        `foreach ($run in Import-Csv -Path .\\runs.csv) {
    $time = [datetime]$run.End - [datetime]$run.Start
    "$($run.Job): $($time.Days * $time.Hours) hours"
}`
      ]
    },
    {
      id: 'best-seller', level: 'i', title: 'The prize goes to the wrong seller',
      report: 'The seller who brings in the most money wins. The script picked Anna with 35 euros. Ben brought in 300!',
      name: 'best-seller.ps1', files: { 'sales.csv': 'Seller,Amount\nAnna,10\nAnna,20\nAnna,5\nBen,300\nCarla,40\nCarla,45' }, look: ['Import-Csv .\\sales.csv', 'Import-Csv .\\sales.csv | Group-Object Seller'],
      script: `$groups = Import-Csv -Path .\\sales.csv | Group-Object -Property Seller
$best = $groups | Sort-Object -Property Count -Descending | Select-Object -First 1

Write-Output "Winner: $($best.Name)"`,
      goals: [
        { text: 'Ben wins.', test: (r) => has(r, /^Winner: Ben\s*$/m) },
        { text: 'Next month Carla wins: 200 and 150 is more than one sale of 300.', files: { 'sales.csv': 'Seller,Amount\nBen,300\nCarla,200\nAnna,20\nCarla,150\nAnna,20\nAnna,20' }, test: (r) => has(r, /^Winner: Carla\s*$/m) }
      ],
      suspects: [
        { text: '<code>Count</code> is the number of sales, not the money', right: true, why: 'Anna has three rows in the file, more than anybody else. How much is in them does not matter to <code>Count</code>.' },
        { text: '<code>Group-Object</code> puts the sales with the wrong seller', why: 'Look at the groups: Anna 3, Ben 1, Carla 2. That is right.' },
        { text: 'The list is sorted from low to high', why: '<code>-Descending</code> puts the highest first. It is only the highest of the wrong number.' }
      ],
      clues: [
        'Run <code>Import-Csv .\\sales.csv | Group-Object Seller</code>. What does the number in front of each name count?',
        'Every group keeps its rows in <code>.Group</code>. The amounts are still in there.',
        'Add up one group with <code>($_.Group | Measure-Object -Property Amount -Sum).Sum</code>, and sort by that.'
      ],
      cause: '<code>Group-Object</code> counts rows. The script sorted by that number, so the seller with the most sales won, and not the one with the most money.',
      prevent: 'Ask yourself what a number counts before you sort by it. For amounts, add up each group with <code>Measure-Object -Sum</code>. <b>Why</b> <code>Count</code> is always there and always gives an answer, also when it is the answer to another question.',
      lessons: ['pipe-group-measure', 'pipe-calculated-props'],
      solve: `$groups = Import-Csv -Path .\\sales.csv | Group-Object -Property Seller
$best = $groups |
    Sort-Object -Property { ($_.Group | Measure-Object -Property Amount -Sum).Sum } -Descending |
    Select-Object -First 1

Write-Output "Winner: $($best.Name)"`,
      alts: [
        `$total = @{}
foreach ($sale in Import-Csv -Path .\\sales.csv) { $total[$sale.Seller] += [int]$sale.Amount }
$best = $total.GetEnumerator() | Sort-Object -Property Value -Descending | Select-Object -First 1
"Winner: $($best.Key)"`,
        `$best = Import-Csv -Path .\\sales.csv |
    Group-Object -Property Seller |
    Select-Object -Property Name, @{ Name = 'Total'; Expression = { ($_.Group | Measure-Object -Property Amount -Sum).Sum } } |
    Sort-Object -Property Total -Descending |
    Select-Object -First 1
"Winner: $($best.Name)"`
      ],
      traps: [
        `$best = Import-Csv -Path .\\sales.csv | Sort-Object -Property { [int]$_.Amount } -Descending | Select-Object -First 1
"Winner: $($best.Seller)"`,
        `$groups = Import-Csv -Path .\\sales.csv | Group-Object -Property Seller
$best = $groups | Sort-Object -Property Count | Select-Object -First 1
"Winner: $($best.Name)"`
      ]
    },
    {
      id: 'new-or-gone', level: 'i', title: 'New items are gone, and gone items are new',
      report: 'We stopped selling pens and started selling rulers. The script says it the other way round.',
      name: 'what-changed.ps1', files: { 'yesterday.txt': 'Glue\nPens\nTape', 'today.txt': 'Glue\nTape\nRulers' }, look: ['Get-Content .\\yesterday.txt', 'Get-Content .\\today.txt', 'Compare-Object (Get-Content .\\yesterday.txt) (Get-Content .\\today.txt)'],
      script: `$old = Get-Content -Path .\\yesterday.txt
$new = Get-Content -Path .\\today.txt

foreach ($change in Compare-Object -ReferenceObject $old -DifferenceObject $new) {
    if ($change.SideIndicator -eq '<=') {
        Write-Output "$($change.InputObject) is new"
    }
    else {
        Write-Output "$($change.InputObject) is gone"
    }
}`,
      goals: [
        { text: 'Rulers is new and Pens is gone.', test: (r) => has(r, /^Rulers is new\s*$/m) && has(r, /^Pens is gone\s*$/m) && !has(r, /Rulers is gone|Pens is new/) },
        { text: 'When only Paper was added, it says that Paper is new.', files: { 'yesterday.txt': 'Glue', 'today.txt': 'Glue\nPaper' }, test: (r) => has(r, /^Paper is new\s*$/m) && !has(r, /gone/) }
      ],
      suspects: [
        { text: 'The two files are mixed up', why: 'Look at them: yesterday has pens, today has rulers. The names of the files are right.' },
        { text: '<code>Compare-Object</code> only works when both lists are sorted', why: 'It finds the right two items here. Only the words behind them are wrong.' },
        { text: '<code>&lt;=</code> means "only in the first list", and the first list is the old one', right: true, why: 'The arrow points to the list that has the item. <code>&lt;=</code> points left, to <code>-ReferenceObject</code>: yesterday.' }
      ],
      clues: [
        'Run <code>Compare-Object (Get-Content .\\yesterday.txt) (Get-Content .\\today.txt)</code>. Which arrow does Pens have?',
        'Read the arrow as a finger. The first list is on the left, the second one on the right.',
        'An item that is only in the old list is gone. So which arrow should say "is gone"?'
      ],
      cause: 'The arrow points to the list where the item is. <code>&lt;=</code> is the first list, yesterday. An item that was only there yesterday is gone, not new.',
      prevent: 'Give the old list to <code>-ReferenceObject</code> and the new one to <code>-DifferenceObject</code>. Then <code>=&gt;</code> means added. <b>Why</b> the arrows only make sense when you know which list is left and which is right.',
      lessons: ['pipe-compare-object'],
      solve: `$old = Get-Content -Path .\\yesterday.txt
$new = Get-Content -Path .\\today.txt

foreach ($change in Compare-Object -ReferenceObject $old -DifferenceObject $new) {
    if ($change.SideIndicator -eq '=>') {
        Write-Output "$($change.InputObject) is new"
    }
    else {
        Write-Output "$($change.InputObject) is gone"
    }
}`,
      alts: [
        `$old = Get-Content -Path .\\yesterday.txt
$new = Get-Content -Path .\\today.txt
$new | Where-Object { $_ -notin $old } | ForEach-Object { "$_ is new" }
$old | Where-Object { $_ -notin $new } | ForEach-Object { "$_ is gone" }`,
        `$old = Get-Content -Path .\\yesterday.txt
$new = Get-Content -Path .\\today.txt
foreach ($change in Compare-Object -ReferenceObject $new -DifferenceObject $old) {
    if ($change.SideIndicator -eq '<=') { "$($change.InputObject) is new" }
    else { "$($change.InputObject) is gone" }
}`
      ],
      traps: [
        `$old = Get-Content -Path .\\yesterday.txt
$new = Get-Content -Path .\\today.txt
foreach ($change in Compare-Object -ReferenceObject $new -DifferenceObject $old) {
    if ($change.SideIndicator -eq '=>') { "$($change.InputObject) is new" }
    else { "$($change.InputObject) is gone" }
}`,
        `$old = Get-Content -Path .\\yesterday.txt | Sort-Object
$new = Get-Content -Path .\\today.txt | Sort-Object
foreach ($change in Compare-Object -ReferenceObject $old -DifferenceObject $new) {
    if ($change.SideIndicator -eq '<=') { "$($change.InputObject) is new" }
    else { "$($change.InputObject) is gone" }
}`
      ]
    },
    {
      id: 'one-of-three', level: 'i', title: 'Three items are low, one is reported',
      report: 'Glue, Rulers and Tape are all below 50. The function only gives me Glue.',
      name: 'get-low.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,250\nGlue,9\nRulers,25\nTape,5' }, look: ['Import-Csv .\\stock.csv', 'function Test { foreach ($n in 1, 2, 3) { return $n } }; Test'],
      script: `function Get-LowItem {
    foreach ($row in Import-Csv -Path .\\stock.csv) {
        if ([int]$row.Qty -lt 50) {
            return $row.Item
        }
    }
}

foreach ($item in Get-LowItem) {
    Write-Output "Order: $item"
}`,
      goals: [
        { text: 'It says <code>Order: Glue</code>, <code>Order: Rulers</code> and <code>Order: Tape</code>', test: (r) => advice(r) === 'Order: Glue|Order: Rulers|Order: Tape' },
        { text: 'On another day it names Paper and Pens.', files: { 'stock.csv': 'Item,Qty\nPaper,20\nGlue,90\nPens,30' }, test: (r) => advice(r) === 'Order: Paper|Order: Pens' }
      ],
      suspects: [
        { text: 'A function can only give back one value', why: 'It can give back as many as you like. Everything it puts out is collected.' },
        { text: '<code>return</code> ends the function at the first low item', right: true, why: 'It gives back Glue and leaves. The loop inside the function never gets to Rulers and Tape.' },
        { text: 'The numbers are compared as text', why: '<code>[int]</code> makes them numbers, so 9, 25 and 5 are all below 50.' }
      ],
      clues: [
        'What do you know about <code>return</code>? It gives something back, and it does one more thing.',
        'Type <code>function Test { foreach ($n in 1, 2, 3) { return $n } }; Test</code>. How many numbers do you see?',
        'A function also gives back what it puts out without <code>return</code>. Try just <code>$row.Item</code>.'
      ],
      cause: '<code>return</code> does two things: it gives back a value and it ends the function. That happened at the first low item.',
      prevent: 'In a loop, put out the value on a line of its own, without <code>return</code>. <b>Why</b> PowerShell gives back everything a function puts out, so you only need <code>return</code> to leave early.',
      lessons: ['fn-functions', 'fn-output-trap'],
      solve: `function Get-LowItem {
    foreach ($row in Import-Csv -Path .\\stock.csv) {
        if ([int]$row.Qty -lt 50) {
            $row.Item
        }
    }
}

foreach ($item in Get-LowItem) {
    Write-Output "Order: $item"
}`,
      alts: [
        `function Get-LowItem {
    $low = foreach ($row in Import-Csv -Path .\\stock.csv) {
        if ([int]$row.Qty -lt 50) { $row.Item }
    }
    return $low
}
foreach ($item in Get-LowItem) { "Order: $item" }`,
        `function Get-LowItem {
    Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 50 } | ForEach-Object { $_.Item }
}
Get-LowItem | ForEach-Object { "Order: $_" }`
      ],
      traps: [
        `function Get-LowItem {
    foreach ($row in Import-Csv -Path .\\stock.csv) {
        if ([int]$row.Qty -lt 50) { $low = $row.Item }
    }
    return $low
}
foreach ($item in Get-LowItem) { "Order: $item" }`,
        `function Get-LowItem {
    foreach ($row in Import-Csv -Path .\\stock.csv) {
        if ([int]$row.Qty -lt 50) { $row.Item; break }
    }
}
foreach ($item in Get-LowItem) { "Order: $item" }`
      ]
    },
    {
      id: 'shelf-white', level: 'i', title: 'The glue is on shelf "white"',
      report: 'For the tape I get the right shelf. The glue should be on B1, but the script sends me to a shelf called "white".',
      name: 'shelves.ps1', files: { 'stock.csv': 'Item,Shelf\nTape,C3\n"Glue, white",B1' }, look: ['Get-Content .\\stock.csv', 'Import-Csv .\\stock.csv'],
      script: `$lines = Get-Content -Path .\\stock.csv | Select-Object -Skip 1

foreach ($line in $lines) {
    $parts = $line -split ','
    Write-Output "$($parts[0]) is on shelf $($parts[1])"
}`,
      goals: [
        { text: 'It says <code>Tape is on shelf C3</code> and <code>Glue, white is on shelf B1</code>', test: (r) => advice(r) === 'Tape is on shelf C3|Glue, white is on shelf B1' },
        { text: 'It also works for "Paper, A4, blue" on shelf A2.', files: { 'stock.csv': 'Item,Shelf\n"Paper, A4, blue",A2\nPens,B2' }, test: (r) => advice(r) === 'Paper, A4, blue is on shelf A2|Pens is on shelf B2' }
      ],
      suspects: [
        { text: 'There is a comma inside the name of the item', right: true, why: 'The quotes in the file say that "Glue, white" is one value. <code>-split</code> knows nothing about quotes and cuts at every comma.' },
        { text: '<code>-Skip 1</code> skips the wrong line', why: 'It skips the line with the column names, and that is what you want here.' },
        { text: 'Counting starts at 0, so <code>[1]</code> is the first part', why: 'Number 1 is the second part. For the tape that is the right shelf.' }
      ],
      clues: [
        'Look at the file with <code>Get-Content .\\stock.csv</code>. How many commas are on each line?',
        'What do the quotes around the name tell a program that reads the file?',
        'There is a command that knows the rules for CSV files: <code>Import-Csv</code>.'
      ],
      cause: 'The item has a comma in its name. In a CSV file quotes keep such a value together, but <code>-split \',\'</code> cut right through it. So part number 1 was the rest of the name.',
      prevent: 'Read a CSV file with <code>Import-Csv</code>, not with <code>-split</code>. <b>Why</b> splitting works until the first value with a comma in it, and that can be months later.',
      lessons: ['data-csv'],
      solve: `foreach ($row in Import-Csv -Path .\\stock.csv) {
    Write-Output "$($row.Item) is on shelf $($row.Shelf)"
}`,
      alts: [
        `Get-Content -Path .\\stock.csv | ConvertFrom-Csv | ForEach-Object { "$($_.Item) is on shelf $($_.Shelf)" }`,
        `$lines = Get-Content -Path .\\stock.csv | Select-Object -Skip 1
foreach ($line in $lines) {
    $cut = $line.LastIndexOf(',')
    $item = $line.Substring(0, $cut).Trim('"')
    "$item is on shelf $($line.Substring($cut + 1))"
}`
      ],
      traps: [
        `$lines = Get-Content -Path .\\stock.csv | Select-Object -Skip 1
foreach ($line in $lines) {
    $parts = $line -split ','
    "$($parts[0]) is on shelf $($parts[-1])"
}`,
        `$lines = Get-Content -Path .\\stock.csv | Select-Object -Skip 1
foreach ($line in $lines) {
    $parts = $line -split ',', 2
    "$($parts[0]) is on shelf $($parts[1])"
}`
      ]
    },
    {
      id: 'at-signs', level: 'i', title: 'The order is full of @ signs and braces',
      report: 'The supplier called. Our order says "Please send: @{Item=Glue}". They ask if that is a new kind of glue.',
      name: 'order-text.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,250\nGlue,9\nTape,60' }, look: ['Import-Csv .\\stock.csv | Select-Object -Property Item', 'Import-Csv .\\stock.csv | Select-Object -ExpandProperty Item'],
      script: `$low = Import-Csv -Path .\\stock.csv |
    Where-Object { [int]$_.Qty -lt 100 } |
    Select-Object -Property Item

foreach ($entry in $low) {
    Write-Output "Please send: $entry"
}`,
      goals: [
        { text: 'It says <code>Please send: Glue</code> and <code>Please send: Tape</code>', test: (r) => advice(r) === 'Please send: Glue|Please send: Tape' },
        { text: 'It is also right for another list: Pens and Rulers.', files: { 'stock.csv': 'Item,Qty\nPens,3\nPaper,500\nRulers,20' }, test: (r) => advice(r) === 'Please send: Pens|Please send: Rulers' }
      ],
      suspects: [
        { text: 'The @ signs are in the file', why: 'Look at the file: only names and numbers.' },
        { text: 'The double quotes put braces around every item', why: 'They only fill in what is in <code>$entry</code>. The braces come from the row itself.' },
        { text: '<code>$low</code> holds rows with one column, not names', right: true, why: '<code>Select-Object -Property Item</code> keeps a row, only with fewer columns. A single row in a text looks like <code>@{Item=Glue}</code>.' }
      ],
      clues: [
        'Try both commands below the terminal. What is the difference on the screen?',
        'The first one shows a heading, "Item". Something with a heading is still a row.',
        '<code>-ExpandProperty</code> takes the value out of the row.'
      ],
      cause: '<code>-Property</code> gave rows with one column. In the text PowerShell had to write a whole row, and that looks like <code>@{Item=Glue}</code>.',
      prevent: 'When you want the values and not the rows, use <code>Select-Object -ExpandProperty Item</code>. <b>Why</b> on the screen a row with one column looks almost the same as a name, so you only notice it in a text or a mail. With <code>-join</code> it is even harder to see: rows in a list become empty, and only the commas are left.',
      lessons: ['pipe-select-expand', 'pipe-objects-not-text'],
      solve: `$low = Import-Csv -Path .\\stock.csv |
    Where-Object { [int]$_.Qty -lt 100 } |
    Select-Object -ExpandProperty Item

foreach ($entry in $low) {
    Write-Output "Please send: $entry"
}`,
      alts: [
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 100 } | Select-Object -Property Item
foreach ($entry in $low) { "Please send: $($entry.Item)" }`,
        `Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 100 } | ForEach-Object { "Please send: $($_.Item)" }`
      ],
      traps: [
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 100 }
foreach ($entry in $low) { "Please send: $entry" }`,
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 100 } | Select-Object -Property Item
"Please send: $($low -join ', ')"`,
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 100 } | Select-Object -Property Item
foreach ($entry in $low) { "Please send: $entry.Item" }`
      ]
    },
    {
      id: 'ten-times', level: 'i', title: 'Two bottles of glue for 250 euros',
      report: 'Glue costs 12,5 euros, so two bottles are 25 euros. The script says 250. The tape is right.',
      name: 'order-price.ps1', files: { 'order.csv': 'Item;Qty;Price\nTape;4;3\nGlue;2;12,5' }, look: ['Import-Csv .\\order.csv -Delimiter \';\'', '[double]\'12,5\'', '[double]\'12.5\''],
      script: `foreach ($row in Import-Csv -Path .\\order.csv -Delimiter ';') {
    $sum = [int]$row.Qty * [double]$row.Price
    Write-Output "$($row.Item): $sum euros"
}`,
      goals: [
        { text: 'Tape is 12 euros and Glue is 25 euros.', test: (r) => /^Tape: 12(\.0+)? euros\|Glue: 25(\.0+)? euros$/.test(advice(r)) },
        { text: 'Two boxes of pens at 3,75 are 7.5 euros.', files: { 'order.csv': 'Item;Qty;Price\nPens;2;3,75' }, test: (r) => /^Pens: 7[.,]50? euros$/.test(advice(r)) }
      ],
      suspects: [
        { text: 'The quantity of the glue is wrong in the file', why: 'Look at the file: 2, and that is right.' },
        { text: '<code>[double]</code> skips the comma, so <code>12,5</code> becomes 125', right: true, why: 'A cast uses the American way of writing: the dot is for decimals, and the comma only separates thousands.' },
        { text: '<code>[double]</code> doubles the number', why: 'The name means "double precision": a number with decimals. The 3 of the tape stays 3.' }
      ],
      clues: [
        'Which price has something that the other one does not have?',
        'Type <code>[double]\'12,5\'</code> and then <code>[double]\'12.5\'</code>.',
        'Turn the comma into a dot before you make it a number: <code>.Replace(\',\', \'.\')</code>'
      ],
      cause: 'The file writes decimals with a comma. <code>[double]</code> reads a comma as a sign between thousands and leaves it out, so 12,5 became 125.',
      prevent: 'Replace the comma by a dot first, or name the culture: <code>[double]::Parse($price, [cultureinfo]\'nl-NL\')</code>. <b>Why</b> a cast reads numbers in the same way on every computer, also on one where Windows itself shows a comma.',
      lessons: ['data-csv', 'lang-variables'],
      solve: `foreach ($row in Import-Csv -Path .\\order.csv -Delimiter ';') {
    $sum = [int]$row.Qty * [double]$row.Price.Replace(',', '.')
    Write-Output "$($row.Item): $sum euros"
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\order.csv -Delimiter ';') {
    $price = [decimal]($row.Price -replace ',', '.')
    "$($row.Item): $([int]$row.Qty * $price) euros"
}`,
        `foreach ($row in Import-Csv -Path .\\order.csv -Delimiter ';') {
    $price = [double]::Parse($row.Price, [cultureinfo]'nl-NL')
    "$($row.Item): $([int]$row.Qty * $price) euros"
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\order.csv -Delimiter ';') {
    $sum = [int]$row.Qty * [decimal]$row.Price
    "$($row.Item): $sum euros"
}`,
        `foreach ($row in Import-Csv -Path .\\order.csv -Delimiter ';') {
    $sum = [int]$row.Qty * [int]$row.Price.Replace(',', '.')
    "$($row.Item): $sum euros"
}`,
        `foreach ($row in Import-Csv -Path .\\order.csv -Delimiter ';') {
    $sum = [int]$row.Qty * [double]$row.Price / 10
    "$($row.Item): $sum euros"
}`
      ]
    },
    {
      id: 'lost-afternoon', level: 'i', title: 'The last day is missing',
      report: 'I want all jobs up to and including 24 December. The report of 15:30 on the 24th is not in the list.',
      name: 'jobs-until.ps1', files: { 'jobs.csv': 'Time,Job\n2026-12-23 09:00,Backup\n2026-12-24 15:30,Report\n2026-12-25 08:00,Cleanup' }, look: ['Import-Csv .\\jobs.csv', '[datetime]\'2026-12-24\'', '[datetime]\'2026-12-24 15:30\' -le [datetime]\'2026-12-24\''],
      script: `$last = [datetime]'2026-12-24'

foreach ($row in Import-Csv -Path .\\jobs.csv) {
    if ([datetime]$row.Time -le $last) {
        Write-Output $row.Job
    }
}`,
      goals: [
        { text: 'It shows Backup and Report, and not Cleanup.', test: (r) => advice(r) === 'Backup|Report' },
        { text: 'It is right around midnight: 24 December 23:59 is in, 25 December 00:00 is not.', files: { 'jobs.csv': 'Time,Job\n2026-12-24 23:59,Copy\n2026-12-25 00:00,Start' }, test: (r) => advice(r) === 'Copy' }
      ],
      suspects: [
        { text: '<code>-le</code> leaves out the day itself', why: 'It means "less than or equal". The exact same moment does count.' },
        { text: 'The times in the file are read as text', why: '<code>[datetime]</code> makes a date of them. That is why Backup and Cleanup come out right.' },
        { text: '<code>$last</code> is the start of 24 December, not the end', right: true, why: 'A date without a time means midnight, 00:00. Everything later on that day comes after it.' }
      ],
      clues: [
        'Type <code>[datetime]\'2026-12-24\'</code>. Which time does it show?',
        'Is 15:30 before or after that moment?',
        'Ask for everything before the start of the next day: <code>-lt $last.AddDays(1)</code>'
      ],
      cause: 'A date without a time is the first moment of that day. So <code>-le $last</code> stopped at 00:00 on 24 December, and the rest of the day was left out.',
      prevent: 'For "up to and including a day", compare with <code>-lt</code> and the next day. <b>Why</b> a job at exactly midnight still comes through, so a quick test may look right.',
      lessons: ['data-dates'],
      solve: `$last = [datetime]'2026-12-24'

foreach ($row in Import-Csv -Path .\\jobs.csv) {
    if ([datetime]$row.Time -lt $last.AddDays(1)) {
        Write-Output $row.Job
    }
}`,
      alts: [
        `$last = [datetime]'2026-12-24'
foreach ($row in Import-Csv -Path .\\jobs.csv) {
    if (([datetime]$row.Time).Date -le $last) { $row.Job }
}`,
        `$end = [datetime]'2026-12-25'
Import-Csv -Path .\\jobs.csv | Where-Object { [datetime]$_.Time -lt $end } | ForEach-Object { $_.Job }`
      ],
      traps: [
        `$last = [datetime]'2026-12-24'
foreach ($row in Import-Csv -Path .\\jobs.csv) {
    if ([datetime]$row.Time -le $last.AddDays(1)) { $row.Job }
}`,
        `$last = [datetime]'2026-12-24 18:00'
foreach ($row in Import-Csv -Path .\\jobs.csv) {
    if ([datetime]$row.Time -le $last) { $row.Job }
}`
      ]
    },
    {
      id: 'not-counted', level: 'i', title: 'Nobody counted the pens, and they are "sold out"',
      report: 'The pens still have to be counted, so there is no number behind them. The script says they are sold out, and somebody ordered 200 new ones.',
      name: 'sold-out.ps1', files: { 'count.csv': 'Item,Qty\nGlue,0\nPens,\nTape,5' }, look: ['Import-Csv .\\count.csv', '[int]\'\'', '[int]\'\' -eq 0'],
      script: `foreach ($row in Import-Csv -Path .\\count.csv) {
    if ([int]$row.Qty -eq 0) {
        Write-Output "$($row.Item): sold out"
    }
    else {
        Write-Output "$($row.Item): $($row.Qty) left"
    }
}`,
      goals: [
        { text: 'Glue is "sold out" and Tape is "5 left".', test: (r) => has(r, /^Glue: sold out\s*$/m) && has(r, /^Tape: 5 left\s*$/m) },
        { text: 'For the pens it says <code>Pens: not counted</code>', test: (r) => has(r, /^Pens: not counted\s*$/m) && !has(r, /Pens: (sold|\s*left)/) },
        { text: 'It is also right on another day: Paper not counted, Rulers sold out.', files: { 'count.csv': 'Item,Qty\nPaper,\nRulers,0' }, test: (r) => advice(r) === 'Paper: not counted|Rulers: sold out' }
      ],
      suspects: [
        { text: 'An empty text becomes 0 when you make it a number', right: true, why: 'Type <code>[int]\'\'</code>. PowerShell gives 0, without an error. So "unknown" and "none" look the same.' },
        { text: '<code>Import-Csv</code> fills in a 0 for a missing number', why: 'It leaves the value empty. The 0 only appears when the script makes a number of it.' },
        { text: 'The line of the pens is skipped', why: 'Then you would not see the pens at all.' }
      ],
      clues: [
        'What is in the file behind the glue, and what behind the pens?',
        'Type <code>[int]\'\'</code>. Did you expect an error?',
        'Look at the text first, before you make a number of it: <code>if ($row.Qty -eq \'\')</code>'
      ],
      cause: '<code>[int]</code> turns an empty text into 0. After that the script could not tell "nobody counted" from "there are none".',
      prevent: 'Test for an empty value before you make it a number, for example with <code>[string]::IsNullOrWhiteSpace($row.Qty)</code>. <b>Why</b> an empty cell often means "unknown", and a 0 is a real answer.',
      lessons: ['data-csv', 'lang-variables'],
      solve: `foreach ($row in Import-Csv -Path .\\count.csv) {
    if ($row.Qty -eq '') {
        Write-Output "$($row.Item): not counted"
    }
    elseif ([int]$row.Qty -eq 0) {
        Write-Output "$($row.Item): sold out"
    }
    else {
        Write-Output "$($row.Item): $($row.Qty) left"
    }
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\count.csv) {
    if ([string]::IsNullOrWhiteSpace($row.Qty)) { "$($row.Item): not counted"; continue }
    if ([int]$row.Qty -eq 0) { "$($row.Item): sold out" } else { "$($row.Item): $($row.Qty) left" }
}`,
        `foreach ($row in Import-Csv -Path .\\count.csv) {
    if (-not $row.Qty) { "$($row.Item): not counted" }
    elseif ($row.Qty -eq '0') { "$($row.Item): sold out" }
    else { "$($row.Item): $($row.Qty) left" }
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\count.csv) {
    if ([int]$row.Qty -eq 0) { "$($row.Item): sold out" }
    elseif ($row.Qty -eq '') { "$($row.Item): not counted" }
    else { "$($row.Item): $($row.Qty) left" }
}`,
        `foreach ($row in Import-Csv -Path .\\count.csv) {
    if ($null -eq $row.Qty) { "$($row.Item): not counted" }
    elseif ([int]$row.Qty -eq 0) { "$($row.Item): sold out" }
    else { "$($row.Item): $($row.Qty) left" }
}`,
        `foreach ($row in Import-Csv -Path .\\count.csv) {
    if (-not [int]$row.Qty) { "$($row.Item): not counted" }
    else { "$($row.Item): $($row.Qty) left" }
}`
      ]
    },
    {
      id: 'five-visitors', level: 'i', title: 'Three visitors are counted as five',
      report: 'Anna and Ben both came twice, and Carla once. That is three people. The script says five, although it uses a command for unique values.',
      name: 'visitors.ps1', files: { 'visits.txt': 'Anna\nBen\nAnna\nCarla\nBen' }, look: ['Get-Content .\\visits.txt', '1, 1, 2, 1 | Get-Unique'],
      script: `$visitors = @(Get-Content -Path .\\visits.txt | Get-Unique)

Write-Output "$($visitors.Count) visitors"`,
      goals: [
        { text: 'It says <code>3 visitors</code>', test: (r) => advice(r) === '3 visitors' },
        { text: 'On another day there were two: <code>2 visitors</code>', files: { 'visits.txt': 'Dora\nEmil\nDora\nDora' }, test: (r) => advice(r) === '2 visitors' }
      ],
      suspects: [
        { text: 'There are spaces behind some names', why: 'There are none. Look for Anna: both lines are the same.' },
        { text: '<code>@( )</code> adds the double names again', why: 'It only makes sure that you have a list. It adds nothing.' },
        { text: '<code>Get-Unique</code> only looks at the line right before', right: true, why: 'Between the first Anna and the second one there is Ben. So the second Anna is not seen as a double.' }
      ],
      clues: [
        'Type <code>1, 1, 2, 1 | Get-Unique</code>. Which 1 is taken out, and which one stays?',
        'Read the synopsis in <code>Get-Help Get-Unique</code> (on your own computer, run <code>Update-Help</code> once first). What kind of list does it want?',
        'Put the names in order first. Then the doubles stand next to each other.'
      ],
      cause: '<code>Get-Unique</code> compares each line only with the one before it. It is made for a sorted list, and this list is in the order in which people came.',
      prevent: 'Use <code>Sort-Object -Unique</code>, or sort before <code>Get-Unique</code>. <b>Why</b> when doubles happen to stand next to each other it works, so a short test can look fine.',
      lessons: ['pipe-filter-sort-select', 'pipe-group-measure'],
      solve: `$visitors = @(Get-Content -Path .\\visits.txt | Sort-Object | Get-Unique)

Write-Output "$($visitors.Count) visitors"`,
      alts: [
        `$visitors = @(Get-Content -Path .\\visits.txt | Sort-Object -Unique)
"$($visitors.Count) visitors"`,
        `$visitors = @(Get-Content -Path .\\visits.txt | Select-Object -Unique)
"$($visitors.Count) visitors"`,
        `$visitors = @(Get-Content -Path .\\visits.txt | Group-Object)
"$($visitors.Count) visitors"`
      ],
      traps: [
        `$visitors = @(Get-Content -Path .\\visits.txt | Get-Unique | Sort-Object)
"$($visitors.Count) visitors"`,
        `$visitors = @(Get-Content -Path .\\visits.txt)
"$($visitors.Count) visitors"`
      ]
    },
    {
      id: 'zero-degrees', level: 'i', title: 'At 0 degrees the thermometer is "broken"',
      report: 'In Madrid the thermometer is broken, so there is no number. In Paris it is exactly 0 degrees. The script says "no data" for both.',
      name: 'weather.ps1', files: { 'weather.csv': 'City,Temp\nOslo,-3\nParis,0\nMadrid,\nRome,12' }, look: ['Import-Csv .\\weather.csv', 'if (0) { \'yes\' } else { \'no\' }', '$null -eq 0'],
      script: `foreach ($row in Import-Csv -Path .\\weather.csv) {
    $temp = $null
    if ($row.Temp -ne '') { $temp = [int]$row.Temp }

    if ($temp) {
        Write-Output "$($row.City): $temp degrees"
    }
    else {
        Write-Output "$($row.City): no data"
    }
}`,
      goals: [
        { text: 'Oslo is -3, Paris is 0 and Rome is 12 degrees. Madrid has no data.', test: (r) => advice(r) === 'Oslo: -3 degrees|Paris: 0 degrees|Madrid: no data|Rome: 12 degrees' },
        { text: 'It is also right on another day: Oslo no data, Rome 0 degrees.', files: { 'weather.csv': 'City,Temp\nOslo,\nRome,0' }, test: (r) => advice(r) === 'Oslo: no data|Rome: 0 degrees' }
      ],
      suspects: [
        { text: 'The value for Paris is missing in the file', why: 'Look at the file: there is a 0 behind Paris.' },
        { text: 'The number 0 counts as false', right: true, why: '<code>if ($temp)</code> does not ask "is there a value?". It asks "is this true?", and 0 is not.' },
        { text: '<code>[int]</code> cannot handle numbers below zero', why: 'It can: Oslo has -3, and that one is right.' }
      ],
      clues: [
        'Which value does Paris have, and what is special about it?',
        'Type <code>if (0) { \'yes\' } else { \'no\' }</code>.',
        'Ask what you really want to know: is there anything in it? <code>if ($null -ne $temp)</code>'
      ],
      cause: '<code>if ($temp)</code> treats 0 the same as nothing. For Paris there was a value, only it was the one number that counts as false.',
      prevent: 'Test with <code>$null -ne $temp</code> when 0 is a normal value. <b>Why</b> the short form works for all other numbers, so you only see it on a day with exactly 0.',
      lessons: ['lang-null-left', 'lang-comparison'],
      solve: `foreach ($row in Import-Csv -Path .\\weather.csv) {
    $temp = $null
    if ($row.Temp -ne '') { $temp = [int]$row.Temp }

    if ($null -ne $temp) {
        Write-Output "$($row.City): $temp degrees"
    }
    else {
        Write-Output "$($row.City): no data"
    }
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\weather.csv) {
    if ($row.Temp -ne '') { "$($row.City): $($row.Temp) degrees" } else { "$($row.City): no data" }
}`,
        `foreach ($row in Import-Csv -Path .\\weather.csv) {
    if ([string]::IsNullOrWhiteSpace($row.Temp)) { "$($row.City): no data"; continue }
    "$($row.City): $([int]$row.Temp) degrees"
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\weather.csv) {
    $temp = [int]$row.Temp
    if ($null -ne $temp) { "$($row.City): $temp degrees" } else { "$($row.City): no data" }
}`,
        `foreach ($row in Import-Csv -Path .\\weather.csv) {
    $temp = $null
    if ($row.Temp -ne '') { $temp = [int]$row.Temp }
    if ($temp -gt 0) { "$($row.City): $temp degrees" } else { "$($row.City): no data" }
}`,
        `foreach ($row in Import-Csv -Path .\\weather.csv) {
    $temp = $null
    if ($row.Temp -ne '') { $temp = [int]$row.Temp }
    if ($temp -ne 0) { "$($row.City): $temp degrees" } else { "$($row.City): no data" }
}`
      ]
    },
    {
      id: 'all-early', level: 'i', title: 'We swapped the shifts, and now everybody is early',
      report: 'Next week early becomes late, and late becomes early. After the script everybody has the early shift, and nobody is there in the evening.',
      name: 'swap-shifts.ps1', files: { 'plan.txt': 'Anna: early\nBen: late\nCarla: early' }, look: ['Get-Content .\\plan.txt', '\'early\' -replace \'early\', \'late\'', '\'early\' -replace \'early\', \'late\' -replace \'late\', \'early\''],
      script: `foreach ($line in Get-Content -Path .\\plan.txt) {
    $line = $line -replace 'early', 'late'
    $line = $line -replace 'late', 'early'
    Write-Output $line
}`,
      goals: [
        { text: 'Anna and Carla are late, Ben is early.', test: (r) => advice(r) === 'Anna: late|Ben: early|Carla: late' },
        { text: 'It also works for another plan: Dora early, Emil late.', files: { 'plan.txt': 'Dora: late\nEmil: early' }, test: (r) => advice(r) === 'Dora: early|Emil: late' }
      ],
      suspects: [
        { text: 'The second line also changes what the first line just made', right: true, why: 'Early becomes late, and one line later that late becomes early again. In the end there is only early.' },
        { text: '<code>-replace</code> only changes the first match', why: 'It changes all matches. And there is only one in every line.' },
        { text: 'The first <code>-replace</code> does nothing', why: 'It does its work. Put <code>Write-Output $line</code> right below it, and you see late.' }
      ],
      clues: [
        'Follow Anna by hand. What does the line say after the first <code>-replace</code>, and after the second one?',
        'After the first step you cannot tell the new late from the old late any more.',
        'Go through a third word that is not in the file, or decide with <code>if</code> which of the two you need.'
      ],
      cause: 'The two changes run one after the other. The second one could not see which "late" was old and which was new, so it turned all of them into "early".',
      prevent: 'To swap two words, change the first one into something in between, or choose with <code>if</code> and <code>else</code>. <b>Why</b> each <code>-replace</code> works on the result of the one before, not on the original text.',
      lessons: ['data-strings', 'lang-regex'],
      solve: `foreach ($line in Get-Content -Path .\\plan.txt) {
    if ($line -match 'early') {
        $line = $line -replace 'early', 'late'
    }
    else {
        $line = $line -replace 'late', 'early'
    }
    Write-Output $line
}`,
      alts: [
        `foreach ($line in Get-Content -Path .\\plan.txt) {
    $line = $line -replace 'early', '#'
    $line = $line -replace 'late', 'early'
    $line = $line -replace '#', 'late'
    $line
}`,
        `$swap = @{ early = 'late'; late = 'early' }
foreach ($line in Get-Content -Path .\\plan.txt) {
    $name, $shift = $line -split ': '
    "$($name): $($swap[$shift])"
}`
      ],
      traps: [
        `foreach ($line in Get-Content -Path .\\plan.txt) {
    $line = $line -replace 'late', 'early'
    $line = $line -replace 'early', 'late'
    $line
}`,
        `foreach ($line in Get-Content -Path .\\plan.txt) {
    if ($line -match 'early') { $line = $line -replace 'early', 'late' }
    if ($line -match 'late') { $line = $line -replace 'late', 'early' }
    $line
}`
      ]
    },
    {
      id: 'both-files', level: 'i', title: 'A parameter called "and"?',
      report: 'I only want to start when both files are there. I get an error about a parameter "and", and then nothing happens, no "start" and no "wait".',
      name: 'both-files.ps1', files: { 'oslo.csv': 'Item,Qty\nGlue,5', 'rome.csv': 'Item,Qty\nGlue,2' }, look: ['Test-Path .\\oslo.csv', 'Get-Help Test-Path'],
      script: `if (Test-Path .\\oslo.csv -and Test-Path .\\rome.csv) {
    Write-Output 'start'
}
else {
    Write-Output 'wait'
}`,
      goals: [
        { text: 'Both files are there, so it says <code>start</code>, without an error.', test: (r) => r.ok && advice(r) === 'start' },
        { text: 'When Rome is missing it says <code>wait</code>', files: { 'oslo.csv': 'Item,Qty\nGlue,5' }, test: (r) => r.ok && advice(r) === 'wait' },
        { text: 'When Oslo is missing it also says <code>wait</code>', files: { 'rome.csv': 'Item,Qty\nGlue,2' }, test: (r) => r.ok && advice(r) === 'wait' }
      ],
      suspects: [
        { text: '<code>-and</code> does not exist in PowerShell', why: 'It does. It only has to stand between two answers.' },
        { text: 'One of the two files is missing', why: 'Both files are there. And this error comes before PowerShell looks for any file.' },
        { text: '<code>Test-Path</code> takes <code>-and</code> for one of its own parameters', right: true, why: 'Everything behind a command belongs to that command, until something ends it. And a word with a dash in front looks like a parameter.' }
      ],
      clues: [
        'Read the error again. Which command is complaining?',
        'How can PowerShell know where the first <code>Test-Path</code> ends?',
        'Put each command in brackets of its own: <code>(Test-Path ...) -and (Test-Path ...)</code>'
      ],
      cause: 'Without brackets the first <code>Test-Path</code> goes on to the end of the line. It found <code>-and</code>, took it for a parameter, and does not have one with that name.',
      prevent: 'Put brackets around a command when you use its answer in a test. <b>Why</b> the brackets say "run this first, and go on with the answer". That also goes for <code>-eq</code> and <code>-gt</code>.',
      lessons: ['lang-comparison', 'fs-paths'],
      solve: `if ((Test-Path -Path .\\oslo.csv) -and (Test-Path -Path .\\rome.csv)) {
    Write-Output 'start'
}
else {
    Write-Output 'wait'
}`,
      alts: [
        `$oslo = Test-Path -Path .\\oslo.csv
$rome = Test-Path -Path .\\rome.csv
if ($oslo -and $rome) { 'start' } else { 'wait' }`,
        `if ((Test-Path -Path .\\oslo.csv, .\\rome.csv) -contains $false) { 'wait' } else { 'start' }`
      ],
      traps: [
        `if ((Test-Path -Path .\\oslo.csv) -or (Test-Path -Path .\\rome.csv)) { 'start' } else { 'wait' }`,
        `if (Test-Path -Path .\\oslo.csv, .\\rome.csv) { 'start' } else { 'wait' }`,
        `if ((Test-Path .\\oslo.csv -and Test-Path .\\rome.csv)) { 'start' } else { 'wait' }`
      ]
    },
    {
      id: 'next-month', level: 'i', title: 'One month later is a day too early',
      report: 'A book is lent for one month. Lent on 15 January means back on 15 February. The script says 14 February, and people get a reminder too early.',
      name: 'due-dates.ps1', files: { 'loans.csv': 'Name,Start\nAnna,2026-01-15\nBen,2026-04-10' }, look: ['Import-Csv .\\loans.csv', '([datetime]\'2026-01-15\').AddDays(30)', '([datetime]\'2026-01-15\').AddMonths(1)'],
      script: `foreach ($row in Import-Csv -Path .\\loans.csv) {
    $back = ([datetime]$row.Start).AddDays(30)
    Write-Output "$($row.Name): $($back.ToString('yyyy-MM-dd'))"
}`,
      goals: [
        { text: 'Anna has to be back on 2026-02-15 and Ben on 2026-05-10.', test: (r) => advice(r) === 'Anna: 2026-02-15|Ben: 2026-05-10' },
        { text: 'It is also right in a short month: 10 February becomes 10 March.', files: { 'loans.csv': 'Name,Start\nCarla,2026-02-10' }, test: (r) => advice(r) === 'Carla: 2026-03-10' }
      ],
      suspects: [
        { text: 'The start day is counted twice', why: 'It is not counted at all: 30 days after the 15th of January is the 14th of February.' },
        { text: 'A month does not always have 30 days', right: true, why: 'January has 31, so 30 days is one day short of a month. April does have 30 days, and there it is right.' },
        { text: '<code>yyyy-MM-dd</code> mixes up day and month', why: 'The day and the month are in the right place. Only the day is one too low.' }
      ],
      clues: [
        'Ben has the right date, and Anna does not. What is different about their months?',
        'How many days does January have? And February?',
        'Dates have more than one method to add something: <code>.AddDays()</code>, <code>.AddMonths()</code>, <code>.AddYears()</code>.'
      ],
      cause: '<code>.AddDays(30)</code> adds 30 days, whatever the month. That is only the same as one month when the month has 30 days.',
      prevent: 'Use <code>.AddMonths(1)</code> when you mean a month. <b>Why</b> it knows how long each month is. After 31 January it gives the last day of February, because there is no 31 February.',
      lessons: ['data-dates'],
      solve: `foreach ($row in Import-Csv -Path .\\loans.csv) {
    $back = ([datetime]$row.Start).AddMonths(1)
    Write-Output "$($row.Name): $($back.ToString('yyyy-MM-dd'))"
}`,
      alts: [
        `foreach ($row in Import-Csv -Path .\\loans.csv) {
    $start = [datetime]$row.Start
    $back = Get-Date -Date $start.AddMonths(1) -Format 'yyyy-MM-dd'
    "$($row.Name): $back"
}`,
        `Import-Csv -Path .\\loans.csv | ForEach-Object {
    '{0}: {1:yyyy-MM-dd}' -f $_.Name, ([datetime]$_.Start).AddMonths(1)
}`
      ],
      traps: [
        `foreach ($row in Import-Csv -Path .\\loans.csv) {
    $back = ([datetime]$row.Start).AddDays(31)
    "$($row.Name): $($back.ToString('yyyy-MM-dd'))"
}`,
        `foreach ($row in Import-Csv -Path .\\loans.csv) {
    $back = ([datetime]$row.Start).AddDays(28)
    "$($row.Name): $($back.ToString('yyyy-MM-dd'))"
}`
      ]
    },
    {
      id: 'no-winner', level: 'i', title: 'And the winner is ... nobody',
      report: 'Ben has the most votes. The script adds them up without an error, and then says "Winner:" with nothing behind it.',
      name: 'winner.ps1', files: { 'votes.txt': 'Anna\nBen\nBen\nCarla\nBen\nAnna' }, look: ['Get-Content .\\votes.txt', '$h = @{ a = 1; b = 2 }; @($h | Sort-Object Value).Count', '$h = @{ a = 1; b = 2 }; @($h.GetEnumerator() | Sort-Object Value).Count'],
      script: `$votes = @{}

foreach ($name in Get-Content -Path .\\votes.txt) {
    $votes[$name] += 1
}

$best = $votes | Sort-Object -Property Value -Descending | Select-Object -First 1
Write-Output "Winner: $($best.Key)"`,
      goals: [
        { text: 'It says <code>Winner: Ben</code>', test: (r) => advice(r) === 'Winner: Ben' },
        { text: 'In the next round Dora wins.', files: { 'votes.txt': 'Emil\nDora\nDora' }, test: (r) => advice(r) === 'Winner: Dora' }
      ],
      suspects: [
        { text: 'The votes are not counted', why: 'They are. Put <code>$votes</code> on a line of its own below the loop, and you see a 3, a 2 and a 1, in any order.' },
        { text: '<code>-Descending</code> puts the lowest first', why: 'It puts the highest first, and that is what you want here.' },
        { text: 'The hashtable goes through the pipeline as one thing', right: true, why: 'There is nothing to sort: <code>Sort-Object</code> gets one object, the whole table, and passes it on.' }
      ],
      clues: [
        'How many things does <code>Sort-Object</code> get? Try the second and the third command below the terminal.',
        'A list is handed over item by item. A hashtable is not.',
        '<code>.GetEnumerator()</code> gives you the pairs one by one, each with a <code>Key</code> and a <code>Value</code>.'
      ],
      cause: 'PowerShell sends a hashtable through the pipeline in one piece. So nothing was sorted, <code>$best</code> was the whole table, and that has no entry called "Key".',
      prevent: 'Write <code>$votes.GetEnumerator()</code> before you sort or filter a hashtable. <b>Why</b> the table looks like a list of rows on the screen, but the pipeline sees one object.',
      lessons: ['lang-arrays-hashtables', 'pipe-filter-sort-select'],
      solve: `$votes = @{}

foreach ($name in Get-Content -Path .\\votes.txt) {
    $votes[$name] += 1
}

$best = $votes.GetEnumerator() | Sort-Object -Property Value -Descending | Select-Object -First 1
Write-Output "Winner: $($best.Key)"`,
      alts: [
        `$best = Get-Content -Path .\\votes.txt | Group-Object | Sort-Object -Property Count -Descending | Select-Object -First 1
"Winner: $($best.Name)"`,
        `$votes = @{}
foreach ($name in Get-Content -Path .\\votes.txt) { $votes[$name] += 1 }
$best = $votes.Keys | Sort-Object -Property { $votes[$_] } -Descending | Select-Object -First 1
"Winner: $best"`
      ],
      traps: [
        `$votes = @{}
foreach ($name in Get-Content -Path .\\votes.txt) { $votes[$name] += 1 }
$best = $votes.GetEnumerator() | Sort-Object -Property Key -Descending | Select-Object -First 1
"Winner: $($best.Key)"`,
        `$votes = @{}
foreach ($name in Get-Content -Path .\\votes.txt) { $votes[$name] += 1 }
$best = $votes.Values | Sort-Object -Descending | Select-Object -First 1
"Winner: $best"`
      ]
    },
    /* ---------- advanced ---------- */
    {
      id: 'last-price', level: 'a', title: 'Three prices go in, one comes out',
      report: 'I pipe our price list into a function that adds 10% tax. I get one number back. It is the right number, but only for the last price.',
      name: 'add-tax.ps1', files: { 'prices.csv': 'Item,Price\nPaper,10\nPens,20\nGlue,30' }, look: ['(Import-Csv .\\prices.csv).Price'],
      script: `function Add-Tax {
    param(
        [Parameter(ValueFromPipeline)]
        [double]$Price
    )
    [math]::Round($Price * 1.1, 2)
}

$prices = (Import-Csv -Path .\\prices.csv).Price
$prices | Add-Tax`,
      goals: [
        { text: 'All three prices come back with tax: 11, 22 and 33.', test: (r) => r.ok && r.text.trim().split(/\s+/).join() === '11,22,33' },
        { text: 'It also works for a list of four.', files: { 'prices.csv': 'Item,Price\nPaper,100\nPens,20\nGlue,30\nRulers,50' }, test: (r) => r.ok && r.text.trim().split(/\s+/).join() === '110,22,33,55' }
      ],
      suspects: [
        { text: '<code>Import-Csv</code> only reads the last line', why: 'Run <code>(Import-Csv .\\prices.csv).Price</code>. You get all three.' },
        { text: '<code>[math]::Round()</code> stops the pipeline', why: 'It rounds one number and does nothing else.' },
        { text: 'The body of the function runs only once, at the end', right: true, why: 'Without a <code>process</code> block, the whole body counts as the <code>end</code> block. By then <code>$Price</code> holds the last value.' }
      ],
      clues: [
        'Put <code>Write-Host "I run"</code> in the function. How often do you see it?',
        'A function can have three parts: <code>begin</code>, <code>process</code> and <code>end</code>. Which one runs for each object?',
        'Put the calculation inside <code>process { }</code>.'
      ],
      cause: 'The function takes pipeline input but has no <code>process</code> block. PowerShell handed over all prices one after another, and ran the body once, after the last one.',
      prevent: 'Write a <code>process</code> block in every function that takes pipeline input. <b>Why</b> with a single object it works without one, so a quick test does not show the problem.',
      lessons: ['fn-advanced', 'pipe-binding'],
      solve: `function Add-Tax {
    param(
        [Parameter(ValueFromPipeline)]
        [double]$Price
    )
    process {
        [math]::Round($Price * 1.1, 2)
    }
}

$prices = (Import-Csv -Path .\\prices.csv).Price
$prices | Add-Tax`,
      alts: [
        `function Add-Tax {
    param([double]$Price)
    [math]::Round($Price * 1.1, 2)
}
$prices = (Import-Csv -Path .\\prices.csv).Price
$prices | ForEach-Object { Add-Tax -Price $_ }`,
        `function Add-Tax {
    param([double]$Price)
    [math]::Round($Price * 1.1, 2)
}
foreach ($p in (Import-Csv -Path .\\prices.csv).Price) { Add-Tax $p }`
      ],
      traps: [
        `function Add-Tax {
    param(
        [Parameter(ValueFromPipeline)]
        [double]$Price
    )
    end {
        [math]::Round($Price * 1.1, 2)
    }
}
$prices = (Import-Csv -Path .\\prices.csv).Price
$prices | Add-Tax`,
        `function Add-Tax {
    param(
        [Parameter(ValueFromPipeline)]
        [double[]]$Price
    )
    foreach ($p in $Price) { [math]::Round($p * 1.1, 2) }
}
$prices = (Import-Csv -Path .\\prices.csv).Price
$prices | Add-Tax`
      ]
    },
    {
      id: 'quiet-total', level: 'a', title: 'The total is too low, and nobody complains',
      report: 'We have two shops, north and south. The total looks far too low this month. The script shows no error at all.',
      name: 'sales-total.ps1', files: { 'north.csv': 'Day,Amount\nMon,100\nTue,150', 'south.csv': 'Day,Amount\nMon,300\nTue,200' }, look: ['Get-ChildItem *.csv', 'Import-Csv .\\south.csv'],
      script: `$ErrorActionPreference = 'SilentlyContinue'
$total = 0

foreach ($shop in 'north', 'sout') {
    foreach ($row in Import-Csv -Path ".\\$shop.csv") {
        $total += [int]$row.Amount
    }
}
Write-Output "Total sales: $total"`,
      goals: [
        { text: 'With both files it says <code>Total sales: 750</code>', test: (r) => has(r, /^Total sales: 750\s*$/m) },
        { text: 'If <code>south.csv</code> is missing, you can see that on the screen.', files: { 'north.csv': 'Day,Amount\nMon,100\nTue,150' }, test: (r) => /south/i.test(r.screen) }
      ],
      suspects: [
        { text: 'Errors are hidden, so a wrong file name goes unnoticed', right: true, why: 'The first line hides every error that does not stop the script. The typing mistake in the shop name causes one, and you never see it.' },
        { text: 'The amounts are added as text', why: '<code>[int]</code> turns them into numbers. And <code>$total</code> starts as the number 0, so PowerShell would add numbers anyway.' },
        { text: '<code>$total</code> starts again at 0 for each shop', why: 'It is set once, before the loop.' }
      ],
      clues: [
        'What is 100 + 150? So one shop is missing.',
        'Remove the first line and run the script again. Now PowerShell tells you what is wrong.',
        'Correct the name, and do not put the first line back. The next missing file should be visible too.'
      ],
      cause: 'There was no file called sout.csv. <code>$ErrorActionPreference = \'SilentlyContinue\'</code> hid that error, and the script added up what was left.',
      prevent: 'Do not hide errors for a whole script. If one file may be missing, check for it with <code>Test-Path</code> first. <b>Why</b> a hidden error does not go away. It turns into a wrong number that looks right.',
      lessons: ['err-erroraction-pref', 'err-get-error'],
      solve: `$total = 0

foreach ($shop in 'north', 'south') {
    foreach ($row in Import-Csv -Path ".\\$shop.csv") {
        $total += [int]$row.Amount
    }
}
Write-Output "Total sales: $total"`,
      alts: [
        `$ErrorActionPreference = 'Stop'
$total = 0
foreach ($shop in 'north', 'south') {
    foreach ($row in Import-Csv -Path ".\\$shop.csv") { $total += [int]$row.Amount }
}
Write-Output "Total sales: $total"`,
        `$total = 0
foreach ($shop in 'north', 'south') {
    if (-not (Test-Path -Path ".\\$shop.csv")) { Write-Warning "No file for $shop"; continue }
    foreach ($row in Import-Csv -Path ".\\$shop.csv") { $total += [int]$row.Amount }
}
Write-Output "Total sales: $total"`
      ],
      traps: [
        `$ErrorActionPreference = 'SilentlyContinue'
$total = 0
foreach ($shop in 'north', 'south') {
    foreach ($row in Import-Csv -Path ".\\$shop.csv") { $total += [int]$row.Amount }
}
Write-Output "Total sales: $total"`,
        `$total = 0
foreach ($shop in 'north', 'sout') {
    foreach ($row in Import-Csv -Path ".\\$shop.csv") { $total += [int]$row.Amount }
}
Write-Output "Total sales: $total"`
      ]
    },
    {
      id: 'full-disk', level: 'a', title: 'The disk is nearly full, and there is no alarm',
      report: 'web01 has 8 GB left. The script should warn below 10 GB. It prints nothing at all.',
      name: 'disk-alarm.ps1', files: { 'servers.xml': '<servers>\n  <server name="web01" free="8" />\n  <server name="web02" free="250" />\n  <server name="db01" free="35" />\n</servers>' }, look: ['Get-Content .\\servers.xml'],
      script: `[xml]$doc = Get-Content -Path .\\servers.xml -Raw

foreach ($server in $doc.servers.server) {
    if ($server.free -lt 10) {
        Write-Output "$($server.name) is low: $($server.free) GB"
    }
}`,
      goals: [
        { text: 'It warns about web01, and about no other server.', test: (r) => inOrder(r, ['web01', 'web02', 'db01'], ['web01']) },
        { text: 'With other numbers it warns about web02 and db01 only.', files: { 'servers.xml': '<servers>\n  <server name="web01" free="100" />\n  <server name="web02" free="9" />\n  <server name="db01" free="3" />\n</servers>' }, test: (r) => inOrder(r, ['web01', 'web02', 'db01'], ['web02', 'db01']) }
      ],
      suspects: [
        { text: 'The path to the servers in the XML is wrong', why: 'Load the file in the terminal and try <code>$doc.servers.server</code>. All three are there.' },
        { text: '<code>8 -lt 10</code> is compared as text', right: true, why: 'Values from XML are text. The left side decides, so 10 becomes text as well, and "8" comes after "1".' },
        { text: 'The limit must be 10GB, not 10', why: 'The file holds plain numbers that already mean GB.' }
      ],
      clues: [
        'Add a line that shows <code>$server.free -lt 10</code> for each server. All False?',
        'Add <code>$server.free.GetType().Name</code>. What type is it?',
        'The value on the left decides how two values are compared. Turn it into a number.'
      ],
      cause: 'XML attributes are always text. PowerShell converts the right side to the type of the left side, so it compared the texts "8" and "10". Letter by letter, "8" is bigger.',
      prevent: 'Convert values from XML, CSV or user input before you compare them. <b>Why</b> an alarm that stays silent looks exactly like a healthy server.',
      lessons: ['data-xml', 'lang-comparison'],
      solve: `[xml]$doc = Get-Content -Path .\\servers.xml -Raw

foreach ($server in $doc.servers.server) {
    if ([int]$server.free -lt 10) {
        Write-Output "$($server.name) is low: $($server.free) GB"
    }
}`,
      alts: [
        `[xml]$doc = Get-Content -Path .\\servers.xml -Raw
foreach ($server in $doc.servers.server) {
    if (10 -gt $server.free) { "$($server.name) is low: $($server.free) GB" }
}`,
        `[xml]$doc = Get-Content -Path .\\servers.xml -Raw
foreach ($server in $doc.SelectNodes('//server[@free < 10]')) { "$($server.name) is low: $($server.free) GB" }`,
        `[xml]$doc = Get-Content -Path .\\servers.xml -Raw
$doc.servers.server | Where-Object { [double]$_.free -lt 10 } | ForEach-Object { "$($_.name) is low: $($_.free) GB" }`
      ],
      traps: [
        `[xml]$doc = Get-Content -Path .\\servers.xml -Raw
foreach ($server in $doc.servers.server) {
    if ($server.free -lt [int]10) { "$($server.name) is low: $($server.free) GB" }
}`,
        `[xml]$doc = Get-Content -Path .\\servers.xml -Raw
foreach ($server in $doc.servers.server) {
    if ($server.free -gt 10) { "$($server.name) is low: $($server.free) GB" }
}`
      ]
    },
    {
      id: 'greedy-name', level: 'a', title: 'The item name swallows the rest of the line',
      report: 'I pull the item out of each order line. I get the item, and then half the line behind it.',
      name: 'order-items.ps1', files: { 'orders.log': '10:02 item="Paper" shop="north"\n10:09 item="Pens" shop="south"' }, look: ['Get-Content .\\orders.log'],
      script: `foreach ($line in Get-Content -Path .\\orders.log) {
    if ($line -match 'item="(.*)"') {
        Write-Output "Item: $($Matches[1])"
    }
}`,
      goals: [
        { text: 'It prints <code>Item: Paper</code> and <code>Item: Pens</code>', test: (r) => r.text.trim().split(/\s*\n/).join() === 'Item: Paper,Item: Pens' },
        { text: 'It also gets names with a space, wherever they are in the line.', files: { 'orders.log': '11:15 item="Blue pens" shop="north"\n11:20 shop="south" item="Glue"' }, test: (r) => r.text.trim().split(/\s*\n/).join() === 'Item: Blue pens,Item: Glue' }
      ],
      suspects: [
        { text: '<code>$Matches[1]</code> is the whole line', why: 'The whole match is <code>$Matches[0]</code>. Number 1 is the part inside the brackets.' },
        { text: '<code>-match</code> only finds one word', why: 'It finds whatever the pattern allows. Here the pattern allows too much.' },
        { text: '<code>.*</code> takes as much as it can', right: true, why: 'It runs on to the last quote in the line, not to the next one.' }
      ],
      clues: [
        'Look at where the result stops. Which quote is that, the first one after the item or the last one in the line?',
        '<code>.*</code> is greedy: it takes as much as possible. There is a way to make it take as little as possible.',
        'Add a <code>?</code> behind the star, or say "anything but a quote": <code>[^"]*</code>.'
      ],
      cause: '<code>.*</code> matches as many characters as it can. The pattern still fits when it ends at the last quote of the line, so that is where it stopped.',
      prevent: 'Use <code>.*?</code> or <code>[^"]*</code> when you want the text up to the next quote. <b>Why</b> the greedy version works in every test line that has only one pair of quotes.',
      lessons: ['lang-regex', 'data-strings'],
      solve: `foreach ($line in Get-Content -Path .\\orders.log) {
    if ($line -match 'item="(.*?)"') {
        Write-Output "Item: $($Matches[1])"
    }
}`,
      alts: [
        `foreach ($line in Get-Content -Path .\\orders.log) {
    if ($line -match 'item="([^"]*)"') { "Item: $($Matches[1])" }
}`,
        `foreach ($line in Get-Content -Path .\\orders.log) {
    if ($line -match 'item="(?<item>[^"]+)"') { "Item: $($Matches.item)" }
}`,
        `foreach ($line in Get-Content -Path .\\orders.log) {
    $name = (($line -split 'item="')[1] -split '"')[0]
    "Item: $name"
}`
      ],
      traps: [
        `foreach ($line in Get-Content -Path .\\orders.log) {
    if ($line -match 'item="(.+)"') { "Item: $($Matches[1])" }
}`,
        `foreach ($line in Get-Content -Path .\\orders.log) {
    if ($line -match 'item="(\\w*)"') { "Item: $($Matches[1])" }
}`,
        `foreach ($line in Get-Content -Path .\\orders.log) {
    if ($line -match 'item="(.*)" shop') { "Item: $($Matches[1])" }
}`
      ]
    },
    {
      id: 'blamed-ben', level: 'a', title: 'Ben gets the blame for the clean-up',
      report: 'The clean-up at 08:09 starts by itself. Nobody touches it. But the report says that Ben did it.',
      name: 'who-did-it.ps1', files: { 'login.log': '08:01 user=anna opened a report\n08:05 user=ben opened the stock\n08:09 clean-up started\n08:12 user=anna closed the report' }, look: ['Get-Content .\\login.log', '\'user=ben\' -match \'user=(\\w+)\'; \'clean-up\' -match \'user=(\\w+)\'; $Matches[1]'],
      script: `foreach ($line in Get-Content -Path .\\login.log) {
    $time = $line.Substring(0, 5)
    $null = $line -match 'user=(\\w+)'
    Write-Output "$time $($Matches[1])"
}`,
      goals: [
        { text: 'Nobody gets the blame for 08:09. You can leave the line out, or write that it has no user.', test: (r) => !has(r, /08:09.*(anna|ben)/) },
        { text: 'The other lines are still right: 08:01 anna, 08:05 ben, 08:12 anna.', test: (r) => has(r, /08:01.*anna/) && has(r, /08:05.*ben/) && has(r, /08:12.*anna/) },
        { text: 'It is also right for a log with two lines in a row without a user.', files: { 'login.log': '09:00 user=carla opened the stock\n09:02 backup started\n09:03 backup done\n09:10 user=dora opened a report' }, test: (r) => has(r, /09:00.*carla/) && has(r, /09:10.*dora/) && !has(r, /09:0[23].*(carla|dora)/) }
      ],
      suspects: [
        { text: 'The pattern also fits the clean-up line', why: 'There is no <code>user=</code> in that line, so the pattern does not fit.' },
        { text: 'When <code>-match</code> finds nothing, <code>$Matches</code> keeps its old value', right: true, why: 'The clean-up line gave no match. <code>$Matches</code> still held Ben from the line before.' },
        { text: 'The lines of the log are read in the wrong order', why: 'The times in the output go up, just like in the file.' }
      ],
      clues: [
        'Which user is on the line just before the clean-up?',
        '<code>-match</code> gives back true or false. What does the script do with that answer?',
        'Only read <code>$Matches</code> when <code>-match</code> said true: put it inside an <code>if</code>.'
      ],
      cause: 'The clean-up line has no user, so <code>-match</code> was false. In that case PowerShell leaves <code>$Matches</code> as it was, and Ben from the line before was still in it.',
      prevent: 'Use <code>$Matches</code> only inside <code>if ($line -match ...)</code>. <b>Why</b> after a failed match you silently get the value of an earlier line, and it looks real.',
      lessons: ['lang-regex', 'data-strings'],
      solve: `foreach ($line in Get-Content -Path .\\login.log) {
    $time = $line.Substring(0, 5)
    if ($line -match 'user=(\\w+)') {
        Write-Output "$time $($Matches[1])"
    }
    else {
        Write-Output "$time (no user)"
    }
}`,
      alts: [
        `foreach ($line in Get-Content -Path .\\login.log) {
    $found = [regex]::Match($line, 'user=(\\w+)')
    "$($line.Substring(0, 5)) $($found.Groups[1].Value)"
}`,
        `foreach ($line in Get-Content -Path .\\login.log) {
    $user = if ($line -match 'user=(\\w+)') { $Matches[1] } else { 'system' }
    "$($line.Substring(0, 5)) $user"
}`
      ],
      traps: [
        `foreach ($line in Get-Content -Path .\\login.log) {
    $null = $line -match 'user=(\\w+)'
    if ($Matches) { "$($line.Substring(0, 5)) $($Matches[1])" }
}`,
        `foreach ($line in Get-Content -Path .\\login.log) {
    $null = $line -match '^\\d\\d:\\d\\d user=(\\w+) '
    "$($line.Substring(0, 5)) $($Matches[1])"
}`
      ]
    },
    {
      id: 'return-goes-on', level: 'a', title: 'I ask for one shop and get three',
      report: 'The function should stop at the first shop with sales of 100 or more. It gives me North, East and West in one go.',
      name: 'find-shop.ps1', files: { 'sales.csv': 'Shop,Sales\nNorth,120\nSouth,80\nEast,950\nWest,400' }, look: ['Import-Csv .\\sales.csv', '1..3 | ForEach-Object { return $_ }'],
      script: `function Find-Shop {
    param($Minimum)

    Import-Csv -Path .\\sales.csv | ForEach-Object {
        if ([int]$_.Sales -ge $Minimum) {
            return $_.Shop
        }
    }
}

$shop = Find-Shop -Minimum 100
Write-Output "First shop: $shop"`,
      goals: [
        { text: 'It says <code>First shop: North</code>, and no other shop.', test: (r) => has(r, /^First shop: North\s*$/m) },
        { text: 'With other sales it says <code>First shop: South</code>', files: { 'sales.csv': 'Shop,Sales\nNorth,20\nSouth,300\nEast,90\nWest,400' }, test: (r) => has(r, /^First shop: South\s*$/m) }
      ],
      suspects: [
        { text: '<code>return</code> only ends the script block of <code>ForEach-Object</code>', right: true, why: 'The block runs again for the next shop. So <code>return</code> means "go on with the next one" here.' },
        { text: '<code>-ge</code> also accepts lower numbers', why: 'It means "this number or more". South with 80 is not in the answer, so the test works.' },
        { text: 'The function runs three times', why: 'It is called once. Put a <code>Write-Host</code> above <code>Import-Csv</code> to check.' }
      ],
      clues: [
        'Type <code>1..3 | ForEach-Object { return $_ }</code>. Does it stop at 1?',
        'The part between <code>{ }</code> after <code>ForEach-Object</code> is a script block of its own. <code>return</code> leaves that block, not the function.',
        'In a <code>foreach ($row in ...)</code> loop there is no such block, and <code>return</code> leaves the function. Or take the first result with <code>Select-Object -First 1</code>.'
      ],
      cause: 'The braces after <code>ForEach-Object</code> are a script block that runs once for each shop. <code>return</code> ended that one run, and the next shop came right after.',
      prevent: 'When you want to stop at the first hit, use the <code>foreach</code> statement, or <code>Select-Object -First 1</code>. <b>Why</b> <code>return</code> looks the same in both loops, but only in the statement does it leave the function.',
      lessons: ['pipe-foreach-three-ways', 'fn-functions'],
      solve: `function Find-Shop {
    param($Minimum)

    foreach ($row in Import-Csv -Path .\\sales.csv) {
        if ([int]$row.Sales -ge $Minimum) {
            return $row.Shop
        }
    }
}

$shop = Find-Shop -Minimum 100
Write-Output "First shop: $shop"`,
      alts: [
        `function Find-Shop {
    param($Minimum)
    Import-Csv -Path .\\sales.csv |
        Where-Object { [int]$_.Sales -ge $Minimum } |
        Select-Object -First 1 -ExpandProperty Shop
}
"First shop: $(Find-Shop -Minimum 100)"`,
        `function Find-Shop {
    param($Minimum)
    Import-Csv -Path .\\sales.csv | ForEach-Object {
        if ([int]$_.Sales -ge $Minimum) { $_.Shop }
    } | Select-Object -First 1
}
"First shop: $(Find-Shop -Minimum 100)"`
      ],
      traps: [
        `function Find-Shop {
    param($Minimum)
    Import-Csv -Path .\\sales.csv | ForEach-Object {
        if ([int]$_.Sales -ge $Minimum) { Write-Output $_.Shop; return }
    }
}
"First shop: $(Find-Shop -Minimum 100)"`,
        `function Find-Shop {
    param($Minimum)
    Import-Csv -Path .\\sales.csv | Select-Object -First 1 -ExpandProperty Shop
}
"First shop: $(Find-Shop -Minimum 100)"`
      ]
    },
    {
      id: 'list-of-one', level: 'a', title: 'The web shop refuses a list of one',
      report: 'The web shop wants a JSON list of the items that are low. On most days it takes our file. Today only the glue is low, and it says: "this is not a list".',
      name: 'low-items.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,250\nGlue,9\nRulers,25' }, look: ['Import-Csv .\\stock.csv', '@(5) | ConvertTo-Json', '@(5, 6) | ConvertTo-Json'],
      script: `$low = @(Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 })

$low | ConvertTo-Json`,
      goals: [
        { text: 'Today the result is a JSON list with one item in it, Glue. A list starts with <code>[</code>', test: (r) => jsonItems(r) === 'Glue' },
        { text: 'With two low items it is one list with both: Paper and Glue.', files: { 'stock.csv': 'Item,Qty\nPaper,12\nGlue,9\nRulers,25' }, test: (r) => jsonItems(r) === 'Paper,Glue' }
      ],
      suspects: [
        { text: '<code>@( )</code> does not make a list when there is only one item', why: 'It does. That part is right: <code>$low</code> is a list with one item.' },
        { text: '<code>ConvertTo-Json</code> needs a higher <code>-Depth</code>', why: 'Depth is about things inside other things. An item with two values is not deep.' },
        { text: 'The pipe takes the list apart', right: true, why: 'A pipe hands over the items one by one. <code>ConvertTo-Json</code> gets one item and cannot know that it came from a list.' }
      ],
      clues: [
        'Type <code>@(5) | ConvertTo-Json</code> and <code>@(5, 6) | ConvertTo-Json</code>. Which one has the square brackets?',
        '<code>$low</code> is a list. But what arrives on the other side of the pipe?',
        'Hand over the list itself, without a pipe: <code>-InputObject</code>. PowerShell 7 also has <code>-AsArray</code>.'
      ],
      cause: 'The pipe took the list apart and passed on one item. From a pipe, <code>ConvertTo-Json</code> normally adds square brackets only when more than one item arrives.',
      prevent: 'Use <code>ConvertTo-Json -InputObject @($list)</code> when the other side needs a list. The <code>@( )</code> keeps it a list, even with one item. <b>Why</b> with a pipe the shape of your file depends on how many items there are today.',
      lessons: ['data-json', 'lang-array-unrolling'],
      solve: `$low = @(Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 })

ConvertTo-Json -InputObject $low`,
      alts: [
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }
$low | ConvertTo-Json -AsArray`,
        `ConvertTo-Json @(Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 })`
      ],
      traps: [
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }
@($low) | ConvertTo-Json`,
        `$low = @(Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 })
'[' + ($low | ConvertTo-Json) + ']'`,
        `$low = Import-Csv -Path .\\stock.csv | Where-Object { [int]$_.Qty -lt 20 }
ConvertTo-Json -InputObject $low`
      ]
    },
    {
      id: 'late-too-soon', level: 'a', title: 'The reminder goes out before the bill is due',
      report: 'It is 1 December 2026. Invoice 1001 is due on 5 December, and the customer already got an angry reminder. Only 1002, from 8 November, is really late.',
      name: 'reminders.ps1', files: { 'invoices.csv': 'Invoice,Due\n1001,05/12/2026\n1002,08/11/2026\n1003,11/01/2027' }, look: ['Import-Csv .\\invoices.csv', '([datetime]\'05/12/2026\').ToString(\'d MMMM yyyy\')'],
      script: `$today = [datetime]'2026-12-01'

foreach ($invoice in Import-Csv -Path .\\invoices.csv) {
    $due = [datetime]$invoice.Due
    if ($due -lt $today) {
        Write-Output "Invoice $($invoice.Invoice) is late"
    }
}`,
      goals: [
        { text: 'Only invoice 1002 is late.', test: (r) => inOrder(r, ['1001', '1002', '1003'], ['1002']) },
        { text: 'It is also right for these: 12 November and 25 November are late, 2 December is not.', files: { 'invoices.csv': 'Invoice,Due\n2001,12/11/2026\n2002,02/12/2026\n2003,25/11/2026' }, test: (r) => inOrder(r, ['2001', '2002', '2003'], ['2001', '2003']) }
      ],
      suspects: [
        { text: '<code>-lt</code> compares the dates as text', why: 'Both sides are real dates here, because of <code>[datetime]</code>.' },
        { text: 'The date of today is wrong in the script', why: 'It is 2026-12-01, that is 1 December. Written like this, there is no doubt which part is the month.' },
        { text: '<code>[datetime]</code> reads the month first', right: true, why: 'For PowerShell, <code>05/12/2026</code> is 12 May. The file means 5 December.' }
      ],
      clues: [
        'Type <code>([datetime]\'05/12/2026\').ToString(\'d MMMM yyyy\')</code>. Which month do you get?',
        'The cast reads month/day/year, also on a computer that shows day/month/year.',
        'Say how the date is written: <code>[datetime]::ParseExact($text, \'dd/MM/yyyy\', [cultureinfo]::InvariantCulture)</code>. The last part makes it work the same on every computer.'
      ],
      cause: 'The file has day/month/year. A <code>[datetime]</code> cast reads month/day/year on every computer, so 5 December became 12 May, and that is long ago.',
      prevent: 'Use <code>ParseExact</code> for dates like 05/12/2026, and write dates in your own files as 2026-12-05. <b>Why</b> up to day 12 you can get a wrong date without any error. Only from day 13 on does PowerShell complain.',
      lessons: ['data-dates', 'data-csv'],
      solve: `$today = [datetime]'2026-12-01'

foreach ($invoice in Import-Csv -Path .\\invoices.csv) {
    $due = [datetime]::ParseExact($invoice.Due, 'dd/MM/yyyy', [cultureinfo]::InvariantCulture)
    if ($due -lt $today) {
        Write-Output "Invoice $($invoice.Invoice) is late"
    }
}`,
      alts: [
        `$today = [datetime]'2026-12-01'
foreach ($invoice in Import-Csv -Path .\\invoices.csv) {
    $day, $month, $year = $invoice.Due -split '/'
    $due = [datetime]"$year-$month-$day"
    if ($due -lt $today) { "Invoice $($invoice.Invoice) is late" }
}`,
        `$today = [datetime]'2026-12-01'
foreach ($invoice in Import-Csv -Path .\\invoices.csv) {
    $due = [datetime]::Parse($invoice.Due, [cultureinfo]'en-AU')
    if ($due -lt $today) { "Invoice $($invoice.Invoice) is late" }
}`
      ],
      traps: [
        `$today = [datetime]'2026-12-01'
foreach ($invoice in Import-Csv -Path .\\invoices.csv) {
    $due = [datetime]::ParseExact($invoice.Due, 'MM/dd/yyyy', [cultureinfo]::InvariantCulture)
    if ($due -lt $today) { "Invoice $($invoice.Invoice) is late" }
}`,
        `foreach ($invoice in Import-Csv -Path .\\invoices.csv) {
    if ($invoice.Due -lt '01/12/2026') { "Invoice $($invoice.Invoice) is late" }
}`
      ]
    },
    {
      id: 'all-ordered', level: 'a', title: 'Everything is already on order, says the script',
      report: 'We only ordered glue and tape. The script says that paper and rulers are on their way too.',
      name: 'on-order.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,5\nGlue,9\nRulers,3\nTape,7', 'orders.csv': 'Item\nGlue\nTape' }, look: ['Import-Csv .\\orders.csv', '1, 2 | ForEach-Object { 8, 9 | ForEach-Object { $_ } }'],
      script: `$orders = Import-Csv -Path .\\orders.csv

$coming = Import-Csv -Path .\\stock.csv | Where-Object {
    $orders | Where-Object { $_.Item -eq $_.Item }
}

foreach ($row in $coming) {
    Write-Output "$($row.Item) is on order"
}`,
      goals: [
        { text: 'It names Glue and Tape, and nothing else.', test: (r) => inOrder(r, ['Paper', 'Glue', 'Rulers', 'Tape'], ['Glue', 'Tape']) },
        { text: 'When only Paper is ordered, it names only Paper.', files: { 'stock.csv': 'Item,Qty\nPaper,5\nGlue,9\nRulers,3\nTape,7', 'orders.csv': 'Item\nPaper' }, test: (r) => inOrder(r, ['Paper', 'Glue', 'Rulers', 'Tape'], ['Paper']) }
      ],
      suspects: [
        { text: 'You cannot put one <code>Where-Object</code> inside another', why: 'You can. You only have to be careful with <code>$_</code>.' },
        { text: 'The inner <code>$_</code> hides the outer one, so an order is compared with itself', right: true, why: 'Inside the inner braces <code>$_</code> is an order, on both sides of <code>-eq</code>. That is true every time.' },
        { text: 'The order file has all four items in it', why: 'Look at the file: only Glue and Tape.' }
      ],
      clues: [
        'Read the comparison out loud: the item of <code>$_</code> equals the item of <code>$_</code>. When is that not true?',
        'There are two pipelines, and each one has its own <code>$_</code>. Inside the inner one you only see the inner one.',
        'Keep the outer one under another name before the inner pipeline starts: <code>$row = $_</code>.'
      ],
      cause: 'Every pipeline sets its own <code>$_</code>. In the inner block it stood for an order on both sides, so each order was equal to itself, and every row of the stock passed.',
      prevent: 'Give the outer item a name, like <code>$row = $_</code>, before you start a pipeline inside a pipeline. Or avoid the second one with <code>-in</code>. <b>Why</b> a comparison of something with itself is true, and gives no error.',
      lessons: ['pipe-filter-sort-select', 'pipe-foreach-three-ways'],
      solve: `$orders = Import-Csv -Path .\\orders.csv

$coming = Import-Csv -Path .\\stock.csv | Where-Object {
    $row = $_
    $orders | Where-Object { $_.Item -eq $row.Item }
}

foreach ($row in $coming) {
    Write-Output "$($row.Item) is on order"
}`,
      alts: [
        `$ordered = Import-Csv -Path .\\orders.csv | Select-Object -ExpandProperty Item
Import-Csv -Path .\\stock.csv | Where-Object { $_.Item -in $ordered } | ForEach-Object { "$($_.Item) is on order" }`,
        `$orders = Import-Csv -Path .\\orders.csv
foreach ($row in Import-Csv -Path .\\stock.csv) {
    if ($orders | Where-Object Item -eq $row.Item) { "$($row.Item) is on order" }
}`
      ],
      traps: [
        `$orders = Import-Csv -Path .\\orders.csv
$coming = Import-Csv -Path .\\stock.csv | Where-Object {
    $orders | Where-Object { $PSItem.Item -eq $_.Item }
}
foreach ($row in $coming) { "$($row.Item) is on order" }`,
        `$orders = Import-Csv -Path .\\orders.csv
$coming = Import-Csv -Path .\\stock.csv | Where-Object { $_.Item -in $orders }
foreach ($row in $coming) { "$($row.Item) is on order" }`
      ]
    },
    {
      id: 'upside-down', level: 'a', title: 'The list starts at the last shelf',
      report: 'I walk along the shelves from A to C. On each shelf I want the biggest pile first. The piles are right, but the list starts at shelf C.',
      name: 'walk-list.ps1', files: { 'stock.csv': 'Item,Shelf,Qty\nPens,B2,100\nPaper,A1,250\nTape,C3,60\nStaples,A1,300\nGlue,C3,90\nRulers,B2,25' }, look: ['Import-Csv .\\stock.csv', 'Import-Csv .\\stock.csv | Sort-Object Shelf'],
      script: `Import-Csv -Path .\\stock.csv |
    Sort-Object -Property Shelf, { [int]$_.Qty } -Descending |
    ForEach-Object { "$($_.Shelf) $($_.Item) $($_.Qty)" }`,
      goals: [
        { text: 'Shelf A1 comes first, then B2, then C3. On each shelf the highest quantity comes first.', test: (r) => inOrder(r, ['Paper', 'Pens', 'Glue', 'Rulers', 'Staples', 'Tape'], ['Staples', 'Paper', 'Pens', 'Rulers', 'Glue', 'Tape']) },
        { text: 'It is also right for another list: Tape, Glue, Pens, Paper.', files: { 'stock.csv': 'Item,Shelf,Qty\nPaper,D4,9\nPens,D4,80\nGlue,A2,70\nTape,A2,200' }, test: (r) => inOrder(r, ['Paper', 'Pens', 'Glue', 'Tape'], ['Tape', 'Glue', 'Pens', 'Paper']) }
      ],
      suspects: [
        { text: '<code>-Descending</code> turns the shelves around as well', right: true, why: 'It counts for everything you sort by, not only for the last thing in the list.' },
        { text: '<code>Sort-Object</code> can only sort by one thing', why: 'It can sort by several. The piles on each shelf are in the right order here.' },
        { text: 'The shelves are sorted as numbers', why: 'A1 and C3 are text. They are sorted as text, only the wrong way round.' }
      ],
      clues: [
        'Take <code>-Descending</code> away and run the script. What is right now, and what is wrong?',
        'You need two directions in one sort: up for the shelf, down for the quantity.',
        'A hashtable can have its own direction: <code>@{ Expression = { [int]$_.Qty }; Descending = $true }</code>.'
      ],
      cause: '<code>-Descending</code> is a switch for the whole sort. It turned the quantities around, and the shelves too.',
      prevent: 'When you need two directions, give each one its own: <code>@{ Expression = ...; Descending = $true }</code>. <b>Why</b> with one <code>-Descending</code> at the end it looks as if it belongs to the last column only.',
      lessons: ['pipe-filter-sort-select', 'pipe-calculated-props'],
      solve: `Import-Csv -Path .\\stock.csv |
    Sort-Object -Property Shelf, @{ Expression = { [int]$_.Qty }; Descending = $true } |
    ForEach-Object { "$($_.Shelf) $($_.Item) $($_.Qty)" }`,
      alts: [
        `Import-Csv -Path .\\stock.csv |
    Sort-Object -Property Shelf, { -[int]$_.Qty } |
    ForEach-Object { "$($_.Shelf) $($_.Item) $($_.Qty)" }`,
        `Import-Csv -Path .\\stock.csv |
    Sort-Object -Property { [int]$_.Qty } -Descending |
    Sort-Object -Property Shelf -Stable |
    ForEach-Object { "$($_.Shelf) $($_.Item) $($_.Qty)" }`,
        `Import-Csv -Path .\\stock.csv | Group-Object -Property Shelf | Sort-Object -Property Name | ForEach-Object {
    $_.Group | Sort-Object -Property { [int]$_.Qty } -Descending
} | ForEach-Object { "$($_.Shelf) $($_.Item) $($_.Qty)" }`
      ],
      traps: [
        `Import-Csv -Path .\\stock.csv |
    Sort-Object -Property Shelf, { [int]$_.Qty } |
    ForEach-Object { "$($_.Shelf) $($_.Item) $($_.Qty)" }`,
        `Import-Csv -Path .\\stock.csv |
    Sort-Object -Property { [int]$_.Qty }, Shelf -Descending |
    ForEach-Object { "$($_.Shelf) $($_.Item) $($_.Qty)" }`
      ]
    },
    {
      id: 'all-good', level: 'a', title: '"All good", with an error in the log',
      report: 'At 08:05 the disk was full, and it is in the log. The script read that log and said: all good.',
      name: 'check-log.ps1', files: { 'jobs.log': '08:01 INFO Started\n08:05 ERROR Disk full\n08:09 INFO Done' }, look: ['Get-Content .\\jobs.log', '(Get-Content .\\jobs.log) -notmatch \'ERROR\''],
      script: `$log = Get-Content -Path .\\jobs.log

if ($log -notmatch 'ERROR') {
    Write-Output 'All good'
}
else {
    Write-Output 'There are errors'
}`,
      goals: [
        { text: 'For this log it says <code>There are errors</code>, and not <code>All good</code>', test: (r) => has(r, /There are errors/) && !has(r, /All good/) },
        { text: 'For a log without errors it says <code>All good</code>', files: { 'jobs.log': '09:00 INFO Started\n09:04 INFO Done' }, test: (r) => has(r, /All good/) && !has(r, /There are errors/) },
        { text: 'For a log with only errors it says <code>There are errors</code>', files: { 'jobs.log': '10:00 ERROR No network\n10:01 ERROR No network' }, test: (r) => has(r, /There are errors/) && !has(r, /All good/) }
      ],
      suspects: [
        { text: '<code>-notmatch</code> minds capital letters', why: 'It does not. And ERROR is written the same way in the log.' },
        { text: 'With a list, <code>-notmatch</code> gives back the lines without an error', right: true, why: 'It does not answer yes or no. It gives you two good lines, and a list of two or more counts as true.' },
        { text: '<code>Get-Content</code> only read the first line', why: 'It reads all three. Type <code>(Get-Content .\\jobs.log).Count</code>.' }
      ],
      clues: [
        'Type <code>(Get-Content .\\jobs.log) -notmatch \'ERROR\'</code>. Do you get True or False, or something else?',
        'The script asks "is there any line without an error?". Which question do you want to ask?',
        'Turn it around: ask with <code>-match</code> if there is a line with an error, and swap the two answers.'
      ],
      cause: 'On the left was a list of lines. Then <code>-notmatch</code> is a filter: it gave back the two lines without an error. That is a list of two, so <code>if</code> took it as true.',
      prevent: 'With a list, ask for the bad lines with <code>-match</code>, and see if there are any. <b>Why</b> <code>-notmatch</code>, <code>-ne</code> and <code>-notlike</code> on a list only filter it, so one good line is usually enough to make <code>if</code> say yes.',
      lessons: ['lang-comparison', 'fs-content'],
      solve: `$log = Get-Content -Path .\\jobs.log

if ($log -match 'ERROR') {
    Write-Output 'There are errors'
}
else {
    Write-Output 'All good'
}`,
      alts: [
        `$log = Get-Content -Path .\\jobs.log -Raw
if ($log -notmatch 'ERROR') { 'All good' } else { 'There are errors' }`,
        `if (Select-String -Path .\\jobs.log -Pattern 'ERROR' -Quiet) { 'There are errors' } else { 'All good' }`,
        `$log = Get-Content -Path .\\jobs.log
if (-not ($log -match 'ERROR')) { 'All good' } else { 'There are errors' }`
      ],
      traps: [
        `$log = Get-Content -Path .\\jobs.log
if ($log -notlike '*ERROR*') { 'All good' } else { 'There are errors' }`,
        `$log = Get-Content -Path .\\jobs.log
if ($log -notcontains 'ERROR') { 'All good' } else { 'There are errors' }`,
        `$log = Get-Content -Path .\\jobs.log
if ($log[0] -notmatch 'ERROR') { 'All good' } else { 'There are errors' }`
      ]
    },
    {
      id: 'copied-sales', level: 'a', title: 'Paris sold exactly as much as Oslo',
      report: 'Paris did not send its file yet, and the script says so. But one line later it says that Paris sold 12, the same number as Oslo.',
      name: 'shop-totals.ps1', files: { 'oslo.csv': 'Item,Qty\nGlue,5\nPens,7', 'rome.csv': 'Item,Qty\nGlue,2' }, look: ['Import-Csv .\\oslo.csv', 'Import-Csv .\\paris.csv'],
      script: `foreach ($shop in 'oslo', 'paris', 'rome') {
    try {
        $rows = Import-Csv -Path ".\\$shop.csv" -ErrorAction Stop
    }
    catch {
        Write-Output "$($shop): no file"
    }

    $total = 0
    foreach ($row in $rows) { $total += [int]$row.Qty }
    Write-Output "$($shop): $total sold"
}`,
      goals: [
        { text: 'Oslo sold 12 and Rome sold 2.', test: (r) => has(r, /^oslo: 12 sold\s*$/m) && has(r, /^rome: 2 sold\s*$/m) },
        { text: 'For Paris it says <code>paris: no file</code>, and no number.', test: (r) => has(r, /^paris: no file\s*$/m) && !has(r, /paris: \d/) },
        { text: 'It is also right when Rome is the one without a file.', files: { 'oslo.csv': 'Item,Qty\nGlue,4', 'paris.csv': 'Item,Qty\nPens,8' }, test: (r) => has(r, /^oslo: 4 sold\s*$/m) && has(r, /^paris: 8 sold\s*$/m) && has(r, /^rome: no file\s*$/m) && !has(r, /rome: \d/) }
      ],
      suspects: [
        { text: '<code>$total</code> is not set back to 0', why: 'It is, for every shop. That is why Rome gets 2, and not 26.' },
        { text: '<code>catch</code> does not work for a missing file', why: 'It worked: the line "no file" comes from there.' },
        { text: '<code>$rows</code> still holds the rows of the shop before', right: true, why: 'When the import fails, nothing is stored in <code>$rows</code>. The rows of Oslo are still there, and the script goes on with them.' }
      ],
      clues: [
        'What is in <code>$rows</code> after the import of Paris failed? Who put it there?',
        '<code>catch</code> writes a message. And then? Where does the script go on?',
        'Skip the rest of this round with <code>continue</code>, inside <code>catch</code>.'
      ],
      cause: 'The import failed before anything was stored, so <code>$rows</code> kept its old value. <code>catch</code> wrote a message, and the script went on with the rows of Oslo.',
      prevent: 'Decide in <code>catch</code> what happens next: <code>continue</code>, <code>return</code> or <code>throw</code>. <b>Why</b> after <code>catch</code> the script simply goes on, and in a loop the variables still hold the values of the round before.',
      lessons: ['err-try-catch', 'err-terminating'],
      solve: `foreach ($shop in 'oslo', 'paris', 'rome') {
    try {
        $rows = Import-Csv -Path ".\\$shop.csv" -ErrorAction Stop
    }
    catch {
        Write-Output "$($shop): no file"
        continue
    }

    $total = 0
    foreach ($row in $rows) { $total += [int]$row.Qty }
    Write-Output "$($shop): $total sold"
}`,
      alts: [
        `foreach ($shop in 'oslo', 'paris', 'rome') {
    try {
        $rows = Import-Csv -Path ".\\$shop.csv" -ErrorAction Stop
        $total = 0
        foreach ($row in $rows) { $total += [int]$row.Qty }
        "$($shop): $total sold"
    }
    catch { "$($shop): no file" }
}`,
        `foreach ($shop in 'oslo', 'paris', 'rome') {
    if (-not (Test-Path -Path ".\\$shop.csv")) { "$($shop): no file"; continue }
    $total = 0
    foreach ($row in Import-Csv -Path ".\\$shop.csv") { $total += [int]$row.Qty }
    "$($shop): $total sold"
}`
      ],
      traps: [
        `foreach ($shop in 'oslo', 'paris', 'rome') {
    $rows = $null
    try { $rows = Import-Csv -Path ".\\$shop.csv" -ErrorAction Stop }
    catch { "$($shop): no file" }
    $total = 0
    foreach ($row in $rows) { $total += [int]$row.Qty }
    "$($shop): $total sold"
}`,
        `foreach ($shop in 'oslo', 'paris', 'rome') {
    try { $rows = Import-Csv -Path ".\\$shop.csv" -ErrorAction Stop }
    catch { "$($shop): no file"; break }
    $total = 0
    foreach ($row in $rows) { $total += [int]$row.Qty }
    "$($shop): $total sold"
}`
      ]
    },
    {
      id: 'blank-list', level: 'a', title: 'The phone list is blank',
      report: 'I wanted the number first and then the name. The script gives me lines with only a &gt; on them.',
      name: 'phone-list.ps1', files: { 'phones.txt': 'Anna 555-0101\nBen 555-0102' }, look: ['Get-Content .\\phones.txt', '"[$1]"', '\'[$1]\''],
      script: `foreach ($line in Get-Content -Path .\\phones.txt) {
    $new = $line -replace '^(\\w+) (\\S+)$', "$2 $1"
    Write-Output "> $new"
}`,
      goals: [
        { text: 'It says <code>&gt; 555-0101 Anna</code> and <code>&gt; 555-0102 Ben</code>', test: (r) => advice(r) === '> 555-0101 Anna|> 555-0102 Ben' },
        { text: 'It also works for another list: <code>&gt; 555-0199 Carla</code>', files: { 'phones.txt': 'Carla 555-0199' }, test: (r) => advice(r) === '> 555-0199 Carla' }
      ],
      suspects: [
        { text: 'The pattern does not fit the lines', why: 'Then <code>-replace</code> would leave the lines as they are. They are gone, so the pattern did fit.' },
        { text: 'PowerShell fills in <code>$2</code> and <code>$1</code> itself, before <code>-replace</code> sees them', right: true, why: 'In double quotes <code>$2</code> is a variable. There is no such variable, so it becomes empty, and <code>-replace</code> only gets a space.' },
        { text: 'The groups are counted from 0', why: 'Group 0 is the whole match. The first pair of brackets is group 1, so <code>$2 $1</code> is right.' }
      ],
      clues: [
        'Type <code>"[$1]"</code> and then <code>\'[$1]\'</code>. What is the difference?',
        '<code>-replace</code> should get the text <code>$2 $1</code>, with the dollar signs still in it. Does it?',
        'Which quotes leave a dollar sign alone?'
      ],
      cause: '<code>$1</code> and <code>$2</code> are meant for <code>-replace</code>. But in double quotes PowerShell fills in variables first, and these two do not exist. What was left was one space.',
      prevent: 'Put the second part of <code>-replace</code> in single quotes when it has <code>$1</code> in it. <b>Why</b> with double quotes the dollar sign belongs to PowerShell, and an empty variable gives no error by default.',
      lessons: ['lang-regex', 'lang-quotes'],
      solve: `foreach ($line in Get-Content -Path .\\phones.txt) {
    $new = $line -replace '^(\\w+) (\\S+)$', '$2 $1'
    Write-Output "> $new"
}`,
      alts: [
        `foreach ($line in Get-Content -Path .\\phones.txt) {
    if ($line -match '^(\\w+) (\\S+)$') { "> $($Matches[2]) $($Matches[1])" }
}`,
        `foreach ($line in Get-Content -Path .\\phones.txt) {
    $name, $phone = $line -split ' '
    "> $phone $name"
}`,
        `foreach ($line in Get-Content -Path .\\phones.txt) {
    $new = $line -replace '^(\\w+) (\\S+)$', "\`$2 \`$1"
    "> $new"
}`
      ],
      traps: [
        `foreach ($line in Get-Content -Path .\\phones.txt) {
    $new = $line -replace '^(\\w+) (\\S+)$', "$($2) $($1)"
    "> $new"
}`,
        `foreach ($line in Get-Content -Path .\\phones.txt) {
    $new = $line -replace '^(\\w+) (\\S+)$', '$1 $2'
    "> $new"
}`
      ]
    },
    {
      id: 'name-of-shop', level: 'a', title: 'The message names an error, not the shop',
      report: 'When a file is missing, I want to know which shop it is. The message should say "No file for paris". It says "No file for Could not find file" and a long path.',
      name: 'check-shops.ps1', files: { 'oslo.csv': 'Item,Qty\nGlue,5\nPens,7', 'rome.csv': 'Item,Qty\nGlue,2' }, look: ['Import-Csv .\\paris.csv', '\'a\' | ForEach-Object { try { throw \'oops\' } catch { $_ } }'],
      script: `'oslo', 'paris', 'rome' | ForEach-Object {
    try {
        $rows = @(Import-Csv -Path ".\\$_.csv" -ErrorAction Stop)
        Write-Output "$($_): $($rows.Count) rows"
    }
    catch {
        Write-Output "No file for $_"
    }
}`,
      goals: [
        { text: 'It says <code>oslo: 2 rows</code>, <code>No file for paris</code> and <code>rome: 1 rows</code>', test: (r) => advice(r) === 'oslo: 2 rows|No file for paris|rome: 1 rows' },
        { text: 'It names the right shop when Oslo and Rome have no file.', files: { 'paris.csv': 'Item,Qty\nTape,3' }, test: (r) => advice(r) === 'No file for oslo|paris: 1 rows|No file for rome' }
      ],
      suspects: [
        { text: 'The name of the shop is lost when the import fails', why: 'The name is still there. Only here, inside <code>catch</code>, you cannot reach it as <code>$_</code>.' },
        { text: '<code>$_</code> cannot be used inside a text', why: 'It can. At the top of the <code>try</code> block the file name is made with it.' },
        { text: 'Inside <code>catch</code>, <code>$_</code> is the error', right: true, why: '<code>catch</code> uses the same short name for something else. Between its braces <code>$_</code> is what went wrong, not the item from the pipeline.' }
      ],
      clues: [
        'Type <code>\'a\' | ForEach-Object { try { throw \'oops\' } catch { $_ } }</code>. Do you see "a" or "oops"?',
        '<code>$_</code> has two meanings in this script. Where does it change?',
        'Give the shop a name of its own before <code>try</code>: <code>$shop = $_</code>'
      ],
      cause: 'In <code>ForEach-Object</code>, <code>$_</code> is the current item. In a <code>catch</code> block it is the error. The script used the short name for both.',
      prevent: 'Start the block with <code>$shop = $_</code> and use <code>$shop</code> from there on. <b>Why</b> it only goes wrong when there is an error, and that is just when you need a clear message.',
      lessons: ['err-try-catch', 'pipe-foreach-three-ways'],
      solve: `'oslo', 'paris', 'rome' | ForEach-Object {
    $shop = $_

    try {
        $rows = @(Import-Csv -Path ".\\$shop.csv" -ErrorAction Stop)
        Write-Output "$($shop): $($rows.Count) rows"
    }
    catch {
        Write-Output "No file for $shop"
    }
}`,
      alts: [
        `foreach ($shop in 'oslo', 'paris', 'rome') {
    try {
        $rows = @(Import-Csv -Path ".\\$shop.csv" -ErrorAction Stop)
        "$($shop): $($rows.Count) rows"
    }
    catch { "No file for $shop" }
}`,
        `'oslo', 'paris', 'rome' | ForEach-Object {
    if (Test-Path -Path ".\\$_.csv") {
        $rows = @(Import-Csv -Path ".\\$_.csv")
        "$($_): $($rows.Count) rows"
    }
    else { "No file for $_" }
}`
      ],
      traps: [
        `'oslo', 'paris', 'rome' | ForEach-Object {
    try {
        $rows = @(Import-Csv -Path ".\\$_.csv" -ErrorAction Stop)
        "$($_): $($rows.Count) rows"
    }
    catch { "No file for $PSItem" }
}`,
        `'oslo', 'paris', 'rome' | ForEach-Object {
    try {
        $rows = @(Import-Csv -Path ".\\$_.csv" -ErrorAction Stop)
        "$($_): $($rows.Count) rows"
    }
    catch {
        $shop = $_
        "No file for $shop"
    }
}`
      ]
    },
    {
      id: 'three-times-tape', level: 'a', title: 'Three rows, and all of them are tape',
      report: 'The file has paper, glue and tape. The new list has three rows too, but every row says "Tape 60".',
      name: 'new-list.ps1', files: { 'stock.csv': 'Item,Qty\nPaper,250\nGlue,9\nTape,60' }, look: ['Import-Csv .\\stock.csv', '$a = [pscustomobject]@{ N = 1 }; $b = $a; $b.N = 2; $a.N'],
      script: `$line = [pscustomobject]@{ Item = ''; Qty = 0 }

$list = foreach ($row in Import-Csv -Path .\\stock.csv) {
    $line.Item = $row.Item
    $line.Qty = [int]$row.Qty
    $line
}

foreach ($entry in $list) {
    Write-Output "$($entry.Item) $($entry.Qty)"
}`,
      goals: [
        { text: 'It shows <code>Paper 250</code>, <code>Glue 9</code> and <code>Tape 60</code>', test: (r) => advice(r) === 'Paper 250|Glue 9|Tape 60' },
        { text: 'It is also right for another file: Pens 40 and Rulers 25.', files: { 'stock.csv': 'Item,Qty\nPens,40\nRulers,25' }, test: (r) => advice(r) === 'Pens 40|Rulers 25' }
      ],
      suspects: [
        { text: 'The list holds the same object three times', right: true, why: 'There is only one <code>[pscustomobject]</code> in the script, and it is made once. Each round changes that one object, also for the places that already have it.' },
        { text: 'The loop reads the last row three times', why: 'Put <code>Write-Host $row.Item</code> in the loop. You see Paper, Glue and Tape.' },
        { text: '<code>$list</code> only keeps the last value', why: 'Then it would have one row. It has three.' }
      ],
      clues: [
        'How many times does the line with <code>[pscustomobject]</code> run?',
        'Type <code>$a = [pscustomobject]@{ N = 1 }; $b = $a; $b.N = 2; $a.N</code>. How many objects are there?',
        'Make a new object in every round: move the first line into the loop.'
      ],
      cause: 'The object was made once, above the loop. The list got three references to that one object, and the last round filled it with Tape.',
      prevent: 'Make the object inside the loop, with its values in it: <code>[pscustomobject]@{ Item = $row.Item }</code>. <b>Why</b> a variable does not hold an object itself but points to it, so putting it in a list makes no copy.',
      lessons: ['lang-pscustomobject', 'lang-arrays-hashtables'],
      solve: `$list = foreach ($row in Import-Csv -Path .\\stock.csv) {
    [pscustomobject]@{
        Item = $row.Item
        Qty  = [int]$row.Qty
    }
}

foreach ($entry in $list) {
    Write-Output "$($entry.Item) $($entry.Qty)"
}`,
      alts: [
        `$list = foreach ($row in Import-Csv -Path .\\stock.csv) {
    $line = [pscustomobject]@{ Item = ''; Qty = 0 }
    $line.Item = $row.Item
    $line.Qty = [int]$row.Qty
    $line
}
foreach ($entry in $list) { "$($entry.Item) $($entry.Qty)" }`,
        `$list = Import-Csv -Path .\\stock.csv | Select-Object -Property Item, @{ Name = 'Qty'; Expression = { [int]$_.Qty } }
foreach ($entry in $list) { "$($entry.Item) $($entry.Qty)" }`,
        `$line = [pscustomobject]@{ Item = ''; Qty = 0 }
$list = foreach ($row in Import-Csv -Path .\\stock.csv) {
    $line.Item = $row.Item
    $line.Qty = [int]$row.Qty
    $line.PSObject.Copy()
}
foreach ($entry in $list) { "$($entry.Item) $($entry.Qty)" }`
      ],
      traps: [
        `$line = [pscustomobject]@{ Item = ''; Qty = 0 }
$list = @()
foreach ($row in Import-Csv -Path .\\stock.csv) {
    $line.Item = $row.Item
    $line.Qty = [int]$row.Qty
    $list += $line
}
foreach ($entry in $list) { "$($entry.Item) $($entry.Qty)" }`,
        `$line = [pscustomobject]@{ Item = ''; Qty = 0 }
$list = foreach ($row in Import-Csv -Path .\\stock.csv) {
    $copy = $line
    $copy.Item = $row.Item
    $copy.Qty = [int]$row.Qty
    $copy
}
foreach ($entry in $list) { "$($entry.Item) $($entry.Qty)" }`
      ]
    },
    {
      id: 'old-version', level: 'a', title: 'Version 1.10 is out, and nobody hears about it',
      report: 'The mail app is on version 1.9, and version 1.10 is out. The script says we are up to date. When we went from 1.8 to 1.9 it worked.',
      name: 'updates.ps1', files: { 'apps.csv': 'App,Installed,Latest\nMail,1.9,1.10\nChat,2.4,2.5\nMaps,3.1,3.1' }, look: ['Import-Csv .\\apps.csv', '[decimal]\'1.10\' -gt [decimal]\'1.9\'', '[version]\'1.10\' -gt [version]\'1.9\''],
      script: `foreach ($app in Import-Csv -Path .\\apps.csv) {
    if ([decimal]$app.Latest -gt [decimal]$app.Installed) {
        Write-Output "$($app.App): update"
    }
    else {
        Write-Output "$($app.App): up to date"
    }
}`,
      goals: [
        { text: 'Mail and Chat need an update, Maps is up to date.', test: (r) => advice(r) === 'Mail: update|Chat: update|Maps: up to date' },
        { text: 'It does not offer an older version: 3.10 is installed and 3.9 is in the list.', files: { 'apps.csv': 'App,Installed,Latest\nMaps,3.10,3.9\nChat,2.9,2.11' }, test: (r) => advice(r) === 'Maps: up to date|Chat: update' }
      ],
      suspects: [
        { text: 'The file has the old version of the mail app', why: 'Look at the file: Latest is 1.10, and that is right.' },
        { text: 'As a number, 1.10 is the same as 1.1', right: true, why: 'And 1.1 is less than 1.9. But a version is not a number with decimals: the part behind the dot counts 8, 9, 10.' },
        { text: '<code>-gt</code> compares them as text', why: '<code>[decimal]</code> makes numbers of them. Text would go wrong here too, by the way.' }
      ],
      clues: [
        'Try it with the numbers only: is 1.10 more than 1.9?',
        'In a version the dot does not mean "decimals". It separates two whole numbers: 1 and 10.',
        'PowerShell has a type for this: <code>[version]</code>.'
      ],
      cause: '<code>[decimal]</code> read 1.10 as one and one tenth, and that is less than 1.9. In a version, 10 comes after 9.',
      prevent: 'Compare versions with <code>[version]</code>. <b>Why</b> numbers and text both give the right answer up to 1.9. The mistake only shows with 1.10, and then you miss updates without an error.',
      lessons: ['lang-comparison', 'lang-variables'],
      solve: `foreach ($app in Import-Csv -Path .\\apps.csv) {
    if ([version]$app.Latest -gt [version]$app.Installed) {
        Write-Output "$($app.App): update"
    }
    else {
        Write-Output "$($app.App): up to date"
    }
}`,
      alts: [
        `foreach ($app in Import-Csv -Path .\\apps.csv) {
    $newer = [version]$app.Latest -gt $app.Installed
    if ($newer) { "$($app.App): update" } else { "$($app.App): up to date" }
}`,
        `foreach ($app in Import-Csv -Path .\\apps.csv) {
    $a, $b = $app.Latest -split '\\.' | ForEach-Object { [int]$_ }
    $c, $d = $app.Installed -split '\\.' | ForEach-Object { [int]$_ }
    if ($a -gt $c -or ($a -eq $c -and $b -gt $d)) { "$($app.App): update" } else { "$($app.App): up to date" }
}`
      ],
      traps: [
        `foreach ($app in Import-Csv -Path .\\apps.csv) {
    if ($app.Latest -gt $app.Installed) { "$($app.App): update" } else { "$($app.App): up to date" }
}`,
        `foreach ($app in Import-Csv -Path .\\apps.csv) {
    if ($app.Latest -ne $app.Installed) { "$($app.App): update" } else { "$($app.App): up to date" }
}`
      ]
    },
    {
      id: 'always-urgent', level: 'a', title: 'Lunch is not urgent',
      report: 'Only the message about the fire drill is urgent. But the message about lunch also starts with "URGENT", and now nobody takes that word seriously.',
      name: 'send-notes.ps1', files: { 'notes.csv': 'Text,Urgent\nLunch at 12,no\nFire drill at 3,yes' }, look: ['Import-Csv .\\notes.csv', '\'no\' -eq \'yes\''],
      script: `function Send-Note {
    param([string]$Text, [switch]$Urgent)

    if ($Urgent) { "URGENT: $Text" } else { $Text }
}

foreach ($note in Import-Csv -Path .\\notes.csv) {
    $isUrgent = $note.Urgent -eq 'yes'
    Send-Note -Text $note.Text -Urgent $isUrgent
}`,
      goals: [
        { text: 'It shows <code>Lunch at 12</code> and <code>URGENT: Fire drill at 3</code>', test: (r) => advice(r) === 'Lunch at 12|URGENT: Fire drill at 3' },
        { text: 'It is also right for other messages.', files: { 'notes.csv': 'Text,Urgent\nServer is down,yes\nCake in the kitchen,no' }, test: (r) => advice(r) === 'URGENT: Server is down|Cake in the kitchen' }
      ],
      suspects: [
        { text: '<code>$isUrgent</code> is a text, and every text counts as true', why: 'It is the answer of <code>-eq</code>: a real True or False. For lunch it is False.' },
        { text: 'A switch is on as soon as you write its name', right: true, why: '<code>-Urgent</code> alone already turns it on. The <code>$isUrgent</code> behind it does not belong to the switch. It is a loose value that nobody uses.' },
        { text: '<code>if</code> and <code>else</code> are the wrong way round', why: 'Then the fire drill would come out without "URGENT".' }
      ],
      clues: [
        'Put <code>Write-Output $isUrgent</code> above the call. Is the value right?',
        'How do you normally use a switch, for example <code>-Recurse</code> or <code>-Descending</code>? Do you write a value behind it?',
        'Behind the name of a switch, a value needs a colon: <code>-Urgent:$isUrgent</code>'
      ],
      cause: 'A switch takes no value after a space. <code>-Urgent $isUrgent</code> is read as "Urgent is on" and then a separate value. A simple function like this one ignores that extra value.',
      prevent: 'Write <code>-Urgent:$isUrgent</code>, with a colon and no space. <b>Why</b> with a space the switch is on for every call. If the function has <code>[CmdletBinding()]</code>, the extra value gives an error, and that is much easier to find.',
      lessons: ['fn-param', 'fn-advanced'],
      solve: `function Send-Note {
    param([string]$Text, [switch]$Urgent)

    if ($Urgent) { "URGENT: $Text" } else { $Text }
}

foreach ($note in Import-Csv -Path .\\notes.csv) {
    $isUrgent = $note.Urgent -eq 'yes'
    Send-Note -Text $note.Text -Urgent:$isUrgent
}`,
      alts: [
        `function Send-Note {
    param([string]$Text, [switch]$Urgent)
    if ($Urgent) { "URGENT: $Text" } else { $Text }
}
foreach ($note in Import-Csv -Path .\\notes.csv) {
    if ($note.Urgent -eq 'yes') { Send-Note -Text $note.Text -Urgent } else { Send-Note -Text $note.Text }
}`,
        `function Send-Note {
    param([string]$Text, [bool]$Urgent)
    if ($Urgent) { "URGENT: $Text" } else { $Text }
}
foreach ($note in Import-Csv -Path .\\notes.csv) {
    $isUrgent = $note.Urgent -eq 'yes'
    Send-Note -Text $note.Text -Urgent $isUrgent
}`,
        `function Send-Note {
    param([string]$Text, [switch]$Urgent)
    if ($Urgent) { "URGENT: $Text" } else { $Text }
}
foreach ($note in Import-Csv -Path .\\notes.csv) {
    $settings = @{ Text = $note.Text; Urgent = $note.Urgent -eq 'yes' }
    Send-Note @settings
}`
      ],
      traps: [
        `function Send-Note {
    param([string]$Text, [switch]$Urgent)
    if ($Urgent) { "URGENT: $Text" } else { $Text }
}
foreach ($note in Import-Csv -Path .\\notes.csv) {
    Send-Note -Text $note.Text -Urgent ($note.Urgent -eq 'yes')
}`,
        `function Send-Note {
    param([string]$Text, [switch]$Urgent)
    if ($Urgent) { "URGENT: $Text" } else { $Text }
}
foreach ($note in Import-Csv -Path .\\notes.csv) {
    Send-Note -Text $note.Text
}`,
        `function Send-Note {
    param([string]$Text, [bool]$Urgent)
    if ($Urgent) { "URGENT: $Text" } else { $Text }
}
foreach ($note in Import-Csv -Path .\\notes.csv) {
    Send-Note -Text $note.Text -Urgent ([bool]$note.Urgent)
}`
      ]
    },
    {
      id: 'quiet-log', level: 'a', title: 'The error is on line 2, and only line 1 counts',
      report: 'The log has a line that starts with ERROR. The script reads the whole file and says "fine". When the error is the first line in the file, it does work.',
      name: 'check-app.ps1', files: { 'app.log': 'Started\nERROR Disk full\nDone' }, look: ['Get-Content .\\app.log', '"a`nb" -match \'^b\'', '"a`nb" -match \'(?m)^b\''],
      script: `$log = Get-Content -Path .\\app.log -Raw

if ($log -match '^ERROR') {
    Write-Output 'errors'
}
else {
    Write-Output 'fine'
}`,
      goals: [
        { text: 'For this log it says <code>errors</code>', test: (r) => advice(r) === 'errors' },
        { text: 'The word "error" in the middle of a line does not count: <code>fine</code>', files: { 'app.log': 'Started\nFinished without an error\nDone' }, test: (r) => advice(r) === 'fine' },
        { text: 'It also finds an error on the first line.', files: { 'app.log': 'ERROR No network\nStopped' }, test: (r) => advice(r) === 'errors' }
      ],
      suspects: [
        { text: '<code>-Raw</code> only reads the first line', why: 'It reads everything, as one long text. Type <code>(Get-Content .\\app.log -Raw).Length</code>.' },
        { text: '<code>^</code> means the start of the whole text, not of every line', right: true, why: 'With <code>-Raw</code> the file is one text, and that text starts with "Started". The second line is somewhere in the middle.' },
        { text: '<code>-match</code> stops at the end of a line', why: 'It looks through the whole text. Without the <code>^</code> it finds ERROR on line 2.' }
      ],
      clues: [
        'Does <code>$log</code> hold three lines or one text? What does <code>-Raw</code> do?',
        'Type <code>"a`nb" -match \'^b\'</code>. The b is at the start of a line. Why is it False?',
        'Read the file without <code>-Raw</code>, or start the pattern with <code>(?m)</code>: then <code>^</code> also fits at the start of a line.'
      ],
      cause: '<code>-Raw</code> gives the file as one single text. By default <code>^</code> only fits at the very start of a text, so only the first line of the file had a chance.',
      prevent: 'Leave out <code>-Raw</code> when you test line by line, or use <code>(?m)</code> in the pattern. <b>Why</b> with <code>-Raw</code> there are no separate lines any more, and a pattern for one line quietly means something else.',
      lessons: ['lang-regex', 'fs-content'],
      solve: `$log = Get-Content -Path .\\app.log -Raw

if ($log -match '(?m)^ERROR') {
    Write-Output 'errors'
}
else {
    Write-Output 'fine'
}`,
      alts: [
        `$log = Get-Content -Path .\\app.log
if ($log -match '^ERROR') { 'errors' } else { 'fine' }`,
        `if (Select-String -Path .\\app.log -Pattern '^ERROR' -Quiet) { 'errors' } else { 'fine' }`,
        `$bad = @(Get-Content -Path .\\app.log | Where-Object { $_.StartsWith('ERROR') })
if ($bad.Count -gt 0) { 'errors' } else { 'fine' }`
      ],
      traps: [
        `$log = Get-Content -Path .\\app.log -Raw
if ($log -match 'ERROR') { 'errors' } else { 'fine' }`,
        `$log = Get-Content -Path .\\app.log -Raw
if ($log.StartsWith('ERROR')) { 'errors' } else { 'fine' }`,
        `$log = Get-Content -Path .\\app.log -Raw
if ($log -like 'ERROR*') { 'errors' } else { 'fine' }`
      ]
    },
    {
      id: 'half-the-mails', level: 'a', title: 'Two addresses on a line, and one is found',
      report: 'Every line has a sender and a receiver. I want all the addresses, but I only get the senders.',
      name: 'addresses.ps1', files: { 'mail.log': 'From anna@shop.example to ben@shop.example\nFrom carla@shop.example to dora@shop.example' }, look: ['Get-Content .\\mail.log', '\'a1 b2\' -match \'\\d\'; $Matches[0]', '[regex]::Matches(\'a1 b2\', \'\\d\').Value'],
      script: `foreach ($line in Get-Content -Path .\\mail.log) {
    if ($line -match '\\S+@\\S+') {
        Write-Output $Matches[0]
    }
}`,
      goals: [
        { text: 'It shows all four addresses, in the order of the file.', test: (r) => advice(r) === 'anna@shop.example|ben@shop.example|carla@shop.example|dora@shop.example' },
        { text: 'It also works for a line with three addresses and one with none.', files: { 'mail.log': 'From anna@a.example to ben@b.example and emil@e.example\nNo mail today' }, test: (r) => advice(r) === 'anna@a.example|ben@b.example|emil@e.example' }
      ],
      suspects: [
        { text: '<code>-match</code> stops after the first find', right: true, why: 'It only wants to know if there is a match. As soon as it has one, it is done with that line.' },
        { text: 'The pattern does not fit the second address', why: 'It does. Swap the two addresses in your mind: they have the same form.' },
        { text: 'The second address is in <code>$Matches[1]</code>', why: 'That is the place for the first pair of brackets in the pattern. This pattern has none.' }
      ],
      clues: [
        'How many addresses do you get for each line? Which one is it?',
        'Try the second and the third command below the terminal. What is the difference?',
        '<code>[regex]::Matches($line, \'\\S+@\\S+\')</code> gives you all matches. The text of each one is in <code>.Value</code>.'
      ],
      cause: '<code>-match</code> answers the question "is there a match?", and it stops at the first one. <code>$Matches</code> is about that one match, not about all of them.',
      prevent: 'Use <code>[regex]::Matches()</code> or <code>Select-String -AllMatches</code> when there can be more than one. <b>Why</b> with one match on each line both ways give the same result, so the difference only shows later.',
      lessons: ['lang-regex'],
      solve: `foreach ($line in Get-Content -Path .\\mail.log) {
    foreach ($match in [regex]::Matches($line, '\\S+@\\S+')) {
        Write-Output $match.Value
    }
}`,
      alts: [
        `Select-String -Path .\\mail.log -Pattern '\\S+@\\S+' -AllMatches | ForEach-Object { $_.Matches.Value }`,
        `foreach ($line in Get-Content -Path .\\mail.log) {
    $line -split ' ' | Where-Object { $_ -like '*@*' }
}`
      ],
      traps: [
        `foreach ($line in Get-Content -Path .\\mail.log) {
    if ($line -match '\\S+@\\S+') { $Matches[0]; $Matches[1] }
}`,
        `foreach ($line in Get-Content -Path .\\mail.log) {
    if ($line -match '(\\S+@\\S+).* (\\S+@\\S+)') { $Matches[1]; $Matches[2] }
}`,
        `Select-String -Path .\\mail.log -Pattern '\\S+@\\S+' | ForEach-Object { $_.Matches.Value }`
      ]
    },
    {
      id: 'wrong-report', level: 'a', title: 'I open March and get January',
      report: 'I open report[1].txt, that is the one from March. The script shows me the report from January, and that is in report1.txt.',
      name: 'show-report.ps1', files: { 'report1.txt': 'Sales of January', 'report[1].txt': 'Sales of March' }, look: ['Get-ChildItem', '\'report1.txt\' -like \'report[1].txt\'', '\'report[1].txt\' -like \'report[1].txt\''],
      script: `$name = 'report[1].txt'

Get-Content -Path ".\\$name"`,
      goals: [
        { text: 'It shows <code>Sales of March</code>, and nothing else.', test: (r) => r.ok && advice(r) === 'Sales of March' },
        { text: 'It also works when there is no report1.txt.', files: { 'report[1].txt': 'Sales of April' }, test: (r) => r.ok && advice(r) === 'Sales of April' }
      ],
      suspects: [
        { text: 'The two files have the wrong text in them', why: 'They do not. Open the other one by hand with <code>Get-Content .\\report1.txt</code>: that is January.' },
        { text: 'The brackets are read as a pattern', right: true, why: 'In a path <code>[1]</code> means "one character, and it must be a 1". The name <code>report1.txt</code> fits that. The name with real brackets does not.' },
        { text: 'The variable is not filled in, because of the brackets', why: 'It is filled in. Put <code>Write-Output $name</code> below the first line and you see the full name.' }
      ],
      clues: [
        'Try the two commands with <code>-like</code> below the terminal. Which name fits the pattern?',
        'You know <code>*</code> and <code>?</code> as wildcards. There is a third kind.',
        'There is a parameter that takes the name exactly as you write it: <code>-LiteralPath</code>.'
      ],
      cause: '<code>-Path</code> reads square brackets as a wildcard: one character out of the ones between them. So <code>report[1].txt</code> means report1.txt, and that file was there too.',
      prevent: 'Use <code>-LiteralPath</code> when the name comes from a variable or a list. <b>Why</b> square brackets are allowed in file names, and some programs put them there. Round ones, as in <code>report (1).txt</code>, do no harm. With <code>Remove-Item</code> the same mistake can delete the wrong file.',
      lessons: ['fs-literalpath', 'fs-content'],
      solve: `$name = 'report[1].txt'

Get-Content -LiteralPath ".\\$name"`,
      alts: [
        `$name = 'report[1].txt'
Get-ChildItem | Where-Object { $_.Name -eq $name } | Get-Content`,
        `$name = 'report[1].txt'
$file = Get-Item -LiteralPath ".\\$name"
Get-Content -LiteralPath $file.FullName`
      ],
      traps: [
        `$name = 'report[1].txt'
Get-Content -Path $name`,
        `$name = 'report*1*.txt'
Get-Content -Path ".\\$name"`
      ]
    }
  ];
})();
