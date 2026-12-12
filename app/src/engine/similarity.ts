/** Lower-case words with punctuation removed. Addresses such as a.example/b stay whole. */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9@./\-\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.\-/]+|[.\-/]+$/g, ''))
    .filter(Boolean)
}

/** Longest run of consecutive words that two texts share. */
export function longestSharedRun(a: string[], b: string[]): string[] {
  let best = 0
  let end = 0
  let prev = new Array<number>(b.length + 1).fill(0)
  for (let i = 1; i <= a.length; i++) {
    const row = new Array<number>(b.length + 1).fill(0)
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        row[j] = prev[j - 1] + 1
        if (row[j] > best) {
          best = row[j]
          end = i
        }
      }
    }
    prev = row
  }
  return a.slice(end - best, end)
}

/** Shared runs shorter than this are ignored. */
export const MIN_SHARED_WORDS = 5
