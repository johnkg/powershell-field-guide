/* The tree is the sandbox's own servers.xml (made up). free = free space in GB.
   Layout: root (left), servers (middle), ip and disk elements (right), the command you type (top). */
(function () {
  const XML = `<servers>
  <server name="web01" role="web">
    <ip>10.0.0.11</ip>
    <disk drive="C" free="40" />
  </server>
  <server name="web02" role="web">
    <ip>10.0.0.12</ip>
    <disk drive="C" free="8" />
  </server>
  <server name="sql01" role="db">
    <ip>10.0.0.21</ip>
    <disk drive="C" free="55" />
    <disk drive="D" free="5" />
  </server>
</servers>`;
  const N = {
    root: { x: 70, y: 245, w: 124, h: 54, label: 'servers' },
    web01: { x: 275, y: 143, w: 150, h: 60, label: 'server', val: 'web01' },
    web02: { x: 275, y: 239, w: 150, h: 60, label: 'server', val: 'web02' },
    sql01: { x: 275, y: 359, w: 150, h: 60, label: 'server', val: 'sql01' }
  };
  [['ip1', 'ip 10.0.0.11'], ['dk1', 'disk free=40'], ['ip2', 'ip 10.0.0.12'], ['dk2', 'disk free=8'], ['ip3', 'ip 10.0.0.21'], ['dk3', 'disk free=55'], ['dk4', 'disk free=5']]
    .forEach((l, n) => { N[l[0]] = { x: 499, y: 120 + n * 48, w: 194, h: 40, label: l[1] }; });
  const LINKS = [['root', 'web01'], ['root', 'web02'], ['root', 'sql01'], ['web01', 'ip1'], ['web01', 'dk1'], ['web02', 'ip2'], ['web02', 'dk2'], ['sql01', 'ip3'], ['sql01', 'dk3'], ['sql01', 'dk4']];

  // hot = elements on the way, ok = what you get back. Without either, the whole tree is plain
  const step = (cmd, val, hot, ok) => {
    const plain = !hot;
    const s = (k) => (plain ? '' : ok.includes(k) ? 'ok' : hot.includes(k) ? 'hot' : 'dim');
    return {
      h: 435,
      nodes: [{ k: 'cmd', x: 300, y: 46, w: 580, h: 90, shape: 'pill', s: 'hot', label: cmd, val }].concat(Object.keys(N).map((k) => Object.assign({ k, s: s(k) }, N[k]))),
      edges: LINKS.map(([from, to]) => ({ from, to, s: plain ? '' : s(to) !== 'dim' && s(from) !== 'dim' ? 'pulse' : 'dim' }))
    };
  };
  const SRV = ['web01', 'web02', 'sql01'];

  // a result can be the element itself or the wrapper from Select-Xml
  const nodes = (e) => e.out.map((x) => (x && x.Node ? x.Node : x));
  const lowDisks = (e) => { const n = nodes(e); return e.ok && n.length === 2 && n.every((d) => d && typeof d === 'object') && n.map((d) => String(d.free)).join() === '8,5'; };
  const same = (e, ...want) => e.ok && e.out.map(String).join('|') === want.join('|');
  const usesXPath = (e) => /Select-Xml|SelectNodes|SelectSingleNode/i.test(e.line);

  PSG.lesson({
    id: 'data-xml',

    lead: '<code>[xml]</code> turns XML text into a tree of elements that you can walk through with dots: <code>$doc.servers.server.ip</code>. For harder questions, <code>Select-Xml</code> takes an XPath: a small search language made for XML.',
    why: 'Many settings files, reports and scheduled tasks are XML. If you search them as text, your script depends on how the lines are broken. One tool saves the file on a single line, and your search finds nothing or too much. As a tree, the line breaks do not matter.',

    visual: {
      steps: [
        Object.assign(step('$doc = [xml](Get-Content servers.xml -Raw)', 'text becomes a tree'), {
          caption: 'The file <code>servers.xml</code> is plain text. <code>[xml]</code> reads it and builds a tree: one box for each element, and each box inside its parent.' }),
        Object.assign(step('$doc.servers.server', 'gives 3 elements', ['root'], SRV), {
          caption: 'Each dot goes one step deeper. There are three elements called <code>server</code>, so you get all three as a list.' }),
        Object.assign(step('$doc.servers.server.ip', 'gives 3 texts', ['root'].concat(SRV), ['ip1', 'ip2', 'ip3']), {
          caption: 'Dot once more. PowerShell asks every <code>server</code> in the list for its <code>ip</code>, so you get three addresses.' }),
        Object.assign(step('$doc.servers.server[1].ip', 'gives 1 text', ['root', 'web02'], ['ip2']), {
          caption: 'Want just one? The list counts from 0, so <code>[1]</code> is the second server.' }),
        Object.assign(step("(Select-Xml -Xml $doc -XPath '//disk[@free < 10]').Node", 'gives 2 elements', [], ['dk2', 'dk4']), {
          caption: 'Now XPath. <code>//</code> means "at any depth", and <code>[ ]</code> holds a condition. This finds the disks with less than 10 GB free, wherever they are.' }),
        Object.assign(step("(Select-Xml -Xml $doc -XPath '//server[disk/@free < 10]').Node", 'gives 2 elements', ['dk2', 'dk4'], ['web02', 'sql01']), {
          caption: 'The condition can look deeper too: give me each <code>server</code> that <b>has</b> a disk with less than 10 GB free.' })
      ],
      interval: 3400
    },

    sandbox: {
      title: 'Try it: ask an XML file some questions',
      files: { 'servers.xml': XML },
      setup: ['$doc = [xml](Get-Content servers.xml -Raw)'],
      suggest: ['Get-Content servers.xml', '$doc.servers.server', '$doc.servers.server.disk', "Select-Xml -Path servers.xml -XPath '//disk'", "(Select-Xml -Path servers.xml -XPath '//disk').Node"],
      missions: [
        { text: 'Look at the file <code>servers.xml</code> first. Then read it with <code>-Raw</code>, turn it into a tree with <code>[xml]</code>, and keep it in a new variable <code>$inv</code>.', hint: '$inv = [xml](Get-Content servers.xml -Raw)',
          test: (e) => e.ok && !!e.vars.inv && e.vars.inv.__type === 'System.Xml.XmlDocument' && !!e.vars.inv.servers },
        { text: '<code>$doc</code> holds the same tree, ready to use. Dot your way down and show the <code>name</code> of all three servers.', hint: '$doc.servers.server.name',
          test: (e) => same(e, 'web01', 'web02', 'sql01') && !/web01/.test(e.line) },
        { text: 'Show only the <code>ip</code> of <code>web02</code>. You can count from 0, or use <code>Where-Object</code>.', hint: '$doc.servers.server[1].ip',
          test: (e) => { const n = nodes(e); const v = n[0] && typeof n[0] === 'object' ? n[0].__text || Object.values(n[0]).join() : n[0]; return e.ok && n.length === 1 && v === '10.0.0.12' && !/10\.0\.0\.12/.test(e.line); } },
        { text: 'Find the disks with <code>free</code> below 10. Try <code>$doc.servers.server.disk | Where-Object { $_.free -lt 10 }</code>: nothing! In XML, <code>8</code> is <b>text</b>. Repair it with <code>[int]</code>.', hint: '$doc.servers.server.disk | Where-Object { [int]$_.free -lt 10 }',
          test: (e) => lowDisks(e) && !usesXPath(e) },
        { text: 'Ask the same with XPath, where <code>&lt;</code> compares numbers: <code>Select-Xml</code> with <code>-Path</code> and <code>-XPath \'//disk[@free &lt; 10]\'</code>. The elements are in the property <code>.Node</code>.', hint: "(Select-Xml -Path servers.xml -XPath '//disk[@free < 10]').Node",
          test: (e) => lowDisks(e) && usesXPath(e) },
        { text: 'Use XPath to show the addresses of the <b>web</b> servers only, as text. The path is <code>//server[@role=\'web\']/ip</code>, and an element has its text in <code>.InnerText</code>.', hint: "Select-Xml -Path servers.xml -XPath \"//server[@role='web']/ip\" | ForEach-Object { $_.Node.InnerText }",
          test: (e) => same(e, '10.0.0.11', '10.0.0.12') && usesXPath(e) },
        { text: 'Challenge: <code>web02</code> moves. Change its <code>ip</code> in <code>$doc</code> to <code>10.0.0.99</code>, and then show all three addresses.', hint: "$doc.servers.server[1].ip = '10.0.0.99'; $doc.servers.server.ip",
          test: (e) => same(e, '10.0.0.11', '10.0.0.99', '10.0.0.21') && /\$doc\b/i.test(e.line) },
        { text: 'Challenge: use one XPath to show the <b>names</b> of the servers that have a disk with less than 10 free.', hint: "Select-Xml -Path servers.xml -XPath '//server[disk/@free < 10]' | ForEach-Object { $_.Node.name }",
          test: (e) => { const n = nodes(e); return e.ok && usesXPath(e) && n.map((x) => (x && typeof x === 'object' ? x.Value : x)).join() === 'web02,sql01'; } }
      ]
    },

    code: [
      { label: 'servers.xml', lang: 'xml', src: XML },
      { label: 'Before: XML as text', lang: 'ps', src: `# depends on how the file is written: one element on each line,
# the attributes in this order, and double quotes
Get-Content -Path ./servers.xml |
    Where-Object { $_ -match 'name="(\\w+)" role="web"' } |
    ForEach-Object { $Matches[1] }` },
      { label: 'After: XML as a tree', lang: 'ps', src: `$doc = [xml](Get-Content -Path ./servers.xml -Raw)

$doc.servers.server | Where-Object role -eq 'web' | Select-Object name, ip

# numbers in XML are text, so convert them before you compare
$doc.servers.server.disk | Where-Object { [int]$_.free -lt 10 }` },
      { label: 'Many files: Select-Xml', lang: 'ps', src: `# which servers, in all these files, are low on disk space?
Select-Xml -Path ./inventory/*.xml -XPath '//server[disk/@free < 10]' |
    ForEach-Object {
        [pscustomobject]@{
            Server = $_.Node.name
            File   = $_.Path          # Select-Xml remembers the file
        }
    }` },
      { label: 'Change and save', lang: 'ps', src: `$path = Join-Path -Path $PWD -ChildPath 'servers.xml'
$doc  = [xml](Get-Content -Path $path -Raw)

$server = $doc.SelectSingleNode("//server[@name='web02']")
if ($server) {
    $server.ip = '10.0.0.99'               # write the new value as text
    $server.SetAttribute('role', 'cache')  # makes the attribute if it is missing
    $doc.Save($path)                       # give .Save() the full path
}` }
    ],

    tips: [
      'Convert before you compare: <code>[int]$_.free -lt 10</code>. <b>Why</b> values in XML arrive as text, and text is compared letter by letter. <code>\'8\' -lt 10</code> is <code>False</code>, because the character <code>8</code> comes after <code>1</code>. The full disk is then missing from your list, and you see no error.',
      'Use dots for a path you know, and XPath to search. <b>Why</b> dots are easy to read, but you must name each step. <code>//disk</code> finds every <code>disk</code> at any depth, and you can put a condition right behind it.',
      '<code>Select-Xml</code> gives you a wrapper, and the element is in <code>.Node</code>. <b>Why</b> the wrapper also holds the <code>Path</code> of the file, which you need when you search many files at once. Forget <code>.Node</code>, and the properties you ask for are just <code>$null</code>.',
      'Write <code>@($doc.servers.server)</code> before you use <code>[0]</code>, and count with <code>$doc.SelectNodes(\'//server\').Count</code>. <b>Why</b> if the file has only one <code>server</code>, you get that element and not a list with one item, so your script works with three servers and breaks with one. And with no server at all, <code>@( )</code> around <code>$null</code> still counts 1.',
      'Give <code>.Save()</code> a full path. <b>Why</b> it is a .NET method, and .NET does not always follow PowerShell when you change folders. A short name like <code>servers.xml</code> may end up in another folder, and your real file stays the same.'
    ],

    commands: [
      { cmd: '$doc = [xml](Get-Content -Path ./servers.xml -Raw)', why: 'Reads the file into a tree. If the XML is broken, you get an error here, and not strange results later. In Windows PowerShell 5.1, add <code>-Encoding UTF8</code> for a UTF-8 file, or letters like é may come out wrong.' },
      { cmd: "Select-Xml -Path ./servers.xml -XPath '//server'", why: 'Searches a file directly. You do not have to read it into a variable first.' },
      { cmd: "$doc.SelectNodes('//disk[@free < 10]')", why: 'Searches an XML tree you already have in a variable. You get the elements directly, so there is no <code>.Node</code>.' },
      { cmd: '$doc.OuterXml', why: 'Shows the tree as XML text again. Use it to check a change before you save the file.' },
      { cmd: "Select-Xml -Path ./app.xml -XPath '//x:item' -Namespace @{ x = 'http://example.com/app' }", why: 'For files with <code>xmlns="..."</code> at the top. You choose a short name (here <code>x</code>) and put it in front of each element name.' }
    ],

    gotcha: 'An XPath that finds nothing, without any error. There are two common reasons. First: XPath cares about capital letters, so <code>//Server</code> does not find <code>&lt;server&gt;</code>, although <code>$doc.Servers.Server</code> with dots works. Second: the file has <code>xmlns="..."</code> at the top. Then <code>//item</code> finds nothing, and you need <code>-Namespace</code>, as in the command list.',

    quiz: [
      { q: 'What does <code>$doc.servers.server.name</code> give you if the file has three <code>server</code> elements?',
        options: ['An error, because you must use <code>[0]</code>', 'Only the first name', 'All three names', 'The word <code>server</code>, three times'], answer: 2,
        why: 'The three elements arrive as a list, and PowerShell asks each one for its <code>name</code>. Use <code>[0]</code> only when you want a single one.' },
      { q: '<code>free="8"</code> is in the file. Why is <code>$disk.free -lt 10</code> <code>False</code>?',
        options: ['The value is text, so it is compared letter by letter', 'Attributes can only be read with XPath', '<code>-lt</code> does not work on XML', 'You must write <code>$disk.\'@free\'</code>'], answer: 0,
        why: 'The left side is text, so <code>10</code> becomes text too, and <code>8</code> comes after <code>1</code>. Write <code>[int]$disk.free -lt 10</code>. In XPath, <code>@free &lt; 10</code> compares numbers.' },
      { q: 'You need every <code>&lt;error&gt;</code> element from 50 XML files, and it can be at any depth. What fits best?',
        options: ['<code>$doc.log.error</code> for each file', "<code>Get-Content *.xml | Where-Object { $_ -like '*error*' }</code>", "<code>Import-Csv *.xml</code>", "<code>Select-Xml -Path *.xml -XPath '//error'</code>"], answer: 3,
        why: '<code>//error</code> looks at any depth, and <code>-Path</code> takes many files. Each result also knows its file. With dots you would have to know the exact path to every <code>error</code>.' }
    ]
  });
})();
