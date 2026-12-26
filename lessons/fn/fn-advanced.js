/* Scenes 1-5: three numbers into a function that adds them up. Scene 6: the same idea for -WhatIf, with two sample files.
   Lane A is always the version with one part left out. */
(function () {
  const num = (n, at, s) => ({ k: 'n' + n, label: String(n), type: 'number', at, s: s || '' });
  const sum = (n, s) => ({ k: 'sum', label: String(n), type: 'result', at: 2, s });
  const log = (name, at, s) => ({ k: name, label: name, type: 'file', at, s });
  const add = (note, s) => [{ k: 'src', cmd: '4, 6, 5' }, { k: 'fn', cmd: 'Get-Total', note, s: s || '' }];
  const del = (note, s) => [{ k: 'files', cmd: "'a.log', 'b.log'" }, { k: 'rm', cmd: 'Remove-Log -WhatIf', note, s }];
  const m = (label, value, tone) => ({ label, value, tone: tone || '' });
  const all = (at, a, b, c) => [num(4, at, a), num(6, at, b), num(5, at, c)];

  const lines = (e, ...want) => e.out.length === want.length && want.every((w, i) => String(e.out[i]) === String(w));
  const toys = ["What if: Performing the operation", '"car"', '"ball"'];

  PSG.lesson({
    id: 'fn-advanced',

    lead: 'Your own function can work in a pipeline like a built-in command. <code>[Parameter(ValueFromPipeline)]</code> lets objects in, <code>begin</code>, <code>process</code> and <code>end</code> say what happens before, for each one, and after. <code>[CmdletBinding()]</code> adds extras such as <code>-Verbose</code>, and <code>-WhatIf</code> if you ask for it.',
    why: 'Forget the word <code>process</code>, and your function handles only the <b>last</b> object. Pipe 200 files into it and 199 are skipped, with no error. And a function that deletes things without <code>-WhatIf</code> cannot be tried out safely first.',

    visual: {
      lanes: [
        { label: 'One part is missing', type: 'pipeline', steps: [
          { out: 'Screen', stages: add('no process block'), items: all(0), meters: [m('body runs', '0 times')] },
          { stages: add('body waits'), items: [num(4, 1), num(6, 0), num(5, 0)], meters: [m('body runs', '0 times')] },
          { stages: add('body waits'), items: [num(4, 1, 'drop'), num(6, 1), num(5, 0)], meters: [m('body runs', '0 times')] },
          { stages: add('body waits'), items: [num(4, 1, 'drop'), num(6, 1, 'drop'), num(5, 1)], meters: [m('body runs', '0 times')] },
          { stages: add('body runs once', 'bad'), items: [num(4, 1, 'drop'), num(6, 1, 'drop'), sum(5, 'bad')], meters: [m('body runs', '1 time', 'bad')] },
          { out: 'Still on disk', stages: del('does not ask', 'bad'), items: [log('a.log', 1, 'drop'), log('b.log', 1, 'drop')], meters: [m('files deleted', 2, 'bad')] }
        ] },
        { label: 'begin, process, end', type: 'pipeline', steps: [
          { out: 'Screen', stages: add('begin: $sum = 0', 'hot'), items: all(0), meters: [m('$sum', 0)] },
          { stages: add('process: adds 4', 'hot'), items: [num(4, 1, 'hot'), num(6, 0), num(5, 0)], meters: [m('$sum', 4)] },
          { stages: add('process: adds 6', 'hot'), items: [num(4, 1, 'new'), num(6, 1, 'hot'), num(5, 0)], meters: [m('$sum', 10)] },
          { stages: add('process: adds 5', 'hot'), items: [num(4, 1, 'new'), num(6, 1, 'new'), num(5, 1, 'hot')], meters: [m('$sum', 15)] },
          { stages: add('end: shows $sum', 'hot'), items: [num(4, 1, 'new'), num(6, 1, 'new'), num(5, 1, 'new'), sum(15, 'new')], meters: [m('$sum', 15, 'good')] },
          { out: 'Still on disk', stages: del('ShouldProcess', 'hot'), items: [log('a.log', 2, 'new'), log('b.log', 2, 'new')], meters: [m('files deleted', 0, 'good')] }
        ] }
      ],
      captions: [
        'Two versions of <code>Get-Total</code>, which adds up numbers. Bottom: <code>begin</code> runs once, before the first number, and sets <code>$sum</code> to 0. Top: the author did not write any block names.',
        'The first number arrives. Bottom: <code>process</code> runs and adds it. Top: code without a block name belongs to <code>end</code>, so it waits.',
        'The second number. Bottom: <code>process</code> runs again. Top: the 6 takes the place of the 4 in the parameter, and the 4 is lost.',
        'The third number. Bottom: 15 so far. Top: the same thing again, now only the 5 is left.',
        'No more input, so <code>end</code> runs once. Bottom: 15, the right total. Top: the body runs for the first time, sees only the last number, and says 5. There is no error.',
        'The same with safety: both functions accept <code>-WhatIf</code>. Bottom: it asks <code>$PSCmdlet.ShouldProcess()</code> before each delete, so you see "What if" lines and keep your files. Top: it does not ask and deletes with a .NET method. The files are gone.'
      ],
      interval: 3000
    },

    sandbox: {
      title: 'Try it: a function that takes the pipe',
      setup: [
        'function Get-Hi { [CmdletBinding()] param([Parameter(ValueFromPipeline)][string]$Name) "Hi $Name" }',
        'function Get-Double { [CmdletBinding()] param([Parameter(ValueFromPipeline)][int]$Number) process { Write-Verbose "Now at $Number"; $Number * 2 } }',
        "function Remove-Toy { [CmdletBinding(SupportsShouldProcess)] param([Parameter(ValueFromPipeline)][string]$Name) process { if ($PSCmdlet.ShouldProcess($Name, 'Remove')) { \"Removed $Name\" } } }"
      ],
      suggest: ["'Ana', 'Ben', 'Cleo' | Get-Hi", '[Parameter(ValueFromPipeline)]', 'process { }', "'car', 'ball' | Remove-Toy", "if ($PSCmdlet.ShouldProcess($Name, 'Stop')) { }"],
      missions: [
        { text: '<code>Get-Hi</code> is ready: <code>param([Parameter(ValueFromPipeline)][string]$Name) "Hi $Name"</code>. It has no <code>process</code> block. Pipe <code>\'Ana\', \'Ben\', \'Cleo\'</code> into it. Who gets a "Hi"?', hint: "'Ana', 'Ben', 'Cleo' | Get-Hi",
          test: (e) => e.ok && e.has('Get-Hi') && /Ana.*Ben.*Cleo/i.test(e.line) && lines(e, 'Hi Cleo') },
        { text: 'Write <code>Get-Hi</code> again, with <code>process { }</code> around <code>"Hi $Name"</code>. On the same line, pipe the three names into it. Now everybody gets one.', hint: "function Get-Hi { [CmdletBinding()] param([Parameter(ValueFromPipeline)][string]$Name) process { \"Hi $Name\" } }; 'Ana', 'Ben', 'Cleo' | Get-Hi",
          test: (e) => e.ok && e.has('Get-Hi') && e.stages.length > 1 && !e.has('ForEach-Object') && lines(e, 'Hi Ana', 'Hi Ben', 'Hi Cleo') },
        { text: '<code>Get-Double</code> is ready. It has a <code>Write-Verbose</code> note in its <code>process</code> block. Pipe <code>2, 3</code> into it and make the notes visible.', hint: '2, 3 | Get-Double -Verbose',
          test: (e) => e.ok && e.has('Get-Double') && lines(e, 4, 6) && (e.shown.match(/VERBOSE: Now at/g) || []).length === 2 },
        { text: '<code>Remove-Toy</code> is ready too, and it has <code>SupportsShouldProcess</code>. Pipe <code>\'car\', \'ball\'</code> into it, but only <b>show</b> what it would do.', hint: "'car', 'ball' | Remove-Toy -WhatIf",
          test: (e) => e.ok && e.has('Remove-Toy') && !e.out.length && toys.every((t) => e.shown.includes(t)) },
        { text: 'Write <code>Get-Total</code>. It takes an <code>[int]$Number</code> from the pipe. Set <code>$sum</code> to 0 in <code>begin</code>, add in <code>process</code>, show it in <code>end</code>. On the same line, pipe <code>4, 6, 5</code> into it.', hint: 'function Get-Total { [CmdletBinding()] param([Parameter(ValueFromPipeline)][int]$Number) begin { $sum = 0 } process { $sum += $Number } end { $sum } }; 4, 6, 5 | Get-Total',
          test: (e) => e.ok && e.has('Get-Total') && e.stages.length > 1 && !e.has('Measure-Object') && lines(e, 15) },
        { text: 'By property name: write <code>Get-Label</code> with <code>[Parameter(ValueFromPipelineByPropertyName)][string]$Name</code>. For each one it shows <code>"File: $Name"</code>. On the same line, pipe <code>Get-ChildItem -File</code> into it.', hint: 'function Get-Label { [CmdletBinding()] param([Parameter(ValueFromPipelineByPropertyName)][string]$Name) process { "File: $Name" } }; Get-ChildItem -File | Get-Label',
          test: (e) => e.ok && e.has('Get-ChildItem') && e.has('Get-Label') && e.out.length === 7 && e.out.every((x) => /^File: [\w.]+$/i.test(String(x))) && e.out.some((x) => /notes\.txt$/.test(x)) },
        { text: 'Challenge: write <code>Get-Triple</code> so that <b>both</b> ways work: <code>1, 2 | Get-Triple</code> and <code>Get-Triple -Number 1, 2</code>. Use <code>[int[]]$Number</code> and a <code>foreach</code> inside <code>process</code>. Call it both ways on the same line. You get 3, 6, 3, 6.', hint: 'function Get-Triple { [CmdletBinding()] param([Parameter(ValueFromPipeline)][int[]]$Number) process { foreach ($n in $Number) { $n * 3 } } }; 1, 2 | Get-Triple; Get-Triple -Number 1, 2',
          test: (e) => e.ok && e.has('Get-Triple') && /\|\s*Get-Triple/i.test(e.line) && /(^|[;}])\s*Get-Triple\s+(-\w+[\s:]+)?[\d@(]/i.test(e.line) && lines(e, 3, 6, 3, 6) },
        { text: 'Challenge: write <code>Stop-Toy</code> with <code>[CmdletBinding(SupportsShouldProcess)]</code>. For each <code>$Name</code> from the pipe it asks <code>$PSCmdlet.ShouldProcess($Name, \'Stop\')</code>, and only then shows <code>"Stopped $Name"</code>. On the same line, pipe <code>\'car\', \'ball\'</code> into it, first with <code>-WhatIf</code>, then without.', hint: "function Stop-Toy { [CmdletBinding(SupportsShouldProcess)] param([Parameter(ValueFromPipeline)][string]$Name) process { if ($PSCmdlet.ShouldProcess($Name, 'Stop')) { \"Stopped $Name\" } } }; 'car', 'ball' | Stop-Toy -WhatIf; 'car', 'ball' | Stop-Toy",
          test: (e) => e.ok && e.has('Stop-Toy') && toys.every((t) => e.shown.includes(t)) && lines(e, 'Stopped car', 'Stopped ball') }
      ]
    },

    code: [
      { label: 'Before: last one only', lang: 'ps', src: `function Get-Total {
    param([Parameter(ValueFromPipeline)][int]$Number)

    $sum = 0
    $sum += $Number
    $sum
}

4, 6, 5 | Get-Total      # 5, and no error` },
      { label: 'After: three blocks', lang: 'ps', src: `function Get-Total {
    [CmdletBinding()]
    param([Parameter(ValueFromPipeline)][int]$Number)

    begin   { $sum = 0 }             # once, before the first object
    process { $sum += $Number }      # once for every object
    end     { $sum }                 # once, after the last object
}

4, 6, 5 | Get-Total      # 15` },
      { label: 'Both ways in', lang: 'ps', src: `function Get-Triple {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory, ValueFromPipeline)]
        [int[]]$Number
    )

    process {
        foreach ($n in $Number) {    # needed for the second call
            $n * 3
        }
    }
}

1, 2 | Get-Triple                    # process runs twice, one number each
Get-Triple -Number 1, 2              # process runs once, with both numbers` },
      { label: 'With -WhatIf', lang: 'ps', src: `function Remove-OldLog {
    [CmdletBinding(SupportsShouldProcess)]
    param(
        [Parameter(Mandatory, ValueFromPipelineByPropertyName)]
        [Alias('FullName')]          # files have a FullName property
        [string]$Path
    )

    process {
        Write-Verbose "Looking at $Path"
        if ($PSCmdlet.ShouldProcess($Path, 'Delete log')) {
            Remove-Item -LiteralPath $Path -Confirm:$false    # already asked above
        }
    }
}

# shows what would happen, deletes nothing
Get-ChildItem -Path ./logs -Filter *.log | Remove-OldLog -WhatIf` }
    ],

    tips: [
      'A parameter with <code>ValueFromPipeline</code> needs a <code>process</code> block. <b>Why</b> without it, your code runs once at the end and sees only the last object. In a test with one object everything looks fine, so the mistake shows up late.',
      'In <code>process</code>, use the name of your parameter (<code>$Number</code>), not <code>$_</code>. <b>Why</b> <code>$_</code> holds the piped object, so it does not help when somebody calls <code>Get-Triple -Number 1, 2</code> without a pipe.',
      'Put <code>ShouldProcess()</code> right around the line that changes something, not around the whole function. <b>Why</b> the checks before it still run with <code>-WhatIf</code>, so a wrong path shows up in the test run already.',
      'Know what <code>-WhatIf</code> covers. Inside your function it also reaches built-in cmdlets such as <code>Remove-Item</code>. It does not stop programs or .NET methods, and functions from other script modules may not see it. <b>Why</b> those would really run in your "test". Put them inside the <code>ShouldProcess()</code> test.',
      'For something dangerous, write <code>[CmdletBinding(SupportsShouldProcess, ConfirmImpact = \'High\')]</code>. <b>Why</b> your <code>ShouldProcess()</code> call then asks "Are you sure?" even without <code>-Confirm</code>, because <code>$ConfirmPreference</code> is <code>High</code> by default. Without it the impact is <code>Medium</code>, and by default it asks only with <code>-Confirm</code>. A script at night uses <code>-Confirm:$false</code>.'
    ],

    commands: [
      { cmd: 'Get-ChildItem -Path ./logs -Filter *.log | Remove-OldLog -WhatIf', why: 'The safe first run of your own function: one "What if" line for each file, and no file deleted.' },
      { cmd: 'Get-ChildItem -Path ./logs -Filter *.log | Remove-OldLog -Verbose', why: 'A real run that also shows your <code>Write-Verbose</code> notes, and a line from <code>ShouldProcess()</code> for each file. Without <code>-Verbose</code> they stay hidden, so normal runs are quiet.' },
      { cmd: 'Get-Command -Name Remove-OldLog -Syntax', why: 'Shows whether <code>-WhatIf</code> and <code>-Confirm</code> are there. If not, <code>SupportsShouldProcess</code> is missing.' },
      { cmd: 'Get-Help -Name Remove-OldLog -Parameter Path', why: 'The line "Accept pipeline input?" tells you if your <code>[Parameter()]</code> really lets the pipe in, and which way.' }
    ],

    gotcha: 'One line outside the blocks, for example <code>$sum = 0</code> above <code>process { }</code>. As soon as you use one block name, <b>all</b> code after <code>param()</code> must be in a block. With a line above the blocks, PowerShell reads <code>process</code> as a command (<code>Get-Process</code>) instead of a block, and you get an error that does not seem to fit. Put the line in <code>begin { }</code>.',

    quiz: [
      { q: 'A function has <code>[Parameter(ValueFromPipeline)][string]$Name</code> and no blocks. You pipe 10 names into it. What happens?',
        options: ['It runs 10 times, once for each name', 'It runs once, with the last name', 'It runs once, with all 10 names', 'It gives an error and does not run'], answer: 1,
        why: 'Code without a block name belongs to <code>end</code>. That runs once, after all the input, and by then the parameter holds the last name.' },
      { q: 'You want to count piped objects and show the number at the end. Where does <code>$count = 0</code> go?',
        options: ['In <code>process</code>', 'In <code>end</code>', 'Above all the blocks', 'In <code>begin</code>'], answer: 3,
        why: '<code>begin</code> runs once before the first object. In <code>process</code> the counter would go back to 0 for every object.' },
      { q: 'Your function has <code>SupportsShouldProcess</code>, but it never calls <code>$PSCmdlet.ShouldProcess()</code>. It deletes a file with <code>[System.IO.File]::Delete($Path)</code>. What does <code>-WhatIf</code> do?',
        options: ['It is accepted, but the file is really deleted', 'It shows a "What if" line and keeps the file', 'It gives an error about an unknown parameter', 'It asks you before it deletes the file'], answer: 0,
        why: '<code>SupportsShouldProcess</code> only adds the parameter. Your own code has to ask. A cmdlet like <code>Remove-Item</code> would ask by itself, but a .NET method does not know <code>-WhatIf</code>.' }
    ]
  });
})();
