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

import '@/pixeldungeon/registry'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from './Level'
import { SewerLevel } from './SewerLevel'
import { Terrain } from './Terrain'

/**
 * Level generation is random all the way down, and several of its loops only
 * terminate when the dice cooperate. These tests generate many real levels per
 * depth and check the invariants every upstream level satisfies.
 */

const LEVELS_PER_DEPTH = 150

function generate(depth: number): SewerLevel {
  // In game, every level switch goes through Dungeon.resetLevel/newLevel, which
  // clears the actor list and the occupied-cell grid. Without that, the mobs of
  // every level generated before this one still hold their cells, and
  // RegularLevel.createMobs -- which retries randomRespawnCell until it does not
  // return -1 -- spins forever once they cover the standard rooms.
  Actor.clear()

  Dungeon.depth = depth
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  // Dungeon.newLevel clears Dungeon.level before building and assigns it after.
  // The order matters: Level.drop presses the cell it drops on only once the
  // level is current, and the special-room painters drop while painting.
  Dungeon.level = null as unknown as Level
  const level = new SewerLevel()
  level.create()
  Dungeon.level = level
  return level
}

/**
 * Cells a hero could eventually cross: passable now, or passable once found
 * (secret doors and traps), and never a chasm.
 */
function walkable(): boolean[] {
  const w = new Array<boolean>(Level.LENGTH)
  for (let i = 0; i < Level.LENGTH; i++) {
    w[i] = (Level.passable[i] || Level.secret[i] || Level.avoid[i]) && !Level.pit[i]
  }
  return w
}

beforeAll(() => {
  // `skipped()` warns once per unported path; that is expected noise here.
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

describe.each([1, 2, 3, 4])('SewerLevel generation at depth %i', (depth) => {
  it('places the entrance and exit on their own tiles', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth)
      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.EXIT)
      expect(level.entrance).not.toBe(level.exit)
    }
  })

  it('always connects the entrance to the exit', () => {
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth)
      // PathFinder.find returns null when `to` is unreachable from `from`.
      expect(PathFinder.find(level.entrance, level.exit, walkable())).not.toBeNull()
    }
  })

  it('seals the outer border', () => {
    const { WIDTH, HEIGHT } = Level
    const leaks: number[] = []
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      generate(depth)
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

  it('writes only whole-number terrain ids with defined flags', () => {
    // Collected rather than asserted per cell: 150 levels x 1024 cells of
    // individual expects cost seconds.
    const bad = new Set<number>()
    for (let n = 0; n < LEVELS_PER_DEPTH; n++) {
      const level = generate(depth)
      for (const t of level.map) {
        if (!Number.isInteger(t) || t < 0 || t >= Terrain.flags.length) bad.add(t)
      }
    }
    expect([...bad]).toEqual([])
  })
})

describe('Level.updateFieldOfView', () => {
  it('sees the hero cell and nothing past view distance', () => {
    for (let n = 0; n < 50; n++) {
      const level = generate(1)
      const hero = new Hero()
      hero.pos = level.entrance

      const fov = level.updateFieldOfView(hero)

      expect(fov[hero.pos]).toBe(true)
      let seen = 0
      for (let i = 0; i < Level.LENGTH; i++) {
        if (fov[i]) {
          seen++
          expect(Level.distance(hero.pos, i)).toBeLessThanOrEqual(hero.viewDistance)
        }
      }
      // An entrance room is at least 4x4, so more than the hero's own cell is visible.
      expect(seen).toBeGreaterThan(1)
    }
  })
})
