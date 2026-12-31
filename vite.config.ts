import { defineConfig, transformWithEsbuild, type Plugin } from 'vite'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { execSync } from 'node:child_process'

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
      if (!file.endsWith('.ts')) {
        res.end(readFileSync(path))
        return
      }
      // A TypeScript mod, served compiled, as \`pnpm mod build\` would build it.
      transformWithEsbuild(readFileSync(path, 'utf8'), path, {
        loader: 'ts',
        format: 'esm',
        target: 'es2022',
      }).then(
        (out) => res.end(out.code),
        (e: unknown) => {
          res.statusCode = 500
          res.end(String(e))
        },
      )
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

// The service worker's cache, named for the build: a new build's sw.js
// differs, so browsers install it, and it drops the last build's files.
const swVersion: Plugin = {
  name: 'sw-version',
  apply: 'build',
  writeBundle(options, bundle) {
    const file = resolve(options.dir ?? 'dist', 'sw.js')
    if (!existsSync(file)) {
      return
    }
    const id = createHash('sha256').update(Object.keys(bundle).sort().join('\n')).digest('hex').slice(0, 12)
    const sw = readFileSync(file, 'utf8')
    const stamped = sw.replace("const CACHE = 'pixel-dungeon-v1'", `const CACHE = 'pixel-dungeon-${id}'`)
    if (stamped === sw) {
      this.error('sw.js: no cache name to stamp')
    }
    writeFileSync(file, stamped)
  },
}

// The web port's own version (package.json), and the commit it was built
// from, for the title and About screens (src/version.ts).
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
}
function commit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return ''
  }
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(commit()),
  },
  plugins: [modSchema, devMods, swVersion],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        // The engine imports nothing of the game's, so it splits off cleanly
        // and stays cached across builds that change only the game.
        manualChunks: (id) => (/\/src\/(watabou|java)\//.test(id) ? 'engine' : undefined),
      },
    },
    // The game itself is one module graph, tied in cycles (PORTING.md,
    // "Static initialisers inside the import cycle"): cut into chunks it
    // would change the order modules run in, and it all loads before the
    // first frame anyway. About 240 kB gzipped; warn if it grows well past.
    chunkSizeWarningLimit: 1000,
  },
})
