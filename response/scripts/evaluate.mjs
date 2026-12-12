// Read one offline JSON batch on stdin. No case labels or exercise records are loaded.
import { loadSources } from './offline.mjs'

async function readInput() {
  const parts = []
  let length = 0
  for await (const part of process.stdin) {
    length += part.length
    if (length > 4 * 1024 * 1024) throw new Error('Limit input to 4 MiB.')
    parts.push(part)
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString('utf8'))
  } catch {
    throw new Error('Supply a JSON array on standard input.')
  }
}

async function run() {
  const input = await readInput()
  const { records, files } = await loadSources('records', 'files')
  const { capacity, makeReport } = records
  const { group, orderFiles } = files
  if (!Array.isArray(input)) throw new Error('Supply a JSON array of reports.')
  const reports = [], rejected = [], ids = new Set()
  for (const [index, row] of input.entries()) {
    if (reports.length === capacity) {
      rejected.push({ index, count: input.length - index, error: `Only ${capacity} reports fit. Run the remaining rows as another batch.` })
      break
    }
    const id = row?.id
    if (!Number.isInteger(id) || id < 1 || id > 999 || ids.has(id)) {
      rejected.push({ index, error: 'Use a unique integer id from 1 to 999.' })
      continue
    }
    ids.add(id)
    try {
      if (typeof row.impact !== 'string') throw new Error('Choose a reported staff action.')
      const report = makeReport(row, id, new Date(Date.UTC(2026, 11, 12, 9, index)))
      reports.push(report)
    } catch (error) {
      rejected.push({ index, id, error: error.message })
    }
  }
  const idOf = r => Number(r.id.slice(2))
  const groups = orderFiles(group(reports)).urgency.map(({ file, level, reason }) => ({
    ids: file.reports.map(idOf), level, decisive: idOf(reason.report), reason: reason.text,
  }))
  console.log(JSON.stringify({ accepted: reports.length, rejected, groups }, null, 2))
}

run().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
