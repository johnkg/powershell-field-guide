/* cart.ps1 adds up 2 x 3 (Pen) + 10 x 1 (Book) = 16, but line 5 has = instead of +=, so it shows 10.
   Left: finding it with Write-Host, one edit and one run at a time. Right: one breakpoint on line 5.
   Debugger output is a shortened sample: real consoles also print the path and the next line of code. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const dbg = (text) => ({ t: 'cmd', text, prompt: '[DBG]: PS>> ' });
  const out = (text, t) => ({ t: t || 'out', text });
  const note = (text) => out(text, 'dim');
  const count = (edits, runs, tone) => [{ label: 'edits to the script', value: edits, tone: tone || '' }, { label: 'runs', value: runs }];
  const RUN = [cmd('.\\cart.ps1'), out('Total: 10', 'err'), note('# 2 x 3 + 10 x 1 should be 16')];
  const HIT = out("Hit Line breakpoint on 'cart.ps1:5'", 'warn');

  PSG.lesson({
    id: 'err-debugging',

    lead: 'A <b>breakpoint</b> pauses your script at a place you choose. While it waits, you can look at the variables, run commands and go on line by line. Set one with <code>Set-PSBreakpoint</code>, with <code>Wait-Debugger</code> inside the script, or with <kbd>F9</kbd> in VS Code.',
    why: 'With <code>Write-Host</code> you must guess what to print, change the script, run it again, and later remove every line. When the script is paused, you can ask any question at once, and the script itself stays as it was.',

    visual: {
      lanes: [
        { label: 'Write-Host everywhere', type: 'terminal', steps: [
          { h: 280, title: 'pwsh', prompt: 'PS> ', add: RUN, meters: count(0, 1) },
          { add: [note('# edit: print $sum'), cmd('.\\cart.ps1'), out('sum is 6'), out('sum is 10'), out('Total: 10', 'err')], meters: count(1, 2) },
          { clear: true, add: [note('# edit: print the item too'), cmd('.\\cart.ps1'), out('Pen 2 3'), out('sum is 6'), out('Book 10 1'), out('sum is 10'), out('Total: 10', 'err')], meters: count(2, 3, 'warn') },
          { clear: true, add: [note('# edit: print $sum before line 5 too'), cmd('.\\cart.ps1'), out('Pen 2 3'), out('before 0'), out('sum is 6'), out('Book 10 1'), out('before 6', 'warn'), out('sum is 10', 'warn'), out('Total: 10', 'err')], meters: count(3, 4, 'bad') },
          { clear: true, add: [note('# edit: fix line 5, remove Write-Host'), cmd('.\\cart.ps1'), out('sum is 6', 'err'), out('sum is 16', 'err'), out('Total: 16', 'ok'), note('# one Write-Host was forgotten')], meters: count(4, 5, 'bad') }
        ] },
        { label: 'Breakpoint', type: 'terminal', steps: [
          { h: 280, title: 'pwsh', prompt: 'PS> ', add: RUN, meters: count(0, 1) },
          { clear: true, add: [cmd('Set-PSBreakpoint -Script cart.ps1 -Line 5'), note('(sample, shortened)'), out('ID Script   Line'), out(' 0 cart.ps1    5'), cmd('.\\cart.ps1'), HIT], meters: count(0, 2) },
          { add: [dbg('$item.Name'), out('Pen', 'ok'), dbg('$sum'), out('0', 'ok')], meters: count(0, 2, 'good') },
          { clear: true, add: [dbg('c'), HIT, dbg('$item.Name'), out('Book'), dbg('$sum'), out('6', 'ok'), dbg('v'), note('(line 5 has run)'), dbg('$sum'), out('10', 'warn'), note('# not 16: the 6 is gone')], meters: count(0, 2, 'good') },
          { clear: true, add: [dbg('q'), cmd('Get-PSBreakpoint | Remove-PSBreakpoint'), note('# edit: fix line 5'), cmd('.\\cart.ps1'), out('Total: 16', 'ok')], meters: count(1, 3, 'good') }
        ] }
      ],
      captions: [
        'The script adds up a small shopping cart. The total should be 16, but it shows 10, and there is no error message.',
        'Left: you add a <code>Write-Host</code> and run again. Right: you set a breakpoint on line 5, and the script pauses <b>before</b> that line runs.',
        'You also want to see the item. Left: another edit, another run. Right: the prompt now starts with <code>[DBG]</code>, and you just type the names of the variables.',
        'Right: <code>c</code> continues to the next stop, and <code>v</code> runs one line. <code>$sum</code> goes from 6 to 10, so line 5 replaces the sum: it uses <code>=</code> where it needs <code>+=</code>. Left: you get there too, after a third edit.',
        'Fix line 5. Left: you must also remove every <code>Write-Host</code>, and one was missed. Right: <code>q</code> stops the script, and one command removes the breakpoint.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: Write-Host', lang: 'ps', src: `# cart.ps1, full of lines you must remove later
function Get-Total {
    param($Items)
    $sum = 0
    foreach ($item in $Items) {
        Write-Host "$($item.Name) $($item.Price) $($item.Qty)"
        Write-Host "before $sum"
        $sum = $item.Price * $item.Qty
        Write-Host "sum is $sum"
    }
    $sum
}` },
      { label: 'After: cart.ps1 stays clean', lang: 'ps', src: `function Get-Total {
    param($Items)
    $sum = 0
    foreach ($item in $Items) {
        $sum = $item.Price * $item.Qty      # line 5: should be +=
    }
    $sum
}

$cart = @(
    [pscustomobject]@{ Name = 'Pen';  Price = 2;  Qty = 3 }
    [pscustomobject]@{ Name = 'Book'; Price = 10; Qty = 1 }
)
$total = Get-Total -Items $cart
"Total: $total"` },
      { label: 'Where to pause', lang: 'ps', src: `# before line 5 runs
Set-PSBreakpoint -Script .\\cart.ps1 -Line 5

# just before $sum gets a new value (the name has no $ here)
Set-PSBreakpoint -Script .\\cart.ps1 -Variable sum -Mode Write

# each time the function is called
Set-PSBreakpoint -Script .\\cart.ps1 -Command Get-Total

# only for some items: the block decides, and break means "pause here"
Set-PSBreakpoint -Script .\\cart.ps1 -Line 5 -Action {
    if ($item.Price -gt 5) { break }
}` },
      { label: 'At the [DBG] prompt', lang: 'ps', src: `# type a letter and press Enter
# s   step into: run the next statement, go inside functions
# v   step over: run the next statement, do not stop inside functions
# o   step out:  finish this function, stop after it
# c   continue:  run to the next breakpoint or to the end
# l   list:      show the code around this line
# k   call stack: show which function called which
# q   quit:      stop the script
# ?   help:      show all of these

# anything else runs as normal PowerShell
$item
$Items.Count` },
      { label: 'Wait-Debugger', lang: 'ps', src: `function Get-Total {
    param($Items)
    $sum = 0
    foreach ($item in $Items) {
        if ($item.Qty -lt 0) {
            Wait-Debugger      # pause here; remove this after debugging
        }
        $sum += $item.Price * $item.Qty
    }
    $sum
}` }
    ],

    tips: [
      'For everyday work, use VS Code with the PowerShell extension: <kbd>F9</kbd> sets a breakpoint on the line, <kbd>F5</kbd> starts the script, <kbd>F10</kbd> steps over and <kbd>F11</kbd> steps into. <b>Why</b> you see the code and the variables while you step. The old PowerShell ISE only works with 5.1 and gets no new features.',
      'Use <code>v</code> for functions you trust, and <code>s</code> only for the one you suspect. <b>Why</b> <code>s</code> goes into every function on the way, and you quickly forget where you started. If you went in by mistake, <code>o</code> takes you out.',
      'To see <code>$_</code> or <code>$args</code>, first save it in the script: <code>$current = $_</code>. Then pause on a line after that. <b>Why</b> at the <code>[DBG]</code> prompt these variables belong to the debugger, so you would see the wrong value.',
      'In a long loop, add <code>-Action</code> with a condition. <b>Why</b> a normal breakpoint stops every time. With 10,000 items you would press <code>c</code> thousands of times before you reach the bad one.',
      'Add <code>-Script</code> to <code>-Variable</code> and <code>-Command</code> breakpoints. <b>Why</b> without it they work for everything you run in that window, so another script that uses the same name will pause too.'
    ],

    commands: [
      { cmd: 'Set-PSBreakpoint -Script .\\cart.ps1 -Line 5', why: 'Pauses before line 5, without a change to the file. It works in this window, for this session.' },
      { cmd: 'Set-PSBreakpoint -Script .\\cart.ps1 -Variable sum', why: 'Pauses just before <code>$sum</code> gets a new value. Good when a variable is wrong and you do not know which line does it.' },
      { cmd: 'Get-PSBreakpoint', why: 'Lists your breakpoints. Look here when a script stops and you do not remember why.' },
      { cmd: 'Get-PSBreakpoint | Remove-PSBreakpoint', why: 'Removes all of them, so your next run does not stop by surprise.' },
      { cmd: 'Get-PSBreakpoint | Disable-PSBreakpoint', why: 'Turns them off but keeps them. <code>Enable-PSBreakpoint</code> brings them back, so you do not have to set them again.' }
    ],

    gotcha: 'Leaving <code>Wait-Debugger</code> in a script that runs at night. It is part of the file, so it goes wherever the script goes. The script can stop there and wait for somebody to type, and then it looks as if it hangs. Search for it before you share or schedule a script: <code>Select-String -Path .\\*.ps1 -Pattern \'Wait-Debugger\'</code>. A breakpoint from <code>Set-PSBreakpoint</code> is not saved in the file, so it does not have this problem.',

    quiz: [
      { q: 'You are at the <code>[DBG]</code> prompt. The next line calls a long function that you trust. What do you type to run it without stopping inside?',
        options: ['<code>s</code>', '<code>l</code>', '<code>v</code>', '<code>q</code>'], answer: 2,
        why: '<code>v</code> steps over: the function runs, and you stop at the line after it (unless there is a breakpoint inside). <code>s</code> would take you into the function.' },
      { q: 'You run <code>Set-PSBreakpoint -Script .\\cart.ps1 -Variable sum</code>. When does the script pause?',
        options: ['Just before <code>$sum</code> gets a new value', 'Each time <code>$sum</code> is read', 'Only when <code>$sum</code> is empty', 'Once, when the script ends'], answer: 0,
        why: 'The default is <code>-Mode Write</code>. Use <code>-Mode Read</code> or <code>-Mode ReadWrite</code> if you also want to stop when the value is used.' },
      { q: 'A scheduled script worked in your tests. Now it never finishes, and there is no error. Which line would explain this?',
        options: ['<code>Get-PSBreakpoint</code>', '<code>Wait-Debugger</code>', '<code>Remove-PSBreakpoint -Id 0</code>', '<code>$sum += 1</code>'], answer: 1,
        why: '<code>Wait-Debugger</code> stops the script and waits for a person. In a scheduled task nobody is there to type, so it can look as if it hangs.' }
    ]
  });
})();
