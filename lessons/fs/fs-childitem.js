/* Visual data matches the sandbox's sample folder C:\demo. */
(function () {
  const row = (k, Mode, Name, Length) => ({ k, cells: { Mode, Name, Length } });
  const APP = row('app', '-a---', 'app.log', 48213);
  const ERR = row('err', '-a---', 'error.log', 9120);
  const NOV = row('nov', '-a---', '2026-11.log', 120400);
  const DEC = row('dec', '-a---', '2026-12.log', 88310);
  const TOP = [
    row('logs', 'd----', 'logs', null), row('scripts', 'd----', 'scripts', null), APP, row('zip', '-a---', 'backup.zip', 7340032), row('json', '-a---', 'data.json', 2210),
    ERR, row('txt', '-a---', 'notes.txt', 640), row('csv', '-a---', 'report.csv', 15340), row('ps1', '-a---', 'setup.ps1', 3105)
  ];
  const isLog = (r) => r === APP || r === ERR;
  const mark = (r, s) => Object.assign({}, r, { s });
  const HEAD = { k: 'h-top', head: 'Directory: C:\\demo' }, SUB = { k: 'h-logs', head: 'Directory: C:\\demo\\logs' };
  const fetched = (n, tone) => [{ label: 'items fetched', value: n, tone }];

  PSG.lesson({
    id: 'fs-childitem',

    lead: '<code>Get-ChildItem</code> lists files and folders as objects. <code>-Filter</code> picks names, <code>-Recurse</code> looks inside subfolders, <code>-File</code> and <code>-Directory</code> pick one kind, and <code>Length</code> gives you the size in bytes.',
    why: 'On a folder with hundreds of thousands of files, fetching everything and then throwing most of it away can make you wait a long time for a few results. <code>-Filter</code> skips the files you do not want while the folder is being read. And because you get objects, not text, finding the biggest files or adding up their size takes one line.',

    visual: {
      steps: [
        { title: 'Get-ChildItem', cols: ['Mode', 'Name', 'Length'], rows: [HEAD].concat(TOP), meters: fetched(9, ''), note: '9 objects: 2 folders, 7 files',
          caption: 'Every file and folder is an object. A <code>d</code> in <code>Mode</code> means folder, and folders show no <code>Length</code>.' },
        { title: 'Get-ChildItem | Where-Object Name -like *.log', hot: 'Name', rows: [HEAD].concat(TOP.map((r) => (isLog(r) ? r : mark(r, 'drop')))), meters: fetched(9, 'bad'), note: '9 fetched, 7 thrown away',
          caption: 'Filter late: <code>Get-ChildItem</code> fetches all nine, then <code>Where-Object</code> throws seven away.' },
        { title: 'Get-ChildItem -Filter *.log', rows: [HEAD, APP, ERR], meters: fetched(2, 'good'), note: '2 objects',
          caption: 'Filter early: with <code>-Filter</code> the names are checked while the folder is read. Same answer, but only two objects were ever made.' },
        { title: 'Get-ChildItem -Filter *.log -Recurse', rows: [HEAD, APP, ERR, SUB, mark(NOV, 'new'), mark(DEC, 'new')], meters: fetched(4, 'good'), note: '4 objects',
          caption: '<code>-Recurse</code> also looks inside every subfolder. Two more logs were hiding in <code>logs</code>.' },
        { title: 'Get-ChildItem -Filter *.log -Recurse | Sort-Object Length -Descending', hot: 'Length', sort: 'desc', rows: [SUB, NOV, DEC, HEAD, APP, ERR],
          caption: '<code>Length</code> is a real number of bytes, so <code>Sort-Object</code> puts the biggest first.' },
        { title: 'Get-ChildItem -Filter *.log -Recurse | Measure-Object Length -Sum', cols: ['Count', 'Sum', 'Property'], hot: 'Sum', sort: '',
          rows: [{ k: 'sum', s: 'hot', cells: { Count: 4, Sum: 266043, Property: 'Length' } }], note: '266043 bytes is about 260 KB',
          caption: '<code>Measure-Object Length -Sum</code> squeezes the four files into one answer: 266043 bytes in total.' }
      ],
      interval: 2400
    },

    sandbox: {
      title: 'Try it: search the C:\\demo folder',
      suggest: ['Get-ChildItem', 'Get-ChildItem -Filter *.log', 'Get-ChildItem -Recurse -File', 'Sort-Object Length -Descending', 'Measure-Object Length -Sum'],
      missions: [
        { text: 'List everything in the current folder.', hint: 'Get-ChildItem',
          test: (e) => e.ok && e.cmds.join() === 'Get-ChildItem' && e.out.length === 9 },
        { text: 'List only the folders.', hint: 'Get-ChildItem -Directory',
          test: (e) => e.ok && e.has('Get-ChildItem') && e.out.length === 2 && e.out.every((o) => o.PSIsContainer === true) },
        { text: 'Use <code>-Filter</code> to list only the <code>.log</code> files in this folder.', hint: 'Get-ChildItem -Filter *.log',
          test: (e) => e.ok && /\s-filt/i.test(e.line) && e.stages[0].out === 2 && e.out.map((o) => o.Name).sort().join() === 'app.log,error.log' },
        { text: 'Now find the <code>.log</code> files in the subfolders too.', hint: 'Get-ChildItem -Filter *.log -Recurse',
          test: (e) => e.ok && /\s-filt/i.test(e.line) && e.stages[0].out === 4 && e.out.length === 4 && e.out.every((o) => o.Extension === '.log') },
        { text: 'Get the same four files the slow way, with <code>-Recurse</code> and <code>Where-Object</code>. Look at the board: how many objects were fetched this time?', hint: "Get-ChildItem -Recurse | Where-Object Extension -eq '.log'",
          test: (e) => e.ok && e.has('Where-Object') && e.stages[0].out >= 10 && e.out.length === 4 && e.out.every((o) => o.Extension === '.log') },
        { text: 'Find the files in this folder that are bigger than <code>10KB</code>.', hint: 'Get-ChildItem -File | Where-Object Length -gt 10KB',
          test: (e) => e.ok && e.has('Where-Object') && e.out.map((o) => o.Name).sort().join() === 'app.log,backup.zip,report.csv' },
        { text: 'Show the 3 biggest files, subfolders included, with only <code>Name</code> and <code>Length</code>.', hint: 'Get-ChildItem -Recurse -File | Sort-Object Length -Descending | Select-Object -First 3 Name, Length',
          test: (e) => e.ok && e.has('Sort-Object') && e.out.map((o) => PSG.Shell.getProp(o, 'Name')).join() === 'backup.zip,2026-11.log,2026-12.log' && e.out.every((o) => Object.keys(o).length === 2 && PSG.Shell.getProp(o, 'Length') > 0) },
        { text: 'Add up the size of all four <code>.log</code> files, subfolders included.', hint: 'Get-ChildItem -Filter *.log -Recurse | Measure-Object Length -Sum',
          test: (e) => e.ok && /Measure/i.test(e.line) && e.out.length === 1 && (e.out[0] === 266043 || e.out[0].Sum === 266043) }
      ]
    },

    code: [
      { label: 'Fetch all, then filter', lang: 'ps', src: `# makes an object for every file and folder,
# then throws most of them away
Get-ChildItem -Path C:\\demo -Recurse |
    Where-Object Name -like '*.log'` },
      { label: 'Filter while listing', lang: 'ps', src: `# the names are checked while the folder is read,
# so only the matching files become objects
Get-ChildItem -Path C:\\demo -Recurse -File -Filter *.log` },
      { label: 'Size of a folder', lang: 'ps', src: `# -Recurse reaches the subfolders, -File leaves out the folders themselves,
# -Force counts hidden files too
$total = Get-ChildItem -Path C:\\demo -Recurse -File -Force |
    Measure-Object Length -Sum

# Length is in bytes, so divide by 1MB to get megabytes
$total.Sum / 1MB` }
    ],

    tips: [
      'Use <code>-Filter</code> for the name, then <code>Where-Object</code> for anything else, such as size or date. <b>Why</b> <code>-Filter</code> only understands names with <code>*</code> and <code>?</code>. It cannot test <code>Length</code>, but it can make sure <code>Where-Object</code> has far fewer files to check.',
      'Need two patterns? <code>-Filter</code> takes only one. Use <code>Get-ChildItem -Recurse -Include *.log, *.csv</code>. <b>Why</b> <code>-Include</code> accepts a list, but it checks names after they are fetched, so it is slower. Use it only when one <code>-Filter</code> is not enough.',
      'Compare sizes with <code>10KB</code>, <code>5MB</code> or <code>1GB</code>. <b>Why</b> <code>Length</code> is in bytes, and <code>5MB</code> is much harder to get wrong than <code>5242880</code>.',
      'File seems to be missing? Add <code>-Force</code>. <b>Why</b> <code>Get-ChildItem</code> leaves out hidden files unless you ask for them, so a file can be there and still not be listed. (Not in the sandbox.)',
      'Folder tree too deep? Use <code>-Depth 1</code> to go down one level of subfolders only. <b>Why</b> a full <code>-Recurse</code> from the top of a drive visits everything and can take many minutes. (Not in the sandbox.)'
    ],

    commands: [
      { cmd: 'Get-ChildItem -Path C:\\demo -Filter *.log -Recurse -File', why: 'Finds files by name in a whole folder tree without fetching everything else.' },
      { cmd: 'Get-ChildItem -Directory', why: 'Lists only folders, so you see the layout without the files in the way.' },
      { cmd: 'Get-ChildItem -Recurse -File | Sort-Object Length -Descending | Select-Object -First 10 FullName, Length', why: 'Finds what is filling up the disk. <code>FullName</code> tells you which folder each file is in.' },
      { cmd: 'Get-ChildItem -Recurse -File | Measure-Object Length -Sum', why: 'Gives the number of files and their total size in bytes. Hidden files are not counted unless you add <code>-Force</code>.' }
    ],

    gotcha: 'Using <code>-Include</code> as if it were <code>-Filter</code>. <code>Get-ChildItem -Path C:\\demo -Include *.log</code> returns nothing and shows no error, even when the folder is full of logs. <code>-Include</code> needs either <code>-Recurse</code> or a <code>*</code> at the end of the path (<code>C:\\demo\\*</code>). For one pattern, <code>-Filter *.log</code> just works.',

    quiz: [
      { q: 'Why is <code>Get-ChildItem -Recurse -Filter *.log</code> usually faster than <code>Get-ChildItem -Recurse | Where-Object Name -like *.log</code>?',
        options: ['It only looks in the first folder', 'Names are checked while the folders are read, so files you do not want never become objects', 'It reads the inside of the files instead of the names', 'It remembers the answer from last time'], answer: 1,
        why: 'Both visit every subfolder and give the same files. The difference is that <code>Where-Object</code> can only throw objects away after they have been made and sent down the pipeline.' },
      { q: 'A file has <code>Length</code> 48213. What does that mean?',
        options: ['The file has 48213 lines', 'The file is 48213 KB', 'Its path is 48213 characters long', 'The file is 48213 bytes, about 47 KB'], answer: 3,
        why: 'For files, <code>Length</code> is the size in bytes. Divide by <code>1KB</code> or <code>1MB</code> to get a number that is easier to read.' },
      { q: 'What do you need to get the total size of a folder, <b>including its subfolders</b>?',
        options: ['<code>Get-ChildItem -Recurse -File | Measure-Object Length -Sum</code>', '<code>Get-ChildItem -Directory | Measure-Object Length -Sum</code>', '<code>Get-ChildItem | Measure-Object</code>', '<code>Get-ChildItem -Recurse | Sort-Object Length</code>'], answer: 0,
        why: '<code>-Recurse</code> brings in the files from every subfolder and <code>-Sum</code> adds up their sizes. Folder objects carry no size of their own, so listing only folders cannot give you a total. Add <code>-Force</code> if hidden files should count too.' }
    ]
  });
})();
