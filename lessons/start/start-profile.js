/* Both lanes share one layout: pwsh -> profile file -> your session -> what you type.
   Paths, load order and -NoProfile checked against about_Profiles on learn.microsoft.com. */
(function () {
  const POS = {
    pwsh: { x: 300, y: 50, w: 300, h: 70, label: 'pwsh starts', shape: 'pill' },
    prof: { x: 300, y: 155, w: 340, h: 70, label: '$PROFILE' },
    sess: { x: 300, y: 260, w: 340, h: 70, label: 'your session' },
    type: { x: 300, y: 365, w: 340, h: 70, label: 'Get-FreeSpace' }
  };
  const nodes = (over) => Object.keys(POS).map((k) => Object.assign({ k }, POS[k], over[k] || {}));
  const PATHS = { a: ['pwsh', 'prof'], b: ['prof', 'sess'], c: ['sess', 'type'] };
  const edges = (over) => Object.keys(PATHS).map((k) => ({ from: PATHS[k][0], to: PATHS[k][1], s: over && over[k] !== undefined ? over[k] : 'dim' }));
  const step = (n, e, meters) => ({ h: 420, nodes: nodes(n), edges: edges(e), meters: meters || [] });
  const dim = { s: 'dim' };
  const start = (value, tone) => [{ label: 'start time (sample)', value, tone }];

  const noFile = { s: 'dim', val: 'no file yet' };
  const plain = { val: 'standard only' };

  PSG.lesson({
    id: 'start-profile',

    lead: 'Your <b>profile</b> is a script that PowerShell runs each time it starts. Put your functions, aliases and settings in it once, and they are ready in every new window. The variable <code>$PROFILE</code> holds its path.',
    why: 'Everything you define at the prompt is gone when you close the window. Without a profile you type the same helpers again every morning. With a <b>slow</b> profile you wait at every start, so it is worth knowing how to keep it small.',

    visual: {
      lanes: [
        { label: 'No profile', type: 'flow', steps: [
          step({ pwsh: { s: 'hot' }, prof: dim, sess: dim, type: dim }),
          step({ prof: noFile, sess: dim, type: dim }, { a: 'pulse' }),
          step({ prof: noFile, sess: plain, type: dim }, { a: '', b: 'pulse' }, start('0.4 s', 'good')),
          step({ prof: noFile, sess: plain, type: { s: 'bad', val: 'not recognized' } }, { a: '', b: '', c: 'pulse' }, start('0.4 s', 'good')),
          step({ pwsh: { val: 'new window' }, prof: noFile, sess: plain, type: { s: 'bad', val: 'type it again' } }, { a: '', b: '', c: '' }, start('0.4 s', 'good')),
          step({ pwsh: { val: 'new window' }, prof: noFile, sess: plain, type: { s: 'bad', val: 'type it again' } }, { a: '', b: '', c: '' }, start('0.4 s', 'good'))
        ] },
        { label: 'With $PROFILE', type: 'flow', steps: [
          step({ pwsh: { s: 'hot' }, prof: dim, sess: dim, type: dim }),
          step({ prof: { s: 'hot', val: 'found: run it' }, sess: dim, type: dim }, { a: 'pulse' }),
          step({ prof: { s: 'ok', val: 'done' }, sess: { s: 'hot', val: '+ your functions' }, type: dim }, { a: '', b: 'pulse' }, start('0.5 s', 'good')),
          step({ prof: { s: 'ok', val: 'done' }, sess: { val: '+ your functions' }, type: { s: 'ok', val: 'works' } }, { a: '', b: '', c: 'pulse' }, start('0.5 s', 'good')),
          step({ pwsh: { val: 'new window' }, prof: { s: 'ok', val: 'runs again' }, sess: { val: '+ your functions' }, type: { s: 'ok', val: 'still works' } }, { a: '', b: '', c: '' }, start('0.5 s', 'good')),
          step({ pwsh: { val: 'new window' }, prof: { s: 'bad', val: 'calls a website' }, sess: { s: 'dim', val: 'waiting...' }, type: dim }, { a: '', b: 'flow' }, start('6.2 s', 'bad'))
        ] }
      ],
      captions: [
        'You open PowerShell 7 on two PCs. On the right, somebody has written a profile.',
        'Before it shows the prompt, PowerShell looks for your profile files. Left: there is none, because PowerShell does not create one for you. Right: it finds one and runs it.',
        'Left: you get the standard commands. Right: you get the same commands plus the function in your profile.',
        'You type your helper <code>Get-FreeSpace</code>. Left: PowerShell does not know it. Right: it works.',
        'The next day, in a new window. Left: you must define the function again. Right: the profile ran again, so it is already there.',
        'Right: now somebody adds a line to the profile that calls a website. Every new window waits for the answer before you can type.'
      ],
      interval: 2600
    },

    code: [
      { label: 'Before: gone tomorrow', lang: 'ps', src: `# typed at the prompt: works in this window only
function Get-FreeSpace {
    Get-PSDrive -PSProvider FileSystem |
        Select-Object Name, @{ Name = 'FreeGB'; Expression = { [math]::Round($_.Free / 1GB, 1) } }
}` },
      { label: 'After: create your profile', lang: 'ps', src: `# 1. make the file, but only if it is not there yet
if (-not (Test-Path -Path $PROFILE)) {
    New-Item -ItemType File -Path $PROFILE -Force
}

# 2. open it, paste your function, save (Windows; use your own editor elsewhere)
notepad $PROFILE

# 3. load it into this window now, or just open a new window
. $PROFILE` },
      { label: 'A small, quick profile', lang: 'ps', src: `# the text inside the profile file
Set-PSReadLineOption -PredictionViewStyle ListView    # PowerShell 7.3 or later

function Get-FreeSpace {
    Get-PSDrive -PSProvider FileSystem |
        Select-Object Name, @{ Name = 'FreeGB'; Expression = { [math]::Round($_.Free / 1GB, 1) } }
}

# slow work goes INSIDE a function: it runs when you call it, not at every start
function Get-MyIp { Invoke-RestMethod -Uri 'https://api.example.com/ip' }` },
      { label: 'Which file is it?', lang: 'ps', src: `# there are four paths; they load in this order, if the files exist
$PROFILE.AllUsersAllHosts
$PROFILE.AllUsersCurrentHost
$PROFILE.CurrentUserAllHosts
$PROFILE.CurrentUserCurrentHost    # the same path as plain $PROFILE

# PowerShell 7 from the Microsoft Store: only the two CurrentUser files can be used

# default folders on Windows
# PowerShell 7:           Documents\\PowerShell
# Windows PowerShell 5.1: Documents\\WindowsPowerShell` }
    ],

    tips: [
      'Want your helpers in the VS Code PowerShell terminal too? Put them in <code>$PROFILE.CurrentUserAllHosts</code>. <b>Why</b> plain <code>$PROFILE</code> is for one <b>host</b> (the program that runs PowerShell). The VS Code extension has its own file, so it does not read the one from your console.',
      'Using both versions? Check <code>$PROFILE</code> in each one. <b>Why</b> 5.1 and 7 look in different folders, so a function you add for PowerShell 7 does not appear in Windows PowerShell 5.1.',
      'Keep slow work out of the main part: no web calls, no big modules "just in case". Put it inside a function. <b>Why</b> each line runs before you get a prompt, in every new window. PowerShell may tell you, with a message like "Loading personal and system profiles took 1500ms."',
      'Something strange in your session? Start <code>pwsh -NoProfile</code> and try again. <b>Why</b> it skips all the profile files. If the problem is gone, the cause is in one of them.',
      'Do not write passwords or keys in your profile. <b>Why</b> it is a plain text file: anyone who can open it, or a backup of it, can read them.'
    ],

    commands: [
      { cmd: '$PROFILE | Select-Object *', why: 'Shows all four paths, so you edit the file you mean. The path is shown even if the file does not exist.' },
      { cmd: 'Test-Path -Path $PROFILE', why: '<code>False</code> means this one profile file does not exist yet. That is normal on a new PC.' },
      { cmd: '. $PROFILE', why: 'Runs the profile again in this window, so you can test a change without closing it. The dot and the space keep your functions in the session.' },
      { cmd: 'pwsh -NoProfile -File .\\backup.ps1', why: 'Runs a script without loading profiles first. Good for scheduled jobs: quicker, and not changed by personal settings.' }
    ],

    gotcha: 'Running <code>New-Item -Path $PROFILE -Force</code> when you already have a profile. <code>-Force</code> replaces the file with an <b>empty</b> one, and your functions are gone. You need <code>-Force</code> the first time because it also creates the missing folder, so always check with <code>Test-Path</code> first, as in the code above. Profile not loading at all? In Windows PowerShell 5.1 the execution policy may be <code>Restricted</code>, which blocks profiles too.',

    quiz: [
      { q: '<code>$PROFILE</code> shows a path, but <code>notepad $PROFILE</code> says it cannot find the file. Why?',
        options: ['PowerShell is broken', 'The path is known, but nobody has created the file yet', 'You must be administrator', 'Profiles only work in 5.1'], answer: 1,
        why: '<code>$PROFILE</code> only tells you where the file <b>would</b> be. PowerShell does not create it for you: use <code>New-Item</code> first.' },
      { q: 'Your function is in <code>$PROFILE</code> of PowerShell 7. You open Windows PowerShell 5.1 and it is missing. Why?',
        options: ['5.1 has no profiles', 'You must restart the PC', 'Functions only work in PowerShell 7', 'The two versions read profiles from different folders'], answer: 3,
        why: 'By default, 7 uses <code>Documents\\PowerShell</code> and 5.1 uses <code>Documents\\WindowsPowerShell</code>. Each needs its own file.' },
      { q: 'New windows suddenly take six seconds to open. What do you try first?',
        options: ['Start pwsh -NoProfile and compare', 'Delete the profile', 'Reinstall PowerShell', 'Run . $PROFILE'], answer: 0,
        why: 'If <code>pwsh -NoProfile</code> starts quickly, the time is spent in a profile. Then look for the slow line and move it into a function.' }
    ]
  });
})();
