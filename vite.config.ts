import { defineConfig, type Plugin } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'

// mod.schema.json at the site's root too, for mods to name by URL.
const SCHEMA = fileURLToPath(new URL('./src/pixeldungeon/content/mod.schema.json', import.meta.url))
// Dev only: mods being written, read from PD_MODS_DIR (default
// examples/mods) for ?devmods=, with a change event on each save (DevMods).
const MODS_DIR = resolve(process.env.PD_MODS_DIR ?? 'examples/mods')
const devMods: Plugin = {
  name: 'dev-mods',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__devmods/', (req, res) => {
      // A bare file name: nothing outside the folder.
      const file = basename(decodeURIComponent((req.url ?? '').split('?')[0]!))
      const path = resolve(MODS_DIR, file)
      if (dirname(path) !== MODS_DIR || !existsSync(path)) {
        res.statusCode = 404
        res.end()
        return
      }
      res.setHeader('Content-Type', file.endsWith('.json') ? 'application/json' : 'text/javascript')
      res.setHeader('Cache-Control', 'no-store')
      res.end(readFileSync(path))
    })
    server.watcher.add(MODS_DIR)
    server.watcher.on('change', (path) => {
      if (dirname(path) === MODS_DIR) {
        server.ws.send({ type: 'custom', event: 'pd:mod-changed', data: { file: basename(path) } })
      }
    })
  },
}

const modSchema: Plugin = {
  name: 'mod-schema',
  configureServer(server) {
    server.middlewares.use('/mod.schema.json', (_req, res) => {
      res.setHeader('Content-Type', 'application/schema+json')
      res.end(readFileSync(SCHEMA))
    })
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'mod.schema.json', source: readFileSync(SCHEMA) })
  },
}

export default defineConfig({
  base: './',
  plugins: [modSchema, devMods],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
  },
})
