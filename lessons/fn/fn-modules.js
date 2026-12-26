/* Left: tools.ps1 is dot-sourced by hand. Right: the same functions as the module ReportTools, loaded by PowerShell itself.
   Both lanes share one layout: what you type (top) -> where the code is (middle) -> what your session gets (bottom). */
(function () {
  const top = (label, val, s) => ({ k: 'top', x: 300, y: 62, w: 400, h: 92, label, val, s: s || '' });
  const mid = (label, val, s) => ({ k: 'mid', x: 300, y: 215, w: 430, h: 92, label, val, s: s || '' });
  const small = (k, x, w, label, val, s) => ({ k, x, y: 215, w, h: 92, label, val, s: s || '' });
  const session = (val, s) => ({ k: 'ses', x: 300, y: 365, w: 430, h: 84, label: 'your session', val, s: s || '', shape: 'pill' });
  const edge = (from, to, s) => ({ from, to, s: s || 'pulse' });
  const step = (nodes, edges, meters) => ({ h: 420, nodes, edges: edges || [], meters: meters || [] });
  const m = (label, value, tone) => [{ label, value, tone: tone || '' }];

  PSG.lesson({
    id: 'fn-modules',

    lead: 'A module is a folder with your functions in a <code>.psm1</code> file, usually with a <code>.psd1</code> file (the <b>manifest</b>) that says what is in it. Put the folder where PowerShell looks for modules, and your functions load by themselves the first time you use one.',
    why: 'With loose <code>.ps1</code> files, every script must know where the file is and load it first. People make copies, a bug is fixed in one copy, and nobody knows which one is right. A module has one place, one version number, and a list of the functions that others may use.',

    visual: {
      lanes: [
        { label: 'Loose script file', type: 'flow', steps: [
          step([top('you type', '. .\\tools.ps1', 'hot'), mid('C:\\scripts', 'tools.ps1'), session('nothing loaded')], [edge('top', 'mid')], m('lines before you start', '1', 'warn')),
          step([top('you type', '. .\\tools.ps1'), mid('C:\\scripts', 'tools.ps1', 'hot'), session('2 functions + $path')], [edge('top', 'mid', 'dim'), edge('mid', 'ses')], m('names added', '3')),
          step([top('you type', '$path'), mid('C:\\scripts', 'tools.ps1', 'dim'), session('your $path is lost', 'bad')], [], m('names added', '3', 'bad')),
          step([top('new window, you type', 'Get-DiskReport', 'hot'), mid('C:\\scripts', 'tools.ps1', 'dim'), session('not recognized', 'bad')], [], m('works', 'no', 'bad')),
          step([top('you fixed a bug in', 'tools.ps1'), small('c1', 105, 180, 'your PC', 'fixed', 'ok'), small('c2', 300, 180, 'server', 'old', 'bad'), small('c3', 495, 180, 'Ana\'s PC', 'old', 'bad'), session('which copy is this?')], [edge('top', 'c1')], m('copies to update', '3', 'bad'))
        ] },
        { label: 'Module', type: 'flow', steps: [
          step([top('you type', 'Get-DiskReport', 'hot'), mid('Modules folder', 'ReportTools'), session('nothing loaded')], [edge('top', 'mid')], m('lines before you start', '0', 'good')),
          step([top('you type', 'Get-DiskReport'), mid('Modules folder', 'ReportTools', 'hot'), session('Get-DiskReport', 'ok')], [edge('top', 'mid', 'dim'), edge('mid', 'ses')], m('names added', '1')),
          step([top('you type', '$path'), mid('stays in ReportTools', 'Format-Size, $path', 'hot'), session('your $path is safe', 'ok')], [], m('names added', '1', 'good')),
          step([top('new window, you type', 'Get-DiskReport', 'hot'), mid('Modules folder', 'ReportTools'), session('Get-DiskReport', 'ok')], [edge('top', 'mid', 'dim'), edge('mid', 'ses')], m('works', 'yes', 'good')),
          step([top('Modules folder', 'ReportTools'), small('v1', 160, 250, 'folder 1.0.0', 'old', 'dim'), small('v2', 440, 250, 'folder 1.1.0', 'fixed', 'ok'), session('uses 1.1.0', 'ok')], [edge('top', 'v2'), edge('v2', 'ses')], m('version', '1.1.0', 'good'))
        ] }
      ],
      captions: [
        'The same functions, stored in two ways. Left: first you load the file yourself, with a dot and its path. Right: you just type the command, and PowerShell looks in the folders listed in <code>$env:PSModulePath</code>.',
        'Left: everything in the file lands in your session: two functions and a variable <code>$path</code>. Right: PowerShell finds <code>Get-DiskReport</code> in the module <code>ReportTools</code>, loads it and runs the command. This is called <b>auto-loading</b>.',
        'Left: the <code>$path</code> from the file has replaced your own <code>$path</code>. Right: the helper <code>Format-Size</code> and the variable stay inside the module. You get only what it <b>exports</b>.',
        'A new window. Left: the function is gone until you load the file again. Right: it works at once, because the module is still in the Modules folder.',
        'You fix a bug. Left: each copy must be found and replaced. Right: each version has a number and can have its own folder. By default PowerShell loads the highest version it finds.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: dot-source a file', lang: 'ps', src: `# at the top of every script that needs the functions
. C:\\scripts\\tools.ps1

Get-DiskReport` },
      { label: 'After: ReportTools.psm1', lang: 'ps', src: `# a helper for this module only
function Format-Size {
    param([long]$Bytes)
    '{0:N1} GB' -f ($Bytes / 1GB)
}

function Get-DiskReport {
    Get-PSDrive -PSProvider FileSystem | ForEach-Object {
        [pscustomobject]@{
            Drive = $_.Name
            Free  = Format-Size -Bytes $_.Free
        }
    }
}

# others get this one; Format-Size stays private
Export-ModuleMember -Function Get-DiskReport` },
      { label: 'Install it with a manifest', lang: 'ps', src: `# your own module folder for PowerShell 7 on Windows
$documents = [Environment]::GetFolderPath('MyDocuments')
$folder = Join-Path -Path $documents -ChildPath 'PowerShell\\Modules\\ReportTools'

$null = New-Item -Path $folder -ItemType Directory -Force
Copy-Item -Path .\\ReportTools.psm1 -Destination $folder

$manifest = @{
    Path              = Join-Path -Path $folder -ChildPath 'ReportTools.psd1'
    RootModule        = 'ReportTools.psm1'
    ModuleVersion     = '1.0.0'
    FunctionsToExport = 'Get-DiskReport'    # names, not '*'
    CmdletsToExport   = @()
    AliasesToExport   = @()
}
New-ModuleManifest @manifest` },
      { label: 'Use it and change it', lang: 'ps', src: `# in any window: no import needed
Get-DiskReport

# you edited the .psm1? Load the new code into this window
Import-Module -Name ReportTools -Force
Get-DiskReport` },
      { label: 'Folders', lang: 'sh', src: `Documents/PowerShell/Modules/            <- PowerShell 7
  ReportTools/
    ReportTools.psd1                     <- the manifest
    ReportTools.psm1                     <- your functions

Documents/WindowsPowerShell/Modules/     <- Windows PowerShell 5.1

# or one folder for each version
  ReportTools/
    1.0.0/   ReportTools.psd1  ReportTools.psm1
    1.1.0/   ReportTools.psd1  ReportTools.psm1` }
    ],

    tips: [
      'Give the folder and the files the same name: <code>ReportTools\\ReportTools.psd1</code> and <code>ReportTools.psm1</code>. <b>Why</b> PowerShell uses the folder name to recognise the module. If no file has that name, auto-loading does not find it.',
      'In <code>FunctionsToExport</code>, write the names of your functions, not <code>\'*\'</code>. <b>Why</b> PowerShell can then read the list from the manifest and does not have to analyse your code to find the commands. That makes command search faster, even for people who never use your module.',
      'After each edit, run <code>Import-Module -Name ReportTools -Force</code>. <b>Why</b> a loaded module stays in memory, so you would keep testing the old code. <code>-Force</code> reloads the functions of the main <code>.psm1</code>. For classes or nested modules, open a new window.',
      'Need it in Windows PowerShell 5.1 too? Put a copy in <code>Documents\\WindowsPowerShell\\Modules</code>. <b>Why</b> each version has its own user folder, and 5.1 does not look in the one for PowerShell 7. OneDrive can move your Documents folder, so ask for the real path as in the code above.',
      'For a new version, edit <code>ModuleVersion</code> in the <code>.psd1</code>. Do not run <code>New-ModuleManifest</code> again on the same file. <b>Why</b> it replaces the file without a warning, so everything you added by hand is lost.'
    ],

    commands: [
      { cmd: 'Get-Module -Name ReportTools -ListAvailable', why: 'Shows whether PowerShell can find your module, with its version and folder. No result means that the folder or a name is wrong.' },
      { cmd: 'Get-Command -Module ReportTools', why: 'Lists what the module gives to others. Use it to check that your helpers are not in the list.' },
      { cmd: 'Import-Module -Name .\\ReportTools\\ReportTools.psd1 -Force', why: 'Loads a module from any folder, so you can test it before you put it in the Modules folder.' },
      { cmd: 'Test-ModuleManifest -Path .\\ReportTools\\ReportTools.psd1', why: 'Checks the manifest and tells you if a file it names is missing.' },
      { cmd: 'Remove-Module -Name ReportTools', why: 'Takes the module out of this window. The files stay on disk, so it can load again the next time you use one of its commands.' }
    ],

    gotcha: 'You add a new function, reload the module, and PowerShell still says it is not recognized. There are two lists, and the function must be in <b>both</b>: <code>Export-ModuleMember</code> in the <code>.psm1</code> and <code>FunctionsToExport</code> in the <code>.psd1</code>. The manifest can only make the list shorter. It cannot add a function that the <code>.psm1</code> does not export. Also check <code>RootModule</code>: if it is missing, the manifest does not know about your <code>.psm1</code>, and nothing is exported.',

    quiz: [
      { q: 'You open a new window and type <code>Get-DiskReport</code>. You did not run <code>Import-Module</code>, but it works. Why?',
        options: ['The function is still in memory from yesterday', 'PowerShell found the module in <code>$env:PSModulePath</code> and loaded it', 'Every <code>.ps1</code> file on the disk is loaded at the start', 'New windows copy the functions of the old window'], answer: 1,
        why: 'This is auto-loading. The first time you use a command, PowerShell looks for it in the module folders and loads the module that has it.' },
      { q: 'You add <code>Get-CpuReport</code> to the <code>.psm1</code> and to <code>Export-ModuleMember</code>, and reload the module. It is still not recognized. What did you most likely forget?',
        options: ['To restart the computer', 'To rename the module folder', 'To delete the old functions', 'To add it to <code>FunctionsToExport</code> in the <code>.psd1</code>'], answer: 3,
        why: 'The manifest filters the list again. A function that is not named in <code>FunctionsToExport</code> stays inside the module.' },
      { q: 'You fixed a bug in the <code>.psm1</code>, but the same window still runs the old code. What should you do?',
        options: ['Run <code>Import-Module</code> with <code>-Force</code>', 'Run <code>New-ModuleManifest</code> again', 'Run <code>Get-Module -ListAvailable</code>', 'Wait until PowerShell notices the change'], answer: 0,
        why: 'The module is already in memory, and PowerShell does not watch the file. <code>-Force</code> loads it again from disk.' }
    ]
  });
})();
