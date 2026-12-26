/* Fixed sample date: Saturday 14 March 2026, 15:07. 30 days earlier = Thursday 12 February 2026 (February 2026 has 28 days).
   Output is shown as an English (US) PC prints it. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const PROMPT = 'PS> ';
  const SET = cmd("$d = Get-Date -Date '2026-03-14 15:07'");
  const lane = (label, steps) => ({ label, type: 'terminal', steps: steps.map((add, n) => (n ? { add } : { h: 350, prompt: PROMPT, add })) });

  PSG.lesson({
    id: 'data-dates',

    lead: '<code>Get-Date</code> gives you a date <b>object</b>, not text. You can add days to it, compare it with another date and subtract dates. Turn it into text with <code>-Format</code> only at the very end.',
    why: 'Text only looks like a date. PowerShell compares it letter by letter, so <code>03/14/2026</code> counts as smaller than <code>11/02/2025</code>, even though it is a later day. A clean-up script that works this way can delete new files and keep the old ones.',

    visual: {
      lanes: [
        lane('Turned into text too early', [
          [SET, cmd("$t = $d.ToString('MM/dd/yyyy')"), cmd('$t'), out('03/14/2026')],
          [cmd('$t.AddDays(-30)'), out("Method invocation failed because [System.String] does not contain a method named 'AddDays'.", 'err')],
          [cmd("$t -gt '11/02/2025'"), out('False', 'warn')],
          [cmd("$t - '03/01/2026'"), out('Cannot convert value "03/14/2026" to type "System.Int32".', 'err')],
          [cmd('"log-$t.txt"'), out('log-03/14/2026.txt', 'warn')]
        ]),
        lane('Kept as a date', [
          [SET, cmd('$d'), out('Saturday, March 14, 2026 3:07:00 PM')],
          [cmd('$d.AddDays(-30)'), out('Thursday, February 12, 2026 3:07:00 PM', 'ok')],
          [cmd("$d -gt '2025-11-02'"), out('True', 'ok')],
          [cmd("($d - [datetime]'2026-03-01').Days"), out('13', 'ok')],
          [cmd("'log-{0:yyyy-MM-dd}.txt' -f $d"), out('log-2026-03-14.txt', 'ok')]
        ])
      ],
      captions: [
        'Both sides start with the same moment (shown as on a US English PC). The left turns it into text at once. The right keeps the date object.',
        'Go back 30 days. Text has no <code>AddDays</code>, so the left side fails. The date object steps back over the end of February by itself.',
        'Is it later than 2 November 2025? It is. The text version says False, because <code>0</code> comes before <code>1</code>.',
        'How many days since 1 March? Subtracting two dates gives a time span, and <code>.Days</code> is the number of whole days. Date text cannot do that.',
        'Now make a file name. This is the right time for text, and <b>you</b> choose the shape. The slashes on the left are not allowed in a Windows file name.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: comparing text', lang: 'ps', src: `# ToString returns text, so this compares letters, not dates
$cutoff = (Get-Date).AddDays(-30).ToString('MM/dd/yyyy')

Get-ChildItem -Path ./logs -File |
    Where-Object { $_.LastWriteTime.ToString('MM/dd/yyyy') -lt $cutoff }` },
      { label: 'After: comparing dates', lang: 'ps', src: `# a real date, 30 days back from now
$cutoff = (Get-Date).AddDays(-30)

Get-ChildItem -Path ./logs -File |
    Where-Object { $_.LastWriteTime -lt $cutoff }` },
      { label: 'MM, mm, HH and hh', lang: 'ps', src: `$d = Get-Date -Date '2026-03-14 15:07'

Get-Date -Date $d -Format 'yyyy-MM-dd'    # 2026-03-14   MM = month
Get-Date -Date $d -Format 'yyyy-mm-dd'    # 2026-07-14   mm = minutes, wrong!
Get-Date -Date $d -Format 'HH:mm'         # 15:07        HH = 24-hour clock
Get-Date -Date $d -Format 'hh:mm'         # 03:07        hh = 12-hour clock
Get-Date -Date $d -Format 'dddd'          # Saturday     (in your own language)` },
      { label: 'Reading a date from text', lang: 'ps', src: `# year first: no doubt which part is the month
[datetime]'2026-04-03'                    # 3 April 2026

# a cast reads month first, whatever your region settings are
[datetime]'03/04/2026'                    # 4 March 2026

# Get-Date follows your region settings
Get-Date -Date '03/04/2026'               # US: 4 March, UK: 3 April

# you know the exact shape: say so
[datetime]::ParseExact('03.04.2026', 'dd.MM.yyyy', [cultureinfo]::InvariantCulture)
                                          # 3 April 2026` }
    ],

    tips: [
      'Save the result: <code>$d = $d.AddDays(7)</code>. <b>Why</b> <code>AddDays</code> gives you a new date and leaves the old one as it was. A minus number goes back in time.',
      'Use <code>yyyy-MM-dd</code> in file names and logs. <b>Why</b> it has no slashes, and sorting by name also sorts by date, because the year comes first.',
      'Write dates in your scripts with the year first, like <code>\'2026-04-03\'</code>. <b>Why</b> <code>03/04/2026</code> is 4 March to some people and 3 April to others, and PowerShell can read it both ways too, depending on the command.',
      'After subtracting, use <code>.TotalHours</code> or <code>.TotalDays</code> for the full length. <b>Why</b> <code>.Hours</code> is only the part left over after the whole days. For 2 days and 3 hours, <code>.Hours</code> is 3, but <code>.TotalHours</code> is 51.',
      'For "a month ago", use <code>.AddMonths(-1)</code>, not <code>.AddDays(-30)</code>. <b>Why</b> months have different lengths. From 14 March 2026, 30 days back is 12 February, but one month back is 14 February.'
    ],

    commands: [
      { cmd: "Get-Date -Format 'yyyy-MM-dd_HHmm'", why: 'Makes a stamp you can put in a file name. It has no colons or slashes, which Windows does not allow there.' },
      { cmd: '(Get-Date).AddDays(-30)', why: 'The same clock time, 30 days ago. Use it as the cut-off when you look for old files.' },
      { cmd: "(New-TimeSpan -Start '2026-03-14' -End '2026-12-25').Days", why: 'Counts the days between two dates: 286 here. You do not have to know how long each month is.' },
      { cmd: 'Get-Date | Get-Member', why: 'Lists everything a date can do, such as <code>DayOfWeek</code>, <code>AddHours</code> and <code>DayOfYear</code>.' }
    ],

    gotcha: 'Mixing up <code>MM</code> and <code>mm</code>. Big <code>MM</code> is the month and small <code>mm</code> is the minutes. <code>\'yyyy-mm-dd\'</code> at 15:07 on 14 March gives <code>2026-07-14</code>. It looks like a normal date in July, so nobody notices until the files are sorted wrongly. The same goes for hours: <code>HH</code> gives 15, while <code>hh</code> gives 03 for both three at night and three in the afternoon.',

    quiz: [
      { q: 'It is 14 March 2026, 15:07. What does <code>Get-Date -Format \'yyyy-mm-dd\'</code> give?',
        options: ['<code>2026-03-14</code>', '<code>2026-14-03</code>', 'An error, because <code>mm</code> is not valid', '<code>2026-07-14</code>'], answer: 3,
        why: 'Small <code>mm</code> means minutes, and the time is 7 minutes past the hour. For the month you need big <code>MM</code>.' },
      { q: 'You run <code>$d.AddDays(-30)</code> and then print <code>$d</code>. What do you see?',
        options: ['The date 30 days earlier', 'The date you had before', 'Nothing', 'The number -30'], answer: 1,
        why: '<code>AddDays</code> returns a new date and does not change <code>$d</code>. To keep the new one, write <code>$d = $d.AddDays(-30)</code>.' },
      { q: 'Which date does <code>[datetime]\'03/04/2026\'</code> give on a PC with UK settings, where people write the day first?',
        options: ['3 April 2026', 'An error', '4 March 2026', 'It is different every time'], answer: 2,
        why: 'A cast like <code>[datetime]</code> uses fixed rules that read the month first, and it ignores your region settings. <code>Get-Date -Date \'03/04/2026\'</code> does follow them, so it would give 3 April on that PC.' }
    ]
  });
})();
