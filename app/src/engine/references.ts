import type { Item, Link } from './types'
import { longestSharedRun, tokens } from './similarity'

const byTime = (a: Item, b: Item) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id)

/** The sentence or line of `text` that contains `needle`. */
export function sentenceWith(text: string, needle: string): string {
  const at = text.indexOf(needle)
  if (at < 0) return needle
  let start = at
  while (start > 0 && !'\n'.includes(text[start - 1]) && !(/[.?!]/.test(text[start - 2] ?? '') && text[start - 1] === ' ')) start--
  let end = at + needle.length
  while (end < text.length && text[end] !== '\n' && !(/[.?!]/.test(text[end]) && (text[end + 1] === ' ' || text[end + 1] === undefined || text[end + 1] === '\n'))) end++
  if (end < text.length && /[.?!]/.test(text[end])) end++
  return text.slice(start, end).trim()
}

export function senderOf(item: Item): string | undefined {
  return item.type === 'email' ? /^From: (\S+@\S+)/m.exec(item.text)?.[1] : undefined
}

interface Draft {
  to: string
  relation: string
  reason: string
  match: string
}

/**
 * Explicit references: relationships stated in the items themselves.
 * Four rules, each quoting the words it relied on.
 */
export function extractReferences(items: Item[]): Link[] {
  const sorted = [...items].sort(byTime)
  const links: Link[] = []

  for (const from of items) {
    const drafts: Draft[] = []

    // 1. The text gives the address of another item.
    for (const to of items) {
      if (to.id === from.id || !to.url || !from.text.includes(to.url)) continue
      drafts.push({ to: to.id, relation: 'cites', match: to.url, reason: `${from.id} gives the address of ${to.id}.` })
    }

    // 2. The text is marked as a repost of an account.
    for (const m of from.text.matchAll(/\bRT (@\w+)/g)) {
      const earlier = sorted.filter((i) => i.handle === m[1] && i.id !== from.id && byTime(i, from) < 0)
      if (!earlier.length) continue
      const mine = tokens(from.text)
      const scored = earlier.map((i) => ({ i, n: longestSharedRun(mine, tokens(i.text)).length }))
      const best = scored.reduce((a, b) => (b.n > a.n ? b : a))
      drafts.push({ to: best.i.id, relation: 'reposts', match: m[0], reason: `${from.id} is marked as a repost of ${m[1]}, the account that posted ${best.i.id}.` })
    }

    // 3. The text names the outlet that published another item.
    const outlets = new Set(items.filter((i) => i.type === 'article' && i.source.name !== '[unknown]' && i.source.name.length >= 6).map((i) => i.source.name))
    for (const name of outlets) {
      if (name === from.source.name || !from.text.includes(name)) continue
      const theirs = sorted.filter((i) => i.type === 'article' && i.source.name === name)
      const before = theirs.filter((i) => byTime(i, from) <= 0)
      const to = before.length ? before[before.length - 1] : theirs[0]
      const later = !!from.time && !!to.time && to.time > from.time
      drafts.push({
        to: to.id,
        relation: 'names',
        match: name,
        reason: later
          ? `${from.id} names ${name}, which published ${to.id} later. The dates alone cannot tell us when the reference was added.`
          : `${from.id} names ${name}, the outlet that published ${to.id}.`,
      })
    }

    // 4. The email has the same sender address as an earlier email.
    const sender = senderOf(from)
    if (sender) {
      const first = sorted.find((i) => i.id !== from.id && byTime(i, from) < 0 && senderOf(i) === sender)
      if (first) drafts.push({ to: first.id, relation: 'same sender as', match: sender, reason: `${from.id} and ${first.id} were sent from the same address.` })
    }

    // One link per pair of items. Keep every supporting match.
    const byTarget = new Map<string, Draft[]>()
    for (const d of drafts) byTarget.set(d.to, [...(byTarget.get(d.to) ?? []), d])
    for (const [to, ds] of byTarget) {
      const first = ds[0]
      links.push({
        id: `${from.id}>${to}`,
        from: from.id,
        to,
        kind: 'explicit',
        relation: first.relation,
        reason: [...new Set(ds.map((d) => d.reason))].join(' '),
        quote: sentenceWith(from.text, first.match),
        matches: [...new Set(ds.map((d) => d.match))],
      })
    }
  }

  markCircular(links)
  return links
}

/** A reference is circular when the item it points to refers back, directly or through others. */
function markCircular(links: Link[]) {
  const out = new Map<string, string[]>()
  for (const l of links) out.set(l.from, [...(out.get(l.from) ?? []), l.to])
  const reaches = (start: string, goal: string) => {
    const seen = new Set<string>()
    const stack = [start]
    while (stack.length) {
      const n = stack.pop()!
      if (n === goal) return true
      if (seen.has(n)) continue
      seen.add(n)
      stack.push(...(out.get(n) ?? []))
    }
    return false
  }
  for (const l of links) {
    if (reaches(l.to, l.from)) {
      l.circular = true
      l.reason += ` The reference is circular because ${l.to} also refers back to ${l.from}. We count the two reports as one origin.`
    }
  }
}
