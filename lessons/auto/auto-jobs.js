/* All timings are illustrative. Shape follows the Start-ThreadJob help page (Start-Job start-up adds up job by job, threads start almost at once).
   Scenes: 1-3 three jobs of 2 s work, 4 seven jobs (default limit of 5), 5 the window is closed while a job runs. */
(function () {
  const start = (n, from, to, note) => ({ k: n + 's', label: n + ' start', start: from, end: to, kind: 'wait', note: note || '' });
  const work = (n, from, to, note) => ({ k: n + 'w', label: n + ' work', start: from, end: to, kind: 'run', note: note || '' });
  const whole = (n, from, to, kind, note) => ({ k: 'j' + n, label: 'job ' + n, start: from, end: to, kind, note: note || '' });

  const threads = [
    start('A', 0, 0.1, 'thread'), work('A', 0.1, 2.1),
    start('B', 0.1, 0.2, 'thread'), work('B', 0.2, 2.2),
    start('C', 0.2, 0.3, 'thread'), work('C', 0.3, 2.3)
  ];
  // cut the bars at the clock, so a step shows only what has happened so far
  const until = (bars, t) => bars.filter((b) => b.start < t).map((b) => Object.assign({}, b, { end: Math.min(b.end, t) }));
  const processes = [
    start('A', 0, 1, 'new process'), work('A', 1, 3),
    start('B', 1, 2, 'new process'), work('B', 2, 4),
    start('C', 2, 3, 'new process'), work('C', 3, 5)
  ];
  const closed = [
    { k: 'window', label: 'window', start: 0, end: 4, kind: 'idle', note: 'you close it' },
    { k: 'long', label: 'job', start: 0, end: 4, kind: 'run', note: 'running' },
    { k: 'lost', label: 'the rest', start: 4, end: 10, kind: 'bad', note: 'never runs' }
  ];

  PSG.lesson({
    id: 'auto-jobs',

    lead: 'A <b>job</b> runs a script block in the background, so you get your prompt back at once. <code>Start-Job</code> starts a whole new PowerShell process for each job. <code>Start-ThreadJob</code> uses a thread inside the PowerShell you already have, so it starts much faster.',
    why: 'Starting a process takes time, and you pay for it again with every job. With ten small jobs, you can wait longer for the start-up than for the work. The results differ too: <code>Start-Job</code> gives you copies, so a method such as <code>Kill()</code> on a process is missing.',

    visual: {
      lanes: [
        { label: 'Start-Job', type: 'timeline', steps: [
          { total: 6, unit: 's', cursor: 0.5, bars: until(processes, 0.5), meters: [{ label: 'jobs working', value: 0, tone: 'warn' }] },
          { cursor: 2.3, bars: until(processes, 2.3), meters: [{ label: 'jobs done', value: '0 of 3', tone: 'warn' }] },
          { cursor: 5, bars: processes, meters: [{ label: 'total', value: '~5 s', tone: 'bad' }, { label: 'you get', value: 'copies', tone: 'warn' }] },
          { total: 10, cursor: 9, bars: [0, 1, 2, 3, 4, 5, 6].map((n) => whole(n + 1, n, n + 3, 'run')), meters: [{ label: 'limit', value: 'none' }, { label: 'new processes', value: 7, tone: 'warn' }] },
          { total: 10, cursor: 4, bars: closed, meters: [{ label: 'job finished?', value: 'no', tone: 'bad' }] }
        ] },
        { label: 'Start-ThreadJob', type: 'timeline', steps: [
          { total: 6, unit: 's', cursor: 0.5, bars: until(threads, 0.5), meters: [{ label: 'jobs working', value: 3, tone: 'good' }] },
          { cursor: 2.3, bars: threads, meters: [{ label: 'jobs done', value: '3 of 3', tone: 'good' }] },
          { cursor: 2.3, bars: threads, meters: [{ label: 'total', value: '~2.3 s', tone: 'good' }, { label: 'you get', value: 'live objects', tone: 'good' }] },
          { total: 10, cursor: 4, bars: [1, 2, 3, 4, 5].map((n) => whole(n, 0, 2, 'run')).concat([6, 7].map((n) => whole(n, 2, 4, 'run', 'had to wait'))), meters: [{ label: 'limit', value: '5 (default)' }, { label: 'new processes', value: 0, tone: 'good' }] },
          { total: 10, cursor: 4, bars: closed, meters: [{ label: 'job finished?', value: 'no', tone: 'bad' }] }
        ] }
      ],
      captions: [
        'Three jobs with 2 seconds of work each (all timings here are illustrative). Left: PowerShell is still starting a process for job A. Right: all three jobs are already working.',
        'After about 2.3 seconds the thread jobs are done. Left: job A is still working, and job C has not even started its work.',
        'The process jobs finish after about 5 seconds, and they send back <b>copies</b> of the results. Thread jobs give you the real, live objects.',
        'Now seven jobs. <code>Start-Job</code> has no limit, so you get seven new processes. <code>Start-ThreadJob</code> runs 5 at a time by default, so jobs 6 and 7 wait for a free place.',
        'A long job of either kind belongs to your session. If you close the window after 4 seconds, the job is stopped and its results are lost.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Start-Job: new process', lang: 'ps', src: `$days = 7

$job = Start-Job -ScriptBlock {
    Get-ChildItem -Path C:\\Logs -Recurse -File |
        Where-Object LastWriteTime -gt (Get-Date).AddDays(-$using:days)
}

# ... do something else here ...

$files = Receive-Job -Job $job -Wait -AutoRemoveJob    # copies of the file objects` },
      { label: 'Start-ThreadJob: same process', lang: 'ps', src: `$days = 7

$job = Start-ThreadJob -ScriptBlock {
    Get-ChildItem -Path C:\\Logs -Recurse -File |
        Where-Object LastWriteTime -gt (Get-Date).AddDays(-$using:days)
}

# ... do something else here ...

$files = Receive-Job -Job $job -Wait -AutoRemoveJob    # live file objects` },
      { label: 'Several different jobs', lang: 'ps', src: `$jobs = @(
    Start-ThreadJob -Name 'logs'     -ScriptBlock { Get-ChildItem -Path C:\\Logs -File }
    Start-ThreadJob -Name 'services' -ScriptBlock { Get-Service }
)

$null = Wait-Job -Job $jobs -Timeout 60      # wait 60 seconds at most

$logs     = Receive-Job -Name 'logs'
$services = Receive-Job -Name 'services'

Remove-Job -Job $jobs -Force                 # -Force also removes a job that still runs` },
      { label: 'Same work, many items', lang: 'ps', src: `# PowerShell 7: one command, no jobs to collect or remove
$servers = 'SRV01', 'SRV02', 'SRV03'

$results = $servers | ForEach-Object -Parallel {
    [pscustomobject]@{
        Server = $_
        Online = Test-Connection -TargetName $_ -Count 1 -Quiet
    }
}` }
    ],

    tips: [
      'Start with <code>Start-ThreadJob</code>. <b>Why</b> it starts faster, uses less memory and returns live objects. It comes with PowerShell 7. Windows PowerShell 5.1 does not have it, so install it there with <code>Install-Module -Name Microsoft.PowerShell.ThreadJob</code>. (Before PowerShell 7.6 the module was called <code>ThreadJob</code>. The command is the same.)',
      'Choose <code>Start-Job</code> when the work must be kept apart. <b>Why</b> thread jobs share one process, so a crash of that process ends all of them and your session too. On Windows, <code>Start-Job</code> can also run as another user (<code>-Credential</code>) or in Windows PowerShell (<code>-PSVersion 5.1</code>, from PowerShell 7).',
      'Same work for every item in a list, and you want to wait for the result? Use <code>ForEach-Object -Parallel</code> (PowerShell 7). <b>Why</b> it also uses threads, but there are no job objects to wait for, receive and remove. Jobs are better when you want your prompt back, or when each job does something different.',
      'Write <code>$using:days</code>, not <code>$days</code>, inside the script block. <b>Why</b> a job runs in its own session and cannot see your variables. A plain <code>$days</code> is <code>$null</code> there, and you often get a wrong result instead of an error.',
      'Set <code>-ThrottleLimit</code> on purpose for thread jobs. <b>Why</b> the limit belongs to the whole session: the number you give in one call also counts for the next thread jobs, not only for this one.'
    ],

    commands: [
      { cmd: 'Get-Job', why: 'Lists the jobs of this session with their state, such as Running, Completed or Failed, so you can see what is still busy.' },
      { cmd: 'Receive-Job -Name logs -Keep', why: 'Shows the results so far and keeps them, so you can read them again. Without <code>-Keep</code> you get each result only once.' },
      { cmd: 'Receive-Job -Job $job -Wait -AutoRemoveJob', why: 'Waits, gives you the results and removes the job, all in one line. <code>-AutoRemoveJob</code> works only together with <code>-Wait</code>.' },
      { cmd: 'Get-ChildItem -Path C:\\Logs -Recurse &', why: 'The <code>&amp;</code> at the end is a short way to write <code>Start-Job</code>. Handy when you see that a command will take long. (PowerShell 7. In 5.1 this is a syntax error.)' },
      { cmd: 'Get-Job | Remove-Job -Force', why: 'Cleans up <b>all</b> jobs of this session, also the running ones. Results you have not received stay in memory until you remove the job or close the window.' }
    ],

    gotcha: 'Starting a job and never receiving it. Errors inside a job do not appear on your screen when they happen. They wait in the job, together with the results, until you run <code>Receive-Job</code>. Most of these errors do not stop the job, so a job that could not read a single file can still say <code>Completed</code>, just like a job that worked. The opposite mistake is running <code>Receive-Job</code> twice: without <code>-Keep</code>, the first call takes the results away and the second one shows nothing. Save them the first time: <code>$files = Receive-Job -Job $job -Wait</code>.',

    quiz: [
      { q: 'You need process objects from a job, because you want to call <code>.Kill()</code> on some of them later. Which command do you use?',
        options: ['<code>Start-Job</code>, because it is safer', '<code>Start-Job</code> with <code>-Credential</code>', '<code>Start-ThreadJob</code>, because objects stay live', 'Any of them, the results are the same'], answer: 2,
        why: 'A thread job runs in your own process, so you get the real objects. <code>Start-Job</code> sends copies from another process. They have the properties, but not methods such as <code>Kill()</code>.' },
      { q: 'You start a two-hour job with <code>Start-Job</code> and close the PowerShell window after ten minutes. What happens?',
        options: ['The job is stopped with the session', 'The job runs on, because it has its own process', 'The job waits until you open PowerShell again', 'Windows asks if the job may continue'], answer: 0,
        why: 'The process belongs to the session that started it, and it ends together with that session. For work that must go on without you, use a scheduled task, or <code>Start-Process</code> for a separate process.' },
      { q: 'A job is finished. You run <code>Receive-Job -Job $job</code> and see 20 files. You run the same line again. What do you see?',
        options: ['The same 20 files', 'An error: the job is gone', 'The job starts again', 'Nothing'], answer: 3,
        why: 'By default the results are deleted from the job when you receive them. Use <code>-Keep</code>, or save the results in a variable the first time. The job itself is still in the list.' }
    ]
  });
})();
