/* Same three processes as pipe-filter-sort-select, illustrative values. WS is bytes; 5.1 shows KB and PowerShell 7 shows MB, so all three agree.
   Text lines show only their first four words so they fit on a card. */
(function () {
  const P = [
    { k: 'c', label: 'chrome', cpu: 241.9, ws: 432013312, v5: '2210 98 310220 421888', v7: '98 302.95 412.00 241.90', kb: '421888', wrong: '241.90' },
    { k: 'd', label: 'Code', cpu: 133.5, ws: 406847488, v5: '1480 71 282624 397312', v7: '71 276.00 388.00 133.50', kb: '397312', wrong: '133.50' },
    { k: 's', label: 'Spotify', cpu: 512.3, ws: 310378496, v5: '1120 54 204800 303104', v7: '54 200.00 296.00 512.30', kb: '303104', wrong: '512.30' }
  ];
  const obj = (p, at, s) => ({ k: p.k, label: p.label, type: 'Process', at, s, props: { CPU: p.cpu, WS: p.ws } });
  const sel = (p, at) => ({ k: p.k, label: p.label, type: 'Selected', at, props: { WS: p.ws } });
  const line = (p, key, at) => ({ k: p.k, label: p[key], at, s: 'text' });
  const word = (p, key, at, s) => ({ k: p.k, label: p[key], type: 'String', at, s });
  const big = P.slice(0, 2), small = P[2];
  const V5 = 'Windows PowerShell 5.1', V7 = 'PowerShell 7';
  const A = (note, hot, s) => ['Get-Process', 'Out-String -Stream', 'ForEach-Object { (-split $_)[3] }'].map((cmd, n) => ({ k: 'a' + n, cmd, note: n ? '' : note, s: n === hot ? s || 'hot' : '' }));
  const B = (note, hot) => ['Get-Process', 'Where-Object WS -gt 300MB', 'Select-Object Name, WS'].map((cmd, n) => ({ k: 'b' + n, cmd, note: n ? '' : note, s: n === hot ? 'hot' : '' }));

  PSG.lesson({
    id: 'pipe-objects-not-text',

    lead: 'PowerShell commands hand each other <b>objects</b>: things with named properties such as <code>Name</code> and <code>WS</code>. You ask for a value by name instead of cutting it out of a line of text.',
    why: 'Text has no labels. If your script takes "the 4th word on the line" and the layout changes, it quietly takes a different value and carries on with wrong numbers. A property name keeps pointing at the same thing, however the list looks on screen.',

    visual: {
      lanes: [
        { label: 'Cut the text', type: 'pipeline', steps: [
          { stages: A(V5, 0), items: P.map((p) => obj(p, 0)) },
          { stages: A(V5, 1), items: P.map((p) => line(p, 'v5', 1)) },
          { stages: A(V5, 2), items: P.map((p) => word(p, 'kb', 2)), meters: [{ label: 'taken', value: 'memory in KB', tone: 'good' }] },
          { stages: A(V7, 1), items: P.map((p) => line(p, 'v7', 1)), meters: [] },
          { stages: A(V7, 2, 'bad'), items: P.map((p) => word(p, 'wrong', 2, 'bad')), meters: [{ label: 'taken', value: 'CPU seconds', tone: 'bad' }, { label: 'errors', value: 0, tone: 'warn' }] }
        ] },
        { label: 'Ask the object', type: 'pipeline', steps: [
          { stages: B(V5, 0), items: P.map((p) => obj(p, 0)) },
          { stages: B(V5, 1), items: big.map((p) => obj(p, 1)).concat(obj(small, 1, 'drop')) },
          { stages: B(V5, 2), items: big.map((p) => sel(p, 2)).concat(obj(small, 1, 'drop')), meters: [{ label: 'taken', value: 'memory in bytes', tone: 'good' }] },
          { stages: B(V7, 1), items: big.map((p) => obj(p, 1)).concat(obj(small, 1, 'drop')), meters: [] },
          { stages: B(V7, 2), items: big.map((p) => sel(p, 2)).concat(obj(small, 1, 'drop')), meters: [{ label: 'taken', value: 'memory in bytes', tone: 'good' }] }
        ] }
      ],
      captions: [
        'Both sides want the memory each process uses. Both start in Windows PowerShell 5.1 with the same three objects (sample data).',
        'Top: <code>Out-String</code> flattens the objects into lines of text (only the first four words are shown, and the header lines are left out). Bottom: <code>Where-Object</code> compares <code>WS</code> as a real number and drops the one under 300 MB.',
        'Top: the 4th word of each line happens to be the memory column, so the cut looks right. Bottom: <code>Select-Object</code> picks <code>WS</code> by its name.',
        'Now run both in PowerShell 7. Its process list has no <code>Handles</code> column at the front, so every word in the text moves one place to the left.',
        'Top: the 4th word is now the CPU column. The numbers are wrong and there is no error. Bottom: <code>WS</code> is still <code>WS</code>.'
      ],
      interval: 2800
    },

    code: [
      { label: 'Before: cut the text', lang: 'ps', src: `# take the 4th word of every line and hope it is the memory column
# 5.1:  Handles  NPM(K)  PM(K)  WS(K)  CPU(s) ...   4th = memory
# 7:    NPM(K)   PM(M)   WS(M)  CPU(s) ...          4th = CPU
Get-Process |
    Out-String -Stream |
    ForEach-Object { (-split $_)[3] }` },
      { label: 'After: ask the object', lang: 'ps', src: `# the same line works in 5.1 and 7, because it uses the property name
Get-Process |
    Where-Object -Property WS -gt 300MB |
    Select-Object -Property Name, WS` },
      { label: 'When it really is text', lang: 'ps', src: `# ipconfig is a normal Windows program, so its output is lines of text
ipconfig | Select-String -Pattern 'IPv4'

# often there is a cmdlet that gives you objects instead (Windows)
Get-NetIPAddress -AddressFamily IPv4 |
    Select-Object -Property InterfaceAlias, IPAddress` }
    ],

    tips: [
      'Need one value? Put a dot and the property name after the object: <code>(Get-Process -Id $PID).WS</code>. <b>Why</b> you get the value itself, a number you can compare or divide, not a piece of text you have to clean up first.',
      'The table on screen is only a view. Its headings can differ from the property names: the <code>WS(M)</code> heading belongs to the property <code>WS</code>. <b>Why</b> if you use the heading as a name you get nothing. Pipe to <code>Get-Member</code> to see the real names.',
      'Before you cut up the output of a program such as <code>ipconfig</code>, look for a cmdlet that does the same job. <b>Why</b> the program gives you text, and its wording can change with the version or the language of Windows.',
      'If a program can print JSON, ask it for JSON and pipe that to <code>ConvertFrom-Json</code>. <b>Why</b> it turns the text into objects with names, so you are back to asking instead of cutting.'
    ],

    commands: [
      { cmd: 'Get-Process | Get-Member -MemberType Properties', why: 'Shows the names you can ask for, so you do not have to guess from the table headings.' },
      { cmd: 'ipconfig | Get-Member', why: 'Shows <code>System.String</code>: proof that this program gives you plain text, one string for each line.' },
      { cmd: '(Get-ChildItem -File).Count', why: 'Counts the files themselves. Counting lines of text would include headings and blank lines.' },
      { cmd: 'Get-Process | Measure-Object -Property WS -Sum', why: 'Adds up memory in one step, because <code>WS</code> is already a number.' }
    ],

    gotcha: 'Sending objects through a text program in the middle of a pipeline, such as <code>Get-Process | findstr chrome</code>. It looks fine on screen, but <code>findstr</code> only passes on lines of text. After that there is no <code>WS</code> left to sort or filter on. Use <code>Get-Process -Name chrome</code> and you keep the objects.',

    quiz: [
      { q: 'A script takes the 4th word of each <code>Get-Process</code> line. It worked in Windows PowerShell 5.1. What happens in PowerShell 7?',
        options: ['It stops with an error', 'It takes a different column and shows no error', 'It gives the same numbers', 'It takes the process name'], answer: 1,
        why: 'PowerShell 7 lists its columns differently, so the 4th word is the CPU column instead of memory. Text has no labels, so nothing can warn you.' },
      { q: 'What does <code>ipconfig</code> send down the pipeline?',
        options: ['Network adapter objects', 'JSON', 'One object with an <code>IPAddress</code> property', 'Lines of text (strings)'], answer: 3,
        why: '<code>ipconfig</code> is a separate program, not a cmdlet. PowerShell receives what it prints, one string for each line.' },
      { q: 'The heading on screen says <code>WS(M)</code>. How do you get that value from a process object?',
        options: ['<code>$p.WS</code>', '<code>$p.\'WS(M)\'</code>', '<code>$p[3]</code>', '<code>$p.Split(\' \')[3]</code>'], answer: 0,
        why: 'The heading belongs to the view. The property is called <code>WS</code> and holds bytes. Divide by <code>1MB</code> if you want megabytes.' }
    ]
  });
})();
