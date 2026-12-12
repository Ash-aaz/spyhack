import type { Assessment, CaseFile, Item } from './types'
import { list } from './assess'
import { RELIABILITY_WORDS } from './dtg'

export interface Paragraph {
  key: string
  heading: string
  text: string
}

/**
 * Template brief. Every sentence is assembled from the findings, so each
 * judgement carries the evidence IDs it rests on. No model is involved.
 */
export function draftBrief(caseFile: CaseFile, items: Item[], a: Assessment): Paragraph[] {
  const byId = new Map(items.map((i) => [i.id, i]))
  const cite = (ids: string[]) => (ids.length ? ` (${list(ids)})` : '')
  const claim = (id: string) => caseFile.claims.find((c) => c.id === id)!
  const stop = (s: string) => s.replace(/\.$/, '')

  const describe = (id: string) => {
    const src = byId.get(id)!.source
    if (src.reliability === 'unknown') return `${id} (${src.name}, reliability [unknown])`
    return `${id} (${src.name}, ${src.reliability}, ${RELIABILITY_WORDS[src.reliability]})`
  }

  // What the record establishes. This follows the eligible evidence, not the confidence level.
  const judgements = a.findings.map((f) =>
    f.firstHand.length ? `${stop(claim(f.claimId).judgementSupported)}${cite(f.firstHand)}.` : `${stop(claim(f.claimId).judgementUnverified)}${cite(f.against)}.`,
  )

  // Names origins and unresolved items, never volumes: more copies of one report leave this text unchanged.
  const evidenceFor = a.findings.map((f) => {
    const parts: string[] = []
    const reported = f.origins.filter((o) => o.counted && !o.firstHand)
    const firstHand = f.origins.filter((o) => o.counted && o.firstHand)
    if (reported.length) parts.push(`We traced the reports to ${reported.map((o) => describe(o.id)).join(', ')}.`)
    const copied = reported.filter(o => o.copies.length).map(o => o.id)
    const analystLinks = f.links.filter(l => l.kind === 'analyst' && f.mentions.includes(l.from) && f.mentions.includes(l.to))
    if (copied.length && !analystLinks.length) parts.push(`We counted ${list(copied)} once because the copies refer back to ${copied.length === 1 ? 'that report' : 'those reports'}.`)
    for (const l of analystLinks) parts.push(`The analyst accepted a Gemini suggestion that ${l.from} repeats ${l.to}. This connection is a judgement.`)
    if (firstHand.length) parts.push(`We have first-hand evidence from ${firstHand.map((o) => describe(o.id)).join(', ')}.`)
    for (const o of f.origins) if (!o.counted) parts.push(`${o.id} is excluded from the assessment${o.copies.length ? ', so we cannot count reports that depend on it as separate sources' : ''}.`)
    if (f.tracedOrigins === 0) parts.push('No traced origin remains in the assessment.')
    for (const l of f.unresolved) parts.push(`${l.from} gives no reference, so we cannot confirm its link to ${l.to}.`)
    for (const g of f.gaps) if (!g.open) parts.push(`${stop(g.text)}${cite(g.ids)}.`)
    return `${f.short} / ${parts.join(' ')}`
  })

  const evidenceAgainst = a.findings.map((f) =>
    f.against.length ? `${f.short} / ${list(f.against)} ${f.against.length === 1 ? 'does' : 'do'} not support the claim.` : `${f.short} / [no conflicting record found]`,
  )

  const confidence = a.findings.map(
    (f) => `${f.short} / ${f.confidence.level} (${f.confidence.by === 'analyst' ? 'set by the analyst' : 'machine suggestion awaiting analyst review'}). ${f.confidence.reasons.join(' ')}`,
  )

  const gaps = a.findings.map((f) => {
    const open = f.gaps.filter((g) => g.open)
    return `${f.short} / ${open.length ? open.map((g) => `${g.text}${cite(g.ids)}`).join(' ') : '[no open gap recorded]'}`
  })

  return [
    { key: 'judgement', heading: 'Key judgement', text: [a.judgement, ...judgements].join(' ') },
    { key: 'for', heading: 'Evidence for', text: evidenceFor.join('\n') },
    { key: 'against', heading: 'Evidence against', text: evidenceAgainst.join('\n') },
    { key: 'confidence', heading: 'Confidence and reasons', text: confidence.join('\n') },
    { key: 'gaps', heading: 'Gaps', text: gaps.join('\n') },
    { key: 'action', heading: 'Next action', text: a.nextAction },
  ]
}
