/* Sample people are made up. "rows checked" matches the rows marked so far; Where-Object reads the whole list even after a match. */
(function () {
  const P = [['ana', 'Ana', 'Sales'], ['ben', 'Ben', 'IT'], ['cara', 'Cara', 'HR'], ['dan', 'Dan', 'IT'], ['eli', 'Eli', 'Sales'], ['fay', 'Fay', 'HR']];
  // a plain hashtable does not promise any order, so the right lane lists the same people differently
  const MIXED = ['cara', 'fay', 'ana', 'eli', 'ben', 'dan'];
  const arr = (marks) => P.map((p, n) => ({ k: p[0], s: (marks || {})[p[0]] || '', cells: { Index: '[' + n + ']', Name: p[1], Team: p[2] } }));
  const hash = (marks) => MIXED.map((k) => P.find((p) => p[0] === k)).map((p) => ({ k: p[0], s: (marks || {})[p[0]] || '', cells: { Key: p[1], Value: p[2] } }));
  const seen = (...ks) => Object.fromEntries(ks.map((k) => [k, 'dim']));
  const checked = (value, tone) => [{ label: 'rows checked', value, tone }];
  const lookups = (value) => [{ label: 'key looked up', value, tone: 'good' }];

  PSG.lesson({
    id: 'lang-arrays-hashtables',

    lead: 'An array is a numbered list: you ask for item <code>[0]</code>, <code>[1]</code> and so on. A hashtable is a set of labelled boxes: you ask for a <b>key</b>, like a name, and get its <b>value</b>.',
    why: 'If you use a list when you really want to look things up by name, PowerShell has to read through the list again for every search. With 10 people you will not notice. With 10,000 people and 10,000 searches, the script can crawl. A hashtable goes to the right box in one step.',

    visual: {
      lanes: [
        { label: 'Array: search the list', type: 'table', steps: [
          { title: '$users', cols: ['Index', 'Name', 'Team'], weights: { Index: 0.8 }, rows: arr(), note: '6 items, numbered from 0' },
          { title: '$users[0] and $users[-1]', hot: 'Index', rows: arr({ ana: 'new', fay: 'new' }), note: '[0] is the first, [-1] is the last' },
          { title: "$users | Where-Object Name -eq 'Eli'", hot: 'Name', rows: arr(seen('ana', 'ben', 'cara')), note: 'no match yet, still reading', meters: checked(3, 'warn') },
          { title: "$users | Where-Object Name -eq 'Eli'", rows: arr({ ...seen('ana', 'ben', 'cara', 'dan', 'fay'), eli: 'new' }), note: 'found Eli, and read every row', meters: checked(6, 'bad') },
          { title: "$users | Where-Object Name -eq 'Zoe'", rows: arr(seen('ana', 'ben', 'cara', 'dan', 'eli', 'fay')), note: 'new search: no match, no output', meters: checked(6, 'bad') }
        ] },
        { label: 'Hashtable: ask for the key', type: 'table', steps: [
          { title: '$teamOf', cols: ['Key', 'Value'], rows: hash(), note: '6 keys, in no promised order' },
          { title: '$teamOf', hot: 'Key', rows: hash(), note: 'find things by key, not by position' },
          { title: "$teamOf['Eli']", rows: hash({ eli: 'new' }), note: 'answer: Sales', meters: lookups(1) },
          { title: "$teamOf['Eli']", rows: hash({ eli: 'new' }), note: 'answer: Sales (already done)', meters: lookups(1) },
          { title: "$teamOf['Zoe']", rows: hash(), note: 'new search: $null, and no error', meters: lookups(1) }
        ] }
      ],
      captions: [
        'The same six people, stored two ways. The array keeps them in order with a number each. The hashtable stores each team under a name.',
        'Arrays are great for positions. Counting starts at <b>0</b>, and <code>[-1]</code> means the last one.',
        'Now find Eli. The array search starts at the top and has read 3 rows so far. The hashtable went straight to the key <code>Eli</code>.',
        'The array search finds Eli in row <code>[4]</code>, but <code>Where-Object</code> still reads the rest, in case there is another match.',
        'Zoe is not here. The array search reads all 6 rows to find that out. The hashtable just gives <code>$null</code>, without an error.'
      ],
      interval: 2800
    },

    code: [
      { label: 'Before: search every time', lang: 'ps', src: `$users  = Import-Csv -Path ./users.csv      # has Name and Team
$orders = Import-Csv -Path ./orders.csv     # has UserName and Total

foreach ($order in $orders) {
    # reads the whole user list again for every order
    $user = $users | Where-Object Name -eq $order.UserName
    "$($order.Total) from team $($user.Team)"
}` },
      { label: 'After: look up by key', lang: 'ps', src: `$users  = Import-Csv -Path ./users.csv      # has Name and Team
$orders = Import-Csv -Path ./orders.csv     # has UserName and Total

# read the user list once and file each user under their name
$byName = @{}
foreach ($user in $users) { $byName[$user.Name] = $user }

foreach ($order in $orders) {
    $user = $byName[$order.UserName]        # one step
    "$($order.Total) from team $($user.Team)"
}` },
      { label: 'Array basics', lang: 'ps', src: `$fruit = 'apple', 'pear', 'plum'

$fruit[0]                   # apple   (the first one)
$fruit[-1]                  # plum    (the last one)
$fruit[0..1]                # apple, pear
$fruit.Count                # 3
$fruit -contains 'pear'     # True
$fruit[1] = 'peach'         # change the second item` },
      { label: 'Hashtable basics', lang: 'ps', src: `$stock = @{ apple = 4; pear = 0 }

$stock['apple']             # 4
$stock.apple                # 4       (the same, shorter)
$stock['kiwi'] = 7          # add a key, or change it if it exists
$stock.ContainsKey('plum')  # False
$stock['plum']              # nothing: a missing key gives $null
$stock.Remove('pear')       # take a key out

# keep the keys in the order you wrote them
$steps = [ordered]@{ first = 'wash'; second = 'cut'; third = 'cook' }` }
    ],

    tips: [
      'Use an array when you want to go through everything in order. Use a hashtable when you keep asking "which one is called X?". <b>Why</b> each is quick at its own job, and slow or awkward at the other one.',
      'Check with <code>$stock.ContainsKey(\'pear\')</code>, not <code>if ($stock[\'pear\'])</code>. <b>Why</b> a value of <code>0</code> or empty text counts as false, so the short version says "not there" about a key that is there.',
      'Write <code>[ordered]@{ }</code> when the order matters. <b>Why</b> a plain <code>@{ }</code> may show its keys in any order. To check for a key in an ordered one, use <code>.Contains()</code>: it has no <code>ContainsKey()</code>.',
      'To loop over a hashtable, use <code>$stock.GetEnumerator()</code> or <code>$stock.Keys</code>. <b>Why</b> if you pipe <code>$stock</code> itself, the whole hashtable travels as one object, so your loop runs once instead of once per key.',
      'You can add to an array with <code>+=</code>, but avoid it in big loops. <b>Why</b> an array cannot grow, so before PowerShell 7.5 each <code>+=</code> built a new, bigger copy. 7.5 is quicker at it, but collecting the loop\'s output is still faster.'
    ],

    commands: [
      { cmd: '$users[-1]', why: 'Gets the last item without counting the list first.' },
      { cmd: "$stock.ContainsKey('plum')", why: 'Answers True or False, so you can tell "no such key" apart from "the value is 0 or empty".' },
      { cmd: '$stock.GetEnumerator() | Sort-Object -Property Key', why: 'Shows the pairs sorted by key. Handy because a plain hashtable has no fixed order.' },
      { cmd: '$byName = $users | Group-Object -Property Name -AsHashTable -AsString', why: 'Builds a lookup table in one line. Each value holds every item with that name, so duplicates are not lost.' }
    ],

    gotcha: 'Trusting a lookup because there was no error. A misspelled key like <code>$teamOf[\'Elli\']</code> gives <code>$null</code> by default, and the script carries on with an empty value. If the key must exist, check <code>ContainsKey()</code> first and stop with a clear message. Also watch for duplicates: writing <code>$byName[$user.Name] = $user</code> for two people called Ana keeps only the last one.',

    quiz: [
      { q: '<code>$days = \'Mon\', \'Tue\', \'Wed\'</code>. What does <code>$days[1]</code> give you?',
        options: ['Mon', 'Wed', 'Tue', 'An error'], answer: 2,
        why: 'Counting starts at 0, so <code>[0]</code> is Mon and <code>[1]</code> is Tue. <code>[-1]</code> would give Wed.' },
      { q: '<code>$age = @{ Ana = 15 }</code>. What happens when you run <code>$age[\'Ben\']</code>?',
        options: ['You get <code>$null</code> and no error', 'You get <code>0</code>', 'PowerShell adds Ben to the hashtable', 'The script stops with an error'], answer: 0,
        why: 'Reading a missing key gives <code>$null</code> and changes nothing. That is why a typo in a key is easy to miss. An assignment, like <code>$age[\'Ben\'] = 16</code>, adds a key.' },
      { q: 'You must match 10,000 orders to 5,000 users by name. What is the best plan?',
        options: ['Run <code>Where-Object</code> on the users for every order', 'Sort both lists first, then use <code>[0]</code>', 'Use <code>[ordered]</code> so that the search is faster', 'Put the users in a hashtable by name, then look each one up'], answer: 3,
        why: 'You read the user list once to build the hashtable, and then each order needs one quick lookup. Searching the list would read all 5,000 users again for each of the 10,000 orders. <code>[ordered]</code> is about order, not speed.' }
    ]
  });
})();
