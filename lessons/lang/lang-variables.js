/* The animation's $age = '15' story is the same one the sandbox missions walk through. */
(function () {
  const COLS = ['Variable', 'Value', 'Type'];
  // strings stay strings here on purpose: the table lines text up on the left and numbers on the right
  const row = (name, value, type, s) => ({ k: name, s: s || '', cells: { Variable: name, Value: value, Type: type } });
  const next = (v, t, s) => row('$next', v, t, s);
  const twice = (v, t, s) => row('$twice', v, t, s);

  PSG.lesson({
    id: 'lang-variables',

    lead: 'A variable is a name with a <code>$</code> in front that remembers a value. Every value also has a <b>type</b>, such as text (<code>String</code>) or whole number (<code>Int32</code>), and the type decides what <code>+</code> does.',
    why: 'The text <code>15</code> and the number <code>15</code> look the same on screen, but they do not act the same. Add 1 to the text and you get <code>151</code>, not 16. PowerShell shows no error, so the wrong answer can end up in a report or a bill before anybody notices.',

    visual: {
      lanes: [
        { label: 'Left as text', type: 'table', steps: [
          { title: "$age = '15'", cols: COLS, weights: { Variable: 0.9, Value: 0.75 }, rows: [row('$age', '15', 'String')], note: 'quotes make it text' },
          { title: '$age', hot: 'Type', rows: [row('$age', '15', 'String')], note: 'still text' },
          { title: '$next = $age + 1', hot: 'Value', rows: [row('$age', '15', 'String'), next('151', 'String', 'bad')], note: 'glued together' },
          { title: '$twice = $age * 2', rows: [row('$age', '15', 'String'), next('151', 'String'), twice('1515', 'String', 'bad')], note: 'repeated, not doubled' },
          { title: "$age = 'ten'", rows: [row('$age', 'ten', 'String', 'bad'), next('151', 'String'), twice('1515', 'String')], note: 'accepted without a word' }
        ] },
        { label: 'Turned into a number', type: 'table', steps: [
          { title: "$age = '15'", cols: COLS, weights: { Variable: 0.9, Value: 0.75 }, rows: [row('$age', '15', 'String')], note: 'quotes make it text' },
          { title: '[int]$age = $age', hot: 'Type', rows: [row('$age', 15, 'Int32', 'new')], note: 'now a whole number' },
          { title: '$next = $age + 1', hot: 'Value', rows: [row('$age', 15, 'Int32'), next(16, 'Int32', 'new')], note: 'real maths' },
          { title: '$twice = $age * 2', rows: [row('$age', 15, 'Int32'), next(16, 'Int32'), twice(30, 'Int32', 'new')], note: 'real maths' },
          { title: "$age = 'ten'", rows: [row('$age', 15, 'Int32', 'hot'), next(16, 'Int32'), twice(30, 'Int32')], note: 'error: cannot convert "ten"' }
        ] }
      ],
      captions: [
        'Both sides store <code>\'15\'</code>. It looks like a number, but the quotes make it text, and the <b>Type</b> column says <code>String</code>.',
        'Right: <code>[int]</code> in front of the name turns the text into a whole number. The type flips to <code>Int32</code>.',
        'How old next year? With text on the left, <code>+</code> glues: <code>151</code>. With a number on the left, it adds: <code>16</code>.',
        'It is the same with <code>*</code>. Text is repeated, and a number is multiplied.',
        'Now store a word. The text variable takes it. The <code>[int]</code> variable refuses with an error and keeps its old value.'
      ],
      interval: 2800
    },

    sandbox: {
      title: 'Try it: store it, check it, change its type',
      setup: ["$age = '15'"],
      suggest: ['$age', '$age.GetType().Name', '$age + 1', '[int]$age', '$procs', "[bool]'false'"],
      missions: [
        { text: 'Run <code>Get-Process</code> and keep the result in a variable called <code>$procs</code>. Nothing is printed, and that is fine.', hint: '$procs = Get-Process',
          test: (e) => e.ok && /^\s*\$procs\s*=/i.test(e.line) && e.has('Get-Process') && Array.isArray(e.vars.procs) && e.vars.procs.length === 12 },
        { text: 'How many processes did you catch? Find out from <code>$procs</code>, without running <code>Get-Process</code> again.', hint: '$procs.Count',
          test: (e) => e.ok && /\$procs\b(?!\s*=)/i.test(e.line) && !e.has('Get-Process') && e.out.length === 1 && (e.out[0] === 12 || (e.has('Measure-Object') && e.out[0].Count === 12)) },
        { text: 'A variable called <code>$age</code> is ready for you. On screen it is <code>15</code>. Find out which type it really is.', hint: '$age.GetType().Name',
          test: (e) => e.ok && /\$age\b/i.test(e.line) && ((/\.GetType\(\)/i.test(e.line) && e.out.length === 1 && /^(System\.)?(String|Int32|Int64)$/.test((e.out[0] && e.out[0].Name) || e.out[0])) || (e.has('Get-Member') && e.out.length > 0) || (/-is\s+\[string\]/i.test(e.line) && e.out[0] === true)) },
        { text: 'Walk into the trap. Work out the age next year by putting <code>$age</code> first and adding 1. Guess the answer before you press Enter.', hint: '$age + 1',
          test: (e) => e.ok && /\$age\s*\+(?!\+)\s*\S/i.test(e.line) && e.out.length === 1 && e.out[0] === '151' },
        { text: 'Now get the right answer, <code>16</code>, still using <code>$age</code>.', hint: '[int]$age + 1',
          test: (e) => e.ok && /\$age\b/i.test(e.line) && !/\+\+/.test(e.line) && /\+/.test(e.line) && e.out.length === 1 && e.out[0] === 16 },
        { text: 'Fix it for good. Give <code>$age</code> a type, so that it holds 15 as a whole number and stays a number from now on.', hint: '[int]$age = $age',
          test: (e) => e.ok && /^\s*\[(int|int32|long|int64)\]\s*\$age\s*=/i.test(e.line) && e.vars.age === 15 },
        { text: 'Test the lock: try to store the word <code>ten</code> in <code>$age</code>. You want to see an error here.', hint: "$age = 'ten'",
          test: (e) => !e.ok && /^\s*(\[int\]\s*)?\$age\s*=\s*['"]ten['"]\s*$/i.test(e.line) && /convert value/i.test(e.err || '') && typeof e.vars.age === 'number' },
        { text: 'Last one, with a surprise. Turn <code>2.5</code> into a whole number. Do you get 2 or 3? Try <code>3.5</code> as well.', hint: '[int]2.5',
          test: (e) => e.ok && /\[(int|int32|long|int64)\]/i.test(e.line) && /\b2\.5\b/.test(e.line) && e.out.length === 1 && e.out[0] === 2 }
      ]
    },

    code: [
      { label: 'Before: text maths', lang: 'ps', src: `$age = Read-Host -Prompt 'How old are you?'    # you type 15

# Read-Host gives you text, so + glues the 1 on the end
"Next year you will be $($age + 1)"
# Next year you will be 151` },
      { label: 'After: a real number', lang: 'ps', src: `# [int] turns the answer into a whole number, or gives an error
[int]$age = Read-Host -Prompt 'How old are you?'    # you type 15

"Next year you will be $($age + 1)"
# Next year you will be 16` },
      { label: 'The left side decides', lang: 'ps', src: `'5' + 5         # 55     text on the left: glue
5 + '5'         # 10     number on the left: add
[int]'5' + 5    # 10     the text was turned into a number first
5 + 'abc'       # error: "abc" cannot become a number` },
      { label: 'Checking types', lang: 'ps', src: `$name = 'Ana'
$name.GetType().Name          # String

$count = 5
$count.GetType().Name         # Int32    (a whole number)

$price = 1.5
$price.GetType().Name         # Double   (a number with a decimal point)

$big = 3000000000             # too big for Int32, which stops at 2147483647
$big.GetType().Name           # Int64    (also called long)` }
    ],

    tips: [
      'Not sure what you have? Ask with <code>$x.GetType().Name</code>. <b>Why</b> text and numbers often look the same on screen, so your eyes cannot tell you. If <code>$x</code> is <code>$null</code> you get an error instead, and that is a clue too.',
      'Put the type in front of the <b>name</b> to make it stick: <code>[int]$count = 5</code>. <b>Why</b> later values are converted as well, so <code>$count = \'12\'</code> stores the number 12, and a word gives an error right where the mistake is. With <code>$count = [int]\'5\'</code> only that one value is converted.',
      'Watch out for halves: <code>[int]2.5</code> is 2, but <code>[int]3.5</code> is 4. <b>Why</b> PowerShell rounds to the nearest whole number, and an exact half goes to the nearest <b>even</b> one. To cut the decimals off a positive number, use <code>[math]::Floor(2.7)</code>, which gives 2.',
      'Do not use <code>[bool]</code> to read the word "false": <code>[bool]\'false\'</code> is <code>True</code>. <b>Why</b> any text that is not empty counts as true. Compare the word instead: <code>$answer -eq \'true\'</code>.',
      'Put <code>Set-StrictMode -Version Latest</code> at the top of a script you are writing. <b>Why</b> by default a misspelt name like <code>$totl</code> is just empty, and the script carries on with nothing in it. Strict mode shows an error that names the variable.'
    ],

    commands: [
      { cmd: '$age.GetType().Name', why: 'Shows the type of the value in the variable, so you know if <code>+</code> will add or glue.' },
      { cmd: "'42' -as [int]", why: 'Tries to convert, and gives you <code>$null</code> instead of an error if it cannot. Handy for checking what somebody typed. Careful: empty text becomes 0.' },
      { cmd: 'Get-Variable', why: 'Lists the variables in your session with their values. Useful when you forgot what you called something. (Real PowerShell only: the sandbox on this site does not have it.)' },
      { cmd: 'Set-StrictMode -Version Latest', why: 'Makes PowerShell complain when you use a variable that was never set, so a typo cannot hide.' }
    ],

    gotcha: 'Forgetting where the number came from. <code>Read-Host</code> gives you text by default, and every column from <code>Import-Csv</code> is text too, even if it is full of digits. So <code>$row.Price + 1</code> glues, and a sort puts <code>100</code> before <code>9</code>. Convert first: <code>[int]$row.Quantity</code>, or <code>[decimal]$row.Price</code> for money.',

    quiz: [
      { q: 'What does <code>\'10\' + 5</code> give you?',
        options: ['<code>15</code>', 'An error', '<code>105</code>', '<code>10 5</code>'], answer: 2,
        why: 'The left side is text, so PowerShell turns the 5 into text and glues them together. <code>5 + \'10\'</code> would give 15, because then a number is on the left.' },
      { q: 'You run <code>[int]$n = 5</code> and later <code>$n = \'12\'</code>. What is in <code>$n</code> now?',
        options: ['The number 12', 'The text <code>12</code>', 'Still 5', 'Nothing, because the types do not match'], answer: 0,
        why: 'The <code>[int]</code> stays with the variable, so the text <code>\'12\'</code> is converted to a number on the way in. Only text that cannot become a number, like <code>\'abc\'</code>, gives an error.' },
      { q: 'You stored a value in <code>$total</code>, but typed <code>$totl</code> by mistake. What happens by default?',
        options: ['PowerShell suggests <code>$total</code>', 'The script stops with an error', 'It uses the value of <code>$total</code>', 'It reads as empty (<code>$null</code>), with no error'], answer: 3,
        why: 'A variable that was never set reads as <code>$null</code>. <code>Set-StrictMode -Version Latest</code> turns this into an error, so you see the typo straight away.' }
    ]
  });
})();
