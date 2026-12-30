// The mod schema as text, generated from the ModFile type and formatted as
// the repo formats JSON. Shared by `pnpm mod:schema` and its test.

import { createGenerator } from 'ts-json-schema-generator'
import { format } from 'prettier'

export async function modSchemaText(): Promise<string> {
  const schema = createGenerator({
    path: 'src/pixeldungeon/content/Mods.ts',
    type: 'ModFile',
    tsconfig: 'tsconfig.json',
    skipTypeCheck: true,
  }).createSchema('ModFile')
  const withTitle = {
    $schema: schema.$schema,
    title: 'Pixel Dungeon Web mod',
    description: 'A mod for the Pixel Dungeon web port. See MODDING.md.',
    ...schema,
  }
  return format(JSON.stringify(withTitle), { parser: 'json' })
}
