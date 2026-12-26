/* All timings are illustrative. Scenes: 1-2 100,000 items in memory (4 s axis), 3-4 100,000 lines from a file that takes 6 s to read (10 s axis), 5 three slow calls (8 s axis).
   Same made-up speeds as lang-plus-equals and auto-measure: 100,000 items = 0.3 s in the statement, 3 s in the cmdlet. */
(function () {
  const bar = (k, end, kind, note, start) => ({ k, label: k, start: start || 0, end, kind, note });
  const three = (s, m, c) => [s, m, c].map((b, n) => bar(['statement', 'method', 'cmdlet'][n], ...b));
  const m = (label, value, tone) => ({ label, value, tone });

  PSG.lesson({
    id: 'pipe-foreach-three-ways',

    lead: 'PowerShell has three ways to do something with each item: the <code>foreach</code> statement, the <code>.ForEach()</code> method and the <code>ForEach-Object</code> cmdlet. They look alike, but they differ in speed, in memory use, and in how you skip an item or stop.',
    why: 'Pick the wrong one for a big job and your script is much slower than it needs to be, or it fills the memory before the first result shows up. And one habit is risky: <code>break</code> works well in a <code>foreach</code> statement, but inside <code>ForEach-Object</code> it can stop your whole script without an error.',

    visual: {
      steps: [
        { total: 4, unit: 's', cursor: 0.3, bars: three([0.3, 'run', 'foreach: done'], [1.2, 'run', ''], [3, 'run', 'ForEach-Object']), meters: [m('items', '100,000 in memory')] },
        { cursor: 3, bars: three([0.3, 'run', '0.3 s'], [1.2, 'run', '1.2 s'], [3, 'run', '3 s']), meters: [m('foreach', '0.3 s', 'good'), m('.ForEach()', '1.2 s', 'warn'), m('ForEach-Object', '3 s', 'bad')] },
        { total: 10, cursor: 1, bars: three([6, 'wait', 'waits for all lines'], [6, 'wait', 'waits for all lines'], [9, 'run', 'one line at a time']), meters: [m('ForEach-Object: first result', 'at once', 'good'), m('foreach: first result', 'after 6 s', 'bad')] },
        { cursor: 9, bars: three([6.3, 'run', 'total 6.3 s'], [7.2, 'run', 'total 7.2 s'], [9, 'run', 'total 9 s']), meters: [m('lines kept by ForEach-Object', 'about 1', 'good'), m('lines kept by the other two', '100,000', 'bad')] },
        { total: 8, cursor: 6, bars: three([6, 'net', 'about 6 s'], [6, 'net', 'about 6 s'], [6, 'net', 'about 6 s']), meters: [m('difference you notice', 'none')] }
      ],
      captions: [
        'The same small job on 100,000 numbers that are already in memory (all timings here are illustrative). Top: the <code>foreach</code> statement. Middle: the <code>.ForEach()</code> method. Bottom: the <code>ForEach-Object</code> cmdlet.',
        'The statement wins easily. The cmdlet is slowest, because each number has to travel through the pipeline on its own.',
        'Now the items are lines of a big file that takes 6 seconds to read. The statement and the method wait until every line is loaded. <code>ForEach-Object</code> handles each line as soon as it is read.',
        '<code>ForEach-Object</code> finishes last, but it gave results from the start and did not need the whole file in memory. That is the trade: total time against first result and memory.',
        'Three web calls of 2 seconds each. All three ways take about 6 seconds, because the work itself is slow. Here you can pick the one that is easiest to read.'
      ],
      interval: 3200
    },

    code: [
      { label: 'The three ways', lang: 'ps', src: `$numbers = 1..5

# 1. statement: you name the item yourself ($n)
foreach ($n in $numbers) { $n * 2 }

# 2. method: the item is $_
$numbers.ForEach({ $_ * 2 })

# 3. cmdlet: items arrive through the pipeline, the item is $_
$numbers | ForEach-Object { $_ * 2 }` },
      { label: 'Skip an item', lang: 'ps', src: `# statement: continue goes to the next item
foreach ($n in 1..5) {
    if ($n -eq 3) { continue }
    $n
}

# cmdlet: return ends the block for this item only
1..5 | ForEach-Object {
    if ($_ -eq 3) { return }
    $_
}

# both print 1, 2, 4, 5` },
      { label: 'Stop early', lang: 'ps', src: `# statement: break leaves the loop, the script goes on
foreach ($line in Get-Content -Path ./big.log) {
    if ($line -match 'ERROR') { $line; break }
}

# pipeline: do not use break here, let Select-Object stop it
Get-Content -Path ./big.log |
    Where-Object { $_ -match 'ERROR' } |
    Select-Object -First 1` },
      { label: 'Pipe a loop\'s output', lang: 'ps', src: `# error: a foreach statement cannot be followed by a pipe
# (kept as a comment: with this line in it, the whole script will not start)
# foreach ($n in 1..5) { $n * 2 } | Sort-Object -Descending

# works: wrap the loop. $( ) collects everything first
$(foreach ($n in 1..5) { $n * 2 }) | Sort-Object -Descending

# works: & { } passes each result on as it comes
& { foreach ($n in 1..5) { $n * 2 } } | Sort-Object -Descending

# works: keep the results, then use them
$doubled = foreach ($n in 1..5) { $n * 2 }
$doubled | Sort-Object -Descending` }
    ],

    tips: [
      'Data already in a variable, and a lot of it? Use the <code>foreach</code> statement. <b>Why</b> it does not send every item through the pipeline, so it is usually the fastest of the three.',
      'Reading something huge, or want results right away? Use <code>ForEach-Object</code>. <b>Why</b> it works on one item at a time as the items arrive, so you do not have to hold the whole file in memory.',
      'Look at where the word <code>foreach</code> stands. <b>Why</b> at the start of a command it is the statement. After a <code>|</code>, even on the next line, it is a short name (alias) for <code>ForEach-Object</code>. Same word, different rules. In scripts, write <code>ForEach-Object</code> in full, so nobody has to guess.',
      'Be careful with <code>return</code> when you change one form into another. <b>Why</b> in <code>ForEach-Object</code> and <code>.ForEach()</code> it ends the block for one item, and the next item still runs. In a <code>foreach</code> statement it leaves the whole function or script.',
      'Do not rewrite a loop that is fast enough. <b>Why</b> with a few hundred items, or with slow work such as web calls, the kind of loop makes no difference you can feel. For slow work, look at <code>ForEach-Object -Parallel</code> instead (PowerShell 7 and later).'
    ],

    commands: [
      { cmd: 'Get-Process | ForEach-Object -MemberName Name', why: 'Gets one property from each object. For a single property you do not even need a script block.' },
      { cmd: "('one', 'two').ForEach('ToUpper')", why: 'Calls a method on every item. The method form takes a property name, a method name or a script block.' },
      { cmd: '$big = foreach ($p in Get-Process) { if ($p.WS -gt 200MB) { $p.Name } }', why: 'Catches everything the loop puts out in one variable. You do not need <code>+=</code>.' },
      { cmd: "1..3 | ForEach-Object -Begin { 'start' } -Process { $_ } -End { 'done' }", why: 'Runs one block before the first item and one after the last. The other two forms have no such option.' }
    ],

    gotcha: 'Using <code>break</code> or <code>continue</code> inside <code>ForEach-Object</code>. It is not a real loop, so PowerShell looks for a loop or <code>switch</code> around it and acts on that one. If there is none, your whole script can stop, with no error message. Use <code>return</code> to skip an item and <code>Select-Object -First</code> to stop early. Another surprise: a <code>List[T]</code> has its own <code>ForEach()</code> method, so <code>$list.ForEach({ ... })</code> does not run PowerShell\'s version. Use the <code>foreach</code> statement there, or <code>PSForEach()</code> in PowerShell 7.6 and later.',

    quiz: [
      { q: 'You have 500,000 numbers in <code>$n</code> and want to double each one as fast as possible. Which form is usually best?',
        options: ['<code>$n | ForEach-Object { $_ * 2 }</code>', '<code>foreach ($x in $n) { $x * 2 }</code>', '<code>$n | foreach { $_ * 2 }</code>', 'They all take the same time'], answer: 1,
        why: 'The data is in memory already, so the statement can go straight through it. The first and third are the same cmdlet: after a <code>|</code>, <code>foreach</code> is only an alias.' },
      { q: 'Inside <code>ForEach-Object</code> you want to skip empty lines and carry on with the next line. What do you use?',
        options: ['<code>break</code>', '<code>continue</code>', '<code>exit</code>', '<code>return</code>'], answer: 3,
        why: '<code>return</code> ends the block for this one item, and the next item still comes. <code>break</code> and <code>continue</code> belong to real loops and can stop the whole script here.' },
      { q: 'Why does <code>foreach ($n in 1..5) { $n } | Sort-Object</code> fail?',
        options: ['A <code>foreach</code> statement cannot be piped directly', 'Numbers cannot be sorted', '<code>foreach</code> has no output', '<code>Sort-Object</code> needs a property name'], answer: 0,
        why: 'The statement does have output, but you cannot put a <code>|</code> right after it. Wrap it in <code>$( )</code> or <code>&amp; { }</code>, or save the results in a variable first.' }
    ]
  });
})();
