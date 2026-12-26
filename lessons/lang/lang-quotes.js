/* Every command in the animation prints the same thing in the sandbox. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const PROMPT = 'PS> ';
  const SETUP = [cmd("$name = 'Ana'"), cmd('$p = Get-Process -Id $PID')];
  const lane = (label, steps) => ({ label, type: 'terminal', steps: [{ h: 290, prompt: PROMPT, add: SETUP }].concat(steps.map((add) => ({ add }))) });

  PSG.lesson({
    id: 'lang-quotes',

    lead: 'Single quotes keep text exactly as you typed it. Double quotes swap <code>$name</code> for its value. To put a property or a calculation inside double quotes, wrap it in <code>$( )</code>.',
    why: 'Pick the wrong quotes and PowerShell does not complain. It just builds the wrong text. Your log file says <code>System.Diagnostics.Process (pwsh).Name</code> instead of <code>pwsh</code>, or a price of <code>$5</code> disappears from an email, and you find out only when somebody reads it.',

    visual: {
      lanes: [
        lane("'single quotes'", [
          [cmd("'Hello $name'"), out('Hello $name')],
          [cmd("'$p.Name'"), out('$p.Name')],
          [cmd("'$($p.Name)'"), out('$($p.Name)')],
          [cmd("'$($p.WS / 1MB) MB'"), out('$($p.WS / 1MB) MB')],
          [cmd("'It''s $5'"), out("It's $5", 'ok')]
        ]),
        lane('"double quotes"', [
          [cmd('"Hello $name"'), out('Hello Ana', 'ok')],
          [cmd('"$p.Name"'), out('System.Diagnostics.Process (pwsh).Name', 'warn')],
          [cmd('"$($p.Name)"'), out('pwsh', 'ok')],
          [cmd('"$($p.WS / 1MB) MB"'), out('98 MB', 'ok')],
          [cmd('"It\'s `$5"'), out("It's $5", 'ok')]
        ])
      ],
      captions: [
        'Same start on both sides: <code>$name</code> holds some text and <code>$p</code> holds a process object.',
        'Single quotes print <code>$name</code> exactly as typed. Double quotes replace it with its value, <code>Ana</code>.',
        'The trap, on the right: only <code>$p</code> is replaced, and <code>.Name</code> is left behind as plain text.',
        'The fix: <code>$( )</code> works out <code>$p.Name</code> first, then puts the answer in the text. Single quotes still print every character.',
        'Calculations work too: <code>$( )</code> turns bytes into megabytes right inside the string. (Real numbers are rarely this neat, so you would round them.)',
        'Need a real <code>$</code> or an extra quote? In single quotes, type the quote twice. In double quotes, put a backtick before the <code>$</code>.'
      ],
      interval: 3000
    },

    sandbox: {
      title: 'Try it: which quotes?',
      setup: ["$name = 'Ana'", '$p = Get-Process -Id $PID'],
      suggest: ['$name', '$p', "'Hello $name'", '"Hello $name"', '"$($p.Name)"'],
      missions: [
        { text: 'Two variables are ready for you: <code>$name</code> is <code>Ana</code> and <code>$p</code> is the pwsh process. Print <code>Hello $name</code> exactly like that, dollar sign included.', hint: "'Hello $name'",
          test: (e) => e.ok && e.out.length === 1 && e.out[0] === 'Hello $name' },
        { text: 'Now make it print <code>Hello Ana</code>, using the variable.', hint: '"Hello $name"',
          test: (e) => e.ok && /\$(\()?\$?name\b/i.test(e.line) && !!e.vars.name && e.out.length === 1 && e.out[0] === 'Hello ' + e.vars.name },
        { text: 'Walk into the trap: put <code>$p.Name</code> inside double quotes with nothing around it, like <code>"Process: $p.Name"</code>.', hint: '"Process: $p.Name"',
          test: (e) => e.ok && e.out.length === 1 && /System\.Diagnostics\.Process \(pwsh\)\.Name/.test(e.out[0]) },
        { text: 'Fix it with <code>$( )</code> so that it prints <code>Process: pwsh</code>.', hint: '"Process: $($p.Name)"',
          test: (e) => e.ok && /"[^"]*\$\(\s*\$p\.Name/i.test(e.line) && e.out[0] === 'Process: pwsh' },
        { text: 'Do some maths inside the string. Print <code>pwsh uses 98 MB</code> using <code>$p.Name</code> and <code>$p.WS / 1MB</code>. (On a real PC, wrap the sum in <code>[math]::Round( )</code>.)', hint: '"$($p.Name) uses $($p.WS / 1MB) MB"',
          test: (e) => e.ok && /\$\([^"]*\$p\.WS/i.test(e.line) && e.out[0] === 'pwsh uses 98 MB' },
        { text: 'Print <code>It\'s done</code> using <b>single</b> quotes. Type the inner quote twice.', hint: "'It''s done'",
          test: (e) => e.ok && /^'[^"]*''[^"]*'$/.test(e.line) && e.out[0] === "It's done" },
        { text: 'Print <code>She said "hi"</code> using <b>double</b> quotes on the outside. Put a backtick before each inner quote.', hint: '"She said `"hi`""',
          test: (e) => e.ok && /^".*`".*"$/.test(e.line) && e.out[0] === 'She said "hi"' },
        { text: 'Mix both: print <code>Ana paid $5</code>, with <code>$name</code> replaced but the dollar sign of the price kept.', hint: '"$name paid `$5"',
          test: (e) => e.ok && /\$(\(\$)?name\b/i.test(e.line) && !!e.vars.name && e.out[0] === e.vars.name + ' paid $5' }
      ]
    },

    code: [
      { label: 'Prints the wrong text', lang: 'ps', src: `$p = Get-Process -Id $PID     # the PowerShell window you are in

# only $p is replaced, .Name is left as plain text
"Process: $p.Name"
# Process: System.Diagnostics.Process (pwsh).Name` },
      { label: 'Fixed with $( )', lang: 'ps', src: `$p = Get-Process -Id $PID     # the PowerShell window you are in

# PowerShell works out what is inside $( ), then adds the answer to the text
"Process: $($p.Name)"
# Process: pwsh     (powershell in Windows PowerShell 5.1)` },
      { label: 'Quotes inside quotes', lang: 'ps', src: `# a single quote inside single quotes: type it twice
'It''s done'

# a double quote or a dollar sign inside double quotes: backtick first
"She said \`"hi\`""
"Total: \`$5"

# or use the other kind of quote on the outside
"It's done"
'She said "hi"'` }
    ],

    tips: [
      'Use single quotes unless you need a value inside the text. <b>Why</b> nothing can change by surprise. A path or a price with a <code>$</code> in it stays exactly as you typed it. The one exception is a single quote inside the text, which you type twice.',
      'If there is a dot or a <code>[0]</code> after the variable, use <code>$( )</code>: <code>"$($p.Name)"</code>, <code>"$($list[0])"</code>. <b>Why</b> double quotes read only the variable name and stop there. The rest is treated as plain text.',
      'If a letter, a digit, <code>_</code>, <code>?</code> or a colon comes right after the variable, put its name in braces: <code>"${name}_log"</code>. <b>Why</b> in <code>"$name_log"</code> PowerShell looks for a variable called <code>name_log</code>, finds nothing and prints nothing. <code>"$name?"</code> has the same problem, and <code>"$name: hi"</code> is an error.',
      'Need a new line? Use <code>`n</code> inside double quotes: <code>"line 1`nline 2"</code>. <b>Why</b> the backtick codes only work in double quotes. In single quotes you would see the <code>`n</code> itself.'
    ],

    commands: [
      { cmd: '"Files: $((Get-ChildItem -File).Count)"', why: 'A whole command can go inside <code>$( )</code>, so you do not need an extra variable just to print one number.' },
      { cmd: "'{0} uses {1:N0} MB' -f $p.Name, ($p.WS / 1MB)", why: 'The <code>-f</code> operator fills in the numbered gaps, and <code>:N0</code> rounds to a whole number. Easier to read when a string needs many values.' },
      { cmd: "Get-ChildItem -Filter '*.log'", why: 'Single quotes are the safe choice for fixed text you pass to a command.' }
    ],

    gotcha: 'Writing <code>"$p.Name"</code> and expecting the name. Double quotes only replace <code>$p</code>, so you get the whole object turned into text, followed by <code>.Name</code>. There is no error, so this mistake often ends up in log files. Write <code>"$($p.Name)"</code>.',

    quiz: [
      { q: '<code>$p</code> holds the pwsh process. What does <code>"Name: $p.Name"</code> print?',
        options: ['Name: pwsh', 'Name: $p.Name', 'An error', 'Name: System.Diagnostics.Process (pwsh).Name'], answer: 3,
        why: 'Only <code>$p</code> is replaced, and a process turned into text is <code>System.Diagnostics.Process (pwsh)</code>. Then <code>.Name</code> is added as ordinary text.' },
      { q: 'You want to print exactly <code>Price: $20</code>. Which one works?',
        options: ['<code>"Price: $20"</code>', '<code>\'Price: $20\'</code>', '<code>"Price: $(20)"</code>', '<code>"Price: \'$20\'"</code>'], answer: 1,
        why: 'Single quotes leave the dollar sign alone. In double quotes <code>$20</code> is read as a variable, and it is empty. <code>$(20)</code> gives <code>20</code> without the dollar sign.' },
      { q: 'How do you print <code>don\'t</code> using single quotes on the outside?',
        options: ['<code>\'don`\'t\'</code>', '<code>\'don\\\'t\'</code>', '<code>\'don\'\'t\'</code>', '<code>\'don$(\')t\'</code>'], answer: 2,
        why: 'Inside single quotes the only special case is two single quotes in a row, which print one. The backtick and <code>$( )</code> are plain characters there, and a backslash is not an escape character in PowerShell.' }
    ]
  });
})();
