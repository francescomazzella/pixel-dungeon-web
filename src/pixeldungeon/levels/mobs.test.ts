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

// Actor is imported FIRST on purpose: it makes the test enter the
// Actor -> Dungeon -> Level -> Actor cycle at Actor, the order under which
// Level.respawner's superclass used to come out undefined.
import '@/pixeldungeon/registry'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from './Level'
import { SewerLevel } from './SewerLevel'

/**
 * The mob layer: that a generated level is populated, that the population joins
 * the turn order, and that nothing in the spawn path depends on which module of
 * the Actor/Char/Level cycle happens to load first.
 */

function newGame(depth = 1): SewerLevel {
  Actor.clear()
  Dungeon.depth = depth
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  Dungeon.hero = new Hero()

  const level = new SewerLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level
  Dungeon.switchLevel(level, level.entrance)

  return level
}

beforeAll(() => {
  // `skipped()` warns once per unported path; that is expected noise here.
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('mob spawning', () => {
  it('populates a level and puts every mob in the turn order', () => {
    const level = newGame()

    expect(level.mobs.size).toBeGreaterThan(0)
    for (const mob of level.mobs) {
      expect(mob).toBeInstanceOf(Mob)
      expect(Level.passable[mob.pos]).toBe(true)
      expect(Actor.findChar(mob.pos)).toBe(mob)
    }
  })

  it('never spawns two mobs on one cell, over many levels', () => {
    for (let depth = 1; depth <= 4; depth++) {
      for (let i = 0; i < 25; i++) {
        const level = newGame(depth)
        const cells = new Set([...level.mobs].map((mob) => mob.pos))
        expect(cells.size).toBe(level.mobs.size)
      }
    }
  })

  it('builds its respawner whichever module of the cycle loaded first', () => {
    const level = newGame()
    expect(level.respawner()).toBeInstanceOf(Actor)
  })
})

describe('findPath', () => {
  it('gives up rather than hanging on a target off the map', () => {
    const level = newGame()
    const hero = Dungeon.hero as Hero

    for (const target of [hero.pos, -1, Level.LENGTH + 5, Number.NaN]) {
      expect(Dungeon.findPath(hero, hero.pos, target, Level.passable, Level.fieldOfView)).toBe(-1)
    }

    expect(level.mobs.size).toBeGreaterThan(0)
  })

  it('steps toward a wall rather than into it', () => {
    newGame()
    const hero = Dungeon.hero as Hero
    const wall = Level.passable.findIndex((passable) => !passable)

    // Upstream walks you as close as it can get: the step is a passable cell.
    const step = Dungeon.findPath(hero, hero.pos, wall, Level.passable, Level.fieldOfView)
    if (step !== -1) {
      expect(Level.passable[step] || Level.avoid[step]).toBe(true)
    }
  })
})
