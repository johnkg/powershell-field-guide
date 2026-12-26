/* Left: what the short red line tells you. Right: the same errors through Get-Error. The Get-Error output is a shortened sample:
   the property names are real, many lines are left out and long values are cut. */
(function () {
  const cmd = (text, prompt) => Object.assign({ t: 'cmd', text }, prompt ? { prompt } : {});
  const out = (text, t) => ({ t: t || 'out', text });
  const missing = out("Get-Content: Cannot find path 'C:\\demo\\feb.csv' because it does not exist.", 'err');
  const parse = out('MethodInvocationException: Exception calling "Parse" with "1" argument(s): "The input string \'12a\' was not in a correct format."', 'err');
  const sample = () => out('(sample, shortened)', 'dim');

  PSG.lesson({
    id: 'err-get-error',

    lead: 'PowerShell shows an error as one short red message, but it keeps much more. <code>Get-Error</code> (PowerShell 7) prints the full story of the newest error: its type, its message, the command, the line, and any error hidden inside it.',
    why: 'The short message is often not enough to fix the problem. You see that something failed, but not which kind of error it is, or what was underneath it. Without the details you guess, change something and run it again. <code>Get-Error</code> shows the details of an error that already happened, so you do not have to make it happen again.',

    visual: {
      lanes: [
        { label: 'Only the short message', type: 'terminal', steps: [
          { h: 330, title: 'pwsh', prompt: 'PS> ', add: [cmd('Get-Content feb.csv'), missing] },
          { add: [cmd('$Error[0]'), missing] },
          { clear: true, add: [cmd("[int]::Parse('12a')"), parse] },
          { add: [cmd('$Error.Count'), out('2'), cmd('$Error[1]'), missing] },
          { clear: true, title: 'Windows PowerShell 5.1', add: [cmd('Get-Content feb.csv'), out("Cannot find path 'C:\\demo\\feb.csv' ...", 'err'), cmd('Get-Error'), out("The term 'Get-Error' is not recognized ...", 'err'), cmd('$Error[1] | Format-List * -Force'), sample(), out('Exception             : ...'), out('TargetObject          : C:\\demo\\feb.csv'), out('CategoryInfo          : ObjectNotFound'), out('InvocationInfo        : ...')] }
        ] },
        { label: 'Get-Error', type: 'terminal', steps: [
          { h: 330, title: 'pwsh', prompt: 'PS> ', add: [cmd('Get-Content feb.csv'), missing] },
          { clear: true, add: [cmd('Get-Error'), sample(), out('Exception      :'), out('  Type    : ...ItemNotFoundException', 'ok'), out('  Message : Cannot find path ...'), out('TargetObject   : C:\\demo\\feb.csv', 'ok'), out('CategoryInfo   : ObjectNotFound ...'), out('InvocationInfo :'), out('  MyCommand        : Get-Content'), out('  ScriptLineNumber : 1', 'ok'), out('  Line : Get-Content feb.csv', 'ok')] },
          { clear: true, add: [cmd("[int]::Parse('12a')"), parse, cmd('Get-Error'), sample(), out('Exception :'), out('  Type : ...MethodInvocationException'), out('  InnerException :', 'ok'), out('    Type    : System.FormatException', 'ok'), out("    Message : The input string '12a' ...", 'ok')] },
          { clear: true, add: [cmd('Get-Error -Newest 2'), sample(), out('Exception :'), out('  Type : ...MethodInvocationException'), out('  ...', 'dim'), out('Exception :'), out('  Type : ...ItemNotFoundException'), out('  ...', 'dim')] },
          { clear: true, add: [cmd('$details = Get-Error'), cmd('$details.Exception.InnerException.Message'), out("The input string '12a' was not in a correct format.", 'ok')] }
        ] }
      ],
      captions: [
        'The same mistake on both sides: <code>feb.csv</code> does not exist. You see one red message.',
        '<code>$Error</code> is the list of errors in this session, and <code>$Error[0]</code> is the newest. Left: showing it only prints the same message again. Right: <code>Get-Error</code> prints what is inside: the type, the file, the command and the line.',
        'Some errors have another error inside. Left: a long message about "calling Parse". Right: <code>InnerException</code> shows the real cause, a <code>FormatException</code>. The text <code>12a</code> is not a number.',
        'New errors go to the front, so the missing file is now <code>$Error[1]</code>. Right: <code>-Newest 2</code> shows the details of the two newest errors.',
        'Left: the missing file again, now in Windows PowerShell 5.1. It has no <code>Get-Error</code>, and trying it adds one more error to the list. There, use <code>Format-List * -Force</code> on the error. Right: <code>Get-Error</code> gives you an object, so you can also take out just one part.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: the message again', lang: 'ps', src: `Get-Content -Path .\\feb.csv

# shows the same short message
$Error[0]` },
      { label: 'After: the full story', lang: 'ps', src: `Get-Content -Path .\\feb.csv

# everything about the newest error
Get-Error

# the three newest errors
Get-Error -Newest 3

# one older error: 0 is the newest, so 1 is the one before it
$Error[1] | Get-Error` },
      { label: 'Write it to a log', lang: 'ps', src: `try {
    $sales = Get-Content -Path .\\feb.csv -ErrorAction Stop
}
catch {
    # $_ is the error that was caught
    $_ | Get-Error | Out-File -FilePath .\\errors.log -Append
    Write-Warning 'Could not read the sales file. See errors.log.'
}` },
      { label: 'Windows PowerShell 5.1', lang: 'ps', src: `# no Get-Error here, so show every property yourself
$Error[0] | Format-List -Property * -Force

# the error inside the error, if there is one
$Error[0].Exception.InnerException | Format-List -Property * -Force` }
    ],

    tips: [
      'Do not read all of it. Look at <code>Type</code>, <code>Message</code> and <code>InvocationInfo</code> first. <b>Why</b> they tell you what kind of error it is, what went wrong and which line did it. The rest is mostly for rare cases.',
      'See <code>InnerException</code>? Read the deepest one. <b>Why</b> the outer error often only says "the call failed", and the inner one says why.',
      'Copy the full <code>Type</code> into <code>catch [TypeName]</code>. <b>Why</b> you then handle only that problem, and other errors are not treated as if they were the same.',
      'Testing something? Run <code>$Error.Clear()</code> first. <b>Why</b> the list keeps old errors, up to 256 by default. When it starts empty, everything in it comes from your test.',
      'In PowerShell 7 the short format is called <code>ConciseView</code>. For one line with the kind of error instead of the message, set <code>$ErrorView = \'CategoryView\'</code>. <b>Why</b> this variable only changes how errors are <b>shown</b>. The saved error stays complete, so <code>Get-Error</code> still has all the details.'
    ],

    commands: [
      { cmd: 'Get-Error', why: 'Shows all details of the newest error, so you do not have to repeat the mistake to study it.' },
      { cmd: 'Get-Error -Newest 3', why: 'Shows the three newest errors. Often the first one that happened caused the others.' },
      { cmd: '$Error[0].Exception.GetType().FullName', why: 'Gives only the type name, ready for <code>catch [TypeName]</code>. Works in 5.1 too.' },
      { cmd: '$Error[0] | Format-List -Property * -Force', why: 'The way to see the details in Windows PowerShell 5.1. Without <code>-Force</code> you may get only the normal message.' }
    ],

    gotcha: 'Running <code>Get-Error</code> after a command that worked and thinking the result is about that command. It shows the newest error of the <b>session</b>, which can be an hour old. Check <code>Line</code> or <code>MyCommand</code> to see which command it belongs to. The list also belongs to one window: in a new window it starts empty.',

    quiz: [
      { q: 'Three commands failed, one after another. Which one is <code>$Error[0]</code>?',
        options: ['The first one that failed', 'The last one that failed', 'The most serious one', 'All three together'], answer: 1,
        why: 'New errors are put at the front of the list, so number 0 is the newest one. The first failure is now <code>$Error[2]</code>.' },
      { q: 'You run <code>Get-Error</code> in Windows PowerShell 5.1. What happens?',
        options: ['It shows the newest error', 'It shows all errors in the session', 'It shows nothing', 'An error: the name is not recognized'], answer: 3,
        why: '<code>Get-Error</code> was added in PowerShell 7.0. In 5.1, use <code>$Error[0] | Format-List -Property * -Force</code>.' },
      { q: 'The message says that calling a method failed, but not why. Where do you look in the output of <code>Get-Error</code>?',
        options: ['<code>InnerException</code>', '<code>ScriptLineNumber</code>', '<code>MyCommand</code>', '<code>TargetObject</code>'], answer: 0,
        why: 'The inner exception is the original error. The outer one was wrapped around it when PowerShell called the method.' }
    ]
  });
})();
