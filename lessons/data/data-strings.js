/* '1.2.3' -split '.' matches all 5 characters, which leaves 6 empty strings; joined with | that is 5 bars. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const PROMPT = 'PS> ';
  const SETUP = [cmd("$line = '  Ana,Ben,Cara  '"), cmd('$line = $line.Trim()'), cmd('$line'), out('Ana,Ben,Cara', 'ok')];
  const lane = (label, steps) => ({ label, type: 'terminal', steps: [{ h: 395, prompt: PROMPT, add: SETUP }].concat(steps.map((add) => ({ add }))) });
  const names = [out('Ana'), out('Ben'), out('Cara')];

  PSG.lesson({
    id: 'data-strings',

    lead: '<code>-split</code> cuts text into a list of pieces. <code>-join</code> glues a list back into one text. <code>.Trim()</code> cuts spaces off both ends. With these three you can tidy most messy text.',
    why: '<code>-split</code> does not read your separator as plain text. It reads it as a <b>pattern</b> (a regular expression), where a dot means "any character". Split <code>1.2.3</code> on <code>\'.\'</code> and you get nothing but blanks. There is no error, so the empty values travel on into your script.',

    visual: {
      lanes: [
        lane('-split (reads a pattern)', [
          [cmd("$line -split ','"), ...names],
          [cmd("($line -split ',') -join ' | '"), out('Ana | Ben | Cara', 'ok')],
          [cmd("$ver = '1.2.3'"), cmd("($ver -split '.') -join '|'"), out('|||||', 'warn')],
          [cmd("($ver -split '\\.') -join '|'"), out('1|2|3', 'ok')],
          [cmd("$row = 'Ana   Ben'"), cmd("($row -split ' +') -join '|'"), out('Ana|Ben', 'ok')]
        ]),
        lane('.Split() (plain characters)', [
          [cmd("$line.Split(',')"), ...names],
          [cmd("$line.Split(',') -join ' | '"), out('Ana | Ben | Cara', 'ok')],
          [cmd("$ver = '1.2.3'"), cmd("$ver.Split('.') -join '|'"), out('1|2|3', 'ok')],
          [cmd("$ver.Split('.')[0]"), out('1', 'ok')],
          [cmd("$row = 'Ana   Ben'"), cmd("$row.Split(' ') -join '|'"), out('Ana|||Ben', 'warn')]
        ])
      ],
      captions: [
        '<code>.Trim()</code> cuts the spaces off both ends. It returns a <b>new</b> text, so we save it back into <code>$line</code>.',
        'Split on the comma: one text becomes a list of three. Both ways give the same result here.',
        '<code>-join</code> does the opposite. It glues the pieces together with any separator you like.',
        'The trap, on the left: in a pattern, a dot means "any character". Every character counts as a separator, so only blanks are left between them.',
        'The fix: put a backslash before the dot, <code>\'\\.\'</code>. On the right, <code>.Split()</code> needed no fix, and <code>[0]</code> picks the first piece.',
        'Patterns can help too. <code>\' +\'</code> means "one or more spaces", so three spaces count as one gap. <code>.Split(\' \')</code> cuts at each space and leaves blanks.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: only blanks', lang: 'ps', src: `$file = 'backup.2026.zip'

# the dot means "any character", so every character is cut away
$parts = $file -split '.'
$parts[1]
# (blank)` },
      { label: 'After: split on a real dot', lang: 'ps', src: `$file = 'backup.2026.zip'

# \\. means a real dot
$parts = $file -split '\\.'
$parts[1]
# 2026

# or let PowerShell add the backslashes for you
$separator = '.'
$file -split [regex]::Escape($separator)` },
      { label: 'Tidy a messy list', lang: 'ps', src: `$text = ' Ana, Ben ,  Cara '

# cut at the commas, trim each piece, then glue them back together
$names = $text -split ',' | ForEach-Object { $_.Trim() }
$names -join ';'
# Ana;Ben;Cara` },
      { label: 'Handy string methods', lang: 'ps', src: `$name = 'Report-March.txt'

$name.ToUpper()                    # REPORT-MARCH.TXT
$name.Replace('March', 'April')    # Report-April.txt
$name.StartsWith('Report')         # True
$name.Length                       # 16
$name                              # Report-March.txt   (not changed)` }
    ],

    tips: [
      'Put a backslash before a dot, a <code>|</code>, a <code>*</code>, a <code>+</code> or a <code>$</code> when you use <code>-split</code>: <code>\'a|b\' -split \'\\|\'</code>. <b>Why</b> these characters are special in patterns, so without the backslash you get wrong cuts or an error.',
      'Always keep the result: <code>$line = $line.Trim()</code>. <b>Why</b> a text value cannot be changed in place. <code>$line.Trim()</code> alone prints a tidy copy and leaves <code>$line</code> as messy as before.',
      'Limit the number of pieces with a second number: <code>\'key=a=b\' -split \'=\', 2</code> gives <code>key</code> and <code>a=b</code>. <b>Why</b> without the limit, a value that contains the separator is cut as well.',
      'Start with <code>-split</code> and nothing before it, <code>-split $text</code>, to cut at any amount of spaces, tabs or new lines. <b>Why</b> it handles uneven gaps, so you do not get blank pieces between the words.',
      'For more than one character, prefer <code>-split</code> over <code>.Split()</code>. <b>Why</b> <code>\'a--b\'.Split(\'--\')</code> cuts at the whole <code>--</code> in PowerShell 7, but at each single <code>-</code> in Windows PowerShell 5.1. <code>-split \'--\'</code> does the same in both.'
    ],

    commands: [
      { cmd: "$env:PATH -split ';'", why: 'Shows the folders Windows searches for programs, one per line instead of one endless line. (Linux and macOS use <code>:</code> as the separator.)' },
      { cmd: "(Get-Process -Name pwsh).Id -join ', '", why: 'Turns a list of numbers into one neat line for a message or a log.' },
      { cmd: "'report.txt' -replace '\\.txt$'", why: 'Removes a whole ending and gives <code>report</code>. In a pattern, <code>$</code> means "at the end".' },
      { cmd: "'hello' | Get-Member -MemberType Method", why: 'Lists what you can do with a text value, so you do not have to remember every method name.' }
    ],

    gotcha: 'Using <code>.Trim()</code> to remove a word. The characters you give it are a <b>set</b>, not a word. <code>\'report.txt\'.TrimEnd(\'.txt\')</code> keeps removing any dot, <code>t</code> or <code>x</code> from the end, so it eats the last letter of the name too and gives <code>repor</code>. Use <code>-replace \'\\.txt$\'</code> instead.',

    quiz: [
      { q: 'What does <code>\'10|20|30\' -split \'\\|\'</code> give you?',
        options: ['Three pieces: 10, 20 and 30', 'One piece, because nothing matched', 'Every single character as its own piece', 'An error about the backslash'], answer: 0,
        why: '<code>\\|</code> means a real bar character. Without the backslash, <code>|</code> means "or" in a pattern, so <code>\'|\'</code> would match between all the characters and cut the text in the wrong places.' },
      { q: 'You run <code>$name = \'  Ana  \'</code> and then <code>$name.Trim()</code> on its own line. What is in <code>$name</code> now?',
        options: ['<code>Ana</code>, with no spaces', '<code>Ana</code> with spaces only at the end', 'Still <code>Ana</code> with spaces on both sides', 'Nothing, it was emptied'], answer: 2,
        why: '<code>.Trim()</code> returns a new text and does not touch the old one. The tidy copy was printed on the screen and then lost. Save it with <code>$name = $name.Trim()</code>.' },
      { q: 'You have <code>$list = \'a\', \'b\', \'c\'</code> and want the text <code>a-b-c</code>. Which one works?',
        options: ['<code>$list -split \'-\'</code>', '<code>$list -join \'-\'</code>', '<code>$list.Trim(\'-\')</code>', '<code>-join $list \'-\'</code>'], answer: 1,
        why: 'The list goes on the left and the separator on the right. <code>-split</code> does the opposite job. With nothing on its left, <code>-join $list</code> glues with no separator at all.' }
    ]
  });
})();
