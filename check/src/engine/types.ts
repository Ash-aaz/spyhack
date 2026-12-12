/** A text filed for checking. Immutable once filed. */
export interface Report {
  id: string
  /** As typed, or "[source not given]". */
  source: string
  /** Address or URL, may be empty. */
  url: string
  text: string
  /** True when it came from the built-in fictional examples. */
  example?: boolean
  /** How the text arrived. Pasted text is read by the rules alone; a link or a file was read by the model first. */
  origin?: 'pasted' | 'link' | 'media'
  /** What the model said about a link or file, shown as a model mark and never used by the rules. */
  extracted?: {
    description: string
    title?: string
    publisher?: string
    date?: string
    notes: string[]
    model?: string
    caption?: string
    mime?: string
    /** A small JPEG data URL for images, made in the browser. */
    thumb?: string
  }
}

export const NO_SOURCE = '[source not given]'

/** How a claim is attributed. */
export type Cls = 'first' | 'second' | 'anon' | 'none'

/** Analyst choices include "not a claim". */
export type Mark = Cls | 'not-claim'

export const CLS_WORDS: Record<Mark, string> = {
  first: 'first-hand named',
  second: 'second-hand named',
  anon: 'anonymous',
  none: 'no source given',
  'not-claim': 'not a claim',
}

export const CLS_TAG: Record<Mark, string> = {
  first: 'NAMED',
  second: 'RELAYED',
  anon: 'ANON',
  none: 'NONE',
  'not-claim': 'NOT A CLAIM',
}

export interface Sentence {
  index: number
  text: string
  /** Offsets into the report text. text === report.text.slice(start, end). */
  start: number
  end: number
}

/** One rule that fired on a sentence, with the words it rests on. */
export interface Hit {
  cls: Cls
  /** The exact words matched, as they appear in the sentence. */
  match: string
  /** Why this rule gives this class, in a sentence. */
  why: string
  /** For first and second: who is named. */
  speaker?: string
  /** For first: the organisation a person speaks for, if stated. */
  org?: string
  /** For a named document: the kind of document ("minutes", "report"). */
  doc?: string
}

export interface Reading {
  sentence: Sentence
  claim: boolean
  /** Why it is or is not counted as a claim. */
  claimWhy: string
  cls: Cls
  /** The rule that decided the class. Undefined for "none". */
  hit?: Hit
  /** Other rules that also fired. */
  also: Hit[]
  /** True when the class comes from the previous sentence's named speaker. */
  inherited?: boolean
}

export type CautionKind = 'hedging' | 'urgency' | 'self' | 'circular' | 'no-date' | 'no-author'

export const CAUTION_WORDS: Record<CautionKind, string> = {
  hedging: 'Hedging',
  urgency: 'Urgency or pressure',
  self: 'Self-confirmation',
  circular: 'Circular reference',
  'no-date': 'No date',
  'no-author': 'No named author',
}

export interface CautionHit {
  /** Sentence index, if the caution sits in one sentence. */
  sentence?: number
  quote: string
}

export interface Caution {
  kind: CautionKind
  reportId: string
  note: string
  hits: CautionHit[]
}

/** A reference to a report or one of its sentences. */
export interface Ref {
  reportId: string
  sentence?: number
}

export interface NamedSource {
  name: string
  kind: 'first' | 'second'
  org?: string
  /** Kinds of document cited from this source, if any. */
  docs: string[]
  supports: Ref[]
}

export interface Link {
  from: string
  to: string
  kind: 'explicit' | 'possible'
  /** What kind of reference: address, domain, names, repost. */
  relation: string
  reason: string
  /** The words in `from` that support it. */
  quote: string
  circular?: boolean
}

export interface TraceMember {
  reportId: string
  depth: number
  /** The link that ties it to the report above it. */
  via?: Link
}

export interface OriginGroup {
  /** The origin report, or the reports in a circle. */
  heads: string[]
  circular: boolean
  /** Why the head counts as an origin. */
  reason: string
  copies: TraceMember[]
}

export interface Trace {
  links: Link[]
  origins: OriginGroup[]
  unresolved: { reportId: string; reason: string; possible: Link[] }[]
  counts: { reports: number; tracedOrigins: number; unresolvedLinks: number }
}

export type Standing = 'Corroborated in the text' | 'Single named source' | 'Relayed only' | 'Anonymous only' | 'Unsourced'

export const STANDINGS: Standing[] = ['Corroborated in the text', 'Single named source', 'Relayed only', 'Anonymous only', 'Unsourced']

export interface Next {
  text: string
  refs: Ref[]
}

export type Level = 'low' | 'moderate' | 'high'
