const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const pad = (n: number) => String(n).padStart(2, '0')

/** Date-time group, for example 121130Z DEC 26. */
export function dtg(iso: string): string {
  if (!iso) return 'Undated'
  const d = new Date(iso)
  return `${shortDtg(iso)} ${MONTHS[d.getUTCMonth()]} ${pad(d.getUTCFullYear() % 100)}`
}

/** Day and time only, for example 121130Z. */
export function shortDtg(iso: string): string {
  if (!iso) return 'Undated'
  const d = new Date(iso)
  return `${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}Z`
}

export const RELIABILITY_WORDS: Record<string, string> = {
  unknown: '[unknown]',
  A: 'completely reliable',
  B: 'usually reliable',
  C: 'fairly reliable',
  D: 'not usually reliable',
  E: 'unreliable',
  F: 'reliability cannot be judged',
}

export const TYPE_WORDS: Record<string, string> = {
  unknown: '[unknown]',
  article: 'article',
  social: 'social post',
  email: 'reported email',
  internal: 'internal report',
  statement: 'official statement',
}
