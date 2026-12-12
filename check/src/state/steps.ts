export type Step = 'add' | 'read' | 'decide'

export const STEPS: { id: Step; label: string }[] = [
  { id: 'add', label: 'Add' },
  { id: 'read', label: 'Read' },
  { id: 'decide', label: 'Decide' },
]

/**
 * The step on screen. With no report there is only Add. With a report we open on Read unless the
 * analyst picked another step. Decide needs a decision, so without one we fall back to Read.
 */
export function stepFor({ hasReport, hasDecision, wanted }: { hasReport: boolean; hasDecision: boolean; wanted?: Step }): Step {
  if (!hasReport) return 'add'
  if (wanted === 'decide' && !hasDecision) return 'read'
  return wanted ?? 'read'
}

/** Which steps can be clicked: Add always, Read once there's a report, Decide once there's a decision. */
export function stepOpen(step: Step, { hasReport, hasDecision }: { hasReport: boolean; hasDecision: boolean }): boolean {
  if (step === 'add') return true
  if (step === 'read') return hasReport
  return hasReport && hasDecision
}

/** The decision as a short plain line for the headline. */
export function headline(outcome: 'repeat' | 'hold' | 'rebut'): string {
  if (outcome === 'repeat') return 'Repeat it, and say who it comes from.'
  if (outcome === 'rebut') return 'Prepare a rebuttal.'
  return 'Hold this one.'
}
