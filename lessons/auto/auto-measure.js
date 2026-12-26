/* All timings are illustrative. Same made-up speeds as pipe-foreach-three-ways: 100,000 items = 3 s with ForEach-Object, 0.3 s with a foreach statement.
   The first run adds 0.4 s for loading and compiling. Scenes: 1-4 100,000 items (4 s axis), 5 100 items (10 ms axis). */
(function () {
  const run = (n, end, s) => ({ k: 'r' + n, label: 'run ' + n, start: 0, end, kind: n === 1 ? 'wait' : 'run', note: s || end + ' s' });
  const m = (label, value, tone) => ({ label, value, tone });

  PSG.lesson({
    id: 'auto-measure',

    lead: '<code>Measure-Command { ... }</code> runs your code and tells you how long it took. Use it to compare two versions, instead of guessing which one is faster.',
    why: 'Guesses about speed are often wrong. The short one-liner can be the slow one, and you can spend an hour speeding up a part that only takes a blink. A few runs of each version take a minute and usually settle the question.',

    visual: {
      lanes: [
        { label: 'A: short one-liner', type: 'timeline', steps: [
          { total: 4, unit: 's', cursor: 3.4, bars: [run(1, 3.4)], meters: [m('my guess', 'faster')] },
          { cursor: 3.4, bars: [run(1, 3.4)], meters: [m('.Milliseconds', 400, 'bad'), m('.TotalMilliseconds', 3400, 'good')] },
          { cursor: 3.1, bars: [run(1, 3.4), run(2, 3), run(3, 3.1), run(4, 2.9), run(5, 3)], meters: [m('first run', '3.4 s', 'warn')] },
          { cursor: 3, bars: [run(1, 3.4), run(2, 3), run(3, 3.1), run(4, 2.9), run(5, 3)], meters: [m('middle value', '3 s', 'bad')] },
          { total: 10, unit: 'ms', cursor: 3, bars: [run(2, 3, '3 ms')], meters: [m('items', 100), m('time', '3 ms')] }
        ] },
        { label: 'B: longer foreach loop', type: 'timeline', steps: [
          { total: 4, unit: 's', cursor: 0.7, bars: [run(1, 0.7)], meters: [m('my guess', 'slower')] },
          { cursor: 0.7, bars: [run(1, 0.7)], meters: [m('.Milliseconds', 700, 'bad'), m('.TotalMilliseconds', 700, 'good')] },
          { cursor: 0.3, bars: [run(1, 0.7), run(2, 0.3), run(3, 0.3), run(4, 0.4), run(5, 0.3)], meters: [m('first run', '0.7 s', 'warn')] },
          { cursor: 0.3, bars: [run(1, 0.7), run(2, 0.3), run(3, 0.3), run(4, 0.4), run(5, 0.3)], meters: [m('middle value', '0.3 s', 'good')] },
          { total: 10, unit: 'ms', cursor: 0.3, bars: [run(2, 0.3, '0.3 ms')], meters: [m('items', 100), m('time', '0.3 ms')] }
        ] }
      ],
      captions: [
        'Both versions double 100,000 numbers (all timings here are illustrative). You guess that the short one-liner on the left wins. The clock says no.',
        'Read the right property. <code>.Milliseconds</code> is only the part after the full seconds: 3.4 seconds shows as 400, so A looks faster than B. <code>.TotalMilliseconds</code> is the whole time.',
        'Now run each version five times. The first run is slower, because PowerShell still has to load and compile things. The others vary a little too.',
        'Compare the middle values: 3 seconds against 0.3 seconds. One slow or lucky run cannot fool you now.',
        'With only 100 items it is 3 ms against 0.3 ms. B is still faster, but nobody will feel it. Test with the amount of data you really have.'
      ],
      interval: 3200
    },

    code: [
      { label: 'Before: one run each', lang: 'ps', src: `# one run each, and the wrong property
(Measure-Command { 1..100000 | ForEach-Object { $_ * 2 } }).Milliseconds
(Measure-Command { foreach ($n in 1..100000) { $n * 2 } }).Milliseconds` },
      { label: 'After: five runs, middle value', lang: 'ps', src: `$versions = [ordered]@{
    'A one-liner' = { 1..100000 | ForEach-Object { $_ * 2 } }
    'B foreach'   = { foreach ($n in 1..100000) { $n * 2 } }
}

foreach ($name in $versions.Keys) {
    $code  = $versions[$name]
    $times = foreach ($i in 1..5) {
        (Measure-Command { & $code }).TotalMilliseconds
    }
    [pscustomobject]@{
        Version  = $name
        MiddleMs = [math]::Round(($times | Sort-Object)[2], 1)
    }
}` },
      { label: 'Time parts of a script', lang: 'ps', src: `$watch = [System.Diagnostics.Stopwatch]::StartNew()

$files = Get-ChildItem -Path C:\\demo -File -Recurse
"Listing: $($watch.ElapsedMilliseconds) ms"

$watch.Restart()
$groups = $files | Group-Object -Property Extension
"Grouping: $($watch.ElapsedMilliseconds) ms"` },
      { label: 'Keep the result too', lang: 'ps', src: `# the block runs in your current scope, so $files is still there after
$time = Measure-Command {
    $files = Get-ChildItem -Path C:\\demo -File -Recurse
}

"$($files.Count) files in $([math]::Round($time.TotalSeconds, 2)) s"` }
    ],

    tips: [
      'Run each version at least five times and compare the middle values. <b>Why</b> the first run includes loading and compiling, and any run can be slowed down by other programs. One number can be bad luck.',
      'Test with a realistic amount of data. <b>Why</b> the winner can change with the size. <code>ForEach-Object -Parallel</code> (PowerShell 7 and later) often loses on tiny work and wins on slow calls.',
      'Find the slow part first, with a stopwatch around each step. <b>Why</b> if listing files takes 9 of 10 seconds, making the other step twice as fast saves you half a second.',
      'Make sure both versions give the same result before you compare them. <b>Why</b> <code>Measure-Command</code> does not show the output, so a version that is fast because it does nothing looks like a winner.',
      'Careful with code that changes things. <b>Why</b> <code>Measure-Command</code> really runs it. Timing a <code>Remove-Item</code> deletes the files, and a second run then has nothing left to delete, so its time means nothing.'
    ],

    commands: [
      { cmd: '(Measure-Command { Get-ChildItem -Path C:\\demo -Recurse }).TotalMilliseconds', why: 'Gives you one plain number, easy to compare or to save.' },
      { cmd: '1..5 | ForEach-Object { (Measure-Command { Get-Process }).TotalMilliseconds }', why: 'Five runs in one line. You see right away how much the first run differs from the rest.' },
      { cmd: 'Measure-Command { Get-Process | Out-Default }', why: 'Shows the output as well as the time. Drawing on the screen is part of the time then, so do not use it to compare versions.' },
      { cmd: '$watch = [System.Diagnostics.Stopwatch]::StartNew()', why: 'Starts a stopwatch. Read <code>$watch.Elapsed</code> whenever you like, and use <code>$watch.Restart()</code> before the next part.' }
    ],

    gotcha: 'Reading <code>.Milliseconds</code> instead of <code>.TotalMilliseconds</code>. The result is a <code>TimeSpan</code>, split up like a clock: 3.4 seconds is <code>Seconds = 3</code> and <code>Milliseconds = 400</code>. If you only look at 400, a slow command seems fast. The properties that start with <code>Total</code> hold the whole time. Also remember that the block runs in your current scope: if you set <code>$name</code> in there, your own <code>$name</code> changes. Write <code>Measure-Command { &amp; { ... } }</code> to keep them apart.',

    quiz: [
      { q: 'A command takes 2.5 seconds. What does <code>(Measure-Command { ... }).Milliseconds</code> give you?',
        options: ['About 2500', 'About 500', '2.5', '0'], answer: 1,
        why: '<code>.Milliseconds</code> is only what is left after the 2 full seconds. <code>.TotalMilliseconds</code> would give about 2500.' },
      { q: 'Why should you not trust the very first run?',
        options: ['<code>Measure-Command</code> only works from the second run on', 'The first run skips some of the code', 'The first run uses fewer processor cores', 'It includes extra time for loading and compiling'], answer: 3,
        why: 'PowerShell may have to load modules and compile your code the first time. Run it several times and compare the middle values.' },
      { q: 'You run <code>Measure-Command { Get-Process }</code>. What do you see?',
        options: ['Only the time it took', 'The process list, then the time', 'Only the process list', 'Nothing, the block is not really run'], answer: 0,
        why: 'The command does run, but its normal output is thrown away. Add <code>| Out-Default</code> inside the block if you want to see it.' }
    ]
  });
})();
