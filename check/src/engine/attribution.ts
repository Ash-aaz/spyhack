import type { Cls, Hit, Reading, Sentence } from './types.ts'
import { wordCount } from './sentences.ts'

/* ------------------------------------------------------------------ */
/* Word lists. Every list is closed and visible: nothing is learned.   */
/* ------------------------------------------------------------------ */

const SPEECH = new Set(
  (
    'said says say told tells confirmed confirms announced announces stated states wrote writes added adds explained explains ' +
    'noted notes insisted insists warned warns claimed claims argued argues testified testifies denied denies acknowledged acknowledges ' +
    'admitted admits revealed reveals reported reports posted tweeted declared declares disclosed discloses estimated estimates ' +
    'predicted predicts emphasised emphasized stressed stresses maintained maintains conceded concedes responded replied commented ' +
    'recalled cautioned urged alleged alleges published found showed concluded concludes indicated certified ruled'
  ).split(' '),
)

/** Verbs that can follow the quote or clause they report: "...," said Dana Reeve. */
const INVERTIBLE = new Set('said says added adds wrote writes confirmed announced stated explained noted insisted warned claimed argued continued replied responded told asked'.split(' '))

/** Verbs a news outlet uses when relaying. If the speaker is an outlet, the sentence is second-hand. */
const PRONOUNS = new Set('he she they it we i you this that these those there who which one his her their its our'.split(' '))

/** Unnamed groups. As a speaker, they make the attribution anonymous. */
const GENERIC = new Set(
  (
    'officials official sources source experts expert analysts analyst critics residents witnesses people insiders insider observers ' +
    'scientists researchers doctors police authorities diplomats others locals users commentators campaigners activists reports rumours ' +
    'rumors staff employees workers someone somebody everyone many some several most investigators prosecutors lawyers economists ' +
    'officers soldiers troops medics nurses teachers parents students neighbours neighbors friends relatives family members spokespeople ' +
    'government governments ministers administration agencies regulators observers authorities intelligence security military'
  ).split(' '),
)

/** Back-references to a speaker named earlier: "the company said", "the ministry said". */
const BACKREF_NOUNS = new Set(
  'company firm union ministry department institute agency council government university group organisation organization office board committee commission bank service authority club party embassy trust foundation charity hospital court school force spokesperson spokesman spokeswoman minister secretary director chairman chairwoman chair president'.split(
    ' ',
  ),
)

/** People inside an organisation who are not named. "a source at the Ministry". */
const ANON_NOUNS = new Set(
  'source sources official officials insider insiders person people employee employees staff staffer staffers worker workers someone aide aides member members diplomat diplomats adviser advisers advisor advisors contact contacts whistleblower whistle-blower individual individuals colleague colleagues friend friends relative relatives associate associates one'.split(
    ' ',
  ),
)

const ROLE_NOUNS = new Set(
  'spokesperson spokesman spokeswoman spokespeople press office statement director chief head minister secretary president chairman chairwoman chair founder ceo executive officer commissioner governor mayor leader editor manager professor dean registrar superintendent inspector commander general counsel lawyer attorney treasurer clerk'.split(
    ' ',
  ),
)

const DOC_NOUNS = new Set(
  'report reports figures data court filing filings minutes statement statements document documents letter letters memo memos memorandum study survey records record transcript transcripts audit accounts budget paper papers review inquiry dossier bulletin notice release press-release analysis assessment register registry ledger log logs order judgment judgement ruling testimony evidence submission briefing'.split(
    ' ',
  ),
)

/** Words that join parts of a name: "Ministry of Health", "Bank of England". */
const CONNECTORS = new Set('of the for and de du da van von al bin la le on & y der den'.split(' '))

/** Capitalised only because they start a sentence or are not names. */
const STARTERS = new Set(
  (
    'the a an in on at by for to from with and but or so yet yesterday today tonight tomorrow earlier later meanwhile however also ' +
    'last this that these those then now still separately additionally moreover furthermore instead indeed while when after before since ' +
    'although though if as speaking writing asked mr mrs ms dr prof breaking update updated exclusive urgent watch read more news'
  ).split(' '),
)

/** Parts of a name that mark a news outlet. A speaker with one of these relays rather than witnesses. */
const OUTLET_WORDS = new Set(
  (
    'times post news herald gazette dispatch journal telegraph guardian tribune chronicle observer express mail mirror standard ' +
    'independent courier sun star record press wire reuters ap afp bloomberg bbc cnn sky itv tv radio television magazine review daily weekly ' +
    'monitor bulletin agency blog channel network broadcasting broadcaster online today insider sentinel examiner inquirer ledger leader echo ' +
    'argus advertiser courant pravda izvestia tass ria xinhua interfax newswire newsletter podcast substack telegram facebook twitter youtube tiktok ' +
    'instagram reddit forum gazeta zeitung tageblatt nouvelles quotidien diario'
  ).split(' '),
)

const FILLERS = new Set(
  'has had have also later earlier previously again publicly separately then first yesterday today tonight recently repeatedly once since now has already reportedly'.split(' '),
)
// "reportedly" is deliberately removed below: between a name and a verb it makes the attribution anonymous.
FILLERS.delete('reportedly')

const DAYS = new Set('monday tuesday wednesday thursday friday saturday sunday'.split(' '))
const DATE_WORDS = new Set([...DAYS, ...'january february march april may june july august september october november december'.split(' ')])

