/** The desks of the assembled site, in switcher order. */
export const DESKS: [string, string][] = [
  ['Response', '../response/'],
  ['Registry', '../registry/'],
  ['Check', '../check/'],
]

/** Desks built into this site, from VITE_DESKS (a comma list such as "registry,check,response"). All three when unset. */
export function builtDesks(env: string | undefined): Set<string> {
  if (env === undefined) return new Set(DESKS.map(([, href]) => href.replace(/[./]/g, '')))
  return new Set(
    env
      .split(',')
      .map((d) => d.trim().toLowerCase().replace(/[./]/g, ''))
      .filter(Boolean),
  )
}
