import type { Submission } from './records'

export function requestsEncore({ subject, sender, destination, text }: Submission) {
  return [subject, sender, destination, text].some(field => /roshan/i.test(field))
}
