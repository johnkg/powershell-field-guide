/* All timings are illustrative. Step 1 counts reads instead of time. Steps 2-4 share one 30 s axis, step 5 is a small list on a 10 ms axis.
   Assumed speed: 1.5 ms to search a 100,000 item array once (half the list on average), 0.05 s to fill the HashSet once. */
(function () {
  const bar = (k, label, end, kind, note) => ({ k, label, start: 0, end, kind, note });
  const meter = (label, value, tone) => ({ label, value, tone });
  const LIST = 'System.Collections.Generic.List`1', SET = 'System.Collections.Generic.HashSet`1', DICT = 'System.Collections.Generic.Dictionary`2';
  const sorted = (e) => [...new Set(e.out.map(String))].sort().join();

  PSG.lesson({
    id: 'auto-collections',

    lead: 'PowerShell can use fast collections from .NET. Here are three of them. A <b>List</b> can grow. A <b>HashSet</b> answers "is it in there?" at once. A <b>Dictionary</b> finds a value by its key at once. They help when your data gets big.',
    why: '<code>$list -contains $name</code> reads the list from the top, every time. One search is quick. But 10,000 searches in a list of 100,000 names can take many seconds, and with a list twice as long, the same job takes twice as long. A HashSet goes almost straight to the right place, so the same job is done in a moment.',

    visual: {
      lanes: [
        { label: '$array -contains', type: 'timeline', steps: [
          { total: 10, unit: ' reads', cursor: null, bars: [bar('x', 'web07', 7, 'wait', '7 reads'), bar('y', 'web99', 10, 'bad', '10 reads')], meters: [meter('list', '10 names'), meter('web99', 'not in the list', 'warn')] },
          { total: 30, unit: 's', cursor: 1.5, bars: [bar('a', '1,000', 1.5, 'bad', '1.5 s')], meters: [meter('list', '100,000 names'), meter('1,000 searches', '1.5 s', 'warn')] },
          { cursor: 15, bars: [bar('a', '1,000', 1.5, 'bad', '1.5 s'), bar('b', '10,000', 15, 'bad', '15 s')], meters: [meter('list', '100,000 names'), meter('10,000 searches', '15 s', 'bad')] },
          { cursor: 30, bars: [bar('b', '10,000', 15, 'bad', '15 s'), bar('c', '2x list', 30, 'bad', '30 s')], meters: [meter('list', '200,000 names'), meter('10,000 searches', '30 s', 'bad')] },
          { total: 10, unit: 'ms', cursor: null, bars: [bar('d', '20 names', 0.3, 'run', 'under 1 ms')], meters: [meter('list', '20 names'), meter('5 searches', 'no wait', 'good')] }
        ] },
        { label: '$set.Contains()', type: 'timeline', steps: [
          { total: 10, unit: ' reads', cursor: null, bars: [bar('x', 'web07', 1, 'run', 'about 1'), bar('y', 'web99', 1, 'run', 'about 1')], meters: [meter('set', '10 names'), meter('web99', 'not in the set', 'warn')] },
          { total: 30, unit: 's', cursor: 0.05, bars: [bar('a', '1,000', 0.05, 'run', '0.05 s')], meters: [meter('set', '100,000 names'), meter('1,000 searches', '0.05 s', 'good')] },
          { cursor: 0.06, bars: [bar('a', '1,000', 0.05, 'run', '0.05 s'), bar('b', '10,000', 0.06, 'run', '0.06 s')], meters: [meter('set', '100,000 names'), meter('10,000 searches', '0.06 s', 'good')] },
          { cursor: 0.11, bars: [bar('b', '10,000', 0.06, 'run', '0.06 s'), bar('c', '2x list', 0.11, 'run', '0.11 s')], meters: [meter('set', '200,000 names'), meter('10,000 searches', '0.11 s', 'good')] },
          { total: 10, unit: 'ms', cursor: null, bars: [bar('d', '20 names', 0.3, 'run', 'under 1 ms')], meters: [meter('set', '20 names'), meter('5 searches', 'no wait', 'good')] }
        ] }
      ],
      captions: [
        'Two searches in 10 names. Left: the array is read from the top, 7 names for <code>web07</code>, and all 10 to learn that <code>web99</code> is not there. Right: the set works out where the name must be and looks there.',
        'Now 100,000 names and 1,000 searches (all timings here are illustrative). Left: 1.5 seconds. Right: most of the time goes into filling the set once.',
        'Ten times more searches. Left: ten times longer. Right: you hardly see a change, because each search costs almost nothing.',
        'A list twice as long. Left: each search has twice as much to read, so 30 seconds. Right: filling the set takes a bit longer, but the searches do not.',
        'And with 20 names? Both are done before you notice. Keep the simple array there: it is easier to read.'
      ],
      interval: 3200
    },

    sandbox: {
      title: 'Try it: List, HashSet and Dictionary',
      setup: ['$names = (Get-Process).Name', "$must = 'Spooler', 'BITS', 'Backup', 'Themes'"],
      suggest: ['$names', '$todo = [System.Collections.Generic.List[string]]::new()', '$set = [System.Collections.Generic.HashSet[string]]::new()', "$set.Add('web01')", '$must'],
      missions: [
        { text: 'Make an empty <code>[System.Collections.Generic.List[string]]</code> in <code>$todo</code>. Put <code>web01</code> and <code>web02</code> in it with <code>.Add()</code>, and show it.', hint: "$todo = [System.Collections.Generic.List[string]]::new(); $todo.Add('web01'); $todo.Add('web02'); $todo",
          test: (e) => { const t = e.vars.todo; return e.ok && !!t && t.__t === LIST && t.length === 2 && t.includes('web01') && t.includes('web02') && e.out.map(String).join() === 'web01,web02'; } },
        { text: 'Make a <code>HashSet[string]</code> in <code>$seen</code>, and add <code>web01</code> <b>two times</b>. What does <code>.Add()</code> answer each time, and how many items are in the set?', hint: "$seen = [System.Collections.Generic.HashSet[string]]::new(); $seen.Add('web01'); $seen.Add('web01'); $seen.Count",
          test: (e) => { const s = e.vars.seen; return e.ok && !!s && s.__t === SET && s.length === 1 && s[0] === 'web01' && /\.Add\(/i.test(e.line) && e.out.includes(false); } },
        { text: '<code>$names</code> holds the names of all running programs, some of them more than once. Put them all in a HashSet called <code>$unique</code>. How many <b>different</b> names are there?', hint: '$unique = [System.Collections.Generic.HashSet[string]]::new([string[]]$names); $unique.Count',
          test: (e) => { const u = e.vars.unique; return e.ok && !!u && u.__t === SET && u.length === 9 && e.out[e.out.length - 1] === 9; } },
        { text: 'A trap. Look for <code>PWSH</code> in capital letters, first with <code>$names -contains</code>, then with <code>.Contains()</code> on a HashSet of the same names. Do both in one line, with <code>;</code> between them. Guess the answers first.', hint: "$unique = [System.Collections.Generic.HashSet[string]]::new([string[]]$names); $names -contains 'PWSH'; $unique.Contains('PWSH')",
          test: (e) => e.ok && e.out.length === 2 && e.out[0] === true && e.out[1] === false && /-contains\b/i.test(e.line) && /\.Contains\(/i.test(e.line) },
        { text: 'Repair it: make the set again, with <code>[StringComparer]::OrdinalIgnoreCase</code> as a second value in <code>new( )</code>. Now <code>.Contains(\'PWSH\')</code> must say <code>True</code>.', hint: "$unique = [System.Collections.Generic.HashSet[string]]::new([string[]]$names, [StringComparer]::OrdinalIgnoreCase); $unique.Contains('PWSH')",
          test: (e) => e.ok && e.out.length >= 1 && e.out[e.out.length - 1] === true && /\.Contains\(\s*['"]PWSH['"]\s*\)/.test(e.line) && Object.values(e.vars).some((v) => v && v.__t === SET && v.__ci && v.length === 9) },
        { text: 'Make a <code>Dictionary[int, object]</code> in <code>$byId</code>. Fill it in a loop with every process, using its <code>Id</code> as the key. Then show the <code>Name</code> of process <code>4120</code>.', hint: '$byId = [System.Collections.Generic.Dictionary[int, object]]::new(); foreach ($p in Get-Process) { $byId[$p.Id] = $p }; $byId[4120].Name',
          test: (e) => e.ok && !!e.vars.byid && e.vars.byid.__type === DICT && Object.keys(e.vars.byid).length === 12 && e.out.length === 1 && e.out[0] === 'pwsh' && /\$byId\[/i.test(e.line) },
        { text: 'Challenge: show the names that are in <code>$names</code> <b>more than once</b>, with a loop and one HashSet. The trick: <code>.Add()</code> says <code>False</code> if the name is already there.', hint: '$seen = [System.Collections.Generic.HashSet[string]]::new(); foreach ($n in $names) { if (-not $seen.Add($n)) { $n } }',
          test: (e) => e.ok && /\.Add\(/i.test(e.line) && e.out.every((x) => typeof x === 'string') && sorted(e) === 'chrome,svchost' },
        { text: 'Challenge: <code>$must</code> lists the services that this computer should have. One of them does not exist here. Find it with a HashSet: use <code>.Contains()</code> in a loop, or <code>.ExceptWith()</code>.', hint: '$have = [System.Collections.Generic.HashSet[string]]::new([string[]](Get-Service).Name, [StringComparer]::OrdinalIgnoreCase); foreach ($s in $must) { if (-not $have.Contains($s)) { $s } }',
          test: (e) => e.ok && e.out.length === 1 && String(e.out[0]) === 'Backup' && /\.(Contains|ExceptWith)\(|^\s*\$\w+\s*$/i.test(e.line) && Object.values(e.vars).some((v) => v && v.__t === SET && (v.length === 11 || v.length === 1 && v[0] === 'Backup')) }
      ]
    },

    code: [
      { label: 'Before: search a list', lang: 'ps', src: `$known  = Get-Content -Path ./known-servers.txt    # 100,000 names
$wanted = Get-Content -Path ./wanted.txt           # 10,000 names

# reads $known from the top again for every name
$missing = foreach ($name in $wanted) {
    if ($known -notcontains $name) { $name }
}` },
      { label: 'After: ask a HashSet', lang: 'ps', src: `$known  = Get-Content -Path ./known-servers.txt    # 100,000 names
$wanted = Get-Content -Path ./wanted.txt           # 10,000 names

# fill the set once. The second value makes it ignore capital letters
$set = [System.Collections.Generic.HashSet[string]]::new(
    [string[]]$known, [StringComparer]::OrdinalIgnoreCase)

$missing = foreach ($name in $wanted) {
    if (-not $set.Contains($name)) { $name }
}` },
      { label: 'Hashtable or Dictionary', lang: 'ps', src: `# for most scripts a plain hashtable is enough. It ignores capital letters
$free = @{}
$free['web01'] = 40
$free['WEB01']            # 40

# a Dictionary has fixed types, so a wrong value is found at once
$free = [System.Collections.Generic.Dictionary[string, int]]::new(
    [StringComparer]::OrdinalIgnoreCase)
$free['web01'] = 40
$free['web02'] = 'full'   # error: this is not a number` },
      { label: 'List: add and remove', lang: 'ps', src: `$todo = [System.Collections.Generic.List[string]]::new()

$todo.Add('web01')                    # one item, no output
$todo.AddRange([string[]]('web02', 'web03'))

# .Remove() answers True or False, so throw the answer away
$null = $todo.Remove('web02')

$todo.Count                           # 2

# only collecting the output of one loop? This is shorter and faster
$ids = foreach ($p in Get-Process) { $p.Id }` }
    ],

    tips: [
      'Pick by the question you ask. "Is it in there?": HashSet. "What belongs to this name?": hashtable or Dictionary. "Add and remove while I work": List. <b>Why</b> a List is <b>not</b> faster to search. It is read from the top, just like an array.',
      'Start with a plain hashtable <code>@{ }</code>, and take a Dictionary only when you need fixed types. <b>Why</b> both find a key at once. The hashtable is shorter to write, everyone knows it, and it ignores capital letters.',
      'Ask the set with <code>$set.Contains($name)</code>, not with <code>$set -contains $name</code>. <b>Why</b> the operator does not use the fast search. It walks through the items one by one, so you get the slow speed back.',
      'Write <code>$null = $set.Add($name)</code> when you do not need the answer. <b>Why</b> <code>.Add()</code> on a HashSet gives <code>True</code> or <code>False</code>. In a function, these end up between your results. <code>.Add()</code> on a <code>List[T]</code> or a Dictionary gives nothing.',
      'Measure before you change a script that works. <b>Why</b> with a few hundred items, or only a few searches, you will not feel a difference. The code just gets longer to read.'
    ],

    commands: [
      { cmd: '$set = [System.Collections.Generic.HashSet[string]]::new([string[]]$names, [StringComparer]::OrdinalIgnoreCase)', why: 'Makes a set from a list in one step. Doubles are dropped, and capital letters do not matter.' },
      { cmd: '$set.Contains($name)', why: 'Gives <code>True</code> or <code>False</code>, and takes about the same time for 10 items or 100,000.' },
      { cmd: '$set.ExceptWith([string[]]$done)', why: 'Takes out everything that is in <code>$done</code>. What is left still has to be done. It changes <code>$set</code> itself and shows nothing.' },
      { cmd: '$map = [System.Collections.Generic.Dictionary[string, int]]::new()', why: 'Text as the key, a whole number as the value. PowerShell refuses a value that it cannot turn into a number.' },
      { cmd: '$map.ContainsKey($name)', why: 'Asks if a key exists. In PowerShell, <code>$map[$name]</code> gives <code>$null</code> for a missing key, with no error, so a typing mistake is easy to miss.' }
    ],

    gotcha: 'Changing <code>-contains</code> to a HashSet and getting other results. <code>-contains</code> and plain hashtables ignore capital letters, but a HashSet or Dictionary with text does <b>not</b>, unless you say so. <code>web01</code> and <code>WEB01</code> are then two different items, and your script reports servers as missing that are there. Add <code>[StringComparer]::OrdinalIgnoreCase</code> when you make it.',

    quiz: [
      { q: 'You must check 10,000 names against a list of 100,000. What is the best plan?',
        options: ['Put the 100,000 names in a List[string]', 'Put the 100,000 names in a HashSet once, then use .Contains()', 'Sort the 100,000 names, then use -contains', 'Make a new HashSet inside the loop, for each name'], answer: 1,
        why: 'You pay once to fill the set, and then each check is almost free. A List and a sorted array are still read from the top, and a new set for every name reads all 100,000 names each time.' },
      { q: '<code>$set</code> is a <code>HashSet[string]</code> made with <code>::new()</code>. You add <code>\'web01\'</code> and then <code>\'WEB01\'</code>. What is <code>$set.Count</code>?',
        options: ['<code>1</code>', '<code>0</code>', '<code>2</code>', 'An error'], answer: 2,
        why: 'By default, a HashSet of text sees small and capital letters as different. With <code>::new([StringComparer]::OrdinalIgnoreCase)</code> the count is 1.' },
      { q: 'A script looks up 5 names in a list of 20. Should you change it to a HashSet?',
        options: ['No, you would not notice the difference', 'Yes, a HashSet is better in every case', 'Yes, because arrays stop at 10 items', 'No, a HashSet cannot hold text'], answer: 0,
        why: 'Both take almost no time, and the short version is easier to read. A HashSet pays off with many searches in a big list.' }
    ]
  });
})();
