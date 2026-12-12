import type { Caution, Mark, NamedSource, Next, Reading, Ref, Report, Sentence, Standing, Trace } from './types.ts'
import { CLS_WORDS } from './types.ts'
import { splitSentences } from './sentences.ts'
import { readSentences } from './attribution.ts'
import { reportCautions } from './cautions.ts'
import { collectSources, independentGroups, sameName } from './sources.ts'
import { traceReports } from './trace.ts'

/** An analyst's re-mark of one sentence. */
export interface Remark {
  mark: Mark
  speaker?: string
  at: string
  initials: string
}

/** A reading after any analyst re-mark. `machine` keeps what the rules said. */
export interface Effective extends Reading {
  machine: Reading
  remark?: Remark
}

export interface ReportAnalysis {
  report: Report
  sentences: Sentence[]
  readings: Effective[]
  excluded: boolean
}

export interface Reason {
  text: string
  refs: Ref[]
}

export interface Counts {
  claims: number
  named: number
  anonOrNone: number
  relayed: number
}

export interface Story {
  reports: ReportAnalysis[]
  included: string[]
  first: NamedSource[]
  second: NamedSource[]
  groups: NamedSource[][]
  trace: Trace
  cautions: Caution[]
  standing: Standing
  handling: string
  reasons: Reason[]
  counts: Counts
  next: Next[]
}

export const CAVEAT = "ECHO Check reads how the report is sourced, which is about who it names for each claim, but it can't tell you whether the report is true."

export const HANDLING: Record<Standing, string> = {
  'Corroborated in the text': "This report names at least two independent first-hand sources, so we think it's reasonable to repeat with attribution, although it'd still be worth checking that those sources exist and said what the report says they did.",
  'Single named source': "This report gives one named source for its claims, which isn't enough to treat them as confirmed, so we'd suggest contacting that source before repeating it.",
  'Relayed only': "This report only passes on what other outlets or accounts said and doesn't name anyone with first-hand knowledge, so we wouldn't repeat it as fact until we'd found and read the original.",
  'Anonymous only': "Every source this report gives is unnamed, which is common in honest breaking news but means we can't check any of it, so we wouldn't repeat it as fact until a named source or the original turns up.",
  Unsourced: "This report doesn't say where any of its claims come from, so we wouldn't repeat it as fact until we'd found the original source.",
}

const readCache = new Map<string, { sentences: Sentence[]; readings: Reading[] }>()

/** Sentences and machine readings for one text. Cached by text, since texts never change once filed. */
export function readText(text: string): { sentences: Sentence[]; readings: Reading[] } {
  let hit = readCache.get(text)
  if (!hit) {
    const sentences = splitSentences(text)
    hit = { sentences, readings: readSentences(sentences) }
    if (readCache.size > 200) readCache.clear()
    readCache.set(text, hit)
  }
  return hit
}

export const remarkKey = (reportId: string, sentence: number) => `${reportId}#${sentence}`

function applyRemark(reportId: string, r: Reading, remark?: Remark): Effective {
  if (!remark) return { ...r, machine: r }
  if (remark.mark === 'not-claim') return { ...r, claim: false, machine: r, remark }
  const speaker =
    remark.mark === 'first' || remark.mark === 'second'
      ? remark.speaker?.trim() || (r.hit?.speaker && r.cls === remark.mark ? r.hit.speaker : undefined) || r.hit?.speaker || `[source marked by analyst, ${reportId}.${r.sentence.index + 1}]`
      : undefined
  return {
    ...r,
    claim: true,
    cls: remark.mark,
    inherited: false,
    hit: {
      cls: remark.mark,
      match: r.hit?.match ?? r.sentence.text.slice(0, 60),
      speaker,
      org: remark.mark === 'first' && speaker === r.hit?.speaker ? r.hit?.org : undefined,
      why: `Re-marked by the analyst as ${CLS_WORDS[remark.mark]}.`,
    },
    machine: r,
    remark,
  }
}

