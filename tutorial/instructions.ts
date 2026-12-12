import './instructions.css'

// The guide is a disclosure, not a modal. Keep the desk usable while it is open.
export function closeInstructions(event: { currentTarget: HTMLElement }) {
  const guide = event.currentTarget.closest<HTMLDetailsElement>('.desk-help')
  if (!guide?.open) return
  guide.open = false
  guide.querySelector('summary')?.focus({ preventScroll: true })
}

export function guideKey(event: { key: string, currentTarget: HTMLElement }) {
  if (event.key === 'Escape') closeInstructions(event)
}
