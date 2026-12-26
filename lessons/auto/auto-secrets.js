/* Every secret in this file is an obvious fake. Both lanes share one layout: vault (top) -> script -> server (bottom left) and a copy of the script (bottom right).
   Checked on learn.microsoft.com: SecretManagement overview and how-to, Export-Clixml, ConvertTo-SecureString, SecureString, about_PSReadLine, Start-Transcript, gMSA, managed identities. */
(function () {
  const POS = {
    vault: { x: 300, y: 50, w: 420, h: 76, label: 'vault', shape: 'pill' },
    script: { x: 300, y: 180, w: 460, h: 80, label: 'backup.ps1' },
    server: { x: 150, y: 325, w: 270, h: 84, label: 'SRV01' },
    copy: { x: 450, y: 325, w: 270, h: 84, label: 'copy of script' }
  };
  const PATHS = { vs: ['vault', 'script'], ss: ['script', 'server'], sc: ['script', 'copy'] };
  const step = (over, on, meters) => ({
    h: 380,
    nodes: Object.keys(POS).map((k) => Object.assign({ k }, POS[k], over[k] || { s: 'dim' })),
    edges: Object.keys(on || {}).map((k) => ({ from: PATHS[k][0], to: PATHS[k][1], s: on[k] })),
    meters: meters || []
  });
  const m = (value, tone) => [{ label: 'scripts with the password', value, tone }];
  const none = { s: 'dim', val: 'not used' };
  const bad = { s: 'bad', val: "'FAKE-password'" };
  const good = { s: 'ok', val: 'Get-Secret' };
  const locked = { val: 'password, encrypted' };

  PSG.lesson({
    id: 'auto-secrets',

    lead: 'Never write a password in a script. Ask for it with <code>Get-Credential</code>, or keep it in a <b>vault</b> and let the script fetch it by name. In both cases your script works with a <b>credential object</b> (<code>PSCredential</code>): a user name plus a hidden password.',
    why: 'A script gets copied, mailed, backed up and shared. If the password is in it, the password travels too, and everyone who can open one of those files can sign in as that account. Deleting the line later does not help, because the old copies still have it.',

    visual: {
      lanes: [
        { label: 'BAD: password in script', type: 'flow', steps: [
          step({ vault: none, script: { s: 'hot', val: 'needs to sign in' } }, {}),
          step({ vault: none, script: bad }, {}, m(1, 'bad')),
          step({ vault: none, script: bad, server: { val: 'signed in' } }, { ss: 'pulse' }, m(1, 'bad')),
          step({ vault: none, script: bad, server: { val: 'signed in' }, copy: { s: 'bad', val: 'password too' } }, { ss: '', sc: 'bad' }, m(2, 'bad')),
          step({ vault: none, script: { s: 'bad', val: 'old password' }, server: { s: 'bad', val: 'sign-in fails' }, copy: { s: 'bad', val: 'old password' } }, { ss: 'bad', sc: 'dim' }, [{ label: 'files to change', value: 'every copy', tone: 'bad' }])
        ] },
        { label: 'GOOD: vault', type: 'flow', steps: [
          step({ vault: locked, script: { s: 'hot', val: 'needs to sign in' } }, {}),
          step({ vault: { s: 'ok', val: 'password, encrypted' }, script: good }, { vs: 'pulse' }, m(0, 'good')),
          step({ vault: locked, script: { s: 'ok', val: '$cred (an object)' }, server: { s: 'ok', val: 'signed in' } }, { vs: '', ss: 'pulse' }, m(0, 'good')),
          step({ vault: locked, script: good, server: { s: 'ok', val: 'signed in' }, copy: { s: 'ok', val: 'only a name' } }, { vs: '', ss: '', sc: 'pulse' }, m(0, 'good')),
          step({ vault: { s: 'hot', val: 'new password' }, script: good, server: { s: 'ok', val: 'signed in' }, copy: { s: 'ok', val: 'only a name' } }, { vs: 'pulse', ss: 'pulse', sc: 'dim' }, [{ label: 'places to change', value: 'the vault', tone: 'good' }])
        ] }
      ],
      captions: [
        'Two versions of a backup script. Both must sign in to SRV01 with a service account.',
        'Left: the password (a fake one here) stands in the script as plain text. Right: the script has only a <b>name</b>, and <code>Get-Secret</code> fetches the credential from the vault.',
        'Both can sign in, so the bad version looks fine. That is why people keep doing it.',
        'Now somebody copies the script. Left: the password goes with it. Right: the copy has only a name, which is useless without the vault.',
        'The password is changed. Left: the script fails until you find and edit every copy. Right: you update the vault once, and no script changes.'
      ],
      interval: 3400
    },

    code: [
      { label: 'BAD: do not do this', lang: 'ps', src: `# DO NOT DO THIS. The password below is a fake, but the mistake is common.
$password = ConvertTo-SecureString -String 'FAKE-password' -AsPlainText -Force
$cred = [pscredential]::new('CONTOSO\\svc-backup', $password)

Invoke-Command -ComputerName SRV01 -Credential $cred -ScriptBlock { Get-Date }` },
      { label: 'GOOD: ask a person', lang: 'ps', src: `# somebody is there to type the password, and it is not saved anywhere
$cred = Get-Credential -UserName 'CONTOSO\\svc-backup' -Message 'Account for the backup server'

Invoke-Command -ComputerName SRV01 -Credential $cred -ScriptBlock { Get-Date }` },
      { label: 'GOOD: vault', lang: 'ps', src: `# --- once, at the prompt (no Install-PSResource, as in 5.1? Use Install-Module) ---
Install-PSResource -Name Microsoft.PowerShell.SecretManagement
Install-PSResource -Name Microsoft.PowerShell.SecretStore
Register-SecretVault -Name MyVault -ModuleName Microsoft.PowerShell.SecretStore -DefaultVault

$new = Get-Credential -UserName 'CONTOSO\\svc-backup' -Message 'Backup account'
Set-Secret -Name BackupAccount -Secret $new

# --- in the script ---
$cred = Get-Secret -Name BackupAccount      # a PSCredential again
Invoke-Command -ComputerName SRV01 -Credential $cred -ScriptBlock { Get-Date }` },
      { label: 'Windows only: encrypted file', lang: 'ps', src: `# --- once, as the same user and on the same computer that will run the script ---
Get-Credential | Export-Clixml -Path "$HOME\\backup.cred.xml"

# --- in the script ---
$cred = Import-Clixml -Path "$HOME\\backup.cred.xml"
Invoke-Command -ComputerName SRV01 -Credential $cred -ScriptBlock { Get-Date }` },
      { label: 'Best: no password at all', lang: 'ps', src: `# on an Azure machine that has a managed identity (needs the Az modules)
Connect-AzAccount -Identity

# from here the script signs in as the machine itself: no password to store
Get-AzStorageAccount` }
    ],

    tips: [
      'For a script that runs with nobody there, first look for a way without a stored password: a managed identity in Azure, or a group managed service account (gMSA) in a Windows domain. <b>Why</b> Azure or Windows takes care of the password for you, so there is none in your files that can leak.',
      'Know the limits of the SecretStore vault. It belongs to <b>one user</b>, and by default it asks for a vault password and locks again after 15 minutes. <b>Why</b> a scheduled task under another account does not see your secrets, and nobody is there to type the vault password. Microsoft still fixes security problems in these two modules, but adds no new features. Another vault, such as Azure Key Vault, can be used with the same <code>Get-Secret</code> command.',
      'Use <code>Export-Clixml</code> for a credential only on Windows. <b>Why</b> there, the file is encrypted, and only the same user on the same computer can read it. On Linux and macOS the password is <b>not</b> encrypted, so anyone who can open the file can get it.',
      'Do not type a secret as part of a command. Let <code>Set-Secret</code> or <code>Get-Credential</code> ask for it. <b>Why</b> your command history is saved in a file, and a transcript writes down the commands you type and what they show. The history tries to skip lines that seem to hold a secret (it looks for words such as <code>password</code> or <code>token</code>), but that is a guess, not a guarantee.',
      'Was a password in a script, even for one day? Change the password. <b>Why</b> you cannot know who has a copy of the old file. A new password makes all those copies useless.'
    ],

    commands: [
      { cmd: "$cred = Get-Credential -UserName 'CONTOSO\\svc-backup' -Message 'Backup account'", why: 'Asks for the password and hides it while you type. PowerShell 7 asks in the console. Windows PowerShell 5.1 opens a small window, and there <code>-UserName</code> needs a <code>-Message</code> too.' },
      { cmd: 'Set-Secret -Name ApiToken', why: 'Without a value it asks you for one and hides what you type, so the token is not in your history. If the name already exists, the old value is replaced.' },
      { cmd: 'Get-SecretInfo', why: 'Lists the names and types of your secrets, but not the values. Safe to run while somebody looks at your screen.' },
      { cmd: '$token = Get-Secret -Name ApiToken -AsPlainText', why: 'Some APIs need the token as normal text. Keep it in a variable, and do not show it on the screen or write it to a log. Without <code>-AsPlainText</code> you get a <code>SecureString</code>.' }
    ],

    gotcha: 'Thinking that <code>ConvertTo-SecureString</code> makes a password in a script safe. In <code>ConvertTo-SecureString -String \'FAKE-password\' -AsPlainText -Force</code> the password is still there, in the same line, for everybody to read. A <code>SecureString</code> only makes it harder to show a password by accident. It is easy to turn back into normal text, and outside Windows it is not even encrypted in memory. So the question is not "is it a SecureString?" but "where did the password come from?".',

    quiz: [
      { q: 'A script contains <code>ConvertTo-SecureString \'FAKE-password\' -AsPlainText -Force</code>. Who can read the password?',
        options: ['Everyone who can open the script file', 'Only the user who wrote the script', 'Only an administrator of the computer', 'Nobody, because it is encrypted'], answer: 0,
        why: 'The text is in the file. The conversion happens only when the script runs, and it changes nothing about the file.' },
      { q: 'On Windows, Ana saves a credential with <code>Export-Clixml</code>. A scheduled task on the same PC runs as another account and imports the file. What happens?',
        options: ['It works, because it is the same PC', 'It works, but only for an administrator', 'It fails: only Ana can decrypt it, on that PC', 'It asks for the password of Ana'], answer: 2,
        why: 'The file is tied to the user <b>and</b> the computer. Create the file as the account that runs the task, or better, use an account type that needs no stored password.' },
      { q: 'A script runs every night on an Azure virtual machine and reads from Azure Storage. What is the best way to sign in?',
        options: ['A password in the script, saved as a <code>SecureString</code>', 'A managed identity for the machine', '<code>Get-Credential</code> at the start of the script', 'A password in a text file next to the script'], answer: 1,
        why: 'With a managed identity there is no password for you to store. <code>Get-Credential</code> needs a person to type, and at night nobody is there.' }
    ]
  });
})();
