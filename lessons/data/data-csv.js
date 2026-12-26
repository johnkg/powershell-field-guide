/* Sample stock list is made up. Text compare of the Qty strings against "50": 100, 25 and 250 count as smaller, 9 does not. */
(function () {
  const R = { rulers: ['Rulers', '25', 'C1'], paper: ['Paper', '250', 'A1'], glue: ['Glue', '9', 'B1'], pens: ['Pens', '100', 'B2'] };
  const FILE = ['rulers', 'paper', 'glue', 'pens'];
  const objs = (keys, marks) => keys.map((k) => ({ k, s: (marks || {})[k] || '', cells: { Item: R[k][0], Qty: R[k][1], Shelf: R[k][2] } }));
  const text = (head, keys, q) => [{ k: 'head', s: 'hot', cells: { Text: head } }].concat(keys.map((k) => ({ k, cells: { Text: R[k].map((v) => q + v + q).join(',') } })));
  const cols = ['Item', 'Qty', 'Shelf'];
  const wrong = (value) => [{ label: 'items judged wrongly', value, tone: value ? 'bad' : 'good' }];
  const start = [
    { title: 'stock.csv (text)', cols: ['Text'], rows: text('Item,Qty,Shelf', FILE, ''), note: '1 header line, 4 data lines' },
    { title: '$stock = Import-Csv ...', cols, rows: objs(FILE), note: '4 objects, and every value is a string' }
  ];
  const out = (keys) => ({ title: 'low.csv (text)', cols: ['Text'], hot: null, sort: null, rows: text('"Item","Qty","Shelf"', keys, '"'), note: 'saved, no error shown' });

  PSG.lesson({
    id: 'data-csv',

    lead: 'A CSV file is a table saved as plain text, one row per line. <code>Import-Csv</code> turns each row into an object, and <code>Export-Csv</code> writes objects back to a file that Excel can open. One catch: every value comes in as <b>text</b>, even the numbers.',
    why: 'If you compare or sort those "numbers" without converting them, PowerShell compares them letter by letter, so <code>9</code> comes after <code>100</code>. There is no error. You just get a report with the wrong rows in it, and someone orders the wrong things.',

    visual: {
      lanes: [
        { label: 'Qty left as text', type: 'table', steps: start.concat([
          { title: 'Where-Object Qty -lt 50', hot: 'Qty', rows: objs(FILE, { glue: 'drop', paper: 'bad', pens: 'bad' }), note: 'kept 250 and 100, lost 9', meters: wrong(3) },
          { title: 'Sort-Object Qty', sort: 'asc', rows: objs(['pens', 'rulers', 'paper'], { paper: 'bad', pens: 'bad' }), note: 'sorted letter by letter: 1, then 2' },
          { ...out(['pens', 'rulers', 'paper']), meters: wrong(3) }
        ]) },
        { label: 'Qty turned into [int]', type: 'table', steps: start.concat([
          { title: 'Where-Object { [int]$_.Qty -lt 50 }', hot: 'Qty', rows: objs(FILE, { paper: 'drop', pens: 'drop' }), note: 'kept 25 and 9', meters: wrong(0) },
          { title: 'Sort-Object { [int]$_.Qty }', sort: 'asc', rows: objs(['glue', 'rulers']), note: 'sorted by size: 9, then 25' },
          { ...out(['glue', 'rulers']), meters: wrong(0) }
        ]) }
      ],
      captions: [
        'The file is only text. The first line is the header, and commas separate the values.',
        '<code>Import-Csv</code> makes one object per line. The header words become the property names.',
        'Which items are running low (under 50)? On the left, <code>50</code> is turned into text too, and text starting with 1 or 2 comes before "50". On the right, real numbers are compared.',
        'Sorting has the same problem. As text, <code>100</code> comes before <code>25</code>. As numbers, <code>9</code> comes before <code>25</code>.',
        '<code>Export-Csv</code> writes the rows back to a file. Both files look fine, but only the right one has the correct items.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: wrong rows', lang: 'ps', src: `$stock = Import-Csv -Path ./stock.csv

# Qty is text, so 9 is not "less than" 50, but 250 is
$stock |
    Where-Object Qty -lt 50 |
    Sort-Object -Property Qty |
    Export-Csv -Path ./low.csv` },
      { label: 'After: real numbers', lang: 'ps', src: `$stock = Import-Csv -Path ./stock.csv

# [int] turns the text into a whole number before comparing
$stock |
    Where-Object { [int]$_.Qty -lt 50 } |
    Sort-Object -Property { [int]$_.Qty } |
    Export-Csv -Path ./low.csv
# (in Windows PowerShell 5.1 add -NoTypeInformation to Export-Csv)` },
      { label: 'Convert once', lang: 'ps', src: `$stock = Import-Csv -Path ./stock.csv

# change Qty to a number in every row, then forget about it
foreach ($row in $stock) { $row.Qty = [int]$row.Qty }

$stock | Where-Object Qty -lt 50 | Sort-Object -Property Qty` },
      { label: 'stock.csv', lang: 'csv', src: `Item,Qty,Shelf
Rulers,25,C1
Paper,250,A1
Glue,9,B1
Pens,100,B2` }
    ],

    tips: [
      'Convert numbers with <code>[int]</code>, or <code>[decimal]</code> for prices, before you compare, sort or add them. <b>Why</b> text is compared letter by letter, and <code>\'2\' + \'2\'</code> gives <code>22</code>. Check for blank cells first, because <code>[int]\'\'</code> quietly becomes <code>0</code>.',
      'Exporting in Windows PowerShell 5.1? Add <code>-NoTypeInformation</code>. <b>Why</b> 5.1 puts a line like <code>#TYPE System.Diagnostics.Process</code> at the top of the file, above your header. PowerShell 7 leaves that line out by itself, so skip the switch there: since 7.7 it does nothing but show a warning.',
      'Choose your columns with <code>Select-Object</code> before exporting. <b>Why</b> <code>Export-Csv</code> takes its columns from the <b>first</b> object. If a later object has an extra property, that value is left out of the file.',
      'If names like Zoë look broken in Excel, export with <code>-Encoding utf8BOM</code> in PowerShell 7, or <code>-Encoding UTF8</code> in 5.1. <b>Why</b> both add a small marker at the start of the file that tells Excel how to read the letters. In 5.1 the default is ASCII, which cannot store ë at all.',
      'If the file uses semicolons, add <code>-Delimiter \';\'</code>, or <code>-UseCulture</code> to use the separator from your region settings. <b>Why</b> with the wrong separator, each row arrives as one long value under one long property name.'
    ],

    commands: [
      { cmd: 'Import-Csv -Path ./stock.csv | Get-Member', why: 'Shows the property names you got, and that each one is a <code>string</code>.' },
      { cmd: "Import-Csv -Path ./stock.csv -Delimiter ';'", why: 'Reads a file that uses semicolons, which is common in countries where the comma is used in decimals.' },
      { cmd: 'Get-Process | Select-Object -Property Name, Id, CPU | Export-Csv -Path ./procs.csv', why: 'Saves only the three columns you want, instead of every property a process has. In Windows PowerShell 5.1, add <code>-NoTypeInformation</code>.' },
      { cmd: '$newRows | Export-Csv -Path ./log.csv -Append', why: 'Adds rows to the end. Without <code>-Append</code>, an existing file is replaced without a warning. In Windows PowerShell 5.1, add <code>-NoTypeInformation</code>.' }
    ],

    gotcha: 'Putting <code>Format-Table</code> before <code>Export-Csv</code> because it looked nice on screen. <code>Format-Table</code> replaces your objects with layout instructions, so the file fills up with columns like <code>ClassId2e4f51ef21dd47e99d3c952918aff9cd</code> instead of your data. Use <code>Select-Object</code> to choose columns, and keep <code>Format-Table</code> for the screen.',

    quiz: [
      { q: 'A CSV has the values 100, 25 and 9 in the column <code>Qty</code>. What order does <code>Import-Csv ./f.csv | Sort-Object Qty</code> give?',
        options: ['9, 25, 100', '100, 25, 9', '25, 9, 100', 'The same order as in the file'], answer: 1,
        why: '<code>Import-Csv</code> gives text. As text, <code>1</code> comes before <code>2</code>, and <code>2</code> comes before <code>9</code>, no matter how long the number is. Use <code>Sort-Object { [int]$_.Qty }</code> to sort by size.' },
      { q: 'Your exported file opens with <code>#TYPE System.IO.FileInfo</code> on the first line. What happened?',
        options: ['The file is damaged', 'You used <code>Format-Table</code> first', 'You used the wrong <code>-Delimiter</code>', 'It was made in Windows PowerShell 5.1 without <code>-NoTypeInformation</code>'], answer: 3,
        why: '5.1 adds that line by default. Since PowerShell 6 it is left out unless you ask for it with <code>-IncludeTypeInformation</code>.' },
      { q: 'You export two objects. The first has <code>Name</code> and <code>Id</code>. The second has <code>Name</code>, <code>Id</code> and <code>Email</code>. What is in the file?',
        options: ['Only the columns Name and Id', 'All three columns, with a blank Email in the first row', 'Only the second object', 'Nothing, because the command fails'], answer: 0,
        why: 'The columns come from the first object, so <code>Email</code> is dropped without a warning. Use <code>Select-Object Name, Id, Email</code> first to get all three.' }
    ]
  });
})();
