import type { Report } from '../engine/types.ts'

/** IDs of built-in fictional records. Labels are per record, never per session. */
export function fictionalIds(reports: Report[]): Set<string> {
  return new Set(reports.filter((r) => r.example).map((r) => r.id))
}

/** The Sheet notice, or undefined when every record was pasted by the analyst. */
export function fictionNotice(reports: Report[]): string | undefined {
  const ids = [...fictionalIds(reports)]
  return ids.length ? `Contains fictional exercise records: ${ids.join(', ')}.` : undefined
}
