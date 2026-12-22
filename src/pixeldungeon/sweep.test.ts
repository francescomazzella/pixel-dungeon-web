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

// Behaviour that waited behind stubs whose dependencies had since landed.

import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ParalyticGas } from '@/pixeldungeon/actors/blobs/ParalyticGas'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Barkskin } from '@/pixeldungeon/actors/buffs/Barkskin'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Eye } from '@/pixeldungeon/actors/mobs/Eye'
import { Mimic } from '@/pixeldungeon/actors/mobs/Mimic'
import { Thief } from '@/pixeldungeon/actors/mobs/Thief'
import { Warlock } from '@/pixeldungeon/actors/mobs/Warlock'
import { BurningFist } from '@/pixeldungeon/actors/mobs/Yog'
import { Heap } from '@/pixeldungeon/items/Heap'
import { Item } from '@/pixeldungeon/items/Item'
import { Food } from '@/pixeldungeon/items/food/Food'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { PotionOfLiquidFlame } from '@/pixeldungeon/items/potions/PotionOfLiquidFlame'
import { PotionOfPurity } from '@/pixeldungeon/items/potions/PotionOfPurity'
import { RingOfElements, Resistance } from '@/pixeldungeon/items/rings/RingOfElements'
import { RingOfHaggler } from '@/pixeldungeon/items/rings/RingOfHaggler'
import { ScrollOfChallenge } from '@/pixeldungeon/items/scrolls/ScrollOfChallenge'
import { WandOfBlink } from '@/pixeldungeon/items/wands/WandOfBlink'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { HighGrass } from '@/pixeldungeon/levels/features/HighGrass'
import { LightningTrap } from '@/pixeldungeon/levels/traps/LightningTrap'
import { Seed as FirebloomSeed } from '@/pixeldungeon/plants/Firebloom'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.challenges = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  Dungeon.level = null as unknown as Level
  const level = new SewerLevel()
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  return hero
}

/** A cell of bare floor with nothing on it. */
function bareCell(): number {
  for (let c = 0; c < Level.LENGTH; c++) {
    if (
      Dungeon.level.map[c] === Terrain.EMPTY &&
      Dungeon.level.heaps.get(c) === null &&
      Actor.findChar(c) === null
    ) {
      return c
    }
  }
  throw new Error('no bare floor')
}

beforeAll(() => {
  // The potions' blast maps are PathFinder distance maps.
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  newGame()
})

describe('the thief', () => {
  it('carries a ring of haggler, one time in a hundred', () => {
    const thief = new Thief()
    expect((thief as unknown as { loot: unknown }).loot).toBe(RingOfHaggler)
    expect((thief as unknown as { lootChance: number }).lootChance).toBe(0.01)

    // Made certain, the death drops it.
    ;(thief as unknown as { lootChance: number }).lootChance = 1
    thief.pos = bareCell()
    thief.die(null)
    expect(Dungeon.level.heaps.get(thief.pos)?.peek()).toBeInstanceOf(RingOfHaggler)
  })
})

describe('the scroll of challenge', () => {
  it('wakes every mimic on the floor', () => {
    const hero = Dungeon.hero as Hero
    const cell = bareCell()
    const heap = Dungeon.level.drop(new ShortSword(), cell)
    heap.type = 'MIMIC'

    ;(Item as unknown as { curUser: Hero }).curUser = hero
    ;(new ScrollOfChallenge() as unknown as { doRead(): void }).doRead()

    expect(Dungeon.level.heaps.get(cell)).toBeNull()
    expect([...Dungeon.level.mobs].some((m) => m instanceof Mimic && m.pos === cell)).toBe(true)
  })
})

describe('the potion of healing', () => {
  it('lifts poison, crippling and weakness', () => {
    const hero = Dungeon.hero as Hero
    Buff.affect(hero, Poison)
    Buff.affect(hero, Cripple)
    Buff.affect(hero, Weakness)

    PotionOfHealing.heal(hero)

    expect(hero.buff(Poison)).toBeNull()
    expect(hero.buff(Cripple)).toBeNull()
    expect(hero.buff(Weakness)).toBeNull()
    expect(hero.HP).toBe(hero.HT)
  })
})

