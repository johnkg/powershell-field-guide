/* All timings are illustrative. Scenes: 1-2 four equal calls, 3-4 six uneven calls with -ThrottleLimit 3, 5 tiny work (ms axis). */
(function () {
  const bar = (n, start, end, kind, note) => ({ k: 's' + n, label: 'SRV0' + n, start, end, kind, note: note || '' });
  const run = (n, start, end, note) => bar(n, start, end, 'run', note);
  const wait = (n, end) => bar(n, 0, end, 'wait', 'waiting');
  const limit = (v) => ({ label: '-ThrottleLimit', value: v });

  PSG.lesson({
    id: 'auto-parallel',

    lead: '<code>ForEach-Object -Parallel</code> works on several items at the same time instead of one after another. <code>-ThrottleLimit</code> sets how many run at once, and <code>$using:</code> brings your outside variables in.',
    why: 'Calling a slow server is mostly waiting. One at a time, the waits add up: four 3-second calls take 12 seconds. Overlap them and you wait about 3 seconds in total. But starting parallel work has a cost too, so on tiny jobs <code>-Parallel</code> makes your script slower.',

    visual: {
      lanes: [
        { label: 'ForEach-Object', type: 'timeline', steps: [
          { total: 12, unit: 's', cursor: 1, bars: [run(1, 0, 3), wait(2, 3), wait(3, 6), wait(4, 9)], meters: [{ label: 'running now', value: 1 }] },
          { cursor: 12, bars: [run(1, 0, 3), run(2, 3, 6), run(3, 6, 9), run(4, 9, 12)], meters: [{ label: 'total', value: '12 s', tone: 'bad' }] },
          { total: 18, cursor: 1, bars: [run(1, 0, 4), wait(2, 4), wait(3, 6), wait(4, 9), wait(5, 12), wait(6, 15)], meters: [{ label: 'running now', value: 1 }] },
          { cursor: 18, bars: [run(1, 0, 4, '1st'), run(2, 4, 6, '2nd'), run(3, 6, 9, '3rd'), run(4, 9, 12, '4th'), run(5, 12, 15, '5th'), run(6, 15, 18, '6th')], meters: [{ label: 'total', value: '18 s', tone: 'bad' }] },
          { total: 60, unit: 'ms', cursor: 6, bars: [{ k: 'work', label: '6 items', start: 0, end: 6, kind: 'run', note: '6 ms' }], meters: [{ label: 'total', value: '6 ms', tone: 'good' }] }
        ] },
        { label: 'ForEach-Object -Parallel', type: 'timeline', steps: [
          { total: 12, unit: 's', cursor: 1, bars: [run(1, 0, 3), run(2, 0, 3), run(3, 0, 3), run(4, 0, 3)], meters: [limit('5 (default)'), { label: 'running now', value: 4 }] },
          { cursor: 3, meters: [limit('5 (default)'), { label: 'total', value: '~3 s', tone: 'good' }] },
          { total: 18, cursor: 1, bars: [run(1, 0, 4), run(2, 0, 2), run(3, 0, 3), wait(4, 2), wait(5, 3), wait(6, 4)], meters: [limit(3), { label: 'running now', value: 3 }] },
          { cursor: 7, bars: [run(1, 0, 4, '3rd'), run(2, 0, 2, '1st'), run(3, 0, 3, '2nd'), run(4, 2, 5, '4th'), run(5, 3, 6, '5th'), run(6, 4, 7, '6th')], meters: [limit(3), { label: 'total', value: '~7 s', tone: 'good' }] },
          { total: 60, unit: 'ms', cursor: 47, bars: [{ k: 'setup', label: 'start-up', start: 0, end: 45, kind: 'wait', note: 'setting up' }, { k: 'work', label: '6 items', start: 45, end: 47, kind: 'run', note: '2 ms' }], meters: [limit(3), { label: 'total', value: '~47 ms', tone: 'bad' }] }
        ] }
      ],
      captions: [
        'Four calls, 3 seconds each (all timings here are illustrative). In the plain loop, one runs and three wait. With <code>-Parallel</code> all four start together, because the default limit is 5.',
        'One at a time, the waits add up to 12 seconds. In parallel they overlap, so the total is about 3 seconds.',
        'Now six calls of different lengths, with <code>-ThrottleLimit 3</code>. Only three may run at once, so SRV04, SRV05 and SRV06 wait for a free slot.',
        'Each time a call finishes, the next one takes its slot: about 7 seconds instead of 18. The labels show finishing order, and in parallel SRV02 beats SRV01.',
        'Tiny work flips the result. Six 1 ms items take 6 ms in a plain loop, but <code>-Parallel</code> spends far longer getting ready than working.'
      ],
      interval: 2800
    },

    code: [
      { label: 'Before: one at a time', lang: 'ps', src: `$servers = 'SRV01', 'SRV02', 'SRV03', 'SRV04'
$timeout = 3

$results = $servers | ForEach-Object {
    [pscustomobject]@{
        Server = $_
        Online = Test-Connection -TargetName $_ -Count 1 -TimeoutSeconds $timeout -Quiet
    }
}` },
      { label: 'After: in parallel', lang: 'ps', src: `$servers = 'SRV01', 'SRV02', 'SRV03', 'SRV04'
$timeout = 3

# $_ still works as normal; outside variables need $using:
$results = $servers | ForEach-Object -Parallel {
    [pscustomobject]@{
        Server = $_
        Online = Test-Connection -TargetName $_ -Count 1 -TimeoutSeconds $using:timeout -Quiet
    }
} -ThrottleLimit 4

# results can arrive in any order, usually as each one finishes, so sort if order matters
$results | Sort-Object -Property Server` },
      { label: 'Unsafe: shared list', lang: 'ps', src: `# do not do this: a normal list is not built for many writers at once
$list = [System.Collections.Generic.List[object]]::new()

1..100 | ForEach-Object -Parallel {
    $shared = $using:list
    $shared.Add($_ * 2)
}` },
      { label: 'Safe: collect the output', lang: 'ps', src: `# best: let each block output its result and catch it all in one variable
$results = 1..100 | ForEach-Object -Parallel {
    $_ * 2
}

# if you must share, use a thread-safe type
$seen = [System.Collections.Concurrent.ConcurrentDictionary[string, object]]::new()
1..100 | ForEach-Object -Parallel {
    $shared = $using:seen
    $null = $shared.TryAdd("item$_", $_ * 2)
}` }
    ],

    tips: [
      'Use <code>-Parallel</code> for work that is slow for each item: web calls, remote servers, big files. <b>Why</b> waiting overlaps well, so you save most of it, up to the throttle limit. Quick sums or text edits cost less than the start-up.',
      'Write <code>$using:timeout</code>, not <code>$timeout</code>, inside the block. <b>Why</b> each block runs in its own runspace, a separate PowerShell workspace that cannot see your variables. A plain <code>$timeout</code> is just empty in there.',
      'Raise <code>-ThrottleLimit</code> step by step and time it. <b>Why</b> a higher number is not always faster. Too many calls at once can overload the server you are calling, or your own processor.',
      'Put the server or file name in each result object. <b>Why</b> results usually come out as they finish, in any order, so you cannot match them to the input by position.',
      'Define or load your own functions inside the block. <b>Why</b> functions you typed in your session do not exist in the new runspace, so calling them fails with "not recognized".'
    ],

    commands: [
      { cmd: '$urls | ForEach-Object -Parallel { Invoke-RestMethod -Uri $_ } -ThrottleLimit 5', why: 'Fetches up to five addresses at once, so slow replies overlap instead of queueing.' },
      { cmd: '$servers | ForEach-Object -Parallel { Test-Connection -TargetName $_ -Count 1 -Quiet } -TimeoutSeconds 30', why: 'Stops the whole run after 30 seconds, so slow calls cannot hold up your script forever. Servers it did not get to are skipped, so check for missing results.' },
      { cmd: '$job = $servers | ForEach-Object -Parallel { Test-Connection -TargetName $_ -Count 1 } -AsJob', why: 'Runs it in the background and gives your prompt back. Collect the results later with <code>Receive-Job</code>.' },
      { cmd: 'Measure-Command { 1..100 | ForEach-Object -Parallel { $_ * 2 } }', why: 'Times the parallel version. Time the plain loop too, so you know which one is really faster.' }
    ],

    gotcha: 'Adding to a normal list or counter from inside the block. <code>$count++</code> makes a new, separate <code>$count</code> inside the block, so your outside <code>$count</code> stays the same. Passing in a normal list with <code>$using:</code> is worse: many threads change it at the same moment, and items can go missing. Output your results and catch them in a variable instead. Also remember that <code>-Parallel</code> needs PowerShell 7.0 or later. It does not exist in Windows PowerShell 5.1.',

    quiz: [
      { q: 'Ten calls take 2 seconds each. You run them with <code>-Parallel -ThrottleLimit 5</code>. Roughly how long does it take?',
        options: ['2 seconds', '4 seconds', '10 seconds', '20 seconds'], answer: 1,
        why: 'Only five can run at once, so ten calls need two rounds of 2 seconds, plus a little start-up time.' },
      { q: 'You set <code>$token = \'abc\'</code> and then use <code>$token</code> inside a <code>-Parallel</code> block. What do you get?',
        options: ['The value abc', 'A prompt asking for the value', 'Nothing: it is empty in there, you need <code>$using:token</code>'], answer: 2,
        why: 'The block runs in a separate runspace that does not share your variables. <code>$using:token</code> passes the value in.' },
      { q: 'Which job is most likely to get <b>slower</b> with <code>-Parallel</code>?',
        options: ['Doubling 1,000 numbers', 'Asking 20 servers for their status', 'Downloading 10 large files', 'Calling a slow web API 50 times'], answer: 0,
        why: 'Doubling a number takes almost no time, so the cost of setting up and handing out the work is bigger than the work. The other three spend most of their time waiting, which overlaps well.' }
    ]
  });
})();
