import type { Finding, Item, Link, Role } from '../engine/types'

export const W = 208
export const H = 104
export const GHOST_H = 56
const GX = 32
const GY = 56
const PER_ROW = 5

export interface SlipNode {
  kind: 'slip'
  id: string
  x: number
  y: number
  item: Item
  role: Role
  roleText: string
  /** Copies typed on the slip. Zero when the slip is not an origin. */
  copies: number
  /** Offset outlines drawn behind the slip. */
  stack: number
}

export interface GhostNode {
  kind: 'ghost'
  id: string
  x: number
  y: number
  origin: string
}

export interface TraceEdge {
  id: string
  from: string
  to: string
  kind: 'explicit' | 'possible'
  /** The link behind the line. Absent for the line to an unknown earlier source. */
  link?: Link
  ghostFor?: string
  sx: number
  sy: number
  tx: number
  ty: number
}

const ROLE_TEXT: Record<Role, string> = {
  origin: 'Earliest item found',
  copy: 'Copy',
  unresolved: 'No reference given',
  against: 'Does not support the claim',
}

/**
 * Positions for one finding's trace. Collapsed, copies sit behind their origin
 * as a stack. Fanned out, each copy is a slip in a row under the item it leads to.
 */
export function layoutTrace(f: Finding, items: Item[], fanned: boolean): { nodes: (SlipNode | GhostNode)[]; edges: TraceEdge[] } {
  const byId = new Map(items.map((i) => [i.id, i]))
  const explicit = f.links.filter((l) => l.kind === 'explicit')
  const nodes: (SlipNode | GhostNode)[] = []
  const at = new Map<string, { x: number; y: number; h: number }>()
  /** Where a hidden copy is drawn: on its origin's stack. */
  const standIn = new Map<string, string>()

  const slip = (id: string, x: number, y: number, extra: Partial<SlipNode> = {}) => {
    const item = byId.get(id)
    if (!item) return
    const role = f.roles[id]
    const firstHand = f.origins.find((o) => o.id === id)?.firstHand
    nodes.push({ kind: 'slip', id, x, y, item, role, roleText: role === 'origin' && firstHand ? 'First-hand record' : ROLE_TEXT[role], copies: 0, stack: 0, ...extra })
    at.set(id, { x, y, h: H })
  }

  let x = 0
  let bottom = 0
  const reported = f.origins.filter((o) => !o.firstHand)
  for (const o of reported) {
    // Distance of every copy from the origin, following references backwards.
    const depth = new Map<string, number>([[o.id, 0]])
    const queue = [o.id]
    while (queue.length) {
      const cur = queue.shift()!
      for (const l of explicit) {
        if (l.to === cur && !depth.has(l.from)) {
          depth.set(l.from, depth.get(cur)! + 1)
          queue.push(l.from)
        }
      }
    }
    const copies = [...depth.keys()].filter((id) => id !== o.id).sort()
    for (const id of copies) standIn.set(id, o.id)

    let width = W
    if (fanned && copies.length) {
      const maxDepth = Math.max(...copies.map((id) => depth.get(id)!))
      let y = H + GY
      for (let d = 1; d <= maxDepth; d++) {
        const level = copies.filter((id) => depth.get(id) === d)
        for (let n = 0; n < level.length; n += PER_ROW) {
          level.slice(n, n + PER_ROW).forEach((id, col) => slip(id, x + col * (W + GX), y))
          y += H + GY
        }
      }
      bottom = Math.max(bottom, y - GY)
      width = Math.max(W, Math.min(copies.length, PER_ROW) * (W + GX) - GX)
    }
    slip(o.id, x, 0, { copies: o.copies.length, stack: fanned ? 0 : Math.min(3, o.copies.length) })
    nodes.push({ kind: 'ghost', id: `ghost-${o.id}`, x, y: -(GHOST_H + GY), origin: o.id })
    at.set(`ghost-${o.id}`, { x, y: -(GHOST_H + GY), h: GHOST_H })
    bottom = Math.max(bottom, H)
    x += width + 168
  }

  for (const id of Object.keys(f.roles).filter((k) => f.roles[k] === 'unresolved').sort()) {
    slip(id, x, 0)
    bottom = Math.max(bottom, H)
    x += W + GX
  }

  // Separate records: first-hand origins and records that do not support the claim. Clear space, no decoration.
  const separate = [...f.origins.filter((o) => o.firstHand).map((o) => o.id), ...Object.keys(f.roles).filter((k) => f.roles[k] === 'against')].sort()
  const y2 = bottom ? bottom + 96 : 0
  separate.forEach((id, n) => slip(id, n * (W + GX), y2))

  const centre = (id: string) => {
    const p = at.get(id)!
    return { x: p.x + W / 2, y: p.y + p.h / 2 }
  }
  const shown = (id: string) => (at.has(id) ? id : standIn.get(id))
  const edges: TraceEdge[] = []
  for (const o of reported) {
    const a = centre(o.id)
    const b = centre(`ghost-${o.id}`)
    edges.push({ id: `${o.id}>ghost`, from: o.id, to: `ghost-${o.id}`, kind: 'explicit', ghostFor: o.id, sx: a.x, sy: a.y, tx: b.x, ty: b.y })
  }
  for (const l of f.links) {
    const from = shown(l.from)
    const to = shown(l.to)
    if (!from || !to || from === to) continue
    // Collapsed, only lines between visible slips are drawn. A possible link to a hidden copy is drawn to its stack.
    if (l.kind === 'explicit' && (!at.has(l.from) || !at.has(l.to))) continue
    const a = centre(from)
    const b = centre(to)
    edges.push({ id: l.id, from, to, kind: l.kind, link: l, sx: a.x, sy: a.y, tx: b.x, ty: b.y })
  }
  return { nodes, edges }
}
