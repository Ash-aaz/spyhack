import { describe, expect, it } from 'vitest'
import { callModel, fileProblem, type ExtractResult } from './model.ts'
import { PDF_DESCRIPTION, reportFromExtract, reportFromPdf } from './intake.ts'
import { analyseStory } from '../engine/analyse.ts'

const json = (body: unknown, status = 200) => async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('model endpoint', () => {
  it('PDF intake sends the file and files its own text as a report', async () => {
    let sent: { task?: string; media?: { mime_type: string; data: string } } = {}
    const fetchMock = async (_url: string, init?: RequestInit) => {
      sent = JSON.parse(String(init?.body))
      return new Response(JSON.stringify({ ok: true, model: 'none (pdf text layer)', result: { title: 'Car park notice', text: 'The car park will close on Monday.\n\nThe estates office said resurfacing takes a week, according to Sam Hale, head of estates.', description: '', notes: ['2 pages.'] } }), { status: 200 })
    }
    const reply = await callModel<ExtractResult>({ task: 'extract', media: { mime_type: 'application/pdf', data: 'JVBERi0=' } }, fetchMock)
    expect(sent.task).toBe('extract')
    expect(sent.media?.mime_type).toBe('application/pdf')
    expect(sent.media?.data.startsWith('data:')).toBe(false)
    if (!reply.ok) throw new Error('expected ok')
    const r = reportFromPdf(reply.result, reply.model, 'notice.pdf')
    expect(r.source).toBe('Car park notice')
    expect(r.origin).toBe('media')
    expect(r.extracted?.description).toBe(PDF_DESCRIPTION)
    expect(r.extracted?.thumb).toBeUndefined()
    expect(r.extracted?.notes).toEqual(['2 pages.'])
    expect(r.text.startsWith('The car park will close')).toBe(true)
    expect(reportFromPdf({ ...reply.result, title: '' }, reply.model, 'notice.pdf').source).toBe('notice.pdf')
    const story = analyseStory([{ ...r, id: 'R-001' }], new Set(), {})
    expect(story.counts.claims).toBeGreaterThan(0)
  })
  it('link intake files a report from extract', async () => {
    const reply = await callModel<ExtractResult>({ task: 'extract', url: 'https://news.example/a' }, json({ ok: true, task: 'extract', model: 'gemini-test', result: { text: 'The ferry will stop on Sunday, Dana Reeve said.', description: 'A news article.', title: 'Ferry stops', publisher: 'Harbour Courier', date: '2026-12-12', notes: [] } }))
    expect(reply.ok).toBe(true)
    if (!reply.ok) return
    const r = reportFromExtract(reply.result, reply.model, { url: 'https://news.example/a' })
    expect(r.source).toBe('Harbour Courier, 2026-12-12')
    expect(r.origin).toBe('link')
    expect(r.text.startsWith('Ferry stops\n')).toBe(true)
    const story = analyseStory([{ ...r, id: 'R-001' }], new Set(), {})
    expect(story.standing).toBe('Single named source')
  })
  it('image intake keeps the description and reads the text with the rules', async () => {
    const reply = await callModel<ExtractResult>({ task: 'extract', media: { mime_type: 'image/png', data: 'AAAA' } }, json({ ok: true, model: 'gemini-test', result: { text: 'The bridge is closing on Friday, sources say.', description: 'A screenshot of a social post.', notes: ['Text is partly cut off.'] } }))
    if (!reply.ok) throw new Error('expected ok')
    const r = reportFromExtract(reply.result, reply.model, { mime: 'image/png', caption: 'Posted on Tuesday' })
    expect(r.origin).toBe('media')
    expect(r.extracted?.description).toBe('A screenshot of a social post.')
    expect(r.extracted?.caption).toBe('Posted on Tuesday')
    expect(analyseStory([{ ...r, id: 'R-001' }], new Set(), {}).standing).toBe('Anonymous only')
  })
  it('an image with no text files an empty report without failing', async () => {
    const r = reportFromExtract({ text: '', description: 'A photo of a bridge.', notes: [] }, 'm', { mime: 'image/jpeg' })
    expect(r.text).toBe('')
    expect(() => analyseStory([{ ...r, id: 'R-001' }], new Set(), {})).not.toThrow()
  })
  it.each([
    ['ok false', json({ ok: false, reason: 'The page could not be fetched.' }, 502), 'The page could not be fetched.'],
    ['not JSON', async () => new Response('<html>gateway</html>', { status: 504 }), "wasn't JSON"],
    ['network error', async () => { throw new TypeError('Failed to fetch') }, 'Failed to fetch'],
  ])('failure (%s) becomes a plain reason', async (_n, f, part) => {
    const reply = await callModel({ task: 'extract', url: 'https://x.example' }, f as never)
    expect(reply.ok).toBe(false)
    if (!reply.ok) expect(reply.reason).toContain(part)
  })
  it('times out', async () => {
    const slow = (_u: string, init?: RequestInit) => new Promise<Response>((_res, rej) => init?.signal?.addEventListener('abort', () => rej(new Error('aborted'))))
    const reply = await callModel({ task: 'extract' }, slow, 20)
    expect(reply.ok).toBe(false)
    if (!reply.ok) expect(reply.reason).toContain('25 seconds')
  })
  it('refuses files that are too big or of the wrong type', () => {
    expect(fileProblem('image/png', 4 * 1024 * 1024)).toContain('3 MB')
    expect(fileProblem('application/pdf', 10)).toBeUndefined()
    expect(fileProblem('application/pdf', 4 * 1024 * 1024)).toContain('3 MB')
    expect(fileProblem('application/zip', 10)).toContain('only read')
    expect(fileProblem('audio/mpeg', 1000)).toBeUndefined()
  })
})