/** "Ministry of Health" reads better as "the Ministry of Health"; personal names and handles stay bare. */
const withThe = (name: string) => (/^(the |@|\[)/i.test(name) || !/\b(Ministry|Department|Institute|University|Office|Council|Agency|Board|Committee|Commission|Bank|Court|Police|Service|Authority|Embassy|Trust|Foundation|Society|Association|Government)\b/.test(name) ? name : `the ${name}`)
const short = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n - 3).trimEnd()}...` : s)
const refOf = (reportId: string, r: Reading): Ref => ({ reportId, sentence: r.sentence.index })
export const refText = (r: Ref) => (r.sentence === undefined ? r.reportId : `${r.reportId}.${r.sentence + 1}`)

/** Read every filed report, apply the analyst's marks, trace references and decide the standing. */
export function analyseStory(reports: Report[], excluded: Set<string>, remarks: Record<string, Remark>): Story {
  const analyses: ReportAnalysis[] = reports.map((report) => {
    const { sentences, readings } = readText(report.text)
    return {
      report,
      sentences,
      readings: readings.map((r) => applyRemark(report.id, r, remarks[remarkKey(report.id, r.sentence.index)])),
      excluded: excluded.has(report.id),
    }
  })
  const live = analyses.filter((a) => !a.excluded)
  const included = live.map((a) => a.report.id)

  const { first, second } = collectSources(live.flatMap((a) => a.readings.map((reading) => ({ reportId: a.report.id, reading }))))
  const groups = independentGroups(first)
  const hasFirst = new Set(live.filter((a) => a.readings.some((r) => r.claim && r.cls === 'first')).map((a) => a.report.id))
  const trace = traceReports(
    live.map((a) => a.report),
    (id) => hasFirst.has(id),
  )
  const cautions = live.flatMap((a) => reportCautions(a.report, a.readings, trace.links))

  const claims = live.flatMap((a) => a.readings.filter((r) => r.claim).map((r) => ({ id: a.report.id, r })))
  const counts: Counts = {
    claims: claims.length,
    named: claims.filter((c) => c.r.cls === 'first').length,
    anonOrNone: claims.filter((c) => c.r.cls === 'anon' || c.r.cls === 'none').length,
    relayed: claims.filter((c) => c.r.cls === 'second').length,
  }

  let standing: Standing
  if (groups.length >= 2) standing = 'Corroborated in the text'
  else if (groups.length === 1) standing = 'Single named source'
  else if (second.length) standing = 'Relayed only'
  else if (claims.some((c) => c.r.cls === 'anon')) standing = 'Anonymous only'
  else standing = 'Unsourced'

  const reasons: Reason[] = []
  const list = (s: NamedSource[]) => s.map((x) => x.name).join('; ')
  if (!live.length) reasons.push({ text: reports.length ? 'Every filed report is excluded. [nothing to assess]' : '[no report filed]', refs: [] })
  else if (!claims.length) reasons.push({ text: '[no claim found in the text]', refs: [] })
  if (groups.length >= 2) {
    reasons.push({ text: `The report names ${groups.length} first-hand sources that don't speak for the same organisation, which are ${groups.map((g) => g[0].name).join('; ')}.`, refs: groups.flatMap((g) => g[0].supports.slice(0, 2)) })
  } else if (groups.length === 1) {
    reasons.push({ text: `The only named first-hand source is ${groups[0].map((x) => x.name).join(' / ')}, and every other claim rests on someone else or on nobody.`, refs: groups[0].flatMap((x) => x.supports.slice(0, 3)) })
  }
  for (const g of groups.filter((g) => g.length > 1)) {
    const org = g.find((x) => x.org)?.org
    reasons.push({ text: `${list(g)} speak for the same organisation${org ? `, ${org}` : ''}, so we count them as one source rather than ${g.length}.`, refs: g.flatMap((x) => x.supports.slice(0, 1)) })
  }
  if (!groups.length && second.length) {
    reasons.push({ text: `The report doesn't name anyone with first-hand knowledge and instead passes on what ${list(second)} said.`, refs: second.flatMap((x) => x.supports.slice(0, 2)) })
  }
  const anon = claims.filter((c) => c.r.cls === 'anon')
  if (anon.length) {
    reasons.push({
      text: `${anon.length} claim${anon.length === 1 ? ' rests' : 's rest'} on sources the report doesn't name, for example where it says "${short(anon[0].r.hit?.match ?? '', 50)}".`,
      refs: anon.slice(0, 4).map((c) => refOf(c.id, c.r)),
    })
  }
  const none = claims.filter((c) => c.r.cls === 'none')
  if (none.length) reasons.push({ text: `${none.length} of the ${claims.length} claims don't say where they come from at all.`, refs: none.slice(0, 4).map((c) => refOf(c.id, c.r)) })
  if (live.length >= 2) {
    const t = trace.counts
    reasons.push({ text: `Across the ${t.reports} included reports we traced ${t.tracedOrigins} origin${t.tracedOrigins === 1 ? '' : 's'} and left ${t.unresolvedLinks} link${t.unresolvedLinks === 1 ? '' : 's'} unresolved, so reports that refer back to the same origin are counted once however many there are.`, refs: [] })
  }
  for (const g of trace.origins.filter((o) => o.circular)) reasons.push({ text: `${g.heads.join(', ')} cite each other in a circle, so we count them as one origin.`, refs: g.heads.map((reportId) => ({ reportId })) })
  const remarked = live.flatMap((a) => a.readings.filter((r) => r.remark).map((r) => refOf(a.report.id, r)))
  if (remarked.length) reasons.push({ text: `The analyst has re-marked ${remarked.length} sentence${remarked.length === 1 ? '' : 's'}, and the standing uses those marks instead of the machine's.`, refs: remarked })

  return {
    reports: analyses,
    included,
    first,
    second,
    groups,
    trace,
    cautions,
    standing,
    handling: HANDLING[standing],
    reasons,
    counts,
    next: nextChecks(live, groups, second, trace, cautions, claims),
  }
}

