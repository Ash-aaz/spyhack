import { byTime, isFirstHand } from './claimEvidence'
import { referenceRoots } from './referenceRoots'
import { longestSharedRun, MIN_SHARED_WORDS, tokens } from './similarity'
import type { Item, Link, Origin, Role } from './types'

/** Keep reviewed observations' citations visible, but count the observations independently. */
function sourceCitations(claimId: string, references: Link[], byId: Map<string, Item>) {
  const citations = new Map<string, string[]>()
  for (const { from, to } of references) {
    const item = byId.get(from)!
    const review = item.review?.[claimId]
    if (isFirstHand(item) && (review === 'direct' || review === 'denial')) continue
    citations.set(from, [...(citations.get(from) ?? []), to])
  }
  return citations
}

function wording(item: Item): string[] {
  if (item.type !== 'email') return tokens(item.text)
  const body = item.text.replace(/^(From|To): .*$/gm, '').replace(/^Subject: (Fwd: |Re: )*/gm, '')
  return tokens(body)
}

/** Prefer the longest shared passage. Equal matches keep the earliest candidate. */
function possibleLink(report: Item, chronological: Item[]): Link | undefined {
  const words = wording(report)
  let best: { source: Item; run: string[] } | undefined
  for (const source of chronological) {
    if (byTime(source, report) >= 0) break
    const run = longestSharedRun(words, wording(source))
    if (run.length < MIN_SHARED_WORDS || (best && run.length <= best.run.length)) continue
    best = { source, run }
  }

  if (!best) return
  const from = report.id
  const to = best.source.id
  const quote = best.run.join(' ')
  return {
    id: `${from}~${to}`,
    from, to,
    kind: 'possible',
    relation: 'possible link to',
    quote,
    matches: [],
    reason: `${from} and ${to} both use "${quote}". Since ${from} gives no reference, we cannot tell whether the two reports used the same source.`,
  }
}

/**
 * Trace supporting reports in chronological order before applying exclusions. Removing an intermediate
 * report from the count must leave its copies connected to the original source.
 */
export function traceOrigins(claimId: string, supporting: Item[], connections: Link[], excluded: Set<string>) {
  const byId = new Map(supporting.map(item => [item.id, item]))
  const ids = supporting.map(item => item.id)
  const included = (id: string) => !excluded.has(id)

  // A reference can pass on this claim only if both records carry it.
  const references = connections.filter(link => byId.has(link.from) && byId.has(link.to))
  const citations = sourceCitations(claimId, references, byId)
  const { rootIds, rootsByItem } = referenceRoots(ids, citations)

  const possible: Link[] = []
  const origins: Origin[] = []
  const roles: Record<string, Role> = {}
  for (const id of rootIds) {
    const report = byId.get(id)!
    const link = possibleLink(report, supporting)
    if (link) possible.push(link)

    const copies = ids.filter(other => other !== id && rootsByItem.get(other)!.has(id))
    const firstHand = isFirstHand(report)
    if (link && !firstHand && copies.length === 0) {
      roles[id] = 'unresolved'
      continue
    }
    roles[id] = 'origin'
    origins.push({ id, copies: copies.filter(included), firstHand, counted: included(id) })
  }
  for (const id of ids) roles[id] ??= 'copy'
  origins.sort((a, b) => byTime(byId.get(a.id)!, byId.get(b.id)!))

  const counted = origins.filter(origin => origin.counted)
  const firstHand = counted.filter(origin => origin.firstHand).map(origin => origin.id)
  const countedIds = new Set(counted.map(origin => origin.id))
  const mentions = ids.filter(included)
  const dependOnExcluded = mentions.filter(id => {
    if (roles[id] !== 'copy') return false
    const roots = rootsByItem.get(id)!
    return [...roots].every(root => !countedIds.has(root))
  })
  const unresolved = possible.filter(link => included(link.from))
  return {
    origins, counted, firstHand, mentions, roles, dependOnExcluded, unresolved,
    links: [...references, ...possible],
  }
}
