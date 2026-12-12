import { describe, expect, it } from 'vitest'
import { echoCase } from '../case'
import { assess } from './assess'
import type { Item, Link } from './types'

function report(id: string, text = 'Breach ' + id): Item {
  return {
    id, text, type: 'article', time: '2026-12-12T11:00:00Z',
    source: { name: 'Desk', reliability: 'unknown' },
  }
}

function citation(from: string, to: string): Link {
  return {
    id: from + '>' + to, from, to, kind: 'analyst', relation: 'cites',
    reason: 'Confirmed by analyst', quote: '', matches: [],
  }
}

function trace(items: Item[], reviewedLinks: Link[] = [], excluded: string[] = []) {
  return assess({
    caseFile: echoCase, items, reviewedLinks, excluded: new Set(excluded), analystConfidence: {},
  }).findings[0]
}

describe('Tracing a claim to its origins', () => {
  it('keeps both sources of a cycle and only loses support when both are excluded', () => {
    const items = ['D', 'C', 'B', 'A'].map(id => report(id))
    const links = [citation('A', 'B'), citation('B', 'A'), citation('B', 'C'), citation('A', 'D')]

    const partial = trace(items, links, ['C'])
    expect(partial.origins).toEqual([
      { id: 'C', copies: ['A', 'B'], firstHand: false, counted: false },
      { id: 'D', copies: ['A', 'B'], firstHand: false, counted: true },
    ])
    expect(partial.dependOnExcluded).toEqual([])
    expect(trace(items, links, ['C', 'D']).dependOnExcluded).toEqual(['A', 'B'])
  })

  it('uses the earliest report to represent a cycle even if it has been excluded', () => {
    const items = [report('B'), report('A')]
    const links = [citation('B', 'A'), citation('A', 'B')]
    const finding = trace(items, links, ['A'])
    expect(finding.roles).toEqual({ A: 'origin', B: 'copy' })
    expect(finding.dependOnExcluded).toEqual(['B'])
  })

  it('requires five shared words and breaks ties by time then ID', () => {
    const items = [
      report('C', 'A breach was reported today'),
      report('B', 'A breach was reported earlier'),
      report('A', 'Yesterday a breach was reported today'),
      report('D', 'A breach was reported today again'),
    ]
    const finding = trace(items)
    expect(finding.roles).toEqual({ A: 'origin', B: 'origin', C: 'unresolved', D: 'unresolved' })
    expect(finding.unresolved.map(link => link.id)).toEqual(['C~A', 'D~A'])
  })
})
