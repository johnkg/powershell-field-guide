/* Same function twice: once with bare parameters, once with types, a default and Mandatory.
   '8' in quotes is text, the way a value from a CSV file arrives. */
(function () {
  const cmd = (text, prompt) => (prompt ? { t: 'cmd', text, prompt } : { t: 'cmd', text });
  const more = (text) => cmd(text, '>> ');
  const out = (text, t) => ({ t: t || 'out', text });

  PSG.lesson({
    id: 'fn-param',

    lead: 'The <code>param()</code> block is the front desk of your function. A type such as <code>[int]</code> checks and converts what comes in, a default fills in what is missing, and <code>[Parameter(Mandatory)]</code> asks for what you cannot do without.',
    why: 'Values from a CSV file or a web page are text. Without a type, <code>\'8\' * 10</code> is not 80 but <code>8888888888</code>, and there is no error to warn you. With <code>[int]</code> in <code>param()</code> the sum is right, and nonsense such as <code>abc</code> is refused before your code runs.',

    visual: {
      lanes: [
        { label: 'Only names', type: 'terminal', steps: [
          { h: 300, title: 'pwsh', prompt: 'PS> ', add: [cmd('function Measure-Seat {'), more('  param($Rows, $PerRow)'), more('  $Rows * $PerRow'), more('}')] },
          { clear: true, add: [cmd("Measure-Seat -Rows '8' -PerRow 10"), out('8888888888', 'err')] },
          { clear: true, add: [cmd('Measure-Seat -Rows 8'), out('0', 'err')] },
          { clear: true, add: [cmd('Measure-Seat -Rows abc -PerRow 10'), out('abcabcabcabcabcabcabcabcabcabc', 'err')] },
          { clear: true, add: [cmd('Measure-Seat -PerRow 10'), out('# no question and no error', 'dim')] }
        ] },
        { label: 'Type, default, Mandatory', type: 'terminal', steps: [
          { h: 300, title: 'pwsh', prompt: 'PS> ', add: [cmd('function Measure-Seat {'), more('  param('), more('    [Parameter(Mandatory)]'), more('    [int]$Rows,'), more('    [int]$PerRow = 10'), more('  )'), more('  $Rows * $PerRow'), more('}')] },
          { clear: true, add: [cmd("Measure-Seat -Rows '8' -PerRow 10"), out('80', 'ok')] },
          { clear: true, add: [cmd('Measure-Seat -Rows 8'), out('80', 'ok')] },
          { clear: true, add: [cmd('Measure-Seat -Rows abc -PerRow 10'), out('Measure-Seat: Cannot process argument transformation on parameter \'Rows\'. Cannot convert value "abc" to type "System.Int32". Error: "The input string \'abc\' was not in a correct format."', 'warn')] },
          { clear: true, add: [cmd('Measure-Seat -PerRow 10'), out('cmdlet Measure-Seat at command pipeline position 1'), out('Supply values for the following parameters:'), out('Rows: 8'), out('80', 'ok')] }
        ] }
      ],
      captions: [
        'Two versions of the same function: rows times seats per row. Left: only names in <code>param()</code>. Right: types, a default of 10, and <code>Rows</code> marked as mandatory.',
        'The number of rows comes in as text, <code>\'8\'</code>. Left: text times 10 repeats the text ten times. Right: <code>[int]</code> turns it into the number 8 first.',
        'Nobody says <code>-PerRow</code>. Left: it is empty, and 8 times nothing gives 0. Right: the default, 10, is used.',
        'Somebody passes <code>abc</code>. Left: the function runs and gives nonsense. Right: PowerShell refuses it, names the parameter, and your code does not start.',
        'Now <code>-Rows</code> is left out. Left: the function runs without it. Right: PowerShell asks for the value. You type <code>8</code>, and it goes on.'
      ],
      interval: 3000
    },

    sandbox: {
      title: 'Try it: a strict front desk',
      setup: [
        'function Measure-Raw { param($Rows, $PerRow) $Rows * $PerRow }',
        'function Measure-Seat { param([Parameter(Mandatory)][int]$Rows, [int]$PerRow = 10) $Rows * $PerRow }'
      ],
      suggest: ["Measure-Raw -Rows '8' -PerRow 10", 'Measure-Seat -Rows 8', "function Get-Hello { param([string]$Name) \"Hi $Name\" }"],
      missions: [
        { text: '<code>Measure-Raw</code> is ready: <code>param($Rows, $PerRow) $Rows * $PerRow</code>, without types. Call it with the <b>text</b> <code>\'8\'</code> for <code>-Rows</code> and <code>10</code> for <code>-PerRow</code>.', hint: "Measure-Raw -Rows '8' -PerRow 10",
          test: (e) => e.ok && /Measure-Raw/i.test(e.line) && e.out.length === 1 && e.out[0] === '8888888888' },
        { text: '<code>Measure-Seat</code> is ready too: <code>[Parameter(Mandatory)][int]$Rows</code> and <code>[int]$PerRow = 10</code>. Make the same call, with <code>\'8\'</code> as text.', hint: "Measure-Seat -Rows '8' -PerRow 10",
          test: (e) => e.ok && /Measure-Seat\b.*['"]8['"]/i.test(e.line) && e.out.length === 1 && e.out[0] === 80 },
        { text: 'Use the default: ask <code>Measure-Seat</code> for <code>5</code> rows and leave <code>-PerRow</code> out.', hint: 'Measure-Seat -Rows 5',
          test: (e) => e.ok && /^\s*Measure-Seat\s+(-\w+[\s:]+)?['"]?5['"]?\s*;?\s*$/i.test(e.line) && e.out.length === 1 && e.out[0] === 50 },
        { text: 'Pass the word <code>abc</code> to <code>-Rows</code>. Read the error: which parameter does it name?', hint: 'Measure-Seat -Rows abc',
          test: (e) => /argument transformation on parameter 'Rows'/.test(e.err || '') && /abc/i.test(e.line) && !e.out.length },
        { text: 'Call <code>Measure-Seat</code> without <code>-Rows</code>. A real console now waits for you to type a value. This sandbox shows the question and then stops with an error.', hint: 'Measure-Seat',
          test: (e) => /Supply values for the following parameters/.test(e.shown) && /\bRows:/.test(e.shown) && /mandatory/.test(e.err || '') },
        { text: 'What is in a typed parameter nobody fills in? Make <code>function Show-Box { param([string]$Label, [int]$Count) "[$Label] [$Count]" }</code>, then <code>;</code> and call <code>Show-Box</code> with nothing.', hint: 'function Show-Box { param([string]$Label, [int]$Count) "[$Label] [$Count]" }; Show-Box',
          test: (e) => e.ok && /(^|;)\s*Show-Box\s*;?\s*$/i.test(e.line) && e.out.length === 1 && e.out[0] === '[] [0]' },
        { text: 'Write <code>Get-Hello</code>. It has a <code>[string]$Name</code> with the default <code>friend</code> and says <code>Hi</code> and the name. On the same line, call it once with nothing and once with <code>Ana</code>.', hint: "function Get-Hello { param([string]$Name = 'friend') \"Hi $Name\" }; Get-Hello; Get-Hello -Name Ana",
          test: (e) => e.ok && /(^|[;}])\s*Get-Hello\s*(;|$)/i.test(e.line) && e.out.length === 2 && e.out[0] === 'Hi friend' && e.out[1] === 'Hi Ana' },
        { text: 'Challenge: write <code>Get-Repeat</code> with a mandatory <code>[string]$Word</code> and an <code>[int]$Times</code> that is 2 by default. It gives <code>$Word * $Times</code>. On the same line, call it with only the word <code>ha</code>.', hint: 'function Get-Repeat { param([Parameter(Mandatory)][string]$Word, [int]$Times = 2) $Word * $Times }; Get-Repeat -Word ha',
          test: (e) => e.ok && /\[Parameter\(\s*Mandatory(?!\s*=\s*\$false)[^)]*\)\]\s*\[string\]\s*\$Word\b/i.test(e.line) && /\[int\]\s*\$Times\s*=\s*2\b/i.test(e.line) && /;\s*Get-Repeat\s+(-\w+[\s:]+)?['"]?ha['"]?\s*;?\s*$/i.test(e.line) && e.out.length === 1 && e.out[0] === 'haha' }
      ]
    },

    code: [
      { label: 'Before: names only', lang: 'ps', src: `function Measure-Seat {
    param($Rows, $PerRow)
    $Rows * $PerRow
}

Measure-Seat -Rows '8' -PerRow 10     # 8888888888, text repeated ten times
Measure-Seat -Rows 8                  # 0, because $PerRow is empty` },
      { label: 'After: a strict param()', lang: 'ps', src: `function Measure-Seat {
    param(
        [Parameter(Mandatory)]        # ask if it is missing
        [int]$Rows,

        [int]$PerRow = 10             # used when nobody says it
    )

    $Rows * $PerRow
}

Measure-Seat -Rows '8' -PerRow 10     # 80
Measure-Seat -Rows 8                  # 80` },
      { label: 'Was it given?', lang: 'ps', src: `function Set-Discount {
    param([int]$Percent)

    # "left out" and "0" look the same in $Percent, so ask which names were used
    if ($PSBoundParameters.ContainsKey('Percent')) {
        "Discount set to $Percent"
    }
    else {
        'You did not say a discount'
    }
}

Set-Discount                          # You did not say a discount
Set-Discount -Percent 0               # Discount set to 0` },
      { label: 'On or off', lang: 'ps', src: `function Get-Hello {
    param(
        [string]$Name = 'friend',
        [switch]$Loud                 # no default needed: off unless you name it
    )

    if ($Loud) { "HI $Name" } else { "hi $Name" }
}

Get-Hello                             # hi friend
Get-Hello -Name Ana -Loud             # HI Ana` }
    ],

    tips: [
      'Give each parameter a type, unless it really should take anything. <b>Why</b> the type converts text such as <code>\'8\'</code> into a number, and refuses what cannot be converted before a single line of your code has run.',
      'Use <code>[decimal]</code> for money, not <code>[int]</code>. <b>Why</b> <code>[int]</code> rounds to a whole number without telling you, so a price of <code>2.60</code> becomes <code>3</code>.',
      'Choose between a default and <code>Mandatory</code>, not both. <b>Why</b> a mandatory parameter must be given or typed in, so the default after the <code>=</code> is not used. It only confuses whoever reads the code.',
      'For yes or no, use <code>[switch]$Loud</code>, not <code>[bool]$Loud</code>. <b>Why</b> the caller writes only <code>-Loud</code> instead of <code>-Loud $true</code>, the same way built-in commands do it (<code>-Recurse</code>).',
      'A typed parameter that nobody fills in is not <code>$null</code>: an <code>[int]</code> is <code>0</code> and a <code>[string]</code> is empty text. <b>Why</b> a test such as <code>$null -eq $Count</code> is then false, even though the caller gave nothing. Use <code>$PSBoundParameters</code> instead.'
    ],

    commands: [
      { cmd: 'Get-Command -Name Measure-Seat -Syntax', why: 'Shows your parameters the way help does. <code>PerRow</code> stands in square brackets as a whole, which means it is optional.' },
      { cmd: 'Measure-Seat -Rows 8 -PerRow 12', why: 'With names, the order does not matter, and the reader sees what each number means.' },
      { cmd: 'Measure-Seat 8 12', why: 'Calls the function without parameter names: the values are filled in from left to right. Quick at the prompt, harder to read in a script.' }
    ],

    gotcha: 'Using <code>Mandatory</code> in a script that runs at night. When you are at the console, a missing value means a question, and you answer it. A scheduled job has nobody to answer, so it can sit there waiting. Start it with <code>pwsh -NonInteractive -File .\\job.ps1</code>, and a missing value becomes an error instead of a question. Save the output of the job in a log file, or nobody will see that error.',

    quiz: [
      { q: 'A function has <code>param([int]$Count)</code> and you call it without <code>-Count</code>. What is <code>$Count</code>?',
        options: ['<code>$null</code>', '<code>0</code>', '<code>1</code>', 'PowerShell asks you for it'], answer: 1,
        why: 'The type <code>[int]</code> cannot be empty, so it becomes 0. PowerShell only asks when the parameter is marked <code>Mandatory</code>.' },
      { q: 'What happens with <code>[Parameter(Mandatory)][string]$Name = \'Ana\'</code> when you leave <code>-Name</code> out at the console?',
        options: ['<code>$Name</code> is Ana', '<code>$Name</code> is empty text', 'The function does nothing and shows no message', 'PowerShell asks for <code>Name</code>'], answer: 3,
        why: '<code>Mandatory</code> wins. You have to give a value, so the default is not used.' },
      { q: 'A function has <code>param([int]$Rows)</code>. When is <code>-Rows abc</code> refused?',
        options: ['Before the first line of the function runs', 'When the function first uses <code>$Rows</code>', 'Never, <code>$Rows</code> just becomes 0', 'After the function has finished'], answer: 0,
        why: 'PowerShell converts the values first. If that fails, you get an error that names the parameter, and the function does not start.' }
    ]
  });
})();
