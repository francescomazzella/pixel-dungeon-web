/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

// Upstream's two-argument Random.Int( min, max ) excludes max; the port's
// IntBetween is that roll, and IntRange is upstream's inclusive one. These
// hold a few of the places where the two had been confused.

import { describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Gold } from '@/pixeldungeon/items/Gold'
import { RingOfDetection } from '@/pixeldungeon/items/rings/RingOfDetection'
import { CavesBossLevel } from '@/pixeldungeon/levels/CavesBossLevel'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'

describe('the two kinds of roll', () => {
  it('IntBetween leaves out its top, IntRange keeps it', () => {
    const between = new Set<number>()
    const range = new Set<number>()
    for (let n = 0; n < 2000; n++) {
      between.add(Random.IntBetween(1, 3))
      range.add(Random.IntRange(1, 3))
    }
    expect([...between].sort()).toEqual([1, 2])
    expect([...range].sort()).toEqual([1, 2, 3])
  })
})

describe('rolls that leave out their top', () => {
  it('a ring is generated one or two levels from +0, never three', () => {
    const levels = new Set<number>()
    for (let n = 0; n < 1000; n++) {
      levels.add(Math.abs(new RingOfDetection().random().getLevel()))
    }
    expect([...levels].sort()).toEqual([1, 2])
  })

  it('a pile of gold never reaches the top of its range', () => {
    Dungeon.depth = 5
    let most = 0
    for (let n = 0; n < 3000; n++) {
      most = Math.max(most, new Gold().random().getQuantity())
    }
    // 40 + 5 * 20 = 140, left out.
    expect(most).toBe(139)
  })

  it('the caves boss floor never builds against the edge of the map', () => {
    for (let n = 0; n < 30; n++) {
      Actor.clear()
      Dungeon.depth = 15
      Dungeon.hero = new Hero()
      Dungeon.level = null as unknown as Level
      const level = new CavesBossLevel()
      level.create()

      // Every border cell stays wall: nothing walkable on the outermost ring.
      for (let x = 0; x < Level.WIDTH; x++) {
        for (const y of [0, Level.HEIGHT - 1]) {
          expect(Level.passable[x + y * Level.WIDTH] ?? false).toBe(false)
        }
      }
      for (let y = 0; y < Level.HEIGHT; y++) {
        for (const x of [0, Level.WIDTH - 1]) {
          expect(level.map[x + y * Level.WIDTH]).not.toBe(Terrain.EMPTY)
        }
      }
    }
  })
})
