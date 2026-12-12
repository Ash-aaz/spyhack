import type { Assessment, CaseFile, Item } from './types'
import { list, plural } from './assess'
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

  const judgements = a.findings.map((f) => {
    const counted = f.origins.filter((o) => o.counted).map((o) => o.id)
    return f.confidence.level === 'low'
      ? `${stop(claim(f.claimId).judgementUnverified)}${cite(f.against)}.`
      : `${stop(claim(f.claimId).judgementSupported)}${cite(counted)}.`
  })

  const evidenceFor = a.findings.map((f) => {
    const parts = [`${f.short}: ${plural(f.mentions.length, 'mention')}, ${plural(f.tracedOrigins, 'traced origin')}, ${plural(f.unresolvedLinks, 'unresolved link')}.`]
    for (const o of f.origins) {
      const src = byId.get(o.id)!.source
      if (o.counted) {
        parts.push(`${o.id} (${src.name}, ${src.reliability}, ${RELIABILITY_WORDS[src.reliability]})${o.copies.length ? ` with ${plural(o.copies.length, 'copy').replace('copys', 'copies')}` : ''}.`)
      } else {
        parts.push(`${o.id} is excluded from the assessment${o.copies.length ? `; ${plural(o.copies.length, 'mention')} depend on it` : ''}.`)
      }
    }
    if (f.tracedOrigins === 0 && f.mentions.length) parts.push('No traced origin remains in the assessment.')
    else if (f.mentions.length > f.tracedOrigins + f.unresolvedLinks) parts.push('Repetition shows reach, not corroboration.')
    for (const l of f.unresolved) parts.push(`${l.from} gives no reference; possible link to ${l.to} unresolved.`)
    for (const g of f.gaps) if (!g.open) parts.push(`${stop(g.text)}${cite(g.ids)}.`)
    return parts.join(' ')
  })

  const evidenceAgainst = a.findings.map((f) =>
    f.against.length ? `${f.short}: ${list(f.against)} ${f.against.length === 1 ? 'does' : 'do'} not support the claim.` : `${f.short}: [no conflicting record found]`,
  )

  const confidence = a.findings.map(
    (f) => `${f.short}: ${f.confidence.level} (${f.confidence.by === 'analyst' ? 'set by the analyst' : 'suggested by the machine, not yet set by the analyst'}). ${f.confidence.reasons.join(' ')}`,
  )

  const gaps = a.findings.map((f) => {
    const open = f.gaps.filter((g) => g.open)
    return `${f.short}: ${open.length ? open.map((g) => `${g.text}${cite(g.ids)}`).join(' ') : '[no open gap recorded]'}`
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
