/* A "text" card in the Write-Host lane = shown on screen, not travelling down the pipeline. */
(function () {
  const hi = (at, s, type) => ({ k: 'hi', label: 'hi', type: type || 'String', at, s: s || '', props: {} });
  const result = (n, s) => ({ k: 'res', label: 'Measure', at: 2, s, props: { Count: n } });
  const measure = { k: 'm', cmd: 'Measure-Object' };
  const hostCmd = { k: 'h', cmd: "Write-Host 'hi'" };
  const outCmd = { k: 'o', cmd: "Write-Output 'hi'" };
  const w = (st, extra) => Object.assign({}, st, extra);
  const screen = (v, tone) => ({ label: 'on screen', value: v, tone: tone || '' });

  PSG.lesson({
    id: 'fn-write-host-output',

    lead: '<code>Write-Output</code> hands data to the next command. <code>Write-Host</code> shows a message to the person at the screen. They look the same in the console, but by default only one of them gives you something you can store, count or export.',
    why: 'If a function prints its answer with <code>Write-Host</code>, you can read the answer but your script cannot. The variable you saved it in is empty, the CSV has no rows, and there is no error to tell you. You only find out when a later step works with nothing.',

    visual: {
      lanes: [
        { label: 'Write-Host', type: 'pipeline', steps: [
          { stages: [w(hostCmd, { s: 'hot' }), measure], items: [hi(0)] },
          { stages: [w(hostCmd, { s: 'hot', note: 'shown on screen' }), measure], items: [hi(0, 'text', 'on screen')], meters: [screen('hi')] },
          { stages: [w(hostCmd, { note: 'shown on screen' }), w(measure, { s: 'bad', note: 'nothing arrived' })], items: [hi(0, 'text', 'on screen'), result(0, 'bad')], meters: [screen('hi + the result'), { label: 'Count', value: 0, tone: 'bad' }] },
          { stages: [w(hostCmd, { k: 'hv', cmd: "$x = Write-Host 'hi'", s: 'bad', note: 'shown on screen' })], out: 'saved in $x', items: [hi(0, 'text', 'on screen')], meters: [screen('hi'), { label: '$x', value: 'empty', tone: 'bad' }] },
          { stages: [w(hostCmd, { note: 'shown on screen' }), w(measure, { note: 'nothing arrived' })], out: 'Output', items: [hi(0, 'text', 'on screen'), result(0, 'bad')], meters: [screen('hi + the result'), { label: 'Count', value: 0, tone: 'bad' }] }
        ] },
        { label: 'Write-Output', type: 'pipeline', steps: [
          { stages: [w(outCmd, { s: 'hot' }), measure], items: [hi(0)] },
          { stages: [outCmd, w(measure, { s: 'hot' })], items: [hi(1)], meters: [screen('nothing yet')] },
          { stages: [outCmd, w(measure, { s: 'hot' })], items: [result(1, 'new')], meters: [screen('the result'), { label: 'Count', value: 1, tone: 'good' }] },
          { stages: [w(outCmd, { k: 'ov', cmd: "$x = Write-Output 'hi'", s: 'hot' })], out: 'saved in $x', items: [hi(1, 'new')], meters: [screen('nothing'), { label: '$x', value: 'hi', tone: 'good' }] },
          { stages: [{ k: 'bare', cmd: "'hi'", s: 'hot', note: 'no cmdlet needed' }, measure], out: 'Output', items: [result(1, 'new')], meters: [screen('the result'), { label: 'Count', value: 1, tone: 'good' }] }
        ] }
      ],
      captions: [
        'Both commands start with the same text, <code>hi</code>, and both are piped into <code>Measure-Object</code>, which counts what it receives.',
        '<code>Write-Host</code> shows the text on screen and passes nothing on. <code>Write-Output</code> sends the text into the pipe.',
        '<code>Measure-Object</code> reports <code>Count 0</code> after <code>Write-Host</code>, and <code>Count 1</code> after <code>Write-Output</code>.',
        'A variable works the same way: <code>$x</code> stays empty with <code>Write-Host</code>, and holds <code>hi</code> with <code>Write-Output</code>.',
        'You do not even need <code>Write-Output</code>: a plain <code>\'hi\'</code> on its own goes into the pipe too.'
      ],
      interval: 2200
    },

    code: [
      { label: 'Write-Host (answer is lost)', lang: 'ps', src: `function Get-FreeSpace {
    $gb = [math]::Round((Get-PSDrive -Name C).Free / 1GB)
    Write-Host $gb            # you see it, the script does not
}

$free = Get-FreeSpace         # $free is empty
if ($free -lt 10) {           # an empty value counts as less than 10
    Write-Warning 'Disk is nearly full!'   # false alarm, every time
}` },
      { label: 'Output (answer is usable)', lang: 'ps', src: `function Get-FreeSpace {
    $gb = [math]::Round((Get-PSDrive -Name C).Free / 1GB)
    $gb                       # same as: Write-Output $gb
}

$free = Get-FreeSpace         # $free holds the number
if ($free -lt 10) {
    Write-Warning 'Disk is nearly full!'   # only when it is true
}` },
      { label: 'Message and data', lang: 'ps', src: `function Get-FreeSpace {
    Write-Host 'Checking drive C...' -ForegroundColor Cyan   # for the person
    [math]::Round((Get-PSDrive -Name C).Free / 1GB)          # for the script
}

$free = Get-FreeSpace         # prints the message, saves only the number` }
    ],

    tips: [
      'Ask "who is this for?" A person watching: <code>Write-Host</code>. Another command: output it. <b>Why</b> by default, a pipe, a variable and a file only receive normal output, not the message on screen.',
      'Skip the cmdlet: <code>$gb</code> on its own line does the same job as <code>Write-Output $gb</code>. <b>Why</b> any value you do not save or pipe becomes output by itself, so the extra word adds nothing.',
      'Use <code>Write-Verbose</code> for "what am I doing" notes inside functions that have <code>[CmdletBinding()]</code>. <b>Why</b> the notes stay hidden until someone adds <code>-Verbose</code>, so normal runs stay quiet.',
      'Stuck with a script that uses <code>Write-Host</code>? <code>$all = .\\old.ps1 6&gt;&amp;1</code> can catch it. <b>Why</b> since PowerShell 5.0 <code>Write-Host</code> writes to the information stream (number 6), and <code>6&gt;&amp;1</code> joins that stream to normal output. Messages and real output arrive mixed together, so it is a rescue, not a plan.'
    ],

    commands: [
      { cmd: "Write-Host 'Backup finished' -ForegroundColor Green", why: 'A coloured message for the person watching. It does not get mixed into your data.' },
      { cmd: "Write-Host 'hi' | Measure-Object", why: 'Proves the point: <code>hi</code> shows on screen, but the count is 0.' },
      { cmd: "Write-Host 'hi' 6>&1 | Measure-Object", why: 'Now the count is 1, because the information stream was joined to normal output.' },
      { cmd: "Write-Host 'hi' 6> $null", why: 'Hides the message, handy when a script you did not write is too chatty.' }
    ],

    gotcha: 'Swapping every <code>Write-Host</code> for <code>Write-Output</code>. Now "Checking drive C..." is output too, so <code>$free</code> holds the message <i>and</i> the number, and your maths breaks. Output only the answer. Keep messages in <code>Write-Host</code> or <code>Write-Verbose</code>.',

    quiz: [
      { q: 'What is in <code>$x</code> after <code>$x = Write-Host \'hi\'</code>?',
        options: ['Nothing', 'The text hi', 'The number 1', 'An error message'], answer: 0,
        why: 'The text goes to the screen, not to normal output. The variable only stores output, so it stays empty.' },
      { q: 'A function ends with a line that is only <code>$total</code>. What happens to the value?',
        options: ['It is thrown away', 'It causes an error, because Write-Output is missing', 'It is shown on screen but cannot be saved', 'It becomes the function\'s output'], answer: 3,
        why: 'A value that is not saved or piped is output automatically. <code>Write-Output $total</code> would do the same thing.' },
      { q: 'You want a function to say "Working..." and also return a list you can export to CSV. What is best?',
        options: ['Write-Output for the message and the list', 'Write-Host for the message, plain output for the list', 'Write-Host for the message and the list', 'Plain output for the message, Write-Host for the list'], answer: 1,
        why: 'The message is for a person, so it goes to the host. The list is data, so it must be output. If the message is output too, it comes first, and <code>Export-Csv</code> picks its columns from the first thing it gets, so your list loses its columns.' }
    ]
  });
})();
