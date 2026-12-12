// Shared data format for Operation ECHO. See docs/Operation-ECHO-Action-Plan.md.

export type ItemType = 'article' | 'social' | 'email' | 'internal' | 'statement' | 'unknown'
export type Reliability = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'unknown'
export type Level = 'low' | 'moderate' | 'high'
export type Urgency = 'ROUTINE' | 'PRIORITY' | 'IMMEDIATE' | 'FLASH'
export type ReviewDecision = 'unverified' | 'direct' | 'against' | 'denial'

export interface Source {
  name: string
  reliability: Reliability
}

/** One piece of evidence, as the analyst receives it. */
export interface Item {
  id: string
  type: ItemType
  /** ISO 8601, UTC. */
  time: string
  source: Source
  /** Original text, verbatim. */
  text: string
  /** Public address of the item, if it has one. */
  url?: string
  /** Account handle, for social posts. */
  handle?: string
  /** True when the analyst added the item during the session. */
  added?: boolean
  /** Explicit analyst override. An unreviewed document type alone never establishes a claim. */
  firstHand?: boolean
  /** Typed first-hand records have one decision per claim. A missing key means unverified.
   * Case material and programmatic controls omit the map and use the original case rules. */
  review?: Partial<Record<string, ReviewDecision>>
}

/** A relationship between two items. Explicit links are stated in the record. Possible links are machine suggestions. */
export interface Link {
  id: string
  from: string
  to: string
  kind: 'explicit' | 'possible' | 'analyst'
  relation: string
  reason: string
  /** The words in the `from` item that support the link. */
  quote: string
  /** Exact substrings of the `from` text to underline. */
  matches: string[]
  circular?: boolean
}

export interface ClaimDef {
  id: string
  /** Short name, for example "Alleged compromise". */
  short: string
  /** The claim in one sentence. */
  claim: string
  /** Regular expressions. An item that matches one is suggested as a mention of the claim. */
  supportPatterns: string[]
  /** Regular expressions. An item that matches one is suggested as evidence against the claim. Checked first. */
  againstPatterns: string[]
  judgementSupported: string
  judgementUnverified: string
  /** Standing gaps, typed in square brackets. */
  gaps: GapDef[]
}

export interface GapDef {
  /** Name a decision rule can refer to. */
  id?: string
  text: string
  /** The gap closes once a first-hand record supports the claim. */
  closedWhenFirstHand?: boolean
  /** Regular expression. The gap closes once an included item for the claim matches. */
  closedBy?: string
  /** What to print once the gap is closed. */
  closedText?: string
  /** Regular expression. Included items that match are cited beside the gap. */
  cite?: string
}

export interface Gap {
  id?: string
  text: string
  ids: string[]
  open: boolean
}

/**
 * A rule for the recommended action. It reads the evidence, never the analyst's confidence:
 * the analyst can hold any confidence without changing what the record establishes.
 * The first rule whose condition holds is used. A rule with no claim always holds.
 */
export interface DecisionRule {
  claim?: string
  /** 'first-hand': an eligible first-hand record supports the claim. 'gap-closed': the named gap is closed by eligible evidence. */
  requires?: 'first-hand' | 'gap-closed'
  gap?: string
  judgement: string
  nextAction: string
}

export interface Preset {
  id: string
  label: string
  logLabel: string
  /** Use this evidence ID instead of the next free one. Single-item presets only. */
  fixedId?: string
  items: Omit<Item, 'id' | 'time'>[]
}

export interface CaseFile {
  title: string
  organisation: string
  question: string
  urgency: Urgency
  from: string
  to: string
  subject: string
  claims: ClaimDef[]
  decision: DecisionRule[]
  items: Item[]
  presets: Preset[]
}

export interface ClaimMatch {
  claimId: string
  stance: 'for' | 'against'
  /** The words in the item that matched. */
  matched: string
}

export type Role = 'origin' | 'copy' | 'unresolved' | 'against'

export interface Origin {
  id: string
  /** Included mentions that trace to this origin by explicit reference. */
  copies: string[]
  /** Internal report or official statement: a record made by the party itself. */
  firstHand: boolean
  /** False when the analyst has excluded the origin. */
  counted: boolean
}

export interface Confidence {
  level: Level
  by: 'machine' | 'analyst'
  reasons: string[]
}

export interface Finding {
  claimId: string
  short: string
  claim: string
  /** Included items that mention the claim. */
  mentions: string[]
  origins: Origin[]
  tracedOrigins: number
  /** Counted origins that are first-hand records. The claim is supported when there is at least one. */
  firstHand: string[]
  /** Possible links from included mentions. Never merged into an origin. */
  unresolved: Link[]
  unresolvedLinks: number
  /** Included mentions whose every traced origin is excluded. */
  dependOnExcluded: string[]
  against: string[]
  /** Every link between items of this claim, for the trace. */
  links: Link[]
  roles: Record<string, Role>
  /** Excluded items that would otherwise be part of this finding. */
  excluded: string[]
  suggested: Confidence
  confidence: Confidence
  gaps: Gap[]
}

export interface Assessment {
  findings: Finding[]
  judgement: string
  nextAction: string
}
