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
import { King, Undead } from '@/pixeldungeon/actors/mobs/King'
import { ArmorKit } from '@/pixeldungeon/items/ArmorKit'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { Level } from './Level'
import { CityLevel } from './CityLevel'
import { CityBossLevel } from './CityBossLevel'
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

/** RegularLevel.rooms is protected; a white-box test needs the rooms it built. */
function roomsOf(level: Level): Set<{ type: string }> {
  return (level as unknown as { rooms: Set<{ type: string }> }).rooms
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

describe.each([16, 17, 18, 19])('CityLevel generation at depth %i', (depth) => {
  it('places the entrance and exit, and connects them', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new CityLevel())
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.EXIT)
      expect(PathFinder.find(level.entrance, level.exit, walkable())).not.toBeNull()
    }
  })

  it('seals the outer border', () => {
    const { WIDTH, HEIGHT } = Level
    const leaks: number[] = []
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      generate(depth, () => new CityLevel())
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

  it('has streets, not tunnels', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new CityLevel())
      expect([...roomsOf(level)].some((r) => r.type === 'TUNNEL')).toBe(false)
    }
  })

  it('writes only whole-number terrain ids with defined flags', () => {
    const bad = new Set<number>()
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth, () => new CityLevel())
      for (const t of level.map) {
        if (!Number.isInteger(t) || t < 0 || t >= Terrain.flags.length) bad.add(t)
      }
    }
    expect([...bad]).toEqual([])
  })
})

describe('CityBossLevel', () => {
  it('lays a throne hall with two pedestals and a locked way out', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(20, () => new CityBossLevel())

      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.LOCKED_EXIT)

      // Exactly the two the King fights from.
      expect(level.map.filter((t) => t === Terrain.PEDESTAL).length).toBe(2)
      expect(level.map[CityBossLevel.pedestal(true)]).toBe(Terrain.PEDESTAL)
      expect(level.map[CityBossLevel.pedestal(false)]).toBe(Terrain.PEDESTAL)

      // The hero starts in the library, below the hall.
      expect(level.map.some((t) => t === Terrain.BOOKSHELF)).toBe(true)
    }
  })

  it('starts the hero below the door, so the hall is still shut', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(20, () => new CityBossLevel())
      const door = level.map.findIndex((t) => t === Terrain.DOOR)
      expect(door).toBeGreaterThanOrEqual(0)
      // Stepping above the door's row is what triggers the fight.
      expect(Math.floor(level.entrance / Level.WIDTH)).toBeGreaterThan(Math.floor(door / Level.WIDTH))
    }
  })

  it('spawns nothing until the hero steps up', () => {
    for (let n = 0; n < 20; n++) {
      const level = generate(20, () => new CityBossLevel())
      expect(level.mobs.size).toBe(0)
      expect(level.respawner()).toBeNull()
      expect(level.randomRespawnCell()).toBe(-1)
    }
  })

  it('unlocks the hall when the skeleton key drops', () => {
    const level = generate(20, () => new CityBossLevel())

    // Seal it first, as stepping into the hall does.
    const door = level.map.findIndex((t) => t === Terrain.DOOR)
    Level.set(door, Terrain.LOCKED_DOOR)

    level.drop(new SkeletonKey(), level.entrance)

    expect(level.map[door]).toBe(Terrain.DOOR)
  })

  it('is the only depth that fields the King', () => {
    Dungeon.depth = 20
    expect(Bestiary.mob(20)).toBeInstanceOf(King)

    for (const depth of [16, 17, 18, 19]) {
      Dungeon.depth = depth
      const seen = new Set<unknown>()
      for (let n = 0; n < 60; n++) {
        seen.add(Bestiary.mob(depth).constructor)
      }
      expect([...seen].some((c) => c === King)).toBe(false)
    }
  })
})

describe('the King', () => {
  it('drops his key and his armour kit', () => {
    const level = generate(20, () => new CityBossLevel())
    const king = new King()
    king.pos = level.entrance
    level.mobs.add(king)
    Actor.add(king)

    king.HP = 0
    king.die('the hero')

    const dropped = [...level.heaps.values()].flatMap((h) => h.items)
    expect(dropped.some((i) => i instanceof SkeletonKey)).toBe(true)
    expect(dropped.some((i) => i instanceof ArmorKit)).toBe(true)
  })

  it('may hold a larger court the worse he is hurt', () => {
    const king = new King()
    const army = (hp: number): number => {
      king.HP = hp
      return (king as unknown as { maxArmySize(): number }).maxArmySize()
    }

    // 1 at full health, rising as his health falls.
    expect(army(king.HT)).toBe(1)
    expect(army(1)).toBeGreaterThan(army(king.HT))
    expect(army(Math.floor(king.HT / 2))).toBeGreaterThan(army(king.HT))
  })

  it('counts his court as they come and go', () => {
    generate(20, () => new CityBossLevel())
    Undead.count = 0

    const undead = new Undead()
    undead.pos = Dungeon.level.entrance
    Actor.add(undead)
    expect(Undead.count).toBe(1)

    Actor.remove(undead)
    expect(Undead.count).toBe(0)
  })
})
