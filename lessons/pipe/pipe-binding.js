/* One object arrives, PowerShell tries the parameters in order. Left: plain text. Right: an object with a Name property.
   The meters are a short form of what Trace-Command -Name ParameterBinding prints. */
(function () {
  const POS = { src: { x: 300, y: 50, w: 520, h: 74 }, val: { x: 150, y: 190, w: 280, h: 78 }, name: { x: 450, y: 190, w: 280, h: 78 }, res: { x: 300, y: 330, w: 420, h: 74, shape: 'pill' } };
  const node = (k, label, val, s) => Object.assign({ k, label, val, s: s || '' }, POS[k]);
  const TONE = { no: 'bad', yes: 'good', 'yes, wrong': 'warn' };
  const log = (byValue, byName) => [['by value', byValue], ['by property', byName]].map(([label, value]) => ({ label, value, tone: TONE[value] || '' }));
  // each part is [label, value, state]; hit = the box the object is sent to right now
  const bind = (src, val, name, res, hit, meters) => ({
    h: 380,
    nodes: [node('src', ...src), node('val', '-InputObject', ...val), node('name', '-Name', ...name), node('res', ...res)],
    edges: ['val', 'name'].map((k) => ({ from: 'src', to: k, s: hit === k ? 'pulse' : 'dim' }))
      .concat(['val', 'name'].map((k) => ({ from: k, to: 'res', s: hit === 'res-' + k ? 'pulse' : 'dim' }))),
    meters
  });
  const TEXT = ["'pwsh' | Get-Process", 'text', 'hot'], APP = ['$app | Get-Process', "Name = 'pwsh'", 'hot'];
  const WAIT = ['Get-Process', '...', 'dim'];

  const procs = (e, ...names) => e.out.length === names.length && names.every((n) => e.out.some((o) => o && o.Name === n && o.Id));
  const cannotBind = (e) => /input object cannot be bound/i.test(e.err || '') && !e.out.length;
  const piped = (e) => e.stages.length > 1;

  PSG.lesson({
    id: 'pipe-binding',

    lead: 'When you pipe something into a command, PowerShell has to find a <b>parameter</b> for it. It tries two ways: <b>by value</b> (the whole object has the right type) and <b>by property name</b> (the object has a property with the same name as the parameter).',
    why: 'This is why <code>\'BITS\' | Get-Service</code> works and <code>\'pwsh\' | Get-Process</code> is an error, although they look the same. If you know the two ways, you can see why a pipe fails and repair it in a minute, instead of trying things until one works.',

    visual: {
      lanes: [
        { label: 'You pipe text', type: 'flow', steps: [
          bind(TEXT, ['wants a process'], ['wants a Name'], WAIT, '', log('?', '?')),
          bind(TEXT, ['not a process', 'bad'], ['wants a Name'], WAIT, 'val', log('no', '?')),
          bind(TEXT, ['not a process', 'bad'], ['has no Name', 'bad'], WAIT, 'name', log('no', 'no')),
          bind(TEXT, ['not a process', 'bad'], ['has no Name', 'bad'], ['error', 'cannot be bound', 'bad'], '', log('no', 'no')),
          bind(["'BITS' | Get-Service", 'text', 'hot'], ['not a service', 'dim'], ['takes text: BITS', 'ok'], ['Get-Service', 'service BITS', 'ok'], 'res-name', log('yes', 'not needed')),
          { h: 380, nodes: [node('src', "'pwsh' | ForEach-Object", '$_ is the text', 'hot'), Object.assign(node('name', 'Get-Process -Name $_', 'you fill it in', 'ok'), { x: 300, w: 520 }), node('res', 'Get-Process', 'process pwsh', 'ok')],
            edges: [{ from: 'src', to: 'name' }, { from: 'name', to: 'res', s: 'pulse' }], meters: [{ label: 'from the pipe', value: 'not needed', tone: 'good' }] }
        ] },
        { label: 'You pipe an object', type: 'flow', steps: [
          bind(APP, ['wants a process'], ['wants a Name'], WAIT, '', log('?', '?')),
          bind(APP, ['not a process', 'bad'], ['wants a Name'], WAIT, 'val', log('no', '?')),
          bind(APP, ['not a process', 'dim'], ['Name: pwsh', 'ok'], WAIT, 'name', log('no', 'yes')),
          bind(APP, ['not a process', 'dim'], ['Name: pwsh', 'ok'], ['Get-Process', 'process pwsh', 'ok'], 'res-name', log('no', 'yes')),
          bind(['Get-Service BITS | Get-Process', "Name = 'BITS'", 'hot'], ['not a process', 'dim'], ['Name: BITS', 'hot'], ['error', 'no process BITS', 'bad'], 'res-name', log('no', 'yes, wrong')),
          bind(['$app | Get-Process -Name Code', "Name = 'pwsh'", 'hot'], ['not a process', 'bad'], ['in use: Code', 'bad'], ['error', 'cannot be bound', 'bad'], '', log('no', 'no'))
        ] }
      ],
      captions: [
        'Both lines ask for the process <code>pwsh</code>. Left: a piece of text. Right: <code>$app</code>, an object with a property <code>Name</code>. <code>Get-Process</code> can take pipe input in <code>-InputObject</code> or <code>-Name</code> (and in <code>-Id</code>, not shown).',
        'First try, <b>by value</b>: is the thing itself what <code>-InputObject</code> wants, a process object? Both times no.',
        'Second try, <b>by property name</b>: does it have a property called <code>Name</code>? The text has none. The object has one, and its value fits.',
        'Left: PowerShell also tried to turn the text into a process, and that is not possible. No parameter fits, so you get an error. Right: it works.',
        'Left: <code>Get-Service</code> also takes a name <b>by value</b>, so here plain text is fine. Right: a trap. The <b>service</b> name BITS lands in <code>-Name</code>, but no process has that name.',
        'Left: the repair. <code>ForEach-Object</code> lets you put the text where you want it. Right: you typed <code>-Name</code> yourself, so the pipe cannot use it any more, and the object has no place left.'
      ],
      interval: 3400
    },

    sandbox: {
      title: 'Try it: will the pipe fit?',
      setup: ["$apps = [pscustomobject]@{ App = 'notepad' }, [pscustomobject]@{ App = 'Code' }"],
      suggest: ["'BITS' | Get-Service", "'pwsh' | Get-Process", "[pscustomobject]@{ Name = 'pwsh' }", '$apps', "@{ Name = 'Name'; Expression = { $_.App } }"],
      missions: [
        { text: 'Pipe the text <code>\'BITS\'</code> into <code>Get-Service</code>. It works: <code>-Name</code> takes text by value here.', hint: "'BITS' | Get-Service",
          test: (e) => e.ok && piped(e) && e.has('Get-Service') && /BITS/i.test(e.line) && e.out.length === 1 && e.out[0].Name === 'BITS' },
        { text: 'Now pipe the text <code>\'pwsh\'</code> into <code>Get-Process</code>. It looks the same, but you get an error. Read what it says.', hint: "'pwsh' | Get-Process",
          test: (e) => cannotBind(e) && e.has('Get-Process') && /pwsh/i.test(e.line) && !/-Name\b/i.test(e.line) },
        { text: 'Repair it: start with <code>\'pwsh\' |</code> again, but use <code>ForEach-Object</code> and put the text in <code>-Name</code> yourself. The text is in <code>$_</code>.', hint: "'pwsh' | ForEach-Object { Get-Process -Name $_ }",
          test: (e) => e.ok && procs(e, 'pwsh') && /\|\s*(ForEach-Object\b|foreach\b|%)/i.test(e.line) },
        { text: 'Another way: do not pipe text, pipe an object that has a <code>Name</code>. Make one with <code>[pscustomobject]@{ Name = \'pwsh\' }</code> and pipe it straight into <code>Get-Process</code>.', hint: "[pscustomobject]@{ Name = 'pwsh' } | Get-Process",
          test: (e) => e.ok && piped(e) && procs(e, 'pwsh') && e.has('Get-Process') && /@\{[^}]*\bName\b/i.test(e.line) && !e.has('ForEach-Object') },
        { text: 'A trap: get the service <code>BITS</code> and pipe it into <code>Get-Process</code>. The pipe <b>fits</b>, because a service has a <code>Name</code> too. Which process does it look for?', hint: 'Get-Service -Name BITS | Get-Process',
          test: (e) => /process with the name "BITS"/i.test(e.err || '') && piped(e) && e.has('Get-Service') && e.has('Get-Process') },
        { text: 'Pipe <code>\'BITS\'</code> into <code>Get-Service -Name Fax</code>. You typed <code>-Name</code> yourself, so it is in use. What happens to <code>BITS</code>?', hint: "'BITS' | Get-Service -Name Fax",
          test: (e) => cannotBind(e) && e.has('Get-Service') && /BITS/i.test(e.line) && /Fax/i.test(e.line) },
        { text: 'Challenge: <code>\'notes.txt\' | Get-Content</code> is an error, because <code>Get-Content</code> does not take plain text from the pipe. It does take <b>files</b>. Put one command in between, and read the 3 lines. Do not use <code>ForEach-Object</code>.', hint: "'notes.txt' | Get-Item | Get-Content",
          test: (e) => e.ok && e.stages.length > 2 && e.has('Get-Content') && !/ForEach|%/i.test(e.line) && /^\s*['"]/.test(e.line) && e.out.length === 3 && e.out[0] === 'Buy more paper' },
        { text: 'Challenge: <code>$apps</code> has two objects, but the property is called <code>App</code>, so <code>$apps | Get-Process</code> fails. Use <code>Select-Object</code> to make a property called <code>Name</code> from it, then pipe into <code>Get-Process</code>. No <code>ForEach-Object</code>.', hint: "$apps | Select-Object @{ Name = 'Name'; Expression = { $_.App } } | Get-Process",
          test: (e) => e.ok && procs(e, 'notepad', 'Code') && e.has('Select-Object') && e.has('Get-Process') && piped(e) && !e.has('ForEach-Object') }
      ]
    },

    code: [
      { label: 'Before: does not fit', lang: 'ps', src: `# text into Get-Process: no parameter takes it
'pwsh', 'notepad' | Get-Process

# apps.csv has a column called App, not Name
Import-Csv -Path ./apps.csv | Get-Process` },
      { label: 'After: three repairs', lang: 'ps', src: `# 1. no pipe at all: -Name takes a list
Get-Process -Name pwsh, notepad

# 2. put the value in the parameter yourself
Import-Csv -Path ./apps.csv |
    ForEach-Object { Get-Process -Name $_.App }

# 3. give the property the name the parameter has
Import-Csv -Path ./apps.csv |
    Select-Object -Property @{ Name = 'Name'; Expression = { $_.App } } |
    Get-Process` },
      { label: 'Ask the help', lang: 'ps', src: `Get-Help -Name Get-Process -Parameter Name
# look for this line:
#   Accept pipeline input?       True (ByPropertyName)

Get-Help -Name Get-Service -Parameter Name
#   Accept pipeline input?       True (ByPropertyName, ByValue)

# and what do you have? See the type and the properties of your objects:
Import-Csv -Path ./apps.csv | Get-Member` },
      { label: 'Watch it happen', lang: 'ps', src: `Trace-Command -Name ParameterBinding -PSHost -Expression {
    'pwsh' | Get-Process
}

# a long log. These are the lines to look for (sample, shortened):
#   BIND PIPELINE object to parameters: [Get-Process]
#       PIPELINE object TYPE = [System.String]
#       Parameter [InputObject] PIPELINE INPUT ValueFromPipeline NO COERCION
#       Parameter [Name] PIPELINE INPUT ValueFromPipelineByPropertyName NO COERCION
#       Parameter [InputObject] PIPELINE INPUT ValueFromPipeline WITH COERCION
# "coercion" means: try to convert it to the right type` }
    ],

    tips: [
      'Not sure if a pipe will work? Look at "Accept pipeline input?" with <code>Get-Help Get-Process -Parameter Name</code>. <b>Why</b> it tells you which way is open: <code>ByValue</code>, <code>ByPropertyName</code>, both or none. That is faster than guessing.',
      'The same name does not mean the same thing. <b>Why</b> <code>Get-Service | Stop-Process</code> fits, because both sides have a <code>Name</code>. A service and a program with the same name are then mixed up, and you stop the wrong thing. Try it with <code>-WhatIf</code> first.',
      'Files from <code>Get-ChildItem</code> fit into <code>Get-Content</code>, <code>Copy-Item</code> and <code>Remove-Item</code>. <b>Why</b> each file has a property <code>PSPath</code>, and that is a second name (an alias) of the parameter <code>-LiteralPath</code>. So the right file is found, even in another folder.',
      'Use <code>ForEach-Object</code> when nothing fits, but look for a list parameter first. <b>Why</b> <code>ForEach-Object</code> starts the command again for every object. <code>Get-Process -Name pwsh, notepad</code> starts it once.',
      'Look out for a column called <code>ComputerName</code>. <b>Why</b> in Windows PowerShell 5.1, <code>Get-Process</code> and <code>Get-Service</code> have a <code>-ComputerName</code> that takes it from the pipe, so they ask that other computer. PowerShell 7 removed the parameter: it does not use the column, and looks on your own computer.'
    ],

    commands: [
      { cmd: 'Get-Help -Name Get-Service -Parameter *', why: 'Shows every parameter with its "Accept pipeline input?" line, so you can see all the ways in.' },
      { cmd: 'Get-Service -Name BITS | Get-Member -MemberType Properties', why: 'Lists the property names of what you pipe. Compare them with the parameter names of the next command.' },
      { cmd: "Trace-Command -Name ParameterBinding -PSHost -Expression { 'pwsh' | Get-Process }", why: 'Prints every try PowerShell makes. Use it when the help says it should fit, but the result is wrong. It really runs the command, so do not trace something that deletes.' },
      { cmd: "Get-ChildItem -Path *.log | Rename-Item -NewName { \"old-$($_.Name)\" } -WhatIf", why: '<code>-NewName</code> wants text and can take pipe input, so a script block there is worked out again for each object. You save a <code>ForEach-Object</code>.' }
    ],

    gotcha: 'An error with a strange name in it: "Cannot find any service with service name \'@{Service=BITS}\'". Your object has no property <code>Name</code>, it has <code>Service</code>. <code>Get-Service</code> also takes text by value, so PowerShell turns the <b>whole object</b> into text and uses that as the name. When you see <code>@{...}</code> in an error, check the property names first. Rename the property, or use <code>ForEach-Object</code>.',

    quiz: [
      { q: 'Why does <code>\'pwsh\' | Get-Process</code> give an error?',
        options: ['There is no process called pwsh', '<code>Get-Process</code> takes no pipe input at all', 'Its <code>-Name</code> takes a property called Name, not plain text', 'Text cannot go through a pipe'], answer: 2,
        why: 'On <code>Get-Process</code>, <code>-Name</code> works by property name only. Text has no property <code>Name</code>. <code>Get-Service</code> takes a name by value as well, so there it works.' },
      { q: 'A CSV file has a column <code>Service</code>. <code>Import-Csv ./list.csv | Get-Service</code> says it cannot find the services. What helps?',
        options: ['Rename the column to <code>Name</code>', 'Add <code>Format-Table</code> before the pipe', 'Sort the rows by <code>Service</code>', 'Change the column to capital letters'], answer: 0,
        why: 'By property name means that the names have to match, or match an alias of the parameter. With a column <code>Name</code>, each row fits into <code>-Name</code>.' },
      { q: '<code>$app</code> has <code>Name = \'pwsh\'</code>. What does <code>$app | Get-Process -Name Code</code> do?',
        options: ['Shows both processes', 'Shows pwsh, because the pipe wins', 'Shows Code, and says nothing about <code>$app</code>', 'Gives an error, because <code>-Name</code> is in use'], answer: 3,
        why: 'A parameter that you type yourself is not filled from the pipe. The object then has no parameter to go to, and PowerShell says it cannot be bound.' }
    ]
  });
})();