/* ------------------------------------------------------------------ */
/* Tokens                                                              */
/* ------------------------------------------------------------------ */

interface Tok {
  t: string
  lo: string
  start: number
  end: number
  word: boolean
}

const TOKEN_RE =
  /https?:\/\/[^\s<>"”]+|www\.[^\s<>"”]+|@[\p{L}\p{N}_]+|(?:Mr|Mrs|Ms|Dr|Prof|Gen|Col|Lt|Sgt|Capt|Gov|Sen|Rep|Rev|St)\.|(?:\p{L}\.){2,}|\p{Lu}\.(?=\s)|[\p{L}\p{N}](?:[\p{L}\p{N}-]|['’](?=\p{L}))*|[^\s\p{L}\p{N}]/gu

export function tokenize(s: string): Tok[] {
  const out: Tok[] = []
  for (const m of s.matchAll(TOKEN_RE)) {
    const t = m[0]
    out.push({ t, lo: t.toLowerCase(), start: m.index, end: m.index + t.length, word: /[\p{L}\p{N}@]/u.test(t[0]) })
  }
  return out
}

const isCap = (k: Tok | undefined) => !!k && k.word && /^[\p{Lu}@]/u.test(k.t)
const isPossessive = (k: Tok) => /['’]s$/i.test(k.t) || /s['’]$/.test(k.t)
const stripPoss = (s: string) => s.replace(/['’]s$/i, '').replace(/(s)['’]$/, '$1')
const bareLo = (k: Tok) => stripPoss(k.lo)

/** Is this a capitalised name word, not a sentence starter or generic noun on its own? */
function nameWord(k: Tok | undefined): boolean {
  if (!k || !isCap(k)) return false
  return true
}

export interface Name {
  text: string
  /** Token range [from, to). */
  from: number
  to: number
}

/** Clean a run of capitalised tokens into a name, or undefined if nothing name-like is left. */
function cleanName(toks: Tok[], from: number, to: number, sentenceStart: number): Name | undefined {
  let a = from
  // Drop leading starters and connectors ("Yesterday", "The", "In").
  while (a < to && (CONNECTORS.has(toks[a].lo) || DATE_WORDS.has(toks[a].lo) || (STARTERS.has(toks[a].lo) && (a === sentenceStart || toks[a].lo === 'the' || toks[a].lo === 'a' || toks[a].lo === 'an')))) a++
  let b = to
  while (b > a && CONNECTORS.has(toks[b - 1].lo)) b--
  if (a >= b) return undefined
  const words = toks.slice(a, b)
  const meaningful = words.filter((w) => isCap(w) && !CONNECTORS.has(w.lo))
  if (!meaningful.length) return undefined
  if (meaningful.every((w) => GENERIC.has(bareLo(w)) || PRONOUNS.has(bareLo(w)) || STARTERS.has(bareLo(w)))) return undefined
  const text = words
    .map((w) => w.t)
    .join(' ')
    .replace(/\s+([,.])/g, '$1')
  return { text: stripPoss(text), from: a, to: b }
}

/** The name that ends at token `end` (exclusive), reading leftwards. */
function nameEndingAt(toks: Tok[], end: number, sentenceStart = 0): Name | undefined {
  let j = end - 1
  if (j < 0 || !nameWord(toks[j])) return undefined
  // A possessive may only be the last word of the name.
  let from = j
  while (from - 1 >= 0) {
    const p = toks[from - 1]
    if (nameWord(p) && !isPossessive(p)) {
      from--
      continue
    }
    if (CONNECTORS.has(p.lo) && from - 2 >= 0 && nameWord(toks[from - 2]) && !isPossessive(toks[from - 2])) {
      from--
      continue
    }
    break
  }
  return cleanName(toks, from, end, sentenceStart)
}

/** The first name that starts at or after token `start` within `limit` tokens. */
function nameStartingFrom(toks: Tok[], start: number, limit = 10): Name | undefined {
  for (let i = start; i < Math.min(toks.length, start + limit); i++) {
    const k = toks[i]
    if (!k.word && k.t !== ',' && k.t !== "'" && k.t !== '’') {
      if ('.;:!?'.includes(k.t)) return undefined
      continue
    }
    if (!nameWord(k)) continue
    let to = i + 1
    while (to < toks.length) {
      if (isPossessive(toks[to - 1])) break
      if (nameWord(toks[to])) {
        to++
        continue
      }
      if (CONNECTORS.has(toks[to].lo) && nameWord(toks[to + 1])) {
        to++
        continue
      }
      break
    }
    const n = cleanName(toks, i, to, -1)
    if (n) return n
    i = to - 1
  }
  return undefined
}

export function isOutlet(name: string): boolean {
  if (/^@/.test(name) || /\.[a-z]{2,}(\/|$)/i.test(name)) return true
  const words = name.toLowerCase().replace(/['’]s\b/g, '').split(/[\s-]+/)
  return words.some((w) => OUTLET_WORDS.has(w))
}

/** Split "Dana Reeve of the Northbridge Institute" into a speaker and an organisation. */
function splitOrg(name: string): { speaker: string; org?: string } {
  const m = /^(.+?) (?:of|at|from) (?:the )?(.+)$/.exec(name)
  if (!m) return { speaker: name }
  const left = m[1].split(' ')
  const head = left[left.length - 1].toLowerCase()
  const ORG_HEADS =
    'ministry department institute university college bank council office board committee commission agency bureau society association federation union court house chamber academy foundation trust service school centre center authority league party embassy mission command corps group republic kingdom state states secretary minister director president chair head governor mayor professor speaker chancellor friends museum hospital library port city fund organisation organization programme program'.split(
      ' ',
    )
  if (ORG_HEADS.includes(head) || left.length > 3) return { speaker: name }
  return { speaker: m[1], org: m[2] }
}

/* ------------------------------------------------------------------ */
/* Sentence rules                                                      */
/* ------------------------------------------------------------------ */

/** A hit with its position in the sentence, used to decide which attribution governs. */
interface PHit extends Hit {
  at: number
  /** Set when the speaker is a pronoun or a role that refers back to an earlier speaker. */
  backref?: 'pronoun' | 'noun'
}

const slice = (s: string, toks: Tok[], a: number, b: number) => s.slice(toks[a].start, toks[Math.max(a, b - 1)].end)

/** Look left from token `i` past fillers ("has", "also", "on Tuesday"). Returns the index just after the speaker phrase. */
function skipFillersLeft(toks: Tok[], i: number): number {
  let j = i
  for (let guard = 0; guard < 4 && j > 0; guard++) {
    const p = toks[j - 1]
    if (FILLERS.has(p.lo)) {
      j--
      continue
    }
    if (DAYS.has(p.lo) && toks[j - 2]?.lo === 'on') {
      j -= 2
      continue
    }
    if (/^(week|month|night|year|weekend)$/.test(p.lo) && toks[j - 2]?.lo === 'last') {
      j -= 2
      continue
    }
    break
  }
  return j
}

/** Find an anonymous noun in the few tokens before `pos`: "a source at [the Ministry]". */
function anonNounBefore(toks: Tok[], pos: number): Tok | undefined {
  for (let j = pos - 1; j >= Math.max(0, pos - 5); j--) {
    const k = toks[j]
    if (!k.word) return undefined
    if (/^spokes/.test(k.lo)) return undefined
    if (ANON_NOUNS.has(k.lo) && k.lo !== 'one') return k
    if (!/^(a|an|the|at|in|from|with|close|to|within|inside|for|of|senior|junior|former|current|unnamed|anonymous|familiar|knowledge|several|two|three|some|government|ministry|department|intelligence|security)$/.test(k.lo)) return undefined
  }
  return undefined
}

/** Rule family 1: a speaker before a speech verb. "Dana Reeve said", "a spokesperson for the Ministry of Health told". */
function speakerBefore(s: string, toks: Tok[], v: number): PHit | undefined {
  const verb = toks[v]
  let end = skipFillersLeft(toks, v)
  // Appositive between commas: "Dana Reeve, the company's chief executive, said".
  let appositive: string | undefined
  if (toks[end - 1]?.t === ',') {
    let c = end - 2
    while (c >= 0 && toks[c].t !== ',' && end - c < 16 && !'.;:"“”'.includes(toks[c].t)) c--
    if (c >= 0 && toks[c].t === ',' && c < end - 2) {
      appositive = slice(s, toks, c + 1, end - 1)
      end = c
    } else {
      return undefined
    }
  }
  const prev = toks[end - 1]
  if (!prev) return undefined
  const matchFrom = (i: number) => slice(s, toks, i, v + 1)

  // Pronoun: "she said". Resolved later against the previous named speaker.
  if (PRONOUNS.has(prev.lo) && ['he', 'she', 'they', 'we', 'i'].includes(prev.lo)) {
    return { cls: 'anon', match: matchFrom(end - 1), why: "The speaker is only given as a pronoun, and there's no named speaker just before it for the pronoun to refer to.", at: prev.start, backref: 'pronoun' }
  }

  if (prev.word && !isCap(prev)) {
    const lo = bareLo(prev)
    // Role words: "a Ministry of Health spokesperson said", "the institute's director said".
    if (ROLE_NOUNS.has(lo)) {
      let r = end - 1
      while (r > 0 && toks[r - 1].word && !isCap(toks[r - 1]) && /^(senior|chief|deputy|acting|interim|press|executive|official|vice|assistant|general|managing|new|former|its|their|his|her)$/.test(toks[r - 1].lo)) r--
      const owner = nameEndingAt(toks, r)
      const anon = owner && anonNounBefore(toks, owner.from)
      if (owner && !anon && !/^(former)$/.test(toks[r]?.lo ?? '')) {
        const outlet = isOutlet(owner.text)
        return {
          cls: outlet ? 'second' : 'first',
          match: matchFrom(owner.from),
          speaker: owner.text,
          org: owner.text,
          why: outlet
            ? `A named outlet's ${prev.t} is speaking, so the report is passing on what that outlet said.`
            : `A ${prev.t} speaks for a named organisation, ${owner.text}, which we count as a first-hand source since the organisation can be asked to confirm it.`,
          at: toks[owner.from].start,
        }
      }
      // "a spokesperson for the Ministry said" is caught by the name rule below; a bare role refers back.
      return { cls: 'anon', match: matchFrom(r), why: `The speaker is only described by their role ("${slice(s, toks, r, end)}"), and no one has been named earlier in the report for that role to refer to.`, at: toks[r].start, backref: 'noun' }
    }
    if (GENERIC.has(lo)) {
      let r = end - 1
      while (r > 0 && toks[r - 1].word && toks[r - 1].lo !== 'the' && /^[\p{L}-]+$/u.test(toks[r - 1].t) && end - r < 4 && !SPEECH.has(toks[r - 1].lo)) r--
      return { cls: 'anon', match: matchFrom(r), why: `The speaker is an unnamed group ("${prev.t}"), so there's nobody specific we could go back to and check with.`, at: toks[r].start }
    }
    // "the RMT union said", "the Acme company said": a named organisation with a common noun.
    const owner = BACKREF_NOUNS.has(lo) ? nameEndingAt(toks, end - 1) : undefined
    if (owner && !anonNounBefore(toks, owner.from)) {
      const full = `${owner.text} ${prev.t}`
      const outlet = isOutlet(owner.text)
      return { cls: outlet ? 'second' : 'first', match: matchFrom(owner.from), speaker: full, org: full, why: outlet ? `${full} is a news outlet, so the report is passing on what it published rather than speaking first-hand.` : `The report names ${full} as the source ("${verb.t}"), which is an organisation we could contact.`, at: toks[owner.from].start }
    }
    if (BACKREF_NOUNS.has(lo) && toks[end - 2]?.lo === 'the') {
      return { cls: 'anon', match: matchFrom(end - 2), why: `The speaker is "the ${prev.t}", which isn't named in this sentence and doesn't match anyone named earlier in the report.`, at: toks[end - 2].start, backref: 'noun' }
    }
    return undefined
  }

  const name = nameEndingAt(toks, end)
  if (!name) {
    if (isCap(prev) && GENERIC.has(bareLo(prev))) {
      return { cls: 'anon', match: matchFrom(end - 1), why: `The speaker is an unnamed group ("${prev.t}"), so there's nobody specific we could go back to and check with.`, at: prev.start }
    }
    return undefined
  }
  const anon = anonNounBefore(toks, name.from)
  if (anon) {
    const from = toks.indexOf(anon)
    return {
      cls: 'anon',
      match: matchFrom(Math.max(0, from - 1)),
      why: `The organisation is named (${name.text}), but the person speaking for it isn't ("${anon.t}"), so we can't check who said it.`,
      org: name.text,
      at: toks[Math.max(0, from - 1)].start,
    }
  }
  const outlet = isOutlet(name.text)
  if (outlet) {
    return { cls: 'second', match: matchFrom(name.from), speaker: name.text, why: `${name.text} is a news outlet or account, so "${verb.t}" here means the report is passing on what that outlet published.`, at: toks[name.from].start }
  }
  const split = splitOrg(name.text)
  let org = split.org
  if (!org && appositive) {
    const at = tokenize(appositive)
    const n = nameStartingFrom(at, 0, 16)
    if (n && n.text !== split.speaker) org = n.text
  }
  return {
    cls: 'first',
    match: matchFrom(name.from),
    speaker: split.speaker,
    org,
    why: `The report names ${split.speaker} as the person who said this ("${verb.t}"), which is a first-hand source we could contact.`,
    at: toks[name.from].start,
  }
}

/** Rule family 2: inverted order after a quote or clause. ', said Dana Reeve.' */
function speakerAfter(s: string, toks: Tok[], v: number): PHit | undefined {
  const before = toks[v - 1]
  if (!before || !(before.t === ',' || '"”’\''.includes(before.t))) return undefined
  if (!INVERTIBLE.has(toks[v].lo)) return undefined
  let stop = v + 1
  while (stop < toks.length && stop - v < 14 && !'.;:!?"“”'.includes(toks[stop].t)) stop++
  const span = toks.slice(v + 1, stop)
  if (!span.length) return undefined
  const first = span[0]
  if (['he', 'she', 'they', 'we', 'i'].includes(first.lo)) {
    return { cls: 'anon', match: slice(s, toks, v, v + 2), why: "The speaker is only given as a pronoun, and there's no named speaker just before it for the pronoun to refer to.", at: toks[v].start, backref: 'pronoun' }
  }
  const name = nameStartingFrom(toks, v + 1, stop - v - 1)
  const anonIdx = span.findIndex((k) => ANON_NOUNS.has(k.lo) && k.lo !== 'one')
  const nameIdx = name ? name.from - (v + 1) : -1
  if (anonIdx >= 0 && (nameIdx < 0 || anonIdx < nameIdx) && !span.slice(0, anonIdx).some((k) => /^spokes/.test(k.lo))) {
    return {
      cls: 'anon',
      match: slice(s, toks, v, v + 2 + anonIdx),
      why: name ? `The organisation is named (${name.text}), but the person speaking for it isn't, so we can't check who said it.` : "The speaker isn't named, so there's nobody specific we could check with.",
      org: name?.text,
      at: toks[v].start,
    }
  }
  if (name) {
    const m = slice(s, toks, v, name.to)
    if (isOutlet(name.text)) return { cls: 'second', match: m, speaker: name.text, why: `${name.text} is a news outlet or account, so the report is passing on what it published rather than speaking first-hand.`, at: toks[v].start }
    // "said Dana Reeve, a spokesperson for the Ministry of Health"
    let org: string | undefined
    const rest = nameStartingFrom(toks, name.to, stop - name.to)
    if (rest && toks.slice(name.to, rest.from).some((k) => ROLE_NOUNS.has(k.lo) || /^spokes/.test(k.lo))) org = rest.text
    const lead = span.slice(0, Math.max(0, nameIdx))
    const forOrg = lead.some((k) => /^spokes|^director|^head|^chief/.test(k.lo))
    const split = splitOrg(name.text)
    return {
      cls: 'first',
      match: rest && org ? slice(s, toks, v, rest.to) : m,
      speaker: split.speaker,
      org: forOrg ? name.text : (org ?? split.org),
      why: forOrg ? `A spokesperson speaks for a named organisation, ${name.text}, which we count as a first-hand source since the organisation can be asked to confirm it.` : `The report names ${split.speaker} as the person who said this, which is a first-hand source we could contact.`,
      at: toks[v].start,
    }
  }
  if (GENERIC.has(first.lo) || (first.lo === 'the' && span[1] && (GENERIC.has(span[1].lo) || BACKREF_NOUNS.has(span[1].lo)))) {
    const generic = GENERIC.has(first.lo) || GENERIC.has(span[1]?.lo ?? '')
    return {
      cls: 'anon',
      match: slice(s, toks, v, v + (first.lo === 'the' ? 3 : 2)),
      why: generic ? "The speaker is an unnamed group, so there's nobody specific we could check with." : "The speaker isn't named in this sentence and doesn't match anyone named earlier.",
      at: toks[v].start,
      backref: generic ? undefined : 'noun',
    }
  }
  return undefined
}

/** Rule family 3: "according to ...". */
function accordingTo(s: string, toks: Tok[], i: number): PHit | undefined {
  // toks[i] = according, toks[i+1] = to
  const startTok = i + 2
  let stop = startTok
  while (stop < toks.length && stop - startTok < 14 && !'.;:!?'.includes(toks[stop].t)) stop++
  const span = toks.slice(startTok, stop)
  if (!span.length) return undefined
  const at = toks[i].start
  const m = (b: number) => slice(s, toks, i, Math.min(b, toks.length))
  const lead = span.filter((k) => k.word).slice(0, 4)
  const anonLead = lead.findIndex((k) => ANON_NOUNS.has(k.lo) || /^(reports|rumou?rs|unconfirmed|claims|insiders?|those|someone|many|some|people|observers|experts|analysts|critics)$/.test(k.lo))
  const name = nameStartingFrom(toks, startTok, stop - startTok)
  const nameRel = name ? name.from - startTok : 99
  if (anonLead >= 0 && toks.indexOf(lead[anonLead]) - startTok < nameRel && !(lead[0]?.lo === 'a' && /^spokes/.test(lead[1]?.lo ?? ''))) {
    return { cls: 'anon', match: m(toks.indexOf(lead[anonLead]) + 1), why: name ? `The organisation is named (${name.text}), but the person isn't, so we can't check who said it.` : "The source after \"according to\" isn't named, so we can't check it.", org: name?.text, at }
  }
  // Documents seen by an outlet: the document itself is not identified.
  const seen = span.findIndex((k, n) => /^(seen|obtained|leaked)$/.test(k.lo) && /^(by|to)$/.test(span[n + 1]?.lo ?? ''))
  if (seen >= 0 && seen < nameRel) {
    return { cls: 'anon', match: m(startTok + seen + 2), why: "The document isn't identified, since the report only says someone has seen or obtained it, so we can't go and read it ourselves.", at }
  }
  if (name) {
    const outlet = isOutlet(name.text)
    const docWord = span.slice(0, nameRel).find((k) => DOC_NOUNS.has(k.lo))
    return {
      cls: outlet ? 'second' : 'first',
      match: m(name.to),
      speaker: name.text,
      org: splitOrg(name.text).org,
      doc: docWord?.lo,
      why: outlet
        ? `"According to" names a news outlet or account, ${name.text}, so the report is passing on what it published.`
        : docWord
          ? `"According to" names ${docWord.t} from ${name.text}, which is a named document we could get hold of and read.`
          : `"According to" names the source, ${name.text}, which we could contact.`,
      at,
    }
  }
  return { cls: 'anon', match: m(startTok + Math.min(3, span.length)), why: "The words after \"according to\" don't name a source, so we can't check where the claim comes from.", at }
}

/** Fixed phrases for unnamed sources. Simple alternations only, so long input cannot stall them. */
const ANON_PATTERNS: [RegExp, string][] = [
  [/\b(?:a|one|two|three|several|multiple|some|unnamed|anonymous|senior|well-placed|reliable|trusted|government|western|intelligence|security|military|diplomatic|industry|police|official)\s+(?:[a-z-]+\s+)?sources?\b/gi, "The report attributes this to a source it doesn't name, so we can't check it."],
  [/\bsources?\s+(?:say|said|says|told|claim|claimed|suggest|suggested|indicate|indicated|close to|familiar|within|inside|with knowledge)\b/gi, "The report attributes this to a source it doesn't name, so we can't check it."],
  [/\bciting\s+(?:unnamed\s+|anonymous\s+|senior\s+)?(?:sources|officials|people|insiders)\b/gi, "The report cites people it doesn't name, so we can't check them."],
  [/\b(?:a\s+|one\s+|another\s+)?(?:person|people|individuals?|officials?|someone)\s+(?:familiar|with knowledge|close to|briefed|aware)\b/gi, "The report describes the person who told it this but doesn't name them, so we can't check it."],
  [/\bnot to be (?:named|identified)\b|\bcondition of anonymity\b|\banonymously\b|\bunnamed\b/gi, "The text itself says the source isn't being named."],
  [/\b[Ii]nsiders\b|\binsider\b/g, "The report attributes this to an insider it doesn't name, so we can't check it."],
  [/\bit\s+is\s+(?:understood|believed|thought|claimed|alleged|rumou?red|reported|suggested)\b|\bit\s+(?:has\s+been|was)\s+(?:claimed|reported|alleged|suggested|rumou?red)\b/gi, "This is an impersonal phrase like \"it is understood\", which passes the claim on without saying who made it."],
  [/\breportedly\b|\ballegedly\b|\brumou?r(?:s|ed)?\b/gi, "Words like \"reportedly\" or \"allegedly\" pass a claim on without saying who made it."],
  [/\b(?:is|are|was|were)\s+(?:said|believed|thought|understood|rumou?red|reported)\s+to\b/gi, "This is a passive phrase like \"is said to\", which doesn't say who said it."],
  [/\bsome\s+(?:people\s+)?(?:say|said|claim|claimed|believe|argue)\b|\b(?:many|lots of|a lot of)\s+(?:people\s+)?(?:are saying|say|believe|claim)\b|\bpeople\s+are\s+saying\b|\beveryone\s+(?:is saying|knows)\b/gi, "This appeals to what unnamed people are saying, which isn't a source we could check."],
  [/\bexperts?\s+(?:say|said|warn|warned|believe|claim|agree|fear)\b/gi, "The report cites experts but doesn't name them, so we can't check what they said."],
  [/\bunconfirmed\s+(?:reports?|claims?|accounts?)\b|\b(?:reports|claims|rumou?rs)\s+(?:suggest|say|claim|indicate|emerged|are circulating|circulating)\b|\bthere\s+(?:are|have been)\s+(?:reports|claims|rumou?rs)\b/gi, "The report refers to other reports without saying which ones, so we can't find them."],
  [/\b(?:we|i)\s+(?:have been|was|were|['’]ve been)\s+told\b|\bwe\s+understand\b|\bword\s+is\b|\ba\s+friend\s+of\s+a\s+friend\b|\bmy\s+(?:cousin|friend|uncle|aunt|brother|sister|neighbou?r|colleague)\b/gi, "The source is someone only the writer knows, so nobody else can check it."],
  [/\bwhistle-?blowers?\b/gi, "The report attributes this to a whistleblower it doesn't name, which can be honest but means we can't check it."],
  [/\b(?:leaked|internal)\s+(?:documents?|memos?|emails?|papers?|files?)\b|\bdocuments?\s+(?:seen|obtained)\s+by\b/gi, "The report mentions a document without identifying it, so we can't go and read it."],
  [/\b(?:an?|one|two|three|several)\s+(?:(?:senior|former|unnamed|western|government|intelligence|security|defence|defense|military|police|health|local|administration|ministry)\s+)*(?:official|diplomat|aide|employee|staffer)s?\s+(?:who|said|says|told|claimed|close|familiar|at|in|with|from)\b/gi, "The report attributes this to an official it doesn't name, so we can't check it."],
]

const URL_RE = /\bhttps?:\/\/[^\s<>"”]+|\bwww\.[^\s<>"”]+|\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|org|net|co\.uk|uk|example|info|io|ru|news|gov|edu)\/[^\s<>"”]*/gi

/** All attribution rules that fire on one sentence, in sentence order. */
export function findHits(s: string): PHit[] {
  const toks = tokenize(s)
  const hits: PHit[] = []
  // In text typed all in capitals, capitals cannot mark names; verbs are still read.
  const allCaps = !/\p{Ll}/u.test(s) && (s.match(/\p{Lu}/gu)?.length ?? 0) >= 3

  for (let v = 0; v < toks.length; v++) {
    const k = toks[v]
    if (SPEECH.has(k.lo) && k.word && (!isCap(k) || allCaps)) {
      // A verb has one speaker: the inverted reading is tried only when nothing stands before the verb.
      const left = speakerBefore(s, toks, v)
      const right = left ? undefined : speakerAfter(s, toks, v)
      if (left) hits.push(left)
      if (right) hits.push(right)
    }
    if (k.lo === 'according' && toks[v + 1]?.lo === 'to') {
      const a = accordingTo(s, toks, v)
      if (a) hits.push(a)
    }
    if (k.lo === 'citing' || k.lo === 'via' || (k.lo === 'cited' && toks[v + 1]?.lo === 'by')) {
      const off = k.lo === 'cited' ? 2 : 1
      const nextTok = toks[v + off]
      if (nextTok && /^@|^https?:|^www\./.test(nextTok.t)) {
        hits.push({ cls: 'second', match: slice(s, toks, v, v + off + 1), speaker: nextTok.t, why: `"${k.t}" points to another account or address, so the report is passing on someone else's material.`, at: k.start })
      } else {
        const name = nameStartingFrom(toks, v + off, 8)
        const anonFirst = toks.slice(v + off, name ? name.from : v + off + 3).some((t) => ANON_NOUNS.has(t.lo) || GENERIC.has(t.lo))
        if (name && !anonFirst && (k.lo !== 'via' || isOutlet(name.text))) hits.push({ cls: 'second', match: slice(s, toks, v, name.to), speaker: name.text, why: `"${k.t}" passes on what ${name.text} said, rather than the report speaking to a source itself.`, at: k.start })
      }
    }
    // "as reported by X", "first reported by X", "a report in X"
    if ((k.lo === 'reported' || k.lo === 'report' || k.lo === 'reports' || k.lo === 'published') && /^(by|in|on)$/.test(toks[v + 1]?.lo ?? '')) {
      const name = nameStartingFrom(toks, v + 2, 6)
      if (name && (isOutlet(name.text) || (k.lo === 'reported' && toks[v + 1].lo === 'by'))) {
        const from = toks[v - 1]?.lo === 'as' || toks[v - 1]?.lo === 'first' ? v - 1 : v
        hits.push({ cls: 'second', match: slice(s, toks, from, name.to), speaker: name.text, why: `The claim is passed on from ${name.text} rather than coming from someone the report spoke to.`, at: toks[from].start })
      }
    }
    // "as the Pennine Dispatch reported" is caught by speakerBefore with an outlet name.
    // "<Name>'s spokesperson / statement / report"
    if (isCap(k) && isPossessive(k)) {
      const nxt = toks[v + 1]
      if (nxt && (ROLE_NOUNS.has(nxt.lo) || DOC_NOUNS.has(nxt.lo) || /^(website|annual|official|own|press)$/.test(nxt.lo))) {
        const name = nameEndingAt(toks, v + 1)
        if (name) {
          const outlet = isOutlet(name.text)
          hits.push({
            cls: outlet ? 'second' : 'first',
            match: slice(s, toks, name.from, v + 2),
            speaker: name.text,
            org: name.text,
            doc: DOC_NOUNS.has(nxt.lo) ? nxt.lo : undefined,
            why: outlet ? `It points to material published by an outlet, ${name.text}, so the report is passing it on.` : `It points to ${name.text}'s own ${nxt.t}, which is a named source we could ask or read.`,
            at: toks[name.from].start,
          })
        }
      }
    }
    // A named document: "a statement from the Ministry", "minutes published by the Northbridge Institute".
    if (DOC_NOUNS.has(k.lo)) {
      let j = v + 1
      if (/^(published|released|issued|filed|signed|prepared|compiled|commissioned|seen|obtained|leaked)$/.test(toks[j]?.lo ?? '')) j++
      if (/^(by|from|of|to)$/.test(toks[j]?.lo ?? '')) {
        const name = nameStartingFrom(toks, j + 1, 4)
        if (name && name.from <= j + 2) {
          const verb = toks[v + 1].lo
          if (/^(seen|obtained|leaked)$/.test(verb)) {
            hits.push({ cls: 'anon', match: slice(s, toks, v, name.to), why: `The ${k.t} isn't identified, since the report only says it was ${verb} by ${name.text}, so we can't read it ourselves.`, at: k.start })
          } else {
            const outlet = isOutlet(name.text)
            hits.push({
              cls: outlet ? 'second' : 'first',
              match: slice(s, toks, v, name.to),
              speaker: name.text,
              org: name.text,
              doc: k.lo,
              why: outlet ? `The ${k.t} comes from a news outlet, ${name.text}, so the report is passing it on.` : `The report cites a ${k.t} from ${name.text}, which is a named document we could get hold of and read.`,
              at: k.start,
            })
          }
        }
      }
    }
    // "Dana Reeve: "We will not close.""
    if (k.t === ':' && /^["“]/.test(toks[v + 1]?.t ?? '')) {
      const name = nameEndingAt(toks, v)
      if (name && !isOutlet(name.text)) hits.push({ cls: 'first', match: slice(s, toks, name.from, v + 1), speaker: name.text, why: `The report quotes ${name.text} directly and names them, which is a first-hand source.`, at: toks[name.from].start })
    }
    // "RT @handle", "h/t @handle"
    if (k.t === 'RT' && toks[v + 1]?.t.startsWith('@')) {
      hits.push({ cls: 'second', match: slice(s, toks, v, v + 2), speaker: toks[v + 1].t, why: "The post is marked as a repost of another account, so it passes that account's words on.", at: k.start })
    }
  }

  for (const m of s.matchAll(URL_RE)) {
    hits.push({ cls: 'second', match: m[0], speaker: m[0], why: "The text gives a web address for its material, so it's passing on another source rather than speaking first-hand.", at: m.index })
  }

  for (const [re, why] of ANON_PATTERNS) {
    for (const m of s.matchAll(re)) hits.push({ cls: 'anon', match: m[0], why, at: m.index })
  }

  hits.sort((a, b) => a.at - b.at)
  // Drop exact duplicates (same class and position).
  return hits.filter((h, n) => !hits.slice(0, n).some((o) => o.cls === h.cls && o.at === h.at && o.match === h.match))
}

const RANK: Record<Cls, number> = { first: 0, second: 1, anon: 2, none: 3 }

/**
 * The attribution that governs a sentence. The strongest class wins, except that an
 * attribution which introduces a reported clause ("Sources told the Dispatch that Reeve said ...")
 * governs whatever comes after "that".
 */
export function governing(s: string, hits: PHit[]): PHit | undefined {
  if (!hits.length) return undefined
  // A named hit built from words that an unnamed-source phrase covers ("Unconfirmed reports") is not a name.
  const anonSpans = hits.filter((h) => h.cls === 'anon' && !h.backref)
  const overlaps = (h: PHit) => anonSpans.some((a) => a.at < h.at + h.match.length && h.at < a.at + a.match.length && (h.at >= a.at || h.at + h.match.length <= a.at + a.match.length))
  const usable = hits.filter((h) => h.cls === 'anon' || !overlaps(h))
  const settled = usable.filter((h) => !h.backref)
  const back = usable.find((h) => h.backref)
  if (!settled.length) return back
  let best = settled.reduce((a, b) => (RANK[b.cls] < RANK[a.cls] ? b : a))
  for (const h of settled) {
    if (h.at < best.at && /\bthat\b/i.test(s.slice(h.at + h.match.length, best.at))) {
      best = h
      break
    }
  }
  // "He said officials had confirmed it": a pronoun or role speaker that comes first governs a weaker hit after it.
  if (back && best.cls !== 'first' && best.cls !== 'second' && back.at < best.at) return back
  return best
}

/* ------------------------------------------------------------------ */
/* Claims                                                              */
/* ------------------------------------------------------------------ */

export function claimStatus(s: string): { claim: boolean; why: string } {
  const t = s.trim()
  const words = wordCount(t)
  if (/\?\s*["”’')\]]*$/.test(t)) return { claim: false, why: "It's a question rather than a statement, so we don't count it as a claim." }
  if (words < 5) return { claim: false, why: `It has ${words} word${words === 1 ? '' : 's'}, and we only count sentences of 5 or more words as claims.` }
  if (/^by\s+\p{Lu}/iu.test(t) && words <= 8) return { claim: false, why: "It's a byline, which names the writer but isn't a claim." }
  if (/^(published|updated|posted|filed|photo|image|caption|share|read more|related|follow|subscribe|advertisement)\b/i.test(t) && words <= 10) return { claim: false, why: "It's page furniture, such as a share button or caption label, rather than a statement." }
  if (/^(https?:\/\/|www\.)\S+$/i.test(t)) return { claim: false, why: "It's a web address on its own, which isn't a claim." }
  return { claim: true, why: `It's a statement of ${words} words, so we count it as a claim.` }
}

/** Track quotation marks across sentences: is the sentence opened inside a quote that started earlier? */
function quoteStates(sentences: Sentence[]): { startsInside: boolean; hasQuote: boolean; endsOpen: boolean }[] {
  let open = false
  return sentences.map((sn) => {
    const startsInside = open
    let hasQuote = false
    for (const ch of sn.text) {
      if (ch === '“') {
        open = true
        hasQuote = true
      } else if (ch === '”') {
        open = false
        hasQuote = true
      } else if (ch === '"') {
        open = !open
        hasQuote = true
      }
    }
    return { startsInside, hasQuote, endsOpen: open }
  })
}

const strip = ({ at: _at, backref: _b, ...h }: PHit): Hit => h

/** Read every sentence of a report: claim or not, and how it is attributed. */
export function readSentences(sentences: Sentence[]): Reading[] {
  const quotes = quoteStates(sentences)
  const out: Reading[] = []
  for (const sn of sentences) {
    const { claim, why } = claimStatus(sn.text)
    const hits = findHits(sn.text)
    const gov = governing(sn.text, hits)
    const also = hits.filter((h) => h !== gov).map(strip)
    let reading: Reading = { sentence: sn, claim, claimWhy: why, cls: gov ? gov.cls : 'none', hit: gov ? strip(gov) : undefined, also }

    // Back-references: "she said", "the ministry said" take the most recent named speaker.
    if (gov?.backref) {
      const window = gov.backref === 'pronoun' ? 3 : 50
      const prior = [...out].reverse().slice(0, window).find((r) => r.cls === 'first' && r.hit?.speaker)
      if (prior) {
        reading = {
          ...reading,
          cls: 'first',
          inherited: true,
          hit: {
            cls: 'first',
            match: gov.match,
            speaker: prior.hit!.speaker,
            org: prior.hit!.org,
            why: `"${gov.match}" refers back to ${prior.hit!.speaker}, who is named in sentence ${prior.sentence.index + 1}, so we carry that source forward.`,
          },
        }
      }
    }

    // A sentence that only continues a quotation from the previous named speaker.
    const q = quotes[sn.index]
    const prev = out[out.length - 1]
    if (reading.cls === 'none' && prev && prev.cls === 'first' && prev.hit?.speaker && (q.startsInside || (/^["“]/.test(sn.text) && quotes[sn.index - 1]?.hasQuote))) {
      reading = {
        ...reading,
        cls: 'first',
        inherited: true,
        hit: {
          cls: 'first',
          match: sn.text.slice(0, Math.min(sn.text.length, 40)),
          speaker: prev.hit.speaker,
          org: prev.hit.org,
          why: `This sentence continues a quotation from ${prev.hit.speaker} in the previous sentence, so we carry that source forward.`,
        },
      }
    }
    out.push(reading)
  }
  return out
}
