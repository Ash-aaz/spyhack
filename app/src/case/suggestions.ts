import type { Item, Link } from '../engine/types'
import { extractReferences } from '../engine/references'

export type Mention = { id: string; quote: string; stance: 'for' | 'against' }
export type ClaimSuggestion = { name: string; claim: string; words: string[]; records: Mention[] }
export type LinkSuggestion = { from: string; to: string; quote_from: string; quote_to: string; reason: string }
export interface Suggestions {
  claims: ClaimSuggestion[]
  links: LinkSuggestion[]
  notice?: string
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const short = (v: unknown, max: number) => typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : ''
const array = (v: unknown): unknown[] => Array.isArray(v) ? v : []
const quoted = (item: Item | undefined, q: string) => q.length >= 3 && item?.text.includes(q)

export function validLink(value: unknown, items: Item[]): LinkSuggestion | undefined {
  if (!object(value)) return
  const from = short(value.from, 10), to = short(value.to, 10)
  const left = short(value.quote_from, 2000), right = short(value.quote_to, 2000)
  if (from === to || !quoted(items.find(i => i.id === from), left) || !quoted(items.find(i => i.id === to), right)) return
  return { from, to, quote_from: left, quote_to: right, reason: short(value.reason, 300) }
}

// Check exact, case-sensitive quotations a second time at the desk. Claims without a
// surviving citation and links that quote just one endpoint never reach the reviewer.
export function validateSuggestions(raw: unknown, items: Item[]): Suggestions {
  const claims: ClaimSuggestion[] = []
  const links: LinkSuggestion[] = []
  if (!object(raw)) return { claims, links }
  const byId = new Map(items.map(item => [item.id, item]))
  for (const c of array(raw.claims).slice(0, 5)) {
    if (!object(c)) continue
    const name = short(c.name, 80).slice(0, 72).trim()
    if (!name || claims.some(a => a.name.toLowerCase() === name.toLowerCase())) continue
    const records: Mention[] = []
    for (const entry of array(c.records).slice(0, 80)) {
      if (!object(entry)) continue
      const id = short(entry.id, 10), quote = short(entry.quote, 2000)
      if (!quoted(byId.get(id), quote) || records.some(r => r.id === id)) continue
      records.push({ id, quote, stance: entry.stance === 'against' ? 'against' : 'for' })
    }
    if (!records.length) continue
    const terms = array(c.words).slice(0, 6).map(w => short(w, 60)).filter(word => word.length >= 2
      && records.some(r => byId.get(r.id)!.text.toLowerCase().includes(word.toLowerCase())))
    // Include a literal label for quoted records not covered by the suggested search terms.
    for (const r of records) {
      if (terms.length === 8) break
      if (!terms.some(w => byId.get(r.id)!.text.toLowerCase().includes(w.toLowerCase()))) terms.push(r.quote.slice(0, 80).trim())
    }
    claims.push({ name, claim: short(c.claim, 300), records, words: [...new Set(terms)] })
  }
  const pair = (a: string, b: string) => [a, b].sort().join('/')
  const seen = new Set(extractReferences(items).map(l => pair(l.from, l.to)))
  for (const entry of array(raw.links).slice(0, 40)) {
    const link = validLink(entry, items)
    if (!link || seen.has(pair(link.from, link.to))) continue
    links.push(link)
    seen.add(pair(link.from, link.to))
  }
  return { claims, links }
}

export const linkKey = (link: LinkSuggestion) => 'link/' + link.from + '/' + link.to
export const claimKey = (claim: ClaimSuggestion) => 'claim/' + claim.name
export const asReviewedLink = (link: LinkSuggestion): Link => ({
  id: linkKey(link), from: link.from, to: link.to, kind: 'analyst',
  relation: 'assessed as repeating', quote: link.quote_from, matches: [],
  reason: 'Analyst accepted a Gemini suggestion. ' + link.to + ' says “' + link.quote_to + '”. This connection is an analyst judgement.',
})

export async function requestSuggestions(items: Item[], send: typeof fetch = fetch): Promise<Suggestions> {
  const records = items.map(({ id, source, text }) => ({ id, text, source: source.name }))
  const request = async (task: 'claims' | 'links') => {
    const response = await send('/api/model/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit',
      body: JSON.stringify({ task, records }), signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error('Model unavailable')
    const body: unknown = await response.json()
    if (!object(body) || body.ok !== true || body.task !== task || !object(body.result) || !Array.isArray(body.result[task])) {
      throw new Error('Unexpected reply')
    }
    return body.result[task]
  }
  const [claims, links] = await Promise.allSettled([request('claims'), items.length > 1 ? request('links') : Promise.resolve([])])
  const suggestions = validateSuggestions({
    claims: claims.status === 'fulfilled' ? claims.value : [],
    links: links.status === 'fulfilled' ? links.value : [],
  }, items)
  const empty = !suggestions.claims.length && !suggestions.links.length
  if (claims.status === 'rejected' || links.status === 'rejected') {
    suggestions.notice = empty ? 'Gemini was unavailable. The trace uses the local rules.' : 'Some suggestions were unavailable. The local rules still apply.'
  } else if (empty) suggestions.notice = 'No new suggestions with exact quotes. The trace uses the local rules.'
  return suggestions
}
