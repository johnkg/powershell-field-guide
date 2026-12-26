/* Sample log lines are made up. Cards are the text lines Get-Content sends; "read" counts lines taken from the file so far.
   Scenes: 1-5 the whole file, 6 the same file with Select-Object -First 2 at the end. */
(function () {
  const L = { a: '09:01 ERROR', b: '09:02 INFO', c: '09:03 ERROR', d: '09:04 INFO', e: '09:05 ERROR' };
  // cards({ a: 2, b: '1x' }) : key -> column; 'x' = dropped, '+' = arrived on screen. Key order is top to bottom.
  const cards = (o) => Object.entries(o).map(([k, v]) => ({ k, label: L[k], type: 'line', at: parseInt(v, 10), s: /x/.test(v) ? 'drop' : /\+/.test(v) ? 'new' : '' }));
  const stages = (pre, list, hot, notes, s) => list.map((cmd, n) => ({ k: pre + n, cmd, s: n === hot ? s || 'hot' : '', note: (notes || {})[n] || '' }));
  const A = ['Get-Content app.log', "Where-Object { $_ -match 'ERROR' }"], B = ['Get-Content app.log', 'Sort-Object -Descending'];
  const FIRST = 'Select-Object -First 2';
  const meters = (read, shown, tone) => [{ label: 'lines read', value: read }, { label: 'on screen', value: shown, tone }];

  PSG.lesson({
    id: 'pipe-streaming-vs-blocking',

    lead: 'Most commands are <b>streaming</b>: they pass each object on as soon as it is ready. A few are <b>blocking</b>: they give you nothing until the last object has arrived. <code>Sort-Object</code>, <code>Group-Object</code> and <code>Measure-Object</code> are the ones you meet most.',
    why: 'One blocking command changes how the whole line feels. You look at an empty screen until all the input has been read, and with <code>Sort-Object</code> and <code>Group-Object</code> all of it sits in memory too. If you know which commands wait, you know why nothing shows up yet, and where to put them.',

    visual: {
      lanes: [
        { label: 'Streaming: Where-Object', type: 'pipeline', steps: [
          { out: 'Screen', stages: stages('a', A, 0), items: cards({ a: '0' }), meters: meters(1, 0) },
          { stages: stages('a', A, 1, { 1: 'passes matches on at once' }), items: cards({ a: '2+', c: '0', b: '1x' }), meters: meters(3, 1, 'good') },
          { stages: stages('a', A, 1, { 1: 'passes matches on at once' }), items: cards({ a: '2+', c: '2+', e: '0', b: '1x', d: '1x' }), meters: meters(5, 2, 'good') },
          { stages: stages('a', A, 1, { 1: 'passes matches on at once' }), items: cards({ a: '2+', c: '2+', e: '2+', b: '1x', d: '1x' }), meters: meters(5, 3, 'good') },
          { stages: stages('a', A, -1), items: cards({ a: '2+', c: '2+', e: '2+', b: '1x', d: '1x' }), meters: meters(5, 3, 'good') },
          { stages: stages('af', [A[0], A[1], FIRST], 2, { 0: 'stopped after line 3', 2: 'has 2, stops the rest' }), items: cards({ a: '3+', c: '3+', b: '1x' }), meters: meters('3 of 5', 2, 'good') }
        ] },
        { label: 'Blocking: Sort-Object', type: 'pipeline', steps: [
          { out: 'Screen', stages: stages('b', B, 0), items: cards({ a: '0' }), meters: meters(1, 0) },
          { stages: stages('b', B, 1, { 1: 'waits for all input' }), items: cards({ a: '1', b: '1', c: '0' }), meters: meters(3, 0, 'bad') },
          { stages: stages('b', B, 1, { 1: 'waits for all input' }), items: cards({ a: '1', b: '1', c: '1', d: '1', e: '0' }), meters: meters(5, 0, 'bad') },
          { stages: stages('b', B, 1, { 1: 'has all 5, sorts now' }), items: cards({ e: '1', d: '1', c: '1', b: '1', a: '1' }), meters: meters(5, 0, 'bad') },
          { stages: stages('b', B, -1), items: cards({ e: '2+', d: '2+', c: '2+', b: '2+', a: '2+' }), meters: meters(5, 5, 'good') },
          { stages: stages('bf', [B[0], B[1], FIRST], 1, { 1: 'needed all 5 first', 2: 'takes 2' }, 'bad'), items: cards({ e: '3+', d: '3+', c: '1x', b: '1x', a: '1x' }), meters: meters('5 of 5', 2, 'warn') }
        ] }
      ],
      captions: [
        '<code>Get-Content</code> reads a small sample log and sends one line at a time. Top: keep the errors. Bottom: put the newest line first.',
        'Three lines are read. Top: the first error is on screen already. Bottom: <code>Sort-Object</code> keeps every line, because a later line might belong at the top.',
        'All five lines are read. Top: results keep coming. Bottom: the lines pile up at <code>Sort-Object</code>, and the screen is still empty.',
        'Only now, with the last line in, can <code>Sort-Object</code> put them in order.',
        'Then all the sorted lines come out together. The result is right, but you waited for the whole file to see the first line.',
        'Add <code>Select-Object -First 2</code> to both. Top: it has its 2 lines after line 3, and the reading stops. Bottom: <code>Sort-Object</code> sits in between, so all 5 lines had to be read anyway.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: sort, then filter', lang: 'ps', src: `# Sort-Object has to collect every line of the file
Get-Content -Path ./app.log |
    Sort-Object -Descending |
    Where-Object { $_ -match 'ERROR' }` },
      { label: 'After: filter, then sort', lang: 'ps', src: `# still waits, but Sort-Object only has to hold the errors
Get-Content -Path ./app.log |
    Where-Object { $_ -match 'ERROR' } |
    Sort-Object -Descending` },
      { label: 'Hidden waiting', lang: 'ps', src: `# streams: lines go on one by one
Get-Content -Path ./app.log | Where-Object { $_ -match 'ERROR' }

# waits: brackets finish the command inside them first
(Get-Content -Path ./app.log) | Where-Object { $_ -match 'ERROR' }

# waits: the variable is filled before the next line runs
$lines = Get-Content -Path ./app.log
$lines | Where-Object { $_ -match 'ERROR' }` },
      { label: 'Your own function', lang: 'ps', src: `# streams: the process block runs once for every object
function Get-ErrorLine {
    param([Parameter(ValueFromPipeline)][string]$Line)
    process {
        if ($Line -match 'ERROR') { $Line }
    }
}

Get-Content -Path ./app.log | Get-ErrorLine | Select-Object -First 2` }
    ],

    tips: [
      'Put streaming filters before the blocking command. <b>Why</b> <code>Sort-Object</code> still waits, but it only has to keep and sort what is left. That saves both memory and time.',
      'Only want a quick look at a big file? End with <code>Select-Object -First 5</code> and leave out the sort. <b>Why</b> once it has 5 objects, it tells the commands before it to stop, so the rest of the file is not read. <code>-Last 5</code> cannot do that: it has to see the end first.',
      'Need the biggest 3? <code>Sort-Object -Property WS -Descending -Top 3</code> is short and clear (PowerShell 6 and later). <b>Why</b> it only gives you 3 objects, but it still has to look at all the input: the biggest one could come last.',
      'In your own functions, handle piped input in a <code>process</code> block. <b>Why</b> without <code>process</code>, the body runs only once, after all the input has arrived. A piped parameter like <code>$Line</code> then holds only the last object.',
      'Use the waiting when it helps you: <code>(Get-Content a.txt) | Set-Content a.txt</code>. <b>Why</b> the brackets read the whole file and close it before the writing starts. Without them the file is usually still in use, and you get an error.'
    ],

    commands: [
      { cmd: 'Get-Content -Path ./app.log | Select-Object -First 5', why: 'Shows the first 5 lines and stops reading, even if the file is huge.' },
      { cmd: "Get-Content -Path ./app.log -Wait | Where-Object { $_ -match 'ERROR' }", why: 'Keeps watching the file and shows new errors as they are written. A <code>Sort-Object</code> here would show nothing, because the input does not end. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> to stop.' },
      { cmd: 'Get-Process | Sort-Object -Property WS -Descending -Top 3', why: 'Sorts and keeps the top 3 in one step. In Windows PowerShell 5.1, use <code>Select-Object -First 3</code> after the sort.' },
      { cmd: 'Get-Content -Path ./app.log | Measure-Object', why: 'Counts the lines. You get one answer at the very end, because the count is not known before that.' }
    ],

    gotcha: 'Putting <code>Select-Object -First</code> after a command that <b>changes</b> things. Stopping early stops the work too. If you rename files with <code>Rename-Item -PassThru</code> and add <code>Select-Object -First 5</code> just to see a few of them, only about the first 5 get renamed. Add <code>-Wait</code> to <code>Select-Object</code> and the commands before it run to the end, while you still see only 5.',

    quiz: [
      { q: 'You run <code>Get-Content big.log | Sort-Object</code> and see nothing for a minute. What is the most likely reason?',
        options: ['The file is empty', '<code>Sort-Object</code> has an error it does not show', '<code>Sort-Object</code> is still collecting lines', 'You forgot <code>Format-Table</code>'], answer: 2,
        why: 'It cannot know which line comes first until it has seen the last one. So nothing comes out while the file is being read.' },
      { q: 'Which line can stop reading the file early?',
        options: ['<code>Get-Content big.log | Select-Object -First 3</code>', '<code>Get-Content big.log | Sort-Object | Select-Object -First 3</code>', '<code>(Get-Content big.log) | Select-Object -First 3</code>', '<code>Get-Content big.log | Select-Object -Last 3</code>'], answer: 0,
        why: 'Every step there passes lines on one by one, so the reading stops after 3. A sort, brackets around the command and <code>-Last</code> all need the whole file.' },
      { q: 'You want the errors from a big log, sorted. Where does <code>Where-Object</code> go?',
        options: ['After <code>Sort-Object</code>, so it reads sorted lines', 'Before <code>Sort-Object</code>, so there is less to collect', 'It does not matter, the work is the same', 'You cannot use both in one pipeline'], answer: 1,
        why: 'Both orders give the same lines. But if you filter first, <code>Sort-Object</code> only has to hold and sort the errors, not the whole file.' }
    ]
  });
})();
