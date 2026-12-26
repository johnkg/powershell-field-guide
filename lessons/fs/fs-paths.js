/* Lanes: gluing strings with + vs the path cmdlets. Parameter names are left out in the animation to keep lines short; the code tabs use them. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const PROMPT = 'PS> ', LINUX = 'PS /home/ana> ';
  const D1 = cmd("$dir = 'C:\\demo\\logs'"), D2 = cmd("$dir = 'C:\\demo\\logs\\'");
  const GOOD = "'C:\\demo\\logs\\dec.log'";

  PSG.lesson({
    id: 'fs-paths',

    lead: '<code>Join-Path</code> puts folder and file names together with the right separator, <code>Split-Path</code> takes a path apart, and <code>Test-Path</code> tells you whether something is really there.',
    why: 'Glue paths together with <code>+</code> and one missing backslash turns <code>logs</code> and <code>dec.log</code> into <code>logsdec.log</code>. Your script then cannot find the file, or writes a new one in the wrong folder without a word. The path cmdlets handle the separators, so you do not have to count them.',

    visual: {
      lanes: [
        { label: 'Glue strings with +', type: 'terminal', steps: [
          { h: 275, title: 'pwsh', prompt: PROMPT, add: [D1, cmd("$a = $dir + 'dec.log'"), cmd('$a'), out('C:\\demo\\logsdec.log', 'err'), cmd('Test-Path $a'), out('False', 'err')] },
          { clear: true, add: [D2, cmd("$a = $dir + '\\dec.log'"), cmd('$a'), out('C:\\demo\\logs\\\\dec.log', 'warn'), cmd('Test-Path $a'), out('True', 'ok')] },
          { add: [cmd('$a -eq ' + GOOD), out('False', 'err')] },
          { add: [cmd("$a.Split('\\')[3]"), out('(an empty string)', 'err')] },
          { clear: true, title: 'pwsh on Linux', prompt: LINUX, add: [cmd("$HOME + '\\logs\\dec.log'"), out('/home/ana\\logs\\dec.log', 'err')] }
        ] },
        { label: 'Path cmdlets', type: 'terminal', steps: [
          { h: 275, title: 'pwsh', prompt: PROMPT, add: [D1, cmd("$b = Join-Path $dir 'dec.log'"), cmd('$b'), out('C:\\demo\\logs\\dec.log', 'ok'), cmd('Test-Path $b'), out('True', 'ok')] },
          { clear: true, add: [D2, cmd("$b = Join-Path $dir '\\dec.log'"), cmd('$b'), out('C:\\demo\\logs\\dec.log', 'ok'), cmd('Test-Path $b'), out('True', 'ok')] },
          { add: [cmd('$b -eq ' + GOOD), out('True', 'ok')] },
          { add: [cmd('Split-Path $b -Leaf'), out('dec.log', 'ok'), cmd('Split-Path $b -Parent'), out('C:\\demo\\logs', 'ok')] },
          { clear: true, title: 'pwsh on Linux', prompt: LINUX, add: [cmd("Join-Path $HOME 'logs' 'dec.log'"), out('/home/ana/logs/dec.log', 'ok')] }
        ] }
      ],
      captions: [
        'The folder has no backslash at the end. Gluing with <code>+</code> gives a file name that does not exist. <code>Join-Path</code> adds the missing backslash.',
        'This time both parts bring a backslash. Glued, you get two in a row. Windows usually still opens the file, so the mistake hides. <code>Join-Path</code> keeps just one.',
        'The doubled backslash bites when you compare paths as text: the same file, but <code>-eq</code> says <code>False</code>.',
        'It also breaks counting pieces: the 4th piece is now empty instead of the file name. <code>Split-Path</code> takes <code>-Leaf</code> for the last part and <code>-Parent</code> for the folder.',
        'On Linux the separator is <code>/</code>. The glued path mixes both kinds, and many Linux programs treat <code>\\</code> as part of a name. <code>Join-Path</code> uses the right one for the system it runs on.'
      ],
      interval: 2800
    },

    code: [
      { label: 'Before: glue it', lang: 'ps', src: `# works or breaks depending on how $folder happens to end
$folder = 'C:\\demo\\logs'
$file   = $folder + 'dec.log'      # C:\\demo\\logsdec.log

Get-Content -Path $file            # error: cannot find path` },
      { label: 'After: join, test, read', lang: 'ps', src: `$folder = 'C:\\demo\\logs'
$file   = Join-Path -Path $folder -ChildPath 'dec.log'

if (Test-Path -Path $file -PathType Leaf) {
    Get-Content -Path $file
}
else {
    Write-Warning "No log found at $file"
}` },
      { label: 'Files next to your script', lang: 'ps', src: `# save this in a .ps1 file
# $PSScriptRoot is the folder the script is saved in
$config = Join-Path -Path $PSScriptRoot -ChildPath 'config.json'
Get-Content -Path $config -Raw` },
      { label: 'Three parts or more', lang: 'ps', src: `# PowerShell 7: just keep adding parts
Join-Path -Path 'C:\\demo' -ChildPath 'logs' -AdditionalChildPath '2026', 'dec.log'
# C:\\demo\\logs\\2026\\dec.log

# Windows PowerShell 5.1 takes two parts, so join twice
Join-Path -Path (Join-Path -Path 'C:\\demo' -ChildPath 'logs') -ChildPath 'dec.log'
# C:\\demo\\logs\\dec.log` }
    ],

    tips: [
      'Build paths with <code>Join-Path</code>, even when gluing seems to work. <b>Why</b> whether <code>+</code> works depends on how the folder text ends, and that changes as soon as somebody types it a little differently.',
      'In a script, start from <code>$PSScriptRoot</code>, not from <code>.\\config.json</code>. <b>Why</b> <code>.</code> means the folder you are standing in when you run the script. Run it from somewhere else and the file is not there.',
      'Say what you expect: <code>Test-Path -PathType Leaf</code> for a file, <code>-PathType Container</code> for a folder. <b>Why</b> plain <code>Test-Path</code> says <code>True</code> for both, so a folder called <code>backup</code> would pass as your file.',
      'Get a name without its ending with <code>Split-Path -LeafBase</code>, or just the ending with <code>-Extension</code>. <b>Why</b> you do not have to cut at the dot yourself, which goes wrong with names like <code>v1.2.zip</code>. Both need PowerShell 6 or later.'
    ],

    commands: [
      { cmd: "Join-Path -Path $HOME -ChildPath 'logs'", why: 'Gives a path that fits whoever runs it, instead of one with your user name typed into it.' },
      { cmd: "Split-Path -Path 'C:\\demo\\logs\\dec.log' -Leaf", why: 'Returns <code>dec.log</code>. It works on the text of the path, so the file does not even have to exist.' },
      { cmd: "Test-Path -Path 'C:\\demo\\logs' -PathType Container", why: 'Checks that the folder is there before you write into it, so you can create it first if it is missing.' },
      { cmd: "Join-Path -Path 'C:\\demo' -ChildPath '*.log' -Resolve", why: 'Joins the path and looks it up, so you get the full path of every match.' }
    ],

    gotcha: 'Testing a line with <code>$PSScriptRoot</code> by pasting it into the prompt. There is no script running, so <code>$PSScriptRoot</code> is empty and <code>Join-Path</code> stops with an error. Save the file and run it. Also, without <code>-Resolve</code>, <code>Join-Path</code> only builds the path: the file may not exist. That is what <code>Test-Path</code> is for.',

    quiz: [
      { q: '<code>$dir</code> is <code>C:\\demo\\logs</code>. What does <code>$dir + \'dec.log\'</code> give you?',
        options: ['<code>C:\\demo\\logs\\dec.log</code>', 'An error', '<code>C:\\demo\\dec.log</code>', '<code>C:\\demo\\logsdec.log</code>'], answer: 3,
        why: '<code>+</code> just sticks the two texts together. It does not know they are paths, so nothing adds the missing backslash.' },
      { q: 'Your script reads <code>config.json</code>, which sits next to it. Which path works from any folder?',
        options: ['<code>\'.\\config.json\'</code>', '<code>Join-Path -Path $PSScriptRoot -ChildPath \'config.json\'</code>', '<code>\'config.json\'</code>', '<code>Join-Path -Path $PWD -ChildPath \'config.json\'</code>'], answer: 1,
        why: '<code>$PSScriptRoot</code> is the folder the script is saved in. The other three all depend on the folder you happen to be in when you run it.' },
      { q: 'What does <code>Split-Path -Path \'C:\\demo\\logs\\dec.log\' -Parent</code> return?',
        options: ['<code>dec.log</code>', '<code>logs</code>', '<code>C:\\demo\\logs</code>', '<code>C:\\</code>'], answer: 2,
        why: '<code>-Parent</code> returns everything except the last part. For just <code>logs</code>, run <code>Split-Path -Leaf</code> on that answer.' }
    ]
  });
})();
