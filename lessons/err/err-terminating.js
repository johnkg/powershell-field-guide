/* One wide canvas, three columns: the same two-line script failing in three ways. Rows: line 1, the rest of line 1, line 2, inside try/catch. */
(function () {
  const COLS = { a: 105, b: 300, c: 495 };
  const ROWS = { l1: 50, rest: 150, l2: 250, tc: 350 };
  const LABEL = {
    a: { l1: 'Get-Content', rest: 'line 1 rest', l2: 'line 2', tc: 'try/catch' },
    b: { l1: '1200 / 0', rest: 'line 1 rest', l2: 'line 2', tc: 'try/catch' },
    c: { l1: "throw 'Stop'", rest: 'line 1 rest', l2: 'line 2', tc: 'try/catch' }
  };
  const ORDER = ['l1', 'rest', 'l2', 'tc'];
  /* cells: { a: [[s, val], ...], b: ..., c: ... }, one pair per row; rows not listed yet are grey and empty */
  const step = (cells, now) => {
    const nodes = [], edges = [];
    Object.keys(COLS).forEach((c) => ORDER.forEach((r, n) => {
      const got = (cells[c] || [])[n];
      nodes.push({ k: c + r, x: COLS[c], y: ROWS[r], w: 180, h: 70, label: LABEL[c][r], s: got ? got[0] : 'dim', val: got ? got[1] : '' });
      if (n > 0 && r !== 'tc') edges.push({ from: c + ORDER[n - 1], to: c + r, s: got && got[0] !== 'dim' ? (now === n ? 'pulse' : '') : 'dim' });
    }));
    return { h: 400, nodes, edges };
  };
  const err = ['bad', 'red error'];
  const A = [err, ['ok', 'mar.csv read'], ['bad', 'runs anyway'], ['bad', 'not caught']];
  const B = [err, ['dim', 'skipped'], ['bad', 'runs anyway'], ['ok', 'caught']];
  const C = [err, ['dim', 'skipped'], ['dim', 'never runs'], ['ok', 'caught']];
  const upTo = (n) => step({ a: A.slice(0, n), b: B.slice(0, n), c: C.slice(0, n) }, n - 1);

  PSG.lesson({
    id: 'err-terminating',

    lead: 'A red error does not always mean that something stopped. Some errors are only a message, some stop <b>one line</b>, and some stop the <b>whole script</b>. PowerShell calls them non-terminating, statement-terminating and script-terminating.',
    why: 'Think of a script that reads three sales files, adds them up and mails the total. One file is missing. By default the script prints a red line, adds up the other two and mails a total that is too low. Nobody sees the red line in a script that runs at night, but everybody uses the wrong number.',

    visual: {
      steps: [
        step({ a: [['hot', '3 files']], b: [['hot', 'dividing']], c: [['hot', 'on purpose']] }),
        upTo(1),
        upTo(2),
        upTo(3),
        upTo(4)
      ],
      captions: [
        'Three small scripts with two lines each. Line 1 will fail in all three. Left: <code>Get-Content</code> reads <code>jan.csv</code>, <code>feb.csv</code> and <code>mar.csv</code>, but <code>feb.csv</code> is missing. Middle: a division by zero. Right: <code>throw</code>, which makes an error on purpose.',
        'All three print a red error. From the color alone you cannot tell what happens next.',
        'Left: the cmdlet reports the missing file and <b>goes on</b> with <code>mar.csv</code>. This is a <b>non-terminating</b> error. Middle and right: the rest of line 1 is skipped.',
        'Left and middle: line 2 <b>still runs</b>, with missing data. The middle one is <b>statement-terminating</b>: it stopped only its own line. Right: line 2 never runs, because the error is <b>script-terminating</b>.',
        'Now put the two lines in <code>try/catch</code>. The middle and right errors land in <code>catch</code>. The left one does not, unless you add <code>-ErrorAction Stop</code>.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: wrong total', lang: 'ps', src: `# feb.csv is missing: red text, and the script carries on
$sales = Get-Content -Path .\\jan.csv, .\\feb.csv, .\\mar.csv

# runs anyway, without February
"Lines read: $($sales.Count)"` },
      { label: 'After: stop at the problem', lang: 'ps', src: `# now the missing file stops the script here
$sales = Get-Content -Path .\\jan.csv, .\\feb.csv, .\\mar.csv -ErrorAction Stop

# only runs when all three files were read
"Lines read: $($sales.Count)"` },
      { label: 'The three kinds', lang: 'ps', src: `# 1. non-terminating: the cmdlet goes on with the next file
Get-Content -Path .\\jan.csv, .\\feb.csv, .\\mar.csv
'this line runs'

# 2. statement-terminating: this line stops, the next one runs
$count = 0
$average = 1200 / $count
'this line runs too'

# 3. script-terminating: everything stops here, unless something catches it
throw 'No sales files found'
'this line never runs'` }
    ],

    tips: [
      'After a red error, ask "did the next line run?" and not "is there red text?". <b>Why</b> by default the script goes on after the first two kinds of error, so the last line can say "Done" when a step before it failed.',
      'Add <code>-ErrorAction Stop</code> to the steps that later lines depend on. <b>Why</b> it turns a non-terminating error into one that stops the script or reaches <code>catch</code>, so nothing is built on missing data.',
      'If <code>$average = 1200 / $count</code> fails, <code>$average</code> is not changed. <b>Why</b> the line stops before anything is stored. In a loop the variable still holds the number from the round before, and that looks like a correct answer.',
      'Writing your own function? Use <code>Write-Error</code> when one item is bad and the others are fine. Use <code>throw</code> when it makes no sense to go on. <b>Why</b> <code>Write-Error</code> is non-terminating, so the other items still get done. <code>throw</code> stops the callers too, unless one of them catches it.',
      'Do not guess what happens when a function you call fails inside. If the rest depends on it, put the call in <code>try/catch</code>, and add <code>-ErrorAction Stop</code> if the function has <code>[CmdletBinding()]</code>. <b>Why</b> some errors in a function with <code>[CmdletBinding()]</code> stop only the line that called it, and your script goes on. Others stop the whole script. A non-terminating error does not reach <code>catch</code> without <code>Stop</code>.'
    ],

    commands: [
      { cmd: 'Get-Content -Path .\\sales.csv -ErrorAction Stop', why: 'Stops at the missing file instead of going on with no data.' },
      { cmd: "throw 'No sales files found'", why: 'Stops the script yourself, with a message that says what is wrong.' },
      { cmd: "Write-Error -Message 'feb.csv is missing'", why: 'Reports a problem but lets the script go on, like most cmdlets do.' },
      { cmd: '$?', why: 'Shows <code>False</code> if the command just before it had an error. Look at once: the next command changes it.' }
    ],

    gotcha: 'Thinking that <code>-ErrorAction SilentlyContinue</code> can hide every error. The parameter only works on non-terminating errors. A mistyped command name or a wrong parameter name still prints red text, because PowerShell stops that line before the cmdlet even starts.',

    quiz: [
      { q: 'Line 1 is <code>$average = 1200 / 0</code>. Line 2 is <code>\'Done\'</code>. There is no <code>try</code>, and all settings are the default. What do you see?',
        options: ['A red error, then Done', 'Only the red error', 'Only Done', 'Nothing'], answer: 0,
        why: 'A division by zero is statement-terminating. It stops line 1 and nothing more, so line 2 runs.' },
      { q: '<code>Get-Content -Path a.txt, b.txt, c.txt</code> cannot find <code>b.txt</code>. What happens to <code>c.txt</code> with default settings?',
        options: ['It is skipped, because the command stopped', 'The whole script stops before it', 'It is read as usual', 'PowerShell asks you what to do'], answer: 2,
        why: 'A missing file is a non-terminating error. The cmdlet prints it and goes on with the next file.' },
      { q: 'Which line stops the whole script when nothing catches the error?',
        options: ["<code>Write-Error 'No config'</code>", '<code>Get-Item .\\nope.txt</code>', "<code>[int]'abc'</code>", "<code>throw 'No config'</code>"], answer: 3,
        why: '<code>throw</code> is script-terminating. <code>Write-Error</code> and a missing file only print a message, and the failed conversion of <code>abc</code> to a number stops just that one line.' }
    ]
  });
})();
