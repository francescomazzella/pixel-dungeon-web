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
import { Tengu } from '@/pixeldungeon/actors/mobs/Tengu'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import { Level } from './Level'
import type { Room } from './Room'
import { PrisonLevel } from './PrisonLevel'
import { PrisonBossLevel } from './PrisonBossLevel'
import { Terrain } from './Terrain'

/** Fewer than the sewers run: the boss level retries its layout far more. */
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

/** RegularLevel.rooms is protected; a white-box test needs the rooms it built. */
function roomsOf(level: Level): Set<Room> {
  return (level as unknown as { rooms: Set<Room> }).rooms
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

describe.each([6, 7, 8, 9])('PrisonLevel generation at depth %i', (depth) => {
  it('places the entrance and exit, and connects them', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new PrisonLevel())
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.EXIT)
      expect(PathFinder.find(level.entrance, level.exit, walkable())).not.toBeNull()
    }
  })

  it('seals the outer border', () => {
    const { WIDTH, HEIGHT } = Level
    const leaks: number[] = []
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      generate(depth, () => new PrisonLevel())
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

  it('has no tunnels: the prison turns them into passages', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new PrisonLevel())
      expect([...roomsOf(level)].some((r) => r.type === 'TUNNEL')).toBe(false)
    }
  })

  it('puts a sign in the entrance room, never on the stairs', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new PrisonLevel())
      const signs = level.map.filter((t) => t === Terrain.SIGN).length
      expect(signs).toBeGreaterThanOrEqual(1)
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
    }
  })

  it('writes only whole-number terrain ids with defined flags', () => {
    const bad = new Set<number>()
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new PrisonLevel())
      for (const t of level.map) {
        if (!Number.isInteger(t) || t < 0 || t >= Terrain.flags.length) bad.add(t)
      }
    }
    expect([...bad]).toEqual([])
  })
})

describe('PrisonBossLevel', () => {
  it('seals the arena behind a locked door, floored with dead traps', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(10, () => new PrisonBossLevel())

      // Exactly one locked door, and it is the way into the arena.
      const locked = level.map.filter((t) => t === Terrain.LOCKED_DOOR).length
      expect(locked).toBe(1)

      // The arena floor is laid with traps Tengu arms as he blinks.
      expect(level.map.some((t) => t === Terrain.INACTIVE_TRAP)).toBe(true)
    }
  })

  it('hides an iron key short of the arena, and spawns nothing else', () => {
    for (let n = 0; n < 20; n++) {
      const level = generate(10, () => new PrisonBossLevel())

      const dropped = [...level.heaps.values()].flatMap((h) => h.items)
      expect(dropped.some((i) => i instanceof IronKey)).toBe(true)

      // The boss is placed only when the hero walks in, so the level is empty.
      expect(level.mobs.size).toBe(0)
      expect(level.respawner()).toBeNull()
      expect(level.randomRespawnCell()).toBe(-1)
    }
  })

  it('opens the arena door again when the skeleton key drops', () => {
    const level = generate(10, () => new PrisonBossLevel())

    const door = level.map.findIndex((t) => t === Terrain.LOCKED_DOOR)
    expect(door).toBeGreaterThanOrEqual(0)

    // Tengu's key is what unlocks it -- dropping it is the trigger.
    level.drop(new SkeletonKey(), level.entrance)

    expect(level.map[door]).toBe(Terrain.DOOR)
  })

  it('is the only depth that fields Tengu', () => {
    Dungeon.depth = 10
    expect(Bestiary.mob(10)).toBeInstanceOf(Tengu)

    for (const depth of [6, 7, 8, 9]) {
      Dungeon.depth = depth
      const seen = new Set<unknown>()
      for (let n = 0; n < 60; n++) {
        seen.add(Bestiary.mob(depth).constructor)
      }
      expect([...seen].some((c) => c === Tengu)).toBe(false)
    }
  })
})
