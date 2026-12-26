/* key('Ctrl+R', 'then ...') draws the keys to press; a real window does not print them. Caption 1 says so. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const key = (keys, text) => ({ t: 'key', keys, text });
  const LONG = 'Get-ChildItem -Path C:\\logs -Recurse';
  const START = { h: 290, prompt: 'PS> ', add: [cmd(LONG), out('(a list of files)', 'dim'), out('(20 commands later...)', 'dim')] };

  PSG.lesson({
    id: 'start-psreadline',

    lead: 'PSReadLine is the part of PowerShell that handles your typing. It remembers old commands, finishes names for you and can suggest whole lines. Four keys do most of the work: <kbd>Ctrl</kbd>+<kbd>R</kbd>, <kbd>Tab</kbd>, <kbd>Ctrl</kbd>+<kbd>Space</kbd> and <kbd>F2</kbd>.',
    why: 'Without them you type long commands again and again, or press the up arrow thirty times to find one. Each time you retype a path you can also mistype it. These keys are quicker and copy the command exactly.',

    visual: {
      lanes: [
        { label: 'Without the trick', type: 'terminal', steps: [
          START,
          { add: [key('', 'type it all again'), cmd('Get-ChildItem -Path C:\\log -Recurse'), out("Get-ChildItem: Cannot find path 'C:\\log' because it does not exist.", 'err')] },
          { add: [key('', 'type it a third time'), cmd(LONG), out('(a list of files)', 'ok')] },
          { clear: true, add: [key('Tab'), cmd('Get-Verb -Group Common'), key('Tab'), cmd('Get-Verb -Group Communications'), key('Tab'), cmd('Get-Verb -Group Data')] },
          { clear: true, add: [key('', 'type Get-Ch'), cmd('Get-Ch'), out('grey text: ildItem -Path C:\\logs -Recurse', 'dim'), key('Right Arrow', 'takes it')] }
        ] },
        { label: 'With the trick', type: 'terminal', steps: [
          START,
          { add: [key('Ctrl+R', 'then type: logs'), cmd(LONG), out('bck-i-search: logs_')] },
          { add: [key('Enter'), out('(a list of files)', 'ok')] },
          { clear: true, add: [key('Ctrl+Space'), cmd('Get-Verb -Group Common'), out('Common       Communications'), out('Data         Diagnostic'), out('Lifecycle    Other'), out('Security'), key('Enter', 'takes the one you picked')] },
          { clear: true, add: [key('F2', 'then type Get-Ch'), cmd('Get-Ch'), out('> ' + LONG + ' [History]'), out('> Get-ChildItem -File [History]'), key('Down Arrow', 'to pick')] }
        ] }
      ],
      captions: [
        'You ran a long command a while ago and need it again. In this animation, the lines in slanted letters show what you press or type; a real window does not print them.',
        'Left: typing it again, with a small typo in the path. Right: <kbd>Ctrl</kbd>+<kbd>R</kbd> searches your old commands, and a few letters are enough to bring it back.',
        'Left: a third try. Right: <kbd>Enter</kbd> runs the command you found, with no typing mistakes.',
        'You forgot which values are allowed (<code>-Group</code> itself is not in 5.1). <kbd>Tab</kbd> fills in one choice at a time. <kbd>Ctrl</kbd>+<kbd>Space</kbd> shows them all as a menu.',
        'Predictions (on by default in PowerShell 7.3 and later) come from your own history. At first you see one suggestion in grey. <kbd>F2</kbd> switches to a list, and pressing it again switches back.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Searching by hand', lang: 'ps', src: `# Slow: list old commands, find the right one, then copy it.
# Get-History only knows the commands from this window.
Get-History | Where-Object CommandLine -like '*logs*'` },
      { label: 'The keys to use', lang: 'ps', src: `# These are the default keys on Windows. They are not commands.

# Ctrl+R          search old commands, also from earlier days
#                 (press it again for an older match)
# F8              old commands that start with what you typed
# Tab             fill in the next choice
# Shift+Tab       fill in the previous choice
# Ctrl+Space      show all the choices as a menu
# Right Arrow     accept the grey suggestion
# F2              switch between one suggestion and a list` },
      { label: 'Keep your settings', lang: 'ps', src: `# Put these lines in your PowerShell 7 profile (open it with: notepad $PROFILE)

# suggest commands from your history, shown as a list
Set-PSReadLineOption -PredictionSource History
Set-PSReadLineOption -PredictionViewStyle ListView

# up arrow: only old commands that start with what you typed
Set-PSReadLineKeyHandler -Key UpArrow -Function HistorySearchBackward` }
    ],

    tips: [
      'Press <kbd>Ctrl</kbd>+<kbd>R</kbd> and type any part of the old command, not just the start. <b>Why</b> you often remember the folder or the server name, not how the line began.',
      'Type the start of a command and press <kbd>F8</kbd>. <b>Why</b> it steps through only the old commands that begin that way, while the up arrow goes through every one.',
      'Type a dash after a command and press <kbd>Ctrl</kbd>+<kbd>Space</kbd>. <b>Why</b> you see its parameters in a menu, so you can find the right one without opening the help.',
      'No grey suggestions? Check your version. <b>Why</b> PowerShell 7.3 and later turn them on by default in modern terminals. The PSReadLine that ships with Windows PowerShell 5.1 is too old for them; you would have to install a newer PSReadLine first.',
      'Put <code>Set-PSReadLineOption</code> lines in your profile. <b>Why</b> they only change the window you are in, so tomorrow\'s window would be back to normal.'
    ],

    commands: [
      { cmd: 'Get-PSReadLineKeyHandler', why: 'Lists the shortcuts that are active in your window. The defaults differ on macOS and Linux, so look here when a key does something else.' },
      { cmd: 'Get-PSReadLineOption | Select-Object -Property PredictionSource, HistorySavePath', why: 'Shows whether suggestions are on (<code>None</code> means off) and which file keeps your old commands. In an old PSReadLine, <code>PredictionSource</code> stays empty.' },
      { cmd: 'Set-PSReadLineOption -PredictionViewStyle ListView', why: 'Starts with the list, so you do not press F2 each time. Needs PSReadLine 2.2.0 or later, which PowerShell 7.3 and up include.' },
      { cmd: '(Get-Module -Name PSReadLine).Version', why: 'Shows which PSReadLine this window is using. Check it when a feature from a lesson or a blog is missing.' }
    ],

    gotcha: 'Typing a password straight into a command. PSReadLine saves your commands in a text file so that <kbd>Ctrl</kbd>+<kbd>R</kbd> still finds them next week. It tries to leave out lines with words such as <code>password</code> or <code>token</code>, but it cannot spot every secret. Let the command ask you instead, for example with <code>Get-Credential</code>.',

    quiz: [
      { q: 'Yesterday, in another window, you ran a long command with <code>server42</code> in it. What is the quickest way to get it back?',
        options: ['<code>Get-History</code>, then copy the line', 'Hold the up arrow until you see it', 'Type it again', '<kbd>Ctrl</kbd>+<kbd>R</kbd>, then type <code>server42</code>'], answer: 3,
        why: 'PSReadLine keeps its history in a file, so by default it still has yesterday\'s command. <code>Get-History</code> only knows the window you are in.' },
      { q: 'What is the difference between <kbd>Tab</kbd> and <kbd>Ctrl</kbd>+<kbd>Space</kbd> on Windows?',
        options: ['There is no difference', '<kbd>Tab</kbd> fills in one choice at a time; <kbd>Ctrl</kbd>+<kbd>Space</kbd> shows a menu', '<kbd>Tab</kbd> works on files only; <kbd>Ctrl</kbd>+<kbd>Space</kbd> on commands only', '<kbd>Ctrl</kbd>+<kbd>Space</kbd> runs the command'], answer: 1,
        why: 'Both complete what you are typing. <kbd>Tab</kbd> swaps in the next match each time you press it, and <kbd>Ctrl</kbd>+<kbd>Space</kbd> lists the matches so you can pick with the arrow keys.' },
      { q: 'You run <code>Set-PSReadLineOption -PredictionViewStyle ListView</code>. The next day the list is gone. Why?',
        options: ['The setting only lasts until you close the window', 'F2 deletes the setting', 'The list only works once a day', 'You need to be an administrator'], answer: 0,
        why: 'These options belong to the current session. Add the line to your <code>$PROFILE</code> and it runs each time that PowerShell starts.' }
    ]
  });
})();
