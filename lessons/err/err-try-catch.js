/* Both lanes share one layout: copy (top left) -> done (left) or catch (right) -> rest (bottom). */
(function () {
  const POS = {
    copy: { x: 160, y: 55, w: 260, h: 74, label: 'Copy-Item' },
    done: { x: 160, y: 200, w: 260, h: 74, label: "'Backup done'" },
    ctch: { x: 455, y: 200, w: 240, h: 74, label: 'catch' },
    rest: { x: 305, y: 345, w: 300, h: 74, label: 'rest of script', shape: 'pill' }
  };
  const nodes = (over) => Object.keys(POS).map((k) => Object.assign({ k }, POS[k], over[k] || {}));
  const PATHS = { cd: ['copy', 'done'], cc: ['copy', 'ctch'], dr: ['done', 'rest'], cr: ['ctch', 'rest'] };
  const edges = (over) => Object.keys(PATHS).map((k) => ({ from: PATHS[k][0], to: PATHS[k][1], s: (over && over[k]) || 'dim' }));
  const step = (n, e, meters) => ({ h: 400, nodes: nodes(n), edges: edges(e), meters: meters || [] });

  const skipped = { s: 'dim', val: 'skipped' };

  PSG.lesson({
    id: 'err-try-catch',

    lead: '<code>try/catch</code> only reacts to errors that <b>stop</b> the command (terminating errors). Many cmdlet errors do not stop anything, so <code>catch</code> never runs. Add <code>-ErrorAction Stop</code> to the cmdlet and it will.',
    why: 'Without it, your safety net has a hole. A copy fails, red text scrolls past, and the next line still says "Backup done". Nobody looks again until the day they need the backup and it is not there.',

    visual: {
      lanes: [
        { label: 'No -ErrorAction', type: 'flow', steps: [
          step({ copy: { s: 'hot', val: 'running' } }),
          step({ copy: { s: 'bad', val: 'error printed' } }, null, [{ label: 'error', value: 'non-terminating', tone: 'warn' }]),
          step({ copy: { s: 'bad', val: 'error printed' }, done: { s: 'hot', val: 'runs anyway' } }, { cd: 'pulse' }, [{ label: 'error', value: 'non-terminating', tone: 'warn' }]),
          step({ copy: { s: 'bad', val: 'error printed' }, done: { s: 'bad', val: 'not true!' }, ctch: skipped }, { cd: '' }, [{ label: 'catch ran', value: 'no', tone: 'bad' }]),
          step({ copy: { s: 'bad', val: 'error printed' }, done: { s: 'bad', val: 'not true!' }, ctch: skipped, rest: { s: 'bad', val: 'thinks it worked' } }, { cd: '', dr: 'pulse' }, [{ label: 'catch ran', value: 'no', tone: 'bad' }])
        ] },
        { label: '-ErrorAction Stop', type: 'flow', steps: [
          step({ copy: { s: 'hot', val: 'running' } }),
          step({ copy: { s: 'bad', val: 'error stops it' } }, null, [{ label: 'error', value: 'terminating', tone: 'warn' }]),
          step({ copy: { s: 'bad', val: 'error stops it' }, done: skipped, ctch: { s: 'hot', val: 'gets the error' } }, { cc: 'pulse' }, [{ label: 'error', value: 'terminating', tone: 'warn' }]),
          step({ copy: { s: 'bad', val: 'error stops it' }, done: skipped, ctch: { s: 'ok', val: 'handled' } }, { cc: '' }, [{ label: 'catch ran', value: 'yes', tone: 'good' }]),
          step({ copy: { s: 'bad', val: 'error stops it' }, done: skipped, ctch: { s: 'ok', val: 'handled' }, rest: { s: 'ok', val: 'knows it failed' } }, { cc: '', cr: 'pulse' }, [{ label: 'catch ran', value: 'yes', tone: 'good' }])
        ] }
      ],
      captions: [
        'Both scripts try to copy <code>report.csv</code> inside a <code>try</code> block, but the file does not exist.',
        'The copy fails in both. By default the error is only printed. With <code>-ErrorAction Stop</code> the same error becomes a terminating one.',
        'Without <code>Stop</code>, PowerShell moves on to the next line in <code>try</code>. With <code>Stop</code>, it leaves <code>try</code> and jumps straight to <code>catch</code>.',
        'Without <code>Stop</code>, the script says "Backup done", which is false, and <code>catch</code> never runs. With <code>Stop</code>, <code>catch</code> deals with the problem and the false message is skipped.',
        'Both scripts carry on after the <code>try/catch</code>, but only the one with <code>Stop</code> had the chance to react to the failure.'
      ],
      interval: 2400
    },

    sandbox: {
      title: 'Try it: make catch work',
      suggest: ['Get-Item nope.txt', "try { Get-Item nope.txt } catch { 'Caught' }"],
      missions: [
        { text: 'There is no file called <code>nope.txt</code>. Run <code>Get-Item nope.txt; \'Found it\'</code> and see what happens <b>after</b> the error.', hint: "Get-Item nope.txt; 'Found it'",
          test: (e) => /Cannot find path/.test(e.err || '') && e.out.includes('Found it') && !/\btry\b/i.test(e.line) },
        { text: 'Put the same two commands in <code>try { }</code> and add <code>catch { \'Caught\' }</code>. Leave the rest alone. Does <code>catch</code> run?', hint: "try { Get-Item nope.txt; 'Found it' } catch { 'Caught' }",
          test: (e) => /\btry\b[\s\S]*\bcatch\b/i.test(e.line) && /Cannot find path/.test(e.err || '') && e.out.includes('Found it') && !e.out.includes('Caught') },
        { text: 'Now add <code>-ErrorAction Stop</code> to <code>Get-Item</code>. The red text and "Found it" should both be gone.', hint: "try { Get-Item nope.txt -ErrorAction Stop; 'Found it' } catch { 'Caught' }",
          test: (e) => e.ok && /Get-Item\s/i.test(e.line) && /'Found it'/i.test(e.line) && !e.out.includes('Found it') && e.out.includes('Caught') },
        { text: 'Say what went wrong: in <code>catch</code>, show <code>$_.Exception.Message</code> instead of a fixed text.', hint: 'try { Get-Item nope.txt -ErrorAction Stop } catch { "Failed: $($_.Exception.Message)" }',
          test: (e) => e.ok && /\bcatch\b/i.test(e.line) && e.out.some((x) => typeof x === 'string' && /Cannot find path/.test(x)) },
        { text: 'Find the <b>type name</b> of this error: use <code>$_.Exception.GetType().FullName</code> in <code>catch</code>.', hint: 'try { Get-Item nope.txt -ErrorAction Stop } catch { $_.Exception.GetType().FullName }',
          test: (e) => e.ok && /\bcatch\b/i.test(e.line) && /GetType/i.test(e.line) && e.out.some((x) => /ItemNotFoundException$/.test(String(x))) },
        { text: 'Use that name: write <code>catch [System.Management.Automation.ItemNotFoundException] { \'Missing\' }</code>, then a plain <code>catch { \'Something else\' }</code> after it.', hint: "try { Get-Item nope.txt -ErrorAction Stop } catch [System.Management.Automation.ItemNotFoundException] { 'Missing' } catch { 'Something else' }",
          test: (e) => e.ok && /catch\s*\[[\w.]*ItemNotFoundException\][\s\S]*catch\s*\{/i.test(e.line) && e.out.includes('Missing') && !e.out.includes('Something else') },
        { text: '<code>throw</code> needs no <code>-ErrorAction</code>. Throw the text <code>No config</code> in <code>try</code>, and show <code>$_</code> in <code>catch</code>.', hint: "try { throw 'No config' } catch { \"Caught: $_\" }",
          test: (e) => e.ok && /\bthrow\b/i.test(e.line) && e.out.some((x) => /No config/i.test(String(x))) },
        { text: 'Add <code>finally { \'Checked\' }</code> to a <code>try</code>/<code>catch</code> that fails. It runs last, error or not.', hint: "try { Get-Item nope.txt -ErrorAction Stop } catch { 'Failed' } finally { 'Checked' }",
          test: (e) => e.ok && /\bcatch\b[\s\S]*\bfinally\b/i.test(e.line) && e.out.length >= 2 && e.out[e.out.length - 1] === 'Checked' }
      ]
    },

    code: [
      { label: 'catch never runs', lang: 'ps', src: `try {
    Copy-Item -Path .\\report.csv -Destination D:\\Backup
    'Backup done'                 # runs even when the copy failed
}
catch {
    Write-Warning 'Backup failed' # skipped: the error did not stop anything
}` },
      { label: 'catch works', lang: 'ps', src: `try {
    Copy-Item -Path .\\report.csv -Destination D:\\Backup -ErrorAction Stop
    'Backup done'                 # only runs when the copy worked
}
catch {
    Write-Warning "Backup failed: $($_.Exception.Message)"
}` },
      { label: 'One type at a time', lang: 'ps', src: `try {
    $file = Get-Item -Path .\\report.csv -ErrorAction Stop
}
catch [System.Management.Automation.ItemNotFoundException] {
    Write-Warning 'The file is missing.'     # only for "path not found"
}
catch {
    Write-Warning "Something else: $_"       # every other error
}
finally {
    'Finished checking.'                     # runs either way
}` }
    ],

    tips: [
      'Put <code>-ErrorAction Stop</code> on every cmdlet inside <code>try</code> whose failure matters. <b>Why</b> it only covers the command you put it on, so one you forget can still fail without reaching <code>catch</code>.',
      'Guarding a whole script? Set <code>$ErrorActionPreference = \'Stop\'</code> at the top. <b>Why</b> it changes the default for the commands that follow, so you do not rely on remembering it each time.',
      'Some errors are caught without any help: <code>throw</code>, a .NET method that fails such as <code>[int]::Parse(\'abc\')</code>, a command name that does not exist, or a parameter that does not exist. <b>Why</b> they are already terminating, so there is nothing for <code>-ErrorAction Stop</code> to change.',
      'Inside <code>catch</code>, <code>$_</code> is the error. Show <code>$_.Exception.Message</code> or write it to a log. <b>Why</b> an empty <code>catch { }</code> hides the problem, and you are back to not knowing.',
      'Programs like <code>git</code> are not cmdlets: check <code>$LASTEXITCODE</code> after them. <b>Why</b> they report the result as a number, and by default that number does not trigger <code>catch</code>. For most programs 0 means success, but look it up: <code>robocopy</code> uses 0 to 7 when nothing failed and 8 or more for failure.'
    ],

    commands: [
      { cmd: 'Get-Item -Path .\\report.csv -ErrorAction Stop', why: 'Turns "path not found" into an error that <code>catch</code> can see.' },
      { cmd: 'catch { $_.Exception.GetType().FullName }', why: 'Shows the type name of the error you just caught, ready to paste into <code>catch [TypeName]</code>.' },
      { cmd: "$ErrorActionPreference = 'Stop'", why: 'Makes stopping the default, so you do not have to repeat the parameter on each line.' }
    ],

    gotcha: 'Testing your <code>catch</code> with <code>throw</code>, seeing it work, and trusting it. <code>throw</code> makes a terminating error by itself, so the test passes even when the real cmdlet would slip past. Test with the real failure instead, such as a file name that does not exist.',

    quiz: [
      { q: 'The file is missing. What does <code>try { Get-Item .\\nope.txt; \'Found it\' } catch { \'Caught\' }</code> do with default settings?',
        options: ['Shows only Caught', 'Shows nothing at all', 'Shows the red error, then Found it', 'Shows Found it, then Caught'], answer: 2,
        why: '"Path not found" from <code>Get-Item</code> is non-terminating. The error is printed, the next line runs, and <code>catch</code> is skipped.' },
      { q: 'Which of these reaches <code>catch</code> <b>without</b> <code>-ErrorAction Stop</code>?',
        options: ["throw 'No config file'", "Write-Error 'No config file'", 'Get-Item on a missing file', 'Copy-Item on a missing file'], answer: 0,
        why: '<code>throw</code> makes a terminating error by itself. The other three report non-terminating errors, so the script just moves on.' },
      { q: 'You write <code>catch [System.Management.Automation.ItemNotFoundException] { ... }</code> and no other <code>catch</code>. What does it handle?',
        options: ['Every error in the try block', 'Only terminating "item not found" errors', 'Every error, but only the first time', 'All "item not found" errors, even without -ErrorAction Stop'], answer: 1,
        why: 'A type in brackets limits the block to that kind of error. The error must still be terminating first. Add a plain <code>catch</code> after it for everything else.' }
    ]
  });
})();
