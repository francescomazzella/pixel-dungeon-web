// Mod-author tools, from the command line:
//
//   pnpm mod check <file...>   checks mods (.json, .js or .ts) as installing does
//   pnpm mod build <file.ts...> compiles TypeScript mods to the .js players install
//
// A .js mod is imported, so its code runs here: check only code you trust,
// as the game would warn. Images the game ships are looked up in
// public/assets.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compileMod } from './compileMod'
import '@/pixeldungeon/registry'
import { type CodeModule, ModError, Mods } from '@/pixeldungeon/content/Mods'

Mods.gameImage = (name) => existsSync(resolve('public/assets', name))

const compile = compileMod

async function check(file: string): Promise<boolean> {
  try {
    if (/\.ts$/i.test(file)) {
      const code = await compile(file)
      Mods.loadModule = async (source) =>
        (await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)) as CodeModule
      const mod = await Mods.installCode(code)
      say(file, mod.id, mod.name, 'code, TypeScript')
    } else if (/\.m?js$/i.test(file)) {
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

/** Compiles `file` beside itself (`x.ts` to `x.js`), checking it first. */
async function build(file: string): Promise<boolean> {
  if (!/\.ts$/i.test(file)) {
    console.error(`✗ ${file}\n  only a .ts mod is built`)
    return false
  }
  if (!(await check(file))) {
    return false
  }
  const out = file.replace(/\.ts$/i, '.js')
  writeFileSync(out, await compile(file))
  console.log(`  built ${out}`)
  return true
}

const [command, ...files] = process.argv.slice(2).filter((a) => a !== '--')
if ((command !== 'check' && command !== 'build') || files.length === 0) {
  console.error('usage: pnpm mod check <file.json|file.js|file.ts>...\n       pnpm mod build <file.ts>...')
  process.exit(2)
}
if (command === 'build') {
  let built = true
  for (const file of files) {
    built = (await build(file)) && built
  }
  process.exit(built ? 0 : 1)
}
let ok = true
// One at a time, each over what came before, as the game applies them.
for (const file of files) {
  ok = (await check(file)) && ok
}
process.exit(ok ? 0 : 1)
