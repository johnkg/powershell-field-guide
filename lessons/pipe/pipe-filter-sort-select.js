/* Pilot lesson (interactive). Visual data is illustrative and simpler than the sandbox's sample data. */
(function () {
  // five processes, in the order Get-Process lists them (by name)
  const P = [
    { k: 'c', label: 'chrome', cpu: 241.9, ws: 412 },
    { k: 'd', label: 'Code', cpu: 133.5, ws: 388 },
    { k: 'n', label: 'notepad', cpu: 0.4, ws: 18 },
    { k: 'p', label: 'pwsh', cpu: 12.6, ws: 98 },
    { k: 's', label: 'Spotify', cpu: 512.3, ws: 296 }
  ];
  const busy = (p) => p.cpu > 100;
  const full = (p, at, s) => ({ k: p.k, label: p.label, type: 'Process', at, s, props: { CPU: p.cpu, 'WS(MB)': p.ws } });
  const nameOnly = (p, at, s) => ({ k: p.k, label: p.label, type: 'Selected', at, s, props: {} });
  const nameCpu = (p, at) => ({ k: p.k, label: p.label, type: 'Selected', at, props: { CPU: p.cpu } });
  const sorted = P.filter(busy).sort((a, b) => b.cpu - a.cpu);
  const hot = (stages, n, s) => stages.map((st, i) => (i === n ? Object.assign({}, st, { s: s || 'hot' }) : st));

  const A = [{ k: 'a0', cmd: 'Get-Process' }, { k: 'a1', cmd: 'Select-Object Name' }, { k: 'a2', cmd: 'Where-Object CPU -gt 100' }];
  const B = [{ k: 'b0', cmd: 'Get-Process' }, { k: 'b1', cmd: 'Where-Object CPU -gt 100' }, { k: 'b2', cmd: 'Sort-Object CPU -Descending', note: 'waits for all input' }, { k: 'b3', cmd: 'Select-Object Name, CPU' }];

  PSG.lesson({
    id: 'pipe-filter-sort-select',

    lead: '<code>Where-Object</code> keeps the objects you want, <code>Sort-Object</code> puts them in order, <code>Select-Object</code> trims them to the properties you need. Run them in the wrong order and the answer silently disappears.',
    why: 'Each stage only sees what the stage before it handed over. If <code>Select-Object</code> runs first, the property you wanted to filter or sort on is already gone, and PowerShell does not complain. A filter like <code>-gt 100</code> returns nothing, and a sort leaves everything in the wrong order. Filtering early also means every later stage has less work to do.',

    visual: {
      lanes: [
        { label: 'Select first', type: 'pipeline', steps: [
          { stages: hot(A, 0), items: P.map((p) => full(p, 0)) },
          { stages: hot(A, 1), items: P.map((p) => nameOnly(p, 1)) },
          { stages: hot(A, 2, 'bad'), items: P.map((p) => nameOnly(p, 2, 'drop')) },
          { stages: A, items: P.map((p) => nameOnly(p, 2, 'drop')) },
          { meters: [{ label: 'results', value: 0, tone: 'bad' }, { label: 'errors', value: 0, tone: 'warn' }] }
        ] },
        { label: 'Filter first', type: 'pipeline', steps: [
          { stages: hot(B, 0), items: P.map((p) => full(p, 0)) },
          { stages: hot(B, 1), items: P.map((p) => full(p, 1, busy(p) ? '' : 'drop')) },
          { stages: hot(B, 2), items: sorted.map((p) => full(p, 2)).concat(P.filter((p) => !busy(p)).map((p) => full(p, 1, 'drop'))) },
          { stages: hot(B, 3), items: sorted.map((p) => nameCpu(p, 3)).concat(P.filter((p) => !busy(p)).map((p) => full(p, 1, 'drop'))) },
          { stages: B, items: sorted.map((p) => nameCpu(p, 4)).concat(P.filter((p) => !busy(p)).map((p) => full(p, 1, 'drop'))), meters: [{ label: 'results', value: 3, tone: 'good' }] }
        ] }
      ],
      captions: [
        'Both pipelines start with the same five process objects. Each card carries <code>Name</code>, <code>CPU</code> and more.',
        'Top: <code>Select-Object Name</code> runs first and throws away every other property. Bottom: <code>Where-Object</code> tests <code>CPU</code> and drops the two quiet processes.',
        'Top: <code>Where-Object CPU -gt 100</code> asks for a property that no longer exists. <code>$null -gt 100</code> is false, so every card drops. Bottom: <code>Sort-Object</code> reorders the survivors, busiest first.',
        'Bottom: <code>Select-Object Name, CPU</code> trims the cards only after filtering and sorting are done.',
        'The top one returns nothing and shows no error. The bottom one returns the three busy processes. Rule of thumb: filter, then sort, then select.'
      ],
      interval: 2200
    },

    sandbox: {
      title: 'Try it: filter, sort, select',
      suggest: ['Get-Process', 'Get-Process | Get-Member', 'Where-Object CPU -gt 100', 'Sort-Object CPU -Descending', 'Select-Object -First 3 Name, WS', 'Get-Service'],
      missions: [
        { text: 'List every process.', hint: 'Get-Process', test: (e) => e.ok && e.stages.length === 1 && e.has('Get-Process') },
        { text: 'Find out which properties a process object has.', hint: 'Get-Process | Get-Member', test: (e) => e.ok && e.has('Get-Process') && e.has('Get-Member') },
        { text: 'Keep only processes that used more than 100 seconds of <code>CPU</code>.', hint: 'Get-Process | Where-Object CPU -gt 100',
          test: (e) => e.ok && e.has('Where-Object') && e.out.length === 4 && e.out.every((o) => o.CPU > 100) },
        { text: 'Sort those busy processes so the busiest comes first.', hint: 'Get-Process | Where-Object CPU -gt 100 | Sort-Object CPU -Descending',
          test: (e) => e.ok && e.has('Sort-Object') && e.out.length === 4 && e.out.every((o, n, a) => o.CPU > 100 && (n === 0 || a[n - 1].CPU >= o.CPU)) },
        { text: 'Show the top 3 processes by memory (<code>WS</code>) with only two properties: <code>Name</code> and <code>WS</code>.', hint: 'Get-Process | Sort-Object WS -Descending | Select-Object -First 3 Name, WS',
          test: (e) => e.ok && e.out.length === 3 && e.out.every((o) => Object.keys(o).length === 2 && Object.keys(o).some((k) => /^name$/i.test(k))) && e.out.map((o) => o.Name || o.name).join() === 'chrome,Code,Spotify' },
        { text: 'Spring the trap on purpose: <code>Select-Object Name</code> <i>before</i> <code>Where-Object CPU -gt 100</code>. Notice there is no error, and no output.', hint: 'Get-Process | Select-Object Name | Where-Object CPU -gt 100',
          test: (e) => e.ok && e.out.length === 0 && e.cmds.indexOf('Select-Object') > -1 && e.cmds.indexOf('Select-Object') < e.cmds.indexOf('Where-Object') },
        { text: 'Switch to services: list only the ones whose <code>Status</code> is <code>Stopped</code>.', hint: "Get-Service | Where-Object Status -eq 'Stopped'",
          test: (e) => e.ok && e.has('Get-Service') && e.out.length === 4 && e.out.every((o) => o.Status === 'Stopped') },
        { text: 'Count the running services in one line.', hint: '(Get-Service | Where-Object Status -eq Running).Count',
          test: (e) => e.ok && /Get-Service|gsv/i.test(e.line) && (e.out[0] === 7 || (e.has('Measure-Object') && e.out[0] && e.out[0].Count === 7)) }
      ]
    },

    code: [
      { label: 'Select first (returns nothing)', lang: 'ps', src: `# CPU is thrown away before Where-Object can test it
Get-Process |
    Select-Object Name |
    Where-Object CPU -gt 100` },
      { label: 'Filter, sort, select', lang: 'ps', src: `# filter, then sort, then trim
Get-Process |
    Where-Object CPU -gt 100 |
    Sort-Object CPU -Descending |
    Select-Object Name, CPU` },
      { label: 'Two conditions', lang: 'ps', src: `# the short form takes one condition; use a script block for more
Get-Process | Where-Object { $_.CPU -gt 100 -and $_.Name -like 'c*' }` }
    ],

    tips: [
      'One condition? <code>Where-Object CPU -gt 100</code> reads well. Two or more? Use a script block: <code>Where-Object { $_.CPU -gt 100 -and $_.Name -like \'c*\' }</code>. <b>Why</b> the short form cannot join conditions with <code>-and</code>.',
      'Filter left: <code>Get-Process -Name chrome</code> beats <code>Get-Process | Where-Object Name -eq chrome</code>. <b>Why</b> the processes you do not want never enter the pipeline, so there is less to pass along and throw away.',
      '<code>Select-Object -First 5</code> after a sort gives you a "top 5". <b>Why</b> without the sort you get the first five in whatever order they arrived.',
      'Not sure of a property name? Pipe to <code>Get-Member</code> first. <b>Why</b> a misspelt property in <code>Where-Object</code> does not error, it quietly gives the wrong answer: usually nothing, and with <code>-ne</code> everything.'
    ],

    commands: [
      { cmd: 'Get-Process | Get-Member -MemberType Properties', why: 'Lists every property you can filter and sort on. The s matters: plain <code>Property</code> would leave out <code>Name</code>, <code>CPU</code> and <code>WS</code>.' },
      { cmd: 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 5 Name, CPU', why: 'Top five busiest processes, names and CPU only.' },
      { cmd: "Get-Service | Where-Object Status -eq 'Running' | Measure-Object", why: 'Counts objects instead of eyeballing a long list.' }
    ],

    gotcha: 'Putting <code>Select-Object</code> early "to keep things tidy". Every property you leave out is gone for the rest of the pipeline, and filters on it quietly give the wrong answer. Trim at the end.',

    quiz: [
      { q: 'What does <code>Get-Process | Select-Object Name | Where-Object CPU -gt 100</code> return?',
        options: ['The busy processes, names only', 'An error: property CPU not found', 'Nothing, and no error', 'Every process'], answer: 2,
        why: 'After <code>Select-Object Name</code> each object only has <code>Name</code>. <code>CPU</code> reads as <code>$null</code>, and <code>$null -gt 100</code> is false for every object.' },
      { q: 'Best order for "top 3 processes by memory, showing name and memory only"?',
        options: ['Select-Object Name, WS, then Sort-Object WS, then Select-Object -First 3', 'Sort-Object WS -Descending, then Select-Object -First 3 Name, WS', 'Select-Object -First 3, then Sort-Object WS -Descending', 'Format-Table Name, WS, then Sort-Object WS'], answer: 1,
        why: 'Sort first so "first 3" means the biggest. Taking 3 before sorting picks the first three that arrive, not the biggest, and <code>Format-Table</code> before <code>Sort-Object</code> breaks the pipeline.' },
      { q: 'You need CPU above 100 <b>and</b> a name starting with c. What works?',
        options: ["Where-Object CPU -gt 100 -and Name -like 'c*'", "Where-Object CPU -gt 100, Name -like 'c*'", "Where-Object { $_.CPU -gt 100 -and $_.Name -like 'c*' }", "Select-Object { $_.CPU -gt 100 -and $_.Name -like 'c*' }"], answer: 2,
        why: 'The short <code>Where-Object Prop -op Value</code> form takes a single condition. A script block can combine any number with <code>-and</code> / <code>-or</code>.' }
    ]
  });
})();
