/* Left lane: the long form, which also works in 5.1. Right lane: the PowerShell 7 operator for the same decision. */
(function () {
  const POS = {
    test: { x: 300, y: 55, w: 440, h: 74 }, yes: { x: 155, y: 195, w: 280, h: 74 }, no: { x: 450, y: 195, w: 280, h: 74 },
    one: { x: 300, y: 120, w: 560, h: 84 }, res: { x: 300, y: 335, w: 360, h: 74, shape: 'pill' }
  };
  const node = (k, label, val, s) => Object.assign({ k, label, val, s }, POS[k]);
  // hit = which branch of the long form runs: 'yes' or 'no'
  const long = (test, yes, no, res, hit, noVal) => ({
    h: 390,
    nodes: [node('test', test[0], test[1], 'hot'), node('yes', yes, hit === 'yes' ? 'runs' : 'skipped', hit === 'yes' ? 'ok' : 'dim'),
      node('no', no, hit === 'no' ? noVal || 'runs' : 'skipped', hit === 'no' ? 'ok' : 'dim'), node('res', res[0], res[1], 'ok')],
    edges: ['yes', 'no'].flatMap((b) => [{ from: 'test', to: b, s: b === hit ? 'pulse' : 'dim' }, { from: b, to: 'res', s: b === hit ? '' : 'dim' }]),
    meters: []
  });
  const short = (line, val, res) => ({
    h: 390, nodes: [node('one', line, val, 'hot'), node('res', res[0], res[1], 'ok')], edges: [{ from: 'one', to: 'res', s: 'pulse' }], meters: []
  });
  const box = (k, y, label, val, s, w) => ({ k, x: 300, y, w: w || 400, h: 74, label, val, s });

  const ternary = (e) => /\?(?![?.[])[^:]*:/.test(e.line.replace(/\?\?=?/g, ''));
  const one = (e, v) => e.ok && e.out.length === 1 && e.out[0] === v;

  PSG.lesson({
    id: 'lang-ps7-operators',

    lead: 'PowerShell 7 has short ways to write small decisions: <code>a ? b : c</code> picks one of two values, <code>??</code> gives a default for <code>$null</code>, <code>?.</code> skips a call on <code>$null</code>, and <code>&amp;&amp;</code> and <code>||</code> run the next command only after success or failure.',
    why: 'You will meet these in other people\'s scripts, and they save many lines. But they do not exist in Windows PowerShell 5.1. If a script file has just one of them, 5.1 refuses the <b>whole file</b>: not even the first line runs. So you need to know what they do, and where you can use them.',

    visual: {
      lanes: [
        { label: 'The long way', type: 'flow', steps: [
          long(['if ($mb -gt 100)', 'True'], "$size = 'big'", "$size = 'small'", ['$size', 'big'], 'yes'),
          long(['if ($null -eq $name)', 'True'], "$who = 'guest'", '$who = $name', ['$who', 'guest'], 'yes'),
          long(['if ($null -eq $count)', 'False'], '$n = 10', '$n = $count', ['$n', '0'], 'no'),
          long(['if ($null -ne $text)', 'False'], '$t = $text.Trim()', '$t = $null', ['$t', '$null, no error'], 'no'),
          long(['Get-Item a.txt; if ($?)', 'failed: False'], "'Found it'", 'no else part', ['on screen', 'only the error'], 'no', 'nothing to do'),
          { h: 390, nodes: [box('host', 55, 'powershell.exe (5.1)', 'reads the file', ''), box('read', 195, 'if / else', 'understood', 'ok'), box('end', 335, 'script', 'runs', 'ok')],
            edges: [{ from: 'host', to: 'read' }, { from: 'read', to: 'end', s: 'pulse' }], meters: [{ label: 'works in 5.1', value: 'yes', tone: 'good' }] }
        ] },
        { label: 'PowerShell 7', type: 'flow', steps: [
          short("$mb -gt 100 ? 'big' : 'small'", 'True: take the first', ['$size', 'big']),
          short("$name ?? 'guest'", '$null: take the default', ['$who', 'guest']),
          short('$count ?? 10', '0 is not $null: keep it', ['$n', '0']),
          short('${text}?.Trim()', '$null: skip the call', ['$t', '$null, no error']),
          short("Get-Item a.txt && 'Found it'", 'failed: stop here', ['on screen', 'only the error']),
          { h: 390, nodes: [box('host', 55, 'powershell.exe (5.1)', 'reads the file', ''), box('read', 195, '?:  ??  ?.  &&  ||', 'parse error', 'bad'), box('end', 335, 'script', 'never starts', 'bad')],
            edges: [{ from: 'host', to: 'read', s: 'bad' }, { from: 'read', to: 'end', s: 'dim' }], meters: [{ label: 'works in 5.1', value: 'no', tone: 'bad' }] }
        ] }
      ],
      captions: [
        '<b>Ternary</b> <code>? :</code> Here <code>$mb</code> is 250. The question comes first, then the value for "yes", then the value for "no". An <code>if/else</code> block becomes one line.',
        '<b>Default</b> <code>??</code> Here <code>$name</code> is <code>$null</code>. <code>??</code> means "if this is <code>$null</code>, use that instead".',
        'Now <code>$count</code> is <code>0</code>. <code>??</code> only looks for <code>$null</code>, so <code>0</code> stays. Empty text <code>\'\'</code> would stay as well.',
        '<b>Safe call</b> <code>?.</code> Here <code>$text</code> is <code>$null</code>, and a plain <code>$text.Trim()</code> would be an error. <code>?.</code> skips the call and gives <code>$null</code>. The braces in <code>${text}</code> are needed.',
        '<b>Chain</b> <code>&amp;&amp;</code> The file does not exist, so <code>Get-Item</code> fails and the second part does not run. With <code>||</code> it is the other way round: run only after a failure.',
        'The same work, saved in a script file and started in Windows PowerShell 5.1. Left: it runs. Right: 5.1 does not know these signs, so it stops before the first line.'
      ],
      interval: 3200
    },

    sandbox: {
      title: 'Try it: small decisions on one line',
      setup: ['$user = $null', '$stock = @{ pens = 0 }'],
      suggest: ["(Get-Service -Name Fax).Status -eq 'Running'", '$stock', "$city ?? 'unknown'", '${user}?.ToUpper()', 'Test-Path nope.txt', "Get-Item notes.txt && 'Found it'"],
      missions: [
        { text: 'Is the service <code>Fax</code> running? Show <code>up</code> or <code>down</code> with <code>? :</code>. Start from <code>(Get-Service -Name Fax).Status -eq \'Running\'</code>.', hint: "(Get-Service -Name Fax).Status -eq 'Running' ? 'up' : 'down'",
          test: (e) => one(e, 'down') && /\bFax\b|\$\w+\.Status/i.test(e.line) && ternary(e) },
        { text: 'Does <code>notes.txt</code> exist? Show <code>found</code> or <code>missing</code> with <code>Test-Path</code> and <code>? :</code>. The command needs something around it, or it takes the <code>?</code> as a parameter value.', hint: "(Test-Path notes.txt) ? 'found' : 'missing'",
          test: (e) => one(e, 'found') && /Test-Path\b[^)]*notes\.txt/i.test(e.line) && ternary(e) },
        { text: '<code>$city</code> has no value. Show it with <code>??</code>, so that you see <code>unknown</code> instead of nothing.', hint: "$city ?? 'unknown'",
          test: (e) => one(e, 'unknown') && /\$city\s*\?\?(?!=)/i.test(e.line) },
        { text: 'The hashtable <code>$stock</code> has <code>pens</code>, but no <code>glue</code>. Show <code>$stock.pens</code> and then <code>$stock.glue</code>, both with <code>?? 5</code>. Guess first: which one becomes 5?', hint: '$stock.pens ?? 5; $stock.glue ?? 5',
          test: (e) => e.ok && e.out.length === 2 && e.out[0] === 0 && e.out[1] === 5 && (e.line.match(/\?\?(?!=)/g) || []).length === 2 },
        { text: '<code>??=</code> stores a value only if the variable is <code>$null</code>. Do it to <code>$town</code> twice, first with <code>\'Cebu\'</code>, then with <code>\'Manila\'</code>, and show <code>$town</code>.', hint: "$town ??= 'Cebu'; $town ??= 'Manila'; $town",
          test: (e) => one(e, 'Cebu') && e.vars.town === 'Cebu' && /\$town\s*\?\?=\s*['"]Manila['"]/i.test(e.line) },
        { text: '<code>$user</code> is <code>$null</code>, so <code>$user.ToUpper()</code> is an error. Use <code>?.</code> to skip the call, and <code>??</code> to show <code>nobody</code>. Do not forget the braces.', hint: "${user}?.ToUpper() ?? 'nobody'",
          test: (e) => one(e, 'nobody') && /(\$\{user\}|\(\s*\$user\s*\))\?\.ToUpper\(\)/i.test(e.line) && /\?\?(?!=)/.test(e.line) },
        { text: 'A trap: run <code>Test-Path nope.txt &amp;&amp; \'Found it\'</code>. That file does not exist. What do you see, and why?', hint: "Test-Path nope.txt && 'Found it'",
          test: (e) => e.ok && e.has('Test-Path') && /&&/.test(e.line) && e.out.length === 2 && e.out[0] === false && e.out[1] === 'Found it' },
        { text: 'Challenge: use <code>Get-Item nope.txt</code> and <code>||</code> to show the text <code>Missing</code>, and <b>no</b> red error. Which parameter hides the error?', hint: "Get-Item nope.txt -ErrorAction SilentlyContinue || 'Missing'",
          test: (e) => one(e, 'Missing') && e.has('Get-Item') && /\|\|/.test(e.line) && e.shown.trim() === 'Missing' }
      ]
    },

    code: [
      { label: 'Before: if / else', lang: 'ps', src: `if ($file.Length -gt 100MB) { $size = 'big' } else { $size = 'small' }

if ($null -eq $config.Port) { $port = 8080 } else { $port = $config.Port }

$clean = $null
if ($null -ne $text) { $clean = $text.Trim() }

git pull
if ($LASTEXITCODE -eq 0) { npm install }` },
      { label: 'After: PowerShell 7', lang: 'ps', src: `$size = $file.Length -gt 100MB ? 'big' : 'small'

$port = $config.Port ?? 8080

$clean = \${text}?.Trim()      # mind the braces

git pull && npm install` },
      { label: '&& is about success', lang: 'ps', src: `# Test-Path answers False, but the command itself worked,
# so this shows False and then: Found it
Test-Path ./nope.txt && 'Found it'

# to react to True or False, use if or ? :
if (Test-Path ./nope.txt) { 'Found it' }
(Test-Path ./nope.txt) ? 'Found it' : 'Not here'` },
      { label: 'Must it run in 5.1?', lang: 'ps', src: `# then stay with the forms both versions know
$port = 8080
if ($null -ne $config.Port) { $port = $config.Port }

$size = if ($file.Length -gt 100MB) { 'big' } else { 'small' }

git pull
if ($LASTEXITCODE -eq 0) { npm install }` }
    ],

    tips: [
      'Put a command in parentheses before <code>?</code> or <code>??</code>: <code>(Test-Path $file) ? \'yes\' : \'no\'</code>. <b>Why</b> without them, PowerShell hands the <code>?</code> to the command as one more value, and that usually gives an error.',
      'Keep a ternary short, and do not put one inside another. <b>Why</b> two sets of <code>? :</code> on one line are hard to read, and a mistake is easy to miss. Use <code>if/else</code> there.',
      '<code>??</code> tests only for <code>$null</code>. <b>Why</b> it matters: <code>0</code>, <code>$false</code> and <code>\'\'</code> are kept. That is good for a setting of <code>0</code>, but an empty text will not get your default. A <code>[string]</code> parameter that was left out holds <code>\'\'</code>, not <code>$null</code>.',
      'Use <code>??=</code> to fill in a missing setting: <code>$config.Port ??= 8080</code>. <b>Why</b> you write the name once, and a value that is already there does not change. This works if <code>$config</code> is a hashtable. On an object from <code>ConvertFrom-Json</code>, a property that does not exist yet gives an error.',
      'Use <code>?.</code> only where <code>$null</code> is really fine. <b>Why</b> it hides the problem: you get <code>$null</code> and no message, and something may fail much later. Note the version too: <code>?.</code> and <code>?[]</code> were still experimental in 7.0 and became a normal part in 7.1.'
    ],

    commands: [
      { cmd: '$PSVersionTable.PSVersion', why: 'Shows which version you are in, so you know if you can use these. You need 7.0 or newer, and 7.1 for <code>?.</code>.' },
      { cmd: '$env:EDITOR ?? \'notepad\'', why: 'Uses the environment variable if it is set, and a default if it is not.' },
      { cmd: 'git pull && npm install', why: 'Installs only if the pull worked. For programs, exit code 0 counts as success and other numbers count as failure.' },
      { cmd: "Get-Item -Path ./config.json -ErrorAction SilentlyContinue || 'No config'", why: 'Runs the part after <code>||</code> when the first command fails. The parameter keeps the red text away. Do not use <code>-ErrorAction Stop</code> here: that error ends the whole line, so the part after <code>||</code> does not run.' }
    ],

    gotcha: 'Writing <code>$text?.Trim()</code> without braces. A <code>?</code> is allowed <b>inside</b> a variable name, so PowerShell reads a variable called <code>$text?</code>. That one is empty, so a method gives an error and a property gives nothing, even when <code>$text</code> has a value. Write <code>${text}?.Trim()</code>.',

    quiz: [
      { q: '<code>$retries = 0</code>. What does <code>$retries ?? 3</code> give you?',
        options: ['<code>3</code>, because 0 counts as empty', '<code>$null</code>', '<code>0</code>, because it is not <code>$null</code>', '<code>True</code>'], answer: 2,
        why: '<code>??</code> looks for <code>$null</code> and nothing else. <code>0</code>, <code>$false</code> and empty text are real values, so they stay.' },
      { q: 'The folder does not exist. What does <code>Test-Path ./out &amp;&amp; \'Ready\'</code> show?',
        options: ['<code>False</code>, then <code>Ready</code>', 'Only <code>False</code>', 'Only <code>Ready</code>', 'Nothing'], answer: 0,
        why: '<code>&amp;&amp;</code> asks "did the command work?", not "did it say True?". <code>Test-Path</code> worked and answered <code>False</code>, so the next part runs.' },
      { q: 'Line 20 of a script uses <code>??</code>. You run the script file in Windows PowerShell 5.1. What happens?',
        options: ['Lines 1 to 19 run, then you see an error', 'It works, but <code>??</code> is skipped', 'It starts PowerShell 7 by itself', 'You see a parse error, and no line runs'], answer: 3,
        why: 'PowerShell reads the whole file before it runs anything. 5.1 cannot understand line 20, so it does not start the script at all.' }
    ]
  });
})();
