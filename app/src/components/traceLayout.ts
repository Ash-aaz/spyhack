import type { Finding, Item, Link, Role } from '../engine/types'

export const W = 208
export const H = 104
export const GHOST_H = 56
const GX = 48
const GY = 48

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
  kind: 'explicit' | 'possible' | 'analyst'
  /** The link behind the line. Absent for the line to an unknown earlier source. */
  link?: Link
  ghostFor?: string
  sx: number
  sy: number
  tx: number
  ty: number
  /** An optional elbow route in the gutters between slips, in diagram coordinates. */
  path?: string
  labelX?: number
  labelY?: number
}

const ROLE_TEXT: Record<Role, string> = {
  origin: 'Earliest item found',
  copy: 'Copy',
  unresolved: 'No reference given',
  against: 'Does not support the claim',
}

type Point = { x: number; y: number }

/** Use the spaces between rows for long references. Two-way citations get separate click targets. */
function route(a: Point, b: Point, step: number, possible: boolean, offset: number, hasGhost: boolean) {
  const ax = a.x + W / 2
  const bx = b.x + W / 2
  if (a.y === b.y) {
    const side = Math.sign(bx - ax)
    const y = a.y + H / 2 + offset
    if (Math.abs(bx - ax) === step && (!possible || step - W >= 120)) {
      return { sx: ax + side * W / 2, sy: y, tx: bx - side * W / 2, ty: y }
    }
    // Use the space above the fan, so its dashed link never shares a solid copy line.
    const above = a.y > 0 || hasGhost
    const sy = above ? a.y : a.y + H
    const lane = sy + (above ? -1 : 1) * (GY + offset) / 2
    return {
      sx: ax + offset, sy, tx: bx + offset, ty: sy,
      path: `M ${ax + offset} ${sy} L ${ax + offset} ${lane} L ${bx + offset} ${lane} L ${bx + offset} ${sy}`,
      labelX: ax + side * 56, labelY: lane,
    }
  }

  const down = a.y < b.y
  const [upper, lower] = down ? [a, b] : [b, a]
  // Spread incoming lines across the width of the destination, keeping the corners clear.
  const port = Math.max(-72, Math.min(72, (lower.x - upper.x) / step * 24))
  const top = { x: upper.x + W / 2 + port + offset, y: upper.y + H }
  const bottom = { x: lower.x + W / 2 + offset, y: lower.y }
  if (bottom.y - top.y <= 96) {
    const [s, t] = down ? [top, bottom] : [bottom, top]
    return { sx: s.x, sy: s.y, tx: t.x, ty: t.y }
  }

  // All columns share the same x grid. Approach from the side to bypass intervening rows and ghosts.
  const side = lower.x > upper.x ? -1 : 1
  const end = { x: lower.x + (side > 0 ? W : 0), y: lower.y + H / 2 + offset }
  const gutter = end.x + side * ((step - W) / 2 - 4) + offset / 2
  const lane = top.y + GY / 2 + (offset || port / 6)
  const points = [top, { x: top.x, y: lane }, { x: gutter, y: lane }, { x: gutter, y: end.y }, end]
  if (!down) points.reverse()
  const [s, t] = down ? [top, end] : [end, top]
  return {
    sx: s.x, sy: s.y, tx: t.x, ty: t.y,
    path: 'M ' + points.map(p => p.x + ' ' + p.y).join(' L '),
    labelX: (top.x + gutter) / 2, labelY: lane,
  }
}

/** Drawing hundreds of slips can stall the browser, so an opened stack draws at most this many copies. */
export const MAX_FANNED_COPIES = 50

