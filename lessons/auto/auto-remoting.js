/* Servers and counts are made up. Both lanes share one layout: your PC (top) -> three servers -> what you have at the end (bottom).
   Checked on learn.microsoft.com: about_Remote_Output, about_Remote_Variables, Invoke-Command, Enter-PSSession, Enable-PSRemoting, WSMan and SSH remoting pages. */
(function () {
  const POS = {
    pc: { x: 300, y: 52, w: 420, h: 76, label: 'your PC' },
    s1: { x: 105, y: 205, w: 180, h: 80, label: 'SRV01' },
    s2: { x: 300, y: 205, w: 180, h: 80, label: 'SRV02' },
    s3: { x: 495, y: 205, w: 180, h: 80, label: 'SRV03' },
    out: { x: 300, y: 358, w: 460, h: 76, label: 'what you have', shape: 'pill' }
  };
  const PATHS = { p1: ['pc', 's1'], p2: ['pc', 's2'], p3: ['pc', 's3'], o1: ['s1', 'out'], o2: ['s2', 'out'], o3: ['s3', 'out'] };
  const step = (over, on, meters) => ({
    h: 410,
    nodes: Object.keys(POS).map((k) => Object.assign({ k }, POS[k], over[k] || { s: 'dim' })),
    edges: Object.keys(on || {}).map((k) => ({ from: PATHS[k][0], to: PATHS[k][1], s: on[k] })),
    meters: meters || []
  });
  const visits = (value, tone) => [{ label: 'servers done', value, tone: tone || '' }];
  const done = { val: 'done' };
  const text = { val: 'text on the screen' };
  const objs = { s: 'ok', val: '3 objects in $stopped' };
  const found = { s1: { s: 'ok', val: '2 stopped' }, s2: { s: 'ok', val: '0 stopped' }, s3: { s: 'ok', val: '1 stopped' } };
  const all = (s) => ({ p1: s, p2: s, p3: s });

  PSG.lesson({
    id: 'auto-remoting',

    lead: 'Remoting runs your commands on another computer. <code>Invoke-Command</code> sends a script block to one or many computers and brings the results back. <code>Enter-PSSession</code> opens an interactive prompt on <b>one</b> computer, for you to type in.',
    why: 'Signing in to 30 servers one after another takes a whole morning, and you will forget one. <code>Invoke-Command</code> asks them all with one command. But what comes back is usually a copy with properties and without the original methods, so a line that worked on the server can fail on your PC.',

    visual: {
      lanes: [
        { label: 'Enter-PSSession', type: 'flow', steps: [
          step({ pc: { s: 'hot', val: 'PS>' } }, {}, visits('0 of 3')),
          step({ pc: { val: '[SRV01]: PS>' }, s1: { s: 'hot', val: 'you type' } }, { p1: 'pulse' }, visits('0 of 3')),
          step({ pc: { val: '[SRV02]: PS>' }, s1: done, s2: { s: 'hot', val: 'you type' }, out: text }, { p2: 'pulse' }, visits('1 of 3', 'warn')),
          step({ pc: { val: '[SRV03]: PS>' }, s1: done, s2: done, s3: { s: 'hot', val: 'you type' }, out: text }, { p3: 'pulse' }, visits('2 of 3', 'warn')),
          step({ pc: { val: '[SRV03]: PS>' }, s1: done, s2: done, s3: { s: 'ok', val: 'started' }, out: { s: 'ok', val: '.Start() works here' } }, { p3: '' }, visits('2 of 3', 'warn')),
          step({ pc: { s: 'hot', val: 'exit, back to PS>' }, s1: done, s2: done, s3: done, out: text }, {}, visits('3 of 3, one by one', 'warn'))
        ] },
        { label: 'Invoke-Command', type: 'flow', steps: [
          step({ pc: { s: 'hot', val: 'one script block' } }, {}, visits('0 of 3')),
          step({ pc: { val: 'one script block' }, s1: { s: 'hot', val: 'runs it' }, s2: { s: 'hot', val: 'runs it' }, s3: { s: 'hot', val: 'runs it' } }, all('pulse'), visits('0 of 3')),
          step(Object.assign({ pc: { val: 'waiting' } }, found), all(''), visits('3 of 3', 'good')),
          step(Object.assign({ pc: { val: 'PS>' }, out: objs }, found), { o1: 'pulse', o2: 'pulse', o3: 'pulse' }, visits('3 of 3', 'good')),
          step(Object.assign({ pc: { s: 'bad', val: '$stopped[0].Start()' }, out: { s: 'bad', val: 'copy: no such method' } }, found), {}, visits('3 of 3', 'good')),
          step({ pc: { s: 'ok', val: 'send Start-Service' }, s1: { s: 'ok', val: 'started' }, s2: { val: 'nothing' }, s3: { s: 'ok', val: 'started' }, out: { s: 'ok', val: 'fixed on the servers' } }, { p1: 'pulse', p3: 'pulse' }, visits('all together', 'good'))
        ] }
      ],
      captions: [
        'The same question for three servers (made up): which services should be running, but are stopped?',
        'Left: you go to one server, and the prompt changes to its name. Right: one script block goes to all three servers at the same time.',
        'Left: you leave SRV01 and type everything again on SRV02. Right: each server has done the work itself, filter included.',
        'Left: the answers are only text on your screen. Right: the results are objects in one variable, and <code>PSComputerName</code> tells you which server each one came from.',
        'Now start a stopped service. Left: you are on the server, so the service object is live and <code>.Start()</code> works. Right: the object on your PC is only a copy, so <code>.Start()</code> fails.',
        'Right: send the <b>action</b> to the servers too, with <code>Start-Service</code> inside the script block. Left: type <code>exit</code> to come back to your own PC.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: does not work in a script', lang: 'ps', src: `# Do not use Enter-PSSession in a script: it is made for a person at the prompt
Enter-PSSession -ComputerName SRV01
Get-Service -Name Spooler           # the script does not "type" this on SRV01
Exit-PSSession` },
      { label: 'After: ask all servers', lang: 'ps', src: `$servers = 'SRV01', 'SRV02', 'SRV03'

$stopped = Invoke-Command -ComputerName $servers -ScriptBlock {
    Get-Service | Where-Object { $_.Status -eq 'Stopped' -and $_.StartType -eq 'Automatic' }
}

$stopped | Sort-Object -Property PSComputerName |
    Select-Object -Property PSComputerName, Name, Status` },
      { label: 'Act on the servers', lang: 'ps', src: `$servers = 'SRV01', 'SRV03'
$name = 'Spooler'

# $using: copies the value of your variable into the block
Invoke-Command -ComputerName $servers -ScriptBlock {
    Start-Service -Name $using:name
}

# the same with a parameter
Invoke-Command -ComputerName $servers -ArgumentList $name -ScriptBlock {
    param([string]$ServiceName)
    Start-Service -Name $ServiceName
}` },
      { label: 'Keep a session open', lang: 'ps', src: `$session = New-PSSession -ComputerName SRV01, SRV02

Invoke-Command -Session $session -ScriptBlock { $before = (Get-Process).Count }
# ... later ...
Invoke-Command -Session $session -ScriptBlock { "Before: $before, now: $((Get-Process).Count)" }

Remove-PSSession -Session $session` },
      { label: 'Over SSH', lang: 'ps', src: `# PowerShell 6 or later and SSH on both sides. Works with Linux and macOS too.
# The SSH server needs a "powershell" subsystem line in its sshd_config file.
Invoke-Command -HostName web01, web02 -UserName ops -ScriptBlock {
    Get-Process -Name nginx
}` }
    ],

    tips: [
      'Put <code>Where-Object</code> and <code>Select-Object</code> <b>inside</b> the script block. <b>Why</b> the server then sends back 3 objects instead of 300. Outside the block, everything crosses the network first and your PC throws most of it away.',
      'Use <code>New-PSSession</code> when you have several commands for the same server. <b>Why</b> with <code>-ComputerName</code>, every call opens a new connection and closes it again, so a variable you set in the first call is gone in the second. A session keeps it.',
      'Choose the way in: <code>-ComputerName</code> uses WinRM, <code>-HostName</code> uses SSH (PowerShell 6 and later). <b>Why</b> WinRM remoting works between Windows computers and is already on in Windows Server. For Linux and macOS you need SSH, and you must set it up first.',
      'Do not expect PowerShell 7 on the other side. <b>Why</b> over WinRM you normally land in Windows PowerShell 5.1, even when you start from 7, so <code>??</code> or <code>-Parallel</code> in the block fails. If <code>Enable-PSRemoting</code> was run in PowerShell 7 on that server, add <code>-ConfigurationName PowerShell.7</code>.',
      'Watch out for the "second hop": from SRV01, your command usually cannot open a file share on SRV02. <b>Why</b> your sign-in is not passed on from the first server to the next one, so you get "access denied", even if your account has the rights. Copy the file from your own PC, or ask your administrator for a safe setup.'
    ],

    commands: [
      { cmd: 'Invoke-Command -ComputerName SRV01, SRV02 -ScriptBlock { Get-Service -Name Spooler }', why: 'Runs on both servers at the same time. By default up to 32 computers work at once, and <code>-ThrottleLimit</code> changes that. Results come in any order, so look at <code>PSComputerName</code>.' },
      { cmd: 'Enter-PSSession -ComputerName SRV01', why: 'Opens a prompt on one server, good for looking around when something is broken. Type <code>exit</code> to leave.' },
      { cmd: '$stopped | Get-Member', why: 'Shows what really came back. A type name that starts with <code>Deserialized.</code> means: a copy, with the properties but without the original methods.' },
      { cmd: 'Enable-PSRemoting', why: 'Lets a Windows PC <b>receive</b> remote commands. Run it on that PC, as administrator, in <b>Windows PowerShell 5.1</b>, because that is where <code>-ComputerName</code> connects by default. In PowerShell 7 it only opens the PowerShell 7 way in, and then you must add <code>-ConfigurationName PowerShell.7</code>. (Microsoft says PowerShell 7 from the Store, or another MSIX package, does not support remoting yet.) The computer that only sends does not need it.' },
      { cmd: 'Get-PSSession | Remove-PSSession', why: 'Closes all sessions you left open. Each one keeps a PowerShell process running on the server.' }
    ],

    gotcha: 'Putting <code>Enter-PSSession</code> in a script and expecting the next lines to run on the server. It is made for a person at the prompt, and Microsoft says not to call it from a script or function. The rest of your script normally carries on <b>on your own PC</b>, so a <code>Remove-Item</code> meant for the server can delete your own files. In a script, use <code>Invoke-Command</code>. Also remember that your account needs permission on the remote Windows computer, normally as an administrator there. Otherwise you get "Access is denied".',

    quiz: [
      { q: 'On your PC you set <code>$name = \'Spooler\'</code>. Then you run <code>Invoke-Command -ComputerName SRV01 -ScriptBlock { Get-Service -Name $name }</code>. What is wrong?',
        options: ['Nothing, variables are sent along', '<code>$name</code> is not known on SRV01, so use <code>$using:name</code>', 'The variable must be global: <code>$global:name</code>', '<code>Get-Service</code> does not work remotely'], answer: 1,
        why: 'The block runs in a session on SRV01, and your <code>$name</code> is not there. <code>$using:name</code> puts a copy of the value into the block. <code>-ArgumentList</code> with <code>param()</code> works too.' },
      { q: 'You have 50 servers and run <code>Invoke-Command</code> with default settings. How many work at the same time?',
        options: ['1', '5', '50', '32'], answer: 3,
        why: 'The default <code>-ThrottleLimit</code> of <code>Invoke-Command</code> is 32. The other 18 start when places become free. (5 is the default for <code>ForEach-Object -Parallel</code>.)' },
      { q: '<code>$svc</code> came back from <code>Invoke-Command</code>. <code>$svc.Status</code> works, but <code>$svc.Stop()</code> gives an error. Why?',
        options: ['It is a copy with properties, without the original methods', 'You must run PowerShell as administrator on your PC', 'The service is already stopped on the server', 'The connection to the server was closed too early'], answer: 0,
        why: 'Results travel as text (XML) and are built again on your PC, without methods such as <code>Stop()</code>. Run <code>Stop-Service</code> inside the script block instead, where the service is.' }
    ]
  });
})();
