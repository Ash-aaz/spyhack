import type { Sentence } from './types.ts'

/** Words that end in a full stop without ending a sentence. Lower case, no stop. */
const ABBREVIATIONS = new Set([
  'mr', 'mrs', 'ms', 'mx', 'dr', 'prof', 'sr', 'jr', 'st', 'gen', 'col', 'lt', 'maj', 'sgt', 'capt', 'cmdr', 'adm', 'gov', 'sen', 'rep', 'rev', 'hon', 'pres', 'supt', 'insp', 'det', 'cllr',
  'no', 'nos', 'vs', 'v', 'etc', 'eg', 'ie', 'cf', 'al', 'approx', 'est', 'dept', 'govt', 'univ', 'assn', 'bros', 'inc', 'ltd', 'co', 'corp', 'plc', 'llc', 'fig', 'vol', 'pp', 'p', 'para', 'ref', 'tel', 'ext',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'mon', 'tue', 'tues', 'wed', 'thu', 'thur', 'thurs', 'fri', 'sat', 'sun',
  'ft', 'mt', 'ave', 'rd', 'blvd', 'op', 'ed', 'eds',
])

const DAYS_MONTHS = /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)\b/i

const CLOSERS = '"\'”’)]»'
const OPENERS = '"\'“‘([«'
const ALWAYS_END = '。！？'

/** A line ends mid-sentence when it stops on a lower-case letter or a comma and the next line starts in lower case. */
function softWrap(prevLine: string, nextLine: string): boolean {
  return /[a-z,;]$/.test(prevLine.trimEnd()) && /^[a-z]/.test(nextLine.trimStart())
}

/** The word that ends just before position `at` (exclusive), without its trailing stop. */
function wordBefore(text: string, at: number): string {
  let s = at
  while (s > 0 && !/\s/.test(text[s - 1]) && !OPENERS.includes(text[s - 1])) s--
  return text.slice(s, at)
}

/** Does a full stop at `dot` end a sentence, given the next non-space character at `next`? */
function stopEnds(text: string, dot: number, next: number): boolean {
  const word = wordBefore(text, dot) // the word, without the final stop
  const bare = word.replace(/\./g, '').toLowerCase()
  const nextWord = text.slice(next, next + 12)
  // Dotted forms: U.S., a.m., e.g.
  if (/^([A-Za-z]\.)+[A-Za-z]$/.test(word)) {
    if (/^[ap]\.m$/i.test(word)) return /^[A-Z"“]/.test(nextWord) && !DAYS_MONTHS.test(nextWord)
    return false
  }
  // A single capital letter is an initial: J. R. Hartley.
  if (/^[A-Z]$/.test(word)) return false
  if (ABBREVIATIONS.has(bare)) {
    // "No. 10" and "St. Mary" do not end; "etc." followed by a capital may.
    if ((bare === 'etc' || bare === 'inc' || bare === 'ltd' || bare === 'co' || bare === 'corp' || bare === 'plc') && /^[A-Z"“]/.test(nextWord)) return /^(The|A|An|It|He|She|They|We|In|On|But)\b/.test(nextWord)
    return false
  }
  // Ellipsis followed by lower case continues.
  if (text[dot - 1] === '.' && /^[a-z]/.test(nextWord)) return false
  return true
}

/**
 * Split a text into sentences with their offsets. Lines without a full stop (headlines,
 * datelines, list items) count as sentences. Linear in the length of the text.
 */
export function splitSentences(text: string): Sentence[] {
  const out: Sentence[] = []
  const push = (start: number, end: number) => {
    while (start < end && /\s/.test(text[start])) start++
    while (end > start && /\s/.test(text[end - 1])) end--
    if (end > start) out.push({ index: out.length, text: text.slice(start, end), start, end })
  }

  // Blocks: split on line breaks unless the break is a soft wrap inside a sentence.
  const blocks: [number, number][] = []
  let blockStart = 0
  let lineStart = 0
  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || text[i] === '\n') {
      const line = text.slice(lineStart, i)
      if (i < text.length) {
        // Find the next non-empty line to decide whether this break is a soft wrap.
        const nextNl = text.indexOf('\n', i + 1)
        const nextLine = text.slice(i + 1, nextNl < 0 ? text.length : nextNl)
        const blank = nextLine.trim() === '' || line.trim() === ''
        if (blank || !softWrap(line, nextLine)) {
          blocks.push([blockStart, i])
          blockStart = i + 1
        }
      } else {
        blocks.push([blockStart, i])
      }
      lineStart = i + 1
    }
  }

  for (const [bs, be] of blocks) {
    let start = bs
    let i = bs
    while (i < be) {
      const c = text[i]
      if (ALWAYS_END.includes(c)) {
        let j = i + 1
        while (j < be && CLOSERS.includes(text[j])) j++
        push(start, j)
        start = j
        i = j
        continue
      }
      if (c === '.' || c === '!' || c === '?' || c === '…') {
        // Run of terminal marks and closing quotes.
        let j = i + 1
        while (j < be && '.!?…'.includes(text[j])) j++
        const marksEnd = j
        while (j < be && CLOSERS.includes(text[j])) j++
        const closed = j > marksEnd
        if (j >= be) break
        if (!/\s/.test(text[j])) {
          i = j
          continue
        }
        let k = j
        while (k < be && /\s/.test(text[k])) k++
        if (k >= be) break
        const nextCh = text[k]
        const upperish = /[\p{Lu}\p{Lo}\d]/u.test(nextCh) || OPENERS.includes(nextCh)
        let ends: boolean
        if (c === '.' && marksEnd === i + 1) {
          ends = stopEnds(text, i, k) && (upperish || /\p{Ll}/u.test(nextCh))
        } else if (closed && /\p{Ll}/u.test(nextCh)) {
          // "Is it true?" he asked.
          ends = false
        } else if (c === '.' && /\p{Ll}/u.test(nextCh)) {
          ends = false // ellipsis continuing
        } else {
          ends = true
        }
        if (ends) {
          push(start, j)
          start = j
        }
        i = j
        continue
      }
      i++
    }
    push(start, be)
  }
  return out
}

/** Words in a sentence, as runs of letters, digits and apostrophes. */
export function wordCount(s: string): number {
  return (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) ?? []).length
}
