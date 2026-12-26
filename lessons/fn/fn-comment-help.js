/* Both lanes load a function Get-BigFile. Left has no help block, right has one. All Get-Help output is a shortened sample:
   section names and order follow the real page, the function and its texts are made up for this lesson. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const sample = () => out('(sample, shortened)', 'dim');

  PSG.lesson({
    id: 'fn-comment-help',

    lead: 'Write a comment block with words like <code>.SYNOPSIS</code> and <code>.EXAMPLE</code> in your function, and <code>Get-Help</code> shows it as a real help page, just like for the built-in commands.',
    why: 'You write a function today and need it again in six months. By then you do not remember what the numbers mean or which folder it wants. Without help you must open the file and read the code. With a few comment lines, you or a teammate can ask <code>Get-Help</code> and copy an example that works.',

    visual: {
      lanes: [
        { label: 'No help block', type: 'terminal', steps: [
          { h: 330, title: 'pwsh', prompt: 'PS> ', add: [out('# files.ps1', 'dim'), out('function Get-BigFile {'), out('  param([string]$Path, [int]$MB)'), out('  # (code that finds big files)', 'dim'), out('}')] },
          { clear: true, add: [cmd('. .\\files.ps1'), cmd('Get-Help Get-BigFile'), sample(), out('NAME'), out('  Get-BigFile'), out('SYNTAX'), out('  Get-BigFile [[-Path] <string>]'), out('    [[-MB] <int>]')] },
          { clear: true, add: [cmd('Get-Help Get-BigFile -Examples'), sample(), out('NAME'), out('  Get-BigFile'), out('(no examples)', 'err')] },
          { clear: true, add: [cmd('Get-Help Get-BigFile -Parameter MB'), sample(), out('-MB <int>'), out('(no description)', 'err')] },
          { clear: true, add: [out('# someone reads the code to find out', 'dim'), cmd('Get-Content .\\files.ps1'), out('function Get-BigFile {'), out('...', 'dim')] }
        ] },
        { label: 'With a help block', type: 'terminal', steps: [
          { h: 330, title: 'pwsh', prompt: 'PS> ', add: [out('# files.ps1', 'dim'), out('function Get-BigFile {'), out('  <#', 'ok'), out('  .SYNOPSIS', 'ok'), out('    Finds big files in a folder.', 'ok'), out('  .PARAMETER MB', 'ok'), out('    Smallest size, in megabytes.', 'ok'), out('  .EXAMPLE', 'ok'), out('    Get-BigFile -Path C:\\demo -MB 5', 'ok'), out('  #>', 'ok'), out('  param([string]$Path, [int]$MB)'), out('  # (code that finds big files)', 'dim'), out('}')] },
          { clear: true, add: [cmd('. .\\files.ps1'), cmd('Get-Help Get-BigFile'), sample(), out('NAME'), out('  Get-BigFile'), out('SYNOPSIS'), out('  Finds big files in a folder.', 'ok'), out('SYNTAX'), out('  Get-BigFile [[-Path] <String>]'), out('    [[-MB] <Int32>]')] },
          { clear: true, add: [cmd('Get-Help Get-BigFile -Examples'), sample(), out('NAME'), out('  Get-BigFile'), out('SYNOPSIS'), out('  Finds big files in a folder.'), out('--- EXAMPLE 1 ---'), out('  Get-BigFile -Path C:\\demo -MB 5', 'ok')] },
          { clear: true, add: [cmd('Get-Help Get-BigFile -Parameter MB'), sample(), out('-MB <Int32>'), out('  Smallest size, in megabytes.', 'ok')] },
          { clear: true, add: [out('# copy the example, change it, run it', 'dim'), cmd('Get-BigFile -Path C:\\demo -MB 1'), out('backup.zip', 'ok')] }
        ] }
      ],
      captions: [
        'The same function in a file called <code>files.ps1</code>. The one on the right starts with a comment block between <code>&lt;#</code> and <code>#&gt;</code>. Each part begins with a dot and a keyword.',
        'Load the file with a dot and a space, then ask for help. Left: PowerShell makes a small page by itself, with only the name and the syntax. Right: the page also says what the function does.',
        'Ask for examples. Left: there are none. Right: your <code>.EXAMPLE</code>, ready to copy.',
        'What does <code>-MB</code> mean? Left: the type and some technical details, but not what it is for. Right: your sentence from <code>.PARAMETER MB</code>.',
        'Left: the only way to find out more is to read the code. Right: copy the example, change the number and run it.'
      ],
      interval: 3200
    },

    code: [
      { label: 'Before: only a normal comment', lang: 'ps', src: `# finds big files, size is in MB
function Get-BigFile {
    param(
        [string]$Path = '.',
        [int]$MB = 100
    )

    Get-ChildItem -Path $Path -File -Recurse |
        Where-Object Length -gt ($MB * 1MB)
}` },
      { label: 'After: a help block', lang: 'ps', src: `function Get-BigFile {
    <#
    .SYNOPSIS
    Finds big files in a folder.

    .DESCRIPTION
    Looks in the folder and all its subfolders.
    Returns every file that is bigger than the size you give.

    .PARAMETER Path
    The folder to search. The default is the current folder.

    .PARAMETER MB
    The size in megabytes. The default is 100.

    .EXAMPLE
    Get-BigFile -Path C:\\demo -MB 5

    Finds files bigger than 5 MB in C:\\demo.

    .EXAMPLE
    Get-BigFile | Sort-Object -Property Length -Descending

    Finds big files in the current folder, biggest first.
    #>
    param(
        [string]$Path = '.',
        [int]$MB = 100
    )

    Get-ChildItem -Path $Path -File -Recurse |
        Where-Object Length -gt ($MB * 1MB)
}` },
      { label: 'Where it may go', lang: 'ps', src: `# 1. at the start of the function body
function Get-One {
    <#
    .SYNOPSIS
    Help at the start.
    #>
    'one'
}

# 2. at the end of the function body
function Get-Two {
    'two'
    <#
    .SYNOPSIS
    Help at the end.
    #>
}

<#
.SYNOPSIS
3. Right before the function, with at most one blank line between them.
#>
function Get-Three {
    'three'
}` }
    ],

    tips: [
      'Short on time? Write <code>.SYNOPSIS</code> and one <code>.EXAMPLE</code>. <b>Why</b> those two answer the first questions people have: "what is this?" and "what do I type?".',
      'Put the block inside the function, at the top. <b>Why</b> it moves with the function when you copy it to another file, and no extra blank line can separate them.',
      'Write the default values in the <code>.PARAMETER</code> text. <b>Why</b> <code>Get-Help</code> shows a default only with <code>-Full</code> or <code>-Parameter</code>, and only as it is written in the code. A sentence like "the default is 100 megabytes" is easier to understand.',
      'After the example command, leave a blank line and say in one sentence what it does. <b>Why</b> you can have many <code>.EXAMPLE</code> parts, and the sentence helps the reader pick the right one.',
      'Changed a parameter? Change the help at the same time. <b>Why</b> PowerShell makes the syntax from the code, but your own sentences stay as they are. Help that is wrong is worse than no help, because people trust it.'
    ],

    commands: [
      { cmd: 'Get-Help Get-BigFile -Examples', why: 'Shows your examples. The fastest test that PowerShell found your help block.' },
      { cmd: 'Get-Help Get-BigFile -Full', why: 'Shows every part of the page, so you can read it like a new user would.' },
      { cmd: 'Get-Help Get-BigFile -Parameter MB', why: 'Shows the text of one <code>.PARAMETER</code>. If it is empty, check that the name is spelled the same as in <code>param()</code>.' },
      { cmd: 'Get-Help .\\report.ps1', why: 'Works for a whole script too, when the help block is at the top of the file. Give the path to the script. If a function comes right after the block, leave at least two blank lines between them.' }
    ],

    gotcha: 'One keyword with a typing mistake, such as <code>.SYNOPSYS</code> or <code>.EXAMPLES</code>. PowerShell then ignores the <b>whole block</b>, not just that part, and shows no error. You get the small automatic page again. If your help suddenly disappears, check the word after each dot. The right ones are <code>.EXAMPLE</code> and <code>.PARAMETER</code>, without an <code>S</code> at the end.',

    quiz: [
      { q: 'Your function has no help block. What does <code>Get-Help</code> show for it?',
        options: ['An error: no help found', 'Your code', 'A small page with the name and the syntax', 'Nothing at all'], answer: 2,
        why: 'PowerShell makes that page from the function itself. It knows the parameter names and types, but not what they are for.' },
      { q: 'You write a perfect block, but one line says <code>.EXAMPLES</code>. What happens?',
        options: ['The whole block is ignored', 'Only the examples are missing', 'PowerShell corrects the word', 'The function does not load'], answer: 0,
        why: '<code>.EXAMPLES</code> is not a known keyword, and one unknown keyword makes PowerShell skip the complete block. For three examples, write <code>.EXAMPLE</code> three times.' },
      { q: 'Where does a help block <b>not</b> work for a function?',
        options: ['At the start of the function body', 'At the end of the function body', 'Right before the word <code>function</code>', 'Before the function, with three blank lines between them'], answer: 3,
        why: 'Between the block and the word <code>function</code> there can be at most one blank line. With more, PowerShell does not connect the two.' }
    ]
  });
})();
