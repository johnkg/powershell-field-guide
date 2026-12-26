/* Three sample services, illustrative. "@{Name=Spooler}" is how PowerShell writes such an object when it must become text. */
(function () {
  const S = [['Spooler', 'Running'], ['BITS', 'Running'], ['Fax', 'Stopped']];
  const svc = (at) => (p) => ({ k: p[0], label: p[0], type: 'Service', at, props: { Name: p[0], Status: p[1] } });
  const slim = (at) => (p) => ({ k: p[0], label: 'object', type: 'Selected', at, props: { Name: p[0] } });
  const str = (at, s) => (p) => ({ k: p[0], label: p[0], type: 'String', at, s });
  const junk = (at) => (p) => ({ k: p[0], label: '@{Name=' + p[0] + '}', type: 'line', at, s: 'bad' });
  const line = (at) => (p) => ({ k: p[0], label: p[0], type: 'line', at, s: 'new' });
  const st = (pre, list, hot, s, notes) => list.map((cmd, n) => ({ k: pre + n, cmd, s: n === hot ? s || 'hot' : '', note: (notes || {})[n] || '' }));
  const A = ['Get-Service', 'Select-Object Name', 'Set-Content names.txt'];
  const B = ['Get-Service', 'Select-Object -ExpandProperty Name', 'Set-Content names.txt'];
  const Q = ['$names', "$names -contains 'Spooler'"];
  const answer = (v, s) => [{ k: 'answer', label: v, type: 'Boolean', at: 2, s }];

  PSG.lesson({
    id: 'pipe-select-expand',

    lead: '<code>Select-Object Name</code> gives you <b>objects</b> that have one property, <code>Name</code>. <code>Select-Object -ExpandProperty Name</code> gives you the <b>values</b> themselves, here plain text.',
    why: 'On the screen the two look almost the same: a list of names. But if you give the objects to something that expects text, it cannot use them. Your file then has lines like <code>@{Name=Spooler}</code>, or a check for <code>Spooler</code> says <code>False</code> although you can see it in the list. Often there is no error.',

    visual: {
      lanes: [
        { label: 'Select-Object Name', type: 'pipeline', steps: [
          { out: 'names.txt', stages: st('a', A, 0), items: S.map(svc(0)) },
          { stages: st('a', A, 1, '', { 1: 'an object with 1 property' }), items: S.map(slim(1)) },
          { stages: st('a', A, 2, 'bad', { 2: 'needs text' }), items: S.map(junk(3)), meters: [{ label: 'good lines', value: 0, tone: 'bad' }, { label: 'errors', value: 0, tone: 'warn' }] },
          { out: 'Answer', stages: st('qa', Q, 1), items: S.map(slim(0)), meters: [] },
          { stages: st('qa', Q, 1, 'bad', { 1: 'object is not text' }), items: S.map(slim(0)).concat(answer('False', 'bad')) }
        ] },
        { label: 'Select-Object -ExpandProperty Name', type: 'pipeline', steps: [
          { out: 'names.txt', stages: st('b', B, 0), items: S.map(svc(0)) },
          { stages: st('b', B, 1, '', { 1: 'only the value' }), items: S.map(str(1)) },
          { stages: st('b', B, 2, '', { 2: 'gets text' }), items: S.map(line(3)), meters: [{ label: 'good lines', value: 3, tone: 'good' }, { label: 'errors', value: 0, tone: 'good' }] },
          { out: 'Answer', stages: st('qb', Q, 1), items: S.map(str(0)), meters: [] },
          { stages: st('qb', Q, 1, '', { 1: 'text equals text' }), items: S.map(str(0)).concat(answer('True', 'new')) }
        ] }
      ],
      captions: [
        'Both sides start with the same three services (sample data) and want to save the names in a text file.',
        'Top: each card is still an object, now with only one property. Bottom: the box is gone and only the text is left.',
        'Top: <code>Set-Content</code> must write text, so it writes the whole object as text: <code>@{Name=Spooler}</code>. Bottom: one clean name on each line.',
        'Now the results are saved in <code>$names</code>, and you ask a question: is <code>Spooler</code> in this list?',
        'Top: an object that <i>has</i> the name Spooler is not equal to the text <code>Spooler</code>, so the answer is <code>False</code>. Bottom: <code>True</code>. No error on either side.'
      ],
      interval: 2900
    },

    code: [
      { label: 'Before: still objects', lang: 'ps', src: `$names = Get-Service | Select-Object Name

$names -contains 'Spooler'      # False, even if the service is there
$names -join ', '               # , , ,  only commas: in a list, objects become empty text
Get-Service -Name $names        # error: no service named '@{Name=BITS}'
$names | Set-Content -Path .\\names.txt   # lines like @{Name=BITS}` },
      { label: 'After: plain values', lang: 'ps', src: `$names = Get-Service | Select-Object -ExpandProperty Name

$names -contains 'Spooler'      # True if the service is there
$names -join ', '               # BITS, Fax, ...
Get-Service -Name $names        # works
$names | Set-Content -Path .\\names.txt   # one name on each line` },
      { label: 'The short form', lang: 'ps', src: `# the same values: run the command in ( ), then ask for the property
$names = (Get-Service).Name

# good for one object too
$id = (Get-Process -Id $PID).Id` },
      { label: 'When you want objects', lang: 'ps', src: `# a CSV file needs column names, so keep the objects here
# (in Windows PowerShell 5.1 add -NoTypeInformation to Export-Csv)
Get-Service |
    Select-Object Name, Status |
    Export-Csv -Path .\\services.csv` }
    ],

    tips: [
      'Look at the top of the output. A header <code>Name</code> with a line under it means you have objects. Just the values means you have plain values. <b>Why</b> it is the quickest way to see which of the two you are holding, before you pass it on.',
      'In doubt? Look at one item: <code>@($names)[0].GetType().Name</code>. <b>Why</b> <code>String</code> means plain text. <code>PSCustomObject</code> means you still have an object around it.',
      'In a script, <code>(Get-Service).Name</code> is a nice short form. In a long pipeline, use <code>-ExpandProperty</code>. <b>Why</b> the short form first collects the whole result in memory. <code>-ExpandProperty</code> passes each value on right away.',
      'Be careful with <code>.Length</code> and <code>.Count</code> in the short form. <b>Why</b> a list has these properties itself. If a folder has several files, <code>(Get-ChildItem -File).Length</code> is the number of files, not their sizes. <code>Select-Object -ExpandProperty Length</code> gives the sizes.',
      'Going to <code>Export-Csv</code>? Then do <b>not</b> expand. <b>Why</b> <code>Export-Csv</code> writes the properties of what it gets. A piece of text has only the property <code>Length</code>, so your file holds a column of numbers instead of the names.'
    ],

    commands: [
      { cmd: 'Get-Service | Select-Object -ExpandProperty Name', why: 'Gives plain names, ready for a text file, a <code>-contains</code> check or <code>-join</code>.' },
      { cmd: '(Get-Service).Name -join \', \'', why: 'All names on one line with commas between them, for example to put in a message.' },
      { cmd: 'Get-Service | Select-Object Name | Get-Member', why: 'Shows that you still have objects: there is a <code>Name</code> property in the list.' },
      { cmd: 'Get-Service | Select-Object -ExpandProperty Name | Set-Content -Path .\\names.txt', why: 'Writes one clean name on each line of the file.' }
    ],

    gotcha: 'The wrong one sometimes works, so you do not learn that it is wrong. <code>Get-Process | Select-Object Name | Get-Process</code> is fine, because in a pipeline <code>Get-Process</code> looks for a property called <code>Name</code>. Then you save the same objects in <code>$names</code> and write <code>Get-Process -Name $names</code>, and it fails: a parameter does not open the object for you. If you see <code>@{Name=...}</code> in an error, a file or a message, you passed on the object and needed the value.',

    quiz: [
      { q: 'A file made by your script has lines like <code>@{Name=Spooler}</code>. What is the fix?',
        options: ['Use <code>Select-Object -ExpandProperty Name</code> before writing the file', 'Add <code>Format-Table</code> before writing the file', 'Use <code>-Encoding utf8</code>', 'Remove <code>@</code> and <code>{</code> from the text afterwards'], answer: 0,
        why: 'The lines are whole objects that were turned into text. Take the value out first, and there is nothing to clean up.' },
      { q: '<code>$list = Get-Process | Select-Object Name</code>. The process <code>pwsh</code> is running. What does <code>$list -contains \'pwsh\'</code> give?',
        options: ['<code>True</code>', 'The <code>pwsh</code> process', '<code>False</code>', 'An error, because <code>$list</code> has objects in it'], answer: 2,
        why: 'The list holds objects that have a name, not names. An object is not equal to the text <code>pwsh</code>. With <code>(Get-Process).Name</code> the answer is <code>True</code>.' },
      { q: 'You want a CSV file with one column called <code>Name</code>. What goes before <code>Export-Csv</code>?',
        options: ['<code>Select-Object -ExpandProperty Name</code>', '<code>Select-Object Name</code>', '<code>(Get-Service).Name</code>', '<code>Format-Table Name</code>'], answer: 1,
        why: 'A CSV needs objects with properties, because the property names become the column names. Plain text would give a column <code>Length</code>.' }
    ]
  });
})();
