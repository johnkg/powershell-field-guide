/* The grid fills in one value per step for a non-terminating error, then the same grid for 1 / 0, then who follows the variable. */
(function () {
  const COLS = ['Value', 'Red text', 'In $Error', 'Goes on'];
  const NAMES = ['Continue', 'SilentlyContinue', 'Ignore', 'Stop'];
  const FACTS = { Continue: ['yes', 'yes', 'yes'], SilentlyContinue: ['no', 'yes', 'yes'], Ignore: ['no', 'no', 'yes'], Stop: ['yes *', 'yes', 'no'] };
  const row = (name, facts, s) => ({ k: name, s, cells: { Value: name, 'Red text': facts[0], 'In $Error': facts[1], 'Goes on': facts[2] } });
  // rows up to n are filled in; row n is the new one
  const grid = (n, note, caption) => ({
    title: 'Get-Item nope.txt -ErrorAction ...', cols: COLS, weights: { Value: 1.7 }, note, caption,
    rows: NAMES.map((name, i) => row(name, i <= n ? FACTS[name] : ['', '', ''], i === n ? (name === 'Stop' ? 'bad' : 'new') : i < n ? '' : 'dim'))
  });

  PSG.lesson({
    id: 'err-erroraction-pref',

    lead: 'You choose what an error does. <code>-ErrorAction</code> sets it for <b>one command</b>. The variable <code>$ErrorActionPreference</code> sets it for <b>everything that follows</b> in your script. Four values matter most: <code>Continue</code>, <code>SilentlyContinue</code>, <code>Ignore</code> and <code>Stop</code>.',
    why: 'The default is to print red text and go on. That is fine when you type commands yourself, but a script can go on after a failed step and do damage. The other extreme is worse: hide every error, and your script fails without telling anyone. Knowing the four values lets you stop where it matters and stay quiet only where a problem is normal.',

    visual: {
      steps: [
        grid(0, 'the default', '<code>nope.txt</code> does not exist. With <code>Continue</code>, the default, you see red text, the error is saved in the list <code>$Error</code>, and the next line runs.'),
        grid(1, 'hidden, but saved', '<code>SilentlyContinue</code> hides the red text. The error is still saved in <code>$Error</code>, so you can look at it later.'),
        grid(2, 'hidden and not saved', '<code>Ignore</code> hides the red text and does not save the error either. It is as if nothing went wrong.'),
        grid(3, '* red text only if no catch handles it', '<code>Stop</code> is the only one of the four that does not go on. The error ends the script, or lands in <code>catch</code> if you have one.'),
        { title: '$ErrorActionPreference = ...   then 1 / 0', cols: COLS, weights: { Value: 1.7 }, hot: 'In $Error', note: '* red text only if no catch handles it',
          rows: NAMES.map((name) => row(name, name === 'Ignore' ? ['no', 'yes', 'yes'] : FACTS[name], name === 'Ignore' ? 'hot' : '')),
          caption: '<code>1 / 0</code> is not a cmdlet, so it has no <code>-ErrorAction</code>. The <b>variable</b> works on it too. One difference: this kind of error is saved in <code>$Error</code> even with <code>Ignore</code>.' },
        { title: 'You set $ErrorActionPreference in a script', cols: ['Where', 'Follows it?'], weights: { Where: 2.2 }, note: 'a command with its own -ErrorAction uses that instead',
          rows: [
            { k: 'w1', s: 'new', cells: { Where: 'the lines after it', 'Follows it?': 'yes' } },
            { k: 'w2', s: 'new', cells: { Where: 'functions in the script', 'Follows it?': 'yes' } },
            { k: 'w3', s: 'bad', cells: { Where: 'functions from script modules', 'Follows it?': 'no' } },
            { k: 'w4', s: 'bad', cells: { Where: 'the script that called you', 'Follows it?': 'no' } }
          ],
          caption: 'The variable reaches the rest of your script and the functions you wrote in it. It does not reach functions from script modules, and it does not change the script that called yours.' }
      ],
      interval: 3000
    },

    sandbox: {
      title: 'Try it: choose what an error does',
      suggest: ['$Error.Clear(); Get-Item nope.txt; $Error.Count', 'Get-Item nope.txt -ErrorAction', '$ErrorActionPreference'],
      missions: [
        { text: 'There is no file <code>nope.txt</code>. On one line: empty the error list with <code>$Error.Clear()</code>, run <code>Get-Item nope.txt</code>, then show <code>$Error.Count</code>. You get red text and a 1.', hint: '$Error.Clear(); Get-Item nope.txt; $Error.Count',
          test: (e) => /Cannot find path/.test(e.shown) && e.has('Get-Item') && e.out.length === 1 && e.out[0] === 1 && e.vars.error.length === 1 },
        { text: 'Same line, but add <code>-ErrorAction SilentlyContinue</code> to <code>Get-Item</code>. The red text is gone. Is the count still 1?', hint: '$Error.Clear(); Get-Item nope.txt -ErrorAction SilentlyContinue; $Error.Count',
          test: (e) => e.ok && /SilentlyContinue/i.test(e.line) && !/ErrorActionPreference/i.test(e.line) && e.has('Get-Item') && e.out.length === 1 && e.out[0] === 1 && e.vars.error.length === 1 },
        { text: 'Now use <code>Ignore</code> instead. No red text, and this time the count is 0.', hint: '$Error.Clear(); Get-Item nope.txt -ErrorAction Ignore; $Error.Count',
          test: (e) => e.ok && /\bIgnore\b/i.test(e.line) && /nope/i.test(e.line) && e.has('Get-Item') && e.out.length === 1 && e.out[0] === 0 && e.vars.error.length === 0 },
        { text: 'Run <code>Get-Item nope.txt</code> and then <code>\'next line\'</code> on one line. Add an <code>-ErrorAction</code> so that <code>next line</code> is <b>never shown</b>.', hint: "Get-Item nope.txt -ErrorAction Stop; 'next line'",
          test: (e) => /Cannot find path/.test(e.shown) && /Get-Item[^;]*;\s*(['"])next line\1/i.test(e.line) && /\bStop\b/i.test(e.line) && !/ErrorActionPreference/i.test(e.line) && !e.out.includes('next line') },
        { text: 'A good use: ask <code>Get-Process</code> for <code>chrome</code> and <code>nope</code> in one command, and show only the ones it finds, with no red text.', hint: 'Get-Process -Name chrome, nope -ErrorAction SilentlyContinue',
          test: (e) => e.ok && e.has('Get-Process') && /\bchrome\b/i.test(e.line) && /\bnope\b/i.test(e.line) && !/ErrorActionPreference/i.test(e.line) && e.out.length === 3 && e.out.every((r) => { const o = r && r.__fmt ? r.o : r; return o && o.Name === 'chrome'; }) },
        { text: '<code>1 / 0</code> has no <code>-ErrorAction</code>. Set the variable <code>$ErrorActionPreference</code> to <code>\'SilentlyContinue\'</code>, then run <code>1 / 0; \'next line\'</code>, all on one line. No red text this time.', hint: "$ErrorActionPreference = 'SilentlyContinue'; 1 / 0; 'next line'",
          test: (e) => e.ok && /\b1\s*\/\s*0\b/.test(e.line) && !/\btry\b/i.test(e.line) && /^SilentlyContinue$/i.test(String(e.vars.erroractionpreference)) && e.out.length === 1 && e.out[0] === 'next line' },
        { text: 'Now every error in this session is hidden, and that is dangerous. Set the variable back to its default, then run <code>1 / 0</code> again on the same line. The red text is back.', hint: "$ErrorActionPreference = 'Continue'; 1 / 0",
          test: (e) => /divide by zero/i.test(e.shown) && /\$ErrorActionPreference\s*=/i.test(e.line) && /^Continue$/i.test(String(e.vars.erroractionpreference)) },
        { text: 'Challenge: write a function <code>Get-Quiet</code> that sets the variable to <code>SilentlyContinue</code>, runs <code>Get-Item nope.txt</code> and returns <code>\'quiet\'</code>. Call it, then show <code>$ErrorActionPreference</code>. Outside the function it is still <code>Continue</code>.', hint: "function Get-Quiet { $ErrorActionPreference = 'SilentlyContinue'; Get-Item nope.txt; 'quiet' }; Get-Quiet; $ErrorActionPreference",
          test: (e) => e.ok && /Get-Item[^;}]*nope/i.test(e.line) && /\{[^}]*\$ErrorActionPreference\s*=/i.test(e.line) && e.out.length === 2 && e.out[0] === 'quiet' && /^Continue$/i.test(String(e.out[1])) && /^Continue$/i.test(String(e.vars.erroractionpreference)) }
      ]
    },

    code: [
      { label: 'Before: hide everything', lang: 'ps', src: `$ErrorActionPreference = 'SilentlyContinue'

# the file is missing, but nobody is told
$config = Get-Content -Path .\\settings.json | ConvertFrom-Json

# runs anyway, with an empty server name
"Connecting to $($config.server)"` },
      { label: 'After: stop by default', lang: 'ps', src: `$ErrorActionPreference = 'Stop'

# a missing settings file now ends the script here
$config = Get-Content -Path .\\settings.json | ConvertFrom-Json

"Connecting to $($config.server)"

# it is fine if this file is not there, so be quiet for this one command
Remove-Item -Path .\\old.log -ErrorAction Ignore` },
      { label: 'Quiet, but check', lang: 'ps', src: `# no red text, but you still find out
$service = Get-Service -Name Spooler -ErrorAction SilentlyContinue

if ($service) {
    "Spooler is $($service.Status)"
}
else {
    'This computer has no Spooler service'
}` }
    ],

    tips: [
      'Start your scripts with <code>$ErrorActionPreference = \'Stop\'</code> and make exceptions with <code>-ErrorAction</code>. <b>Why</b> a step you forgot to think about then stops the script, instead of failing while the script goes on.',
      'Use <code>SilentlyContinue</code> or <code>Ignore</code> only where the problem is normal, such as a file that may not exist. <b>Why</b> hiding an error does not fix it. Hidden everywhere, a wrong path or a missing permission looks the same as success.',
      'Not sure which quiet value to take? Take <code>SilentlyContinue</code>. <b>Why</b> the error is still in <code>$Error[0]</code> when you need to know what happened. With <code>Ignore</code>, a cmdlet error like "file not found" leaves no trace.',
      'Set <code>$ErrorActionPreference</code> inside a script or function, not at the prompt. <b>Why</b> in a script the change ends when the script ends. At the prompt it stays until you close the window, and you wonder later why you see no errors.',
      'There are two more values. <code>Inquire</code> asks you after each error if you want to go on, and <code>Break</code> (PowerShell 7) opens the debugger. <b>Why</b> both wait for a person, so do not use them in a script that runs at night.'
    ],

    commands: [
      { cmd: 'Get-Process -Name chrome, nope -ErrorAction SilentlyContinue', why: 'Shows the ones that exist, without red text for the ones that do not.' },
      { cmd: "$ErrorActionPreference = 'Stop'", why: 'Makes most errors stop your script, unless a command has its own <code>-ErrorAction</code> or a <code>catch</code> handles it. Not covered: functions from script modules, and programs like <code>git</code>. For programs, check <code>$LASTEXITCODE</code>.' },
      { cmd: 'Get-Item -Path .\\*.log, .\\nope.txt -ErrorAction SilentlyContinue -ErrorVariable problems', why: 'Hides the red text but keeps the errors of this one command in <code>$problems</code>, so you can count them or write them to a log.' },
      { cmd: '$ErrorActionPreference', why: 'Shows the current setting. Check it when you expected red text and saw nothing.' }
    ],

    gotcha: 'Setting <code>$ErrorActionPreference = \'Stop\'</code> in a script and trusting it for every command. Functions from script modules do not see a variable you set in your script, so they can still print an error and go on. Add <code>-ErrorAction Stop</code> to those calls: the parameter does reach them.',

    quiz: [
      { q: 'You want no red text, but you want to read the error afterwards in <code>$Error[0]</code>. Which value do you use?',
        options: ['<code>Ignore</code>', '<code>Continue</code>', '<code>Stop</code>', '<code>SilentlyContinue</code>'], answer: 3,
        why: '<code>SilentlyContinue</code> hides the text and still saves the error. <code>Ignore</code> does not save it, and <code>Continue</code> shows it.' },
      { q: 'A script starts with <code>$ErrorActionPreference = \'Stop\'</code>. Then it runs <code>Remove-Item .\\old.log -ErrorAction Ignore</code>, and the file does not exist. What happens?',
        options: ['The script stops', 'The script goes on and shows nothing', 'The script goes on and shows red text', 'PowerShell asks what to do'], answer: 1,
        why: 'The parameter wins over the variable for that one command. A missing file is a non-terminating error, so <code>Ignore</code> works on it.' },
      { q: 'You type <code>Get-Itme .\\a.txt -ErrorAction SilentlyContinue</code>, with a typing mistake in the command name. What do you see?',
        options: ['Nothing, the error is hidden', 'The file a.txt', 'A red error: the name is not recognized', 'PowerShell corrects the name and runs Get-Item'], answer: 2,
        why: 'The parameter only works on non-terminating errors. An unknown command name is statement-terminating, and there is no cmdlet to read the parameter.' }
    ]
  });
})();
