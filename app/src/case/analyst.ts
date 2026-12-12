import { manualItem } from './index'
import { isFirstHand, plural } from '../engine/assess'
import type { Finding, Item } from '../engine/types'
import type { View } from '../state/log'

export type Citation = { id: string; quote: string }
export type Reply = { answer: string; citations: Citation[]; local?: string }
export type Turn = { question: string; reply: Reply }
export type Desk = { view: View; claimId: string; selected?: string; log: string[] }

// A newly typed note can have no matching claim yet. It still needs review.
function status(view: View, item: Item) {
  if (view.derived.excluded.has(item.id)) return 'excluded'
  if (isFirstHand(item) && item.review !== undefined &&
      !Object.values(item.review).some(v => v && v !== 'unverified')) return 'unverified'
  return 'available'
}

const ids = (s: string) => s.match(/\bE-\d{3,6}\b/gi)?.map(id => id.toUpperCase()) ?? []
const summary = (f: Finding) => [
  f.short, plural(f.mentions.length, 'mention'), plural(f.tracedOrigins, 'traced origin'),
  plural(f.unresolvedLinks, 'unresolved link'),
].join(' / ')

export function analystRequest(desk: Desk, question: string, history: Turn[]) {
  const { view, claimId, selected } = desk
  const { assessment, derived } = view
  const records = derived.items.filter(item => status(view, item) === 'available')
    .map(({ id, text, source }) => ({ id, text, source: source.name }))
  const findings = assessment.findings.map(f => [
    summary(f), f.claim,
    'Origin IDs ' + f.origins.filter(o => o.counted).map(o => o.id).join(', '),
    'First-hand ' + f.firstHand.join(', '),
    'Against ' + f.against.join(', '),
    'Unresolved ' + f.unresolved.map(l => l.from).join(', '),
    'Confidence ' + f.confidence.level + ' (' + f.confidence.by + ')',
    'Open gaps ' + f.gaps.filter(g => g.open).map(g => g.text).join(' '),
  ].join('\n')).join('\n\n')
  return {
    task: 'analyst', question, records,
    history: history.filter(turn => !turn.reply.local).slice(-3).flatMap(turn => [
      { role: 'user', text: turn.question }, { role: 'assistant', text: turn.reply.answer },
    ]),
    context: {
      question: derived.file.question,
      selectedClaim: assessment.findings.find(f => f.claimId === claimId)?.short,
      selectedId: records.some(r => r.id === selected) ? selected : undefined,
      findings: findings.slice(0, 6000),
      // Use the rule-based assessment only. Private edits and unfiled drafts stay here.
      advice: [assessment.nextAction, ...view.draft.filter(p => p.key !== 'action').map(p => p.text)].join('\n').slice(0, 4000),
      log: desk.log.slice(-6).map(s => s.slice(0, 500)),
    },
  }
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object'

/** Before showing a model answer, check every ID and quotation against this exact case. */
export function readReply(body: unknown, records: { id: string; text: string }[]): Reply | undefined {
  if (!object(body) || body.ok !== true || body.task !== 'analyst' || !object(body.result)) return
  const { answer, citations } = body.result
  if (typeof answer !== 'string' || !answer.trim() || answer.length > 1200 ||
      !Array.isArray(citations) || !citations.length || citations.length > 4) return
  const checked: Citation[] = []
  for (const c of citations) {
    if (!object(c) || typeof c.id !== 'string' || typeof c.quote !== 'string' || c.quote.trim().length < 3 || c.quote.length > 240 ||
        checked.some(x => x.id === c.id) || !records.find(r => r.id === c.id)?.text.includes(c.quote)) return
    checked.push({ id: c.id, quote: c.quote })
  }
  if (ids(answer).some(id => !checked.some(c => c.id === id))) return
  return { answer: answer.trim(), citations: checked }
}

function target(desk: Desk, question: string) {
  const requested = ids(question)
  const unavailable = requested.find(id => !desk.view.derived.items.some(item => item.id === id && status(desk.view, item) === 'available'))
  return unavailable ?? requested[0] ?? (/\b(this|selected|current) (record|report|item|source|article|email)\b/i.test(question) ? desk.selected : undefined)
}

/** A deterministic extract never impersonates a generated answer or uses stale model text. */
export function localReply(desk: Desk, question: string, local: string): Reply {
  const { view, claimId } = desk
  const { assessment, derived } = view
  const item = (id: string) => derived.items.find(i => i.id === id)
  const excerpt = (i: Item) => ({ id: i.id, quote: i.text.trim().slice(0, 200) })
  const id = target(desk, question)
  if (id) {
    const record = item(id)
    if (!record) return { local, answer: 'This case contains no record ' + id + '.', citations: [] }
    const state = status(view, record)
    if (state !== 'available') return {
      local, answer: state === 'excluded' ? id + ' is excluded. Restore it before using it as evidence.'
        : id + ' is unverified. Check its source and review the relevant claims in Item.', citations: [],
    }
    const findings = assessment.findings.filter(f => f.mentions.includes(id) || f.against.includes(id))
    return { local, answer: [record.source.name, ...findings.map(summary)].join('\n'), citations: [excerpt(record)] }
  }
  const f = assessment.findings.find(x => x.claimId === claimId) ?? assessment.findings[0]
  const evidence = [f, ...assessment.findings.filter(x => x !== f)].flatMap(x => [
    ...x.origins.filter(o => o.counted).map(o => o.id), ...x.against,
  ])
  const citations = [...new Set(evidence)].map(item)
    .filter((i): i is Item => !!i && status(view, i) === 'available').slice(0, 4).map(excerpt)
  const judgement = view.draft.find(p => p.key === 'judgement')?.text ?? assessment.judgement
  const gaps = f.gaps.filter(g => g.open).map(g => g.text).join(' ')
  const answer = /\b(gaps?|missing|unknown|uncertain)\b/i.test(question) && gaps
    ? [summary(f), gaps, assessment.nextAction]
    : /\b(next|should|action)\b/i.test(question)
      ? [assessment.nextAction, summary(f)]
      : [judgement, summary(f), assessment.nextAction]
  return { local, answer: [...new Set(answer)].join('\n\n'), citations }
}

export async function askAnalyst(desk: Desk, question: string, turns: Turn[], signal: AbortSignal, send: typeof fetch = fetch): Promise<Reply> {
  const data = analystRequest(desk, question, turns)
  const local = (reason: string) => localReply(desk, question, reason)
  const id = target(desk, question)
  if (id && !data.records.some(r => r.id === id)) return local('Record unavailable for review')
  if (!data.records.length) return local('No eligible records')
  if (data.records.length > 100 || data.records.some(r => r.text.length > 8000 || r.source.length > 200) ||
      data.records.reduce((n, r) => n + r.text.length, 0) > 200000) return local('Case exceeds the Gemini limit')
  try {
    const response = await send('/api/model/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit',
      body: JSON.stringify(data), signal,
    })
    if (response.ok) {
      const reply = readReply(await response.json(), data.records)
      return reply ?? local('Gemini returned no usable citations')
    }
  } catch {
    // Static previews, timed-out calls and missing credentials all leave local rules usable.
  }
  return local('Gemini unavailable')
}

export function createNote(view: View, text: string, source: string, issued: string[], now: Date) {
  if (!text.trim() || !source.trim() || text.length > 1200 || source.length > 100) throw new Error('Check the text and source.')
  return manualItem(view.derived.file, {
    type: 'internal', text, source: { name: source.trim(), reliability: 'unknown' }, review: {},
  }, view.derived.items, now, issued)
}
