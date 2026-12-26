/* The pets are made up. The sandbox loads the same three as $pets. Ages are chosen so that sorting by age, by name (either way) or by kind all give a different order. */
(function () {
  const PETS = { milo: ['Milo', 'cat', 3], rex: ['Rex', 'dog', 1], pip: ['Pip', 'parrot', 12] };
  const loose = [['$name', 'Milo'], ['$kind', 'cat'], ['$age', 3]].map((v) => ({ k: 'v' + v[0], cells: { Variable: v[0], Value: v[1] } }));
  const text = (order, s) => order.map((k) => ({ k, s: s || '', cells: { Text: PETS[k].join(', ') } }));
  const pet = (order, s) => order.map((k) => ({ k, s: (s && s[k]) || '', cells: { Name: PETS[k][0], Kind: PETS[k][1], Age: PETS[k][2] } }));
  const start = { title: 'three loose variables', cols: ['Variable', 'Value'], rows: loose, note: 'nothing keeps them together' };
  const results = (value, tone) => [{ label: 'results', value, tone }];

  PSG.lesson({
    id: 'lang-pscustomobject',

    lead: '<code>[pscustomobject]@{ Name = \'Milo\'; Age = 3 }</code> makes your own object: one thing, with named properties you choose. Make a few of them and you have a table that sorts, filters and exports like the output of a built-in command.',
    why: 'If your script prints sentences, a person can read them but the next command cannot use them. To find the oldest pet you would have to cut the age back out of the text. With objects you just say <code>Sort-Object Age</code>, and one more command turns the same rows into a CSV file for Excel.',

    visual: {
      lanes: [
        { label: 'Build text', type: 'table', steps: [
          start,
          { title: '"$name, $kind, $age"', cols: ['Text'], rows: text(['milo']), note: '1 piece of text' },
          { title: '$lines', rows: text(['milo', 'rex', 'pip']), note: '3 pieces of text' },
          { title: '$lines | Sort-Object -Descending', rows: text(['rex', 'pip', 'milo']), note: 'sorted Z to A, not by age' },
          { title: '$lines | Where-Object Age -gt 2', rows: text(['milo', 'rex', 'pip'], 'drop'), note: 'text has no Age', meters: results(0, 'bad') }
        ] },
        { label: 'Build objects', type: 'table', steps: [
          start,
          { title: '[pscustomobject]@{ ... }', cols: ['Name', 'Kind', 'Age'], weights: { Age: 0.7 }, rows: pet(['milo'], { milo: 'new' }), note: '1 object, 3 properties' },
          { title: '$pets', rows: pet(['milo', 'rex', 'pip']), note: '3 objects' },
          { title: '$pets | Sort-Object Age -Descending', hot: 'Age', sort: 'desc', rows: pet(['pip', 'milo', 'rex']), note: 'oldest first' },
          { title: '$pets | Where-Object Age -gt 2', sort: null, rows: pet(['milo', 'rex', 'pip'], { rex: 'drop' }), note: 'keeps 3 and 12', meters: results(2, 'good') }
        ] }
      ],
      captions: [
        'Three facts about one pet, in three separate variables. If you had ten pets, you would need thirty.',
        'Left: the facts are squeezed into one piece of text. Right: they snap together into one row, and each fact keeps its name.',
        'Two more pets. Both sides look tidy, but only the right side has real columns.',
        'Who is oldest? Text can only be sorted letter by letter. The objects are sorted by the number in <code>Age</code>, so Pip, 12, comes first.',
        'Keep pets older than 2. The text has no <code>Age</code>, so nothing passes and there is no error. The objects give the right two.'
      ],
      interval: 2800
    },

    sandbox: {
      title: 'Try it: build your own objects',
      setup: ["$pets = [pscustomobject]@{ Name = 'Milo'; Kind = 'cat'; Age = 3 }, [pscustomobject]@{ Name = 'Rex'; Kind = 'dog'; Age = 1 }, [pscustomobject]@{ Name = 'Pip'; Kind = 'parrot'; Age = 12 }"],
      suggest: ['$pets', '$pets | Get-Member', '$pets | ConvertTo-Csv', '[pscustomobject]@{ Name = ', '$pet', '$report'],
      missions: [
        { text: 'Make one object with two properties: a <code>Name</code> (text) and an <code>Age</code> (a number, so no quotes). Store it in <code>$pet</code>.', hint: "$pet = [pscustomobject]@{ Name = 'Luna'; Age = 2 }",
          test: (e) => {
            const p = e.vars.pet;
            if (!e.ok || !/^\s*\$pet\s*=/i.test(e.line) || !/\[pscustomobject\]/i.test(e.line) || !p || typeof p !== 'object' || Array.isArray(p)) return false;
            const val = (n) => p[Object.keys(p).find((k) => k.toLowerCase() === n)];
            return !/Hashtable|OrderedDictionary/.test(p.__type || '') && typeof val('name') === 'string' && typeof val('age') === 'number';
          } },
        { text: 'Read only the age back from <code>$pet</code>.', hint: '$pet.Age',
          test: (e) => e.ok && /\$pet\b/i.test(e.line) && /\bAge\b/i.test(e.line) && !/=/.test(e.line) && e.out.length === 1 && typeof e.out[0] === 'number' && !!e.vars.pet && e.out[0] === e.vars.pet[Object.keys(e.vars.pet).find((k) => /^age$/i.test(k))] },
        { text: 'Time flies. Change the <code>Age</code> of <code>$pet</code> to <code>10</code>, without building the object again.', hint: '$pet.Age = 10',
          test: (e) => e.ok && /^\s*\$pet\.Age\s*(=|\+=|\+\+)/i.test(e.line) && !!e.vars.pet && e.vars.pet[Object.keys(e.vars.pet).find((k) => /^age$/i.test(k))] === 10 },
        { text: 'Now try to give <code>$pet</code> a property it does not have yet, <code>Color</code>, in the same way. You want to see the error. (On a real PC, <code>Add-Member</code> does this job.)', hint: "$pet.Color = 'black'",
          test: (e) => !e.ok && /^\s*\$pet\.Color\s*=/i.test(e.line) && /property 'Color' cannot be found/i.test(e.err || '') },
        { text: 'The variable <code>$pets</code> holds the three pets from the animation. List them with the oldest first.', hint: '$pets | Sort-Object Age -Descending',
          test: (e) => e.ok && /\$pets\b/i.test(e.line) && e.out.length === 3 && e.out.map((o) => (o && o.__fmt ? o.o : o)).map((o) => o && o.Name).join() === 'Pip,Milo,Rex' },
        { text: 'Put answers from two commands into one row. Make an object where <code>Files</code> is the number of files in this folder (not folders) and <code>Services</code> is the number of services.', hint: '[pscustomobject]@{ Files = (Get-ChildItem -File).Count; Services = (Get-Service).Count }',
          test: (e) => {
            const o = e.out[0];
            if (!e.ok || e.out.length !== 1 || !o || typeof o !== 'object' || /Hashtable|OrderedDictionary/.test(o.__type || '') || !/Get-ChildItem|\b(gci|dir|ls)\b/i.test(e.line) || !/Get-Service|\bgsv\b/i.test(e.line)) return false;
            const val = (n) => o[Object.keys(o).find((k) => k.toLowerCase() === n)];
            return Object.keys(o).length === 2 && val('files') === 7 && val('services') === 11;
          } },
        { text: 'Now make a whole report. Turn every process into your own object with just <code>Name</code> and <code>MB</code> (<code>WS</code> divided by <code>1MB</code>), and store them all in <code>$report</code>.', hint: '$report = Get-Process | ForEach-Object { [pscustomobject]@{ Name = $_.Name; MB = [math]::Round($_.WS / 1MB) } }',
          test: (e) => {
            const r = e.vars.report;
            if (!e.ok || !/^\s*\$report\s*=/i.test(e.line) || !/\[pscustomobject\]/i.test(e.line) || !Array.isArray(r) || r.length !== 12) return false;
            const val = (o, n) => o[Object.keys(o).find((k) => k.toLowerCase() === n)];
            return r.every((o) => o && typeof o === 'object' && Object.keys(o).length === 2 && typeof val(o, 'name') === 'string' && typeof val(o, 'mb') === 'number') && r.some((o) => val(o, 'name') === 'chrome' && Math.round(val(o, 'mb')) === 412);
          } },
        { text: 'Challenge: use <code>$report</code> to show the three biggest memory users, biggest first.', hint: '$report | Sort-Object MB -Descending | Select-Object -First 3',
          test: (e) => {
            const rows = e.out.map((o) => (o && o.__fmt ? o.o : o)); // a Format-Table at the end is fine
            const name = (o) => (o && typeof o === 'object' ? o[Object.keys(o).find((k) => /^name$/i.test(k))] : o);
            return e.ok && /\$report\b/i.test(e.line) && rows.length === 3 && rows.map(name).join() === 'chrome,Code,Spotify';
          } }
      ]
    },

    code: [
      { label: 'Before: prints sentences', lang: 'ps', src: `# easy to read, but the next command only gets text
Get-ChildItem -File | ForEach-Object {
    "$($_.Name) is $([math]::Round($_.Length / 1KB, 1)) KB"
}` },
      { label: 'After: returns objects', lang: 'ps', src: `# one object per file, with the property names you chose
$report = foreach ($file in Get-ChildItem -File) {
    [pscustomobject]@{
        File = $file.Name
        KB   = [math]::Round($file.Length / 1KB, 1)
    }
}

# now it works like the output of any other command
$report | Sort-Object -Property KB -Descending
$report | Where-Object KB -gt 10
$report | Export-Csv -Path ./files.csv    # in Windows PowerShell 5.1 add -NoTypeInformation` },
      { label: 'Change and add', lang: 'ps', src: `$pet = [pscustomobject]@{ Name = 'Milo'; Age = 3 }

$pet.Age = 4            # changing a property that exists: fine
$pet.Color = 'black'    # error: there is no property called Color

# add a new property first, then it is there like the others
$pet | Add-Member -NotePropertyName Color -NotePropertyValue 'black'
$pet.Color              # black` },
      { label: 'Object or hashtable?', lang: 'ps', src: `# without [pscustomobject] you get a hashtable:
# a set of labelled boxes, shown as one Name / Value line per key
@{ Name = 'Milo'; Age = 3 }

# with it, you get one object, shown as one row
[pscustomobject]@{ Name = 'Milo'; Age = 3 }
# Name Age
# ---- ---
# Milo   3` }
    ],

    tips: [
      'Collect the rows by putting a variable in front of the whole loop: <code>$rows = foreach (...) { ... }</code>. <b>Why</b> everything the loop puts out lands in <code>$rows</code> in one go. Adding rows one at a time with <code>+=</code> is slower, and before PowerShell 7.5 it copied the whole list every time.',
      'Keep numbers as numbers. Store <code>MB = 98</code>, not <code>MB = \'98 MB\'</code>. <b>Why</b> with the unit inside it is text, and text sorts letter by letter, so <code>98 MB</code> counts as bigger than <code>412 MB</code>. Put the unit in the property name.',
      'Give every object the same property names. <b>Why</b> <code>Export-Csv</code> takes its columns from the first object. If a later object has an extra property, it is left out of the file without a warning.',
      'Write <code>[pscustomobject]</code> right in front of the <code>@{</code>. <b>Why</b> then the properties stay in the order you typed them (PowerShell 3.0 and later). If the hashtable is already in a variable, the order can be mixed up, unless you made it with <code>[ordered]@{ }</code>.',
      'Need a copy? Use <code>$new = $pet.PSObject.Copy()</code>. <b>Why</b> <code>$new = $pet</code> does not copy anything. Both names point to the same object, so if you change <code>$new.Age</code>, <code>$pet.Age</code> changes too.'
    ],

    commands: [
      { cmd: '$pets | Get-Member -MemberType NoteProperty', why: 'Lists the properties you made. PowerShell calls them <code>NoteProperty</code>, which means a value stored on the object.' },
      { cmd: '$pet | Add-Member -NotePropertyName Color -NotePropertyValue \'black\'', why: 'Adds a property to an object that already exists. Plain <code>$pet.Color = \'black\'</code> gives an error if <code>Color</code> is not there yet.' },
      { cmd: '$pets | Export-Csv -Path ./pets.csv', why: 'One row per object, one column per property. In Windows PowerShell 5.1, add <code>-NoTypeInformation</code>, or you get an extra <code>#TYPE</code> line at the top.' },
      { cmd: "Get-Process | Select-Object Name, @{ Name = 'MB'; Expression = { $_.WS / 1MB } }", why: 'If you only want to trim or rename properties of existing objects, <code>Select-Object</code> does it without a loop.' }
    ],

    gotcha: 'Forgetting <code>[pscustomobject]</code> and leaving a plain <code>@{ }</code>. That is a hashtable, and it goes down the pipeline as <b>one</b> item. <code>Sort-Object</code> will not put its keys in order, and you do not get one row per key. <code>Export-Csv</code> on hashtables only uses the keys as columns from PowerShell 7.2. In older versions, including Windows PowerShell 5.1, your data does not come out as columns. With <code>[pscustomobject]</code> in front, it works in both.',

    quiz: [
      { q: '<code>$pet = [pscustomobject]@{ Name = \'Milo\' }</code>. What happens when you run <code>$pet.Age = 3</code>?',
        options: ['<code>Age</code> is added to the object', 'Nothing happens, and there is no error', '<code>Name</code> is replaced by <code>Age</code>', 'You get an error, because there is no <code>Age</code> property'], answer: 3,
        why: 'You can change a property that exists, but not create one like that. Use <code>Add-Member</code>, or put <code>Age</code> in when you build the object. A plain hashtable would have accepted it.' },
      { q: 'Your script should give a list of files and sizes that people can sort and export. What should it put out?',
        options: ['One long text with line breaks', 'One <code>[pscustomobject]</code> per file', 'One hashtable with every file in it', 'The output of <code>Format-Table</code>'], answer: 1,
        why: 'One object per file means one row per file, with real columns. Text and <code>Format-Table</code> output are for eyes only, and one big hashtable travels as a single item.' },
      { q: 'What is the best way to collect the objects a loop makes?',
        options: ['<code>$rows = foreach ($f in $files) { [pscustomobject]@{ ... } }</code>', 'Print them with <code>Write-Host</code> and copy the text', '<code>$rows += [pscustomobject]@{ ... }</code> for every file', 'Use a new variable for each object'], answer: 0,
        why: 'Whatever the loop puts out goes into <code>$rows</code>. <code>+=</code> also gives the right rows, but it is slower. <code>Write-Host</code> only paints the screen, so there would be nothing left to sort.' }
    ]
  });
})();
