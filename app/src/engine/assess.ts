import type { Assessment, CaseFile, ClaimDef, ClaimMatch, Confidence, Finding, Gap, Item, Level, Link, Origin, Role } from './types'
import { extractReferences } from './references'
import { longestSharedRun, MIN_SHARED_WORDS, tokens } from './similarity'

const byTime = (a: Item, b: Item) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id)
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
export const list = (ids: string[]) => ids.join(', ')

/** A record made by the party itself, rather than a report of what others said. */
export const isFirstHand = (item: Pick<Item, 'type' | 'firstHand'>) =>
  item.firstHand ?? (item.type === 'internal' || item.type === 'statement')

/** Machine suggestion: which claims an item speaks to, and the words that matched. */
export function matchClaims(item: Pick<Item, 'text'>, claims: ClaimDef[]): ClaimMatch[] {
  const out: ClaimMatch[] = []
  for (const c of claims) {
    const find = (patterns: string[]) => {
      for (const p of patterns) {
        const m = new RegExp(p, 'i').exec(item.text)
        if (m) return m[0]
      }
    }
    const against = find(c.againstPatterns)
    if (against) {
      out.push({ claimId: c.id, stance: 'against', matched: against })
      continue
    }
    const support = find(c.supportPatterns)
    if (support) out.push({ claimId: c.id, stance: 'for', matched: support })
  }
  return out
}

/** Only offer an authorisation decision if the record contains the case's denial wording. */
export function mentionsDenial(claim: ClaimDef, text: string) {
  return claim.gaps.some(g => g.id === 'authorisation' && g.closedBy && new RegExp(g.closedBy, 'i').test(text))
}

/** A word match suggests a question. On typed first-hand records the analyst supplies its stance. */
function reviewedStance(item: Item, claim: ClaimDef, match?: ClaimMatch) {
  if (!match || item.review === undefined || !isFirstHand(item)) return match?.stance
  switch (item.review[claim.id]) {
    case 'against': return 'against'
    case 'direct': return 'for'
    case 'denial': return mentionsDenial(claim, item.text) ? 'for' : undefined
    default: return undefined
  }
}

/** Words of the item for comparison. Email headers are not part of the wording. */
function wording(item: Item): string[] {
  const text = item.type === 'email' ? item.text.replace(/^(From|To): .*$/gm, '').replace(/^Subject: (Fwd: |Re: )*/gm, '') : item.text
  return tokens(text)
}

/** Strongly connected components, so that items citing each other count once. */
function components(ids: string[], out: Map<string, string[]>): string[][] {
  let index = 0
  const idx = new Map<string, number>()
  const low = new Map<string, number>()
  const stack: string[] = []
  const on = new Set<string>()
  const comps: string[][] = []
  const visit = (v: string) => {
    idx.set(v, index)
    low.set(v, index)
    index++
    stack.push(v)
    on.add(v)
    for (const w of out.get(v) ?? []) {
      if (!idx.has(w)) {
        visit(w)
        low.set(v, Math.min(low.get(v)!, low.get(w)!))
      } else if (on.has(w)) {
        low.set(v, Math.min(low.get(v)!, idx.get(w)!))
      }
    }
    if (low.get(v) === idx.get(v)) {
      const comp: string[] = []
      let w: string
      do {
        w = stack.pop()!
        on.delete(w)
        comp.push(w)
      } while (w !== v)
      comps.push(comp)
    }
  }
  for (const id of ids) if (!idx.has(id)) visit(id)
  return comps
}

export interface AssessInput {
  reviewedLinks?: Link[]
  caseFile: CaseFile
  items: Item[]
  excluded: Set<string>
  analystConfidence: Record<string, Level>
}

