/* All timings are illustrative. Scenes: 1 how the copying adds up (axis = slots written), 2-4 PowerShell 7.4 and older (60 s axis), 5 PowerShell 7.5 and later (4 s axis).
   Same made-up speed as pipe-foreach-three-ways: a foreach statement does 100,000 items in 0.3 s, so 50,000 take 0.15 s. */
(function () {
  const bar = (k, label, end, kind, note) => ({ k, label, start: 0, end, kind, note });
  const meter = (label, value, tone) => ({ label, value, tone });
  const SIZE = { a: '10,000', b: '20,000', c: '50,000' };
  const slow = (...ends) => ends.map((s, n) => bar('abc'[n], SIZE['abc'[n]], s, 'bad', s + ' s'));
  const fast = (...ends) => ends.map((s, n) => bar('abc'[n], SIZE['abc'[n]], s, 'run', s + ' s'));
  const slots = [1, 2, 3, 4, 5];

  PSG.lesson({
    id: 'lang-plus-equals',

    lead: 'An array has a <b>fixed size</b>. <code>$list += $item</code> looks like "add one item", but the array cannot grow. In PowerShell 7.4 and older, each <code>+=</code> builds a new array and copies everything into it. Let the loop\'s output fill the variable instead.',
    why: 'With 50 items you will not notice. With 50,000 items, the same loop can take close to a minute instead of a moment, because the copies get bigger every time around. The script worked fine in your small test, and then it crawls on real data.',

    visual: {
      lanes: [
        { label: '$result += $item', type: 'timeline', steps: [
          { total: 10, unit: ' slots', bars: slots.map((n) => bar('s' + n, 'item ' + n, n, 'bad', n > 1 ? (n - 1) + '+1' : '1')), meters: [meter('slots written', 15, 'bad')] },
          { total: 60, unit: 's', cursor: 2, bars: slow(2), meters: [meter('PowerShell', '7.4'), meter('10,000 items', '2 s', 'warn')] },
          { cursor: 8, bars: slow(2, 8), meters: [meter('PowerShell', '7.4'), meter('20,000 items', '8 s', 'bad')] },
          { cursor: 50, bars: slow(2, 8, 50), meters: [meter('PowerShell', '7.4'), meter('50,000 items', '50 s', 'bad')] },
          { total: 4, cursor: 2, bars: [bar('c', SIZE.c, 2, 'wait', '2 s')], meters: [meter('PowerShell', '7.5'), meter('50,000 items', '2 s', 'warn')] }
        ] },
        { label: '$result = foreach', type: 'timeline', steps: [
          { total: 10, unit: ' slots', bars: slots.map((n) => bar('s' + n, 'item ' + n, 1, 'run', '1')), meters: [meter('slots written', 'about 5', 'good')] },
          { total: 60, unit: 's', cursor: 0.03, bars: fast(0.03), meters: [meter('PowerShell', '7.4'), meter('10,000 items', '0.03 s', 'good')] },
          { cursor: 0.06, bars: fast(0.03, 0.06), meters: [meter('PowerShell', '7.4'), meter('20,000 items', '0.06 s', 'good')] },
          { cursor: 0.15, bars: fast(0.03, 0.06, 0.15), meters: [meter('PowerShell', '7.4'), meter('50,000 items', '0.15 s', 'good')] },
          { total: 4, cursor: 0.15, bars: [bar('c', SIZE.c, 0.15, 'run', '0.15 s')], meters: [meter('PowerShell', '7.5'), meter('50,000 items', '0.15 s', 'good')] }
        ] }
      ],
      captions: [
        'Adding 5 items in PowerShell 7.4 or older. Left: each <code>+=</code> copies all the old items into a new array, then adds one (<code>4+1</code> means 4 copied, 1 new). Right: the loop hands over each item once.',
        'Now 10,000 items (all timings here are illustrative). Left: 2 seconds. Right: too short to see.',
        'Twice as many items. The right side takes twice as long. The left side takes <b>four</b> times as long, because there are more copies and each one is bigger.',
        '50,000 items: 50 seconds against 0.15 seconds. Five times the items cost about 25 times the time.',
        'PowerShell 7.5 made <code>+=</code> on arrays much faster (look at the new scale). Collecting the loop\'s output is still quicker, and it is fast in every version.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: += in a loop', lang: 'ps', src: `$result = @()

foreach ($file in Get-ChildItem -Path C:\\demo -File -Recurse) {
    $result += [pscustomobject]@{
        Name = $file.Name
        KB   = [math]::Round($file.Length / 1KB)
    }
}` },
      { label: 'After: collect the output', lang: 'ps', src: `# whatever the loop puts out lands in $result
$result = foreach ($file in Get-ChildItem -Path C:\\demo -File -Recurse) {
    [pscustomobject]@{
        Name = $file.Name
        KB   = [math]::Round($file.Length / 1KB)
    }
}

# want an array even for 0 or 1 results? wrap the loop in @( )
$ids = @(foreach ($p in Get-Process -Name pwsh) { $p.Id })` },
      { label: 'List[T]: two lists at once', lang: 'ps', src: `# a list can grow, so use it when one loop fills several lists
$big   = [System.Collections.Generic.List[object]]::new()
$small = [System.Collections.Generic.List[object]]::new()

foreach ($file in Get-ChildItem -Path C:\\demo -File -Recurse) {
    if ($file.Length -gt 1MB) { $big.Add($file) }
    else { $small.Add($file) }
}

"$($big.Count) big, $($small.Count) small"` },
      { label: 'Text: use -join', lang: 'ps', src: `# slow in every version: each += builds the whole text again
$text = ''
foreach ($n in 1..20000) { $text += "Line $n\`n" }

# fast: collect the lines, then join them once
$lines = foreach ($n in 1..20000) { "Line $n" }
$text  = $lines -join "\`n"` }
    ],

    tips: [
      'Put the variable in front of the loop: <code>$result = foreach (...) { ... }</code>. <b>Why</b> PowerShell gathers the output for you and makes the array once, at the end. It is the shortest way and the fastest one.',
      'Cannot use the loop\'s output? Use <code>[System.Collections.Generic.List[object]]</code> and <code>.Add()</code>. <b>Why</b> a list has spare room to grow, so it does not copy everything for each new item. You can also fill several lists in one loop, or take items out again. On 7.5 a list is not always faster than <code>+=</code>, but it is quick in the older versions too.',
      'Text has the same trap. Collect the pieces and use <code>-join</code>. <b>Why</b> text cannot be changed once it is made, so <code>$text += \'more\'</code> writes the whole text again each time. The speed-up in 7.5 is for arrays, not for text.',
      'Do not count on 7.5 to save you. <b>Why</b> your script may run on a server with Windows PowerShell 5.1 or PowerShell 7.4, where the slow copying is still there. Collecting the output is fast on all of them.',
      'A few <code>+=</code> outside a loop are fine. <b>Why</b> adding two or three things to a small array costs almost nothing, and it is easy to read. The trouble is <code>+=</code> that runs thousands of times.'
    ],

    commands: [
      { cmd: '$names = foreach ($p in Get-Process) { $p.Name }', why: 'Collects the loop\'s output in one go. No empty array to set up first, and no <code>+=</code>.' },
      { cmd: '$list = [System.Collections.Generic.List[string]]::new()', why: 'Makes an empty list for text that can grow. Fill it with <code>$list.Add(\'item\')</code>.' },
      { cmd: "$names -join ', '", why: 'Makes one text from many pieces in a single step, with your separator between them and none at the end.' },
      { cmd: '(Measure-Command { $r = @(); foreach ($i in 1..10000) { $r += $i } }).TotalMilliseconds', why: 'Times the slow way on your own machine. Swap in <code>$r = foreach ($i in 1..10000) { $i }</code> and compare.' }
    ],

    gotcha: 'Forgetting <code>$result = @()</code> before the loop. If <code>$result</code> was never set, the first <code>+=</code> does not make an array: it just stores the first item. After that, numbers are added up (1, 2, 3 becomes 6) and texts are glued together (<code>AnaBenCara</code>), with no error. And if <code>$result</code> still holds items from an earlier run in the same window, you add to the old ones. With <code>$result = foreach ...</code> neither can happen.',

    quiz: [
      { q: 'Why does <code>+=</code> on an array get slower and slower in PowerShell 7.4?',
        options: ['The loop runs out of memory', 'PowerShell sorts the array each time', 'Every <code>+=</code> copies all the items so far into a new array', 'Arrays may only hold 10,000 items'], answer: 2,
        why: 'An array has a fixed size, so there is no room for one more. The more items you have, the more there is to copy for each new one.' },
      { q: 'What is the best way to collect results from one loop?',
        options: ['<code>$r = foreach ($x in $data) { $x.Name }</code>', '<code>$r = @()</code> and then <code>$r += $x.Name</code>', '<code>Write-Host $x.Name</code> inside the loop', '<code>$r = $x.Name</code> inside the loop'], answer: 0,
        why: 'Everything the loop puts out goes into <code>$r</code>, in any version and at full speed. <code>Write-Host</code> only paints the screen, and <code>$r = $x.Name</code> keeps just the last name.' },
      { q: '<code>$total</code> has never been used. You run <code>foreach ($n in 1..3) { $total += $n }</code>. What is in <code>$total</code>?',
        options: ['An array with 1, 2 and 3', 'Nothing', 'An error message', 'The number 6'], answer: 3,
        why: 'With no array to add to, <code>+=</code> on numbers is just adding: 1 + 2 + 3. If you wanted a list, use <code>$list = foreach ($n in 1..3) { $n }</code>.' }
    ]
  });
})();
