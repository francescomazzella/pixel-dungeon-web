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

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Badges } from '@/pixeldungeon/Badges'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { BurningFist, Larva, RottingFist, Yog } from '@/pixeldungeon/actors/mobs/Yog'
import { Amulet } from '@/pixeldungeon/items/Amulet'
import { SkeletonKey } from '@/pixeldungeon/items/keys/SkeletonKey'
import { Level } from '@/pixeldungeon/levels/Level'
import { HallsBossLevel } from '@/pixeldungeon/levels/HallsBossLevel'
import { LastLevel } from '@/pixeldungeon/levels/LastLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'

/** A real hero: the fakes a `press` or a `damage` call needs are too many to stub. */
function placeHero(pos: number): Hero {
  const hero = new Hero()
  hero.pos = pos
  Dungeon.hero = hero
  Actor.add(hero)
  return hero
}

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

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

describe('HallsBossLevel', () => {
  it('shuts the hero into a cell with the way out locked', () => {
    for (let n = 0; n < 40; n++) {
      const level = generate(25, () => new HallsBossLevel())

      expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
      expect(level.map[level.exit]).toBe(Terrain.LOCKED_EXIT)
      expect(level.viewDistance).toBe(3)
      expect(level.mobs.size).toBe(0)
      expect(level.respawner()).toBeNull()
    }
  })

  it('takes the stairs away when the hero steps out, and gives them back with the key', () => {
    const level = generate(25, () => new HallsBossLevel())
    const start = level.entrance

    // Anything but the arrival cell counts as stepping out.
    let out = -1
    for (let i = 0; i < Level.LENGTH; i++) {
      if (Level.passable[i] && i !== start) {
        out = i
        break
      }
    }
    expect(out).toBeGreaterThanOrEqual(0)

    const hero = placeHero(out)
    level.press(out, hero)

    // The way up is gone and the god is here.
    expect(level.entrance).toBe(-1)
    expect([...level.mobs].some((m) => m instanceof Yog)).toBe(true)

    // Its key puts the stairs back.
    level.drop(new SkeletonKey(), out)
    expect(level.entrance).toBe(start)
    expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
  })

  it('brings both fists up with the god', () => {
    const level = generate(25, () => new HallsBossLevel())
    let out = -1
    for (let i = 0; i < Level.LENGTH; i++) {
      if (Level.passable[i] && i !== level.entrance) {
        out = i
        break
      }
    }
    const hero = placeHero(out)
    level.press(out, hero)

    const mobs = [...level.mobs]
    expect(mobs.some((m) => m instanceof RottingFist)).toBe(true)
    expect(mobs.some((m) => m instanceof BurningFist)).toBe(true)
  })

  it('is the only depth that fields Yog', () => {
    Dungeon.depth = 25
    expect(Bestiary.mob(25)).toBeInstanceOf(Yog)
  })
})

describe('Yog', () => {
  beforeEach(() => {
    // fistsCount is static and upstream never resets it: one Yog exists per
    // run, and a fresh launch starts at zero. A test file makes several, so
    // the count has to be put back by hand.
    ;(Yog as unknown as { fistsCount: number }).fistsCount = 0
  })

  it('is shielded while his fists stand, and halves again for the second', () => {
    const level = generate(25, () => new HallsBossLevel())
    placeHero(level.entrance)

    const yog = new Yog()
    yog.pos = level.entrance
    level.mobs.add(yog)
    Actor.add(yog)

    // Both fists up: 100 damage arrives as 100 >> 2 = 25.
    yog.spawnFists()
    yog.HP = yog.HT
    yog.damage(100, 'a test')
    expect(yog.HT - yog.HP).toBe(25)

    // One fist down: 100 >> 1 = 50.
    const fists = [...level.mobs].filter((m) => m instanceof RottingFist || m instanceof BurningFist)
    fists[0].die('a test')
    yog.HP = yog.HT
    yog.damage(100, 'a test')
    expect(yog.HT - yog.HP).toBe(50)
  })

  it('buds a larva each time it is struck', () => {
    const level = generate(25, () => new HallsBossLevel())
    const hero = placeHero(level.entrance)

    const yog = new Yog()
    yog.pos = level.entrance
    level.mobs.add(yog)
    Actor.add(yog)

    expect([...level.mobs].filter((m) => m instanceof Larva)).toHaveLength(0)

    yog.defenseProc(hero, 10)

    expect([...level.mobs].filter((m) => m instanceof Larva).length).toBeGreaterThan(0)
  })

  it('takes its fists down with it, and drops the key', () => {
    const level = generate(25, () => new HallsBossLevel())
    placeHero(level.entrance)

    const yog = new Yog()
    yog.pos = level.entrance
    level.mobs.add(yog)
    Actor.add(yog)
    yog.spawnFists()

    yog.HP = 0
    yog.die('the hero')

    const left = [...level.mobs].filter((m) => m instanceof RottingFist || m instanceof BurningFist)
    expect(left).toHaveLength(0)

    const dropped = [...level.heaps.values()].flatMap((h) => h.items)
    expect(dropped.some((i) => i instanceof SkeletonKey)).toBe(true)
  })
})

describe('LastLevel', () => {
  it('is one chamber with the amulet on its pedestal', () => {
    const level = generate(26, () => new LastLevel())

    expect(level.map[level.entrance]).toBe(Terrain.ENTRANCE)
    expect(level.map[level.exit]).toBe(Terrain.LOCKED_EXIT)
    expect(level.map.filter((t) => t === Terrain.PEDESTAL).length).toBe(1)

    const dropped = [...level.heaps.values()].flatMap((h) => h.items)
    expect(dropped.some((i) => i instanceof Amulet)).toBe(true)

    // Nothing lives here.
    expect(level.mobs.size).toBe(0)
    expect(level.respawner()).toBeNull()
    expect(level.randomRespawnCell()).toBe(-1)
  })

  it('has no feeling: no water, grass or dark on the last floor', () => {
    const level = generate(26, () => new LastLevel())
    expect(level.feeling).toBe('NONE')
  })
})

describe('winning', () => {
  beforeEach(() => {
    Badges.reset()
    Statistics.reset()
  })

  it('earns the victory badge for the class that did it', () => {
    generate(26, () => new LastLevel())
    placeHero(Dungeon.level.entrance).heroClass = 'WARRIOR'

    Badges.validateVictory()

    expect(Badges.isUnlocked('VICTORY')).toBe(true)
    expect(Badges.isUnlocked('VICTORY_WARRIOR')).toBe(true)
    expect(Badges.isUnlocked('VICTORY_MAGE')).toBe(false)
  })

  it('crowns a player who has won with all four', () => {
    generate(26, () => new LastLevel())

    for (const cl of ['WARRIOR', 'MAGE', 'ROGUE'] as const) {
      placeHero(Dungeon.level.entrance).heroClass = cl
      Badges.validateVictory()
    }
    expect(Badges.isUnlocked('VICTORY_ALL_CLASSES')).toBe(false)

    placeHero(Dungeon.level.entrance).heroClass = 'HUNTRESS'
    Badges.validateVictory()
    expect(Badges.isUnlocked('VICTORY_ALL_CLASSES')).toBe(true)
  })
})
