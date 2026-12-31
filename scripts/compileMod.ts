// A TypeScript mod as the .js it builds to (pnpm mod build): its types gone,
// nothing bundled, so the .js stands alone. Shared by scripts/mod.ts and the
// test that holds the examples' built .js to their .ts.

import { readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { transformWithEsbuild } from 'vite'

export async function compileMod(file: string): Promise<string> {
  const out = await transformWithEsbuild(readFileSync(file, 'utf8'), resolve(file), {
    loader: 'ts',
    format: 'esm',
    target: 'es2022',
  })
  return `// Built from ${basename(file)} (pnpm mod build); edit that, not this.\n${out.code}`
}
