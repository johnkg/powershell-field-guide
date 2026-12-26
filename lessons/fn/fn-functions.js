/* Left: three scripts, each with its own copy. Right: the same three scripts call one function.
   Rows share y positions; the last step adds a fourth box at the bottom of each lane. */
(function () {
  const Y = [48, 158, 268];
  const NAMES = ['daily.ps1', 'report.ps1', 'check.ps1'];
  const caller = (n, val, s) => ({ k: 'c' + n, x: 120, y: Y[n], w: 220, h: 78, label: NAMES[n], val, s: s || '' });
  const copy = (n, val, s) => ({ k: 'p' + n, x: 450, y: Y[n], w: 270, h: 78, label: 'pasted copy', val, s: s || '' });
  const fn = (val, s) => ({ k: 'fn', x: 450, y: 158, w: 270, h: 110, label: 'Get-BigProcess', val, s: s || '' });
  const each = (f) => [0, 1, 2].map(f);
  const ec = (s) => each((n) => ({ from: 'c' + n, to: 'p' + n, s }));
  const ef = (s) => each((n) => ({ from: 'c' + n, to: 'fn', s }));
  const step = (nodes, edges, meters) => ({ h: 420, nodes, edges: edges || [], meters: meters || [] });
  const m = (value, tone) => [{ label: 'places to change', value, tone }];

  const need = ['top 5', 'top 5', 'top 10'];
  const first = ['-First 5', '-First 5', '-First 10'];
  const call = ['(no -Top)', '(no -Top)', '-Top 10'];

  PSG.lesson({
    id: 'fn-functions',

    lead: 'A function is a command you make yourself. You give a piece of code a name, such as <code>Get-BigProcess</code>, and list the parts that may change as <b>parameters</b>. After that you call it like any other command.',
    why: 'If you copy the same line into five scripts, a mistake in it now lives in five places. You fix four, forget one, and that script keeps giving wrong answers. With a function there is one place to fix.',

    visual: {
      lanes: [
        { label: 'Copy and paste', type: 'flow', steps: [
          step(each((n) => caller(n, need[n], 'hot'))),
          step(each((n) => caller(n, need[n])).concat(each((n) => copy(n, 'whole line', 'hot'))), ec('pulse')),
          step(each((n) => caller(n, need[n])).concat(each((n) => copy(n, first[n]))), ec('')),
          step(each((n) => caller(n, n === 2 ? 'no Id' : 'has Id', n === 2 ? 'bad' : 'ok')).concat(each((n) => copy(n, n === 2 ? 'forgotten' : 'changed', n === 2 ? 'bad' : 'ok'))), ec(''), m('3', 'bad')),
          step(each((n) => caller(n, n === 2 ? 'no Id' : 'has Id', n === 2 ? 'bad' : 'ok')).concat(each((n) => copy(n, n === 2 ? 'forgotten' : 'changed', n === 2 ? 'bad' : 'ok')), [{ k: 'end', x: 300, y: 375, w: 330, h: 74, label: 'next script', val: 'copy number 4', s: 'hot' }]), ec('dim'), m('4', 'bad'))
        ] },
        { label: 'One function', type: 'flow', steps: [
          step(each((n) => caller(n, need[n], 'hot'))),
          step(each((n) => caller(n, need[n])).concat([fn('written once', 'hot')]), ef('dim')),
          step(each((n) => caller(n, call[n])).concat([fn('$Top = 5', 'hot')]), ef('pulse')),
          step(each((n) => caller(n, 'has Id', 'ok')).concat([fn('changed once', 'ok')]), ef(''), m('1', 'good')),
          step(each((n) => caller(n, 'has Id', 'ok')).concat([fn('changed once', 'ok'), { k: 'end', x: 300, y: 375, w: 330, h: 74, label: 'tools.ps1', val: 'keeps the function', s: 'hot' }]), ef('dim').concat([{ from: 'end', to: 'fn', s: 'pulse' }]), m('1', 'good'))
        ] }
      ],
      captions: [
        'Three scripts need the same thing: the programs using the most memory. Two want the top 5 and one wants the top 10.',
        'Left: each script gets its own pasted copy of the line. Right: the line is written once and gets a name, <code>Get-BigProcess</code>.',
        'Left: you edit the number inside a copy. Right: a script passes <code>-Top 10</code>, and the two that pass nothing get the default, 5.',
        'Later you want the <code>Id</code> column too. Left: three copies to change, and one was forgotten. Right: one change, and all three scripts have it.',
        'Left: the next script means yet another copy. Right: the function is saved in a file, <code>tools.ps1</code>, and each script loads it from there with one line.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: retype it', lang: 'ps', src: `# the same line again and again, only the number changes
Get-Process | Sort-Object -Property WS -Descending | Select-Object -First 5 -Property Name, WS
Get-Process | Sort-Object -Property WS -Descending | Select-Object -First 5 -Property Name, WS
Get-Process | Sort-Object -Property WS -Descending | Select-Object -First 10 -Property Name, WS` },
      { label: 'After: a function', lang: 'ps', src: `function Get-BigProcess {
    param(
        [int]$Top = 5        # a whole number; 5 if you do not say
    )

    Get-Process |
        Sort-Object -Property WS -Descending |
        Select-Object -First $Top -Property Name, WS
}

Get-BigProcess               # top 5
Get-BigProcess -Top 10       # top 10` },
      { label: 'Keep it', lang: 'ps', src: `# 1. For yourself: put the function in your profile, which runs when PowerShell starts.
#    Create the file only if it is not there yet, then open it and paste the function in.
if (-not (Test-Path -Path $PROFILE)) {
    New-Item -ItemType File -Path $PROFILE -Force
}
notepad $PROFILE

# 2. For scripts: save the function in tools.ps1, next to the script that needs it.
#    Then load it at the top of that script: a dot, a space, the path.
. "$PSScriptRoot\\tools.ps1"
Get-BigProcess -Top 10` }
    ],

    tips: [
      'Name it <b>Verb-Noun</b>, with a verb from <code>Get-Verb</code> and a singular noun. <b>Why</b> people can guess what it does, and it turns up in searches such as <code>Get-Command -Noun BigProcess</code>.',
      'Give each parameter a type, such as <code>[int]</code>. <b>Why</b> if somebody types <code>-Top abc</code>, PowerShell refuses before your code runs, with an error that names the parameter.',
      'Give a parameter a default when one value fits most of the time. <b>Why</b> the everyday call stays short, and you can still change the value when you need to.',
      'Call it like a command: <code>Get-BigProcess -Top 10</code>, with spaces and no brackets. <b>Why</b> in many languages you write <code>name(1, 2)</code>, but here <code>(1, 2)</code> is one list, so both numbers go to the first parameter.',
      'Before you pick a name, check that <code>Get-Command</code> does not find it. <b>Why</b> a function wins over a cmdlet with the same name. A function called <code>Get-Process</code> would hide the real one in that window.'
    ],

    commands: [
      { cmd: '. .\\tools.ps1', why: 'Loads the functions from a file into your window. The dot at the front makes them stay. If running scripts is blocked on your PC, see the lesson on execution policy.' },
      { cmd: 'Get-Command -Name Get-BigProcess', why: 'Checks that your function is loaded. An error here means that this window does not know it yet.' },
      { cmd: '(Get-Command -Name Get-BigProcess).Definition', why: 'Prints the code inside your function, so you can see which version is loaded after you edit the file.' }
    ],

    gotcha: 'Running <code>.\\tools.ps1</code> and then getting "not recognized" for the function inside it. A script normally runs in its own space, and its functions disappear when it ends. Add a dot and a space in front, <code>. .\\tools.ps1</code>, and they stay. Even then they only last until you close the window, just like a function you type at the prompt.',

    quiz: [
      { q: 'A function starts with <code>param([int]$Top = 5)</code>. What is <code>$Top</code> when you call the function without <code>-Top</code>?',
        options: ['Empty', '0', '5', 'PowerShell stops and asks you for it'], answer: 2,
        why: 'The value after the equals sign is the default. It is used when the caller does not give one.' },
      { q: 'You type a function at the prompt and it works. You close the window and open a new one. What now?',
        options: ['It is gone, unless you saved it in a file or your profile', 'It is still there, PowerShell saves functions', 'It works, but without its parameters', 'It only works in the folder where you made it'], answer: 0,
        why: 'A function you type belongs to that session and ends with it. Put it in <code>$PROFILE</code>, or in a <code>.ps1</code> file that you load, to have it again.' },
      { q: '<code>tools.ps1</code> contains <code>Get-BigProcess</code>. Which line lets you use the function at the prompt afterwards?',
        options: ['<code>.\\tools.ps1</code>', '<code>Get-Content .\\tools.ps1</code>', '<code>pwsh -File .\\tools.ps1</code>', '<code>. .\\tools.ps1</code>'], answer: 3,
        why: 'The dot and the space in front run the file in your current session, so the function stays. The first and third run it somewhere separate, and <code>Get-Content</code> only shows the text.' }
    ]
  });
})();
