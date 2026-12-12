// Load only the requested TypeScript modules, without opening an HTTP port.
// The evaluator must never import the demonstration register.
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

export async function loadSources(...names) {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false, appType: 'custom', logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const modules = {}
    for (const name of names) modules[name] = await server.ssrLoadModule(`/src/${name}.ts`)
    return modules
  } finally {
    await server.close()
  }
}
