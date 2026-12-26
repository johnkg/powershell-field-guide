/* Process names and sizes are made up. $apps = three sample processes; WS / 1MB gives 98.2578125, 164.5 and 1207.3359375.
   Number output assumes English (United States) settings. Error text is shortened. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const more = (text) => ({ t: 'cmd', text, prompt: '>> ' });
  const out = (text, t) => ({ t: t || 'out', text });
  const EACH = '$apps | ForEach-Object {';

  PSG.lesson({
    id: 'lang-here-strings',

    lead: 'A here-string holds many lines of text without <code>`n</code> or escaped quotes: start with <code>@"</code> and end with <code>"@</code> on its own line. The <code>-f</code> operator puts values into text and can line them up and round them.',
    why: 'Long text built with <code>`n</code> and escaped quotes is hard to read, and one missing backtick breaks it. Reports built with plain strings come out crooked, with numbers like <code>98.2578125</code>, so nobody can compare the rows quickly.',

    visual: {
      lanes: [
        { label: 'Plain strings', type: 'terminal', steps: [
          { h: 270, title: 'pwsh', prompt: 'PS> ', add: [cmd("$name = 'Ana'"), cmd('"Hi $name,`nRoom: `"Blue`""'), out('Hi Ana,'), out('Room: "Blue"')] },
          { clear: true, add: [cmd("'Hi $name, pay $5'"), out('Hi $name, pay $5')] },
          { clear: true, add: [cmd(EACH), more('"$($_.Name) $($_.WS / 1MB)" }'), out('pwsh 98.2578125', 'warn'), out('explorer 164.5', 'warn'), out('chrome 1207.3359375', 'warn')] },
          { clear: true, add: [cmd(EACH), more('$mb = [math]::Round($_.WS / 1MB, 1)'), more('"$($_.Name) $mb" }'), out('pwsh 98.3', 'warn'), out('explorer 164.5', 'warn'), out('chrome 1207.3', 'warn')] }
        ] },
        { label: 'Here-string and -f', type: 'terminal', steps: [
          { h: 270, title: 'pwsh', prompt: 'PS> ', add: [cmd("$name = 'Ana'"), cmd('@"'), more('Hi $name,'), more('Room: "Blue"'), more('"@'), out('Hi Ana,', 'ok'), out('Room: "Blue"', 'ok')] },
          { clear: true, add: [cmd("@'"), more('Hi $name, pay $5'), more("'@"), out('Hi $name, pay $5')] },
          { clear: true, add: [cmd(EACH), more("'{0,-10}{1}' -f $_.Name, ($_.WS / 1MB) }"), out('pwsh      98.2578125'), out('explorer  164.5'), out('chrome    1207.3359375')] },
          { clear: true, add: [cmd(EACH), more("'{0,-10}{1,8:N1}' -f $_.Name, ($_.WS / 1MB) }"), out('pwsh          98.3', 'ok'), out('explorer     164.5', 'ok'), out('chrome     1,207.3', 'ok')] }
        ] }
      ],
      captions: [
        'The same two lines of text. Left: <code>`n</code> and a backtick before each inner quote. Right: a here-string, where you type the lines as they should look.',
        'Single quotes keep <code>$</code> as plain text, and <code>@\' \'@</code> does the same for many lines. Use <code>@" "@</code> only when you want values filled in.',
        'Now a small report. <code>$apps</code> holds three sample processes. Left: crooked. Right: <code>{0,-10}</code> makes the name 10 characters wide, with the text on the left.',
        'Left: rounded, but still crooked. Right: <code>{1,8:N1}</code> makes the number 8 characters wide, on the right, with one decimal. Now you see at once which one is big.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: hard to read', lang: 'ps', src: `$name = 'Ana'

$mail = "Hi $name,\`n\`nYour room is \`"Blue\`".\`nThe price is \`$5.\`n\`nBye"
$mail` },
      { label: 'After: here-string', lang: 'ps', src: `$name = 'Ana'

$mail = @"
Hi $name,

Your room is "Blue".
The price is \`$5.

Bye
"@
$mail` },
      { label: 'Closing mark in a function', lang: 'ps', src: `function Get-Mail {
    param([string]$Name)

    # the text and the closing mark start at the left edge,
    # even when the code around them is indented
    @"
Hi $Name,
See you at 9.
"@
}

Get-Mail -Name 'Ana'` },
      { label: 'A neat report with -f', lang: 'ps', src: `# {0,-20}   value 0, 20 wide, left
# {1,10:N1} value 1, 10 wide, right, one decimal
'{0,-20}{1,10}' -f 'Name', 'MB'

Get-Process | Sort-Object -Property WS -Descending | Select-Object -First 5 |
    ForEach-Object { '{0,-20}{1,10:N1}' -f $_.Name, ($_.WS / 1MB) }` }
    ],

    tips: [
      'Choose <code>@\' \'@</code> unless you need values in the text. <b>Why</b> code, JSON and prices often contain <code>$</code>. In <code>@" "@</code>, PowerShell tries to fill those in, and <code>$5</code> silently disappears. If you do need <code>@" "@</code>, write <code>`$5</code>.',
      'Put brackets around sums after <code>-f</code>: <code>\'{0} MB\' -f (10 + 5)</code>. <b>Why</b> <code>-f</code> is worked out before <code>+</code>. Without the brackets you get <code>10 MB5</code>, not <code>15 MB</code>.',
      'Need a real <code>{</code> or <code>}</code> in the text? Type it twice: <code>\'{{ {0} }}\' -f \'Ana\'</code> gives <code>{ Ana }</code>. <b>Why</b> <code>-f</code> reads a single <code>{</code> as the start of a gap to fill, so you get an error.',
      'Leave room in the width. <b>Why</b> the number after the comma is a minimum. Longer text is not cut off. It pushes the rest of that row to the right, and the columns are crooked again.',
      'Use formats like <code>N1</code> for people, not for files that another program reads. <b>Why</b> <code>-f</code> follows the language settings of the computer. The same line can print <code>1,207.3</code> on one PC and <code>1.207,3</code> on another.'
    ],

    commands: [
      { cmd: "'{0:N1} MB' -f (123456789 / 1MB)", why: 'Prints <code>117.7 MB</code> (with English settings). <code>N1</code> means one decimal and a separator for thousands.' },
      { cmd: "'report-{0:yyyy-MM-dd}.csv' -f (Get-Date)", why: 'Puts the date in a file name. Year first means the files sort in the right order.' },
      { cmd: "'server{0:D3}' -f 7", why: 'Prints <code>server007</code>. Zeros in front keep names the same length. <code>D</code> works with whole numbers only.' },
      { cmd: "'{0,-10}|{1,8:N1}|' -f 'pwsh', 98.26", why: 'The <code>|</code> marks show where each column ends, which helps while you choose the widths.' }
    ],

    gotcha: 'Lining up the closing <code>"@</code> with the rest of your code. It must be the <b>first</b> thing on its line. Even one space before it gives the error "White space is not allowed before the string terminator", and the script does not start at all. The opening <code>@"</code> has a rule too: your text starts on the <b>next</b> line, not after the mark. Some editors indent the closing mark for you, so check it after you paste or reformat.',

    quiz: [
      { q: 'A script has a here-string inside an <code>if</code> block. Where must the closing <code>"@</code> be?',
        options: ['Lined up with the <code>if</code>', 'At the very start of its own line', 'At the end of the last line of text', 'Anywhere, spaces do not matter'], answer: 1,
        why: 'Nothing may come before the closing mark on its line, not even a space or a tab. This is true however deep the code around it is indented.' },
      { q: 'What does <code>{0,-10}</code> mean in a <code>-f</code> string?',
        options: ['The first value, at least 10 wide, text on the left', 'The first value, cut to 10 characters', 'The first value minus 10', 'The first value, at least 10 wide, text on the right'], answer: 0,
        why: '<code>0</code> is the first value and <code>10</code> is the smallest width. The minus sign puts the text on the left. Without the minus it goes on the right, which is good for numbers.' },
      { q: 'What does <code>\'{0} MB\' -f 10 + 5</code> print?',
        options: ['15 MB', 'An error', '10 + 5 MB', '10 MB5'], answer: 3,
        why: '<code>-f</code> goes first and makes <code>10 MB</code>. Then <code>+ 5</code> adds the text <code>5</code> to the end. Write <code>-f (10 + 5)</code> to get <code>15 MB</code>.' }
    ]
  });
})();
