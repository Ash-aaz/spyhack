import { describe, expect, it } from 'vitest'
import { echoCase, presetItems } from '../case'
import { assess } from '../engine/assess'
import type { Item } from '../engine/types'
import { GHOST_H, H, layoutTrace, MAX_FANNED_COPIES, W } from './traceLayout'

const now = new Date('2026-12-12T10:34:00Z')
const preset = (name: string) => presetItems(echoCase, echoCase.presets.find(p => p.id === name)!, echoCase.items, now)
const caseWithCopies = [...echoCase.items, ...preset('copies')]
const finding = (items: Item[], excluded: string[] = [], claim = 'C1') =>
  assess({ caseFile: echoCase, items, excluded: new Set(excluded), analystConfidence: {} }).findings.find(f => f.claimId === claim)!

// Endpoints may touch the border of a slip. The interior should stay clear on every run of the line.
function checkGeometry({ nodes, edges }: ReturnType<typeof layoutTrace>) {
  const ids = new Set(nodes.map(n => n.id))
  expect(ids.size).toBe(nodes.length)
  expect(new Set(edges.map(e => e.id)).size).toBe(edges.length)
  const collisions: string[] = []
  for (const n of nodes) {
    const h = n.kind === 'ghost' ? GHOST_H : H
    for (const m of nodes) {
      if (m.id !== n.id && m.x > n.x - W && m.x < n.x + W && m.y >= n.y && m.y < n.y + h) collisions.push(n.id + '/' + m.id)
    }
    for (const edge of edges) {
      if (!ids.has(edge.from) || !ids.has(edge.to)) collisions.push(edge.id + ' has a missing endpoint')
      const points = edge.path?.match(/-?[\d.]+/g)?.map(Number) ?? [edge.sx, edge.sy, edge.tx, edge.ty]
      if (points.some(p => !Number.isFinite(p))) collisions.push(edge.id + ' invalid path')
      if (n.id === edge.from || n.id === edge.to) continue
      for (let i = 2; i < points.length; i += 2) {
        const x = points[i - 2], y = points[i - 1], dx = points[i] - x, dy = points[i + 1] - y
        // Check the part of the segment inside both the horizontal and vertical spans of the slip.
        const interval = (value: number, delta: number, low: number, high: number) => {
          if (!delta) return value > low && value < high ? [0, 1] : [1, 0]
          const a = (low - value) / delta, b = (high - value) / delta
          return [Math.min(a, b), Math.max(a, b)]
        }
        const [x0, x1] = interval(x, dx, n.x, n.x + W)
        const [y0, y1] = interval(y, dy, n.y, n.y + h)
        if (Math.max(0, x0, y0) < Math.min(1, x1, y1)) collisions.push(edge.id + ' through ' + n.id)
      }
    }
  }
  expect(collisions).toEqual([])
}

