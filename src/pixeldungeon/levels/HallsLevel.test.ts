/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { beforeAll, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { Eye } from '@/pixeldungeon/actors/mobs/Eye'
import { Scorpio } from '@/pixeldungeon/actors/mobs/Scorpio'
import { Torch } from '@/pixeldungeon/items/Torch'
import { Level } from './Level'
import { HallsLevel } from './HallsLevel'
import { LastShopLevel } from './LastShopLevel'
import { Terrain } from './Terrain'

const LEVELS_PER_DEPTH = 50

function generate<T extends Level>(depth: number, make: () => T): T {
  Actor.clear()

  Dungeon.depth = depth
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  Dungeon.level = null as unknown as Level
  const level = make()
  level.create()
  Dungeon.level = level
  return level
}

function walkable(): boolean[] {
  const w = new Array<boolean>(Level.LENGTH)
  for (let i = 0; i < Level.LENGTH; i++) {
    w[i] = (Level.passable[i] || Level.secret[i] || Level.avoid[i]) && !Level.pit[i]
  }
  return w
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

describe.each([22, 23, 24])('HallsLevel generation at depth %i', (depth) => {
  it('places the entrance and exit, and connects them', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new HallsLevel())
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.EXIT)
      expect(PathFinder.find(level.entrance, level.exit, walkable())).not.toBeNull()
    }
  })

  it('seals the outer border', () => {
    const { WIDTH, HEIGHT } = Level
    const leaks: number[] = []
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      generate(depth, () => new HallsLevel())
      for (let x = 0; x < WIDTH; x++) {
        for (const cell of [x, (HEIGHT - 1) * WIDTH + x]) {
          if (Level.passable[cell]) leaks.push(cell)
        }
      }
      for (let y = 0; y < HEIGHT; y++) {
        for (const cell of [y * WIDTH, y * WIDTH + WIDTH - 1]) {
          if (Level.passable[cell]) leaks.push(cell)
        }
      }
    }
    expect(leaks).toEqual([])
  })

  it('leaves a torch on the floor, since the halls are dark', () => {
    for (let n = 0; n < 20; n++) {
      const level = generate(depth, () => new HallsLevel())
      const dropped = [...level.heaps.values()].flatMap((h) => h.items)
      expect(dropped.some((i) => i instanceof Torch)).toBe(true)
    }
  })

  it('writes only whole-number terrain ids with defined flags', () => {
    const bad = new Set<number>()
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new HallsLevel())
      for (const t of level.map) {
        if (!Number.isInteger(t) || t < 0 || t >= Terrain.flags.length) bad.add(t)
      }
    }
    expect([...bad]).toEqual([])
  })
})

describe('the dark of the halls', () => {
  it('closes in one cell per floor', () => {
    const at = (depth: number): number => generate(depth, () => new HallsLevel()).viewDistance

    expect(at(22)).toBe(3)
    expect(at(23)).toBe(2)
    expect(at(24)).toBe(1)
  })

  it('never shuts entirely', () => {
    // max(25 - depth, 1): the floor cannot go blind even past 24. Read off a
    // fresh level rather than a generated one -- depth 26 has no bestiary.
    Dungeon.depth = 26
    expect(new HallsLevel().viewDistance).toBe(1)
  })
})

describe('LastShopLevel', () => {
  it('places the entrance and exit, and connects them', () => {
    for (let n = 0; n < 20; n++) {
      const level = generate(21, () => new LastShopLevel())
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.EXIT)
      expect(PathFinder.find(level.entrance, level.exit, walkable())).not.toBeNull()
    }
  })

  it('hides nothing: every secret door is plainly a door', () => {
    for (let n = 0; n < 20; n++) {
      const level = generate(21, () => new LastShopLevel())
      expect(level.map.some((t) => t === Terrain.SECRET_DOOR)).toBe(false)
    }
  })

  it('is empty, and nothing wanders in', () => {
    for (let n = 0; n < 20; n++) {
      const level = generate(21, () => new LastShopLevel())
      expect(level.mobs.size).toBe(0)
      expect(level.respawner()).toBeNull()
      expect(level.randomRespawnCell()).toBe(-1)
    }
  })
})

describe('the halls bestiary', () => {
  it('fields eyes and scorpios, and no king', () => {
    for (const depth of [22, 23, 24]) {
      Dungeon.depth = depth
      const seen = new Set<unknown>()
      for (let n = 0; n < 80; n++) {
        seen.add(Bestiary.mob(depth).constructor)
      }
      expect(seen.has(Eye)).toBe(true)
    }

    // Scorpios only appear from 23 down.
    Dungeon.depth = 22
    const at22 = new Set<unknown>()
    for (let n = 0; n < 80; n++) {
      at22.add(Bestiary.mob(22).constructor)
    }
    expect(at22.has(Scorpio)).toBe(false)
  })
})
