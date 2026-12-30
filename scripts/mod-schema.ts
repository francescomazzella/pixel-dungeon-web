// Writes src/pixeldungeon/content/mod.schema.json from the ModFile type, so
// the schema mod authors' editors read is the one the game checks with.
// Run after changing content/types.ts or ModDef: `pnpm mod:schema`.
// modSchema.test.ts fails while the file is out of date.

import { writeFileSync } from 'node:fs'
import { modSchemaText } from './schema'

writeFileSync('src/pixeldungeon/content/mod.schema.json', await modSchemaText())
console.log('wrote src/pixeldungeon/content/mod.schema.json')
