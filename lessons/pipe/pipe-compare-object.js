/* Two short made-up software lists; the sandbox loads the same lists as $old and $new. */
(function () {
  const OLD = ['7-Zip', 'Git', 'Notepad++', 'Zoom'], NEW = ['7-Zip', 'Git', 'Node.js', 'Zoom', 'VLC'];
  const same = OLD.filter((n) => NEW.includes(n));
  const lists = (s) => [0, 1, 2, 3, 4].map((n) => ({ k: 'r' + n, cells: { '$old': OLD[n] || '', '$new': NEW[n] || '' }, s: s || '' }));
  const row = (n, side, s) => ({ k: 'd' + n + side, s: s || 'new', cells: { InputObject: n, SideIndicator: side } });
  const DIFF = [['Node.js', '=>'], ['VLC', '=>'], ['Notepad++', '<=']];
  const cols = ['InputObject', 'SideIndicator'];

  // for the missions
  const col = (o, name) => { const k = Object.keys(o || {}).find((x) => x.toLowerCase() === name); return k === undefined ? undefined : o[k]; };
  const sides = (out) => out.map((o) => (col(o, 'inputobject') || col(o, 'item') || col(o, 'name')) + col(o, 'sideindicator')).sort().join();

  PSG.lesson({
    id: 'pipe-compare-object',

    lead: '<code>Compare-Object</code> takes two lists and shows what is different. An arrow tells you the side: <code>&lt;=</code> means only in the first list, <code>=&gt;</code> means only in the second list.',
    why: 'Say an app works on one PC and not on another, and each PC has 200 installed programs. If you compare the two lists by eye, you will miss something. <code>Compare-Object</code> leaves out everything that is equal and shows only the few lines that matter.',

    visual: {
      steps: [
        { title: 'software last week and today', cols: ['$old', '$new'], rows: lists(), note: 'example lists',
          caption: 'Two lists of installed programs: last week in <code>$old</code>, today in <code>$new</code>. What has changed?' },
        { title: 'Compare-Object $old $new', cols, hot: 'SideIndicator', rows: DIFF.map((d) => row(d[0], d[1])), note: '3 differences',
          caption: 'Only the differences are left. The programs that are in both lists are not shown.' },
        { title: '=>  only in the second list', cols, hot: 'SideIndicator', rows: DIFF.map((d) => row(d[0], d[1], d[1] === '=>' ? 'hot' : 'dim')), note: 'new since last week',
          caption: 'The arrow points to the side that has the item. <code>=&gt;</code> points right, to the second list, <code>$new</code>. These two were installed.' },
        { title: '<=  only in the first list', cols, hot: 'SideIndicator', rows: DIFF.map((d) => row(d[0], d[1], d[1] === '<=' ? 'hot' : 'dim')), note: 'gone since last week',
          caption: '<code>&lt;=</code> points left, to the first list, <code>$old</code>. <code>Notepad++</code> was there last week and is gone today.' },
        { title: 'Compare-Object $old $new -IncludeEqual', cols, hot: 'SideIndicator', rows: same.map((n) => row(n, '==', '')).concat(DIFF.map((d) => row(d[0], d[1], 'dim'))), note: '== means in both lists',
          caption: 'Add <code>-IncludeEqual</code> if you also want to see what did not change. Those rows get <code>==</code>.' }
      ],
      interval: 2900
    },

    sandbox: {
      title: 'Try it: find the differences',
      setup: ["$old = '7-Zip', 'Git', 'Notepad++', 'Zoom'", "$new = '7-Zip', 'Git', 'Node.js', 'Zoom', 'VLC'", '$csv1 = Import-Csv report.csv', '$csv2 = Import-Csv report.csv', "$csv2[1].Qty = '90'"],
      suggest: ['$old', '$new', 'Compare-Object $old $new', '-IncludeEqual', "Where-Object SideIndicator -eq '=>'", '$csv1'],
      missions: [
        { text: 'The variables <code>$old</code> and <code>$new</code> hold the two software lists from the animation. Compare them, with <code>$old</code> first.', hint: 'Compare-Object $old $new',
          test: (e) => e.ok && sides(e.out) === 'Node.js=>,Notepad++<=,VLC=>' },
        { text: 'Swap the two lists and look at the arrows. What happened to them?', hint: 'Compare-Object $new $old',
          test: (e) => e.ok && sides(e.out) === 'Node.js<=,Notepad++=>,VLC<=' },
        { text: 'Compare <code>$old</code> and <code>$new</code> again, but show the programs that are in both lists too.', hint: 'Compare-Object $old $new -IncludeEqual',
          test: (e) => e.ok && sides(e.out) === '7-Zip==,Git==,Node.js=>,Notepad++<=,VLC=>,Zoom==' },
        { text: 'Show only what is <b>new</b>: the rows with the arrow <code>=&gt;</code>, with <code>$old</code> as the first list.', hint: "Compare-Object $old $new | Where-Object SideIndicator -eq '=>'",
          test: (e) => e.ok && sides(e.out) === 'Node.js=>,VLC=>' },
        { text: 'Get only the <b>name</b> of the program that was removed, as plain text without a table. The name is in the property <code>InputObject</code>.', hint: "(Compare-Object $old $new | Where-Object SideIndicator -eq '<=').InputObject",
          test: (e) => e.ok && /compare|diff/i.test(e.line) && e.out.length === 1 && e.out[0] === 'Notepad++' },
        { text: 'Compare <code>$old</code> with an empty value: <code>$null</code>. Read the error, so you know it when a command found nothing.', hint: 'Compare-Object $old $null',
          test: (e) => !e.ok && /Cannot bind argument to parameter '(Reference|Difference)Object' because it is null/.test(e.err) },
        { text: 'Now lists of objects. <code>$csv1</code> and <code>$csv2</code> are two versions of <code>report.csv</code>. Compare only their <code>Item</code> column. What do you see?', hint: 'Compare-Object $csv1 $csv2 -Property Item',
          test: (e) => e.ok && e.has('Compare-Object') && e.out.length === 0 && /\$csv1\b/i.test(e.line) && /\$csv2\b/i.test(e.line) && /\bItem\b/i.test(e.line) && !/Qty|\|/i.test(e.line) },
        { text: 'The item names are equal, but one number was changed. Compare on <code>Item</code> <b>and</b> <code>Qty</code> to find it.', hint: 'Compare-Object $csv1 $csv2 -Property Item, Qty',
          test: (e) => e.ok && e.out.length === 2 && sides(e.out) === 'Pens<=,Pens=>' && e.out.map((o) => col(o, 'qty') + col(o, 'sideindicator')).sort().join() === '100<=,90=>' }
      ]
    },

    code: [
      { label: 'Before: two loops', lang: 'ps', src: `$old = Get-Content -Path .\\software-old.txt
$new = Get-Content -Path .\\software-new.txt

# one loop for what was added, another one for what was removed
foreach ($name in $new) {
    if ($old -notcontains $name) { "added: $name" }
}
foreach ($name in $old) {
    if ($new -notcontains $name) { "removed: $name" }
}` },
      { label: 'After: Compare-Object', lang: 'ps', src: `$old = Get-Content -Path .\\software-old.txt
$new = Get-Content -Path .\\software-new.txt

Compare-Object -ReferenceObject $old -DifferenceObject $new

# =>  only in $new (added)
# <=  only in $old (removed)` },
      { label: 'Two folders', lang: 'ps', src: `# @( ) keeps it working when a folder is empty
$here  = @(Get-ChildItem -Path .\\site -File)
$there = @(Get-ChildItem -Path .\\backup -File)

# the same name with another size is a difference too
Compare-Object $here $there -Property Name, Length` },
      { label: 'Before and after', lang: 'ps', src: `# which services changed while you installed something?
$before = Get-Service | Select-Object Name, Status

# ... install the program ...

$after = Get-Service | Select-Object Name, Status
Compare-Object $before $after -Property Name, Status` }
    ],

    tips: [
      'Put the <b>old</b> list first and the <b>new</b> list second, each time. <b>Why</b> then the arrows keep the same meaning: <code>=&gt;</code> is added and <code>&lt;=</code> is removed. If you swap the lists, the arrows swap too.',
      'Comparing objects? Name the columns that matter: <code>-Property Name, Length</code>. <b>Why</b> many objects cannot be compared as a whole. PowerShell then turns each one into text and compares the text. Two different <code>pwsh</code> processes give the same text, so they count as equal.',
      'Put <code>@( )</code> around a command that may find nothing: <code>$new = @(Get-ChildItem -File)</code>. <b>Why</b> "nothing" is <code>$null</code>, and <code>Compare-Object</code> gives an error for that. <code>@( )</code> makes it an empty list, and an empty list is fine.',
      'With <code>-Property</code>, the result has only the columns you named. Add <code>-PassThru</code> to get the original objects back. <b>Why</b> you may want to do more with them, for example copy the files that are missing.',
      'You do not have to sort the lists first. <b>Why</b> by default <code>Compare-Object</code> looks through the whole other list for a match. This also means it does not tell you when only the <b>order</b> is different.'
    ],

    commands: [
      { cmd: 'Compare-Object -ReferenceObject $old -DifferenceObject $new', why: 'The full form. <code>&lt;=</code> is the reference list and <code>=&gt;</code> is the difference list.' },
      { cmd: "Compare-Object $old $new | Where-Object SideIndicator -eq '=>'", why: 'Keeps only what is new in the second list.' },
      { cmd: 'Compare-Object $old $new -IncludeEqual -ExcludeDifferent', why: 'Shows only what is in both lists. In Windows PowerShell 5.1 you need both switches; from 7.1, <code>-ExcludeDifferent</code> is enough.' },
      { cmd: 'Compare-Object $old $new -CaseSensitive', why: 'Counts <code>git</code> and <code>Git</code> as different. By default capital letters do not matter.' }
    ],

    gotcha: 'No output looks like a problem, but it is the good answer: nothing is different. Be careful with objects, though. If you forget <code>-Property</code>, or name too few columns, objects that differ can count as equal, and you get the same empty screen. The opposite can happen too: in PowerShell 7, files from two folders are compared by their full path, so without <code>-Property</code> every file looks different. To check, run it once with <code>-IncludeEqual</code> and see what was really compared.',

    quiz: [
      { q: 'You run <code>Compare-Object $old $new</code> and see <code>VLC</code> with <code>=&gt;</code>. What does it mean?',
        options: ['<code>VLC</code> is in both lists', '<code>VLC</code> is only in <code>$old</code>', '<code>VLC</code> comes later in the alphabet', '<code>VLC</code> is only in <code>$new</code>'], answer: 3,
        why: 'The arrow points to the side that has the item. <code>$new</code> is the second list, on the right.' },
      { q: 'The same command shows nothing at all, and there is no error. What does that mean for two lists of names?',
        options: ['One of the lists is <code>$null</code>', 'Both lists hold the same names', 'You forgot to sort the lists', 'You must add <code>Format-Table</code>'], answer: 1,
        why: 'Only differences are shown by default. No differences, no output. The order can still be different, because that is not reported. A <code>$null</code> list would give an error.' },
      { q: 'You compare the files of two folders. A file has the same name in both, but a different size. How do you find it?',
        options: ['<code>Compare-Object $a $b</code>', '<code>Compare-Object $a $b -Property Name</code>', '<code>Compare-Object $a $b -Property Name, Length</code>', '<code>Compare-Object $a $b -CaseSensitive</code>'], answer: 2,
        why: 'Only the columns you name are compared. With <code>Name</code> alone the two files count as equal. With <code>Length</code> added, the different size shows up.' }
    ]
  });
})();
