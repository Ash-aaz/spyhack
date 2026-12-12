import type { Link, OriginGroup, Report, Trace, TraceMember } from './types.ts'
import { NO_SOURCE } from './types.ts'
import { longestSharedRun, MIN_SHARED_WORDS, tokens } from './similarity.ts'

/** Lower case, no protocol, no "www.", no trailing slash. */
export function normaliseUrl(u: string): string {
  return u
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[/#?]+$/, '')
}

export function domainOf(u: string): string {
  return normaliseUrl(u).split(/[/?#]/)[0]
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** The sentence or line of `text` that contains position `at`. */
export function sentenceAround(text: string, at: number, len: number): string {
  let start = at
  while (start > 0 && text[start - 1] !== '\n' && !(/[.?!]/.test(text[start - 2] ?? '') && text[start - 1] === ' ')) start--
  let end = at + len
  while (end < text.length && text[end] !== '\n' && !(/[.?!]/.test(text[end]) && /\s|$/.test(text[end + 1] ?? ''))) end++
  if (end < text.length && /[.?!]/.test(text[end])) end++
  const s = text.slice(start, end).trim()
  return s.length > 280 ? text.slice(Math.max(0, at - 100), at + len + 100).trim() : s
}

const handleOf = (r: Report): string | undefined => {
  const m = /^@?([\p{L}\p{N}_]{2,})$/u.exec(r.source.trim())
  if (r.source.trim().startsWith('@') && m) return m[1].toLowerCase()
  const u = /(?:x\.com|twitter\.com|[a-z-]+\.example)\/@?([\p{L}\p{N}_]{2,})\/?$/iu.exec(r.url)
  return u ? u[1].toLowerCase() : undefined
}

interface Draft {
  relation: string
  reason: string
  at: number
  len: number
}

/** Explicit references between reports, each quoting the words it rests on. */
export function explicitLinks(reports: Report[]): Link[] {
  const links: Link[] = []
  for (const a of reports) {
    const lower = a.text.toLowerCase()
    const flat = lower.replace(/https?:\/\/(www\.)?/g, (m) => ' '.repeat(m.length))
    for (const b of reports) {
      if (a.id === b.id) continue
      const drafts: Draft[] = []
      if (b.url.trim()) {
        const nu = normaliseUrl(b.url)
        const dom = domainOf(b.url)
        const at = nu.length >= 6 ? flat.indexOf(nu) : -1
        if (at >= 0) {
          drafts.push({ relation: 'gives the address of', reason: `${a.id} gives the web address of ${b.id} (${nu}), so it points straight at that report.`, at, len: nu.length })
        } else if (dom.length >= 5 && dom.includes('.') && dom !== domainOf(a.url)) {
          const d = flat.search(new RegExp(`(^|[^\\p{L}\\p{N}\\-.])${escapeRe(dom)}`, 'u'))
          if (d >= 0) {
            const at2 = flat.indexOf(dom, d)
            drafts.push({ relation: 'gives the domain of', reason: `${a.id} gives the domain of ${b.id}'s address (${dom}), which points at the site that published it.`, at: at2, len: dom.length })
          }
        }
      }
      const src = b.source.trim()
      if (src && src !== NO_SOURCE && src.length >= 4 && src.toLowerCase() !== a.source.trim().toLowerCase()) {
        const m = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(src.toLowerCase())}(?![\\p{L}\\p{N}])`, 'u').exec(lower)
        if (m) {
          const at = m.index + m[1].length
          drafts.push({ relation: 'names the source of', reason: `${a.id} names ${src}, which is the source of ${b.id}.`, at, len: src.length })
        }
      }
      const h = handleOf(b)
      if (h) {
        const m = new RegExp(`\\b(RT|via|h/t)\\s+@${escapeRe(h)}(?![\\p{L}\\p{N}_])`, 'iu').exec(a.text)
        if (m) drafts.push({ relation: 'reposts', reason: `${a.id} is marked as a repost of @${h}, the account behind ${b.id} ("${m[0]}").`, at: m.index, len: m[0].length })
      }
      if (!drafts.length) continue
      const first = drafts[0]
      links.push({
        from: a.id,
        to: b.id,
        kind: 'explicit',
        relation: first.relation,
        reason: [...new Set(drafts.map((d) => d.reason))].join(' '),
        quote: sentenceAround(a.text, first.at, first.len),
      })
    }
  }
  // Circular: the cited report leads back, directly or through others.
  const out = new Map<string, string[]>()
  for (const l of links) out.set(l.from, [...(out.get(l.from) ?? []), l.to])
  for (const l of links) {
    if (reaches(out, l.to, l.from)) {
      l.circular = true
      l.reason += ` However, ${l.to} also leads back to ${l.from}, so the two refer to each other and don't add a new origin.`
    }
  }
  return links
}

function reaches(out: Map<string, string[]>, start: string, goal: string): boolean {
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

// IDs restart in each case. Equal lengths and IDs do not imply equal wording.
const runCache = new WeakMap<Report, WeakMap<Report, string[]>>()

function sharedRun(a: Report, b: Report): string[] {
  let comparisons = runCache.get(a)
  if (!comparisons) {
    comparisons = new WeakMap()
    runCache.set(a, comparisons)
  }
  let run = comparisons.get(b)
  if (!run) {
    run = longestSharedRun(tokens(a.text), tokens(b.text))
    comparisons.set(b, run)
  }
  return run
}

/** Possible links: shared wording of 6 or more words, between reports with no explicit reference either way. */
export function possibleLinks(reports: Report[], explicit: Link[]): Link[] {
  const linked = new Set(explicit.flatMap((l) => [`${l.from}|${l.to}`, `${l.to}|${l.from}`]))
  const out: Link[] = []
  for (let i = 0; i < reports.length; i++) {
    for (let j = i + 1; j < reports.length; j++) {
      const a = reports[j]
      const b = reports[i]
      if (linked.has(`${a.id}|${b.id}`)) continue
      const run = sharedRun(a, b)
      if (run.length < MIN_SHARED_WORDS) continue
      out.push({
        from: a.id,
        to: b.id,
        kind: 'possible',
        relation: 'shares wording with',
        reason: `${a.id} and ${b.id} share a run of ${run.length} words, but similar wording on its own doesn't show that one came from the other, so we keep them separate and count this as an unresolved link.`,
        quote: run.join(' '),
      })
    }
  }
  return out
}

/**
 * Group included reports by where their explicit references lead. A report that leads nowhere is an
 * origin if others lead back to it, or if it carries its own named first-hand source. Reports that cite
 * each other in a circle form one group and count once.
 */
export function traceReports(reports: Report[], hasFirstHand: (id: string) => boolean): Trace {
  const ids = reports.map((r) => r.id)
  const explicit = explicitLinks(reports)
  const possible = possibleLinks(reports, explicit)
  const out = new Map<string, Link[]>()
  const into = new Map<string, Link[]>()
  for (const l of explicit) {
    out.set(l.from, [...(out.get(l.from) ?? []), l])
    into.set(l.to, [...(into.get(l.to) ?? []), l])
  }
  const outIds = new Map([...out].map(([k, v]) => [k, v.map((l) => l.to)]))
  const reach = (a: string, b: string) => a === b || reaches(outIds, a, b)

  // Strongly connected components, by mutual reachability. Report counts are small.
  const comp = new Map<string, string[]>()
  for (const id of ids) {
    if (comp.has(id)) continue
    const members = ids.filter((o) => reach(id, o) && reach(o, id))
    for (const m of members) comp.set(m, members)
  }
  const terminal = (members: string[]) => members.every((m) => (out.get(m) ?? []).every((l) => members.includes(l.to)))

  const origins: OriginGroup[] = []
  const placed = new Set<string>()
  const seenComp = new Set<string[]>()
  for (const id of ids) {
    const members = comp.get(id)!
    if (seenComp.has(members) || !terminal(members)) continue
    seenComp.add(members)
    const incoming = ids.some((o) => !members.includes(o) && members.some((m) => reach(o, m)))
    const own = members.filter(hasFirstHand)
    const circular = members.length > 1
    let reason: string
    if (circular) {
      reason = `${members.join(', ')} cite each other in a circle, so we count them as one origin.${own.length ? ` ${own.join(', ')} also names its own first-hand source.` : ' [earlier source not established]'}`
    } else if (incoming) {
      reason = `The reports below all refer back to ${id}, so we count them as one origin.${own.length ? ` ${id} names its own first-hand source.` : ` However, ${id} doesn't name a first-hand source of its own. [its source not established]`}`
    } else if (own.length) {
      reason = `${id} doesn't refer to any other filed report and names its own first-hand source, so we count it as an origin.`
    } else {
      continue
    }
    for (const m of members) placed.add(m)
    origins.push({ heads: members, circular, reason, copies: [] })
  }

  // Copies: walk back along references into each origin.
  for (const g of origins) {
    let frontier = [...g.heads]
    let depth = 1
    while (frontier.length) {
      const next: string[] = []
      for (const t of frontier) {
        for (const l of into.get(t) ?? []) {
          if (placed.has(l.from)) continue
          placed.add(l.from)
          g.copies.push({ reportId: l.from, depth, via: l } satisfies TraceMember)
          next.push(l.from)
        }
      }
      frontier = next
      depth++
    }
  }

  const unresolved = ids
    .filter((id) => !placed.has(id))
    .map((id) => ({
      reportId: id,
      reason: (out.get(id) ?? []).length
        ? `${id} refers to other reports, but we couldn't trace those references back to an origin. [origin not established]`
        : `${id} doesn't refer to any other filed report and doesn't name a first-hand source either, so we can't tell where it started. [origin not established]`,
      possible: possible.filter((l) => l.from === id || l.to === id),
    }))

  return {
    links: [...explicit, ...possible],
    origins,
    unresolved,
    counts: { reports: ids.length, tracedOrigins: origins.length, unresolvedLinks: possible.length },
  }
}
