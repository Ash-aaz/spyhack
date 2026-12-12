/** Demo mode is a linkable view, never a saved analyst action. */
export function inTutorial() {
  return new URLSearchParams(location.search).get('demo') === '1'
}

export function changeTutorial(enabled: boolean) {
  const url = new URL(location.href)
  if (enabled) url.searchParams.set('demo', '1')
  else url.searchParams.delete('demo')
  history.replaceState(history.state, '', url.href)
  window.scrollTo({ top: 0 })
  if (!enabled) requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.guide-entry')?.focus())
}
