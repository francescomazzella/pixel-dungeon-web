/*
 * Pixel Dungeon Web
 * Copyright (C) 2026 Pixel Dungeon Web contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>
 */

// mod.schema.json: current with the types, and what the game checks with.

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { modSchemaText } from '../../../scripts/schema'
import MOD_SCHEMA from './mod.schema.json'
import { ModError, Mods } from './Mods'
import { type Schema, schemaProblem } from './schemaCheck'

const schema = MOD_SCHEMA as unknown as Schema
const base = { format: 'pixel-dungeon-web-mod', id: 'm', name: 'M' }

describe('mod.schema.json', () => {
  it('is current with ModFile (else run pnpm mod:schema)', async () => {
    expect(readFileSync('src/pixeldungeon/content/mod.schema.json', 'utf8')).toBe(await modSchemaText())
  }, 30_000)

  it('takes the example mod and a full one', () => {
    expect(
      schemaProblem(JSON.parse(readFileSync('examples/mods/tough-gnolls.json', 'utf8')), schema),
    ).toBeNull()
    const full = {
      ...base,
      $schema: './mod.schema.json',
      mobs: {
        'm:Slime': {
          name: 'slime',
          hp: 8,
          damage: [1, 3],
          ai: 'ranged',
          bolt: { missile: 'poison', damage: [1, 2] },
          onHit: [{ buff: 'actors.buffs.Poison', chance: 0.5 }],
          loot: { category: 'POTION', chance: 0.2 },
        },
      },
      spawns: { depths: { 1: [[1, 'm:Slime']] }, rareOneIn: 30 },
      sprites: { 'sprites.RatSprite': { anims: { runAnim: { fps: 30, loop: true, frames: [6, 7] } } } },
    }
    expect(schemaProblem(full, schema)).toBeNull()
  })

  it.each([
    ['a misspelt key', { ...base, mobs: { Rat: { hpp: 3 } } }, 'mobs.Rat has no "hpp" (did you mean "hp"?)'],
    ['an unknown section', { ...base, monsters: {} }, 'the mod has no "monsters"'],
    ['a misspelt section', { ...base, sprite: {} }, 'the mod has no "sprite" (did you mean "sprites"?)'],
    ['a string for a number', { ...base, mobs: { Rat: { hp: '3' } } }, 'mobs.Rat.hp must be a number'],
    [
      'a short range',
      { ...base, mobs: { Rat: { damage: [1] } } },
      'mobs.Rat.damage needs at least 2 entries',
    ],
    [
      'an unknown missile',
      { ...base, mobs: { Rat: { bolt: { missile: 'laser', damage: [1, 2] } } } },
      /bolt.missile must be one of "shadow"/,
    ],
    [
      'loot that is neither kind',
      { ...base, mobs: { Rat: { loot: { item: 'items.Gold' } } } },
      'mobs.Rat.loot needs "chance"',
    ],
    ['the wrong format', { ...base, format: 'other' }, 'format must be "pixel-dungeon-web-mod"'],
    ['no name', { format: base.format, id: 'm' }, 'the mod needs "name"'],
  ])('refuses %s', (_, doc, problem) => {
    if (typeof problem === 'string') {
      expect(schemaProblem(doc, schema)).toBe(problem)
    } else {
      expect(schemaProblem(doc, schema)).toMatch(problem)
    }
  })

  it('is what installing checks with', () => {
    const json = JSON.stringify({ ...base, mobs: { Rat: { hpp: 3 } } })
    expect(() => Mods.install(json)).toThrow(ModError)
    expect(() => Mods.install(json)).toThrow('Mod "m": mobs.Rat has no "hpp" (did you mean "hp"?)')
  })
})
