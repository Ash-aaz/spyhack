/** Fictional case file. Inputs stay in this tab. Never turn a reported string into a link. */
export const channels = ['Email', 'Text', 'Chat', 'Other'] as const
export const impacts = {
  unknown: 'No action reported',
  opened: 'Opened the link or file',
  shared: 'Shared sensitive details',
  paid: 'Sent money',
} as const

export type Impact = keyof typeof impacts
export type Channel = typeof channels[number]
export interface Submission {
  channel: Channel
  impact: Impact
  subject: string
  sender: string
  destination: string
  text: string
}

export const blank: Submission = {
  channel: 'Email', impact: 'unknown', subject: '', sender: '', destination: '', text: '',
}

export const limits = { subject: 100, sender: 160, destination: 400, text: 4000 } as const
export const capacity = 200
export interface Report extends Submission {
  id: string
  time: string
}

const englishMonths = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const two = (n: number) => String(n).padStart(2, '0')
export function dtg(time: Date) {
  return two(time.getUTCDate()) + two(time.getUTCHours()) + two(time.getUTCMinutes()) +
    'Z ' + englishMonths[time.getUTCMonth()] + ' ' + two(time.getUTCFullYear() % 100)
}

export function serial(prefix: string, n: number) {
  return prefix + '-' + String(n).padStart(3, '0')
}

// Explicit controls can reorder labels, hide text or forge new rows in an export.
const controls = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u
export function invalidText(s: string) {
  return controls.test(s.replace(/[\t\n\r]/g, ''))
}
function present(s: string) {
  return s.replace(/[\p{White_Space}\p{Default_Ignorable_Code_Point}\p{M}]/gu, '').length > 0
}

export function validate(input: Submission): string | undefined {
  if (!channels.includes(input.channel) || !Object.hasOwn(impacts, input.impact)) {
    return 'Choose a channel and a staff action from the list.'
  }
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
    const value = input[key]
    if (typeof value !== 'string' || value.length > limits[key]) {
      return `Check the ${key} field. Use up to ${limits[key]} characters.`
    }
    if (invalidText(value) || (key !== 'text' && /[\t\r\n]/.test(value))) {
      return `Remove hidden controls or unexpected line breaks from the ${key} field.`
    }
  }
  if (!present(input.text)) return 'Enter the report text before filing it.'
}

export function makeReport(input: Submission, n: number, time: Date): Report {
  const error = validate(input)
  if (error) throw new Error(error)
  return {
    id: serial('R', n), time: dtg(time),
    channel: input.channel, impact: input.impact,
    subject: input.subject.trim(), sender: input.sender.trim(),
    destination: input.destination.trim(), text: input.text.trim(),
  }
}
