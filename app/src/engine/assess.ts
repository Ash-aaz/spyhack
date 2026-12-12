import { evidenceForClaim, isFirstHand, matchClaims } from './claimEvidence'
import { extractReferences } from './references'
import { traceOrigins } from './traceOrigins'
import type {
  Assessment, CaseFile, ClaimDef, ClaimMatch, Confidence, DecisionRule, Finding, Gap, Item, Level, Link,
} from './types'

export { isFirstHand, matchClaims, mentionsDenial } from './claimEvidence'
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
export const list = (ids: string[]) => ids.join(', ')

export interface AssessInput {
  reviewedLinks?: Link[]
  caseFile: CaseFile
  items: Item[]
  excluded: Set<string>
  analystConfidence: Record<string, Level>
}

type ClaimTrace = ReturnType<typeof traceOrigins>

export function assess(input: AssessInput): Assessment {
  const { caseFile, items, reviewedLinks = [] } = input
  const recorded = extractReferences(items)
  const additional = reviewedLinks.filter(review =>
    !recorded.some(link => link.from === review.from && link.to === review.to))
  const connections = [...recorded, ...additional]
  const matchesByItem = new Map(items.map(item => [item.id, matchClaims(item, caseFile.claims)]))

  const findings = caseFile.claims.map(claim => assessClaim(claim, input, connections, matchesByItem))
  const rule = caseFile.decision.find(rule => ruleApplies(rule, findings)) ?? caseFile.decision.at(-1)!
  return { findings, judgement: rule.judgement, nextAction: rule.nextAction }
}

/** The recommended action follows eligible evidence, independent of any confidence override. */
function ruleApplies(rule: DecisionRule, findings: Finding[]) {
  if (!rule.claim) return true
  const finding = findings.find(candidate => candidate.claimId === rule.claim)
  if (!finding) return false
  if (rule.requires === 'gap-closed') {
    return finding.gaps.some(gap => gap.id === rule.gap && !gap.open)
  }
  return finding.firstHand.length > 0
}

function assessClaim(
  claim: ClaimDef,
  input: AssessInput,
  connections: Link[],
  matchesByItem: Map<string, ClaimMatch[]>,
): Finding {
  const { items, excluded, analystConfidence } = input
  const { supporting, opposing } = evidenceForClaim(claim, items, matchesByItem)
  const trace = traceOrigins(claim.id, supporting, connections, excluded)
  for (const item of opposing) trace.roles[item.id] = 'against'

  const included = (item: Item) => !excluded.has(item.id)
  const includedOpposing = opposing.filter(included)
  const against = includedOpposing.map(item => item.id)
  const gaps = assessGaps(claim, supporting.filter(included), includedOpposing, trace)
  const suggested = suggestConfidence(trace, against, gaps)
  const override = analystConfidence[claim.id]

  return {
    claimId: claim.id,
    short: claim.short,
    claim: claim.claim,
    mentions: trace.mentions,
    origins: trace.origins,
    tracedOrigins: trace.counted.length,
    firstHand: trace.firstHand,
    unresolved: trace.unresolved,
    unresolvedLinks: trace.unresolved.length,
    dependOnExcluded: trace.dependOnExcluded,
    against,
    links: trace.links,
    roles: trace.roles,
    excluded: [...supporting, ...opposing].map(item => item.id).filter(id => excluded.has(id)),
    suggested,
    confidence: override ? { level: override, by: 'analyst', reasons: suggested.reasons } : suggested,
    gaps,
  }
}

function matchingIds(pattern: string, items: Item[]) {
  if (items.length === 0) return []
  const expression = new RegExp(pattern, 'i')
  return items.filter(item => expression.test(item.text)).map(item => item.id)
}

/** Apply the case's gap rules to included evidence, then add gaps from tracing its sources. */
function assessGaps(claim: ClaimDef, supporting: Item[], opposing: Item[], trace: ClaimTrace): Gap[] {
  const gaps: Gap[] = []
  for (const { id, text, closedWhenFirstHand, closedBy, closedText, cite } of claim.gaps) {
    if (closedWhenFirstHand) {
      if (trace.firstHand.length === 0) gaps.push({ id, text, ids: [], open: true })
    } else if (closedBy) {
      // Observing receipt does not establish who authorised the message.
      const eligible = supporting.filter(item =>
        isFirstHand(item) && (item.review === undefined || item.review[claim.id] === 'denial'))
      const ids = matchingIds(closedBy, eligible)
      const open = ids.length === 0
      gaps.push({ id, text: open ? text : closedText ?? '', ids, open })
    } else if (cite) {
      const ids = matchingIds(cite, [...supporting, ...opposing])
      if (ids.length) gaps.push({ id, text, ids, open: true })
    } else {
      gaps.push({ id, text, ids: [], open: true })
    }
  }

  for (const origin of trace.counted) {
    if (!origin.firstHand) gaps.push({ text: '[earlier source not established]', ids: [origin.id], open: true })
  }
  if (trace.unresolved.length) {
    const text = `[${plural(trace.unresolved.length, 'possible link')} unresolved]`
    gaps.push({ text, ids: trace.unresolved.map(link => link.from), open: true })
  }
  return gaps
}

/** Copies add mentions, but only independent first-hand origins can raise confidence. */
function suggestConfidence(trace: ClaimTrace, against: string[], gaps: Gap[]): Confidence {
  const { counted, firstHand, dependOnExcluded, unresolved } = trace
  const reasons: string[] = []
  let level: Level
  if (counted.length === 0) {
    level = 'low'
    reasons.push('No traced origin remains in the assessment.')
    if (dependOnExcluded.length) reasons.push('The remaining mentions depend on an excluded source.')
  } else if (firstHand.length === 0) {
    level = 'low'
    reasons.push(`We traced the reports to ${plural(counted.length, 'origin')} (${list(counted.map(origin => origin.id))}).`)
    reasons.push('No first-hand record supports the claim.')
  } else if (firstHand.length === 1) {
    level = 'moderate'
    reasons.push(`Only one first-hand record supports the claim (${firstHand[0]}).`)
  } else {
    level = 'high'
    reasons.push(`${firstHand.length} first-hand records support the claim (${list(firstHand)}).`)
  }

  // Counterevidence and named open gaps cap confidence. Similar wording alone does not.
  const openGaps = gaps.filter(gap => gap.open && gap.id)
  if (level === 'high' && (against.length || openGaps.length)) level = 'moderate'
  if (against.length) reasons.push(`${list(against)} ${against.length === 1 ? 'does' : 'do'} not support the claim.`)
  for (const gap of openGaps) reasons.push(`${gap.text} is still open.`)
  if (unresolved.length) reasons.push(`${plural(unresolved.length, 'possible link')} unresolved.`)
  return { level, by: 'machine', reasons }
}
