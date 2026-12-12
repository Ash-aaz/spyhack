import type { ClaimDef, ClaimMatch, Item } from './types'

export const byTime = (a: Item, b: Item) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id)

export const isFirstHand = (item: Pick<Item, 'type' | 'firstHand'>) =>
  item.firstHand ?? (item.type === 'internal' || item.type === 'statement')

function firstMatch(text: string, patterns: string[]) {
  for (const pattern of patterns) {
    const match = new RegExp(pattern, 'i').exec(text)
    if (match) return match[0]
  }
}

/** Check counterevidence first because a denial can also contain the claim's wording. */
export function matchClaims(item: Pick<Item, 'text'>, claims: ClaimDef[]): ClaimMatch[] {
  const matches: ClaimMatch[] = []
  for (const claim of claims) {
    const against = firstMatch(item.text, claim.againstPatterns)
    if (against) {
      matches.push({ claimId: claim.id, stance: 'against', matched: against })
      continue
    }
    const support = firstMatch(item.text, claim.supportPatterns)
    if (support) matches.push({ claimId: claim.id, stance: 'for', matched: support })
  }
  return matches
}

export function mentionsDenial(claim: ClaimDef, text: string) {
  return claim.gaps.some(gap =>
    gap.id === 'authorisation' && gap.closedBy && new RegExp(gap.closedBy, 'i').test(text))
}

/** A review map means the analyst must verify each matched claim on this first-hand record. */
function reviewedStance(item: Item, claim: ClaimDef, match?: ClaimMatch) {
  if (!match || item.review === undefined || !isFirstHand(item)) return match?.stance
  switch (item.review[claim.id]) {
    case 'against': return 'against'
    case 'direct': return 'for'
    case 'denial': return mentionsDenial(claim, item.text) ? 'for' : undefined
    default: return undefined
  }
}

export function evidenceForClaim(claim: ClaimDef, items: Item[], matchesByItem: Map<string, ClaimMatch[]>) {
  const supporting: Item[] = []
  const opposing: Item[] = []
  for (const item of items) {
    const match = matchesByItem.get(item.id)?.find(candidate => candidate.claimId === claim.id)
    const stance = reviewedStance(item, claim, match)
    if (stance === 'for') supporting.push(item)
    if (stance === 'against') opposing.push(item)
  }
  return { supporting: supporting.sort(byTime), opposing: opposing.sort(byTime) }
}
