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
import { DM300 } from '@/pixeldungeon/actors/mobs/DM300'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { Level } from './Level'
import { CavesLevel } from './CavesLevel'
import { CavesBossLevel } from './CavesBossLevel'
import { Terrain } from './Terrain'

const LEVELS_PER_DEPTH = 60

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

describe.each([11, 12, 13, 14])('CavesLevel generation at depth %i', (depth) => {
  it('places the entrance and exit, and connects them', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new CavesLevel())
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.EXIT)
      expect(PathFinder.find(level.entrance, level.exit, walkable())).not.toBeNull()
    }
  })

  it('seals the outer border', () => {
    const { WIDTH, HEIGHT } = Level
    const leaks: number[] = []
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      generate(depth, () => new CavesLevel())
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

  it('sees less far than the floors above', () => {
    const level = generate(depth, () => new CavesLevel())
    expect(level.viewDistance).toBe(6)
  })

  it('writes only whole-number terrain ids with defined flags', () => {
    const bad = new Set<number>()
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new CavesLevel())
      for (const t of level.map) {
        if (!Number.isInteger(t) || t < 0 || t >= Terrain.flags.length) bad.add(t)
      }
    }
    expect([...bad]).toEqual([])
  })
})

describe('the chasms the caves open between rooms', () => {
  it('never appear on the floor above a boss', () => {
    // Depth 14 sits above 15, so it must stay solid: a chasm there would drop
    // the hero past the boss.
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(14, () => new CavesLevel())
      expect(level.map.some((t) => t === Terrain.CHASM)).toBe(false)
    }
  })

  it('do appear on the floors that are not', () => {
    let seen = false
    for (let n = 0; n < LEVELS_PER_DEPTH && !seen; n++) {
      const level = generate(11, () => new CavesLevel())
      seen = level.map.some((t) => t === Terrain.CHASM)
    }
    expect(seen).toBe(true)
  })
})

describe('CavesBossLevel', () => {
  it('starts the hero in a sealed chamber with one door', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(15, () => new CavesBossLevel())

      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.LOCKED_EXIT)

      // One way out of the chamber, and a line of toxic traps along its top.
      expect(level.map.filter((t) => t === Terrain.DOOR).length).toBe(1)
      expect(level.map.some((t) => t === Terrain.TOXIC_TRAP)).toBe(true)
    }
  })

  it('spawns nothing until the hero steps out', () => {
    for (let n = 0; n < 20; n++) {
      const level = generate(15, () => new CavesBossLevel())
      expect(level.mobs.size).toBe(0)
      expect(level.respawner()).toBeNull()
      expect(level.randomRespawnCell()).toBe(-1)
    }
  })

  it('opens the chamber again when the skeleton key drops', () => {
    const level = generate(15, () => new CavesBossLevel())

    const door = level.map.findIndex((t) => t === Terrain.DOOR)
    expect(door).toBeGreaterThanOrEqual(0)

    level.drop(new SkeletonKey(), level.entrance)

    expect(level.map[door]).toBe(Terrain.EMPTY_DECO)
  })

  it('is the only depth that fields DM-300', () => {
    Dungeon.depth = 15
    expect(Bestiary.mob(15)).toBeInstanceOf(DM300)

    for (const depth of [11, 12, 13, 14]) {
      Dungeon.depth = depth
      const seen = new Set<unknown>()
      for (let n = 0; n < 60; n++) {
        seen.add(Bestiary.mob(depth).constructor)
      }
      expect([...seen].some((c) => c === DM300)).toBe(false)
    }
  })
})
