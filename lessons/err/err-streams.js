/* One command writes to six streams. Each scene changes only the redirection; the boxes on the right show where each number ends up.
   "Backup" is a sample function that writes one message to each stream. */
(function () {
  const NAMES = { 1: '1 Output', 2: '2 Error', 3: '3 Warning', 4: '4 Verbose', 5: '5 Debug', 6: '6 Write-Host' };
  const Y = (n) => 48 + 68 * n;
  const TARGET = { screen: ['Screen', 150], save: ['', 286], none: ['', 422] };
  /* route = { 1: 'screen', 4: '' (switched off), 2: 1 (joins stream 1) }, save/none = label of the second and third box */
  const scene = (line, route, save, none) => {
    const to = (k) => Object.keys(route).filter((n) => route[n] === k || (route[n] === 1 && route[1] === k)).join(' ');
    const box = (k, label, s) => ({ k, x: 505, y: TARGET[k][1], w: 170, h: 76, label, val: to(k) || 'nothing', s: to(k) ? s : 'dim' });
    return {
      h: 490,
      nodes: [{ k: 'line', x: 300, y: 32, w: 560, h: 50, label: line, s: 'hot', shape: 'pill' }, { k: 'cmd', x: 66, y: Y(3.5), w: 112, h: 76, label: 'Backup' }]
        .concat([1, 2, 3, 4, 5, 6].map((n) => ({ k: 's' + n, x: 270, y: Y(n), w: 180, h: 40, label: NAMES[n], s: route[n] === '' ? 'dim' : route[n] === 'screen' ? '' : 'ok' })))
        .concat([box('screen', 'Screen', '')], save ? [box('save', save, 'ok')] : [], none ? [box('none', none, 'bad')] : []),
      edges: [1, 2, 3, 4, 5, 6].flatMap((n) => [{ from: 'cmd', to: 's' + n, s: route[n] === '' ? 'dim' : '' }]
        .concat(route[n] === '' ? [] : [{ from: 's' + n, to: route[n] === 1 ? 's1' : route[n], s: route[n] === 'none' ? 'bad' : route[n] === 'screen' ? '' : 'pulse' }])),
      meters: [{ label: 'errors in $Error', value: 1 }]
    };
  };
  const NORMAL = { 1: 'screen', 2: 'screen', 3: 'screen', 4: '', 5: '', 6: 'screen' };
  const go = (change) => Object.assign({}, NORMAL, change);

  const LOCKED = /c\.txt is locked/, FULL = /Disk is almost full/, DRIVE = /Writing to drive D/, DONE = /Backup done/;
  const isErr = (x) => !!(x && x.Exception && LOCKED.test(x.Exception.Message));
  const texts = (e) => e.out.map(String);

  PSG.lesson({
    id: 'err-streams',

    lead: 'A command does not have one output, it has <b>six numbered streams</b>: normal output, errors, warnings, verbose notes, debug notes and information. Most of them end up on your screen, so they look like one. With a number and <code>&gt;</code> you choose where each one goes.',
    why: 'A script that runs at night shows its red text to nobody. And with <code>&gt; log.txt</code> alone, the errors are <b>not</b> in the file, because <code>&gt;</code> saves only stream 1. If you know the numbers, you can keep the data clean, save the errors, and hide only what you want to hide.',

    visual: {
      steps: [
        scene('Backup', NORMAL),
        scene('Backup > out.txt', go({ 1: 'save' }), 'out.txt'),
        scene('Backup 2> errors.txt', go({ 2: 'save' }), 'errors.txt'),
        scene('Backup 2> $null', go({ 2: 'none' }), '', '$null'),
        scene('$x = Backup 2>&1', go({ 1: 'save', 2: 1 }), '$x'),
        scene('Backup -Verbose *> all.txt', { 1: 'save', 2: 'save', 3: 'save', 4: 'save', 5: '', 6: 'save' }, 'all.txt')
      ],
      captions: [
        'No redirection. The sample function <code>Backup</code> writes to all six streams, but you see four. Verbose (4) and Debug (5) are switched off by default. You turn them on with <code>-Verbose</code> and <code>-Debug</code>. (In 5.1, <code>-Debug</code> also stops and asks after each note.)',
        '<code>&gt;</code> without a number means stream 1, the normal output. Only that goes into the file. Errors and warnings are still on the screen, and <b>not</b> in the file. <code>$x = Backup</code> works the same way.',
        'With a number you choose the stream: <code>2&gt;</code> puts the errors in their own file. The normal output stays on the screen.',
        '<code>$null</code> is the bin: <code>2&gt; $null</code> hides the errors. They still happened, and PowerShell still keeps them in the list <code>$Error</code>.',
        '<code>2&gt;&amp;1</code> means "send stream 2 into stream 1". Now errors and data travel together, so <code>$x</code> gets both. Warnings stay on the screen.',
        '<code>*&gt;</code> takes all the streams at once, and the screen stays empty. The verbose notes are in the file only because of <code>-Verbose</code>. The debug notes are still switched off, so they are not in it.'
      ],
      interval: 3400
    },

    sandbox: {
      title: 'Try it: send each stream somewhere',
      setup: ["function Start-Backup { [CmdletBinding()] param() 'a.txt copied'; 'b.txt copied'; Write-Error 'c.txt is locked'; Write-Warning 'Disk is almost full'; Write-Verbose 'Writing to drive D'; Write-Host 'Backup done' }"],
      suggest: ['Start-Backup', 'Start-Backup -Verbose', '2> $null', '2>&1', 'Get-Content errors.txt', "Where-Object { $_.GetType().Name -eq 'ErrorRecord' }"],
      missions: [
        { text: '<code>Start-Backup</code> is ready. It writes 2 lines of normal output, an error, a warning, a hidden verbose note and a <code>Write-Host</code> message. On one line: save it in <code>$x</code>, then show <code>$x.Count</code>. Guess the number first.', hint: '$x = Start-Backup; $x.Count',
          test: (e) => Array.isArray(e.vars.x) && e.vars.x.length === 2 && e.vars.x.every((v) => typeof v === 'string') && e.out.length === 1 && e.out[0] === 2 },
        { text: 'Run <code>Start-Backup</code> and hide <b>only</b> the error with a redirection to <code>$null</code>. The warning must still be there.', hint: 'Start-Backup 2> $null',
          test: (e) => e.ok && e.has('Start-Backup') && /\b2>/.test(e.line) && e.out.length === 2 && !LOCKED.test(e.shown) && FULL.test(e.shown) && DONE.test(e.shown) },
        { text: 'Is the hidden error really gone? On one line: <code>$Error.Clear()</code>, then the same command as before, then <code>$Error.Count</code>.', hint: '$Error.Clear(); Start-Backup 2> $null; $Error.Count',
          test: (e) => e.ok && /\b2>/.test(e.line) && !LOCKED.test(e.shown) && e.out[e.out.length - 1] === 1 && e.vars.error.length === 1 },
        { text: 'Save the error in a file called <code>errors.txt</code>. On the same line, read that file with <code>Get-Content</code>.', hint: 'Start-Backup 2> errors.txt; Get-Content errors.txt',
          test: (e) => e.ok && e.has('Get-Content') && /errors\.txt/i.test(e.line) && texts(e).some((t) => LOCKED.test(t)) && !texts(e).some((t) => FULL.test(t) || DONE.test(t)) },
        { text: 'Put the errors <b>into</b> the normal output with <code>2&gt;&amp;1</code>. Save that in <code>$all</code>, then show <code>$all.Count</code>. It was 2 before.', hint: '$all = Start-Backup 2>&1; $all.Count',
          test: (e) => e.ok && Array.isArray(e.vars.all) && e.vars.all.length === 3 && e.vars.all.filter(isErr).length === 1 && e.out.length === 1 && e.out[0] === 3 },
        { text: 'The verbose note is stream 4. Get it into <code>notes.log</code>, and read that file on the same line. Verbose notes that are switched off are not written, so you need one more thing.', hint: 'Start-Backup -Verbose 4> notes.log; Get-Content notes.log',
          test: (e) => e.has('Get-Content') && /notes\.log/i.test(e.line) && texts(e).filter((t) => DRIVE.test(t)).length === 1 && !texts(e).some((t) => LOCKED.test(t) || FULL.test(t) || DONE.test(t)) },
        { text: 'Challenge: a night job. Send <b>everything</b> to <code>all.txt</code>, the verbose note too, so that <code>Start-Backup</code> shows nothing on the screen. Then read the file. It has 6 lines.', hint: 'Start-Backup -Verbose *> all.txt; Get-Content all.txt',
          test: (e) => e.ok && e.has('Get-Content') && /all\.txt/i.test(e.line) && e.out.length === 6 && [LOCKED, FULL, DRIVE, DONE].every((r) => texts(e).some((t) => r.test(t))) && e.shown.split('\n').filter((l) => l.trim()).length === 6 },
        { text: 'Challenge: get <b>only the errors</b> out of <code>Start-Backup</code>. Join stream 2 to the normal output, then use <code>Where-Object</code> to keep the objects whose type name, <code>$_.GetType().Name</code>, is <code>ErrorRecord</code>.', hint: "Start-Backup 2>&1 | Where-Object { $_.GetType().Name -eq 'ErrorRecord' }",
          test: (e) => e.ok && e.has('Where-Object') && e.out.length === 1 && isErr(e.out[0]) }
      ]
    },

    code: [
      { label: 'Before: errors are lost', lang: 'ps', src: `# saves the normal output only.
# At night nobody sees the errors, and they are not in the file
./backup.ps1 > ./backup.log` },
      { label: 'After: errors are saved', lang: 'ps', src: `# data and errors in two files
./backup.ps1 > ./backup.log 2> ./errors.log

# or everything in one file. -Verbose works if the script has [CmdletBinding()]
./backup.ps1 -Verbose *> ./backup.log` },
      { label: 'Split them again', lang: 'ps', src: `# catch both, then sort them by type
$all = Get-Item -Path ./notes.txt, ./nope.txt 2>&1

$problems = $all | Where-Object { $_ -is [System.Management.Automation.ErrorRecord] }
$files    = $all | Where-Object { $_ -isnot [System.Management.Automation.ErrorRecord] }

"$(@($files).Count) found, $(@($problems).Count) failed"` },
      { label: 'All the signs', lang: 'ps', src: `./job.ps1  >  out.txt        # stream 1 to a file (same as 1>)
./job.ps1  >> out.txt        # add to the end of the file
./job.ps1 2>  errors.txt     # stream 2 to a file
./job.ps1 3>  $null          # hide the warnings
./job.ps1 6>  $null          # hide Write-Host messages (5.0 and later)
./job.ps1 2>&1               # join stream 2 to stream 1
./job.ps1 *>  all.txt        # every stream to one file

# this does not exist in PowerShell: you can only join a stream to stream 1
# ./job.ps1 1>&2` }
    ],

    tips: [
      'For a scheduled script, use <code>*&gt; job.log</code>, or at least add <code>2&gt; errors.log</code>. <b>Why</b> a plain <code>&gt;</code> leaves the errors out. In the morning you see a short file and no reason. An error that ends the whole script, such as <code>throw</code>, can still miss the file. Catch it with <code>try</code> and <code>catch</code> around the call, and write it to the log there.',
      '<code>&gt;</code> saves what you would see on the screen, not the objects. <b>Why</b> a table from <code>Get-Process</code> is cut to the width of the window and cannot be read back as data. For data use <code>Export-Csv</code>, and keep <code>&gt;</code> for logs.',
      '<code>&gt;</code> replaces the file without asking, <code>&gt;&gt;</code> adds to it. <b>Why</b> with <code>&gt;</code>, each run of your script throws the old log away.',
      'Do not use <code>2&gt; $null</code> on a whole script just to make it look tidy. <b>Why</b> it hides the errors you did not expect too. If you know which command may fail, put <code>-ErrorAction SilentlyContinue</code> on that one command.',
      'Programs such as <code>git</code> have only streams 1 and 2, and some use 2 for normal messages. <b>Why</b> text on stream 2 does not prove that something failed, so check <code>$LASTEXITCODE</code>. Before PowerShell 7.2, and in 5.1, <code>git fetch 2&gt;&amp;1</code> can even stop your script if <code>$ErrorActionPreference</code> is <code>Stop</code>.'
    ],

    commands: [
      { cmd: './backup.ps1 *> ./backup.log', why: 'Saves every stream in one file. The progress bar and questions such as "Are you sure?" do not go into it.' },
      { cmd: 'Get-ChildItem -Path C:\\ -Recurse 2> ./denied.txt', why: 'The list stays readable, and the "access denied" errors wait in a file.' },
      { cmd: '$all = ./backup.ps1 2>&1', why: 'Puts data and errors in one variable, in case you want to check both. The errors stay error objects, they do not become plain text.' },
      { cmd: './backup.ps1 | Tee-Object -FilePath ./backup.log', why: 'Shows the normal output <b>and</b> saves it. With <code>&gt;</code> you see nothing of it until you open the file.' },
      { cmd: '"Größe" > ./size.txt', why: 'Shows the version difference: PowerShell 7 writes UTF-8, but 5.1 writes UTF-16. Another program may show strange characters if it expects UTF-8. In 5.1, use <code>Out-File -Encoding utf8</code>.' }
    ],

    gotcha: 'Saving <code>$files = Get-ChildItem ... 2&gt;&amp;1</code> and then working with <code>$files</code> as if it held only files. Each error is now an item in the list too, so the count is too high, and a loop tries to copy an error message. Leave <code>2&gt;&amp;1</code> out, or split the list by type first.',

    quiz: [
      { q: 'You run <code>./job.ps1 &gt; log.txt</code>, and the script has an error. Where do you find the error text?',
        options: ['In <code>log.txt</code>, after the output', 'In both places', 'Nowhere, <code>&gt;</code> hides errors', 'On the screen, not in the file'], answer: 3,
        why: '<code>&gt;</code> is short for <code>1&gt;</code>, so it takes the normal output only. Errors are stream 2. Use <code>2&gt;</code> or <code>*&gt;</code> to save them.' },
      { q: 'What does <code>2&gt;&amp;1</code> do?',
        options: ['Saves the errors in a file called 1', 'Joins the errors to the normal output', 'Runs the command twice and compares', 'Swaps the errors and the normal output'], answer: 1,
        why: '<code>&amp;1</code> means "stream 1", not a file. After that, a variable, a pipe or a file gets the data and the errors together.' },
      { q: 'A script uses <code>Write-Verbose</code>. You run <code>./job.ps1 4&gt; notes.txt</code> and get an empty file. Why?',
        options: ['Verbose notes cannot be saved', 'The number for verbose is 5', 'Verbose is switched off by default', 'The file needs the ending .log'], answer: 2,
        why: 'Verbose is stream 4, but nothing is written to it until you switch it on, for example with <code>-Verbose</code>. Then the file has your notes.' }
    ]
  });
})();
