import type { Story } from './analyse.ts'
import type { VerifyResult } from '../lib/model.ts'
import { sameName } from './sources.ts'

/** A web check the analyst ran, stored in the log so replay and undo are exact. */
export interface Verification {
  reportId: string
  claim: string
  model: string
  result: VerifyResult
  at: string
  initials: string
}

export type Outcome = 'repeat' | 'hold' | 'rebut'

export interface Decision {
  outcome: Outcome
  words: string
  reason: string
}

export const SOURCE_WORDS = { found: 'we found this source reported saying this', different: 'we found this source, but not saying this', not_found: "we couldn't find this source in news headlines or Wikipedia" } as const
export const CLAIM_WORDS = { supported: 'supported by what the search found', disputed: 'disputed by what the search found', not_found: 'not found in the search' } as const

const HOLD_AFTER_SEARCH = "We'd hold this for now, since the model's web search couldn't confirm every named source, and that's worth resolving with the sources directly before repeating it."

/** The verification result for one named source, matched by name. */
export function resultFor(v: Verification | undefined, name: string | undefined) {
  if (!v || !name) return undefined
  return v.result.sources.find((s) => sameName(s.name, name))
}

/** The model's search adds reasons and can lower the handling, but it never changes a sentence's class or the standing. */
export function applyVerification(story: Story, v: Verification | undefined): Story & { modelReasons: string[]; handlingLowered: boolean } {
  if (!v) return { ...story, modelReasons: [], handlingLowered: false }
  const srcs = v.result.sources ?? []
  const found = srcs.filter((s) => s.status === 'found')
  const missing = srcs.filter((s) => s.status === 'not_found')
  const different = srcs.filter((s) => s.status === 'different')
  const parts = [`found ${found.length} reported saying this`]
  if (missing.length) parts.push(`couldn't find ${missing.length === 1 ? missing[0].name : `${missing.length} of them`} at all`)
  if (different.length) parts.push(`found ${different.length === 1 ? different[0].name : `${different.length} of them`}, but not saying this`)
  const where = v.result.searched?.where ?? 'news headlines and Wikipedia'
  const reasons = [
    srcs.length
      ? `We searched ${where} for the ${srcs.length} named source${srcs.length === 1 ? '' : 's'} and ${parts.join(', and ')}.`
      : `We searched ${where} for the main claim, since the report names no first-hand source to look for.`,
    `The main claim was ${CLAIM_WORDS[v.result.claim?.status ?? 'not_found']}.`,
    ...(v.result.searched && !v.result.searched.reached ? ["The search pages couldn't be reached, so these results may be empty for that reason alone."] : []),
    "Not being found there doesn't prove a source is invented, since many real people and organisations never appear in headlines or on Wikipedia.",
  ]
  const lower = (missing.length > 0 || different.length > 0) && (story.standing === 'Corroborated in the text' || story.standing === 'Single named source')
  return { ...story, handling: lower ? HOLD_AFTER_SEARCH : story.handling, modelReasons: reasons, handlingLowered: lower }
}

/** One plain outcome for the press officer. Rebut is used only when the search found the claim disputed. */
export function decide(story: Story, v: Verification | undefined): Decision {
  if (v?.result.claim?.status === 'disputed') {
    return { outcome: 'rebut', words: 'Rebut', reason: `The model's web search found the main claim disputed (${v.result.claim.evidence || 'no evidence sentence given'}), so we'd prepare a rebuttal, but we'd read the linked sources ourselves before saying anything publicly.` }
  }
  const bad = v?.result.sources.some((s) => s.status !== 'found')
  if (story.standing === 'Corroborated in the text' && !bad) {
    return { outcome: 'repeat', words: 'Repeat with attribution', reason: 'The report names at least two independent first-hand sources, so we think it can be repeated as long as we say who it comes from.' }
  }
  const why =
    bad && (story.standing === 'Corroborated in the text' || story.standing === 'Single named source')
      ? "the model's web search couldn't confirm every named source"
      : story.standing === 'Single named source'
        ? 'it rests on a single named source'
        : story.standing === 'Relayed only'
          ? 'it only passes on other outlets'
          : story.standing === 'Anonymous only'
            ? 'its sources are all unnamed'
            : "it doesn't say where its claims come from"
  return { outcome: 'hold', words: 'Hold', reason: `We'd hold this rather than repeat it, since ${why}.` }
}

/** What we send for a web check: the main claim (the first claim sentence) and up to 5 named first-hand sources. */
export function verifyPayload(story: Story): { task: 'verify'; claim: string; sources: { name: string; sentence: string }[] } | undefined {
  const a = story.reports[0]
  if (!a) return undefined
  const main = a.readings.find((r) => r.claim)
  if (!main) return undefined
  const text = (i?: number) => (i === undefined ? '' : (a.readings[i]?.sentence.text ?? ''))
  return {
    task: 'verify',
    claim: main.sentence.text,
    sources: story.first.slice(0, 5).map((s) => ({ name: s.name, sentence: text(s.supports[0]?.sentence) })),
  }
}