/** What the press officer should check next, generated from the findings. */
function nextChecks(live: ReportAnalysis[], groups: NamedSource[][], second: NamedSource[], trace: Trace, cautions: Caution[], claims: { id: string; r: Effective }[]): Next[] {
  const out: Next[] = []
  const filedBySource = (name: string) => live.find((a) => a.report.source.toLowerCase() === name.toLowerCase())
  for (const g of groups.slice(0, 5)) {
    const refs = g.flatMap((x) => x.supports.slice(0, 2))
    const org = g.find((x) => x.org)?.org
    const people = g.filter((x) => !x.docs.length || x.supports.length > 1).filter((x) => !org || !sameName(x.name, org))
    if (g.every((x) => x.name.startsWith('['))) {
      out.push({ text: 'Find out who the source marked as named by the analyst is, and confirm that they said this.', refs })
      continue
    }
    if (people.length && org) out.push({ text: `Ask ${withThe(org)} to confirm that ${people.map((x) => x.name).join(' and ')} said this, and in these words.`, refs })
    else if (people.length) out.push({ text: `Ask ${withThe(people[0].name)} whether ${withThe(people[0].name) === people[0].name ? 'they' : 'it'} said this, and in these words.`, refs })
    else if (org && !g.some((x) => x.docs.length)) out.push({ text: `Ask ${withThe(org)} whether it said this, and in these words.`, refs })
    for (const x of g.filter((x) => x.docs.length)) out.push({ text: `Get the ${x.docs.join(' and ')} from ${withThe(x.name)} and read ${x.docs.length > 1 || /s$/.test(x.docs[0]) ? 'them' : 'it'} to see whether ${x.docs.length > 1 || /s$/.test(x.docs[0]) ? 'they say' : 'it says'} what the report claims.`, refs: x.supports.slice(0, 3) })
  }
  for (const s of second.slice(0, 5)) {
    const filed = filedBySource(s.name)
    out.push({
      text: filed ? `Read ${filed.report.id}, the ${s.name} report this relies on, and check how that one is sourced.` : `Find the original ${s.name} report and check how it is sourced.`,
      refs: [...s.supports.slice(0, 3), ...(filed ? [{ reportId: filed.report.id }] : [])],
    })
  }
  const anon = claims.filter((c) => c.r.cls === 'anon')
  if (anon.length) out.push({ text: `Ask the outlet who its unnamed sources are, or at least how they'd know, or find a named source for "${short(anon[0].r.sentence.text)}".`, refs: anon.slice(0, 3).map((c) => refOf(c.id, c.r)) })
  for (const c of claims.filter((c) => c.r.cls === 'none').slice(0, 3)) out.push({ text: `Find out where the claim "${short(c.r.sentence.text)}" comes from, since the report doesn't say.`, refs: [refOf(c.id, c.r)] })
  for (const g of trace.origins.filter((o) => o.circular)) out.push({ text: `${g.heads.join(' and ')} cite each other, so look for a version of the story that was published before any of them.`, refs: g.heads.map((reportId) => ({ reportId })) })
  for (const l of trace.links.filter((l) => l.kind === 'possible').slice(0, 3)) out.push({ text: `Compare ${l.from} with ${l.to}, since they share a run of wording, and work out which was published first.`, refs: [{ reportId: l.from }, { reportId: l.to }] })
  for (const c of cautions.filter((c) => c.kind === 'no-date')) out.push({ text: `Find out when ${c.reportId} was first published, since the text doesn't give a date. [date not given]`, refs: [{ reportId: c.reportId }] })
  for (const c of cautions.filter((c) => c.kind === 'no-author')) out.push({ text: `Find out who wrote ${c.reportId}, since the text doesn't give a byline. [author not given]`, refs: [{ reportId: c.reportId }] })
  if (live.length && !trace.origins.length) out.push({ text: '[earliest version not established]', refs: [] })
  return out
}

/**
 * The reading of one report on its own: standing, counts, sources, reasons and next checks for that
 * report only, so a pasted article is never pooled with an example filed earlier. Cautions keep the
 * cross-report ones (circular references) found in the full story. The full story's trace is kept.
 */
export function focusStory(full: Story, reportId: string | undefined, remarks: Record<string, Remark>): Story | undefined {
  const a = full.reports.find((x) => x.report.id === reportId)
  if (!a) return undefined
  const one = analyseStory([a.report], new Set(), remarks)
  const cross = a.excluded ? [] : full.cautions.filter((c) => c.reportId === a.report.id && c.kind === 'circular')
  return { ...one, reports: [{ ...one.reports[0], excluded: a.excluded }], cautions: [...one.cautions, ...cross], trace: full.trace }
}
