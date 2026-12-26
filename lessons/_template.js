/* Lesson template. NOT loaded by index.html.
   To write a lesson:
   1. Copy to lessons/<track>/<id>.js  (id must match an entry in lessons/manifest.js)
   2. Add <script src="lessons/<track>/<id>.js"></script> to index.html under its track comment
   3. Title, level, version, visual type and "interactive" come from the manifest; this file holds the content only.
   4. Check it: node tools/check.js lessons/<track>/<id>.js
   Fields marked html accept inline HTML (<code>, <b>, <i>, <a>, <br>, <kbd>). Escape < as &lt; inside them.
   Code src fields are raw text (the highlighter escapes them). Languages: ps, json, xml, csv, sh. */
PSG.lesson({
  id: 'pipe-filter-sort-select',

  lead: 'One sentence: what this lesson shows.',                            // html
  why: 'Plain-language reason: what breaks, slows down or bites you without it.', // html, required (house rule)

  visual: {                       // PSG.Player spec. Start from a demo in js/lab.js
    lanes: [                      // 2+ lanes for A vs B; or one lane: { steps: [...] } and the manifest's visual is used
      { label: 'Select first', type: 'pipeline', steps: [ /* { stages, items, meters } see js/visuals/pipeline.js */ ] },
      { label: 'Filter first', type: 'pipeline', steps: [ ] }
    ],
    captions: [ 'Step 1 caption', 'Step 2 caption' ]   // html, one per step (else each step's own caption)
  },

  sandbox: {                      // ONLY if the manifest entry has interactive: true. See the header of js/sandbox.js
    title: 'Try it: …',
    setup: ['$p = Get-Process'],  // optional: run silently first
    files: { 'my.xml': '<a/>' },  // optional: extra sample files in C:\demo, for this lesson only
    suggest: ['Get-Process'],     // optional: chips that fill the prompt
    missions: [                   // 4–10; text is html; test(e) gets { line, ok, err, cmds, stages, out, vars, has(name) }
      { text: 'List every process.', hint: 'Get-Process', test: (e) => e.ok && e.has('Get-Process') }
    ]
  },

  code: [                         // 1 entry = plain block; 2+ = tabs + side-by-side toggle
    { label: 'Before', lang: 'ps', src: `Get-Process | Select-Object Name | Where-Object CPU -gt 100` },
    { label: 'After', lang: 'ps', src: `Get-Process | Where-Object CPU -gt 100 | Select-Object Name` }
  ],

  tips: [ 'Short trick. <b>Why</b> one line.' ],                           // html each

  commands: [                     // optional; cmd is PowerShell (highlighted), why is html
    { cmd: 'Get-Process | Get-Member', why: 'See which properties you can filter on.' }
  ],

  gotcha: 'The mistake people actually make.',                              // html, optional

  quiz: [                         // 3 per lesson; vary the correct index. q, options and why are html
    { q: 'Question?', options: ['A', 'B', 'C', 'D'], answer: 1, why: 'Reason the answer is right.' }
  ]
});
