/** Small text helpers shared by the screens. */
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
export const firstWords = (s: string, n = 8) => {
  const w = s.replace(/\s+/g, ' ').trim().split(' ')
  return w.length > n ? `${w.slice(0, n).join(' ')} ...` : w.join(' ') || '[no text]'
}
