// Retrospective audit of the published exercise. Labels never enter the desk.
import { readFileSync } from 'node:fs'
import { loadSources } from './offline.mjs'

const read = file => JSON.parse(readFileSync(new URL('../../docs/evaluation/triage/' + file, import.meta.url), 'utf8'))
const { records, files } = await loadSources('records', 'files')
const input = read('heldout.json')
const groups = files.group(input.map(r => records.makeReport(r, r.id, new Date(0))))
const labels = new Map(read('answers.json').groups.flatMap((group, i) => group.map(id => [id, i])))
const event = report => labels.get(Number(report.id.slice(2)))
const counts = { correct: 0, incorrect: 0, missed: 0, suggestedFilePairs: 0, relatedSuggestions: 0, missedPairsCovered: 0 }

for (const file of groups) {
  for (const [index, a] of file.reports.entries()) {
    if (event(a) === undefined) throw new Error('Missing label for ' + a.id)
    for (const b of file.reports.slice(index + 1)) counts[event(a) === event(b) ? 'correct' : 'incorrect']++
  }
  for (const link of files.alternatives(file, groups)) {
    if (file.id >= link.file.id) continue
    let related = 0
    for (const a of file.reports) {
      for (const b of link.file.reports) if (event(a) === event(b)) related++
    }
    counts.missed += related
    if (link.marks.length || link.senderDomain) {
      counts.suggestedFilePairs++
      if (related) counts.relatedSuggestions++
      counts.missedPairsCovered += related
    }
  }
}
console.log(JSON.stringify(counts, null, 2))
