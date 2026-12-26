/* The names and numbers are made up. "if says" = what an if () around the test would decide.
   Left lane: with a list on the left, -eq and -ne filter it. A result of 1 item counts as that item, 2 or more count as True. */
(function () {
  const row = (k, n, v, s) => ({ k, s: s || '', cells: { Index: '[' + n + ']', Item: v } });
  const W = { Index: 0.6 };
  const LONG = [['ana', 'Ana'], ['n1', '$null'], ['ben', 'Ben'], ['n2', '$null']];
  const SHORT = [['ana', 'Ana'], ['n1', '$null']];
  const list = (items, hits) => items.map(([k, v], n) => row(k, n, v, !hits ? '' : hits.includes(k) ? 'hot' : 'dim'));
  const says = (value, tone) => [{ label: 'if says', value, tone }];

  PSG.lesson({
    id: 'lang-null-left',

    lead: 'To check if a variable is <code>$null</code> (it holds no value at all), write <code>$null -eq $list</code>, with <code>$null</code> on the <b>left</b>. The other way round, <code>$list -eq $null</code>, is a filter when <code>$list</code> holds a list: it gives you items back, not one clear <code>True</code> or <code>False</code>.',
    why: 'You cannot trust the wrong order. An <code>if</code> can say "there is no list" while the list is full, or "there is nothing here" while there is a value. You see no error. The script takes the wrong path, and it may work fine for weeks until the data has one more empty item.',

    visual: {
      lanes: [
        { label: '$null on the right', type: 'table', steps: [
          { title: '$names', cols: ['Index', 'Item'], weights: W, rows: list(LONG), note: '4 items, 2 of them are $null' },
          { title: '$names -eq $null', hot: 'Item', rows: list(LONG, ['n1', 'n2']), note: 'you get back: 2 $null items' },
          { title: 'if ($names -eq $null)', hot: 'Item', rows: list(LONG, ['n1', 'n2']), note: '2 items back, so: True', meters: says('there is no list (wrong)', 'bad') },
          { title: 'if ($names -eq $null)', hot: 'Item', rows: list(SHORT, ['n1']), note: '1 $null item back, so: False', meters: says('there is a list (by luck)', 'warn') },
          { title: 'if ($counts -ne $null)', hot: 'Item', rows: [row('zero', 0, 0, 'hot')], note: '1 item back, and 0 counts as: False', meters: says('there is no list (wrong)', 'bad') },
          { title: 'if ($none -eq $null)', hot: '', rows: [], note: 'nothing back, so: False', meters: says('not $null (by luck)', 'warn') }
        ] },
        { label: '$null on the left', type: 'table', steps: [
          { title: '$names', cols: ['Index', 'Item'], weights: W, rows: list(LONG), note: '4 items, 2 of them are $null' },
          { title: '$null -eq $names', rows: list(LONG), note: 'you get back: False' },
          { title: 'if ($null -eq $names)', rows: list(LONG), note: 'one answer: False', meters: says('there is a list', 'good') },
          { title: 'if ($null -eq $names)', rows: list(SHORT), note: 'one answer: False', meters: says('there is a list', 'good') },
          { title: 'if ($null -ne $counts)', rows: [row('zero', 0, 0)], note: 'one answer: True', meters: says('there is a list', 'good') },
          { title: 'if ($null -eq $none)', rows: [], note: 'one answer: False', meters: says('not $null', 'good') }
        ] }
      ],
      captions: [
        'The same list on both sides. The question is: "Is the variable <code>$names</code> itself <code>$null</code>?" The right answer is no, because there is a list.',
        'Left: a list on the left turns <code>-eq</code> into a filter, so you get the two empty items. Right: <code>$null</code> is not a list, so you get one <code>False</code>.',
        'Put the test in an <code>if</code>. Left: two or more items count as <code>True</code>, so the script believes there is no list. Right: correct.',
        'Now the list has only one empty item. Left: a single <code>$null</code> counts as <code>False</code>. The same test gives another answer, just because the data changed.',
        'The other direction. <code>$counts</code> is a list with one item, <code>0</code>, and we ask "is there a list?" with <code>-ne</code>. Left: the filter gives back <code>0</code>, which counts as <code>False</code>. Right: <code>True</code>.',
        '<code>$none</code> is an empty list, <code>@()</code>. An empty list is not <code>$null</code>, so both say <code>False</code>. To find out if a list is empty, check <code>$none.Count</code>.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: $null on the right', lang: 'ps', src: `$names = 'Ana', $null, 'Ben', $null
if ($names -eq $null) { 'There is no list' }
# There is no list      <- wrong: two items came back

$counts = @(0)
if ($counts -ne $null) { 'There is a list' }
# (nothing)             <- wrong: 0 came back, and 0 counts as False` },
      { label: 'After: $null on the left', lang: 'ps', src: `$names = 'Ana', $null, 'Ben', $null
if ($null -eq $names) { 'There is no list' }
# (nothing)             <- right

$counts = @(0)
if ($null -ne $counts) { 'There is a list' }
# There is a list       <- right` },
      { label: 'Pick the right question', lang: 'ps', src: `# Is the variable itself $null?
$null -eq $names

# Is there nothing in it? True for $null and for an empty list
$names.Count -eq 0

# Is there an empty item somewhere in the list?
$names -contains $null

# Is this one piece of text empty? True for $null and for ''
[string]::IsNullOrEmpty($text)` },
      { label: 'Use the filter on purpose', lang: 'ps', src: `$names = 'Ana', $null, 'Ben', $null

# here you want the items, so the list goes on the left
$clean = @($names) -ne $null
$clean.Count            # 2  (Ana and Ben)` }
    ],

    tips: [
      'Make it a habit: <code>$null</code> always goes on the left, also when you are sure the variable is not a list. <b>Why</b> a command that gives one result today can give three tomorrow, and then your variable is a list.',
      'The same goes for <code>-ne</code>: write <code>$null -ne $result</code>. <b>Why</b> <code>$result -ne $null</code> filters as well. If the one item left is <code>0</code>, <code>\'\'</code> or <code>$false</code>, the <code>if</code> sees <code>False</code>.',
      'To ask "did I get anything?", check <code>$result.Count -eq 0</code>. <b>Why</b> an empty list is not <code>$null</code>, so a <code>$null</code> test misses it. By default <code>$null.Count</code> is <code>0</code> too, so this covers both.',
      'For a <code>[string]</code> variable or parameter, use <code>[string]::IsNullOrEmpty($text)</code>. <b>Why</b> PowerShell turns <code>$null</code> into empty text when you store it in a <code>[string]</code>, and empty text is not <code>$null</code>.'
    ],

    commands: [
      { cmd: '$null -eq $result', why: 'One clear answer, <code>True</code> or <code>False</code>, whatever is in the variable.' },
      { cmd: '$names -contains $null', why: 'Tells you if there is at least one empty item <b>in</b> the list. That is a different question, and here the list does go on the left.' },
      { cmd: '@($names) -ne $null', why: 'Uses the filter on purpose: you get the list back without its empty items.' },
      { cmd: 'Invoke-ScriptAnalyzer -Path ./script.ps1 -IncludeRule PSPossibleIncorrectComparisonWithNull', why: 'Finds each <code>$null</code> that is on the wrong side in a script. You need to install the <code>PSScriptAnalyzer</code> module first.' }
    ],

    gotcha: 'Testing <code>$list -eq $null</code> once, seeing the right answer, and trusting it. With no empty items, or only one, the <code>if</code> says <code>False</code>, and that looks fine. The day the list holds two empty items, the same line says <code>True</code>. So a quick test does not prove anything here. Turn the line around instead.',

    quiz: [
      { q: '<code>$list = 1, $null, 3, $null</code>. What does <code>$list -eq $null</code> give you?',
        options: ['<code>True</code>', '<code>False</code>', 'The two <code>$null</code> items', 'An error'], answer: 2,
        why: 'With a list on the left, <code>-eq</code> keeps the items that match. Two items match, so you get two <code>$null</code> items, and an <code>if</code> counts that as <code>True</code>.' },
      { q: '<code>$found = @()</code>. What is <code>$null -eq $found</code>?',
        options: ['<code>False</code>, because an empty list is still a list', '<code>True</code>, because there is nothing in it', 'Nothing at all', '<code>0</code>'], answer: 0,
        why: 'The variable holds a list with no items. That is not the same as <code>$null</code>. Use <code>$found.Count -eq 0</code> to ask if the list is empty.' },
      { q: '<code>$sizes = @(0)</code>. Which <code>if</code> correctly tells you that <code>$sizes</code> is not <code>$null</code>?',
        options: ['<code>if ($sizes)</code>', '<code>if ($sizes -ne $null)</code>', '<code>if ($sizes[0])</code>', '<code>if ($null -ne $sizes)</code>'], answer: 3,
        why: 'The first three all end up looking at the single item <code>0</code>, and <code>0</code> counts as <code>False</code>. With <code>$null</code> on the left you ask about the variable itself.' }
    ]
  });
})();
