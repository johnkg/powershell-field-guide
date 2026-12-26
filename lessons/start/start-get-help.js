/* Same question in both lanes: how do I sort biggest first? Help text and examples are made up to fit; parameter names and order follow the real page. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const basic = () => [out('(sample help text)', 'dim'), cmd('Get-Help Sort-Object'), out('NAME'), out('  Sort-Object'), out('SYNOPSIS'), out('  Sorts objects by property values.'),
    out('SYNTAX'), out('  Sort-Object ... [-Descending] ...')];
  const par = (name, text, t) => [out('-' + name, t), out('  ' + text, t)];

  PSG.lesson({
    id: 'start-get-help',

    lead: '<code>Get-Help</code> is the manual built into PowerShell. Add <code>-Examples</code> and it skips the theory and shows commands you can copy and change.',
    why: 'Copying a command from a random web page can give you something old, or something made for another version. <code>Get-Help</code> describes the commands on your own computer, and once its files are downloaded it works without internet. Knowing how to ask for one small part saves you from scrolling through pages to find one line.',

    visual: {
      lanes: [
        { label: 'Read everything', type: 'terminal', steps: [
          { h: 240, prompt: 'PS> ', add: basic() },
          { clear: true, add: [out('(sample help text)', 'dim'), cmd('Get-Help Sort-Object -Full'), out('NAME'), out('SYNOPSIS'), out('SYNTAX'), out('DESCRIPTION'), out('  (several paragraphs)', 'dim'), out('PARAMETERS')].concat(par('Bottom', 'How many to take from the end.')) },
          { add: par('CaseSensitive', 'Capital letters matter.').concat(par('Culture', 'Sort rules of one language.')) },
          { add: par('Descending', 'Biggest first.', 'ok').concat([out('  (inputs, notes and examples follow)', 'dim')]) },
          { clear: true, add: [out('(a new computer)', 'dim'), cmd('Get-Help Sort-Object -Examples'), out('REMARKS'), out('  Get-Help cannot find the Help files for this cmdlet on this computer. It is displaying only partial help.', 'warn')] }
        ] },
        { label: 'Ask for one part', type: 'terminal', steps: [
          { h: 240, prompt: 'PS> ', add: basic() },
          { clear: true, add: [out('(sample help text)', 'dim'), cmd('Get-Help Sort-Object -Examples'), out('Example 1: Sort by one property'), out('  Get-Process | Sort-Object WS'), out('Example 2: Biggest first', 'ok'), out('  Get-Process |', 'ok'), out('    Sort-Object WS -Descending', 'ok')] },
          { add: [cmd('Get-Process | Sort-Object CPU -Descending'), out('chrome     512.3'), out('Code       241.9'), out('...', 'dim')] },
          { clear: true, add: [out('(sample help text)', 'dim'), cmd('Get-Help Sort-Object -Parameter Descending')].concat(par('Descending', 'Biggest first.', 'ok')) },
          { clear: true, add: [out('(the same new computer)', 'dim'), cmd('Update-Help'), out('(downloading help files)', 'dim'), cmd('Get-Help Sort-Object -Examples'), out('Example 1: Sort by one property', 'ok'), out('Example 2: Biggest first', 'ok')] }
        ] }
      ],
      captions: [
        'Both sides want to know how to sort with the biggest first. Plain <code>Get-Help</code> says what the command does and how to write it, but shows no examples.',
        'Left: <code>-Full</code> prints the whole manual page. Right: <code>-Examples</code> prints only the name, a one-line summary and the examples. The answer is example 2.',
        'Left is still reading about parameters. Right has already copied the example, changed <code>WS</code> to <code>CPU</code> and run it.',
        'Left finally reaches <code>-Descending</code>. Right asks about that one parameter by name with <code>-Parameter</code>.',
        'No examples on your computer? The help files are a separate download. Run <code>Update-Help</code> once, then ask again.'
      ],
      interval: 2800
    },

    sandbox: {
      title: 'Try it: ask the manual',
      suggest: ['Get-Help Get-Process', 'Get-Help Get-Service -Examples', 'Get-Help Get-Process -Parameter Name', 'Get-Help *process*'],
      missions: [
        { text: 'Open the help page for <code>Sort-Object</code>. Find the line that says how to write the command.', hint: 'Get-Help Sort-Object',
          test: (e) => e.ok && e.has('Get-Help') && /NAME\s+Sort-Object/.test(e.text) && /SYNTAX/.test(e.text) },
        { text: 'That page had no examples. Show <b>only the examples</b> for <code>Sort-Object</code>.', hint: 'Get-Help Sort-Object -Examples',
          test: (e) => e.ok && e.has('Get-Help') && /NAME\s+Sort-Object/.test(e.text) && /Example 1/.test(e.text) && !/SYNTAX/.test(e.text) },
        { text: 'Put an example to work: list all processes, with the one that uses the most memory (<code>WS</code>) at the top.', hint: 'Get-Process | Sort-Object -Property WS -Descending',
          test: (e) => e.ok && e.has('Get-Process') && e.has('Sort-Object') && e.out.length === 12 && e.out.map((r) => (r.__fmt ? r.o : r)).every((o, n, a) => o.WS != null && (n === 0 || a[n - 1].WS >= o.WS)) },
        { text: 'What does the <code>Filter</code> parameter of <code>Get-ChildItem</code> do? Show the help for <b>that one parameter</b>, not the whole page.', hint: 'Get-Help Get-ChildItem -Parameter Filter',
          test: (e) => e.ok && e.has('Get-Help') && /^\s*-Filter\b/.test(e.text) && !/^\s*-(Path|Include|File|Recurse|Name)\b/m.test(e.text) && !/NAME/.test(e.text) },
        { text: 'You know the topic but not the command. Search the help for every page with <code>service</code> in its name.', hint: 'Get-Help *service*',
          test: (e) => e.ok && e.has('Get-Help') && e.out.length >= 8 && e.out.every((o) => /service/i.test(o.Name) && o.Category) },
        { text: 'Help also has pages about ideas, not commands. Their names all start with <code>about_</code>. List them.', hint: 'Get-Help about_*',
          test: (e) => e.ok && e.has('Get-Help') && e.out.length >= 8 && e.out.every((o) => /^about_/i.test(o.Name)) },
        { text: 'Pick from that list: open the page that explains the <code>*</code> and <code>?</code> characters.', hint: 'Get-Help about_Wildcards',
          test: (e) => e.ok && e.has('Get-Help') && /ABOUT_WILDCARDS/.test(e.text) },
        { text: 'Challenge: find the total size of the files in this folder. You need <code>Measure-Object</code>. Read its examples first, then run the right one.', hint: 'Get-ChildItem -File | Measure-Object -Property Length -Sum',
          test: (e) => e.ok && /Measure/i.test(e.line) && e.out.length === 1 && (e.out[0] === 7418660 || (e.out[0] != null && e.out[0].Sum === 7418660)) }
      ]
    },

    code: [
      { label: 'The whole manual page', lang: 'ps', src: `# complete, but long: you scroll to find one line
Get-Help Get-ChildItem -Full` },
      { label: 'Only the part you need', lang: 'ps', src: `# commands you can copy and change
Get-Help Get-ChildItem -Examples

# one parameter
Get-Help Get-ChildItem -Parameter Filter

# the web page, in your browser
Get-Help Get-ChildItem -Online` },
      { label: 'Get the help files', lang: 'ps', src: `# PowerShell 7: no administrator needed, saved for your user account
Update-Help

# Windows PowerShell 5.1: start PowerShell with "Run as administrator" first
Update-Help

# if it complains about your language, ask for the English files
Update-Help -UICulture en-US` },
      { label: 'Search the help', lang: 'ps', src: `# every help page with "service" in its name
Get-Help *service*

# pages that explain ideas instead of commands
Get-Help about_*
Get-Help about_Wildcards` }
    ],

    tips: [
      'Run <code>Update-Help</code> once on a new computer. <b>Why</b> the help files for the built-in commands are not included. Without them you only get an automatic page with the name and syntax, and <code>-Examples</code> has nothing to show.',
      'Use <code>-Online</code> when you have internet. <b>Why</b> it opens the web page for that command in your browser, which is easier to read and does not need the downloaded files. (The sandbox only prints a note.)',
      'Type <code>help</code> instead of <code>Get-Help</code> for long pages. <b>Why</b> it shows one screen at a time, so the top does not fly past. Press the space bar for the next page and <kbd>Q</kbd> to stop.',
      'Already typed the command? Add <code>-?</code>, as in <code>Get-ChildItem -?</code>. <b>Why</b> it shows the same basic help as <code>Get-Help</code> and does not run the command. (Not in the sandbox.)'
    ],

    commands: [
      { cmd: 'Get-Help Get-ChildItem -Examples', why: 'Shows working commands first, so you can copy one and change it.' },
      { cmd: 'Get-Help Get-ChildItem -Parameter Filter', why: 'Explains one parameter, so you do not have to scroll through the rest.' },
      { cmd: 'Get-Help about_*', why: 'Lists the pages about ideas, such as wildcards and operators. The list is empty or short until you have run <code>Update-Help</code>.' },
      { cmd: 'Update-Help', why: 'Downloads the help files, so examples and descriptions work even when you are offline later.' }
    ],

    gotcha: 'Typing the square brackets from the <code>SYNTAX</code> section. In <code>Get-Service [[-Name] &lt;string[]&gt;]</code> the brackets around something mean "you may leave this out", and <code>&lt;string[]&gt;</code> means "put text here, one or more". So the real command is <code>Get-Service -Name Spooler</code>, or just <code>Get-Service Spooler</code>, with no brackets.',

    quiz: [
      { q: 'You have never used <code>Group-Object</code>. What is the fastest way to see commands you can copy?',
        options: ['<code>Get-Help Group-Object -Full</code>', '<code>Get-Help Group-Object -Examples</code>', '<code>Get-Help about_*</code>', '<code>Update-Help Group-Object</code>'], answer: 1,
        why: '<code>-Examples</code> shows only the name, a short summary and the examples. <code>-Full</code> has them too, but you must scroll past everything else.' },
      { q: 'On a new computer, <code>Get-Help Get-Process -Examples</code> shows no examples. Why?',
        options: ['<code>Get-Process</code> has no examples', 'You must be an administrator to read help', '<code>-Examples</code> only works online', 'The help files have not been downloaded yet'], answer: 3,
        why: 'Help files for the built-in commands are a separate download. Run <code>Update-Help</code>, or use <code>-Online</code> to read the web page.' },
      { q: 'What does <code>Get-Help *process*</code> do?',
        options: ['Lists the help pages with "process" in the name', 'Shows the full help of <code>Get-Process</code>', 'Gives an error, because help needs an exact name', 'Lists the processes that are running'], answer: 0,
        why: 'The stars stand for "anything". When several names match, you get a list to choose from instead of one page.' }
    ]
  });
})();
