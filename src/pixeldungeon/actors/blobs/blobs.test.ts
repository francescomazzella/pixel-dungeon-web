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

import '@/pixeldungeon/registry'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Bundle } from '@/watabou/utils/Bundle'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Frost } from '@/pixeldungeon/actors/buffs/Frost'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
// Level reaches the traps through `late`; loading this is what binds them.
import '@/pixeldungeon/levels/traps/Traps'
import { PotionOfFrost } from '@/pixeldungeon/items/potions/PotionOfFrost'
import { PotionOfLiquidFlame } from '@/pixeldungeon/items/potions/PotionOfLiquidFlame'
import { PotionOfToxicGas } from '@/pixeldungeon/items/potions/PotionOfToxicGas'
import { Blob } from './Blob'
import { Fire } from './Fire'
import { Freezing } from './Freezing'
import { ParalyticGas } from './ParalyticGas'
import { ToxicGas } from './ToxicGas'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero

  const level = new SewerLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level

  HeroClasses.initHero('WARRIOR', hero)
  Dungeon.switchLevel(level, level.entrance)

  return hero
}

/**
 * One turn of a blob. `act` is protected upstream too, and the Actor loop
 * cannot drive a blob on its own: a blob always asks for another turn, so a
 * list holding nothing else would never come back.
 */
function step(blob: Blob): void {
  ;(blob as unknown as { act(): boolean }).act()
}

