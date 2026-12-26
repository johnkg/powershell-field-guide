/* Both lanes try the same verbs; only the noun differs. Restart-Process is the guess that fails. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const found = (name) => [cmd('Get-Command -Name ' + name), out('Cmdlet   ' + name, 'ok')];

  PSG.lesson({
    id: 'start-verb-noun',

    lead: 'PowerShell commands are named <b>Verb-Noun</b>: what to do, then what to do it to. Nearly all the verbs come from a short approved list (<code>Where-Object</code>, <code>Sort-Object</code> and <code>ForEach-Object</code> are old exceptions), so once you know <code>Get-Service</code> you can make a good guess at <code>Start-Service</code> and <code>Stop-Service</code>.',
    why: 'Without the pattern, every command is one more word to memorise or look up. With it, you learn a few verbs once and use them everywhere. A guess can still be wrong, so this lesson also shows how to check it safely.',

    visual: {
      lanes: [
        { label: 'Noun: Service', type: 'terminal', steps: [
          { h: 250, prompt: 'PS> ', add: [out('(output trimmed to fit)', 'dim')].concat(found('Get-Service')) },
          { add: found('Start-Service') },
          { add: found('Stop-Service') },
          { add: found('Restart-Service') },
          { clear: true, add: [cmd('(Get-Command -Noun Service).Name'), out('Get-Service'), out('New-Service'), out('Remove-Service'), out('Restart-Service', 'ok'), out('Resume-Service'), out('Set-Service'), out('Start-Service'), out('Stop-Service'), out('Suspend-Service')] }
        ] },
        { label: 'Noun: Process', type: 'terminal', steps: [
          { h: 250, prompt: 'PS> ', add: [out('(output trimmed to fit)', 'dim')].concat(found('Get-Process')) },
          { add: found('Start-Process') },
          { add: found('Stop-Process') },
          { add: [cmd('Get-Command -Name Restart-Process'), out("Get-Command: The term 'Restart-Process' is not recognized", 'err')] },
          { clear: true, add: [cmd('(Get-Command -Noun Process).Name'), out('Debug-Process'), out('Get-Process'), out('Start-Process'), out('Stop-Process'), out('Wait-Process')] }
        ] }
      ],
      captions: [
        'Two things you might manage: services and processes. <code>Get-</code> shows them. <code>Get-Command</code> only checks that a name exists; it does not run it.',
        'Change the verb to <code>Start</code> and keep the noun. Both guesses are right.',
        '<code>Stop</code> is the partner of <code>Start</code>, so it is a sensible next guess. Right again, twice.',
        'A guess is not a promise: <code>Restart-Service</code> exists, but PowerShell has no <code>Restart-Process</code>.',
        'So stop guessing and ask for every command with that noun. (<code>Remove-Service</code> is not in 5.1, and extra modules can make your list longer.)'
      ],
      interval: 2800
    },

    code: [
      { label: 'Natural guesses that fail', lang: 'ps', src: `# These names do not come with PowerShell
List-Service              # List is not an approved verb
Get-Services              # nouns are singular
Create-Item               # Create is not an approved verb
Delete-Item -Path .\\old.txt` },
      { label: 'The PowerShell way', lang: 'ps', src: `Get-Service                       # show, list, read:  Get
Get-Service -Name Spooler         # one or many: the noun stays singular
New-Item -Path .\\new.txt          # create, make:      New
Remove-Item -Path .\\old.txt       # delete, erase:     Remove` },
      { label: 'Check a guess', lang: 'ps', src: `# Does this name exist? This does not run it.
Get-Command -Name Restart-Service

# I know the thing, but not what I can do with it
Get-Command -Noun Service

# I only know part of the noun
Get-Command -Noun *Service*` }
    ],

    tips: [
      'Check a guess with <code>Get-Command</code> before you run it. <b>Why</b> a right guess runs straight away, and <code>Stop-</code> or <code>Remove-</code> commands change things. Looking first costs nothing.',
      'Learn verbs in pairs: <code>Get</code>/<code>Set</code>, <code>Start</code>/<code>Stop</code>, <code>Add</code>/<code>Remove</code>, <code>Enable</code>/<code>Disable</code>, <code>Import</code>/<code>Export</code>. <b>Why</b> when you know one half, you have a good first guess for its partner.',
      'Keep the noun singular: <code>Get-Process</code>, not <code>Get-Processes</code>. <b>Why</b> the naming rules ask for singular nouns even when a command returns hundreds of things, so you never have to wonder about the "s".',
      'New here? Start with <code>Get-</code> commands. <b>Why</b> <code>Get</code> is the verb for fetching information, so these are the gentlest ones to explore with.',
      'Name your own functions the same way, with a verb from <code>Get-Verb</code>. <b>Why</b> other people can then guess your command too. An unapproved verb still works, but PowerShell shows a warning when it is loaded from a module.'
    ],

    commands: [
      { cmd: 'Get-Verb', why: 'Lists the approved verbs. PowerShell 7 also shows a short description, so you can pick the verb that fits.' },
      { cmd: 'Get-Command -Noun Service', why: 'You know the thing, and this shows what you can do with it. Faster and more reliable than guessing verbs one by one.' },
      { cmd: 'Get-Command -Verb Export', why: 'The other way round: you know the action, and this shows what you can do it to.' },
      { cmd: 'Get-Command -Name *network*', why: 'Searches the whole name when you only have a rough idea. It can also list programs that are not PowerShell commands.' }
    ],

    gotcha: 'Treating a good guess as proof that the command exists. When a name is "not recognized", people often assume PowerShell is broken. Usually the verb has another name (<code>Remove</code>, not <code>Delete</code>), the noun has an extra "s", or the command lives in a module that is not installed on this PC. Search with <code>Get-Command -Noun</code> and you will see what you really have.',

    quiz: [
      { q: 'You want to delete a file. Which name follows PowerShell\'s naming rules?',
        options: ['<code>Delete-Item</code>', '<code>Remove-Item</code>', '<code>Erase-File</code>', '<code>Remove-Items</code>'], answer: 1,
        why: '<code>Remove</code> is the approved verb, and the guidelines tell command authors not to use <code>Delete</code> for it. The noun is singular, so there is no "s".' },
      { q: 'You know <code>Get-Process</code> and guess that <code>Restart-Process</code> exists. What is the best next step?',
        options: ['Run it and see what happens', 'Trust it, because each noun has every verb', 'Give up and restart the PC', 'Run <code>Get-Command -Noun Process</code>'], answer: 3,
        why: 'Nouns do not come with every verb. <code>Get-Command -Noun Process</code> lists the ones that exist without running any of them.' },
      { q: 'Your PC has 200 services. Which command shows them all?',
        options: ['<code>Get-Service</code>', '<code>Get-Services</code>', '<code>List-Service</code>', '<code>Get-AllService</code>'], answer: 0,
        why: 'The noun stays singular however many results come back. Without a name, <code>Get-Service</code> returns all the services you are allowed to see.' }
    ]
  });
})();
