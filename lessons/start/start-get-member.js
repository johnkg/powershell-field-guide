/* Visual data matches the sandbox's sample folder. Files (not processes) are used in the animation because their
   Name, Length and Extension are plain "Property" members in real PowerShell too. */
(function () {
  const member = (name, type, def, s) => ({ k: 'm-' + name, s: s || '', cells: { Name: name, MemberType: type, Definition: def } });
  const METHODS = [['CopyTo', 'FileInfo CopyTo(string destFileName)'], ['Delete', 'void Delete()']];
  const PROPS = [
    ['Directory', 'DirectoryInfo Directory {get;}'], ['Extension', 'string Extension {get;}'], ['FullName', 'string FullName {get;}'],
    ['LastWriteTime', 'datetime LastWriteTime {get;set;}'], ['Length', 'long Length {get;}'], ['Name', 'string Name {get;}']
  ];
  const methods = (s) => METHODS.map((m) => member(m[0], 'Method', m[1], s));
  const props = (hot) => PROPS.map((m) => member(m[0], 'Property', m[1], m[0] === hot ? 'hot' : ''));
  const ofDir = (name) => ({ k: 'd-' + name, cells: { Name: name, MemberType: 'Property', Definition: PROPS.find((p) => p[0] === name)[1] } });
  const file = (name, len) => ({ k: 'f-' + name, cells: { Name: name, Extension: '.log', Length: len } });

  PSG.lesson({
    id: 'start-get-member',

    lead: 'Pipe anything to <code>Get-Member</code> and it tells you what the object is (its type), what it knows (properties) and what it can do (methods). It is the fastest way to stop guessing.',
    why: 'The columns on screen are only a small part of each object. If you guess a property name and get it wrong, <code>Where-Object</code> and <code>Sort-Object</code> do not warn you: a filter usually just finds nothing, and you may believe there was nothing to find. <code>Get-Member</code> shows you the real names first.',

    visual: {
      steps: [
        { title: 'Get-ChildItem -Filter app.log', cols: ['Mode', 'LastWriteTime', 'Length', 'Name'],
          weights: { Mode: 0.7, LastWriteTime: 1.4, Length: 0.8, Name: 1.24, MemberType: 0.86, Definition: 1.8 },
          rows: [{ k: 'app', cells: { Mode: '-a---', LastWriteTime: '2026-12-22 08:01', Length: 48213, Name: 'app.log' } }],
          caption: 'One file on screen, four columns. It looks like that is all there is to know about it.' },
        { title: 'Get-ChildItem -Filter app.log | Get-Member', cols: ['Name', 'MemberType', 'Definition'], rows: methods().concat(props()),
          note: 'TypeName: System.IO.FileInfo (a real file object has more members than these 8)',
          caption: '<code>Get-Member</code> flips the object open. Now each row is one <b>member</b>: a property (something it knows) or a method (something it can do).' },
        { title: '... | Get-Member -MemberType Property', hot: 'MemberType', rows: methods('drop').concat(props()), note: 'methods are left out',
          caption: '<code>-MemberType Property</code> leaves out the methods (and a few special kinds of property), because you filter and sort on properties.' },
        { hot: 'Name', rows: props('Extension'), note: 'Extension was never on screen, but it was always there',
          caption: 'Here is a useful one: <code>Extension</code>. The normal listing never showed it.' },
        { title: "Get-ChildItem | Where-Object Extension -eq '.log' | Select-Object Name, Extension, Length", cols: ['Name', 'Extension', 'Length'], hot: 'Extension',
          rows: [file('app.log', 48213), file('error.log', 9120)], note: null,
          caption: 'Now you can filter on a name you <b>know</b> exists. No guessing, and no silent empty result.' },
        { title: 'Get-ChildItem | Get-Member -MemberType Property', cols: ['Name', 'MemberType', 'Definition'], hot: '',
          rows: [{ k: 'h-dir', head: 'TypeName: System.IO.DirectoryInfo' }].concat(['Extension', 'FullName', 'LastWriteTime', 'Name'].map(ofDir), [{ k: 'h-file', head: 'TypeName: System.IO.FileInfo' }], props('Length')),
          note: '9 items in, 2 lists out (lists trimmed)',
          caption: 'Nine items go in (2 folders, 7 files), but only two lists come out: one per <b>type</b>, not one per item. Only files have <code>Length</code>.' }
      ],
      interval: 2400
    },

    sandbox: {
      title: 'Try it: open up some objects',
      suggest: ['Get-Process | Get-Member', 'Get-ChildItem | Get-Member', 'Get-Service | Get-Member', '-MemberType Property', '-MemberType Method', "'hello' | Get-Member"],
      missions: [
        { text: 'First, guess. Look for processes using more than 100 MB by filtering on a property called <code>Memory</code>. Notice: no error, and no results.', hint: 'Get-Process | Where-Object Memory -gt 100MB',
          test: (e) => e.ok && e.has('Get-Process') && e.has('Where-Object') && /\bMemory\b/i.test(e.line) && e.out.length === 0 },
        { text: 'Now ask instead of guessing: list the members of a process. Can you spot the memory property?', hint: 'Get-Process | Get-Member',
          test: (e) => e.ok && e.has('Get-Member') && e.out.some((m) => m.Name === 'Kill') && e.out.some((m) => m.Name === 'WS') },
        { text: 'It is <code>WS</code> (short for "working set"), counted in bytes. Keep the processes using more than <code>300MB</code>.', hint: 'Get-Process | Where-Object WS -gt 300MB',
          test: (e) => e.ok && e.has('Where-Object') && /\bWS\b/i.test(e.line) && e.out.map((o) => o.Name).sort().join() === 'Code,chrome' },
        { text: 'What can a process <i>do</i>? List only its methods.', hint: 'Get-Process | Get-Member -MemberType Method',
          test: (e) => e.ok && e.has('Get-Member') && e.out.some((m) => m.Name === 'Kill') && e.out.every((m) => m.MemberType === 'Method') },
        { text: 'List only the properties of the files (not the folders) in this folder.', hint: 'Get-ChildItem -File | Get-Member -MemberType Property',
          test: (e) => e.ok && e.has('Get-Member') && e.out.some((m) => m.Name === 'Extension') && e.out.every((m) => m.MemberType === 'Property' && m.__tn === 'System.IO.FileInfo') },
        { text: 'Pipe the whole folder, files <b>and</b> folders, to <code>Get-Member</code>. Nine items go in. How many lists come out?', hint: 'Get-ChildItem | Get-Member',
          test: (e) => e.ok && e.has('Get-Member') && ['System.IO.FileInfo', 'System.IO.DirectoryInfo'].every((t) => e.out.some((m) => m.__tn === t)) },
        { text: 'Check one name on that same mix: which type has a member called <code>Length</code>?', hint: 'Get-ChildItem | Get-Member -Name Length',
          test: (e) => e.ok && e.has('Get-Member') && e.stages[0].out === 9 && e.out.length === 1 && e.out[0].Name === 'Length' && e.out[0].__tn === 'System.IO.FileInfo' },
        { text: 'Even plain text is an object. Look inside the string <code>\'hello\'</code>, then try a method you find, like <code>\'hello\'.ToUpper()</code>.', hint: "'hello' | Get-Member",
          test: (e) => e.ok && e.has('Get-Member') && e.out.some((m) => m.Name === 'ToUpper' && m.__tn === 'System.String') }
      ]
    },

    code: [
      { label: 'Guessing (finds nothing)', lang: 'ps', src: `# there is no property called Memory, so every process fails the test
# PowerShell shows no error, just an empty result
Get-Process | Where-Object Memory -gt 100MB` },
      { label: 'Asking first', lang: 'ps', src: `# 1. ask what a process has: the list includes WS (memory in bytes)
Get-Process | Get-Member

# 2. filter on the real name
Get-Process | Where-Object WS -gt 100MB` },
      { label: 'Array vs its items', lang: 'ps', src: `$files = Get-ChildItem -File

# piping sends the items one by one: you see the members of a file
$files | Get-Member

# -InputObject hands over the array itself: you see the members of the array
# (not available in the sandbox)
Get-Member -InputObject $files` }
    ],

    tips: [
      'Want names <b>and</b> values? Use <code>Get-Process -Name pwsh | Select-Object *</code>. <b>Why</b> <code>Get-Member</code> shows which properties exist, but not what is in them. Seeing a real value often makes the meaning clear.',
      'Use <code>-MemberType Properties</code> (with an s) to get every kind of property. <b>Why</b> some properties are listed as <code>AliasProperty</code> or <code>ScriptProperty</code>. For a process that includes <code>Name</code>, <code>WS</code> and <code>CPU</code>, so <code>-MemberType Property</code> would hide them.',
      'Read the <code>TypeName</code> line at the top. <b>Why</b> it is the exact name to search for on the web, for example <code>System.IO.FileInfo</code>, and it tells you when a command returned something you did not expect.',
      'On a plain <code>Property</code> row, look at the end of the definition: <code>{get;}</code> means you can only read it, <code>{get;set;}</code> means you can also change it. <b>Why</b> trying to change a read-only property gives an error, and this tells you before you try.'
    ],

    commands: [
      { cmd: 'Get-Service | Get-Member', why: 'Shows the type, properties and methods of a service, so you know what you can filter on.' },
      { cmd: 'Get-ChildItem -File | Get-Member -MemberType Properties', why: 'Shows every property of a file, so you do not have to read past the methods.' },
      { cmd: 'Get-ChildItem | Get-Member -Name Length', why: 'Checks one name. If nothing comes back, that property does not exist, and a filter on it would give you the wrong answer.' },
      { cmd: 'Get-Process -Name pwsh | Select-Object *', why: 'Shows every property with its value, so you can see what each one really holds.' }
    ],

    gotcha: 'Putting <code>Get-Member</code> after <code>Format-Table</code> or <code>Select-Object</code> and wondering where the properties went. <code>Get-Member</code> describes whatever reaches it. After <code>Format-Table</code> that is screen layout data, and after <code>Select-Object Name</code> it is a new object that only has <code>Name</code>. Pipe the original command straight into <code>Get-Member</code>.',

    quiz: [
      { q: 'A folder holds 2 folders and 7 files. What does <code>Get-ChildItem | Get-Member</code> show?',
        options: ['Nine lists, one per item', 'One list that describes the array', 'Two lists, one for folders and one for files', 'Only the names of the nine items'], answer: 2,
        why: '<code>Get-Member</code> describes each different <b>type</b> once. Folders are <code>DirectoryInfo</code> and files are <code>FileInfo</code>, so you get two lists.' },
      { q: 'You run <code>Get-Process | Where-Object Memory -gt 100MB</code> and get nothing. What should you check first?',
        options: ['Whether process objects have a property called <code>Memory</code>', 'Whether the computer is slow', 'Whether you need to run as administrator', 'Whether <code>100MB</code> should be in quotes'], answer: 0,
        why: 'A wrong property name does not cause an error. The value is just empty, and empty is never greater than 100 MB, so no process passes. <code>Get-Process | Get-Member</code> shows the real name is <code>WS</code>.' },
      { q: 'In a <code>Get-Member</code> list, what is the difference between a property and a method?',
        options: ['There is none, both are columns', 'A property is for text, a method is for numbers', 'A method can be sorted on, a property cannot', 'A property is something the object knows, a method is something it can do'], answer: 3,
        why: '<code>Name</code> and <code>Id</code> are properties: values you can read, filter and sort on. <code>Kill()</code> is a method: an action you run by adding brackets.' }
    ]
  });
})();
