/* Visual Lab: one demo per primitive (placeholder data, real engine). Shown at #/lab and as the preview on planned lessons. */
(function () {
  const proc = (k, name, id, cpu, ws) => ({ k, label: name, type: 'Process', props: { Id: id, CPU: cpu, 'WS(MB)': ws } });
  const at = (it, col, extra) => Object.assign({}, it, { at: col }, extra || {});
  const P = [proc('a', 'chrome', 5232, 512.3, 412), proc('b', 'pwsh', 4120, 12.6, 98), proc('c', 'Code', 6604, 241.9, 388), proc('d', 'notepad', 9020, 0.4, 18)];
  const stages = [{ k: 's1', cmd: 'Get-Process' }, { k: 's2', cmd: 'Where-Object CPU -gt 100' }, { k: 's3', cmd: 'Select-Object Name, CPU' }];
  const slim = (it) => ({ props: { CPU: it.props.CPU }, type: 'Selected' });

  const row = (k, Name, Status, StartType) => ({ k, cells: { Status, Name, StartType } });
  const SV = [row('1', 'Spooler', 'Running', 'Automatic'), row('2', 'wuauserv', 'Stopped', 'Manual'), row('3', 'BITS', 'Running', 'Manual'), row('4', 'sshd', 'Stopped', 'Disabled'), row('5', 'Dnscache', 'Running', 'Automatic')];

  PSG.labDemos = [
    {
      type: 'pipeline', name: 'Pipeline', blurb: 'Objects travel card by card through each stage. Filtered ones drop out; Select-Object shrinks the card.',
      spec: { steps: [
        { stages, items: P.map((p) => at(p, 0)), caption: '<code>Get-Process</code> emits real objects: each card is one process with properties, not a line of text.' },
        { stages: stages.map((s, n) => (n === 1 ? Object.assign({}, s, { s: 'hot' }) : s)), items: P.map((p) => at(p, 1, p.props.CPU > 100 ? {} : { s: 'drop' })), caption: '<code>Where-Object</code> tests each object\'s <code>CPU</code> property. Two fail and drop out.' },
        { stages: stages.map((s, n) => (n === 2 ? Object.assign({}, s, { s: 'hot' }) : s)), items: P.map((p) => (p.props.CPU > 100 ? at(p, 2, slim(p)) : at(p, 1, { s: 'drop' }))), caption: '<code>Select-Object</code> keeps only the properties you asked for, so each card shrinks.' },
        { stages, items: P.map((p) => (p.props.CPU > 100 ? at(p, 3, slim(p)) : at(p, 1, { s: 'drop' }))), caption: 'What reaches the end is still objects. PowerShell only turns them into text when it draws the screen.' }
      ] }
    },
    {
      type: 'table', name: 'Table', blurb: 'Objects as rows, properties as columns. Rows filter and re-sort with a slide; Select-Object shrinks columns away.',
      spec: { steps: [
        { title: 'Get-Service', cols: ['Status', 'Name', 'StartType'], rows: SV, caption: 'Five service objects, three properties each.' },
        { hot: 'Status', rows: SV.map((r) => Object.assign({}, r, { s: r.cells.Status === 'Running' ? '' : 'drop' })), note: '', caption: '<code>Where-Object Status -eq Running</code> tests one property on every row.' },
        { rows: SV.filter((r) => r.cells.Status === 'Running'), note: null, caption: 'Only the running ones are passed on.' },
        { hot: 'Name', sort: 'asc', rows: SV.filter((r) => r.cells.Status === 'Running').sort((a, b) => a.cells.Name.localeCompare(b.cells.Name)), caption: '<code>Sort-Object Name</code> reorders whole objects, so every column moves together.' },
        { cols: ['Name'], caption: '<code>Select-Object Name</code> drops the other columns: new, slimmer objects.' }
      ] }
    },
    {
      type: 'flow', name: 'Flow', blurb: 'Boxes and arrows: remoting, scopes, providers, module loading, how a command is found.',
      spec: { steps: [
        { h: 300, nodes: [{ k: 'you', x: 90, y: 150, label: 'your session', shape: 'pill' }, { k: 'w1', x: 450, y: 80, label: 'SRV01', w: 120 }, { k: 'w2', x: 450, y: 220, label: 'SRV02', w: 120 }], edges: [], caption: 'Your console and two servers.' },
        { nodes: [{ k: 'you', x: 90, y: 150, label: 'your session', shape: 'pill', s: 'hot' }, { k: 'w1', x: 450, y: 80, label: 'SRV01', w: 120 }, { k: 'w2', x: 450, y: 220, label: 'SRV02', w: 120 }], edges: [{ from: 'you', to: 'w1', label: 'Invoke-Command', s: 'pulse' }, { from: 'you', to: 'w2', s: 'pulse' }], caption: '<code>Invoke-Command -ComputerName SRV01, SRV02</code> sends the script block to both at once.' },
        { nodes: [{ k: 'you', x: 90, y: 150, label: 'your session', shape: 'pill', s: 'ok', val: '2 results' }, { k: 'w1', x: 450, y: 80, label: 'SRV01', w: 120, s: 'ok' }, { k: 'w2', x: 450, y: 220, label: 'SRV02', w: 120, s: 'ok' }], edges: [{ from: 'w1', to: 'you', label: 'objects', s: 'flow' }, { from: 'w2', to: 'you', s: 'flow' }], caption: 'Results come back as (deserialized) objects tagged with <code>PSComputerName</code>.' }
      ] }
    },
    {
      type: 'timeline', name: 'Timeline', blurb: 'Bars on a time axis: one by one vs in parallel, jobs, slow vs fast collection building.',
      spec: {
        lanes: [
          { label: 'ForEach-Object', type: 'timeline', steps: [
            { total: 12, unit: 's', cursor: 0, bars: [{ k: 1, label: 'SRV01', start: 0, end: 3, kind: 'run' }] },
            { cursor: 6, bars: [{ k: 1, label: 'SRV01', start: 0, end: 3, kind: 'run' }, { k: 2, label: 'SRV02', start: 3, end: 6, kind: 'run' }] },
            { cursor: 12, bars: [{ k: 1, label: 'SRV01', start: 0, end: 3, kind: 'run' }, { k: 2, label: 'SRV02', start: 3, end: 6, kind: 'run' }, { k: 3, label: 'SRV03', start: 6, end: 9, kind: 'run' }, { k: 4, label: 'SRV04', start: 9, end: 12, kind: 'run', note: '12 s' }], meters: [{ label: 'total', value: '12 s', tone: 'bad' }] }
          ] },
          { label: 'ForEach-Object -Parallel', type: 'timeline', steps: [
            { total: 12, unit: 's', cursor: 0, bars: [{ k: 1, label: 'SRV01', start: 0, end: 3, kind: 'run' }, { k: 2, label: 'SRV02', start: 0, end: 3, kind: 'run' }] },
            { cursor: 3, bars: [{ k: 1, label: 'SRV01', start: 0, end: 3, kind: 'run' }, { k: 2, label: 'SRV02', start: 0, end: 3, kind: 'run' }, { k: 3, label: 'SRV03', start: 0, end: 3, kind: 'run' }, { k: 4, label: 'SRV04', start: 0, end: 3, kind: 'run' }] },
            { cursor: 3.4, bars: [{ k: 1, label: 'SRV01', start: 0, end: 3, kind: 'run' }, { k: 2, label: 'SRV02', start: 0, end: 3, kind: 'run' }, { k: 3, label: 'SRV03', start: 0, end: 3, kind: 'run' }, { k: 4, label: 'SRV04', start: 0, end: 3.4, kind: 'run', note: '~3 s' }], meters: [{ label: 'total', value: '~3 s', tone: 'good' }] }
          ] }
        ],
        captions: ['Four slow calls, 3 seconds each.', 'One at a time, each waits for the one before.', 'In parallel (PowerShell 7+), all four overlap. Small extra cost to start each runspace.']
      }
    },
    {
      type: 'terminal', name: 'Terminal', blurb: 'Typed command playback with output, for discovery and anything best shown as a session.',
      spec: { steps: [
        { add: [{ t: 'cmd', text: 'Get-Command -Noun Service' }, { t: 'out', text: 'CommandType  Name             Source' }, { t: 'out', text: '-----------  ----             ------' }, { t: 'out', text: 'Cmdlet       Get-Service      Microsoft.PowerShell.Management' }, { t: 'out', text: 'Cmdlet       Restart-Service  Microsoft.PowerShell.Management' }, { t: 'out', text: 'Cmdlet       Start-Service    Microsoft.PowerShell.Management' }] },
        { add: [{ t: 'cmd', text: 'Get-Help Restart-Service -Examples' }, { t: 'dim', text: '--- Example 1: Restart a local service ---' }, { t: 'ok', text: 'Restart-Service -Name winmgmt' }] },
        { add: [{ t: 'cmd', text: 'Restart-Service Spooler -WhatIf' }, { t: 'warn', text: 'What if: Performing the operation "Restart-Service" on target "Print Spooler (Spooler)".' }] }
      ] }
    }
  ];

  PSG.labCode = [
    { label: 'Text parsing (fragile)', lang: 'ps', src: `# scrape text columns: breaks when the layout or language changes
$lines = tasklist | Select-String 'chrome'
foreach ($l in $lines) {
    $mem = ($l -split '\\s+')[4]   # which column was memory again?
}` },
    { label: 'Objects (robust)', lang: 'ps', src: `# ask for the property by name
Get-Process -Name chrome |
    Sort-Object WS -Descending |
    Select-Object Name, Id, @{ Name = 'WS(MB)'; Expression = { [math]::Round($_.WS / 1MB) } }` }
  ];
})();
