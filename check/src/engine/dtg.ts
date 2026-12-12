const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const pad = (n: number) => String(n).padStart(2, '0')

/** Date-time group, for example 121130Z DEC 26. */
export function dtg(iso: string): string {
  const d = new Date(iso)
  return `${shortDtg(iso)} ${MONTHS[d.getUTCMonth()]} ${pad(d.getUTCFullYear() % 100)}`
}

/** Day and time only, for example 121130Z. */
export function shortDtg(iso: string): string {
  const d = new Date(iso)
  return `${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}Z`
}

