/* Sample settings file is made up. Levels: $cfg = 0, database = 1, backup = 2, schedule = 3 (first one lost at the default -Depth 2). */
(function () {
  const pad = (n, s) => '\u00a0\u00a0'.repeat(n) + s;
  // k, JSON text line, indent, property, value, level (objects only)
  const F = [
    ['root', '{', 0, '$cfg', '{object}', '0'],
    ['name', '"name": "shop",', 1, 'name', 'shop', ''],
    ['db', '"database": {', 1, 'database', '{object}', '1'],
    ['server', '"server": "SQL01",', 2, 'server', 'SQL01', ''],
    ['backup', '"backup": {', 2, 'backup', '{object}', '2'],
    ['keep', '"keep": 14,', 3, 'keep', '14', ''],
    ['sched', '"schedule": {', 3, 'schedule', '{object}', '3'],
    ['day', '"day": "Fri"', 4, 'day', 'Fri', '']
  ];
  const text = F.map((f) => ({ k: f[0], cells: { Text: pad(f[2], f[1]) } })).concat([{ k: 'end', cells: { Text: '} } } }' } }]);
  // over = { key: { v: value, l: level, s: row state, p: property label } }, skip = keys to leave out
  const tree = (over, skip) => F.filter((f) => !(skip || []).includes(f[0])).map((f) => {
    const o = (over || {})[f[0]] || {};
    return { k: f[0], s: o.s || '', cells: { Property: pad(f[2], o.p || f[3]), Value: o.v || f[4], Level: o.l != null ? o.l : f[5] } };
  });
  const cols = ['Property', 'Value', 'Level'];
  const start = [
    { title: 'settings.json (text)', cols: ['Text'], rows: text, note: 'just characters in a file' },
    { title: '$cfg', cols, weights: { Property: 1.35, Value: 1.1, Level: 0.6 }, rows: tree(), note: '4 objects, one inside the other' },
    { title: '$cfg', rows: tree({ keep: { v: '30', s: 'new' } }), note: '$cfg.database.backup.keep = 30' }
  ];

  PSG.lesson({
    id: 'data-json',

    lead: '<code>ConvertFrom-Json</code> turns JSON text into objects you can dot into. <code>ConvertTo-Json</code> turns objects back into text, but by default it only goes 2 levels deep. Anything deeper is squashed into a useless string unless you set <code>-Depth</code>.',
    why: 'Settings files and web APIs love nested JSON. If you read a settings file, change one value and save it with the default depth, the deeper parts of the file are destroyed. The command still finishes, so you may only find out when the app that reads the file breaks.',

    visual: {
      lanes: [
        { label: 'Default (-Depth 2)', type: 'table', steps: start.concat([
          { title: '$cfg | ConvertTo-Json', hot: 'Level', rows: tree({ keep: { v: '30' }, sched: { v: '"@{day=Fri}"', s: 'bad' }, day: { s: 'drop' } }), note: 'levels 0, 1 and 2 kept; level 3 squashed', meters: [{ label: 'objects squashed', value: 1, tone: 'bad' }] },
          { title: '$again (read back)', hot: null, rows: tree({ root: { p: '$again' }, keep: { v: '30' }, sched: { v: '@{day=Fri}', l: 'string', s: 'bad' } }, ['day']), note: '$again.database.backup.schedule.day gives nothing', meters: [{ label: 'values lost', value: 1, tone: 'bad' }] }
        ]) },
        { label: '-Depth 5', type: 'table', steps: start.concat([
          { title: '$cfg | ConvertTo-Json -Depth 5', hot: 'Level', rows: tree({ keep: { v: '30' }, sched: { s: 'new' }, day: { s: 'new' } }), note: 'every level kept', meters: [{ label: 'objects squashed', value: 0, tone: 'good' }] },
          { title: '$again (read back)', hot: null, rows: tree({ root: { p: '$again' }, keep: { v: '30' } }), note: '$again.database.backup.schedule.day gives Fri', meters: [{ label: 'values lost', value: 0, tone: 'good' }] }
        ]) }
      ],
      captions: [
        'Both sides start with the same settings file. Right now it is only text, so there is nothing to dot into.',
        '<code>ConvertFrom-Json</code> builds real objects. The <b>Level</b> column counts how many steps down each object sits, with <code>$cfg</code> itself at level 0.',
        'Change a value by dotting to it: <code>$cfg.database.backup.keep = 30</code>. So far both sides are the same.',
        'Now back to text. The default stops after level 2, so <code>schedule</code> at level 3 becomes the string <code>"@{day=Fri}"</code>. With <code>-Depth 5</code> it stays an object.',
        'Read the JSON again. Left: <code>schedule</code> is only a string, so <code>.day</code> is gone. Right: the full settings survive.'
      ],
      interval: 2600
    },

    sandbox: {
      title: 'Try it: change a settings file without losing data',
      suggest: ['Get-Content data.json -Raw', '$cfg'],
      missions: [
        { text: 'The folder has a settings file called <code>data.json</code>. Read it as <b>one</b> piece of text with <code>Get-Content</code> and <code>-Raw</code>.', hint: 'Get-Content data.json -Raw',
          test: (e) => e.ok && e.out.length === 1 && typeof e.out[0] === 'string' && /"schedule"/.test(e.out[0]) },
        { text: 'Turn it into objects with <code>ConvertFrom-Json</code> and keep the result in <code>$cfg</code>.', hint: '$cfg = Get-Content data.json -Raw | ConvertFrom-Json',
          test: (e) => e.ok && !!(e.vars.cfg && e.vars.cfg.database && e.vars.cfg.database.server) },
        { text: 'Dot down to the backup day. The path is <code>database</code>, <code>backup</code>, <code>schedule</code>, <code>day</code>.', hint: '$cfg.database.backup.schedule.day',
          test: (e) => e.ok && /\$cfg\./i.test(e.line) && e.out.length === 1 && e.out[0] === 'Fri' },
        { text: 'Keep backups for 30 days: set <code>keep</code> (inside <code>backup</code>) to <code>30</code>.', hint: '$cfg.database.backup.keep = 30',
          test: (e) => e.ok && !!e.vars.cfg && Number(e.vars.cfg.database.backup.keep) === 30 },
        { text: 'Turn <code>$cfg</code> back into JSON with the <b>default</b> depth. Read the warning, then look for <code>schedule</code>.', hint: '$cfg | ConvertTo-Json',
          test: (e) => e.has('ConvertTo-Json') && /truncated/.test(e.shown) && /@\{day=Fri\}/.test(e.shown) },
        { text: 'Same again, but keep every level: add <code>-Depth</code>.', hint: '$cfg | ConvertTo-Json -Depth 5',
          test: (e) => { const j = e.ok && e.has('ConvertTo-Json') && JSON.parse(e.out[0]); return !!j && j.database.backup.schedule.day === 'Fri'; } },
        { text: 'Check the round trip: convert <code>$cfg</code> to JSON and back into <code>$again</code>, then show <code>$again.database.backup.schedule.day</code>. (Two commands on one line: put <code>;</code> between them.)', hint: '$again = $cfg | ConvertTo-Json -Depth 5 | ConvertFrom-Json; $again.database.backup.schedule.day',
          test: (e) => e.ok && e.out[0] === 'Fri' && /\$again\./i.test(e.line) },
        { text: 'An API does not care about neat lines. Make the JSON one single line with <code>-Compress</code>, still with every level.', hint: '$cfg | ConvertTo-Json -Depth 5 -Compress',
          test: (e) => e.ok && e.out.length === 1 && /^\{"name"/.test(String(e.out[0])) && !/\n/.test(e.out[0]) && /"day":"Fri"/.test(e.out[0]) }
      ]
    },

    code: [
      { label: 'Before: loses data', lang: 'ps', src: `$cfg = Get-Content -Path ./settings.json -Raw | ConvertFrom-Json
$cfg.database.backup.keep = 30

# no -Depth, so it stops after level 2
$cfg | ConvertTo-Json | Set-Content -Path ./settings.json` },
      { label: 'After: keeps every level', lang: 'ps', src: `$cfg = Get-Content -Path ./settings.json -Raw | ConvertFrom-Json
$cfg.database.backup.keep = 30

# 5 is more than this file needs, which is fine
$cfg | ConvertTo-Json -Depth 5 | Set-Content -Path ./settings.json` },
      { label: 'JSON: default depth', lang: 'json', src: `{
  "name": "shop",
  "database": {
    "server": "SQL01",
    "backup": {
      "keep": 30,
      "schedule": "@{day=Fri}"
    }
  }
}` },
      { label: 'JSON: -Depth 5', lang: 'json', src: `{
  "name": "shop",
  "database": {
    "server": "SQL01",
    "backup": {
      "keep": 30,
      "schedule": {
        "day": "Fri"
      }
    }
  }
}` }
    ],

    tips: [
      'Set <code>-Depth</code> every time you write nested JSON. <b>Why</b> for plain data like settings, a number that is too big does no harm, but one that is too small destroys data. The highest allowed value is 100.',
      'Lists use up a level too. An object inside a list inside your top object is already at level 2. <b>Why</b> it matters: a list of items reaches the default limit sooner than you expect.',
      'Read JSON files with <code>Get-Content -Raw</code>. <b>Why</b> <code>-Raw</code> gives you the whole file as one string, and JSON only makes sense as a whole. Without it you get a list of separate lines. In Windows PowerShell 5.1, also add <code>-Encoding UTF8</code> when you read and when you save, or letters like é can come out wrong.',
      'Use <code>ConvertFrom-Json -AsHashtable</code> (PowerShell 6 and later) when you do not know the key names in advance. <b>Why</b> a hashtable lets you check <code>$map.ContainsKey(\'eu\')</code> and loop over <code>$map.Keys</code>. It also copes with keys that differ only in upper and lower case.',
      'Need a list even when there is only one item? Use <code>ConvertTo-Json -InputObject @($item)</code> instead of piping, or add <code>-AsArray</code> in PowerShell 7. <b>Why</b> the pipeline unwraps a one-item list, so the <code>[ ]</code> brackets disappear and a program expecting a list may fail.'
    ],

    commands: [
      { cmd: 'Get-Content -Path ./settings.json -Raw | ConvertFrom-Json', why: 'Reads a JSON file into objects, so you can use names and dots instead of searching through text.' },
      { cmd: '$cfg | ConvertTo-Json -Depth 5', why: 'Writes nested objects as JSON without squashing the deeper levels.' },
      { cmd: '$cfg | ConvertTo-Json -Depth 5 -Compress', why: 'Puts it all on one line with no extra spaces. Handy for sending to an API, because there is less text to send.' },
      { cmd: '$map = Get-Content -Path ./regions.json -Raw | ConvertFrom-Json -AsHashtable', why: 'Gives you a hashtable you can look things up in by key. Not available in Windows PowerShell 5.1.' }
    ],

    gotcha: 'Trusting <code>ConvertTo-Json</code> because it did not fail. PowerShell 7.1 and later prints a warning that the JSON was truncated, but it still hands over the damaged text, and <code>Set-Content</code> still saves it. Windows PowerShell 5.1 does not warn at all. If you see <code>@{...}</code> or <code>System.Collections.Hashtable</code> inside a JSON file, the depth was too low.',

    quiz: [
      { q: 'You run <code>@{ a = @{ b = @{ c = @{ d = 1 } } } } | ConvertTo-Json</code>. What happens to <code>c</code>?',
        options: ['It is kept as an object with <code>d</code> inside', 'It is left out of the JSON', 'The command stops with an error', 'It becomes the string <code>"System.Collections.Hashtable"</code>'], answer: 3,
        why: 'The outer hashtable is level 0, the value of <code>a</code> is level 1, <code>b</code> is level 2 and <code>c</code> is level 3. The default depth is 2, so <code>c</code> is turned into a string. For a hashtable, that string is just its type name.' },
      { q: 'What is the smallest <code>-Depth</code> that keeps <code>d</code> in <code>@{ a = @{ b = @{ c = @{ d = 1 } } } } | ConvertTo-Json</code>?',
        options: ['2', '3', '4', '5'], answer: 1,
        why: '<code>c</code> holds an object at level 3, so <code>-Depth 3</code> is enough. <code>d</code> is a plain number, and plain values do not need a level of their own.' },
      { q: 'Why add <code>-Raw</code> when you read a JSON file with <code>Get-Content</code>?',
        options: ['It returns the whole file as one string', 'It converts the JSON to objects for you', 'It removes comments from the file', 'It raises the depth limit'], answer: 0,
        why: 'Without <code>-Raw</code>, <code>Get-Content</code> returns one string per line. JSON is one document spread over many lines, so you want it as one piece. <code>ConvertFrom-Json</code> does the converting.' }
    ]
  });
})();
