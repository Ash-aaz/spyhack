/** Lower-case words with punctuation removed. Addresses such as a.example/b stay whole. Adapted from app/src/engine/similarity.ts. */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}@./\-\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.\-/]+|[.\-/]+$/g, ''))
    .filter(Boolean)
}

/** Texts longer than this many words are compared on their first part only, so the page stays responsive. */
export const MAX_COMPARED_WORDS = 6000

/** Longest run of consecutive words that two texts share. O(n*m) time, O(m) memory. */
export function longestSharedRun(a: string[], b: string[]): string[] {
  const A = a.slice(0, MAX_COMPARED_WORDS)
  const B = b.slice(0, MAX_COMPARED_WORDS)
  let best = 0
  let end = 0
  let prev = new Int32Array(B.length + 1)
  let row = new Int32Array(B.length + 1)
  for (let i = 1; i <= A.length; i++) {
    const ai = A[i - 1]
    for (let j = 1; j <= B.length; j++) {
      if (ai === B[j - 1]) {
        const v = prev[j - 1] + 1
        row[j] = v
        if (v > best) {
          best = v
          end = i
        }
      } else {
        row[j] = 0
      }
    }
    const t = prev
    prev = row
    row = t
  }
  return A.slice(end - best, end)
}

/** Shared runs shorter than this are not reported as possible links. */
export const MIN_SHARED_WORDS = 6
