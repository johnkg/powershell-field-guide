/* The stages are the lines of one function, not a real pipe. The tray is what the caller receives.
   Sample case: the folder D:\Backup is missing, so the honest answer is False. */
(function () {
  const zero = (at, s) => ({ k: 'z', label: '0', type: 'Int32', at, s: s || '', props: {} });
  const dir = (at, s) => ({ k: 'd', label: 'logs', type: 'DirectoryInfo', at, s: s || '', props: {} });
  const no = (at, s) => ({ k: 'n', label: 'False', type: 'Boolean', at, s: s || '', props: {} });
  const A = ["$list.Add('start')", 'New-Item logs ...', 'return Test-Path D:\\Backup'];
  const B = ["$null = $list.Add('start')", '$null = New-Item logs ...', 'return Test-Path D:\\Backup'];
  const stages = (pre, list, hot, s, notes) => list.map((cmd, n) => ({ k: pre + n, cmd, s: n === hot ? s || 'hot' : '', note: (notes || {})[n] || '' }));
  const got = (value, tone) => ({ label: 'things handed back', value, tone });

  const isList = (v) => !!v && v.__t === 'System.Collections.ArrayList';
  const isGeneric = (v) => !!v && /^System\.Collections\.Generic\.List/.test(v.__t || '');

  PSG.lesson({
    id: 'fn-output-trap',

    lead: 'A function hands back <b>every</b> value that you do not save or throw away, not only the one after <code>return</code>. Lines such as <code>$list.Add()</code> and <code>New-Item</code> also give something back, and it travels along with your answer.',
    why: 'You think your function says <code>$false</code>, but it says <code>0</code> <i>and</i> <code>$false</code>. That is a list of two things, and PowerShell treats a list of two or more things as true. So <code>if (Test-Backup)</code> says "yes, there is a backup" when there is none.',

    visual: {
      lanes: [
        { label: 'Values leak out', type: 'pipeline', steps: [
          { out: 'The caller gets', stages: stages('a', A, 0, 'hot', { 0: 'gives back 0' }), items: [zero(0, 'new')], meters: [got(0, '')] },
          { stages: stages('a', A, 1, 'hot', { 1: 'gives back the folder' }), items: [zero(3, 'bad'), dir(1, 'new')], meters: [got(1, 'warn')] },
          { stages: stages('a', A, 2, 'hot', { 2: 'there is no backup' }), items: [zero(3, 'bad'), dir(3, 'bad'), no(2, 'new')], meters: [got(2, 'warn')] },
          { stages: stages('a', A, -1), items: [zero(3, 'bad'), dir(3, 'bad'), no(3)], meters: [got(3, 'bad')] },
          { out: 'if (Test-Backup)', stages: stages('a', A, -1), items: [zero(3, 'bad'), dir(3, 'bad'), no(3)], meters: [got(3, 'bad'), { label: 'if runs', value: "'Backup found'", tone: 'bad' }] }
        ] },
        { label: 'Extras thrown away', type: 'pipeline', steps: [
          { out: 'The caller gets', stages: stages('b', B, 0, 'hot', { 0: '0 is thrown away' }), items: [zero(0, 'drop')], meters: [got(0, '')] },
          { stages: stages('b', B, 1, 'hot', { 1: 'folder is still made' }), items: [zero(0, 'drop'), dir(1, 'drop')], meters: [got(0, '')] },
          { stages: stages('b', B, 2, 'hot', { 2: 'there is no backup' }), items: [zero(0, 'drop'), dir(1, 'drop'), no(2, 'new')], meters: [got(0, '')] },
          { stages: stages('b', B, -1), items: [zero(0, 'drop'), dir(1, 'drop'), no(3)], meters: [got(1, 'good')] },
          { out: 'if (Test-Backup)', stages: stages('b', B, -1), items: [zero(0, 'drop'), dir(1, 'drop'), no(3)], meters: [got(1, 'good'), { label: 'if runs', value: "'No backup'", tone: 'good' }] }
        ] }
      ],
      captions: [
        'The three boxes are three lines inside a function, <code>Test-Backup</code>. Line 1 adds a text to an <code>ArrayList</code>, and <code>.Add()</code> answers with a number: the position, <code>0</code>.',
        'Line 2 makes a folder. <code>New-Item</code> answers with an object for that folder. Top: nobody saves these answers, so they leave the function. Bottom: <code>$null =</code> throws them away.',
        'Line 3 is the real answer. The folder <code>D:\\Backup</code> does not exist, so <code>Test-Path</code> gives <code>False</code>.',
        'Top: <code>return</code> did not remove what had already left, so the caller gets three things. Bottom: the caller gets one thing.',
        'Now use it in an <code>if</code>. Top: a list of three things counts as true, so it reports a backup that is not there. Bottom: <code>False</code> is false.'
      ],
      interval: 2800
    },

    sandbox: {
      title: 'Try it: find the leak, then close it',
      setup: [
        '$list = [System.Collections.ArrayList]::new()',
        "function Test-Backup { $log = [System.Collections.ArrayList]::new(); $log.Add('start'); return $false }",
        "function Get-Sum { param([int]$A, [int]$B) 'Adding...'; return $A + $B }"
      ],
      suggest: ["$list.Add('one')", 'Test-Backup', 'Get-Sum 2 3', '[System.Collections.ArrayList]::new()'],
      missions: [
        { text: '<code>$list</code> is an empty <code>ArrayList</code>, ready to use. Add the text <code>one</code> with <code>.Add()</code>. Which number comes back?', hint: "$list.Add('one')",
          test: (e) => e.ok && /\.Add\(/i.test(e.line) && isList(e.vars.list) && e.vars.list.length > 0 && e.out.length === 1 && e.out[0] === e.vars.list.length - 1 },
        { text: 'Add <code>two</code> to <code>$list</code>, but this time show <b>nothing</b>. Use <code>$null =</code> or <code>[void]</code>. (<code>| Out-Null</code> is fine too.)', hint: "$null = $list.Add('two')",
          test: (e) => e.ok && /\$list\.Add\(/i.test(e.line) && isList(e.vars.list) && e.vars.list[e.vars.list.length - 1] === 'two' && !e.shown.trim() },
        { text: 'The function <code>Test-Backup</code> is ready too. It adds a line to an <code>ArrayList</code> and ends with <code>return $false</code>. Run it. How many things come out?', hint: 'Test-Backup',
          test: (e) => e.ok && /^\s*Test-Backup\s*;?\s*$/i.test(e.line) && e.out.length === 2 && e.out[0] === 0 && e.out[1] === false },
        { text: 'See the damage: use <code>Test-Backup</code> in an <code>if</code> that says <code>\'Backup found\'</code>, with an <code>else</code> that says <code>\'No backup\'</code>.', hint: "if (Test-Backup) { 'Backup found' } else { 'No backup' }",
          test: (e) => e.ok && /\bif\s*\(\s*Test-Backup\s*\)[\s\S]*Backup found[\s\S]*\belse\b[\s\S]*No backup/i.test(e.line) && e.out.length === 1 && /^Backup found$/i.test(e.out[0]) },
        { text: 'Find out <b>what</b> leaks. Send <code>Test-Backup</code> to <code>ForEach-Object</code> and show <code>$_.GetType().Name</code> of each thing.', hint: 'Test-Backup | ForEach-Object { $_.GetType().Name }',
          test: (e) => e.ok && /Test-Backup/i.test(e.line) && /GetType/i.test(e.line) && e.out.join() === 'Int32,Boolean' },
        { text: 'Write a clean version called <code>Test-Clean</code>. It still adds <code>start</code> to an <code>ArrayList</code>, but only <code>$false</code> comes out. Make it and call it on one line, with <code>;</code> between.', hint: "function Test-Clean { $log = [System.Collections.ArrayList]::new(); $null = $log.Add('start'); return $false }; Test-Clean",
          test: (e) => e.ok && /function\s+Test-Clean\b[\s\S]*ArrayList[\s\S]*\.Add\(['"]start['"]\)[\s\S]*\}\s*;\s*Test-Clean\s*;?\s*$/i.test(e.line) && e.out.length === 1 && e.out[0] === false },
        { text: 'Another cure: a list type whose <code>.Add()</code> gives nothing back. Save <code>[System.Collections.Generic.List[string]]::new()</code> in <code>$names</code> and add <code>Ana</code>, <b>without</b> <code>$null =</code>.', hint: "$names = [System.Collections.Generic.List[string]]::new(); $names.Add('Ana')",
          test: (e) => e.ok && /\$names\.Add\(/i.test(e.line) && !/\$null\s*=|\[void\]|=\s*\$names\.Add/i.test(e.line) && isGeneric(e.vars.names) && e.vars.names.indexOf('Ana') > -1 && !e.shown.trim() },
        { text: 'Challenge: <code>Get-Sum 2 3</code> hands back the text <code>Adding...</code> <b>and</b> the number. Write <code>Get-CleanSum</code> (<code>[int]$A</code>, <code>[int]$B</code>): the text still shows on screen, but only the number is handed back. Call it with 2 and 3.', hint: "function Get-CleanSum { param([int]$A, [int]$B) Write-Host 'Adding...'; return $A + $B }; Get-CleanSum 2 3",
          test: (e) => e.ok && /\bGet-CleanSum\b[^{}]*$/i.test(e.line) && /Adding/i.test(e.shown) && e.out.length === 1 && e.out[0] === 5 }
      ]
    },

    code: [
      { label: 'Before: three answers', lang: 'ps', src: `function Test-Backup {
    $list = [System.Collections.ArrayList]::new()
    $list.Add('start')                                      # leaks 0
    New-Item -ItemType Directory -Path .\\logs -Force        # leaks the folder object
    return Test-Path -Path D:\\Backup                        # the answer you wanted
}

if (Test-Backup) { 'Backup found' }    # always says "found": three things count as true` },
      { label: 'After: one answer', lang: 'ps', src: `function Test-Backup {
    $list = [System.Collections.ArrayList]::new()
    $null = $list.Add('start')                              # thrown away
    $null = New-Item -ItemType Directory -Path .\\logs -Force
    return Test-Path -Path D:\\Backup                        # the only thing that comes out
}

if (Test-Backup) { 'Backup found' }    # only when it is true` },
      { label: 'Three ways to throw away', lang: 'ps', src: `$list = [System.Collections.ArrayList]::new()

$null = $list.Add('a')          # save it into nothing
[void]$list.Add('b')            # turn it into nothing
$list.Add('c') | Out-Null       # pipe it into nothing

# or use a list whose Add() gives nothing back
$names = [System.Collections.Generic.List[string]]::new()
$names.Add('Ana')               # no output, nothing to throw away` },
      { label: 'What return does', lang: 'ps', src: `function Get-Number {
    'one'                # comes out
    return 'two'         # comes out, and the function ends here
    'three'              # never runs
}

Get-Number               # one, two` }
    ],

    tips: [
      'Read <code>return $x</code> as "output <code>$x</code>, then leave". <b>Why</b> in many languages <code>return</code> picks the one answer. Here it does not take back what the function has already put out.',
      'Watch these lines: <code>ArrayList.Add()</code> (a number), <code>HashSet.Add()</code> (true or false), <code>StringBuilder.Append()</code> (the builder itself), <code>New-Item</code> (the new item), and <code>-match</code> on a line of its own (true or false). <b>Why</b> you run them for what they <i>do</i>, so it is easy to forget that they also answer.',
      'Prefer <code>$null = ...</code> or <code>[void]</code> to <code>| Out-Null</code> inside a big loop. <b>Why</b> all three hide the value, but the pipe is usually the slowest. For one or two lines you will not notice, so use the one you find easiest to read.',
      'Test a function by counting: <code>@(Test-Backup).Count</code>. <b>Why</b> on screen a stray <code>0</code> or an extra line is easy to miss. If you expect one answer and the count is 3, something leaks.',
      'Show messages with <code>Write-Host</code>, or with <code>Write-Verbose</code> if they should stay hidden until somebody asks for them, not as plain text. <b>Why</b> a plain <code>\'Adding...\'</code> is a value like any other, so it lands in the answer and breaks the maths of whoever calls you.'
    ],

    commands: [
      { cmd: '@(Test-Backup).Count', why: 'Counts how many things the function hands back, so a leak cannot hide.' },
      { cmd: 'Test-Backup | ForEach-Object { $_.GetType().Name }', why: 'Shows the type of each thing. <code>Int32</code> next to your <code>Boolean</code> points to an <code>.Add()</code>.' },
      { cmd: '$null = New-Item -ItemType Directory -Path .\\logs -Force', why: 'Makes the folder and throws away the answer. An error would still be shown, because only normal output is hidden.' },
      { cmd: "[void]$list.Add('start')", why: 'The short way to silence one method call.' }
    ],

    gotcha: 'Fixing it at the wrong end, with <code>Test-Backup | Select-Object -Last 1</code>. It works today, because the answer happens to come last. Everyone who calls the function must remember the trick, and it breaks when the answer is a list. Close the leak inside the function instead.',

    quiz: [
      { q: 'A function runs <code>$list.Add(\'x\')</code> on an empty <code>ArrayList</code>, then <code>return $true</code>. What does the caller get?',
        options: ['Only True', 'Only 0', '0 and True', 'Nothing'], answer: 2,
        why: '<code>.Add()</code> answers with the position, <code>0</code>. Nobody saves it, so it comes out first, and <code>return</code> adds <code>True</code> after it.' },
      { q: 'Which line lets a value leak out of a function?',
        options: ['<code>New-Item -ItemType Directory -Path .\\logs</code>', '<code>[void]$list.Add(\'x\')</code>', '<code>$null = $list.Add(\'x\')</code>', '<code>$file = Get-Item -Path .\\notes.txt</code>'], answer: 0,
        why: '<code>New-Item</code> gives back the new folder. The other three save the answer in a variable or throw it away.' },
      { q: 'What does <code>return</code> do in PowerShell?',
        options: ['Sends out only its own value and drops the rest', 'Shows a value on screen, but it cannot be saved', 'Nothing, it is only there for looks', 'Sends out its value, if there is one, and ends the function'], answer: 3,
        why: 'It adds its value to the output and leaves. Values that came out earlier are still part of the result.' }
    ]
  });
})();
