// Local grouping, ranking and the first file's cross-links. Excludes UI and I/O.
import { performance } from 'node:perf_hooks'
import { loadSources } from './offline.mjs'

const { exercise: { exercise }, records, files } = await loadSources('exercise', 'records', 'files')
const { capacity, serial } = records
const { alternatives, group, rank } = files
console.log(process.version, process.platform, process.arch)
for (const size of [exercise.length, capacity]) {
  const reports = Array.from({ length: size }, (_, n) => ({
    ...exercise[n % exercise.length], id: serial('R', n + 1),
  }))
  const run = () => {
    const start = performance.now()
    const ranked = rank(group(reports))
    alternatives(ranked[0], ranked)
    return performance.now() - start
  }
  for (let n = 0; n < 3; n++) run()
  const times = Array.from({ length: 31 }, run).sort((a, b) => a - b)
  console.log(size, 'reports. Median', times[15].toFixed(2), 'ms, p95', times[29].toFixed(2), 'ms.')
}
