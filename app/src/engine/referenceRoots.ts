type Citations = Map<string, string[]>

/**
 * Tarjan's algorithm groups reports that cite each other, directly or indirectly.
 * Edges point from a report to its sources, so every outside source group is
 * emitted before the group that cites it.
 */
function citationGroups(ids: string[], citations: Citations): string[][] {
  const discovery = new Map<string, number>()
  const lowLink = new Map<string, number>()
  const stack: string[] = []
  const onStack = new Set<string>()
  const groups: string[][] = []

  function visit(id: string) {
    const index = discovery.size
    discovery.set(id, index)
    lowLink.set(id, index)
    stack.push(id)
    onStack.add(id)

    for (const source of citations.get(id) ?? []) {
      if (!discovery.has(source)) {
        visit(source)
        lowLink.set(id, Math.min(lowLink.get(id)!, lowLink.get(source)!))
      } else if (onStack.has(source)) {
        lowLink.set(id, Math.min(lowLink.get(id)!, discovery.get(source)!))
      }
    }

    if (lowLink.get(id) !== index) return
    const group: string[] = []
    let member: string
    do {
      member = stack.pop()!
      onStack.delete(member)
      group.push(member)
    } while (member !== id)
    groups.push(group)
  }

  for (const id of ids) {
    if (!discovery.has(id)) visit(id)
  }
  return groups
}

/** A group inherits all the roots it cites. With no outside source, its earliest report is the root. */
export function referenceRoots(chronologicalIds: string[], citations: Citations) {
  const order = new Map(chronologicalIds.map((id, index) => [id, index]))
  const rootIds: string[] = []
  const rootsByItem = new Map<string, Set<string>>()

  for (const group of citationGroups(chronologicalIds, citations)) {
    const roots = new Set<string>()
    for (const id of group) {
      for (const source of citations.get(id) ?? []) {
        // Only citations inside the current group have no roots assigned yet.
        for (const root of rootsByItem.get(source) ?? []) roots.add(root)
      }
    }
    if (roots.size === 0) {
      const earliest = group.reduce((first, id) => order.get(id)! < order.get(first)! ? id : first)
      roots.add(earliest)
      rootIds.push(earliest)
    }
    for (const id of group) rootsByItem.set(id, roots)
  }

  return { rootIds, rootsByItem }
}