describe('Registry evidence diagram', () => {
  it('opens each origin independently and keeps one record per slip', () => {
    const base = echoCase.items[0]
    const items = ['a', 'b'].flatMap((key, i) => {
      const url = 'https://example.org/' + key
      return [
        { ...base, id: 'E-00' + (i * 2 + 1), url, text: 'The staff portal was compromised. ' + key },
        { ...base, id: 'E-00' + (i * 2 + 2), url: undefined, text: 'The staff portal was compromised, see ' + url },
      ]
    })
    const f = finding(items)
    expect(f.origins.map(o => o.copies)).toEqual([['E-002'], ['E-004']])
    for (const [id, shown, hidden] of [['E-001', 'E-002', 'E-004'], ['E-003', 'E-004', 'E-002']]) {
      const diagram = layoutTrace(f, items, new Set([id]))
      const ids = diagram.nodes.map(n => n.id)
      expect(ids).toContain(shown)
      expect(ids).not.toContain(hidden)
      checkGeometry(diagram)
    }
  })
  it('keeps the opening stack and the possible link in place after ten more copies', () => {
    const opening = layoutTrace(finding(echoCase.items), echoCase.items, false)
    const after = layoutTrace(finding(caseWithCopies), caseWithCopies, false)
    expect(after.nodes.map(n => [n.id, n.x, n.y])).toEqual(opening.nodes.map(n => [n.id, n.x, n.y]))
    expect(opening.nodes.find(n => n.id === 'E-001')).toMatchObject({ copies: 20, stack: 3 })
    expect(after.nodes.find(n => n.id === 'E-001')).toMatchObject({ copies: 30, stack: 3 })
    expect(after.edges.filter(e => e.kind === 'possible')).toMatchObject([{ from: 'E-022', to: 'E-001' }])
    checkGeometry(after)
  })

  for (const items of [echoCase.items, caseWithCopies]) {
    it('fans out all ' + (items.length - 4) + ' copies once and keeps circular links independently accessible', () => {
      const f = finding(items)
      const chart = layoutTrace(f, items, true)
      expect(chart.nodes.filter(n => n.kind === 'slip').map(n => n.id).sort()).toEqual(Object.keys(f.roles).sort())
      expect(chart.edges.flatMap(e => e.link ? [e.link.id] : []).sort()).toEqual(f.links.map(l => l.id).sort())
      const forward = chart.edges.find(e => e.id === 'E-001>E-003')!
      const back = chart.edges.find(e => e.id === 'E-003>E-001')!
      expect([forward.sx, forward.sy, forward.tx, forward.ty]).not.toEqual([back.tx, back.ty, back.sx, back.sy])
      // Keep the dashed link in the space above the fan, clear of the explicit references.
      const possible = chart.edges.find(e => e.kind === 'possible')!
      expect(possible.labelY).toBeLessThan(chart.nodes.find(n => n.id === 'E-001')!.y)
      // Approximate usable trace space on the 1280 by 720 projector, excluding the toolbar and padding.
      const width = Math.max(...chart.nodes.map(n => n.x + W)) - Math.min(...chart.nodes.map(n => n.x))
      const height = Math.max(...chart.nodes.map(n => n.y + H)) - Math.min(...chart.nodes.map(n => n.y))
      expect(Math.min(558 / width, 414 / height)).toBeGreaterThan(items.length === 24 ? 0.44 : 0.36)
      checkGeometry(chart)
    })
  }

  it('keeps an excluded copy accessible even when every copy of its source is excluded', () => {
    const items = echoCase.items.slice(0, 2)
    const f = finding(items, ['E-002'])
    const chart = layoutTrace(f, items, false)
    expect(chart.nodes.find(n => n.id === 'E-001')).toMatchObject({ stack: 0, copies: 0 })
    expect(chart.nodes.some(n => n.id === 'E-002')).toBe(true)
    expect(chart.edges.some(e => e.id === 'E-002>E-001')).toBe(true)
    checkGeometry(chart)
  })

  it('can follow a restored or excluded intermediate copy through the collapsed stack', () => {
    const items = echoCase.items
    const chart = layoutTrace(finding(items, ['E-009']), items, false)
    const expected = ['E-009>E-008', 'E-008>E-002', 'E-002>E-001']
    expect(chart.edges.map(e => e.id)).toEqual(expect.arrayContaining(expected))
    const restored = layoutTrace(finding(items), items, false)
    expect(restored.nodes.some(n => n.id === 'E-009')).toBe(false)
    checkGeometry(chart)
  })

  it('keeps all unlinked reports visible without growing a single unbounded row', () => {
    const reports: Item[] = Array.from({ length: 12 }, (_, i) => ({
      id: 'E-' + (100 + i), type: 'article', time: now.toISOString(),
      source: { name: 'Outlet ' + i, reliability: 'D' }, text: 'Compromise report ' + i,
    }))
    const chart = layoutTrace(finding(reports), reports, false)
    expect(chart.nodes.filter(n => n.kind === 'ghost')).toHaveLength(12)
    expect(chart.nodes.filter(n => n.kind === 'slip')).toHaveLength(12)
    expect(new Set(chart.nodes.map(n => n.x)).size).toBeLessThanOrEqual(4)
    checkGeometry(chart)
  })

  it('places a report naming two different sources once, retaining both explicit links', () => {
    const items = [
      { ...echoCase.items[0], text: 'Initial breach allegation.' },
      { ...echoCase.items[1], text: 'A second portal breach report.' },
      { ...echoCase.items[2], text: 'Breach reported by Wire North and City Ledger.' },
    ]
    const f = finding(items)
    expect(f.origins).toHaveLength(2)
    for (const expanded of [true, false]) {
      const chart = layoutTrace(f, items, expanded)
      expect(chart.nodes.filter(n => n.id === 'E-003')).toHaveLength(1)
      expect(chart.edges.filter(e => e.from === 'E-003').map(e => e.to).sort()).toEqual(['E-001', 'E-002'])
      checkGeometry(chart)
    }
  })

  it('shows a first-hand record and its copies without inventing an earlier source', () => {
    const statement = { ...preset('statement')[0], url: 'registry.example/statement' }
    const items = [statement, { ...echoCase.items[5], text: 'Replacement portal denied by registry.example/statement' }]
    const f = finding(items, [], 'C2')
    const collapsed = layoutTrace(f, items, false)
    expect(collapsed.nodes).toMatchObject([{ id: 'E-025', roleText: 'First-hand record', stack: 1, copies: 1 }])
    const expanded = layoutTrace(f, items, true)
    expect(expanded.edges).toMatchObject([{ from: items[1].id, to: statement.id }])
    checkGeometry(expanded)
  })

  it('shows independent first-hand reports linked only by shared wording', () => {
    const reports: Item[] = Array.from({ length: 7 }, (_, i) => ({
      id: 'E-' + (100 + i), type: 'internal', time: now.toISOString(),
      source: { name: 'Desk ' + i, reliability: 'B' }, text: 'We observed unauthorised access at the portal before the morning shift.',
    }))
    const chart = layoutTrace(finding(reports), reports, false)
    expect(chart.nodes).toHaveLength(7)
    expect(chart.edges).toHaveLength(6)
    expect(chart.edges.every(e => e.kind === 'possible')).toBe(true)
    checkGeometry(chart)
  })

  it('keeps a conflicting record visible alone and does not fabricate a source', () => {
    const items = [echoCase.items.find(i => i.id === 'E-024')!]
    const chart = layoutTrace(finding(items), items, false)
    expect(chart.nodes).toMatchObject([{ id: 'E-024', role: 'against' }])
    expect(chart.edges).toEqual([])
    expect(layoutTrace(finding([]), [], true)).toEqual({ nodes: [], edges: [] })
  })

  it('draws at most fifty copies of an opened stack and keeps the rest counted', () => {
    const origin = echoCase.items.find(i => i.id === 'E-001')!
    const extra: Item[] = Array.from({ length: 120 }, (_, n) => ({
      id: 'E-' + String(200 + n), type: 'social', time: new Date(now.getTime() + n * 1000).toISOString(),
      source: { name: '@copy_' + n, reliability: 'F' }, handle: '@copy_' + n,
      text: 'Northbridge staff portal may have been compromised: ' + origin.url,
    }))
    const items = [...echoCase.items, ...extra]
    const f = finding(items)
    expect(f.origins[0].copies.length).toBe(140)
    const chart = layoutTrace(f, items, true)
    const drawn = chart.nodes.filter(n => n.kind === 'slip' && n.role === 'copy')
    expect(drawn.length).toBe(MAX_FANNED_COPIES)
    expect(chart.undrawn).toBe(140 - MAX_FANNED_COPIES)
    const head = chart.nodes.find(n => n.id === 'E-001')
    expect(head).toMatchObject({ copies: 140 })
    checkGeometry(chart)
    // The count of sources is untouched by how many slips are drawn.
    expect(f.tracedOrigins).toBe(1)
  })
})
