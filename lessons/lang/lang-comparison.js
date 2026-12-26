/* The five names are made up from the sandbox's sample processes; the sandbox loads the same list as $names. */
(function () {
  const NAMES = ['chrome', 'Code', 'pwsh', 'Spotify', 'OneDrive'];
  // one test per step: its own True/False column, matching rows light up, the rest fade
  const step = (op, hits, caption) => ({
    title: '$names ' + op, cols: ['Name', op], hot: op,
    rows: NAMES.map((n) => ({ k: n, s: hits.includes(n) ? 'new' : 'dim', cells: { Name: n, [op]: hits.includes(n) } })),
    note: 'you get back: ' + (hits.length ? hits.join(', ') : 'nothing'), caption
  });

  PSG.lesson({
    id: 'lang-comparison',

    lead: 'PowerShell compares with short words instead of symbols: <code>-eq</code> means equal, <code>-gt</code> means greater than, <code>-like</code> matches a simple pattern with <code>*</code>, and <code>-match</code> looks for a pattern written as a regular expression.',
    why: 'In many languages you write <code>&gt;</code> for "greater than". In PowerShell <code>&gt;</code> means "write this to a file". So <code>10 &gt; 9</code> does not compare anything: it creates a file called <code>9</code>, and you see no error. And if you pick <code>-eq</code> where you needed <code>-like</code>, your filter finds nothing and you may believe there was nothing to find.',

    visual: {
      steps: [
        { title: '$names', cols: ['Name'], rows: NAMES.map((n) => ({ k: n, cells: { Name: n } })), note: '5 names',
          caption: 'Here are five program names. Each step puts one question to every name.' },
        step("-eq 'code'", ['Code'],
          '<code>-eq</code> wants the whole name to be the same. Capital letters do not matter, so <code>code</code> finds <code>Code</code>.'),
        step("-ceq 'code'", [],
          'Add a <code>c</code> for "case-sensitive" and capitals do matter. <code>Code</code> is not <code>code</code>, so nothing matches.'),
        step("-like 'c*'", ['chrome', 'Code'],
          '<code>-like</code> uses wildcards. <code>*</code> stands for any text, so <code>c*</code> means "starts with c".'),
        step("-match 'o'", ['chrome', 'Code', 'Spotify', 'OneDrive'],
          '<code>-match</code> looks <b>anywhere</b> in the name, so it needs no stars. Every name with an <code>o</code> in it lights up.'),
        step("-match '^(c|p)'", ['chrome', 'Code', 'pwsh'],
          '<code>-match</code> understands richer patterns. <code>^</code> means "at the start" and <code>|</code> means "or": names that start with c or p.')
      ],
      interval: 2800
    },

    sandbox: {
      title: 'Try it: ask yes or no, then filter a list',
      setup: ["$names = 'chrome', 'Code', 'pwsh', 'Spotify', 'OneDrive'"],
      suggest: ['$names', '10 > 9', "'chrome' -like 'c*'", "$names -eq 'pwsh'", "$names -contains 'pwsh'", 'Get-Process | Where-Object Name -like'],
      missions: [
        { text: 'Ask PowerShell if 10 is greater than 9. (If you are curious, try it with <code>&gt;</code> first and read the message.)', hint: '10 -gt 9',
          test: (e) => e.ok && !/['"]/.test(e.line) && (/\b10\s+-[ci]?gt\s+9\b/i.test(e.line) || /\b9\s+-[ci]?lt\s+10\b/i.test(e.line)) && e.out.length === 1 && e.out[0] === true },
        { text: 'Same question, but put the <code>10</code> in quotes and keep it on the left. Guess first!', hint: "'10' -gt 9",
          test: (e) => e.ok && /(['"])10\1\s+-[ci]?gt\s+['"]?9\b/i.test(e.line) && e.out.length === 1 && e.out[0] === false },
        { text: 'The variable <code>$names</code> holds the five names from the animation. Find the one that equals <code>code</code>, typed in small letters.', hint: "$names -eq 'code'",
          test: (e) => e.ok && /\$names\b/i.test(e.line) && /-[iI]?[eE][qQ]\s+(['"]?)code\1/.test(e.line) && e.out.length === 1 && e.out[0] === 'Code' },
        { text: 'Now be strict about capital letters. Look for <code>code</code> in small letters again, and get <b>nothing</b> back.', hint: "$names -ceq 'code'",
          test: (e) => e.ok && /\$names\b/i.test(e.line) && /-[cC]([eE][qQ]|[lL][iI][kK][eE])\s+(['"]?)code\2/.test(e.line) && e.out.length === 0 },
        { text: 'Use a wildcard to get every name that starts with <code>c</code>, big or small.', hint: "$names -like 'c*'",
          test: (e) => e.ok && /\$names\b/i.test(e.line) && /-[ci]?like\b/i.test(e.line) && e.out.join() === 'chrome,Code' },
        { text: 'Use one <code>-match</code> pattern to get the names that start with <code>c</code> <b>or</b> <code>p</code>.', hint: "$names -match '^(c|p)'",
          test: (e) => e.ok && /\$names\b/i.test(e.line) && /-[ci]?match\b/i.test(e.line) && e.out.join() === 'chrome,Code,pwsh' },
        { text: 'Does the text <code>app-2026.log</code> contain any digits? Test it with <code>-match</code>. In a pattern, <code>\\d+</code> means "one or more digits".', hint: "'app-2026.log' -match '\\d+'",
          test: (e) => e.ok && /(['"])app-2026\.log\1\s+-[ci]?match\b/i.test(e.line) && e.out.length === 1 && e.out[0] === true && !!e.vars.matches && String(e.vars.matches[0]) === '2026' },
        { text: 'That test also remembered <b>what</b> it found, in a variable called <code>$Matches</code>. Pull out just <code>2026</code>.', hint: '$Matches[0]',
          test: (e) => e.ok && /\$Matches\b/i.test(e.line) && e.out.length === 1 && e.out[0] === '2026' }
      ]
    },

    code: [
      { label: 'Before: symbols', lang: 'ps', src: `$count = 36

# this does not compare: it writes 36 into a file called 10,
# and the if gets nothing back, so the message is never shown
if ($count > 10) { 'That is a lot' }

# this does not compare either: a single = stores 10 in $count
if ($count = 10) { 'Exactly ten' }` },
      { label: 'After: operators', lang: 'ps', src: `$count = 36

if ($count -gt 10) { 'That is a lot' }

if ($count -eq 10) { 'Exactly ten' }

# -gt greater than       -ge greater than or equal
# -lt less than          -le less than or equal
# -eq equal              -ne not equal` },
      { label: 'Filtering files', lang: 'ps', src: `# the exact name
Get-ChildItem | Where-Object Name -eq 'app.log'

# a simple pattern: * is any text, ? is exactly one character
Get-ChildItem | Where-Object Name -like '*.log'

# a regular expression: the name starts with four digits
Get-ChildItem | Where-Object Name -match '^\\d{4}'` },
      { label: 'Using $Matches', lang: 'ps', src: `$file = 'app-2026.log'

# read $Matches inside the if, so you know this test filled it
if ($file -match '\\d+') {
    "Found the year $($Matches[0])"
}
# Found the year 2026` }
    ],

    tips: [
      'Use <code>-like</code> for simple name patterns and <code>-match</code> only when you need more. <b>Why</b> in a <code>-match</code> pattern some characters have special meanings. A dot means "any character", so <code>-match \'.log\'</code> also finds <code>catalog.txt</code>. <code>-like \'*.log\'</code> does what it looks like.',
      'Compare numbers with numbers. If the left side might be text, write <code>[int]$text -gt 9</code>. <b>Why</b> the left side sets the type. <code>\'10\' -gt 9</code> compares as text, letter by letter, and <code>1</code> comes before <code>9</code>, so the answer is <code>False</code>.',
      'Want yes or no about a list? Use <code>$names -contains \'pwsh\'</code> or <code>\'pwsh\' -in $names</code>. <b>Why</b> with a list on the left, <code>-eq</code>, <code>-like</code> and <code>-match</code> work as a filter. They hand back the matching items, not <code>True</code> or <code>False</code>.',
      'Checking for "empty"? Put <code>$null</code> on the left: <code>$null -eq $result</code>. <b>Why</b> if <code>$result</code> is a list and stands on the left, you get a filtered list back instead of an answer.'
    ],

    commands: [
      { cmd: "Get-Process | Where-Object Name -like 'c*'", why: 'Keeps the processes whose name starts with c. The same operators work inside <code>Where-Object</code>.' },
      { cmd: "Get-Service | Where-Object Status -ne 'Running'", why: '<code>-ne</code> means "not equal", so you get every service that is in any other state.' },
      { cmd: "$names -notlike 'c*'", why: 'Most text tests have a "not" version: <code>-notlike</code>, <code>-notmatch</code>, <code>-notcontains</code>. Shorter than wrapping the test in <code>-not ( )</code>.' },
      { cmd: "'Code' -ceq 'code'", why: 'Compares with capitals counted, so this is <code>False</code>. Useful when the exact spelling matters, for example in a code or an ID.' }
    ],

    gotcha: 'Trusting <code>$Matches</code> after a test that failed. <code>-match</code> only fills it when one piece of text matches. If the test is <code>False</code>, or the left side is a list, <code>$Matches</code> keeps whatever the last successful match put there. Your script then reuses an old answer and shows no error. Read it only inside <code>if ($text -match \'...\') { }</code>.',

    quiz: [
      { q: 'What does <code>if ($count &gt; 10) { \'big\' }</code> do when <code>$count</code> is 36?',
        options: ['Prints <code>big</code>', 'Writes 36 to a file called <code>10</code> and prints nothing', 'Stops with an error about <code>&gt;</code>', 'Prints <code>True</code>'], answer: 1,
        why: '<code>&gt;</code> sends output to a file. The value goes into the file, the <code>if</code> gets nothing, and nothing counts as false. Write <code>-gt</code> to compare.' },
      { q: 'Which test is <code>True</code>?',
        options: ["<code>'report.csv' -eq '*.csv'</code>", "<code>'report.csv' -like 'report'</code>", "<code>'report.csv' -ceq 'Report.csv'</code>", "<code>'report.csv' -match 'port'</code>"], answer: 3,
        why: '<code>-match</code> finds <code>port</code> inside the name. <code>-eq</code> treats <code>*</code> as an ordinary star, <code>-like</code> without a star needs the whole text, and <code>-ceq</code> cares about the capital R.' },
      { q: '<code>$names</code> holds five names. What does <code>$names -like \'c*\'</code> give you?',
        options: ['The names that start with c', '<code>True</code>, because at least one name matches', 'The number of names that match', 'An error, because <code>-like</code> needs a single text'], answer: 0,
        why: 'With a list on the left, the operator filters the list. To get the number, add <code>.Count</code>: <code>@($names -like \'c*\').Count</code>.' }
    ]
  });
})();
