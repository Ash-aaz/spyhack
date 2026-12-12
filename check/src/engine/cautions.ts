import type { Caution, CautionHit, Link, Reading, Report } from './types.ts'
import { NO_SOURCE } from './types.ts'
import { wordCount } from './sentences.ts'
import { domainOf } from './trace.ts'
import { normName } from './sources.ts'

const HEDGE = /\b(?:may|[Mm]ight|[Cc]ould(?!\s+not)(?!n['’]t)|[Aa]ppears? to|[Aa]ppeared to|[Ss]eems? to|[Ss]eemed to|[Pp]ossibly|[Pp]otentially|[Pp]erhaps|[Pp]robably|unclear whether)\b/g

const URGENCY: RegExp[] = [
  /\bBREAKING\b|\bURGENT\b|\bALERT\b|\bWARNING\b/g,
  /\bshare (?:this )?(?:before (?:it(?:['’]s| is)|they) (?:deleted|removed|taken down|delete it)|now|widely|with everyone|before it(?:['’]s| is) too late)\b/gi,
  /\b(?:they|the government|the media|the elites?) (?:don['’]t|do not) want you to (?:know|see|hear)\b/gi,
  /\b(?:what|the truth) (?:they|the media) (?:won['’]t|will not) tell you\b|\bthe media (?:won['’]t|will not|refuses? to) (?:tell|report|cover)\b/gi,
  /\bwake up\b|\bbefore it(?:['’]s| is) too late\b|\bspread the word\b|\bforward (?:this )?to (?:everyone|all)\b|\bmust (?:read|see|watch)\b|\bact now\b|\bdeleted soon\b/gi,
]

const SELF = /\bas (?:we|i) (?:first |previously |exclusively |already )?(?:reported|revealed|wrote|told you)\b|\bwe (?:first|previously|exclusively|already) (?:reported|revealed)\b|\bas (?:this|our) (?:paper|newspaper|site|website|channel|outlet|blog|programme|publication|page) (?:first |previously )?(?:reported|revealed)\b|\bour (?:earlier|previous|original) (?:report|story|article|reporting|post)\b/gi

const DATE = /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|yesterday|today|tonight|last (?:week|month|night|year))\b|\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|\b(?:19|20)\d{2}\b/i

const BYLINE = /(?:^|\n)\s*(?:by|written by|reporting by|words by|author:?)\s+\p{Lu}/iu

function capsRuns(text: string): CautionHit[] {
  const letters = text.replace(/[^\p{L}]/gu, '')
  if (letters.length >= 20 && !/\p{Ll}/u.test(letters)) return [{ quote: '[the whole text is in capitals]' }]
  const out: CautionHit[] = []
  for (const m of text.matchAll(/\b[A-Z]{2,}(?:[ \t]+[A-Z]{2,}){2,}\b/g)) {
    out.push({ quote: m[0] })
    if (out.length >= 5) break
  }
  return out
}

/** Cautions on one report. Each quotes the words it rests on. */
export function reportCautions(report: Report, readings: Reading[], links: Link[]): Caution[] {
  const out: Caution[] = []
  const at = (pos: number) => readings.find((r) => r.sentence.start <= pos && pos < r.sentence.end + 1)?.sentence.index

  const hedges: CautionHit[] = []
  for (const r of readings) {
    if (!r.claim) continue
    const words = [...r.sentence.text.matchAll(HEDGE)].map((m) => m[0])
    if (words.length) hedges.push({ sentence: r.sentence.index, quote: [...new Set(words)].join(', ') })
  }
  if (hedges.length) out.push({ kind: 'hedging', reportId: report.id, note: `${hedges.length} claim${hedges.length === 1 ? ' is' : 's are'} hedged with words like "may" or "could", which lets the report suggest something without stating it.`, hits: hedges })

  const urgent: CautionHit[] = []
  for (const re of URGENCY) for (const m of report.text.matchAll(re)) urgent.push({ sentence: at(m.index), quote: m[0] })
  urgent.push(...capsRuns(report.text).map((h) => ({ ...h, sentence: h.quote.startsWith('[') ? undefined : at(report.text.indexOf(h.quote)) })))
  for (const m of report.text.matchAll(/[!?]{2,}/g)) if (m[0].includes('!')) urgent.push({ sentence: at(m.index), quote: m[0] })
  const bangs = (report.text.match(/!/g) ?? []).length
  if (bangs >= 3 && !urgent.some((u) => u.quote.includes('!'))) urgent.push({ quote: `[${bangs} exclamation marks]` })
  if (urgent.length) out.push({ kind: 'urgency', reportId: report.id, note: "The text uses wording that pushes the reader to act or share quickly, which is common in planted stories.", hits: dedupe(urgent).slice(0, 8) })

  const self: CautionHit[] = []
  for (const m of report.text.matchAll(SELF)) self.push({ sentence: at(m.index), quote: m[0] })
  const own = normName(report.source)
  if (report.source !== NO_SOURCE && own.length >= 3) {
    for (const r of readings) {
      if (r.cls === 'second' && r.hit?.speaker && normName(r.hit.speaker) === own) self.push({ sentence: r.sentence.index, quote: r.hit.match })
    }
  }
  const dom = report.url ? domainOf(report.url) : ''
  if (dom.length >= 5) {
    const i = report.text.toLowerCase().indexOf(dom)
    if (i >= 0) self.push({ sentence: at(i), quote: report.text.slice(i, i + dom.length) })
  }
  if (self.length) out.push({ kind: 'self', reportId: report.id, note: "The report cites itself, which can make it look as if someone else has confirmed it.", hits: dedupe(self) })

  const circ = links.filter((l) => l.kind === 'explicit' && l.circular && l.from === report.id)
  if (circ.length) {
    out.push({
      kind: 'circular',
      reportId: report.id,
      note: `${report.id} cites ${circ.map((l) => l.to).join(', ')}, which lead${circ.length === 1 ? 's' : ''} back to ${report.id}, so neither one adds a separate source.`,
      hits: circ.map((l) => ({ quote: l.quote })),
    })
  }

  const words = wordCount(report.text)
  if (words >= 40 && !DATE.test(report.text)) out.push({ kind: 'no-date', reportId: report.id, note: "We couldn't find a date in the text, so it isn't clear when this was first published.", hits: [{ quote: '[date not given]' }] })
  if (words >= 80 && !BYLINE.test(report.text)) out.push({ kind: 'no-author', reportId: report.id, note: "We couldn't find a byline in the text, so it isn't clear who wrote it.", hits: [{ quote: '[author not given]' }] })
  return out
}

function dedupe(hits: CautionHit[]): CautionHit[] {
  const seen = new Set<string>()
  return hits.filter((h) => {
    const k = `${h.sentence}|${h.quote.toLowerCase()}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
