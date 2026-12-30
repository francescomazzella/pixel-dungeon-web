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
import { nameOfClass } from '@/java/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Seed } from '@/pixeldungeon/Seed'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import type { Level } from './Level'

/**
 * Every floor of a few seeded runs, frozen from the code as ported: which
 * level each depth is, and a hash of its terrain, items and mobs. Moving the
 * levels into data (content/levels.ts) must leave this file unchanged.
 */

const named = (o: object): string =>
  (nameOfClass(o.constructor as never) ?? o.constructor.name).replace('com.watabou.pixeldungeon.', '')

/** FNV-1a, 32 bits: enough to tell floors apart, short enough to read. */
function hash(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

function describeLevel(level: Level): string {
  return [
    named(level),
    hash(
      JSON.stringify({
        map: [...level.map],
        entrance: level.entrance,
        exit: level.exit,
        feeling: level.feeling,
        heaps: level.heaps.values().map((h) => [h.pos, h.type, h.items.map(named)]),
        mobs: [...level.mobs].map((m) => [named(m), m.pos]),
        plants: level.plants.values().map((p) => [named(p), p.pos]),
      }),
    ),
  ].join(' ')
}

afterEach(() => {
  Seed.custom = null
})

describe('the levels, as ported', () => {
  it('match the snapshot', async () => {
    const out: Record<string, string[]> = {}
    for (const seed of [1, 2, 3]) {
      Seed.custom = seed
      StartScene.curClass = 'WARRIOR'
      Dungeon.visible = []
      Generator.reset()
      Dungeon.init()
      const floors: string[] = []
      for (let d = 1; d <= 27; d++) {
        const level = Dungeon.newLevel()
        Dungeon.switchLevel(level, level.entrance)
        floors.push(
          `${d} ${describeLevel(level)}${Dungeon.bossLevel() ? ' boss' : ''}${Dungeon.shopOnLevel() ? ' shop' : ''}`,
        )
      }
      out[seed] = floors
    }
    await expect(JSON.stringify(out, null, 2) + '\n').toMatchFileSnapshot('./levels.snapshot.json')
  })
})
