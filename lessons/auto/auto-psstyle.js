/* Rules checked against about_ANSI_Terminals on learn.microsoft.com: since 7.2.6, Out-File keeps a plain string unchanged,
   so OutputRendering cleans tables and the screen, not a string that already holds colour codes.
   Green = ESC[32m (5 characters), Reset = ESC[0m (4), so 'Backup OK' grows from 9 to 18. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const START = [cmd('$green = $PSStyle.Foreground.Green'), cmd('$off = $PSStyle.Reset')];
  const PLAIN = cmd("$PSStyle.OutputRendering = 'PlainText'");
  const NOTE = out('log.txt opened in Notepad:', 'dim');

  PSG.lesson({
    id: 'auto-psstyle',

    lead: '<code>$PSStyle</code> gives you colours and bold text by name, such as <code>$PSStyle.Foreground.Green</code>. Add the colour only when you show the text, and keep the text itself plain. Then your log files stay clean.',
    why: 'A colour is not separate from your text. It is a hidden code <b>inside</b> it. Save coloured text to a log and the log fills up with junk like <code>[32m</code>. Compare it, and <code>-eq \'Backup OK\'</code> says False, although it looks the same on screen.',

    visual: {
      lanes: [
        { label: 'Colour saved in the text', type: 'terminal', steps: [
          { h: 250, title: 'pwsh', prompt: 'PS> ', add: START },
          { clear: true, add: [cmd('$line = "${green}Backup OK$off"'), cmd('$line'), out('Backup OK', 'ok')] },
          { add: [cmd('$line.Length'), out('18', 'warn'), cmd("$line -eq 'Backup OK'"), out('False', 'err')] },
          { clear: true, add: [cmd('$line | Out-File log.txt'), NOTE, out('␛[32mBackup OK␛[0m', 'err')] },
          { add: [PLAIN, cmd('$line'), out('Backup OK'), cmd('$line | Out-File log.txt'), NOTE, out('␛[32mBackup OK␛[0m', 'err')] }
        ] },
        { label: 'Colour added on screen', type: 'terminal', steps: [
          { h: 250, title: 'pwsh', prompt: 'PS> ', add: START },
          { clear: true, add: [cmd("$line = 'Backup OK'"), cmd('"$green$line$off"'), out('Backup OK', 'ok')] },
          { add: [cmd('$line.Length'), out('9', 'ok'), cmd("$line -eq 'Backup OK'"), out('True', 'ok')] },
          { clear: true, add: [cmd('$line | Out-File log.txt'), NOTE, out('Backup OK', 'ok')] },
          { add: [PLAIN, cmd('"$green$line$off"'), out('Backup OK'), cmd('$line | Out-File log.txt'), NOTE, out('Backup OK', 'ok')] }
        ] }
      ],
      captions: [
        'Same start: <code>$green</code> holds the code that switches green on, and <code>$off</code> holds the code that switches every style off again.',
        'Both print a green line. Left: the colour codes are saved in <code>$line</code>. Right: <code>$line</code> stays plain, and the codes are added only for the screen.',
        'You cannot see the codes, but they are characters. Left: 18 characters instead of 9, and the comparison fails.',
        'Now write <code>$line</code> to a log. Left: the codes go into the file. Right: the log holds only the text.',
        '<code>PlainText</code> takes the colour off the screen on both sides. It does not clean the left log, because a string goes into the file unchanged.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: number codes', lang: 'ps', src: `# which colour is 32? and what does 0 do?
"\`e[32mOK\`e[0m     server1"
"\`e[31mFailed\`e[0m server2"` },
      { label: 'After: names', lang: 'ps', src: `$green = $PSStyle.Foreground.Green
$red   = $PSStyle.Foreground.Red
$off   = $PSStyle.Reset

"\${green}OK$off     server1"
"\${red}Failed$off server2"` },
      { label: 'Colour for you, plain for the log', lang: 'ps', src: `foreach ($name in 'Spooler', 'W32Time') {
    $status = (Get-Service -Name $name).Status      # Windows only
    $line   = "$name is $status"

    # the log gets the plain text
    $line | Out-File -FilePath ./services.log -Append

    # the screen gets the colour
    $colour = $status -eq 'Running' ? $PSStyle.Foreground.Green : $PSStyle.Foreground.Red
    "$colour$line$($PSStyle.Reset)"
}` },
      { label: 'Switch colours off', lang: 'ps', src: `# in this session
$PSStyle.OutputRendering = 'PlainText'

# back to the default
$PSStyle.OutputRendering = 'Host'

# or for a new pwsh: it looks for NO_COLOR when it starts
$env:NO_COLOR = '1'
pwsh -NoProfile -File ./report.ps1
Remove-Item -Path Env:NO_COLOR` }
    ],

    tips: [
      'End coloured text with <code>$PSStyle.Reset</code>. <b>Why</b> a colour stays on until something switches it off. Without the reset, the rest of the text, and maybe the lines after it, get the colour too.',
      'Write the word as well: <code>OK</code> or <code>Failed</code>, not only green or red. <b>Why</b> colours are lost in a log, and some people cannot tell red from green.',
      'You do not need <code>PlainText</code> to save a normal table to a file. <b>Why</b> the default setting is <code>Host</code>: colours that PowerShell adds itself, like the ones in <code>Get-ChildItem</code>, are removed when you write the output to a file. It is the codes <b>you</b> put in a string that stay.',
      'One whole line in one colour? <code>Write-Host \'Done\' -ForegroundColor Green</code> is enough. <b>Why</b> it is short, it resets the colour for you, and it also works in Windows PowerShell 5.1. Remember that it only shows text and does not pass it on.',
      'Check the version if you share the script. <b>Why</b> <code>$PSStyle</code> arrived in PowerShell 7.2. In older versions, names like <code>$PSStyle.Foreground.Green</code> are empty, so the text prints without colour. But <code>FromRgb()</code> and setting <code>OutputRendering</code> give errors, and a script that uses <code>? :</code> does not start in 5.1.'
    ],

    commands: [
      { cmd: '$PSStyle', why: 'Lists the styles and colours you can use, each one shown in its own style.' },
      { cmd: '"$($PSStyle.Bold)Total: 12$($PSStyle.Reset)"', why: 'Makes one line stand out. <code>Italic</code> and <code>Underline</code> work the same way, if your terminal can show them.' },
      { cmd: '"$($PSStyle.Foreground.FromRgb(255, 140, 0))Slow$($PSStyle.Reset)"', why: 'Any colour you like, made from red, green and blue. Here it is orange, which has no name of its own.' },
      { cmd: "$line -replace '\\x1b\\[[0-9;]*m'", why: 'Removes colour codes from text that already has them, for example before you write it to a log.' }
    ],

    gotcha: 'Setting <code>$PSStyle.OutputRendering = \'PlainText\'</code> and expecting clean logs. It cleans what you see on screen, and tables that PowerShell formats. But when you send a <b>string</b> to <code>Out-File</code>, it is written exactly as it is, colour codes included. (This is how it works since version 7.2.6.) So keep the string plain, and add the colour only when you show it.',

    quiz: [
      { q: '<code>$t = "$($PSStyle.Foreground.Red)Failed$($PSStyle.Reset)"</code>. In PowerShell 7, what does <code>$t -eq \'Failed\'</code> give?',
        options: ['False', 'True', 'True, in red', 'An error'], answer: 0,
        why: 'The colour codes are characters inside the string, so the two texts are different. Compare the plain text, and colour it afterwards.' },
      { q: 'What does <code>$PSStyle.Reset</code> do?',
        options: ['Clears the screen', 'Puts <code>$PSStyle</code> back to its default settings', 'Deletes the colour codes from a string', 'Switches all colours and styles off from that point'], answer: 3,
        why: 'It is one more code in the text. It says "back to normal from here". It does not remove the codes that came before it.' },
      { q: 'You want a green line on screen and a clean log. What is the best way?',
        options: ['Save the green text and send it to the log', 'Keep the text plain, log it, and add the colour only on screen', 'Use <code>PlainText</code> and log the green text', 'Leave out <code>$PSStyle.Reset</code>'], answer: 1,
        why: 'A log gets the string exactly as it is. If the string never had colour codes in it, the log is clean with any setting.' }
    ]
  });
})();
