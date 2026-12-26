/* Both lanes share one layout: file (top left) + internet tag (top right) -> policy -> runs (left) or blocked (right).
   Checked against about_Execution_Policies (5.1 and 7.5) and Unblock-File on learn.microsoft.com. */
(function () {
  const POS = {
    file: { x: 155, y: 55, w: 260, h: 74, label: 'clean.ps1' },
    tag: { x: 455, y: 55, w: 230, h: 74, label: 'internet tag' },
    pol: { x: 300, y: 200, w: 320, h: 74, label: 'RemoteSigned' },
    run: { x: 155, y: 345, w: 250, h: 74, label: 'script runs', shape: 'pill' },
    stop: { x: 455, y: 345, w: 230, h: 74, label: 'blocked', shape: 'pill' }
  };
  const nodes = (over) => Object.keys(POS).map((k) => Object.assign({ k }, POS[k], over[k] || {}));
  const PATHS = { fp: ['file', 'pol'], tp: ['tag', 'pol'], pr: ['pol', 'run'], ps: ['pol', 'stop'] };
  const edges = (over) => Object.keys(PATHS).map((k) => ({ from: PATHS[k][0], to: PATHS[k][1], s: over && over[k] !== undefined ? over[k] : 'dim' }));
  const step = (n, e, meters) => ({ h: 400, nodes: nodes(n), edges: edges(e), meters: meters || [] });
  const dim = { s: 'dim' };
  const noTag = { s: 'dim', val: 'none' };
  const tagged = { s: 'hot', val: 'yes' };
  const ran = (value, tone) => [{ label: 'script ran', value, tone }];

  const mine = { file: { val: 'you wrote it' }, tag: noTag, pol: dim, run: dim, stop: dim };
  const theirs = { file: { val: 'downloaded' }, tag: tagged, pol: dim, run: dim, stop: dim };
  const w = (base, over) => Object.assign({}, base, over);
  const mineDone = step(w(mine, { pol: { s: 'ok', val: 'no tag: fine' }, run: { s: 'ok', val: 'yes' } }), { fp: '', pr: '' }, ran('yes', 'good'));

  PSG.lesson({
    id: 'start-execution-policy',

    lead: 'On Windows, the <b>execution policy</b> decides whether PowerShell may run a script file. The common setting is <code>RemoteSigned</code>: your own scripts run, but a script marked as downloaded must be signed, or unblocked by you first.',
    why: 'Sooner or later a <code>.ps1</code> file refuses to run and you get red text instead. Many web pages then tell you to switch the check off for everything. If you know what the check looks at, you can allow the one script you trust and stay protected from running the next one by accident.',

    visual: {
      lanes: [
        { label: 'Script you wrote', type: 'flow', steps: [
          step(mine),
          step(w(mine, { pol: { s: 'hot', val: 'checking' } }), { fp: 'pulse' }),
          step(w(mine, { pol: { s: 'ok', val: 'no tag: fine' }, run: { s: 'ok', val: 'yes' } }), { fp: '', pr: 'pulse' }, ran('yes', 'good')),
          mineDone,
          mineDone
        ] },
        { label: 'Script you downloaded', type: 'flow', steps: [
          step(theirs),
          step(w(theirs, { pol: { s: 'hot', val: 'checking' } }), { fp: 'pulse', tp: 'pulse' }),
          step(w(theirs, { pol: { s: 'bad', val: 'tag, not signed' }, stop: { s: 'bad', val: 'red error' } }), { fp: '', tp: '', ps: 'pulse' }, ran('no', 'bad')),
          step(w(theirs, { file: { s: 'hot', val: 'read it first' }, tag: { s: 'ok', val: 'removed' } }), {}, [{ label: 'you ran', value: 'Unblock-File', tone: '' }]),
          step(w(theirs, { file: { val: 'you trust it' }, tag: noTag, pol: { s: 'ok', val: 'no tag: fine' }, run: { s: 'ok', val: 'yes' } }), { fp: '', pr: 'pulse' }, ran('yes', 'good'))
        ] }
      ],
      captions: [
        'Two scripts on a Windows PC. Browsers such as Edge add a hidden tag to a downloaded file: "this came from the internet". The file you wrote yourself has no tag.',
        'You run both. The policy <code>RemoteSigned</code> checks for the tag. If there is one, it also wants a digital signature from a publisher you trust.',
        'Left: no tag, so the script runs. Right: a tag and no signature, so PowerShell refuses with "is not digitally signed".',
        'Right: open the file and read it. If you trust it, <code>Unblock-File</code> removes the tag from this one file. The policy itself does not change.',
        'Right: run it again and it works. The next unsigned script with a tag will still be stopped.'
      ],
      interval: 2800
    },

    code: [
      { label: 'Before: switch the check off', lang: 'ps', src: `# Do NOT do this. You may find it on the web as a "fix".
# Every downloaded script can then run after one quick question,
# not only the script you need.
Set-ExecutionPolicy -ExecutionPolicy Unrestricted` },
      { label: 'After: allow one script', lang: 'ps', src: `# 1. read it. Do you understand it, and trust where it came from?
Get-Content -Path .\\clean.ps1

# 2. remove the "from the internet" tag from this one file
Unblock-File -Path .\\clean.ps1

# 3. run it: the .\\ means "in this folder"
.\\clean.ps1` },
      { label: 'Even my own scripts fail', lang: 'ps', src: `# Error: "running scripts is disabled on this system"
# Common in Windows PowerShell 5.1, where Windows 10 and 11 start as Restricted.

# see which policy is set, and where
Get-ExecutionPolicy -List

# allow scripts for your account only (no administrator needed)
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` }
    ],

    tips: [
      'Read the error text first. "Running scripts is disabled" is about the <b>policy</b>. "Is not digitally signed" is, with <code>RemoteSigned</code>, about the <b>tag on that file</b>. <b>Why</b> the two need different fixes. <code>Unblock-File</code> does not help when the policy blocks all scripts.',
      'Use <code>-Scope CurrentUser</code> when you change the policy. <b>Why</b> it changes your account only and works without administrator rights. The default scope is <code>LocalMachine</code>: it is for every user of the PC and needs an administrator window.',
      'Set it in each version you use. <b>Why</b> Windows PowerShell 5.1 and PowerShell 7 store the setting in different places. On Windows 10 and 11 the default is <code>Restricted</code> (no scripts) in 5.1 and <code>RemoteSigned</code> in 7, so the same script can work in one and fail in the other. (Windows Server starts as <code>RemoteSigned</code> in both.)',
      'Setting changed, but no effect? Look at the top of <code>Get-ExecutionPolicy -List</code>. <b>Why</b> <code>MachinePolicy</code> and <code>UserPolicy</code> come from your company (Group Policy) and win over whatever you set. Ask your IT team instead of looking for a way around it.',
      'On Linux and macOS, skip this lesson\'s commands for changing the policy. <b>Why</b> the policy is only enforced on Windows. On other systems it always shows <code>Unrestricted</code> and cannot be changed.'
    ],

    commands: [
      { cmd: 'Get-ExecutionPolicy -List', why: 'Shows the policy for each scope, strongest first. The first one that is not <code>Undefined</code> is the one that counts. All <code>Undefined</code>? Then Windows PowerShell 5.1 on Windows 10 and 11 uses <code>Restricted</code>.' },
      { cmd: 'Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser', why: 'Lets your own scripts run, and still stops unsigned scripts that carry the internet tag.' },
      { cmd: 'Unblock-File -Path .\\clean.ps1', why: 'Removes the internet tag from one file you have read and trust. Same as the <b>Unblock</b> box in the file\'s Properties window.' },
      { cmd: 'Get-Item -Path .\\clean.ps1 -Stream Zone.Identifier', why: 'Checks for the tag (Windows only). If the file has no tag, you get an error that the stream cannot be opened.' }
    ],

    gotcha: 'Thinking the execution policy keeps bad code out. Microsoft says it is <b>not a security boundary</b>. It is a safety catch against running a script by accident: anyone can still copy the text of a script and paste it at the prompt. The tag can be missing too, for example when a file was downloaded with <code>curl.exe</code> or <code>Invoke-WebRequest</code>. So "it runs without an error" does not mean "it is safe". Read scripts before you run them.',

    quiz: [
      { q: 'The policy is <code>RemoteSigned</code>. You download an unsigned script with Edge, and it is blocked. You have read it and you trust it. What is the best fix?',
        options: ['Set the policy to Unrestricted', 'Run PowerShell as administrator', 'Run Unblock-File on that file', 'Rename the file'], answer: 2,
        why: '<code>Unblock-File</code> removes the internet tag from that one file. The policy stays as it is, so the next download is still checked.' },
      { q: 'Windows PowerShell 5.1 says "running scripts is disabled on this system", even for a script you wrote yourself. What do you do?',
        options: ['Set RemoteSigned with -Scope CurrentUser', 'Run Unblock-File on the script', 'Paste the script at the prompt each time', 'Reinstall PowerShell'], answer: 0,
        why: 'The policy blocks all script files (<code>Restricted</code>), and your own file has no tag to remove. <code>RemoteSigned</code> for your account allows your own scripts. If Group Policy set it, ask your IT team.' },
      { q: 'What does the execution policy protect you from?',
        options: ['All harmful scripts', 'Viruses in downloaded programs', 'Other people who use your PC', 'Running an untrusted script by accident'], answer: 3,
        why: 'It is a safety catch, not a security boundary. A signed script can still be harmful, and this policy does not look at text you paste at the prompt.' }
    ]
  });
})();
