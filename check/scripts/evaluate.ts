// Runs the engine on every corpus entry and prints a confusion table. Usage: npm run evaluate
// Never tune the rules to individual entries: report the misses as they are.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyseStory } from '../src/engine/analyse.ts'
import type { Standing } from '../src/engine/types.ts'

interface Entry {
  id: string
  label: 'real' | 'fake'
  origin: string
  licence: string
  url: string
  title: string
  source: string
  text: string
  technique: string
  hard: boolean
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const corpus = JSON.parse(readFileSync(join(root, 'corpus', 'corpus.json'), 'utf8')) as Entry[]
const passes = (s: Standing) => s === 'Corroborated in the text' || s === 'Single named source'

const counts = { fakeFlagged: 0, fakePassed: 0, realFlagged: 0, realPassed: 0 }
const misses: { id: string; label: string; standing: Standing; hard: boolean; technique: string }[] = []
const byStanding: Record<string, { real: number; fake: number }> = {}
for (const e of corpus) {
  const story = analyseStory([{ id: 'R-001', source: e.source || '[source not given]', url: e.url || '', text: e.text }], new Set(), {})
  const flagged = !passes(story.standing)
  byStanding[story.standing] ??= { real: 0, fake: 0 }
  byStanding[story.standing][e.label]++
  if (e.label === 'fake') counts[flagged ? 'fakeFlagged' : 'fakePassed']++
  else counts[flagged ? 'realFlagged' : 'realPassed']++
  if ((e.label === 'fake') !== flagged) misses.push({ id: e.id, label: e.label, standing: story.standing, hard: e.hard, technique: e.technique })
}

const fakes = counts.fakeFlagged + counts.fakePassed
const reals = counts.realFlagged + counts.realPassed
console.log(`ECHO Check evaluation on ${corpus.length} items (${fakes} fake, ${reals} real)\n`)
console.log('            flagged   passed')
console.log(`  fake      ${String(counts.fakeFlagged).padStart(7)}  ${String(counts.fakePassed).padStart(7)}`)
console.log(`  real      ${String(counts.realFlagged).padStart(7)}  ${String(counts.realPassed).padStart(7)}`)
console.log(`\nHandled as labelled: ${counts.fakeFlagged + counts.realPassed} of ${corpus.length}`)
console.log('\nBy standing:')
for (const [s, c] of Object.entries(byStanding)) console.log(`  ${s.padEnd(26)} real ${c.real}  fake ${c.fake}`)
console.log(misses.length ? '\nMisses:' : '\nMisses: none')
for (const m of misses) console.log(`  ${m.id}  ${m.label}  got "${m.standing}"${m.hard ? '  (marked hard)' : ''}${m.technique ? `  technique: ${m.technique}` : ''}`)

writeFileSync(
  join(root, 'src', 'evaluation.json'),
  JSON.stringify({ date: new Date().toISOString(), corpusSize: corpus.length, counts, byStanding, misses: misses.map(({ id, label, standing, technique }) => ({ id, label, standing, technique })) }, null, 2) + '\n',
)
console.log('\nWrote src/evaluation.json')
