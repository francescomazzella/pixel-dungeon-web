// Mod-author tools, from the command line:
//
//   pnpm mod check <file...>   checks mods (.json or .js) as installing does
//
// A .js mod is imported, so its code runs here: check only code you trust,
// as the game would warn. Images the game ships are looked up in
// public/assets.

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import '@/pixeldungeon/registry'
import { type CodeModule, ModError, Mods } from '@/pixeldungeon/content/Mods'

Mods.gameImage = (name) => existsSync(resolve('public/assets', name))

async function check(file: string): Promise<boolean> {
  try {
    if (/\.m?js$/i.test(file)) {
      Mods.loadModule = async () => (await import(pathToFileURL(resolve(file)).href)) as CodeModule
      const mod = await Mods.installCode(readFileSync(file, 'utf8'))
      say(file, mod.id, mod.name, 'code')
    } else {
      const mod = Mods.install(readFileSync(file, 'utf8'))
      say(file, mod.id, mod.name, 'data')
    }
    return true
  } catch (e) {
    const why = e instanceof ModError ? e.message : e instanceof Error ? `${e.name}: ${e.message}` : String(e)
    console.error(`✗ ${file}\n  ${why}`)
    return false
  }
}

function say(file: string, id: string, name: string, kind: string): void {
  console.log(`✓ ${file}: "${name}" (${id}, ${kind})`)
}

const [command, ...files] = process.argv.slice(2).filter((a) => a !== '--')
if (command !== 'check' || files.length === 0) {
  console.error('usage: pnpm mod check <file.json|file.js>...')
  process.exit(2)
}
let ok = true
// One at a time, each over what came before, as the game applies them.
for (const file of files) {
  ok = (await check(file)) && ok
}
process.exit(ok ? 0 : 1)
