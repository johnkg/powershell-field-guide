/* Same function with and without validation attributes. Error wording follows PowerShell 7. Server names and files are samples. */
(function () {
  const cmd = (text, prompt) => (prompt ? { t: 'cmd', text, prompt } : { t: 'cmd', text });
  const more = (text) => cmd(text, '>> ');
  const out = (text, t) => ({ t: t || 'out', text });
  const tab = (text) => ({ t: 'key', keys: 'Tab', text });

  PSG.lesson({
    id: 'fn-validation',

    lead: 'A validation attribute is a rule you write above a parameter: only these words, only these numbers, only if this test says yes. PowerShell checks the rule before your function starts, and turns away a value that breaks it.',
    why: 'A type is not enough. <code>Prd</code> is perfectly good text, so <code>[string]</code> lets it in, and your script copies files to a server that does not exist. With <code>[ValidateSet()]</code> the typing mistake is refused at the door, and the error lists the words that are allowed.',

    visual: {
      lanes: [
        { label: 'Type only', type: 'terminal', steps: [
          { h: 320, title: 'pwsh', prompt: 'PS> ', add: [cmd('function Publish-Site {'), more('  param('), more('    [string]$Target'), more('  )'), more('  "Copying to web-$Target"'), more('}')] },
          { clear: true, add: [cmd('Publish-Site -Target Prd'), out('Copying to web-Prd', 'err')] },
          { clear: true, add: [cmd('Publish-Site -Target T'), tab('offers file names, if any')] },
          { clear: true, add: [out('# param([int]$Copies)', 'dim'), cmd('Start-Print -Copies 500'), out('Printing 500 copies', 'err')] },
          { clear: true, add: [out('# param([string]$Path)', 'dim'), cmd('Send-Report -Path nope.csv'), out('Connected to the mail server'), out("Get-Item: Cannot find path 'C:\\demo\\nope.csv' because it does not exist.", 'err')] }
        ] },
        { label: 'With validation', type: 'terminal', steps: [
          { h: 320, title: 'pwsh', prompt: 'PS> ', add: [cmd('function Publish-Site {'), more('  param('), more("    [ValidateSet('Dev', 'Test',"), more("      'Prod')]"), more('    [string]$Target'), more('  )'), more('  "Copying to web-$Target"'), more('}')] },
          { clear: true, add: [cmd('Publish-Site -Target Prd'), out('Publish-Site: Cannot validate argument on parameter \'Target\'. The argument "Prd" does not belong to the set "Dev,Test,Prod" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.', 'warn')] },
          { clear: true, add: [cmd('Publish-Site -Target T'), tab('fills in the word'), cmd('Publish-Site -Target Test'), out('Copying to web-Test', 'ok')] },
          { clear: true, add: [out('# [ValidateRange(1, 10)]', 'dim'), cmd('Start-Print -Copies 500'), out("Start-Print: Cannot validate argument on parameter 'Copies'. The 500 argument is greater than the maximum allowed range of 10. Supply an argument that is less than or equal to 10 and then try the command again.", 'warn')] },
          { clear: true, add: [out('# [ValidateScript({ Test-Path $_ },', 'dim'), out("#   ErrorMessage = 'No file {0}')]", 'dim'), cmd('Send-Report -Path nope.csv'), out("Send-Report: Cannot validate argument on parameter 'Path'. No file nope.csv", 'warn')] }
        ] }
      ],
      captions: [
        'The same function twice. Right: <code>[ValidateSet()]</code> above the parameter lists the only three words it accepts.',
        'Somebody types <code>Prd</code> instead of <code>Prod</code>. Left: the function runs with the wrong name. Right: refused before it starts, and the error shows the allowed words.',
        'Press <kbd>Tab</kbd> after the first letter. Left: PowerShell does not know the words, so it can only offer file names. Right: it fills in <code>Test</code> from the list.',
        '<code>[ValidateRange(1, 10)]</code> does the same for numbers. Left: 500 copies. Right: the number is too high, and nothing is printed.',
        '<code>[ValidateScript()]</code> runs your own test, here "does this file exist?". Left: it fails halfway. Right: it is refused at the start, with a message you wrote yourself (PowerShell 7).'
      ],
      interval: 3200
    },

    sandbox: {
      title: 'Try it: rules at the door',
      setup: [
        "function Publish-Site { param([ValidateSet('Dev', 'Test', 'Prod')][string]$Target) \"Copying to web-$Target\" }",
        'function Set-Volume { param([ValidateRange(0, 100)][int]$Level) "Volume $Level" }'
      ],
      suggest: ['Publish-Site -Target Prd', 'Set-Volume -Level 50', '[ValidateSet()]', '[ValidateRange(1, 5)]', '[ValidateScript({ Test-Path $_ })]'],
      missions: [
        { text: '<code>Publish-Site</code> is ready. Its <code>-Target</code> has <code>[ValidateSet(\'Dev\', \'Test\', \'Prod\')]</code>. Make the typing mistake: use <code>Prd</code>. Find the allowed words in the error.', hint: 'Publish-Site -Target Prd',
          test: (e) => /"Prd" does not belong to the set "Dev,Test,Prod"/i.test(e.err || '') && !e.out.length },
        { text: 'Now do it right, but in small letters: <code>prod</code>. Does the rule care about capital letters?', hint: 'Publish-Site -Target prod',
          test: (e) => e.ok && /Publish-Site/i.test(e.line) && e.out.length === 1 && e.out[0] === 'Copying to web-prod' },
        { text: '<code>Set-Volume</code> has <code>[ValidateRange(0, 100)][int]$Level</code>. Ask for a <code>-Level</code> of <code>150</code>.', hint: 'Set-Volume -Level 150',
          test: (e) => /The 150 argument is greater than the maximum allowed range of 100/.test(e.err || '') && !e.out.length },
        { text: 'Pass the word <code>loud</code> to <code>Set-Volume</code>. A different error this time: the type <code>[int]</code> says no before the range is even looked at.', hint: 'Set-Volume -Level loud',
          test: (e) => /argument transformation on parameter 'Level'/.test(e.err || '') && /loud/i.test(e.line) },
        { text: 'Write <code>Set-Star</code> with an <code>[int]$Count</code> that must be 1 to 5 and shows <code>"Stars: $Count"</code>. On the same line, call it with <code>5</code> and then with <code>6</code>.', hint: 'function Set-Star { param([ValidateRange(1, 5)][int]$Count) "Stars: $Count" }; Set-Star -Count 5; Set-Star -Count 6',
          test: (e) => /Set-Star/i.test(e.line) && e.out.length === 1 && /^Stars: 5$/i.test(e.out[0]) && /The 6 argument is greater than the maximum allowed range of 5/.test(e.err || '') },
        { text: 'Your own test: write <code>Get-Size</code> with <code>[ValidateScript({ Test-Path $_ })][string]$Path</code> and the body <code>(Get-Item $Path).Length</code>. On the same line, call it for <code>notes.txt</code> and for <code>nope.txt</code>.', hint: 'function Get-Size { param([ValidateScript({ Test-Path $_ })][string]$Path) (Get-Item $Path).Length }; Get-Size notes.txt; Get-Size nope.txt',
          test: (e) => /Get-Size/i.test(e.line) && e.out.length === 1 && e.out[0] === 640 && /validation script for the argument with value "[^"]*nope\.txt"/.test(e.err || '') },
        { text: 'A hole in the fence: write <code>Set-Speed</code> with <code>[ValidateRange(1, 5)][int]$Step = 99</code> and the body <code>"Step $Step"</code>. On the same line, call it with nothing. Is the 99 refused?', hint: 'function Set-Speed { param([ValidateRange(1, 5)][int]$Step = 99) "Step $Step" }; Set-Speed',
          test: (e) => e.ok && /ValidateRange\(\s*1\s*,\s*5\s*\)[\s\S]*[;}]\s*Set-Speed\s*;?\s*$/i.test(e.line) && e.out.length === 1 && /^Step 99$/i.test(e.out[0]) },
        { text: 'Challenge: write <code>New-Coffee</code>. <code>$Size</code> is mandatory and must be <code>Small</code> or <code>Large</code>. <code>$Cups</code> is a whole number from 1 to 5, and 1 by default. It shows <code>"$Cups $Size"</code>. On the same line, call it with only <code>-Size Large</code>.', hint: "function New-Coffee { param([Parameter(Mandatory)][ValidateSet('Small', 'Large')][string]$Size, [ValidateRange(1, 5)][int]$Cups = 1) \"$Cups $Size\" }; New-Coffee -Size Large",
          test: (e) => e.ok && /\bMandatory\b(?!\s*=\s*\$false)/i.test(e.line) && /ValidateSet\(\s*(['"]Small['"]\s*,\s*['"]Large['"]|['"]Large['"]\s*,\s*['"]Small['"])\s*\)/i.test(e.line) && /ValidateRange\(\s*1\s*,\s*5\s*\)/i.test(e.line) && /;\s*New-Coffee\s+(-\w+[\s:]+)?['"]?Large['"]?\s*;?\s*$/i.test(e.line) && e.out.length === 1 && /^1 Large$/i.test(e.out[0]) }
      ]
    },

    code: [
      { label: 'Before: check by hand', lang: 'ps', src: `function Publish-Site {
    param([string]$Target)

    if ($Target -notin 'Dev', 'Test', 'Prod') {
        throw "Target must be Dev, Test or Prod, not '$Target'"
    }

    "Copying to web-$Target"
}` },
      { label: 'After: one line above it', lang: 'ps', src: `function Publish-Site {
    param(
        [Parameter(Mandatory)]                    # must be given
        [ValidateSet('Dev', 'Test', 'Prod')]      # must be one of these, Tab offers them
        [string]$Target
    )

    "Copying to web-$Target"
}

Publish-Site -Target Prod` },
      { label: 'Common rules', lang: 'ps', src: `function Send-Report {
    param(
        [ValidateRange(1, 10)]                    # a number from 1 to 10
        [int]$Copies = 1,

        [ValidatePattern('^[A-Z]{3}-\\d+$')]       # like ABC-123 (abc-123 passes too)
        [string]$Ticket,

        [ValidateNotNullOrEmpty()]                # not empty, if you pass it
        [string]$Subject = 'Daily report'
    )

    "$Subject, $Copies copies, $Ticket"
}

Send-Report -Copies 2 -Ticket ABC-123` },
      { label: 'Your own test and message', lang: 'ps', src: `# PowerShell 7: ErrorMessage replaces the technical text. {0} is the value that was passed.
function Get-Size {
    param(
        [ValidateScript({ Test-Path -Path $_ -PathType Leaf }, ErrorMessage = 'There is no file called {0}.')]
        [string]$Path
    )
    (Get-Item -Path $Path).Length
}

# also works in Windows PowerShell 5.1: throw your own message
function Get-Size {
    param(
        [ValidateScript({ if (Test-Path -Path $_ -PathType Leaf) { $true } else { throw "There is no file called $_." } })]
        [string]$Path
    )
    (Get-Item -Path $Path).Length
}` }
    ],

    tips: [
      'Use <code>[ValidateSet()]</code> when there is a short, fixed list. <b>Why</b> you get three things for one line: wrong words are refused, the error lists the right ones, and <kbd>Tab</kbd> fills them in.',
      '<code>[ValidateSet()]</code> ignores capital letters by default, but it does not correct them. <b>Why</b> with <code>-Target prod</code> your function receives <code>prod</code>, not <code>Prod</code>. That matters if you use the word in a place where case counts, such as a path on Linux.',
      'Put <code>[Parameter(Mandatory)]</code> next to the rule when the value is really needed. <b>Why</b> when a function is called, a rule only looks at a value that is passed in. If nobody passes one, an optional <code>[string]$Target</code> is empty text and the function runs with it.',
      'Give <code>[ValidateScript()]</code> an <code>ErrorMessage</code> (PowerShell 6 and later, so not in Windows PowerShell 5.1). <b>Why</b> without it, the error shows your test as code and says it "did not return a result of True". Few users know what to do with that.',
      'The rule stays on the variable inside the function. <b>Why</b> if you later write <code>$Target = \'Local\'</code> in the same function, that is checked too and gives an error. Use a new variable for a value of your own.'
    ],

    commands: [
      { cmd: "(Get-Command -Name Publish-Site).Parameters['Target'].Attributes.ValidValues", why: 'Lists the words in the <code>[ValidateSet()]</code>, useful for a function somebody else wrote.' },
      { cmd: 'try { Publish-Site -Target Prd } catch { $_.Exception.Message }', why: 'A refused value is an error that <code>catch</code> can see, without <code>-ErrorAction Stop</code>.' },
      { cmd: "[ValidateRange(1, 10)][int]$copies = 5", why: 'Rules also work on a normal variable. A later <code>$copies = 50</code> is refused.' }
    ],

    gotcha: 'Trusting the rule to check your default. At the call, PowerShell checks only the values that somebody passes in, so <code>[ValidateRange(1, 5)][int]$Step = 99</code> happily starts with 99. The same goes for a parameter that is left out: an <code>[int]</code> is then 0, even if the range starts at 1. Pick a default that follows your own rule, or make the parameter mandatory.',

    quiz: [
      { q: 'A parameter has <code>[ValidateSet(\'Dev\', \'Test\', \'Prod\')]</code>. What happens with <code>-Target PROD</code>?',
        options: ['It is accepted, and the function receives <code>PROD</code>', 'It is refused, because the capitals are different', 'It is accepted, and changed to <code>Prod</code>', 'PowerShell asks which one you mean'], answer: 0,
        why: 'The check ignores capital letters by default, and it only checks. The value goes in the way you typed it.' },
      { q: 'What do you get from <code>function Set-Speed { param([ValidateRange(1, 5)][int]$Step = 99) $Step }</code> when you call <code>Set-Speed</code> with nothing?',
        options: ['An error, because 99 is too high', '5, the highest value allowed', '99', '0'], answer: 2,
        why: 'Rules are for values that are passed in. A default is not checked, so a bad one goes straight through.' },
      { q: 'You want a parameter that only accepts a path that exists. Which one fits best?',
        options: ['<code>[ValidateSet(\'path\')]</code>', '<code>[ValidateScript({ Test-Path -Path $_ })]</code>', '<code>[Parameter(Mandatory)]</code>', '<code>[ValidateNotNullOrEmpty()]</code>'], answer: 1,
        why: '<code>[ValidateScript()]</code> runs your own test, with the value in <code>$_</code>. The value is accepted when the test gives true. The others cannot tell whether a path exists.' }
    ]
  });
})();
