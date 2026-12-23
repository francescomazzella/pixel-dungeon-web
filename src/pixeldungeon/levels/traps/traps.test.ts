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

// The traps as the level springs them: by the hero, by monsters, and hidden.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { AlarmTrap } from './AlarmTrap'
import { GrippingTrap } from './GrippingTrap'
import { SummoningTrap } from './SummoningTrap'
import { Traps } from './Traps'

function newGame(depth = 3): Hero {
  Actor.clear()
  Dungeon.depth = depth
  Dungeon.challenges = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  Dungeon.level = null as unknown as Level
  const level = new SewerLevel()
  level.create()
  Dungeon.level = level
  for (const mob of [...level.mobs]) {
    level.mobs.delete(mob)
  }

  hero.pos = level.entrance
  Actor.add(hero)
  Buff.affect(hero, Hunger)
  return hero
}

/** A floor cell away from the hero whose eight neighbours are open floor, all laid bare. */
function openCell(): number {
  const hero = Dungeon.hero as Hero
  for (let cell = Level.WIDTH + 1; cell < Level.LENGTH - Level.WIDTH - 1; cell++) {
    if (Level.distance(cell, hero.pos) < 4) {
      continue
    }
    const around = [cell, ...Level.NEIGHBOURS8.map((d) => cell + d)]
    // No creature and no heap: a chest on the cell would turn a drop aside.
    if (
      around.every(
        (c) =>
          Level.passable[c] &&
          !Level.avoid[c] &&
          Actor.findChar(c) === null &&
          Dungeon.level.heaps.get(c) === null,
      )
    ) {
      for (const c of around) {
        Level.set(c, Terrain.EMPTY)
      }
      return cell
    }
  }
  throw new Error('no open cell')
}

function addRat(pos: number): Rat {
  const rat = new Rat()
  rat.pos = pos
  Dungeon.level.mobs.add(rat)
  Actor.add(rat)
  return rat
}

const TRAPS = [
  ['TOXIC', 'ToxicTrap'],
  ['FIRE', 'FireTrap'],
  ['PARALYTIC', 'ParalyticTrap'],
  ['POISON', 'PoisonTrap'],
  ['ALARM', 'AlarmTrap'],
  ['LIGHTNING', 'LightningTrap'],
  ['GRIPPING', 'GrippingTrap'],
  ['SUMMONING', 'SummoningTrap'],
] as const

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  newGame()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('Level.press', () => {
  it('springs each trap, visible or hidden, as itself, and spends it', () => {
    for (const [terrain, name] of TRAPS) {
      for (const hidden of [false, true]) {
        newGame()
        const hero = Dungeon.hero as Hero
        const cell = openCell()
        const tile = (Terrain as unknown as Record<string, number>)[
          (hidden ? 'SECRET_' : '') + terrain + '_TRAP'
        ]
        Level.set(cell, tile)

        const spies = TRAPS.map(([, n]) => vi.spyOn(Traps[n], 'trigger').mockImplementation(() => {}))
        hero.pos = cell
        Dungeon.level.press(cell, hero)

        const fired = TRAPS.filter((_, i) => spies[i].mock.calls.length > 0).map(([, n]) => n)
        expect(fired, `${hidden ? 'hidden ' : ''}${terrain}`).toEqual([name])
        expect(spies[TRAPS.findIndex(([, n]) => n === name)]).toHaveBeenCalledWith(cell, hero)
        expect(Dungeon.level.map[cell]).toBe(Terrain.INACTIVE_TRAP)
        vi.restoreAllMocks()
      }
    }
  })
})

describe('Level.mobPress', () => {
  it('springs every kind of trap under a monster, and spends it', () => {
    for (const [terrain, name] of TRAPS) {
      newGame()
      const cell = openCell()
      Level.set(cell, (Terrain as unknown as Record<string, number>)[terrain + '_TRAP'])
      const rat = addRat(cell)

      const spies = TRAPS.map(([, n]) => vi.spyOn(Traps[n], 'trigger').mockImplementation(() => {}))
      Dungeon.level.mobPress(rat)

      const fired = TRAPS.filter((_, i) => spies[i].mock.calls.length > 0).map(([, n]) => n)
      expect(fired, terrain).toEqual([name])
      expect(spies[TRAPS.findIndex(([, n]) => n === name)]).toHaveBeenCalledWith(cell, rat)
      expect(Dungeon.level.map[cell]).toBe(Terrain.INACTIVE_TRAP)
      vi.restoreAllMocks()
    }
  })
})

describe('AlarmTrap', () => {
  it('calls every other monster on the floor to the trap', () => {
    const cell = openCell()
    const trigger = addRat(cell)
    const far = addRat(Dungeon.level.randomRespawnCell())
    far.state = far.SLEEPEING
    const before = trigger.target

    AlarmTrap.trigger(cell, trigger)

    expect(far.target).toBe(cell)
    expect(far.state).toBe(far.WANDERING)
    expect(trigger.target).toBe(before)
  })
})

describe('GrippingTrap', () => {
  it('bleeds by depth, less a roll of half the armour, and cripples', () => {
    newGame(7)
    const cell = openCell()
    const rat = addRat(cell)
    rat.dr = () => 6

    const roll = vi.spyOn(Random, 'IntRange').mockReturnValue(2)
    GrippingTrap.trigger(cell, rat)
    expect(roll).toHaveBeenCalledWith(0, 3)

    const bleeding = rat.buff(Bleeding) as Bleeding
    expect((bleeding as unknown as { level: number }).level).toBe(7 + 3 - 2)
    expect(rat.buff(Cripple)).not.toBeNull()
  })

  it('never bleeds a negative amount', () => {
    const cell = openCell()
    const rat = addRat(cell)
    vi.spyOn(Random, 'IntRange').mockReturnValue(100)
    GrippingTrap.trigger(cell, rat)
    expect((rat.buff(Bleeding) as unknown as { level: number }).level).toBe(0)
  })
})

describe('SummoningTrap', () => {
  it('brings one to three wandering monsters in around the trap', () => {
    const counts = new Set<number>()
    for (let i = 0; i < 40; i++) {
      const hero = newGame()
      const cell = openCell()
      hero.pos = cell
      SummoningTrap.trigger(cell, hero)

      const mobs = [...Dungeon.level.mobs] as Mob[]
      expect(mobs.length).toBeGreaterThanOrEqual(1)
      expect(mobs.length).toBeLessThanOrEqual(3)
      counts.add(mobs.length)
      const cells = new Set(mobs.map((m) => m.pos))
      expect(cells.size).toBe(mobs.length)
      for (const mob of mobs) {
        expect(Level.adjacent(mob.pos, cell)).toBe(true)
        expect(mob.state).toBe(mob.WANDERING)
        // Each is in the turn order, two turns out. (The cells the placeholder
        // held are not handed over here: as upstream, the next Actor.process
        // rebuilds the occupancy map from the actors themselves.)
        expect((mob as unknown as { cooldown(): number }).cooldown()).toBe(2)
      }
      // The hero keeps the trap's own cell.
      expect(Actor.findChar(cell)).toBe(hero)
    }
    expect([...counts].sort()).toEqual([1, 2, 3])
  })

  it('summons nothing on a boss floor', () => {
    const hero = Dungeon.hero as Hero
    const cell = openCell()
    Dungeon.depth = 5
    SummoningTrap.trigger(cell, hero)
    expect(Dungeon.level.mobs.size).toBe(0)
  })
})
