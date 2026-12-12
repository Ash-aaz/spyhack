// Local grouping, ranking and the first file's cross-links. Excludes UI and I/O.
import { performance } from 'node:perf_hooks'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false, appType: 'custom', logLevel: 'silent',
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { exercise } = await server.ssrLoadModule('/src/exercise.ts')
  const { capacity, serial } = await server.ssrLoadModule('/src/records.ts')
  const { alternatives, group, rank } = await server.ssrLoadModule('/src/files.ts')
  console.log(process.version, process.platform, process.arch)
  for (const size of [exercise.length, capacity]) {
    const reports = Array.from({ length: size }, (_, n) => ({
      ...exercise[n % exercise.length], id: serial('R', n + 1),
    }))
    const run = () => {
      const start = performance.now()
      const files = rank(group(reports))
      alternatives(files[0], files)
      return performance.now() - start
    }
    for (let n = 0; n < 3; n++) run()
    const times = Array.from({ length: 31 }, run).sort((a, b) => a - b)
    console.log(size, 'reports. Median', times[15].toFixed(2), 'ms, p95', times[29].toFixed(2), 'ms.')
  }
} finally {
  await server.close()
}
