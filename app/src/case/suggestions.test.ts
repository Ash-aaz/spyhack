import { describe, it, expect, vi } from 'vitest'
import { parseCase } from './custom'
import { claimKey, linkKey, requestSuggestions, validateSuggestions } from './suggestions'
import { view, type Act, type Entry } from '../state/log'

const file = parseCase(JSON.stringify({
  question: 'Can the scouts take the train?',
  records: [{ text: 'The blue line closes until noon.', source: 'Transport Desk' },
    { text: 'Trains on the blue line stop for repairs.' }],
}))
const link = { from: 'E-002', to: 'E-001', quote_from: 'stop for repairs', quote_to: 'closes until noon', reason: 'Similar service update' }
const mention = { id: 'E-001', quote: 'blue line closes', stance: 'for' }
const claim = { name: 'Closure', claim: 'The blue line is closed.', words: ['blue line', 'invented'], records: [mention] }
const entry = (id: number, act: Act): Entry => ({ id, at: new Date(2026, 11, 12).toISOString(), initials: 'AJ', act })
const initial = view(file, [])
const accept = entry(1, { kind: 'model', key: linkKey(link), label: 'E-002 and E-001', accepted: true, link })

describe('Registry model suggestions', () => {
  it('never forwards URLs, question, approval, log or other fields', async () => {
    const send = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      expect(url).toBe('/api/model/')
      expect(init?.method).toBe('POST')
      const { task, records } = JSON.parse(String(init?.body))
      expect(records).toEqual(file.items.map(i => ({ source: i.source.name, text: i.text, id: i.id })))
      expect(Object.keys(JSON.parse(String(init?.body))).sort()).toEqual(['records', 'task'])
      return Response.json({ ok: true, task, result: task === 'claims' ? { claims: [claim] } : { links: [link] } })
    })
    const suggestions = await requestSuggestions(file.items, send)
    expect(send).toHaveBeenCalledTimes(2)
    expect(suggestions.links).toEqual([link])
    expect(suggestions.claims[0].words).toEqual(['blue line'])
    expect(claimKey(suggestions.claims[0])).toBe('claim/Closure')
    expect(view(file, []).signature).toEqual(initial.signature)
  })
  it('removes unquoted claims, invented references, partial matches, reversed duplicates and self-links', () => {
    const bad = { ...mention, quote: 'Blue LINE' }
    const result = validateSuggestions({
      claims: [null, { ...claim, records: [bad] }, { ...claim, records: [bad, mention, { ...mention, id: 'E-099' }] }],
      links: [{ ...link, quote_from: 'not stated anywhere' }, { ...link, quote_to: '   ' },
        { ...link, to: link.from, quote_to: link.quote_from }, link, { ...link, from: link.to, to: link.from, quote_to: link.quote_from, quote_from: link.quote_to }],
    }, file.items)
    expect(result.claims).toEqual([{ ...claim, words: ['blue line'], records: [mention] }])
    expect(result.links).toEqual([link])
  })
  it('discards a link already supported by the local written reference rule', () => {
    expect(validateSuggestions({ links: [link] }, [
      { ...file.items[0], url: 'https://train.example/notice' },
      { ...file.items[1], text: file.items[1].text + ' See https://train.example/notice' },
    ]).links).toEqual([])
  })
  it('only groups origins on explicit analyst acceptance and preserves the source of the judgement', () => {
    expect(initial.assessment.findings[0].tracedOrigins).toBe(2)
    const reviewed = view(file, [accept])
    expect(reviewed.assessment.findings[0].tracedOrigins).toBe(1)
    expect(reviewed.assessment.findings[0].links[0].kind).toBe('analyst')
    expect(reviewed.brief.find(p => p.key === 'for')?.text).toContain('analyst accepted a Gemini suggestion')
    const restored = view(file, [accept, entry(2, { kind: 'undo', target: 1 })])
    expect(restored.signature).toBe(initial.signature)
    expect(restored.derived.decisions.size).toBe(0)
    const denied = view(file, [entry(1, { kind: 'model', key: linkKey(link), label: 'E-002 and E-001', accepted: false, link })])
    expect(denied.signature).toBe(initial.signature)
    expect(denied.derived.decisions.get(linkKey(link))).toBe(false)
  })
  it('validates again when replaying a log from disk', () => {
    expect(view(file, [entry(1, { kind: 'model', key: linkKey(link), label: 'E-002', accepted: true,
      link: { ...link, quote_to: 'nonexistent evidence' } })]).signature).toBe(initial.signature)
  })
  it('handles a timeout, an invalid response and an unquoted result without an automatic decision', async () => {
    for (const send of [async () => { throw new Error('Timed out') }, async () => Response.json({ ok: false }),
      async () => Response.json({ ok: true, task: 'other', result: {} })]) {
      const result = await requestSuggestions(file.items, send)
      expect(result).toMatchObject({ claims: [], links: [] })
      expect(result.notice).toContain('local rules')
    }
    const partial = await requestSuggestions(file.items, async (_, init) => JSON.parse(String(init?.body)).task === 'links'
      ? Response.json({ task: 'links', ok: true, result: { links: [link] } }) : new Response('', { status: 503 }))
    expect(partial.links).toEqual([link])
    expect(partial.notice).toContain('Some suggestions')
  })
})
