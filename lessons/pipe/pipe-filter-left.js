/* All timings are illustrative. Bars add up each kind of work; a real pipeline mixes them as objects flow through.
   Scenes: 1-2 files by name (10 s axis), 3 event log (24 s axis), 4 name + size (10 s axis). */
(function () {
  const read = (end) => ({ k: 'read', label: 'read', start: 0, end, kind: 'net', note: end + ' s' });
  const make = (start, end, note) => ({ k: 'make', label: 'objects', start, end, kind: 'run', note });
  const test = (start, end, note) => ({ k: 'test', label: 'filter', start, end, kind: 'wait', note });
  const made = (value, tone) => ({ label: 'objects made', value, tone });
  const total = (value, tone) => ({ label: 'total', value, tone });

  PSG.lesson({
    id: 'pipe-filter-left',

    lead: 'Filter as far left as you can. If the first command has a parameter that can pick what you want, such as <code>-Name</code> or <code>-Filter</code>, use it instead of fetching everything and throwing most of it away with <code>Where-Object</code>.',
    why: '<code>Where-Object</code> can only throw an object away after PowerShell has fetched it, built it and passed it along. On a big folder or a long event log, that is where most of the waiting goes. Filter at the source and the things you do not want are never built at all.',

    visual: {
      lanes: [
        { label: 'Where-Object', type: 'timeline', steps: [
          { total: 10, unit: 's', cursor: 2, bars: [read(2)], meters: [] },
          { cursor: 9, bars: [read(2), make(2, 6, '100,000 made'), test(6, 9, '3 s')], meters: [made('100,000', 'bad'), total('9 s', 'bad')] },
          { total: 24, cursor: 20, bars: [read(2), make(2, 18, '40,000 made'), test(18, 20, '2 s')], meters: [made('40,000', 'bad'), total('20 s', 'bad')] },
          { total: 10, cursor: 9, bars: [read(2), make(2, 6, '100,000 made'), test(6, 9, '3 s')], meters: [made('100,000', 'bad'), total('9 s', 'bad')] }
        ] },
        { label: 'Filter at the source', type: 'timeline', steps: [
          { total: 10, unit: 's', cursor: 2, bars: [read(2)], meters: [] },
          { cursor: 2.1, bars: [read(2), make(2, 2.1, '500 made')], meters: [made('500', 'good'), total('~2 s', 'good')] },
          { total: 24, cursor: 2.1, bars: [read(2), make(2, 2.1, '120 made')], meters: [made('120', 'good'), total('~2 s', 'good')] },
          { total: 10, cursor: 2.2, bars: [read(2), make(2, 2.1, '500 made'), test(2.1, 2.2, '500 tested')], meters: [made('500', 'good'), total('~2 s', 'good')] }
        ] }
      ],
      captions: [
        'Find the 500 log files among 100,000 files (all timings here are illustrative). Both sides have to read through the folders, which takes 2 seconds.',
        'Left: <code>Get-ChildItem | Where-Object</code> builds 100,000 objects and tests each one. Right: <code>Get-ChildItem -Filter *.log</code> checks the names while reading, so it builds only 500.',
        'Same idea with an event log. Left builds 40,000 event objects to keep 120 errors. Right uses <code>Get-WinEvent -FilterHashtable</code>, so only the 120 matching events become objects.',
        'Now you want logs over 1 MB, and <code>-Filter</code> cannot test size. Do both on the right: <code>-Filter</code> for the name first, then <code>Where-Object</code> for the size. It has only 500 files left to test.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: fetch everything', lang: 'ps', src: `# builds an object for every file and folder, then keeps a few
Get-ChildItem -Path C:\\demo -Recurse |
    Where-Object -Property Extension -eq '.log'

# builds an object for every event in the log
Get-WinEvent -LogName System |
    Where-Object -Property Level -eq 2` },
      { label: 'After: filter at the source', lang: 'ps', src: `# names are checked while reading (5.1 can also match .log2)
Get-ChildItem -Path C:\\demo -Recurse -Filter *.log

# only matching events become objects (Windows; Level 2 = Error)
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 2 }` },
      { label: 'Both together', lang: 'ps', src: `# -Filter narrows by name, Where-Object does what -Filter cannot
Get-ChildItem -Path C:\\demo -Recurse -File -Filter *.log |
    Where-Object -Property Length -gt 1MB` },
      { label: 'Another computer', lang: 'ps', src: `# slow: every process is sent over the network, then filtered here
Invoke-Command -ComputerName SRV01 -ScriptBlock { Get-Process } |
    Where-Object -Property WS -gt 500MB

# better: SRV01 does the filtering and sends back only the matches
Invoke-Command -ComputerName SRV01 -ScriptBlock {
    Get-Process | Where-Object -Property WS -gt 500MB
}` }
    ],

    tips: [
      'Look at the first command\'s parameters before you type <code>Where-Object</code>. Try <code>Get-Help Get-Service -Parameter *</code>. <b>Why</b> many commands can already pick by name, date or type, and that is usually shorter to type as well as faster.',
      'No <code>-Filter</code>? See if <code>-Name</code> takes wildcards: <code>Get-Service -Name win*</code>. <b>Why</b> <code>-Filter</code> is not on every command. <code>Get-Process</code> and <code>Get-Service</code> do not have it, but their <code>-Name</code> accepts <code>*</code>.',
      'Use <code>Where-Object</code> for what is left over. <b>Why</b> it can test any property and combine conditions, which most filter parameters cannot. It is a good second step after the source has cut the list down.',
      'Working with another computer? Put the filter inside the <code>Invoke-Command</code> block. <b>Why</b> everything outside the block runs on your computer, so all the objects have to cross the network first.',
      'Do not worry about tiny lists. <b>Why</b> with a few dozen objects you will not notice the difference. It starts to matter with thousands of files, long logs and remote computers.'
    ],

    commands: [
      { cmd: 'Get-Process -Name chrome', why: 'Gives you just the Chrome processes, with no <code>Where-Object</code> needed.' },
      { cmd: "Get-CimInstance -ClassName Win32_Process -Filter \"name='pwsh.exe'\"", why: 'Windows does the search and hands back only the matches. This filter has its own language: <code>=</code>, not <code>-eq</code>.' },
      { cmd: "Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 2; StartTime = (Get-Date).AddDays(-1) }", why: 'Gets errors from the last day without loading the whole log into PowerShell first.' },
      { cmd: 'Measure-Command { Get-ChildItem -Path C:\\demo -Recurse -Filter *.log }', why: 'Times the command, so you can compare both versions on your own files. Run each one twice: the second run is often faster because Windows remembers what it just read.' }
    ],

    gotcha: 'Thinking <code>-Filter</code> means the same thing everywhere. In <code>Get-ChildItem</code> it is a file name pattern with <code>*</code> and <code>?</code>. In <code>Get-CimInstance</code> it is a small query like <code>name=\'pwsh.exe\'</code>. PowerShell conditions such as <code>$_.Length -gt 1MB</code> work in neither of them. Check the command\'s help for the kind of filter it wants.',

    quiz: [
      { q: 'Why is <code>Get-ChildItem -Recurse -Filter *.log</code> usually faster than adding <code>Where-Object</code> at the end?',
        options: ['It skips the subfolders', 'It uses more processor cores', 'Files that do not match are never turned into objects', 'It only reads files changed today'], answer: 2,
        why: 'Both read through the same folders. With <code>-Filter</code>, names that do not match are skipped during the reading, so PowerShell has far fewer objects to build and test.' },
      { q: 'You want <code>.log</code> files bigger than 1 MB. What is the best plan?',
        options: ['<code>-Filter *.log</code> first, then <code>Where-Object</code> for the size', '<code>-Filter "Length -gt 1MB"</code>', 'Only <code>Where-Object</code>, because it can do both', '<code>-Filter *.log -gt 1MB</code>'], answer: 0,
        why: '<code>-Filter</code> understands names only. Let it cut the list down, then test the size of the few files that are left.' },
      { q: 'Which one makes the remote computer <code>SRV01</code> do the filtering?',
        options: ['<code>Invoke-Command -ComputerName SRV01 { Get-Process } | Where-Object WS -gt 500MB</code>', '<code>Invoke-Command -ComputerName SRV01 { Get-Process | Where-Object WS -gt 500MB }</code>', 'Both, there is no difference'], answer: 1,
        why: 'Code inside the braces runs on <code>SRV01</code>. A <code>Where-Object</code> after the closing brace runs on your computer, once every process has been sent to you.' }
    ]
  });
})();
