/* Bytes are worked out by hand: Out-File and Set-Content add a Windows line end (0D 0A).
   'Hi' = 48 69. 'é' = E9 in the Western code page (Windows-1252), C3 A9 in UTF-8. FF FE = UTF-16 mark, EF BB BF = UTF-8 mark.
   Format-Hex output is trimmed to the bytes. */
(function () {
  const cmd = (text) => ({ t: 'cmd', text });
  const out = (text, t) => ({ t: t || 'out', text });
  const WRITE = [cmd("'one' | Set-Content -Path n.txt"), cmd("'two' | Add-Content -Path n.txt"), cmd('Get-Content -Path n.txt'), out('one', 'ok'), out('two', 'ok')];
  const REPLACE = [cmd("'three' | Set-Content -Path n.txt"), cmd('Get-Content -Path n.txt'), out('three', 'warn')];
  const HI = [cmd("'Hi' | Out-File -FilePath hi.txt"), cmd('Format-Hex -Path hi.txt')];
  const E = [cmd("'é' | Set-Content -Path e.txt"), cmd('Format-Hex -Path e.txt')];
  const FIX = [cmd("'é' | Set-Content e.txt -Encoding utf8"), cmd('Format-Hex -Path e.txt')];
  const PROMPT = 'PS> ';

  PSG.lesson({
    id: 'fs-content',

    lead: '<code>Get-Content</code> reads a text file, <code>Set-Content</code> replaces what is in it, and <code>Add-Content</code> adds to the end. The encoding decides which bytes end up on disk, and Windows PowerShell 5.1 and PowerShell 7 pick different ones.',
    why: 'Mix up <code>Set-Content</code> and <code>Add-Content</code> and you wipe a file you meant to add to. Mix up encodings and a name like <code>José</code> turns into <code>JosÃ©</code>, or another program cannot read your file at all. You often notice only when somebody else opens it.',

    visual: {
      lanes: [
        { label: 'Windows PowerShell 5.1', type: 'terminal', steps: [
          { title: 'powershell', prompt: PROMPT, add: WRITE },
          { add: REPLACE },
          { clear: true, add: HI.concat([out('FF FE 48 00 69 00 0D 00 0A 00', 'warn')]) },
          { add: E.concat([out('E9 0D 0A', 'warn')]) },
          { clear: true, add: [out('# from7.txt was saved by PowerShell 7', 'dim'), cmd('Get-Content -Path from7.txt'), out('Ã©', 'err')] },
          { clear: true, add: FIX.concat([out('EF BB BF C3 A9 0D 0A', 'ok')]) }
        ] },
        { label: 'PowerShell 7', type: 'terminal', steps: [
          { title: 'pwsh', prompt: PROMPT, add: WRITE },
          { add: REPLACE },
          { clear: true, add: HI.concat([out('48 69 0D 0A', 'ok')]) },
          { add: E.concat([out('C3 A9 0D 0A', 'ok')]) },
          { clear: true, add: [out('# from51.txt was saved by 5.1', 'dim'), cmd('Get-Content -Path from51.txt'), out('\uFFFD', 'err')] },
          { clear: true, add: FIX.concat([out('C3 A9 0D 0A', 'ok')]) }
        ] }
      ],
      captions: [
        'Both versions work the same here: <code>Set-Content</code> writes the file, <code>Add-Content</code> adds a line at the end, and <code>Get-Content</code> reads it back.',
        '<code>Set-Content</code> again, and the two old lines are gone. It replaces everything in the file without asking.',
        '<code>Format-Hex</code> shows the real bytes (trimmed here). For the same <code>Hi</code>, 5.1 writes UTF-16: a two-byte mark <code>FF FE</code>, then two bytes for each letter. PowerShell 7 writes UTF-8: <code>48 69</code>, then the line end <code>0D 0A</code>.',
        'In 5.1, <code>Set-Content</code> uses yet another encoding: the old Windows one, called ANSI. On a Western European or US PC, <code>é</code> is the single byte <code>E9</code>. PowerShell 7 sticks to UTF-8, where <code>é</code> is two bytes, <code>C3 A9</code>.',
        'Now swap those <code>é</code> files. Neither one says which encoding it uses, so each version guesses its own default, and both guess wrong.',
        'Name the encoding and both write UTF-8. In 5.1, <code>utf8</code> also adds the mark <code>EF BB BF</code>, so any version recognises the file. PowerShell 7 adds no mark, so in 5.1 use <code>-Encoding utf8</code> when you read that file too.'
      ],
      interval: 3000
    },

    code: [
      { label: 'Before: trust the default', lang: 'ps', src: `# fine in PowerShell 7, but in Windows PowerShell 5.1
# each of these writes a different encoding
'José' | Set-Content -Path names.txt          # 5.1: ANSI
'José' | Out-File -FilePath names2.txt        # 5.1: UTF-16
Get-Process | Export-Csv -Path procs.csv      # 5.1: ASCII, é becomes ?` },
      { label: 'After: name the encoding', lang: 'ps', src: `# UTF-8 in both versions (5.1 also adds a mark)
'José' | Set-Content -Path names.txt -Encoding utf8
'José' | Out-File -FilePath names2.txt -Encoding utf8
Get-Process | Export-Csv -Path procs.csv -Encoding utf8

# reading a UTF-8 file in 5.1? say so there too
Get-Content -Path names.txt -Encoding utf8` },
      { label: 'Lines or one string', lang: 'ps', src: `# one string for each line
$lines = Get-Content -Path notes.txt
$lines.Count          # how many lines
$lines[0]             # the first line (when there are two or more)

# the whole file as one string, line breaks included
$text = Get-Content -Path notes.txt -Raw` },
      { label: 'Change a file', lang: 'ps', src: `# the ( ) reads the whole file first, so it is closed again
# before Set-Content opens it for writing
(Get-Content -Path settings.txt -Encoding utf8) -replace 'debug', 'info' |
    Set-Content -Path settings.txt -Encoding utf8` }
    ],

    tips: [
      'Adding to a log? Use <code>Add-Content</code>, not <code>Set-Content</code>. <b>Why</b> <code>Set-Content</code> swaps the whole file for your one new line, and it does not ask first.',
      'If a script may run in 5.1, always write <code>-Encoding utf8</code> when you save. <b>Why</b> in 5.1 <code>Out-File</code> and <code>&gt;</code> write UTF-16, <code>Set-Content</code> writes ANSI and <code>Export-Csv</code> writes ASCII. PowerShell 7 uses UTF-8 without a mark for all of them.',
      'Use <code>-Raw</code> when you need the file as one piece, for example to replace text that runs over two lines. <b>Why</b> normally <code>Get-Content</code> gives you one string for each line, so a search never sees more than one line at a time.',
      'Save text with <code>Set-Content</code>, and tables of data with <code>Export-Csv</code>. <b>Why</b> <code>Out-File</code> saves what you would see on screen, so wide tables can lose their right-hand side. That is fine for people to read, but poor for other programs.'
    ],

    commands: [
      { cmd: 'Get-Content -Path app.log -Tail 10 -Wait', why: 'Shows the last 10 lines, then prints new ones as they are written. Handy for watching a log. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> to stop.' },
      { cmd: 'Get-Content -Path app.log -TotalCount 5', why: 'Reads just the first five lines, so you can look at a huge file without waiting for all of it.' },
      { cmd: 'Add-Content -Path app.log -Value "$(Get-Date) backup done"', why: 'Adds one line with the date and time and keeps everything that was already there.' },
      { cmd: 'Format-Hex -Path names.txt', why: 'Shows the bytes in the file. <code>FF FE</code> at the start means UTF-16, <code>EF BB BF</code> means UTF-8 with a mark. No mark means you have to know or guess.' }
    ],

    gotcha: 'Reading and writing the same file in one pipeline: <code>Get-Content a.txt | Set-Content a.txt</code>. <code>Get-Content</code> still has the file open when <code>Set-Content</code> wants to write to it, so you usually get an error that the file is in use. Put round brackets around the first part, <code>(Get-Content a.txt) | Set-Content a.txt</code>, so the reading is finished first.',

    quiz: [
      { q: '<code>log.txt</code> has 200 lines. You run <code>\'done\' | Set-Content -Path log.txt</code>. What is in the file now?',
        options: ['One line: done', '201 lines, with done at the end', '201 lines, with done at the start', 'The same 200 lines, plus a warning on screen'], answer: 0,
        why: '<code>Set-Content</code> replaces everything in the file. <code>Add-Content</code> is the one that adds to the end.' },
      { q: 'What does <code>\'Hi\' | Out-File -FilePath hi.txt</code> write in Windows PowerShell 5.1?',
        options: ['UTF-8 without a mark', 'ASCII', 'UTF-16, starting with the bytes <code>FF FE</code>', 'Whatever PowerShell 7 would write'], answer: 2,
        why: 'In 5.1 both <code>Out-File</code> and <code>&gt;</code> write UTF-16 with a mark at the start. PowerShell 7 writes UTF-8 without a mark.' },
      { q: '<code>notes.txt</code> has 50 lines. What does <code>Get-Content -Path notes.txt -Raw</code> give you?',
        options: ['50 strings', 'One string with all the text in it', 'The bytes of the file', 'The first line'], answer: 1,
        why: '<code>-Raw</code> returns the whole file as a single string and keeps the line breaks inside it. Without it you get one string for each line.' }
    ]
  });
})();
