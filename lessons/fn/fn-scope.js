/* Left: the function assigns to $count and gets its own copy. Right: the value goes in with param() and comes out as output.
   Both lanes share one layout: script (top) -> function (middle, only there while it runs) -> next line (bottom). */
(function () {
  const script = (val, s) => ({ k: 'script', x: 300, y: 62, w: 400, h: 92, label: 'your script', val, s: s || '' });
  const fn = (val, s) => ({ k: 'fn', x: 300, y: 215, w: 400, h: 92, label: 'Add-One', val, s: s || '' });
  const next = (val, s) => ({ k: 'next', x: 300, y: 362, w: 400, h: 84, label: 'next line shows', val, s: s || '', shape: 'pill' });
  const step = (nodes, edges, meters) => ({ h: 420, nodes, edges: edges || [], meters: meters || [] });
  const m = (value, tone) => [{ label: '$count in the script', value, tone }];

  PSG.lesson({
    id: 'fn-scope',

    lead: 'Every time a function runs, it gets its own space for variables, called a <b>scope</b>. It can <b>read</b> the variables of whoever called it, but when it <b>assigns</b> to one, it makes a new variable of its own. That one is gone when the function ends.',
    why: 'You write <code>$count = $count + 1</code> in a function, run it ten times, and the counter in your script is still 5. There is no error. The function did count, but in its own variable, and it threw that away each time.',

    visual: {
      lanes: [
        { label: 'Assign inside', type: 'flow', steps: [
          step([script('$count = 5', 'hot')], [], m('5', '')),
          step([script('$count = 5'), fn('reads $count: 5', 'hot')], [{ from: 'script', to: 'fn', s: 'pulse' }], m('5', '')),
          step([script('$count = 5'), fn('its own $count = 6', 'hot')], [{ from: 'script', to: 'fn', s: 'dim' }], m('5', 'warn')),
          step([script('$count = 5'), next('5', 'bad')], [{ from: 'script', to: 'next', s: 'pulse' }], m('5', 'bad')),
          step([script('$count = 6'), fn('$script:count = 6', 'hot'), next('6')], [{ from: 'fn', to: 'script', s: 'pulse' }], m('6', 'warn'))
        ] },
        { label: 'Pass in, hand back', type: 'flow', steps: [
          step([script('$count = 5', 'hot')], [], m('5', '')),
          step([script('$count = 5'), fn('-Number is 5', 'hot')], [{ from: 'script', to: 'fn', s: 'pulse' }], m('5', '')),
          step([script('$count = 5'), fn('hands back 6', 'hot')], [{ from: 'fn', to: 'script', s: 'pulse' }], m('5', '')),
          step([script('$count = 6', 'ok'), next('6', 'ok')], [{ from: 'script', to: 'next', s: 'pulse' }], m('6', 'good')),
          step([script('$total = 11', 'ok'), fn('hands back 11', 'hot'), next('11', 'ok')], [{ from: 'script', to: 'fn', s: 'pulse', back: true }], [{ label: '$total in the script', value: '11', tone: 'good' }])
        ] }
      ],
      captions: [
        'Both scripts have a variable, <code>$count</code>, with the value 5. A function should add 1 to it.',
        'The function starts and gets a space of its own. Left: it reads <code>$count</code> from the script, which is allowed. Right: the script passes the value in as a parameter.',
        'Left: <code>$count = $count + 1</code> makes a <b>new</b> <code>$count</code> inside the function. Right: the function puts out <code>$Number + 1</code>.',
        'The function ends and its space is gone. Left: the 6 went with it, and the script still has 5. Right: the script saved the answer with <code>$count = Add-One -Number $count</code>.',
        'Left: with <code>$script:count</code> the function changes the script\'s variable on purpose, but only that one. Right: the same function works for any other variable: here <code>$total</code> goes from 10 to 11.'
      ],
      interval: 3200
    },

    code: [
      { label: 'Before: the change is lost', lang: 'ps', src: `$count = 5

function Add-One {
    $count = $count + 1      # reads 5 from outside, saves 6 in a new variable
}

Add-One
$count                       # 5` },
      { label: 'After: in with param, out as output', lang: 'ps', src: `$count = 5

function Add-One {
    param([int]$Number)
    $Number + 1              # hand the answer back
}

$count = Add-One -Number $count
$count                       # 6` },
      { label: 'On purpose: $script:', lang: 'ps', src: `# good for one thing that many functions share, such as a log or a counter
$script:errorCount = 0

function Write-Problem {
    param([string]$Text)
    $script:errorCount++                 # the script's variable, not a new one
    Write-Warning $Text
}

Write-Problem -Text 'Disk is slow'
Write-Problem -Text 'No network'
"Problems: $script:errorCount"           # Problems: 2` },
      { label: 'No new scope here', lang: 'ps', src: `$total = 0

if ($true) { $total += 1 }                  # if: same scope
foreach ($n in 1..3) { $total += $n }       # foreach: same scope
1..3 | ForEach-Object { $total += $_ }      # ForEach-Object: same scope

$total                                      # 13

& { $total = 99 }                           # & { } does make a new scope
$total                                      # still 13` },
      { label: 'Changing what is inside', lang: 'ps', src: `$settings = @{ Color = 'blue' }

function Set-Red {
    param([hashtable]$Options)
    $Options.Color = 'red'       # no "$Options =", so no new variable: this changes the original
}

Set-Red -Options $settings
$settings.Color                  # red` }
    ],

    tips: [
      'Give a function what it needs with <code>param()</code>, and hand the answer back as output. <b>Why</b> you can see at the call what goes in and what comes out, and the function also works in another script, where there may be no <code>$count</code>. It also keeps working when you move it into a module, where it normally cannot read your script\'s variables.',
      'Use <code>$script:name</code> when several functions must share one value, and avoid <code>$global:name</code>. <b>Why</b> a global variable stays in your window after the script ends, and any other script you run there can read it or change it. (For a function you typed at the prompt, <code>$script:</code> means the global scope too.)',
      '<code>if</code>, <code>foreach</code> and <code>ForEach-Object</code> do not make a new scope. <b>Why</b> it is good to know: a total that you add up in a loop is still there after the loop. <code>ForEach-Object -Parallel</code> (PowerShell 7 only) is different, because each block runs in a separate space and cannot change your variable this way.',
      'Load a file of functions with a dot, a space and the path: <code>. .\\tools.ps1</code>. <b>Why</b> the dot runs the file in your current scope, so its functions stay. Its variables stay too, and can overwrite yours if they have the same name.',
      'Test a script in a fresh window: <code>pwsh -NoProfile -File .\\report.ps1</code>. <b>Why</b> functions can read what is left over in your session, so a function with a forgotten parameter may work for you and fail for everybody else.'
    ],

    commands: [
      { cmd: '$count = Add-One -Number $count', why: 'Saves the answer in your own scope. This is the usual way to let a function "change" a variable.' },
      { cmd: 'Get-Variable -Name count -Scope Local', why: 'Put it inside a function to check whether it has its own <code>$count</code>. If there is only one outside, you get an error.' },
      { cmd: '. .\\tools.ps1', why: 'Runs the file in the current scope, so you can use its functions afterwards.' },
      { cmd: 'Remove-Variable -Name count', why: 'Clears an old value at the prompt, so that a function cannot quietly use it.' }
    ],

    gotcha: 'Thinking that a function can never change your data. The rule is about <code>$name = ...</code>. Changing something <b>inside</b> an object, such as <code>$Options.Color = \'red\'</code> or <code>$list.Add(\'x\')</code>, makes no new variable, so the original changes. With arrays it depends on how you write it: <code>$items += \'x\'</code> is an assignment and stays inside the function, but <code>$items[0] = \'x\'</code> usually changes the original. (Not if a typed parameter such as <code>[string[]]</code> had to convert the array: then the function works on a copy.) For a simple hashtable, work on a copy: <code>$copy = $Options.Clone()</code>.',

    quiz: [
      { q: 'A script has <code>$name = \'Ana\'</code>. A function in it runs <code>$name = \'Bo\'</code>, without any prefix. What is <code>$name</code> in the script afterwards?',
        options: ['Bo', 'Empty', 'You get an error', 'Ana'], answer: 3,
        why: 'The assignment makes a new variable inside the function. It disappears when the function ends, and the one in the script was never touched.' },
      { q: 'What does this show? <code>$sum = 0; 1..3 | ForEach-Object { $sum += $_ }; $sum</code>',
        options: ['0', '6', '3', 'Nothing'], answer: 1,
        why: '<code>ForEach-Object</code> runs its block in the current scope, so <code>$sum</code> is the same variable all the time: 1 + 2 + 3.' },
      { q: 'A function runs <code>$Options.Color = \'red\'</code>. <code>$Options</code> is a hashtable that the caller passed in. What happens to the caller\'s hashtable?',
        options: ['Nothing, the function has its own copy', 'It is emptied', 'Its <code>Color</code> is now red', 'It changes only if you write <code>$script:</code>'], answer: 2,
        why: 'Both names point to the same hashtable, and nothing is assigned to <code>$Options</code> itself. So the change shows up outside as well.' }
    ]
  });
})();
