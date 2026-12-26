/* Service names and file sizes are a part of the sandbox's sample data. Illustrative. */
(function () {
  const SV = [['Spooler', 'Running'], ['Fax', 'Stopped'], ['BITS', 'Running'], ['sshd', 'Stopped'], ['Themes', 'Running']];
  const FL = [['app.log', 48213], ['error.log', 9120], ['report.csv', 15340], ['data.json', 2210]];
  const svc = (s) => (p) => ({ k: p[0], s: s || '', cells: { Name: p[0], Status: p[1] } });
  const inState = (st) => SV.filter((p) => p[1] === st);
  const stat = (name, v) => ({ k: 'm' + name, s: v === '' ? 'dim' : 'new', cells: { Field: name, Value: v } });

  // for the missions
  const col = (o, name) => { const k = Object.keys(o || {}).find((x) => x.toLowerCase() === name); return k === undefined ? undefined : o[k]; };
  const sizes = (out) => out.map((g) => col(g, 'name') + ':' + col(g, 'count')).sort().join();

  PSG.lesson({
    id: 'pipe-group-measure',

    lead: '<code>Group-Object</code> puts objects with the same value together and counts them. <code>Measure-Object</code> turns a whole column into one answer: a sum, an average, the biggest or the smallest value.',
    why: 'Questions like "how many services are stopped?" or "how big are these files together?" often end up as a loop with counters. It is easy to forget to set a counter to zero, or to add the wrong thing. These two commands do the counting for you in one line, so there is less to get wrong.',

    visual: {
      steps: [
        { title: 'Get-Service', cols: ['Name', 'Status'], rows: SV.map(svc()), note: '5 services, mixed',
          caption: 'Five services in a mixed order. How many are running, and how many are stopped?' },
        { title: 'Group-Object Status', cols: ['Name', 'Status'], hot: 'Status',
          rows: [{ k: 'gR', head: 'Running (3)' }].concat(inState('Running').map(svc()), [{ k: 'gS', head: 'Stopped (2)' }], inState('Stopped').map(svc())), note: 'one group for each value',
          caption: '<code>Group-Object Status</code> looks at <code>Status</code> and puts equal values in the same group.' },
        { title: 'what you get back', cols: ['Count', 'Name', 'Group'], weights: { Count: 0.6, Group: 1.8 }, rows: [
          { k: 'oR', s: 'new', cells: { Count: 3, Name: 'Running', Group: '{Spooler, BITS, Themes}' } }, { k: 'oS', s: 'new', cells: { Count: 2, Name: 'Stopped', Group: '{Fax, sshd}' } }], note: '2 group objects',
          caption: 'You get one object per group. <code>Count</code> is how many, <code>Name</code> is the value as text, and <code>Group</code> holds the services.' },
        { title: "the Stopped group's .Group", cols: ['Name', 'Status'], rows: inState('Stopped').map(svc('hot')), note: 'the original service objects',
          caption: 'Nothing was lost. <code>.Group</code> gives you the original objects back, so you can keep working with them.' },
        { title: 'Get-ChildItem -File', cols: ['Name', 'Length'], hot: 'Length', rows: FL.map((p) => ({ k: p[0], cells: { Name: p[0], Length: p[1] } })), note: '4 files, Length is in bytes',
          caption: 'Now a different question. Four files, each with a size in <code>Length</code>. How big are they together?' },
        { title: 'Measure-Object Length -Sum', cols: ['Field', 'Value'], rows: [stat('Count', 4), stat('Sum', 74883), stat('Average', ''), stat('Maximum', ''), stat('Minimum', '')], note: '1 object (main fields shown)',
          caption: 'The four rows become <b>one</b> object. Only <code>Count</code> and the <code>Sum</code> you asked for are filled. The other fields are there, but empty.' }
      ],
      interval: 2900
    },

    sandbox: {
      title: 'Try it: count, sum and group',
      suggest: ['Get-Process | Measure-Object', 'Measure-Object WS -Sum', 'Get-Service | Group-Object Status', 'Where-Object Count -gt 1', '(Get-Process | Measure-Object WS -Sum).Sum'],
      missions: [
        { text: 'Count the processes with <code>Measure-Object</code>.', hint: 'Get-Process | Measure-Object',
          test: (e) => e.ok && /\bmeasure\b/i.test(e.line) && e.out.length === 1 && (e.out[0] === 12 || col(e.out[0], 'count') === 12) },
        { text: 'How much memory do all processes use together? Add up the <code>WS</code> column.', hint: 'Get-Process | Measure-Object WS -Sum',
          test: (e) => e.ok && /\bmeasure\b/i.test(e.line) && e.out.length === 1 && (e.out[0] === 1893728256 || col(e.out[0], 'sum') === 1893728256) },
        { text: 'Get two answers in one command: the total size of the files in this folder (<code>Length</code>) and the size of the biggest one.', hint: 'Get-ChildItem -File | Measure-Object Length -Sum -Maximum',
          test: (e) => e.ok && e.out.length === 1 && col(e.out[0], 'sum') === 7418660 && col(e.out[0], 'maximum') === 7340032 },
        { text: 'Get <b>only a number</b>: the total <code>WS</code> of all processes in megabytes. Put the pipeline in <code>( )</code>, take <code>.Sum</code>, then divide by <code>1MB</code>.', hint: '(Get-Process | Measure-Object WS -Sum).Sum / 1MB',
          test: (e) => e.ok && /\bmeasure\b/i.test(e.line) && e.out.length === 1 && Number(e.out[0]) === 1806 },
        { text: 'How many services are running, and how many are stopped? Group them by <code>Status</code>.', hint: 'Get-Service | Group-Object Status',
          test: (e) => e.ok && e.has('Group-Object') && sizes(e.out) === 'Running:7,Stopped:4' },
        { text: 'Use the groups to get the <b>stopped service objects</b> themselves. Pick the group named <code>Stopped</code> and open its <code>.Group</code>.', hint: "(Get-Service | Group-Object Status | Where-Object Name -eq 'Stopped').Group",
          test: (e) => e.ok && (e.has('Group-Object') || /\.Group\b/i.test(e.line)) && e.out.length === 4 && e.out.every((o) => col(o, 'status') === 'Stopped' && col(o, 'displayname')) },
        { text: 'Which programs run more than once? Group the processes by <code>Name</code> and keep only the groups with a <code>Count</code> above 1.', hint: 'Get-Process | Group-Object Name | Where-Object Count -gt 1',
          test: (e) => e.ok && e.has('Group-Object') && sizes(e.out) === 'chrome:3,svchost:2' },
        { text: 'Challenge: show <code>Name</code> and <code>MB</code>, the total memory for each program name, biggest first. Inside a calculated property, <code>$_.Group</code> holds the processes of that group.', hint: "Get-Process | Group-Object Name | Select-Object Name, @{ Name = 'MB'; Expression = { ($_.Group | Measure-Object WS -Sum).Sum / 1MB } } | Sort-Object MB -Descending",
          test: (e) => e.ok && e.out.length === 9 && e.out.slice(0, 3).map((o) => col(o, 'name') + Number(col(o, 'mb'))).join() === 'chrome709,Code388,Spotify296' && e.out.some((o) => col(o, 'name') === 'svchost' && Number(col(o, 'mb')) === 41) }
      ]
    },

    code: [
      { label: 'Before: counters', lang: 'ps', src: `$running = 0
$stopped = 0
foreach ($s in Get-Service) {
    if ($s.Status -eq 'Running') { $running++ }
    # everything else is counted as stopped, also 'Paused': a hidden bug
    else { $stopped++ }
}

$total = 0
foreach ($f in Get-ChildItem -File) { $total += $f.Length }` },
      { label: 'After: one line each', lang: 'ps', src: `# one group for every state that really exists
Get-Service | Group-Object Status

# total size of the files, in megabytes
$total = (Get-ChildItem -File | Measure-Object Length -Sum).Sum
[math]::Round($total / 1MB, 2)` },
      { label: 'Group, then measure', lang: 'ps', src: `# how much space does each file type use?
Get-ChildItem -File -Recurse |
    Group-Object Extension |
    Select-Object Name, Count, @{
        Name       = 'MB'
        Expression = { [math]::Round(($_.Group | Measure-Object Length -Sum).Sum / 1MB, 2) }
    } |
    Sort-Object MB -Descending` },
      { label: 'Look up by key', lang: 'ps', src: `# -AsHashTable: get a group by its name, without searching
$byStatus = Get-Service | Group-Object Status -AsHashTable -AsString

$byStatus['Stopped'].Count
$byStatus['Stopped'] | Select-Object -First 3` }
    ],

    tips: [
      'You must ask for each answer: <code>Measure-Object Length -Sum -Average -Maximum</code>. <b>Why</b> without a switch you only get <code>Count</code>. The other fields are on the screen but empty. In PowerShell 7, <code>-AllStats</code> fills them all; Windows PowerShell 5.1 does not have it.',
      'Need just the counts? Add <code>-NoElement</code> to <code>Group-Object</code>. <b>Why</b> the objects are then left out of the result. The list is easier to read, but you have no <code>.Group</code> to work with.',
      'Add <code>Sort-Object Count -Descending</code> after <code>Group-Object</code>. <b>Why</b> groups are not listed by size, so in a long list the biggest group is easy to miss.',
      'The <code>Name</code> of a group is always text. If you grouped by a number, sort with <code>Sort-Object { [int]$_.Name }</code>. <b>Why</b> text is compared letter by letter, so <code>10</code> would come before <code>9</code>.',
      'With <code>-AsHashTable</code>, add <code>-AsString</code> too. <b>Why</b> without it, the keys keep their own type. A service status is not plain text, so <code>$byStatus[\'Stopped\']</code> can come back empty even though the group exists.'
    ],

    commands: [
      { cmd: 'Get-Service | Group-Object Status -NoElement', why: 'A small table with only the number of services in each state.' },
      { cmd: '(Get-ChildItem -File -Recurse | Measure-Object Length -Sum).Sum / 1MB', why: 'The size of all files in a folder and its subfolders, as one number. Hidden files are not counted unless you add <code>-Force</code>.' },
      { cmd: 'Get-Process | Sort-Object WS -Descending | Select-Object -First 1', why: 'Finds the biggest process. <code>Measure-Object -Maximum</code> gives you the biggest <b>number</b>, but not whose number it is.' },
      { cmd: 'Get-ChildItem -File | Group-Object Extension | Sort-Object Count -Descending', why: 'Shows which file types you have most of.' }
    ],

    gotcha: 'Forgetting the switch: <code>(Get-ChildItem -File | Measure-Object Length).Sum / 1MB</code>. You did not ask for <code>-Sum</code>, so <code>Sum</code> is empty. PowerShell treats empty as 0 in a calculation, so the answer is <code>0</code>, with no error. If a total is 0 and you did not expect that, first check that the switch is there.',

    quiz: [
      { q: 'What do you find in the <code>Average</code> field after <code>Get-Process | Measure-Object WS -Sum</code>?',
        options: ['The average of <code>WS</code>', 'Nothing, because you did not ask for it', 'The same number as <code>Sum</code>', '<code>Average</code> is only a word on the screen, not a field'], answer: 1,
        why: 'All the fields exist, but <code>Measure-Object</code> only works out the ones you name. Add <code>-Average</code> to fill it.' },
      { q: 'You want the <b>name</b> of the process that uses the most memory. What works?',
        options: ['<code>Get-Process | Measure-Object WS -Maximum</code>', '<code>Get-Process | Group-Object WS</code>', '<code>Get-Process | Measure-Object Name -Sum</code>', '<code>Get-Process | Sort-Object WS -Descending | Select-Object -First 1</code>'], answer: 3,
        why: '<code>Measure-Object -Maximum</code> only returns the number. Sorting keeps the whole process object, so you can see its name too.' },
      { q: 'What is inside <code>.Group</code> of a group made by <code>Group-Object Status</code>?',
        options: ['The original service objects', 'The names of the services as text', 'The number of services', 'The value they have in common'], answer: 0,
        why: 'The real objects are kept, so <code>.Group | Sort-Object Name</code> just works. The number is in <code>Count</code>, and the shared value is in <code>Name</code>.' }
    ]
  });
})();
