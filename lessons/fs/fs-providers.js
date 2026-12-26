/* One lane: the cmdlet on the left, five drives on the right. The active drive lights up, visited ones keep their result.
   Provider list and "Windows only" notes checked against about_Providers on learn.microsoft.com. */
(function () {
  const ROWS = {
    file: { y: 45, label: 'C:\\demo' },
    env: { y: 135, label: 'Env:' },
    ses: { y: 225, label: 'Alias: Function: Variable:' },
    reg: { y: 315, label: 'HKCU:' },
    cert: { y: 405, label: 'Cert:' }
  };
  const step = (cmd, val, on, seen, over, h) => ({
    h: 450,
    nodes: [{ k: 'cmd', x: 130, y: 225, w: 230, h: 90, label: cmd, val, s: 'hot' }].concat(
      Object.keys(ROWS).map((k) => Object.assign({ k, x: 450, w: 280, h: 72, s: k === on ? 'ok' : seen[k] ? '' : 'dim', val: seen[k] || '' }, ROWS[k], (over && over[k]) || {}))),
    edges: Object.keys(ROWS).map((k) => ({ from: 'cmd', to: k, s: k === on ? 'pulse' : 'dim' })),
    meters: h || []
  });
  const win = [{ label: 'works on', value: 'Windows only', tone: 'warn' }];
  const all = [{ label: 'works on', value: 'Windows, Linux, macOS', tone: 'good' }];
  const S1 = { file: 'files, folders' };
  const S2 = Object.assign({ env: 'env. variables' }, S1);
  const S3 = Object.assign({ ses: 'your session' }, S2);
  const S4 = Object.assign({ reg: 'registry keys' }, S3);
  const S5 = Object.assign({}, S4, { reg: 'values of a key' });
  const S6 = Object.assign({ cert: 'certificates' }, S5);

  PSG.lesson({
    id: 'fs-providers',

    lead: 'A <b>provider</b> makes other data look like a drive. <code>Get-ChildItem</code> works on <code>C:</code>, and also on environment variables (<code>Env:</code>), the Windows registry (<code>HKCU:</code>) and certificates (<code>Cert:</code>).',
    why: 'You already know how to list, read and test files. With providers, the same few commands work in places that otherwise need their own tool, such as the registry editor. You learn one set of commands instead of five, and all of it can go into a script.',

    visual: {
      steps: [
        step('Get-ChildItem', 'C:\\demo', 'file', S1, null, all),
        step('Get-ChildItem', 'Env:', 'env', S2, null, all),
        step('Get-ChildItem', 'Function:', 'ses', S3, null, all),
        step('Get-ChildItem', 'HKCU:\\Software', 'reg', S4, null, win),
        step('Get-ItemProperty', 'HKCU:\\Environment', 'reg', S5, null, win),
        step('Get-ChildItem', 'Cert:\\CurrentUser', 'cert', S6, null, win)
      ],
      captions: [
        'You know this one: <code>Get-ChildItem</code> with a folder lists the files and folders in it. (On Linux and macOS a path looks like <code>/home/ana</code>.)',
        'Same command, other drive: <code>Env:</code> lists the environment variables, such as <code>PATH</code>. Do not forget the colon.',
        'Your session has drives too: <code>Alias:</code>, <code>Function:</code> and <code>Variable:</code> list what is defined right now.',
        '<code>HKCU:</code> is your part of the Windows registry. <code>Get-ChildItem</code> lists the <b>keys</b> under a key, just like folders inside a folder.',
        'The settings <b>inside</b> a key are called values. They are properties of the key, not children, so you need a different command: <code>Get-ItemProperty</code>.',
        '<code>Cert:</code> holds certificates: first the stores, then the certificates in each store.'
      ],
      interval: 2800
    },

    code: [
      { label: 'Before: a tool for each place', lang: 'ps', src: `# old programs that print text, each with its own rules (Windows)
cmd /c set
reg query HKCU\\Environment
certutil -user -store My` },
      { label: 'After: one way for all', lang: 'ps', src: `Get-ChildItem -Path Env:
Get-ItemProperty -Path HKCU:\\Environment         # Windows only
Get-ChildItem -Path Cert:\\CurrentUser\\My         # Windows only

# you get objects, so you can filter and sort as usual
Get-ChildItem -Path Env: | Where-Object Name -like '*TEMP*'` },
      { label: 'Registry: keys and values', lang: 'ps', src: `$key = 'HKCU:\\Control Panel\\Desktop'

# keys under this key (like subfolders)
Get-ChildItem -Path $key

# values stored in this key (like the settings inside)
Get-ItemProperty -Path $key

# the data of one value
Get-ItemPropertyValue -Path $key -Name WallPaper` },
      { label: 'Environment variables', lang: 'ps', src: `# two ways to read the same variable
$env:PATH
(Get-Item -Path Env:PATH).Value

# does it exist?
Test-Path -Path Env:API_URL

# set it: for this session and the programs you start from it
$env:API_URL = 'https://api.example.com'` }
    ],

    tips: [
      'Run <code>Get-PSDrive</code> to see all your drives in one list. <b>Why</b> you do not have to remember the names, and you see what this PC has. On Linux and macOS there is no <code>HKCU:</code>, <code>HKLM:</code> or <code>Cert:</code>.',
      'Looking for a registry setting? First find the key with <code>Get-ChildItem</code>, then read it with <code>Get-ItemProperty</code>. <b>Why</b> values are properties of a key. If the key has no subkeys, <code>Get-ChildItem</code> prints nothing, even when the key is full of values.',
      'Before you change the registry, add <code>-WhatIf</code>. <b>Why</b> the registry has no Recycle Bin and no undo, and a wrong change can break a program or Windows itself.',
      'For daily use, write <code>$env:NAME</code>. Use the <code>Env:</code> drive to list, search or test variables. <b>Why</b> <code>$env:NAME</code> is shorter for one value, but it cannot show you which variables exist.',
      'Do not use <code>-Filter</code> outside the file system. Use <code>Where-Object</code>. <b>Why</b> of the providers that come with PowerShell, only the file system one supports <code>-Filter</code>.'
    ],

    commands: [
      { cmd: 'Get-PSDrive', why: 'Lists the drives in this session and the provider behind each one.' },
      { cmd: 'Get-ItemProperty -Path HKCU:\\Environment', why: 'Shows the values in one registry key: here, the environment variables saved for your account. (Windows only.)' },
      { cmd: 'Get-ChildItem -Path Cert:\\CurrentUser\\My | Sort-Object NotAfter | Select-Object NotAfter, Subject', why: 'Shows your personal certificates with the earliest end date first, so you can renew one before it expires. (Windows only.)' },
      { cmd: 'Get-Content -Path Function:\\prompt', why: 'Prints the code of a function in your session. Good when you wonder what a function really does.' }
    ],

    gotcha: 'Forgetting the colon. <code>Get-ChildItem Env:</code> lists environment variables. <code>Get-ChildItem Env</code> looks for a file or folder named <code>Env</code> where you are now, and says it cannot find the path. The colon is what makes it a drive.',

    quiz: [
      { q: 'You run <code>Get-ChildItem</code> on a registry key that has five values and no subkeys. What do you see?',
        options: ['The five values', 'Nothing', 'An error', 'The names of the values, without the data'], answer: 1,
        why: '<code>Get-ChildItem</code> lists subkeys, and there are none. Values are properties of the key: read them with <code>Get-ItemProperty</code>.' },
      { q: 'Which command also works on Linux?',
        options: ['Get-ChildItem HKCU:\\Software', 'Get-ChildItem Cert:', 'Get-ItemProperty HKCU:\\Environment', 'Get-ChildItem Env:'], answer: 3,
        why: 'All systems have environment variables. The registry and certificate providers are only available on Windows.' },
      { q: 'You set <code>$env:API_URL = \'https://api.example.com\'</code>, close the window and open a new one. What is in <code>$env:API_URL</code>?',
        options: ['Nothing, if it was not saved anywhere else', 'The same address', 'An error message', 'The address, but only for administrators'], answer: 0,
        why: 'The change is for that session and the programs started from it. To have it in every PowerShell window, put the line in your profile.' }
    ]
  });
})();