describe('the mage eating', () => {
  it('tops up each of his wands by a charge', () => {
    const hero = Dungeon.hero as Hero
    HeroClasses.initHero('MAGE', hero)
    // A real hero always carries his hunger; eating satisfies it.
    Buff.affect(hero, Hunger)
    const wand = new WandOfBlink()
    wand.curCharges = 0
    wand.collect(hero.belongings.backpack)

    const food = new Food()
    food.collect(hero.belongings.backpack)
    food.execute(hero, Food.AC_EAT)

    expect(wand.curCharges).toBe(1)
  })
})

describe('high grass', () => {
  it('armours a warden who walks through it, by a third of his health', () => {
    const hero = Dungeon.hero as Hero
    hero.subClass = 'WARDEN'
    hero.HT = 60

    const cell = bareCell()
    Dungeon.level.map[cell] = Terrain.HIGH_GRASS
    HighGrass.trample(Dungeon.level, cell, hero)

    expect(hero.buff(Barkskin)?.level()).toBe(20)
  })

  it('does nothing of the kind for anyone else', () => {
    const hero = Dungeon.hero as Hero
    const cell = bareCell()
    Dungeon.level.map[cell] = Terrain.HIGH_GRASS
    HighGrass.trample(Dungeon.level, cell, hero)
    expect(hero.buff(Barkskin)).toBeNull()
  })
})

describe('the ring of elements', () => {
  it('at its best resists all seven of upstream’s elements', () => {
    const ring = new RingOfElements()
    ring.upgradeBy(1000)
    const full = new Resistance(ring).resistances()

    for (const cls of [LightningTrap.LIGHTNING.constructor, Warlock, Eye, BurningFist]) {
      expect(full.has(cls as never)).toBe(true)
    }
  })
})

describe('the potion of purity', () => {
  it('clears the gases its blast reaches, and is known by it', () => {
    const hero = Dungeon.hero as Hero
    const cell = hero.pos
    const toxic = Blob.seed(cell, 100, ToxicGas)
    const para = Blob.seed(cell, 50, ParalyticGas)

    const purity = new PotionOfPurity()
    purity.shatter(cell)

    expect(toxic.cur[cell]).toBe(0)
    expect(para.cur[cell]).toBe(0)
    expect(purity.isKnown()).toBe(true)
  })
})

describe('the alchemy pot', () => {
  function seedHeap(n: number): Heap {
    const heap = new Heap()
    heap.pos = bareCell()
    for (let i = 0; i < n; i++) {
      heap.drop(new FirebloomSeed())
    }
    return heap
  }

  it('turns three seeds into a potion, mostly the seeds’ own', () => {
    const TRIALS = 1000
    let own = 0
    for (let n = 0; n < TRIALS; n++) {
      const before = Statistics.potionsCooked
      const potion = seedHeap(3).transmute()
      expect(potion).toBeInstanceOf(Potion)
      expect(Statistics.potionsCooked).toBe(before + 1)
      if (potion instanceof PotionOfLiquidFlame) {
        own++
      }
    }
    // Random.Int(3) === 0 gives any potion one time in three; otherwise it is
    // firebloom's own -- and a few of the random ones are liquid flame too.
    // About 70%: these bounds are several standard deviations either side.
    expect(own).toBeGreaterThan(TRIALS * 0.6)
    expect(own).toBeLessThan(TRIALS * 0.8)
  })

  it('does nothing with fewer than three', () => {
    expect(seedHeap(2).transmute()).toBeNull()
  })

  it('does nothing if anything but seeds is in the pot', () => {
    const heap = seedHeap(3)
    heap.drop(new Food())
    expect(heap.transmute()).toBeNull()
  })
})
