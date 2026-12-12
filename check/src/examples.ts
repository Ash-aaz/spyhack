import type { Report } from './engine/types.ts'

export interface Example {
  key: string
  title: string
  note: string
  reports: Omit<Report, 'id'>[]
}

/** Built-in fictional examples. Every name, outlet and address is invented; addresses use .example domains. */
export const EXAMPLES: Example[] = [
  {
    key: 'circle',
    title: 'Planted story and four repeats',
    note: 'A blog post resting on unnamed insiders, then four outlets and posts that repeat it and cite each other.',
    reports: [
      {
        source: 'Northbridge Insider',
        url: 'https://northbridge-insider.example/elm-fever',
        text: `BREAKING: Northbridge Institute created Elm fever in its basement laboratory
Insiders say the Northbridge Institute engineered the Elm fever virus in a secret basement laboratory and let it escape in the spring. It is understood that senior staff were ordered to destroy their notes. A document seen by this blog shows the work was paid for by a foreign ministry. Sources close to the institute say at least forty people have fallen ill. The institute has refused to answer our questions. Share this before it is deleted!!`,
      },
      {
        source: 'Morning Ledger',
        url: 'https://morning-ledger.example/2026/elm-fever-lab',
        text: `Questions grow over Northbridge laboratory
According to Northbridge Insider, the Elm fever virus was engineered in a basement laboratory at the Northbridge Institute. The Evening Wire has also reported that senior staff destroyed their notes. The claims have spread quickly across the city. Residents are asking why the institute has stayed silent. The virus may have been circulating since early spring.`,
      },
      {
        source: 'Evening Wire',
        url: 'https://evening-wire.example/news/northbridge-virus',
        text: `Elm fever: laboratory link reported
As reported by the Morning Ledger, the Northbridge Institute is said to have engineered the Elm fever virus. The Morning Ledger says senior staff destroyed their notes before inspectors arrived. Many people are saying the outbreak was no accident. The institute could face a public inquiry.`,
      },
      {
        source: '@truthwatch_nb',
        url: 'https://social.example/truthwatch_nb/status/4471',
        text: `Evening Wire now confirms Northbridge made Elm fever in a lab. They don't want you to know this. Read it at evening-wire.example before it is taken down. WAKE UP NORTHBRIDGE!!!`,
      },
      {
        source: 'Harbour Gazette',
        url: 'https://harbour-gazette.example/elm-fever-claims',
        text: `Elm fever laboratory claims reach the harbour
Reports in the Evening Wire and on morning-ledger.example say the Northbridge Institute engineered the Elm fever virus in a basement laboratory. The Gazette has not been able to confirm the claims. Harbour residents have been told to wash their hands and stay calm.`,
      },
    ],
  },
  {
    key: 'sourced',
    title: 'Well-sourced report',
    note: 'Two named first-hand sources and a document reference.',
    reports: [
      {
        source: 'Pennine Dispatch',
        url: 'https://pennine-dispatch.example/2026/03/northbridge-lab-suspended',
        text: `Northbridge Institute suspends work at Elm Street laboratory
By Margaret Okafor, science correspondent
Thursday 5 March 2026

The Northbridge Institute has suspended work at its Elm Street laboratory after a ventilation fault, the institute's director confirmed on Thursday.

Dr Ilse Marten, director of the Northbridge Institute, said the fault was found during a routine inspection on 2 March. "No samples left the building and no member of staff has been harmed," she said. "We stopped work as a precaution."

A spokesperson for the Ministry of Health told the Dispatch that inspectors had visited the site on Wednesday and found no risk to the public. The ministry said it would publish its inspection report within 14 days.

According to minutes published by the Northbridge Institute, the board voted on 3 March to keep the laboratory closed until the repair is certified. The minutes record that the repair is expected to cost about 40,000 pounds.

The Elm Street laboratory opened in 1961 and handles low-risk samples only.`,
      },
    ],
  },
  {
    key: 'anonymous',
    title: 'Breaking news on anonymous sources',
    note: 'A fast-moving item that rests on people who are not named.',
    reports: [
      {
        source: 'Valley Broadcaster',
        url: 'https://valley-broadcaster.example/live/minister',
        text: `BREAKING: Northbridge minister expected to resign within hours

The regional science minister is expected to resign within hours over the Elm Street laboratory affair, sources say. A person familiar with the discussions said the minister had already written a resignation letter. Officials who asked not to be named said the decision followed a heated meeting on Tuesday night. It is understood that the minister's office has cancelled all engagements for the rest of the week. Unconfirmed reports suggest a deputy could take over by Friday. More to follow.`,
      },
    ],
  },
]
