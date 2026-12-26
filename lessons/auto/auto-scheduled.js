/* Sample task and times are made up. Start folder checked against New-ScheduledTaskAction (-WorkingDirectory), exit codes against about_Pwsh (-File),
   sign-in types against Principal.LogonType, all on learn.microsoft.com. Both lanes share one layout: clock -> pwsh -> script -> result. */
(function () {
  const POS = {
    task: { x: 300, y: 50, w: 400, h: 74, label: 'Task Scheduler', shape: 'pill' },
    pwsh: { x: 300, y: 165, w: 400, h: 74, label: 'pwsh.exe' },
    script: { x: 300, y: 280, w: 400, h: 74, label: 'backup.ps1' },
    result: { x: 300, y: 395, w: 400, h: 74, label: 'what you see later' }
  };
  const PATHS = { tp: ['task', 'pwsh'], ps: ['pwsh', 'script'], sr: ['script', 'result'] };
  const step = (over, on, meters) => ({
    h: 445,
    nodes: Object.keys(POS).map((k) => Object.assign({ k }, POS[k], over[k] || { s: 'dim' })),
    edges: Object.keys(PATHS).map((k) => ({ from: PATHS[k][0], to: PATHS[k][1], s: on[k] === undefined ? 'dim' : on[k] })),
    meters: meters || []
  });
  const due = { val: 'every day, 02:00' };
  const code = (value, tone) => [{ label: 'last result', value, tone }];

  PSG.lesson({
    id: 'auto-scheduled',

    lead: 'Windows Task Scheduler can run your script while you do something else. Three things make it reliable: start <code>pwsh.exe</code> with <code>-NoProfile -File</code> and the full path, build paths in the script from <code>$PSScriptRoot</code>, and write a log and an exit code. (Windows only.)',
    why: 'A script that works in your window can fail as a task, because it starts in another folder and nobody is looking at the screen. Without a log and an exit code, the task can report success every night while the backup has not worked for weeks.',

    visual: {
      lanes: [
        { label: 'Quick version', type: 'flow', steps: [
          step({ task: Object.assign({ s: 'hot' }, due) }, {}),
          step({ task: due, pwsh: { s: 'hot', val: 'loads your profile' } }, { tp: 'pulse' }),
          step({ task: due, pwsh: { val: 'in C:\\Windows\\System32' }, script: { s: 'hot', val: 'reads .\\config.json' } }, { tp: '', ps: 'pulse' }),
          step({ task: due, pwsh: { val: 'in C:\\Windows\\System32' }, script: { s: 'bad', val: 'file not found' } }, { tp: '', ps: '' }),
          step({ task: due, pwsh: { val: 'in C:\\Windows\\System32' }, script: { s: 'bad', val: 'file not found' }, result: { s: 'bad', val: 'no log, no backup' } }, { tp: '', ps: '', sr: 'pulse' }, code('0 (looks fine)', 'bad'))
        ] },
        { label: 'Careful version', type: 'flow', steps: [
          step({ task: Object.assign({ s: 'hot' }, due) }, {}),
          step({ task: due, pwsh: { s: 'ok', val: '-NoProfile' } }, { tp: 'pulse' }),
          step({ task: due, pwsh: { val: 'in C:\\Windows\\System32' }, script: { s: 'hot', val: 'uses $PSScriptRoot' } }, { tp: '', ps: 'pulse' }),
          step({ task: due, pwsh: { val: 'in C:\\Windows\\System32' }, script: { s: 'ok', val: 'config found' } }, { tp: '', ps: '' }),
          step({ task: due, pwsh: { val: 'in C:\\Windows\\System32' }, script: { s: 'ok', val: 'files copied' }, result: { s: 'ok', val: 'backup.log' } }, { tp: '', ps: '', sr: 'pulse' }, code('0 (really fine)', 'good'))
        ] }
      ],
      captions: [
        'The same job twice: copy some files every night at 02:00. Task Scheduler is the clock.',
        'It starts <code>pwsh.exe</code>. Left: your profile runs first, which takes time and can change how things behave. Right: <code>-NoProfile</code> skips it.',
        'The script starts, but not in its own folder. Unless you choose another one, a task starts in <code>C:\\Windows\\System32</code>.',
        'Left: <code>.\\config.json</code> means "in the current folder", so PowerShell looks in <code>System32</code> and does not find it. Right: <code>$PSScriptRoot</code> is always the folder of the script.',
        'Left: the error went to a screen nobody saw, and it did not stop the script, so the task still reports 0. Right: the log tells the story. If the copy fails, the exit code is 1.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: works only in your window', lang: 'ps', src: `# backup.ps1
$config = Get-Content -Path .\\config.json -Raw | ConvertFrom-Json
Copy-Item -Path $config.source -Destination $config.target -Recurse` },
      { label: 'After: ready for a task', lang: 'ps', src: `# C:\\Scripts\\backup.ps1
$ErrorActionPreference = 'Stop'      # errors go to catch
$code = 0
Start-Transcript -Path "$PSScriptRoot\\backup.log" -Append

try {
    $config = Get-Content -Path "$PSScriptRoot\\config.json" -Raw | ConvertFrom-Json
    # in config.json, source ends in \\* and the target folder already exists
    Copy-Item -Path $config.source -Destination $config.target -Recurse -Force
    'Backup done'
}
catch {
    "Backup FAILED: $_"
    $code = 1
}
finally {
    Stop-Transcript
}
exit $code                           # Task Scheduler shows this number` },
      { label: 'Register the task', lang: 'ps', src: `$action = New-ScheduledTaskAction -Execute 'pwsh.exe' \`
    -Argument '-NoProfile -NonInteractive -File "C:\\Scripts\\backup.ps1"'

$trigger = New-ScheduledTaskTrigger -Daily -At '02:00'

# runs as you, and by default only while you are signed in
Register-ScheduledTask -TaskName 'Nightly backup' -Action $action -Trigger $trigger` },
      { label: 'Run when signed out', lang: 'ps', src: `# $action and $trigger as before. You may need to run this as administrator.
# S4U: no password is stored, but the task cannot use network folders
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\\$env:USERNAME" -LogonType S4U

# -Force replaces the task if it is already there
Register-ScheduledTask -TaskName 'Nightly backup' -Action $action -Trigger $trigger -Principal $principal -Force` }
    ],

    tips: [
      'Write <code>-File</code> last, with the full path in double quotes. <b>Why</b> everything after <code>-File</code> is read as the script and its own parameters, so a <code>-NoProfile</code> placed after it goes to your script instead. The quotes keep a path with spaces in one piece.',
      'Always use <code>-NoProfile</code> for a task. <b>Why</b> the profile is made for you at the prompt. In a task it slows down every run, and one change in it next month can break a script you did not touch.',
      'Choose the account on purpose, and give it only the rights it needs. <b>Why</b> the task can do only what that account can do. It must be able to start <code>pwsh.exe</code>, read the script and write the log. PowerShell from the Microsoft Store is an MSIX package, and so is the one <code>winget</code> installs by default since 7.6. Microsoft says that kind does not support Task Scheduler yet. For tasks, use the MSI of PowerShell 7.6 (7.7 has no MSI) or a ZIP version. A task with too many rights is a risk if somebody changes the script.',
      'Never write a password in the script or in the command that registers the task. <b>Why</b> anyone who can read the file, or your command history, can read the password. Ask your administrator for a service account made for tasks.',
      'Add <code>-NonInteractive</code>. <b>Why</b> if the script asks a question, such as <code>Read-Host</code>, nobody is there to answer. With this switch the question becomes an error, instead of a task that waits for hours.'
    ],

    commands: [
      { cmd: "Start-ScheduledTask -TaskName 'Nightly backup'", why: 'Runs the task now. Test it this way, because running the script in your own window does not test the account, the folder or the arguments.' },
      { cmd: "Get-ScheduledTaskInfo -TaskName 'Nightly backup'", why: 'Shows the last run time and <code>LastTaskResult</code>, which is normally the exit code of your script. (<code>267009</code> means it is still running, <code>267011</code> means it has not run yet. Other big numbers usually mean that Windows could not start it.)' },
      { cmd: 'New-ScheduledTaskSettingsSet -StartWhenAvailable', why: 'Pass the result to <code>-Settings</code> when you register. If the PC was off at 02:00, the task runs as soon as it can, not a day later. On a laptop, add <code>-AllowStartIfOnBatteries</code> too, because by default a task does not start on battery power.' },
      { cmd: "Unregister-ScheduledTask -TaskName 'Nightly backup'", why: 'Removes the task, after asking you. Your script file is not deleted.' }
    ],

    gotcha: 'Trusting a last result of <code>0</code>. With <code>-File</code>, PowerShell gives <code>0</code> when the script reaches its end, even if red errors were printed on the way. Most cmdlet errors do not stop a script. Use <code>$ErrorActionPreference = \'Stop\'</code> with <code>try/catch</code>, and end with <code>exit 1</code> when something went wrong.',

    quiz: [
      { q: 'Your script reads <code>.\\config.json</code>. It works at the prompt, but the task says the file is not found. Why?',
        options: ['Tasks cannot read JSON files', 'The task started in another folder', '<code>-NoProfile</code> hides the file', 'The file is locked at night'], answer: 1,
        why: '<code>.\\</code> means the current folder, and a task starts in <code>C:\\Windows\\System32</code> unless you set another one. Use <code>"$PSScriptRoot\\config.json"</code>.' },
      { q: 'Which arguments for <code>pwsh.exe</code> are right?',
        options: ['<code>-File "C:\\Scripts\\backup.ps1" -NoProfile</code>', '<code>-NoProfile backup.ps1 -File</code>', '<code>-NoProfile -File "C:\\Scripts\\backup.ps1"</code>', '<code>-Profile none -File .\\backup.ps1</code>'], answer: 2,
        why: '<code>-File</code> must come last, because everything after it goes to the script. The full path works from any start folder.' },
      { q: 'You register a daily 02:00 task with only a name, an action and a trigger. You sign out at 18:00. What happens at 02:00?',
        options: ['It does not run', 'It runs as SYSTEM', 'It runs and asks for your password', 'It signs you in and runs'], answer: 0,
        why: 'By default the task runs as you, and only while you are signed in. To run it when you are signed out, register it with a <code>-Principal</code> made for that.' }
    ]
  });
})();