export function assess({ caseFile, items, excluded, analystConfidence, reviewedLinks = [] }: AssessInput): Assessment {
  const recorded = extractReferences(items)
  const connections = [...recorded, ...reviewedLinks.filter(r => !recorded.some(l => l.from === r.from && l.to === r.to))]
  const byId = new Map(items.map((i) => [i.id, i]))
  const matches = new Map(items.map((i) => [i.id, matchClaims(i, caseFile.claims)]))
  const stance = (item: Item, claim: ClaimDef) =>
    reviewedStance(item, claim, matches.get(item.id)?.find(m => m.claimId === claim.id))

  const findings = caseFile.claims.map((claim): Finding => {
    const all = items.filter((i) => stance(i, claim) === 'for').sort(byTime)
    const allAgainst = items.filter((i) => stance(i, claim) === 'against').sort(byTime)
    const ids = all.map((i) => i.id)
    const inClaim = new Set(ids)
    const included = (id: string) => !excluded.has(id)

    // A claim can only be passed on by an item that carries it.
    const refs = connections.filter((l) => inClaim.has(l.from) && inClaim.has(l.to))
    const out = new Map<string, string[]>()
    for (const l of refs) {
      // A first-hand observation can cite the report it independently checked.
      // Keep the link for inspection without treating the observation as a copy.
      const source = byId.get(l.from)!
      const review = source.review?.[claim.id]
      if (isFirstHand(source) && (review === 'direct' || review === 'denial')) continue
      out.set(l.from, [...(out.get(l.from) ?? []), l.to])
    }

    const comps = components(ids, out)
    const compOf = new Map<string, number>()
    comps.forEach((c, n) => c.forEach((id) => compOf.set(id, n)))
    const rep = comps.map((c) => c.map((id) => byId.get(id)!).sort(byTime)[0].id)
    const compOut = comps.map((c, n) => {
      const s = new Set<number>()
      for (const id of c) for (const to of out.get(id) ?? []) if (compOf.get(to) !== n) s.add(compOf.get(to)!)
      return s
    })
    const isRoot = (n: number) => compOut[n].size === 0

    // Every root an item reaches by explicit reference.
    const rootsMemo = new Map<number, Set<number>>()
    const rootsOfComp = (n: number): Set<number> => {
      const hit = rootsMemo.get(n)
      if (hit) return hit
      const s = new Set<number>()
      rootsMemo.set(n, s)
      if (isRoot(n)) s.add(n)
      else for (const m of compOut[n]) for (const r of rootsOfComp(m)) s.add(r)
      return s
    }
    const rootsOf = (id: string) => rootsOfComp(compOf.get(id)!)

    const dependents = (n: number) => ids.filter((id) => id !== rep[n] && rootsOf(id).has(n))

    // Possible links: a root that shares wording with an earlier mention and gives no reference.
    const possible: Link[] = []
    const roles: Record<string, Role> = {}
    const origins: Origin[] = []
    comps.forEach((_, n) => {
      if (!isRoot(n)) return
      const self = byId.get(rep[n])!
      const mine = wording(self)
      let best: { to: Item; run: string[] } | undefined
      for (const cand of all) {
        if (byTime(cand, self) >= 0 || compOf.get(cand.id) === n) continue
        const run = longestSharedRun(mine, wording(cand))
        if (run.length >= MIN_SHARED_WORDS && (!best || run.length > best.run.length)) best = { to: cand, run }
      }
      if (best) {
        const quote = best.run.join(' ')
        possible.push({
          id: `${self.id}~${best.to.id}`,
          from: self.id,
          to: best.to.id,
          kind: 'possible',
          relation: 'possible link to',
          quote,
          matches: [],
          reason: `${self.id} and ${best.to.id} both use "${quote}". Since ${self.id} gives no reference, we cannot tell whether the two reports used the same source.`,
        })
      }
      const copies = dependents(n)
      const firstHand = isFirstHand(self)
      if (copies.length === 0 && !firstHand && best) {
        roles[self.id] = 'unresolved'
        return
      }
      roles[self.id] = 'origin'
      origins.push({ id: self.id, copies: copies.filter(included), firstHand, counted: included(self.id) })
    })
    for (const id of ids) roles[id] ??= 'copy'
    for (const a of allAgainst) roles[a.id] = 'against'
    origins.sort((a, b) => byTime(byId.get(a.id)!, byId.get(b.id)!))

    const countedIds = new Set(origins.filter((o) => o.counted).map((o) => o.id))
    const mentions = ids.filter(included)
    const unresolved = possible.filter((l) => included(l.from))
    const dependOnExcluded = mentions.filter((id) => roles[id] === 'copy' && ![...rootsOf(id)].some((r) => countedIds.has(rep[r])))
    const against = allAgainst.map((i) => i.id).filter(included)

    // Gaps: standing gaps from the case, then gaps found in the trace.
    const counted = origins.filter((o) => o.counted)
    const firstHand = counted.filter((o) => o.firstHand)
    const gaps: Gap[] = []
    const matching = (pattern: string, pool: Item[]) => pool.filter((i) => included(i.id) && new RegExp(pattern, 'i').test(i.text)).map((i) => i.id)
    for (const g of claim.gaps) {
      if (g.closedWhenFirstHand) {
        if (firstHand.length === 0) gaps.push({ id: g.id, text: g.text, ids: [], open: true })
      } else if (g.closedBy) {
        // Observing receipt does not establish who authorised the message.
        const closers = matching(g.closedBy, all.filter(i =>
          isFirstHand(i) && (i.review === undefined || i.review[claim.id] === 'denial')))
        gaps.push(closers.length ? { id: g.id, text: g.closedText ?? '', ids: closers, open: false } : { id: g.id, text: g.text, ids: [], open: true })
      } else if (g.cite) {
        const cited = matching(g.cite, [...all, ...allAgainst])
        if (cited.length) gaps.push({ id: g.id, text: g.text, ids: cited, open: true })
      } else {
        gaps.push({ id: g.id, text: g.text, ids: [], open: true })
      }
    }
    for (const o of counted) if (!o.firstHand) gaps.push({ text: '[earlier source not established]', ids: [o.id], open: true })
    if (unresolved.length) gaps.push({ text: `[${plural(unresolved.length, 'possible link')} unresolved]`, ids: unresolved.map((l) => l.from), open: true })

    // Machine suggestion for confidence, with its reasons. The reasons name
    // evidence, not volumes, so more copies of the same report change nothing here.
    const reasons: string[] = []
    let level: Level
    if (counted.length === 0) {
      level = 'low'
      reasons.push('No traced origin remains in the assessment.')
      if (dependOnExcluded.length) reasons.push('The remaining mentions depend on an excluded source.')
    } else if (firstHand.length === 0) {
      level = 'low'
      reasons.push(`We traced the reports to ${plural(counted.length, 'origin')} (${list(counted.map((o) => o.id))}).`)
      reasons.push('No first-hand record supports the claim.')
    } else if (firstHand.length === 1) {
      level = 'moderate'
      reasons.push(`Only one first-hand record supports the claim (${firstHand[0].id}).`)
    } else {
      level = 'high'
      reasons.push(`${firstHand.length} first-hand records support the claim (${list(firstHand.map((o) => o.id))}).`)
    }
    const cap = (why: string) => {
      if (level === 'high') level = 'moderate'
      reasons.push(why)
    }
    if (against.length) cap(`${list(against)} ${against.length === 1 ? 'does' : 'do'} not support the claim.`)
    for (const g of gaps) if (g.open && g.id) cap(`${g.text} is still open.`)
    if (unresolved.length) reasons.push(`${plural(unresolved.length, 'possible link')} unresolved.`)
    const suggested: Confidence = { level, by: 'machine', reasons }
    const set = analystConfidence[claim.id]
    const confidence: Confidence = set ? { level: set, by: 'analyst', reasons } : suggested

    return {
      claimId: claim.id,
      short: claim.short,
      claim: claim.claim,
      mentions,
      origins,
      tracedOrigins: counted.length,
      firstHand: firstHand.map((o) => o.id),
      unresolved,
      unresolvedLinks: unresolved.length,
      dependOnExcluded,
      against,
      links: [...refs, ...possible],
      roles,
      excluded: [...ids, ...allAgainst.map((i) => i.id)].filter((id) => !included(id)),
      suggested,
      confidence,
      gaps,
    }
  })

  // The recommended action follows the eligible evidence, not the confidence level.
  const holds = (r: (typeof caseFile.decision)[number]) => {
    if (!r.claim) return true
    const f = findings.find((x) => x.claimId === r.claim)
    if (!f) return false
    if (r.requires === 'gap-closed') return f.gaps.some((g) => g.id === r.gap && !g.open)
    return f.firstHand.length > 0
  }
  const rule = caseFile.decision.find(holds) ?? caseFile.decision[caseFile.decision.length - 1]

  return { findings, judgement: rule.judgement, nextAction: rule.nextAction }
}
