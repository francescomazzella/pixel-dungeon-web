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

import { afterEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Seed } from '@/pixeldungeon/Seed'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import type { Level } from '@/pixeldungeon/levels/Level'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'

/** What a floor is: its terrain, what lies on it and who walks it. */
function describeLevel(level: Level) {
  return {
    map: [...level.map],
    entrance: level.entrance,
    exit: level.exit,
    heaps: level.heaps.values().map((h) => [h.pos, h.items.map((i) => i.constructor.name)]),
    mobs: [...level.mobs].map((m) => [m.constructor.name, m.pos]),
  }
}

function itemNames() {
  const b = new Bundle()
  Scroll.save(b)
  Potion.save(b)
  return b.toString()
}

/** A run on `seed`, down to `depth` without a step taken on the way. */
function run(seed: number | null, depth: number) {
  Seed.custom = seed
  StartScene.curClass = 'WARRIOR'
  Dungeon.visible = []
  Generator.reset()
  Dungeon.init()
  const floors = []
  for (let d = 1; d <= depth; d++) {
    const level = Dungeon.newLevel()
    Dungeon.switchLevel(level, level.entrance)
    floors.push(describeLevel(level))
  }
  return { seed: Dungeon.seed, names: itemNames(), floors }
}

afterEach(() => {
  Seed.custom = null
})

describe('Seed codes', () => {
  it('writes six characters and reads them back', () => {
    for (const seed of [0, 1, 35, 123456789, Random.SEED_LIMIT - 1]) {
      const code = Seed.toCode(seed)
      expect(code).toMatch(/^[0-9A-Z]{6}$/)
      expect(Seed.parse(code)).toBe(seed)
      expect(Seed.parse(code.toLowerCase())).toBe(seed)
    }
  })

  it('makes a seed of any text, and nothing of blank', () => {
    const s = Seed.parse('the sewers are calm tonight')
    expect(s).not.toBeNull()
    expect(s as number).toBeLessThan(Random.SEED_LIMIT)
    expect(Seed.parse('the sewers are calm tonight')).toBe(s)
    expect(Seed.parse('ZZZZZZ')).not.toBe(parseInt('ZZZZZZ', 36)) // past the limit: hashed
    expect(Seed.parse('   ')).toBeNull()
  })
})

describe('a seeded run', () => {
  it('builds the same floors and names the same items from the same seed', () => {
    const a = run(424242, 3)
    const b = run(424242, 3)
    expect(a.seed).toBe(424242)
    expect(b.names).toBe(a.names)
    expect(b.floors).toEqual(a.floors)
  })

  it('builds other floors from another seed', () => {
    const a = run(1, 1)
    const b = run(2, 1)
    expect(b.floors[0].map).not.toEqual(a.floors[0].map)
  })

  it('gives each run a fresh seed when none was asked for', () => {
    const seeds = new Set([run(null, 1).seed, run(null, 1).seed, run(null, 1).seed])
    expect(seeds.size).toBe(3)
  })

  it('keeps a floor the same whatever was drawn before it', () => {
    const plain = run(777, 2)
    Seed.custom = 777
    Dungeon.visible = []
    Generator.reset()
    Dungeon.init()
    const first = Dungeon.newLevel()
    Dungeon.switchLevel(first, first.entrance)
    // A fight, a particle: unseeded draws between floors.
    for (let i = 0; i < 1000; i++) {
      Random.Float()
    }
    const second = Dungeon.newLevel()
    expect(describeLevel(second)).toEqual(plain.floors[1])
  })

  it('saves its seed; a save without one gets a fresh one', () => {
    run(31337, 1)
    Dungeon.saveGame(Dungeon.gameFile('WARRIOR'))
    Dungeon.seed = 0
    Dungeon.loadGame('WARRIOR')
    expect(Dungeon.seed).toBe(31337)
  })
})
