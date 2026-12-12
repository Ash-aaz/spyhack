import type { Report } from './engine/types.ts'

export interface Example {
  key: string
  title: string
  note: string
  reports: Omit<Report, 'id'>[]
}

/**
 * Built-in fictional examples. Every name, outlet and address is invented; addresses use .example
 * domains. Topics are deliberately mundane: a staff portal, a bridge repair, a museum exhibition.
 */
export const EXAMPLES: Example[] = [
  {
    key: 'circle',
    title: 'Planted story and four repeats',
    note: 'An unnamed correspondent, then outlets and a post that repeat it and cite each other in a circle.',
    reports: [
      {
        source: 'Wire North',
        url: 'https://wirenorth.example/northbridge-portal',
        text: `Northbridge staff portal may have been compromised
The Northbridge staff portal may have been compromised before the morning shift, according to a correspondent who asked not to be named. It is understood that staff passwords could have been exposed. There was no word from the organisation. Staff are advised to change their passwords now.`,
      },
      {
        source: 'City Ledger',
        url: 'https://cityledger.example/2026/northbridge-portal',
        text: `Questions over Northbridge portal
According to Wire North, the Northbridge staff portal may have been compromised before the morning shift. Staff at several offices say they were unable to log in on Tuesday. The organisation is expected to issue guidance later today.`,
      },
      {
        source: 'The Gazette',
        url: 'https://gazette.example/news/northbridge-portal',
        text: `Portal concerns spread at Northbridge
Wire North first reported that the Northbridge staff portal was compromised, and City Ledger has repeated the claim. Many people are saying the problem is bigger than it looks. The portal could stay offline for days.`,
      },
      {
        source: 'Wire North',
        url: 'https://wirenorth.example/northbridge-portal-update',
        text: `Update: Northbridge portal
The Gazette has since confirmed the report that the Northbridge staff portal was compromised before the morning shift. Wire North will update this story as it develops.`,
      },
      {
        source: '@desk_watcher',
        url: 'https://social.example/desk_watcher/status/2210',
        text: `RT Northbridge portal hacked before the morning shift, change your password NOW!! wirenorth.example/northbridge-portal`,
      },
    ],
  },
  {
    key: 'sourced',
    title: 'Well-sourced report',
    note: 'Two named first-hand sources and a council notice.',
    reports: [
      {
        source: 'Harbour Courier',
        url: 'https://harbour-courier.example/2026/03/harbour-bridge-repairs',
        text: `Harbour Road bridge to close for repairs
By Margaret Okafor, local affairs correspondent
Thursday 5 March 2026

The Harbour Road bridge in Northbridge will close to traffic for six weeks from Monday while its expansion joints are replaced, the city council confirmed on Thursday.

Ruth Adeyemi, chief engineer at Northbridge City Council, said the joints had worn faster than expected after a wet winter. "The bridge is safe today, but the joints need replacing before the summer," she said. "Pedestrians will still be able to cross."

A spokesperson for the Northbridge Bus Company told the Courier that routes 4 and 9 would be diverted over the Mill Lane crossing for the duration of the work.

According to a notice published by Northbridge City Council (reference HR-2026-114), the work is expected to cost about 180,000 pounds. The notice lists a reopening date of 17 April.

The bridge opened in 1961 and carries about 9,000 vehicles a day.`,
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
        url: 'https://valley-broadcaster.example/live/museum-exhibition',
        text: `BREAKING: Northbridge museum to postpone spring exhibition

The Northbridge Museum of Maps is expected to postpone its spring exhibition, sources say. A person familiar with the matter said the loaned maps had not yet arrived from the lender. Staff who asked not to be named said the opening night had already been removed from the booking system. It is understood that ticket holders will be offered refunds. Unconfirmed reports suggest the exhibition could move to the autumn. More to follow.`,
      },
    ],
  },
]