/** A cell with four open neighbours, so a gas has somewhere to spread. */
function openCell(): number {
  for (let i = Level.WIDTH + 1; i < Level.LENGTH - Level.WIDTH - 1; i++) {
    if (
      !Level.solid[i] &&
      !Level.solid[i - 1] &&
      !Level.solid[i + 1] &&
      !Level.solid[i - Level.WIDTH] &&
      !Level.solid[i + Level.WIDTH]
    ) {
      return i
    }
  }
  throw new Error('no open cell on this level')
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('Blob', () => {
  it('keeps one blob of each kind on the level', () => {
    newGame()
    const cell = openCell()

    const first = Blob.seed(cell, 100, ToxicGas)
    const second = Blob.seed(cell, 50, ToxicGas)

    expect(second).toBe(first)
    expect(first.volume).toBe(150)
    expect(Dungeon.level.blobs.get(ToxicGas)).toBe(first)
  })

  it('spreads into its neighbours and thins out as it goes', () => {
    newGame()
    const cell = openCell()

    const gas = Blob.seed(cell, 1000, ParalyticGas)
    expect(gas.cur[cell + 1]).toBe(0)

    // act() evolves into `off` and then swaps the two maps.
    step(gas)

    expect(gas.cur[cell]).toBeLessThan(1000)
    expect(gas.cur[cell + 1]).toBeGreaterThan(0)

    // Diffusion is an average, not a share-out: a dense cloud gains volume as
    // it opens up, and only loses it once it is thin, each cell dropping by
    // one a turn. How long that takes depends on the room, so this waits.
    let turns = 0
    while (gas.volume > 0 && turns < 2000) {
      step(gas)
      turns++
    }
    expect(gas.volume).toBe(0)
  })

  it('clears a cell and takes its share out of the volume', () => {
    newGame()
    const cell = openCell()

    const gas = Blob.seed(cell, 100, ToxicGas)
    gas.seed(cell + 1, 40)
    expect(gas.volume).toBe(140)

    gas.clear(cell)

    expect(gas.cur[cell]).toBe(0)
    expect(gas.volume).toBe(40)
  })

  it('stores only the span it occupies, and restores it where it was', () => {
    newGame()
    const cell = openCell()

    const gas = Blob.seed(cell, 100, ToxicGas)
    gas.seed(cell + 2, 40)

    const bundle = new Bundle()
    gas.storeInBundle(bundle)

    expect(bundle.getInt('start')).toBe(cell)
    expect(bundle.getIntArray('cur')).toEqual([100, 0, 40])

    const restored = new ToxicGas()
    restored.restoreFromBundle(bundle)

    expect(restored.cur[cell]).toBe(100)
    expect(restored.cur[cell + 2]).toBe(40)
    expect(restored.volume).toBe(140)
  })
})

describe('ToxicGas', () => {
  it('hurts whoever stands in it', () => {
    const hero = newGame()

    // The damage is (HT + 5 + depth * 5) / 40, and the remainder is a coin
    // flip; a tough enough hero takes a whole point for certain.
    hero.HT = hero.HP = 100

    const gas = Blob.seed(hero.pos, 1000, ToxicGas)

    Actor.occupyCell(hero)
    step(gas)

    expect(hero.HP).toBeLessThan(hero.HT)
  })

  it('burns paralytic gas away where it is the thinner of the two', () => {
    newGame()
    const cell = openCell()

    const toxic = Blob.seed(cell, 100, ToxicGas)
    const paralytic = Blob.seed(cell, 40, ParalyticGas)

    step(toxic)

    expect(paralytic.cur[cell]).toBe(0)
    expect(paralytic.volume).toBe(0)
  })
})

describe('ParalyticGas', () => {
  it('holds whoever breathes it in place', () => {
    const hero = newGame()
    const gas = Blob.seed(hero.pos, 1000, ParalyticGas)

    Actor.occupyCell(hero)
    step(gas)

    expect(hero.buff(Paralysis)).not.toBeNull()
    expect(hero.paralysed).toBe(true)
  })
})

describe('Fire', () => {
  it('only takes in a cell that is not already alight', () => {
    newGame()
    const cell = openCell()

    const fire = Blob.seed(cell, 4, Fire)
    Blob.seed(cell, 4, Fire)

    expect(fire.cur[cell]).toBe(4)
    expect(fire.volume).toBe(4)
  })

  it('sets fire to whoever stands in it', () => {
    const hero = newGame()
    const fire = Blob.seed(hero.pos, 4, Fire)

    Actor.occupyCell(hero)
    step(fire)

    expect(hero.buff(Burning)).not.toBeNull()
  })

  it('spreads onto flammable ground and burns it away', () => {
    newGame()
    const cell = openCell()

    Level.set(cell, Terrain.EMPTY)
    Level.set(cell + 1, Terrain.GRASS)
    Dungeon.level.map[cell] = Terrain.EMPTY
    Dungeon.level.map[cell + 1] = Terrain.GRASS

    const fire = Blob.seed(cell, 1, Fire)

    // The first turn catches the grass, the following ones burn it down.
    for (let i = 0; i < 8; i++) {
      step(fire)
    }

    expect(Dungeon.level.map[cell + 1]).toBe(Terrain.EMBERS)
  })
})

describe('Freezing', () => {
  it('freezes whoever it touches and puts out the fire under them', () => {
    const hero = newGame()
    const fire = Blob.seed(hero.pos, 4, Fire)
    Actor.occupyCell(hero)

    Freezing.affect(hero.pos, fire)

    expect(hero.buff(Frost)).not.toBeNull()
    expect(hero.paralysed).toBe(true)
    expect(fire.cur[hero.pos]).toBe(0)
    expect(fire.volume).toBe(0)
  })

  it('leaves the paralysed flag up until both frost and paralysis are gone', () => {
    const hero = newGame()
    Actor.occupyCell(hero)

    Freezing.affect(hero.pos, null)
    const frost = hero.buff(Frost) as Frost
    const paralysis = new Paralysis()
    paralysis.attachTo(hero)

    frost.detach()
    expect(hero.paralysed).toBe(true)

    paralysis.detach()
    expect(hero.paralysed).toBe(false)
  })
})

describe('the potions that make them', () => {
  it('lays down a cloud of toxic gas where the flask lands', () => {
    newGame()
    const cell = openCell()

    new PotionOfToxicGas().shatter(cell)

    const gas = Dungeon.level.blobs.get(ToxicGas) as ToxicGas
    expect(gas.cur[cell]).toBe(1000)
  })

  it('starts a fire where the flask lands', () => {
    newGame()
    const cell = openCell()

    new PotionOfLiquidFlame().shatter(cell)

    const fire = Dungeon.level.blobs.get(Fire) as Fire
    expect(fire.cur[cell]).toBe(2)
  })

  it('freezes everything within sight of the flask, and puts out the fire', () => {
    const hero = newGame()
    Actor.occupyCell(hero)

    const fire = Blob.seed(hero.pos, 4, Fire)
    new PotionOfFrost().shatter(hero.pos)

    expect(hero.buff(Frost)).not.toBeNull()
    expect(fire.cur[hero.pos]).toBe(0)
  })
})

describe('the traps that make them', () => {
  it('fills the room with toxic gas and is spent', () => {
    const hero = newGame()
    const cell = openCell()

    Level.set(cell, Terrain.TOXIC_TRAP)
    Dungeon.level.press(cell, hero)

    const gas = Dungeon.level.blobs.get(ToxicGas) as ToxicGas
    expect(gas.cur[cell]).toBe(320)
    expect(Dungeon.level.map[cell]).toBe(Terrain.INACTIVE_TRAP)
  })

  it('poisons whoever stepped on it', () => {
    const hero = newGame()
    const cell = openCell()

    Level.set(cell, Terrain.POISON_TRAP)
    Dungeon.level.press(cell, hero)

    expect(hero.buff(Poison)).not.toBeNull()
  })
})
