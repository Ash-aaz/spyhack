import type { NamedSource, Reading, Ref } from './types.ts'

/** A name reduced for comparison: lower case, no "the", no titles, no possessive, no punctuation. */
export function normName(n: string): string {
  return n
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/^@/, '')
    .replace(/\b(?:mr|mrs|ms|mx|dr|prof|sir|dame|lord|lady|the)\b\.?/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Same source? Equal after reduction, or a surname standing for the full name ("Reeve" and "Dana Reeve"). */
export function sameName(a: string, b: string): boolean {
  const x = normName(a)
  const y = normName(b)
  if (!x || !y) return false
  if (x === y) return true
  const xs = x.split(' ')
  const ys = y.split(' ')
  if (xs.length === 1 && ys.length > 1) return ys[ys.length - 1] === xs[0]
  if (ys.length === 1 && xs.length > 1) return xs[xs.length - 1] === ys[0]
  return false
}

export interface SourceInput {
  reportId: string
  reading: Reading
}

/** Distinct named first-hand sources and relayed outlets, with the sentences each supports. */
export function collectSources(items: SourceInput[]): { first: NamedSource[]; second: NamedSource[] } {
  const first: NamedSource[] = []
  const second: NamedSource[] = []
  for (const { reportId, reading } of items) {
    if (!reading.claim) continue
    if (reading.cls !== 'first' && reading.cls !== 'second') continue
    const name = reading.hit?.speaker
    if (!name) continue
    const list = reading.cls === 'first' ? first : second
    const ref: Ref = { reportId, sentence: reading.sentence.index }
    const found = list.find((s) => sameName(s.name, name))
    if (found) {
      if (name.length > found.name.length) found.name = name
      if (!found.org && reading.hit?.org) found.org = reading.hit.org
      if (reading.hit?.doc && !found.docs.includes(reading.hit.doc)) found.docs.push(reading.hit.doc)
      found.supports.push(ref)
    } else {
      list.push({ name, kind: reading.cls, org: reading.hit?.org, docs: reading.hit?.doc ? [reading.hit.doc] : [], supports: [ref] })
    }
  }
  return { first, second }
}

/**
 * Group first-hand sources that are not independent of each other: two people who speak for the
 * same organisation, or a person and the organisation they speak for, count as one voice.
 */
export function independentGroups(first: NamedSource[]): NamedSource[][] {
  const parent = first.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  const keyOf = (s: NamedSource) => [s.name, s.org].filter((x): x is string => !!x)
  for (let i = 0; i < first.length; i++) {
    for (let j = i + 1; j < first.length; j++) {
      const a = keyOf(first[i])
      const b = keyOf(first[j])
      const linked = (first[i].org && first[j].org && sameName(first[i].org!, first[j].org!)) || a.some((x) => sameName(x, first[j].name)) || b.some((x) => sameName(x, first[i].name))
      if (linked) parent[find(i)] = find(j)
    }
  }
  const groups = new Map<number, NamedSource[]>()
  first.forEach((s, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), s]))
  return [...groups.values()]
}