/** One physical slip per record, even for a cycle or a report naming several origins. `undrawn` is how many copies stayed on their stack because of the limit. */
export function layoutTrace(f: Finding, items: Item[], fanned: boolean | ReadonlySet<string>): { nodes: (SlipNode | GhostNode)[]; edges: TraceEdge[]; undrawn?: number } {
  const byId = new Map(items.map(i => [i.id, i]))
  const origins = new Map(f.origins.map(o => [o.id, o]))
  const nodes: (SlipNode | GhostNode)[] = []
  const edges: TraceEdge[] = []
  const at = new Map<string, Point>()

  // Only an unambiguous copy can sit behind one origin. Preserve excluded slips for restoration.
  const stack = new Map<string, string>()
  const shared = new Set<string>()
  if (fanned !== true) {
    for (const o of f.origins) {
      for (const id of o.copies) {
        if (stack.has(id)) shared.add(id)
        stack.set(id, o.id)
      }
    }
    for (const id of shared) stack.delete(id)
    if (fanned) {
      for (const [id, origin] of stack) if (fanned.has(origin)) stack.delete(id)
    }
  }

  // Traverse from all origins together, so multi-source copies and cycles are visited once.
  const copiesOf = new Map<string, string[]>()
  const cites = new Map<string, string[]>()
  for (const link of f.links) {
    if (link.kind === 'possible') continue
    if (!copiesOf.has(link.to)) copiesOf.set(link.to, [])
    if (!cites.has(link.from)) cites.set(link.from, [])
    copiesOf.get(link.to)!.push(link.from)
    cites.get(link.from)!.push(link.to)
  }
  const ids = Object.keys(f.roles).filter(id => byId.has(id)).sort()
  // If a visible copy cites an intermediate copy, keep the entire chain open to its origin.
  const exposed = new Set(ids.filter(id => f.roles[id] === 'copy' && !stack.has(id)))
  for (const id of exposed) {
    for (const parent of cites.get(id) ?? []) {
      if (stack.delete(parent)) exposed.add(parent)
    }
  }
  const ordered = new Set(origins.keys())
  for (const id of ordered) {
    for (const copy of copiesOf.get(id)?.sort() ?? []) ordered.add(copy)
  }
  for (const id of ids) ordered.add(id)
  const open = [...ordered].filter(id => f.roles[id] === 'copy' && !stack.has(id))
  const copies = open.slice(0, MAX_FANNED_COPIES)
  // Copies past the limit go back behind their origin, so its count and its stack stay right.
  const undrawn = open.slice(MAX_FANNED_COPIES)
  for (const id of undrawn) {
    const origin = f.origins.find(o => o.copies.includes(id))
    if (origin) stack.set(id, origin.id)
  }
  const reported = f.origins.filter(o => !o.firstHand).map(o => o.id)
  const heads = [...reported, ...ids.filter(id => f.roles[id] === 'unresolved')]
  const separate = ids.filter(id => origins.get(id)?.firstHand || f.roles[id] === 'against')

  // Fill complete rows instead of starting a new one at every citation depth. Keep the opening
  // two slips fixed when the copy count changes, with room for the possible-link button.
  const columns = Math.max(2, Math.ceil(Math.sqrt(heads.length + separate.length + copies.length)))
  const step = W + (!copies.length && f.links.some(l => l.kind === 'possible') ? 168 : GX)
  let y = 0
  const rows = (group: string[]) => {
    for (let start = 0; start < group.length; start += columns) {
      const row = group.slice(start, start + columns)
      if (y > 0 && row.some(id => origins.get(id)?.firstHand === false)) y += GHOST_H + GY
      const firstCol = Math.floor((columns - row.length) / 2)
      row.forEach((id, col) => {
        const item = byId.get(id)
        if (!item) return
        const x = (firstCol + col) * step
        const origin = origins.get(id)
        const role = f.roles[id]
        const hidden = origin?.copies.filter(copy => stack.has(copy)).length ?? 0
        nodes.push({
          kind: 'slip', id, x, y, item, role,
          roleText: origin?.firstHand ? 'First-hand record' : role === 'origin' && !item.time ? 'Traced origin' : ROLE_TEXT[role],
          copies: origin?.copies.length ?? 0, stack: Math.min(3, hidden),
        })
        at.set(id, { x, y })
        if (origin && !origin.firstHand) {
          const ghost = 'ghost-' + id
          nodes.push({ kind: 'ghost', id: ghost, x, y: y - GHOST_H - GY, origin: id })
          edges.push({ id: id + '>ghost', from: id, to: ghost, kind: 'explicit', ghostFor: id,
            sx: x + W / 2, sy: y, tx: x + W / 2, ty: y - GY })
        }
      })
      y += H + GY
    }
  }
  if (copies.length) {
    rows([...separate, ...heads])
    rows(copies)
  } else {
    rows(heads)
    if (heads.length) y += 96 - GY
    rows(separate)
  }

  const pairs = new Set(f.links.map(l => l.from + '>' + l.to))
  for (const link of f.links) {
    // Only possible links can point into a stack. A solid line must quote the actual endpoints.
    const from = link.from
    const to = link.kind === 'possible' ? stack.get(link.to) ?? link.to : link.to
    const a = at.get(from), b = at.get(to)
    if (!a || !b || from === to) continue
    const opposite = pairs.has(to + '>' + from)
    const offset = opposite ? (from < to ? -14 : 14) : 0
    edges.push({ id: link.id, from, to, kind: link.kind, link, ...route(a, b, step, link.kind === 'possible', offset, reported.length > 0) })
  }
  return undrawn.length ? { nodes, edges, undrawn: undrawn.length } : { nodes, edges }
}
