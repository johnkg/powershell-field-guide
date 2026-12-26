/* api.example.com and the order are made up. Both lanes share one layout: cmdlet -> API -> three result boxes -> how you use it. */
(function () {
  const LEFT = { call: 'Invoke-RestMethod', a: 'id', b: 'status', c: 'total' };
  const RIGHT = { call: 'Invoke-WebRequest', a: 'StatusCode', b: 'Headers', c: 'Content' };
  const layout = (names) => ({
    call: { x: 300, y: 48, w: 380, h: 72, label: names.call },
    api: { x: 300, y: 172, w: 340, h: 72, label: 'api.example.com', shape: 'pill' },
    a: { x: 105, y: 300, w: 180, h: 72, label: names.a },
    b: { x: 300, y: 300, w: 180, h: 72, label: names.b },
    c: { x: 495, y: 300, w: 180, h: 72, label: names.c },
    use: { x: 300, y: 422, w: 420, h: 72, label: 'your script' }
  });
  const PATHS = { ca: ['call', 'api'], aa: ['api', 'a'], ab: ['api', 'b'], ac: ['api', 'c'], bu: ['b', 'use'], cu: ['c', 'use'] };
  const make = (names) => {
    const pos = layout(names);
    return (over, on, meters) => ({
      h: 470,
      nodes: Object.keys(over).map((k) => Object.assign({ k }, pos[k], over[k])),
      edges: Object.keys(on || {}).map((k) => ({ from: PATHS[k][0], to: PATHS[k][1], s: on[k] })),
      meters: meters || []
    });
  };
  const L = make(LEFT), R = make(RIGHT);
  const all = { aa: '', ab: '', ac: '' };
  const sent = { val: 'GET /orders/101' };
  const good = { s: 'ok', val: '200 + JSON' };
  const gone = { s: 'bad', val: '404 not found' };
  const order = { a: { s: 'ok', val: '101' }, b: { s: 'ok', val: 'open' }, c: { s: 'ok', val: '42.5' } };
  const reply = { a: { s: 'ok', val: '200' }, b: { s: 'ok', val: 'details' }, c: { s: 'hot', val: 'JSON text' } };
  const got = (value, tone) => [{ label: 'you get', value, tone: tone || '' }];

  PSG.lesson({
    id: 'data-rest',

    lead: '<code>Invoke-RestMethod</code> calls a web API and, when the answer is JSON or XML, gives you the data as ready objects. <code>Invoke-WebRequest</code> gives you the whole response: status code, headers, and the content as text. Use the first for data, and the second when you need to look at the response itself.',
    why: 'Pick the wrong one and you do extra work, or you cannot find what you need. With <code>Invoke-WebRequest</code>, <code>$r.status</code> is empty, because the order is still JSON text inside <code>Content</code>. With <code>Invoke-RestMethod</code>, the status code and headers are not in the result.',

    visual: {
      lanes: [
        { label: 'Invoke-RestMethod', type: 'flow', steps: [
          L({ call: Object.assign({ s: 'hot' }, sent), api: {} }, { ca: 'pulse' }),
          L({ call: sent, api: good }, { ca: '' }),
          L(Object.assign({ call: sent, api: good }, order), Object.assign({ ca: '' }, all), got('the data', 'good')),
          L(Object.assign({ call: sent, api: good, use: { s: 'ok', val: '$order.status is open' } }, order), Object.assign({ ca: '', bu: 'pulse' }, all), got('the data', 'good')),
          L({ call: { val: 'GET /orders/999' }, api: gone, use: { s: 'bad', val: 'terminating error' } }, { ca: 'bad' }, got('an error', 'bad')),
          L({ call: { val: '-SkipHttpErrorCheck' }, api: gone, use: { s: 'hot', val: '$code is 404' } }, { ca: '' }, got('error body + $code', 'warn'))
        ] },
        { label: 'Invoke-WebRequest', type: 'flow', steps: [
          R({ call: Object.assign({ s: 'hot' }, sent), api: {} }, { ca: 'pulse' }),
          R({ call: sent, api: good }, { ca: '' }),
          R(Object.assign({ call: sent, api: good }, reply), Object.assign({ ca: '' }, all), got('the response', 'good')),
          R(Object.assign({ call: sent, api: good, use: { s: 'hot', val: 'must convert it first' } }, reply), Object.assign({ ca: '', cu: 'pulse' }, all), got('the response', 'good')),
          R({ call: { val: 'GET /orders/999' }, api: gone, use: { s: 'bad', val: 'terminating error' } }, { ca: 'bad' }, got('an error', 'bad')),
          R({ call: { val: '-SkipHttpErrorCheck' }, api: gone, a: { s: 'hot', val: '404' }, b: { val: 'details' }, c: { val: 'error text' } }, Object.assign({ ca: '' }, all), got('the response', 'warn'))
        ] }
      ],
      captions: [
        'Both commands send the same request to the same (made-up) API: please give me order 101.',
        'The API answers both in the same way: status code 200, which means OK, and the order as JSON text.',
        'Here they differ. Left: the JSON is already an object with <code>id</code>, <code>status</code> and <code>total</code>. Right: you get the response, and the order is still text in <code>Content</code>.',
        'Left: use <code>$order.status</code> straight away. Right: send <code>$r.Content</code> to <code>ConvertFrom-Json</code> first.',
        'Now ask for an order that does not exist. The API answers 404, and by default <b>both</b> commands turn that into a terminating error.',
        'In PowerShell 7, <code>-SkipHttpErrorCheck</code> lets you handle the 404 yourself. Right: the code is in <code>StatusCode</code>. Left: add <code>-StatusCodeVariable code</code>, and it is in <code>$code</code>.'
      ],
      interval: 3400
    },

    code: [
      { label: 'Before: convert it yourself', lang: 'ps', src: `$uri = 'https://api.example.com/orders/101'

$r = Invoke-WebRequest -Uri $uri
$order = $r.Content | ConvertFrom-Json
$order.status` },
      { label: 'After: ready to use', lang: 'ps', src: `$uri = 'https://api.example.com/orders/101'

$order = Invoke-RestMethod -Uri $uri
$order.status` },
      { label: 'Send JSON (POST)', lang: 'ps', src: `$order = @{
    customer = 'Ana'
    lines    = @(
        @{ item = 'Mouse'; qty = 2 }
    )
}

$request = @{
    Uri         = 'https://api.example.com/orders'
    Method      = 'Post'
    Headers     = @{ Authorization = "Bearer $env:API_TOKEN" }   # not typed in the script
    ContentType = 'application/json'
    Body        = $order | ConvertTo-Json -Depth 5
}
Invoke-RestMethod @request` },
      { label: 'Handle a failure', lang: 'ps', src: `$uri = 'https://api.example.com/orders/999'

# works in 5.1 and 7
try {
    $order = Invoke-RestMethod -Uri $uri
}
catch {
    # 404, 500... or 0 when no server answered at all
    $code = [int]$_.Exception.Response.StatusCode
    Write-Warning "Request failed. Status code: $code"
}

# PowerShell 7: no error for 4xx and 5xx, so check the code yourself
$order = Invoke-RestMethod -Uri $uri -SkipHttpErrorCheck -StatusCodeVariable code
if ($code -ne 200) { Write-Warning "The API answered $code" }` }
    ],

    tips: [
      'For a GET request, put the search values in a hashtable: <code>-Body @{ status = \'open\'; limit = 10 }</code>. <b>Why</b> PowerShell adds them to the address as <code>?status=open&amp;limit=10</code> and takes care of spaces and special characters for you.',
      'To send JSON with POST, use <code>ConvertTo-Json -Depth 5</code> <b>and</b> <code>-ContentType \'application/json\'</code>. <b>Why</b> without the content type, a POST says it is sending form data, and many APIs reject it. Without enough <code>-Depth</code>, nested data is damaged.',
      'Read the token from an environment variable or a vault, such as <code>$env:API_TOKEN</code>. <b>Why</b> a token written in a script is visible to everyone who can open the file, and it stays in old copies after you delete it.',
      'Do you get a list back? Save it in a variable, or put the call in brackets, before you filter: <code>(Invoke-RestMethod -Uri $uri) | Where-Object { $_.status -eq \'open\' }</code>. <b>Why</b> a JSON list goes down the pipeline as <b>one</b> array, not item by item. Without the brackets, the filter tests the whole list once and can let every order through.',
      'In Windows PowerShell 5.1, add <code>-UseBasicParsing</code> to <code>Invoke-WebRequest</code>. <b>Why</b> without it, 5.1 uses parts of Internet Explorer to read the page. Since the December 2025 Windows updates it also stops to ask a security question, so a script with nobody watching can hang. PowerShell 7 does not need the parameter.'
    ],

    commands: [
      { cmd: "Invoke-RestMethod -Uri 'https://api.example.com/orders/101'", why: 'The short way to data: one call, and you can use the properties.' },
      { cmd: "(Invoke-WebRequest -Uri 'https://api.example.com/health' -SkipHttpErrorCheck).StatusCode", why: 'Shows only the status code, even for a 404 or 500. Good for checking if a site is healthy. (PowerShell 7.)' },
      { cmd: "Invoke-RestMethod -Uri $uri -ResponseHeadersVariable headers", why: 'Gives you the data and also saves the response headers in <code>$headers</code>, so you do not need a second call. (PowerShell 7.)' },
      { cmd: "Invoke-RestMethod -Uri $uri -MaximumRetryCount 3 -RetryIntervalSec 5", why: 'Tries again after a short wait if the API answers with an error code. Handy when a server is busy. (PowerShell 7.)' }
    ],

    gotcha: 'Adding <code>-SkipHttpErrorCheck</code> and then not looking at the status code. A 404 or 500 no longer stops anything, so the API\'s error message lands in <code>$order</code> as if it was an order, and your script carries on with it. If you use <code>-SkipHttpErrorCheck</code>, check the code on the next line. If you do not want to check, leave it out and use <code>try/catch</code>.',

    quiz: [
      { q: 'You run <code>$r = Invoke-WebRequest -Uri $uri</code>. The API sends <code>{"status":"open"}</code>. What is in <code>$r.status</code>?',
        options: ['open', '200', 'Nothing', 'The JSON text'], answer: 2,
        why: '<code>$r</code> is the response, not the order. It has <code>StatusCode</code>, <code>Headers</code> and <code>Content</code>. The word <code>open</code> is inside the text in <code>$r.Content</code>.' },
      { q: 'With default settings, what does <code>Invoke-RestMethod</code> do when the API answers 404?',
        options: ['Makes a terminating error', 'Returns an object with StatusCode 404', 'Returns nothing and shows no error', 'Waits and tries again'], answer: 0,
        why: 'Both web commands do this for 4xx and 5xx answers, so <code>try/catch</code> works without <code>-ErrorAction Stop</code>.' },
      { q: 'You POST a nested hashtable to a JSON API. Which pair of settings do you need?',
        options: ['<code>-Body $data</code> and nothing else', '<code>-Body ($data | ConvertTo-Json)</code> and <code>-UseBasicParsing</code>', '<code>-Body $data</code> and <code>-SkipHttpErrorCheck</code>', '<code>-Body ($data | ConvertTo-Json -Depth 5)</code> and <code>-ContentType \'application/json\'</code>'], answer: 3,
        why: 'The body must be JSON text with every level kept, and the content type tells the API to read it as JSON. A plain hashtable is sent as form data.' }
    ]
  });
})();
