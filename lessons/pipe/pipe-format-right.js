/* Illustrative data. Format-Table also sends start and end records; the cards show only one record per row. */
(function () {
  const P = [
    { k: 'c', label: 'chrome', cpu: 512.3, ws: 412 }, { k: 'd', label: 'Code', cpu: 241.9, ws: 388 },
    { k: 'n', label: 'notepad', cpu: 0.4, ws: 18 }, { k: 's', label: 'Spotify', cpu: 133.5, ws: 296 }
  ];
  const sorted = P.slice().sort((a, b) => b.cpu - a.cpu);
  const obj = (at) => (p) => ({ k: p.k, label: p.label, type: 'Process', at, props: { CPU: p.cpu, 'WS(MB)': p.ws } });
  const layout = (at, s) => (p) => ({ k: p.k, label: 'layout', type: 'table row', at, s, props: {} });
  const junk = (at) => (p) => ({ k: p.k, label: 'junk', type: 'csv line', at, s: 'bad', props: { ClassId: '27c87ef9…' } });
  const saved = (at) => (p) => ({ k: p.k, label: p.label, type: 'csv line', at, s: 'new', props: { CPU: p.cpu } });
  const stages = (pre, list, hot, s, notes) => list.map((cmd, n) => ({ k: pre + n, cmd, s: n === hot ? s || 'hot' : '', note: (notes || {})[n] || '' }));
  const A = ['Get-Process', 'Format-Table Name, CPU', 'Sort-Object CPU -Descending'], B = ['Get-Process', 'Sort-Object CPU -Descending', 'Format-Table Name, CPU'];
  const CA = ['Get-Process', 'Format-Table Name, CPU', 'Export-Csv'], CB = ['Get-Process', 'Select-Object Name, CPU', 'Export-Csv'];
  const isFormat = (c) => c === 'Format-Table' || c === 'Format-List';
  const formatBefore = (e, name) => { const f = e.cmds.findIndex(isFormat), n = e.cmds.indexOf(name); return f > -1 && n > f; };
  const get = (o, p) => PSG.Shell.getProp(o, p);

  PSG.lesson({
    id: 'pipe-format-right',

    lead: '<code>Format-Table</code> and <code>Format-List</code> are for your eyes. They turn objects into layout instructions for the screen, so do all your sorting, filtering and exporting <b>before</b> them.',
    why: 'After <code>Format-Table</code> there is no <code>Name</code> or <code>CPU</code> left to work with, only instructions such as "draw a row here". Sort them and you usually get an odd error. Filter them and you usually get nothing, with no error. Export them and you get a file full of codes instead of your data.',

    visual: {
      lanes: [
        { label: 'Format in the middle', type: 'pipeline', steps: [
          { out: 'Screen', stages: stages('a', A, 0), items: P.map(obj(0)) },
          { stages: stages('a', A, 1, '', { 1: 'makes layout, not data' }), items: P.map(layout(1)) },
          { stages: stages('a', A, 2, 'bad', { 2: 'no CPU to sort on' }), items: P.map(layout(2)) },
          { stages: stages('a', A, -1), items: P.map(layout(3, 'bad')), meters: [{ label: 'out-lineoutput error', value: 1, tone: 'bad' }] },
          { out: 'busy.csv', stages: stages('ca', CA, 2, 'bad'), items: P.map(junk(3)), meters: [{ label: 'names and CPU values saved', value: 0, tone: 'bad' }, { label: 'errors', value: 0, tone: 'warn' }] }
        ] },
        { label: 'Format last', type: 'pipeline', steps: [
          { out: 'Screen', stages: stages('b', B, 0), items: P.map(obj(0)) },
          { stages: stages('b', B, 1), items: sorted.map(obj(1)) },
          { stages: stages('b', B, 2, '', { 2: 'last: nothing left to do' }), items: sorted.map(layout(2)) },
          { stages: stages('b', B, -1), items: sorted.map((p) => ({ k: p.k, label: p.label, type: 'on screen', at: 3, s: 'new', props: { CPU: p.cpu } })), meters: [{ label: 'rows on screen', value: 4, tone: 'good' }] },
          { out: 'busy.csv', stages: stages('cb', CB, 2), items: P.map(saved(3)), meters: [{ label: 'names and CPU values saved', value: 4, tone: 'good' }] }
        ] }
      ],
      captions: [
        'Both pipelines start with the same processes (four are drawn), and both want a table with the busiest process on top.',
        'Top: <code>Format-Table</code> turns every object into a layout record. The properties are gone. Bottom: <code>Sort-Object</code> still gets real objects and puts them in order.',
        'Top: <code>Sort-Object</code> looks for <code>CPU</code>, but a layout record has no <code>CPU</code>. Bottom: the sorting is done, so now it is safe to format.',
        'Top: the screen gets layout records it cannot use and shows an <code>out-lineoutput</code> error. Bottom: a neat table, busiest first.',
        'The same mistake with a file. Top: the CSV is full of layout codes, and there is no error. Bottom: <code>Select-Object</code> picks the columns and keeps real data.'
      ],
      interval: 2800
    },

    sandbox: {
      title: 'Try it: break it, then fix it',
      suggest: ['Get-Process | Format-Table Name, CPU', 'Get-Service | Format-List Name, Status', 'Sort-Object CPU -Descending', 'Select-Object Name, CPU', 'ConvertTo-Csv', 'Get-Member'],
      missions: [
        { text: 'Show all processes as a table with only two columns: <code>Name</code> and <code>CPU</code>. Use <code>Format-Table</code>.', hint: 'Get-Process | Format-Table Name, CPU',
          test: (e) => e.ok && e.has('Get-Process') && e.out.length === 12 && e.out.every((r) => r.__fmt === 'table' && r.cols.join().toLowerCase() === 'name,cpu') },
        { text: 'Now make the mistake on purpose: add a sort on <code>CPU</code> <b>after</b> <code>Format-Table</code>. Read the error, so you recognise it next time.', hint: 'Get-Process | Format-Table Name, CPU | Sort-Object CPU',
          test: (e) => !e.ok && /not in the correct sequence/.test(e.err) && e.cmds.some(isFormat) && /\|\s*(sort|Sort-Object)\b[^|]*$/i.test(e.line) },
        { text: 'Fix it: a table of <code>Name</code> and <code>CPU</code> with the busiest process at the top.', hint: 'Get-Process | Sort-Object CPU -Descending | Format-Table Name, CPU',
          test: (e) => e.ok && e.out.length === 12 && e.out.every((r, n, a) => r.__fmt === 'table' && r.cols.join().toLowerCase() === 'name,cpu' && (n === 0 || get(a[n - 1].o, 'CPU') >= get(r.o, 'CPU'))) },
        { text: 'This one is sneakier. Format first, then keep only processes with <code>CPU</code> above 100. No error, but what do you get?', hint: 'Get-Process | Format-Table Name, CPU | Where-Object CPU -gt 100',
          test: (e) => e.ok && e.out.length === 0 && formatBefore(e, 'Where-Object') && /\bCPU\b/i.test(e.line.split('|').pop()) },
        { text: 'So what <i>does</i> come out of <code>Format-Table</code>? Inspect it with the command that shows the type of an object.', hint: 'Get-Process | Format-Table Name, CPU | Get-Member',
          test: (e) => e.ok && formatBefore(e, 'Get-Member') && e.out.some((m) => /Internal\.Format\./.test(m.__tn)) },
        { text: 'Turn the formatted table into CSV text with <code>ConvertTo-Csv</code>. (<code>Export-Csv</code> writes the same text to a file.) Can you find a process name in there?', hint: 'Get-Process | Format-Table Name, CPU | ConvertTo-Csv',
          test: (e) => e.ok && formatBefore(e, 'ConvertTo-Csv') && /ClassId2e4f/.test(String(e.out[0])) },
        { text: 'Now make useful CSV text: only the columns <code>Name</code> and <code>CPU</code>, with real values. Which command picks columns but keeps the data?', hint: 'Get-Process | Select-Object Name, CPU | ConvertTo-Csv',
          test: (e) => e.ok && e.has('ConvertTo-Csv') && e.out.length === 13 && /^"name","cpu"$/i.test(String(e.out[0])) },
        { text: 'Challenge: show the 3 processes that use the most memory (<code>WS</code>) as a <b>list</b> with only <code>Name</code> and <code>WS</code>. Put every step in the right place.', hint: 'Get-Process | Sort-Object WS -Descending | Select-Object -First 3 | Format-List Name, WS',
          test: (e) => e.ok && e.out.length === 3 && e.out.every((r) => r.__fmt === 'list' && r.cols.join().toLowerCase() === 'name,ws') && e.out.map((r) => get(r.o, 'Name')).join() === 'chrome,Code,Spotify' }
      ]
    },

    code: [
      { label: 'Format too early', lang: 'ps', src: `# error: the layout records cannot be sorted by CPU
Get-Process | Format-Table Name, CPU | Sort-Object CPU -Descending

# no error, but the file holds layout codes, not processes
Get-Process | Format-Table Name, CPU | Export-Csv -Path .\\busy.csv` },
      { label: 'Format last', lang: 'ps', src: `# for the screen: work first, format at the end
Get-Process |
    Sort-Object CPU -Descending |
    Format-Table Name, CPU

# for a file: do not format at all, pick columns with Select-Object
# (in Windows PowerShell 5.1 add -NoTypeInformation to Export-Csv)
Get-Process |
    Select-Object Name, CPU |
    Export-Csv -Path .\\busy.csv` },
      { label: 'A table in a text file', lang: 'ps', src: `# fine: Out-File understands layout records and writes the table as text
# good for people to read, not for another program to load
Get-Process |
    Sort-Object CPU -Descending |
    Format-Table Name, CPU |
    Out-File -FilePath .\\busy.txt` }
    ],

    tips: [
      'Need fewer columns <b>and</b> want to keep working? Use <code>Select-Object Name, CPU</code>, not <code>Format-Table Name, CPU</code>. <b>Why</b> on screen they look almost the same, but <code>Select-Object</code> hands on real objects that you can still sort, filter and export.',
      'Often you need no <code>Format-*</code> at all. <b>Why</b> PowerShell formats whatever is left at the end of the pipeline by itself. Add one only when you do not like the way it looks.',
      'Text cut off with <code>…</code> in a table (<code>...</code> in Windows PowerShell 5.1)? Try <code>Format-Table -Wrap</code>, or use <code>Format-List</code>. <b>Why</b> a table has to fit the width of your window. <code>-Wrap</code> continues on the next line, and a list gives every property its own line.',
      'After <code>Format-Table</code>, only use commands that show or print the result, such as <code>Out-File</code>, <code>Out-String</code> or <code>Out-Host</code>. <b>Why</b> these understand layout records. Commands that work with data do not.',
      'Do not put <code>Format-Table</code> inside a function. Return the objects instead. <b>Why</b> whoever uses your function can then sort or export the result, and can still format it themselves.'
    ],

    commands: [
      { cmd: 'Get-Process | Sort-Object CPU -Descending | Format-Table Name, CPU', why: 'The safe order: work with the objects first, make them pretty last.' },
      { cmd: 'Get-Service -Name Spooler | Format-List -Property *', why: 'Shows every property of one object, each on its own line, so you see more than the usual columns.' },
      { cmd: 'Get-Process | Select-Object Name, CPU | Export-Csv -Path .\\busy.csv', why: 'Saves two columns of real data that a spreadsheet can open.' },
      { cmd: 'Get-Service | Format-Table -AutoSize', why: 'Fits the columns to the text, so short values do not leave wide gaps.' }
    ],

    gotcha: 'Saving a formatted table in a variable: <code>$busy = Get-Process | Format-Table Name, CPU</code>. Type <code>$busy</code> and it looks perfect, so you trust it. But <code>$busy.CPU</code> is empty and you cannot sort or export it, because the variable holds layout records. Save the objects, and format only when you show them: <code>$busy | Format-Table Name, CPU</code>.',

    quiz: [
      { q: 'What do you get from <code>Get-Process | Format-Table Name, CPU | Where-Object CPU -gt 100</code>?',
        options: ['A table with the busy processes', 'Nothing, and no error', 'Every process', 'The busy processes, without a table'], answer: 1,
        why: 'Layout records have no <code>CPU</code> property. It reads as empty, and empty is not greater than 100, so everything is dropped without a warning.' },
      { q: 'You need a CSV file with only <code>Name</code> and <code>Status</code> of every service. What goes before <code>Export-Csv</code>?',
        options: ['<code>Select-Object Name, Status</code>', '<code>Format-Table Name, Status</code>', '<code>Format-List Name, Status</code>', '<code>Out-String</code>'], answer: 0,
        why: '<code>Select-Object</code> picks columns and still hands on objects with real values. The <code>Format-*</code> commands hand on layout records, and those end up in the file as codes.' },
      { q: 'Which of these is a fine thing to put <b>after</b> <code>Format-Table</code>?',
        options: ['<code>Sort-Object Name</code>', '<code>Export-Csv -Path .\\list.csv</code>', '<code>Out-File -FilePath .\\list.txt</code>', '<code>Where-Object Status -eq Running</code>'], answer: 2,
        why: '<code>Out-File</code> writes what you would see on screen, so it knows what to do with layout records. The other three need the real properties, and those are gone.' }
    ]
  });
})();
