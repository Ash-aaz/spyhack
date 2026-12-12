// Read one offline JSON batch on stdin. No case labels or exercise records are loaded.
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'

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
  const root = fileURLToPath(new URL('../', import.meta.url))
  const server = await createServer({
    root, configFile: false, appType: 'custom', logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { capacity, makeReport } = await server.ssrLoadModule('/src/records.ts')
    const { group, rank } = await server.ssrLoadModule('/src/files.ts')
    const { assess } = await server.ssrLoadModule('/src/rules.ts')
    if (!Array.isArray(input) || input.length > capacity) throw new Error(`Supply up to ${capacity} records.`)
    const reports = [], rejected = [], ids = new Set()
    for (const [index, row] of input.entries()) {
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
    const groups = rank(group(reports)).map(file => {
      const { report, level, text } = assess(file.reports)
      return { ids: file.reports.map(idOf), level, decisive: idOf(report), reason: text }
    })
    console.log(JSON.stringify({ accepted: reports.length, rejected, groups }, null, 2))
  } finally {
    await server.close()
  }
}

run().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
