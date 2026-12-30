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
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { ConfusionGas } from '@/pixeldungeon/actors/blobs/ConfusionGas'
import { Barkskin } from '@/pixeldungeon/actors/buffs/Barkskin'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import '@/pixeldungeon/plants/PlantKinds'
import { Plant, Seed } from '@/pixeldungeon/plants/Plant'
import { Firebloom, Seed as FirebloomSeed } from '@/pixeldungeon/plants/Firebloom'
import { Icecap, Seed as IcecapSeed } from '@/pixeldungeon/plants/Icecap'
import { Sorrowmoss, Seed as SorrowmossSeed } from '@/pixeldungeon/plants/Sorrowmoss'
import { Dreamweed, Seed as DreamweedSeed } from '@/pixeldungeon/plants/Dreamweed'
import { Sungrass, Health, Seed as SungrassSeed } from '@/pixeldungeon/plants/Sungrass'
import { Earthroot, Armor, Seed as EarthrootSeed } from '@/pixeldungeon/plants/Earthroot'
import { Fadeleaf, Seed as FadeleafSeed } from '@/pixeldungeon/plants/Fadeleaf'
import { Rotberry, Seed as RotberrySeed } from '@/pixeldungeon/plants/Rotberry'

const ALL_SEEDS = [
  FirebloomSeed,
  IcecapSeed,
  SorrowmossSeed,
  DreamweedSeed,
  SungrassSeed,
  EarthrootSeed,
  FadeleafSeed,
  RotberrySeed,
]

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
  Actor.occupyCell(hero)

  return hero
}

/** A floor cell with nothing on it, so a plant has somewhere to go. */
/**
 * Plain floor, away from the hero and any item. Plain: a random floor's
 * first passable cell can be one a seed falls into rather than grows on.
 */
function freeCell(hero: Hero): number {
  for (let i = 0; i < Level.LENGTH; i++) {
    if (
      Dungeon.level.map[i] === Terrain.EMPTY &&
      !Level.pit[i] &&
      i !== hero.pos &&
      Dungeon.level.heaps.get(i) === null &&
      Dungeon.level.plants.get(i) === null
    ) {
      return i
    }
  }
  throw new Error('no free cell')
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
  Scroll.initLabels()
})

describe('seeds', () => {
  it('are eight kinds, each with its own sprite', () => {
    const images = ALL_SEEDS.map((S) => new S().getImage())
    expect(images).toHaveLength(8)
    expect(new Set(images).size).toBe(8)
  })

  it('name themselves after their plant', () => {
    expect(new FirebloomSeed().toString()).toContain('seed of Firebloom')
    expect(new SungrassSeed().toString()).toContain('seed of Sungrass')
  })

  it('are identified, not upgradable, and priced by the stack', () => {
    const seed = new IcecapSeed()
    expect(seed.isIdentified()).toBe(true)
    expect(seed.isUpgradable()).toBe(false)
    seed.setQuantity(3)
    expect(seed.price()).toBe(30)
  })

  it('offer PLANT as an action', () => {
    const hero = newGame()
    expect(new FirebloomSeed().actions(hero)).toContain(Seed.AC_PLANT)
  })

  it('couch into their own plant', () => {
    const pairs: [Seed, unknown][] = [
      [new FirebloomSeed(), Firebloom],
      [new IcecapSeed(), Icecap],
      [new SorrowmossSeed(), Sorrowmoss],
      [new DreamweedSeed(), Dreamweed],
      [new SungrassSeed(), Sungrass],
      [new EarthrootSeed(), Earthroot],
      [new FadeleafSeed(), Fadeleaf],
      [new RotberrySeed(), Rotberry],
    ]
    for (const [seed, cls] of pairs) {
      expect(seed.couch(0)).toBeInstanceOf(cls as never)
    }
  })

  it('each carry the alchemy potion they brew into', () => {
    for (const S of ALL_SEEDS) {
      expect(new S().alchemyClass).not.toBeNull()
    }
  })

  it('are rolled by the generator, but never a rotberry', () => {
    newGame()

    // Every seed class is literally named `Seed`, so constructor.name cannot
    // tell them apart -- identity is the only thing that can.
    const seen = new Set<unknown>()
    for (let i = 0; i < 600; i++) {
      const seed = Generator.random('SEED')
      expect(seed).toBeInstanceOf(Seed)
      seen.add(seed.constructor)
      // Rotberry's seed is prob 0 upstream and here: it is a quest item.
      expect(seed).not.toBeInstanceOf(RotberrySeed)
    }

    // The other seven should all turn up over 600 rolls.
    expect(seen.size).toBe(7)
    expect(seen.has(RotberrySeed)).toBe(false)
  })
})

describe('planting', () => {
  it('puts the plant on the level, where it can be found again', () => {
    const hero = newGame()
    const cell = freeCell(hero)

    const plant = Dungeon.level.plant(new FirebloomSeed(), cell)

    expect(plant).toBeInstanceOf(Firebloom)
    expect(plant.pos).toBe(cell)
    expect(Dungeon.level.plants.get(cell)).toBe(plant)
  })

  it('withers whatever grew there before', () => {
    const hero = newGame()
    const cell = freeCell(hero)

    Dungeon.level.plant(new FirebloomSeed(), cell)
    const second = Dungeon.level.plant(new IcecapSeed(), cell)

    expect(Dungeon.level.plants.get(cell)).toBe(second)
    expect(second).toBeInstanceOf(Icecap)
  })

  it('uproots on wither, so the cell is bare again', () => {
    const hero = newGame()
    const cell = freeCell(hero)

    const plant = Dungeon.level.plant(new SungrassSeed(), cell)
    plant.wither()

    expect(Dungeon.level.plants.get(cell)).toBeNull()
  })

  it('carries the level’s plants across a save', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new SorrowmossSeed(), cell)

    const bundle = new Bundle()
    Dungeon.level.storeInBundle(bundle)

    const loaded = new SewerLevel()
    loaded.restoreFromBundle(bundle)

    const back = loaded.plants.get(cell)
    expect(back).not.toBeNull()
    expect(back).toBeInstanceOf(Sorrowmoss)
    expect(back!.pos).toBe(cell)
  })
})

describe('what a plant does when touched', () => {
  it('firebloom sets a fire going', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new FirebloomSeed(), cell).activate(hero)
    expect(Dungeon.level.blobs.get(Fire)).toBeDefined()
  })

  it('sorrowmoss poisons whoever stepped on it', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new SorrowmossSeed(), cell).activate(hero)
    expect(hero.buff(Poison)).not.toBeNull()
  })

  it('dreamweed puts out confusion gas', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new DreamweedSeed(), cell).activate(hero)
    expect(Dungeon.level.blobs.get(ConfusionGas)).toBeDefined()
  })

  it('sungrass starts healing, and the healing stops when you walk away', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    hero.HP = 5
    Dungeon.level.plant(new SungrassSeed(), cell).activate(hero)

    const health = hero.buff(Health)
    expect(health).not.toBeNull()

    health!.act()
    expect(hero.HP).toBeGreaterThan(5)

    // Step off, and it lets go.
    hero.pos = hero.pos + 1
    health!.act()
    expect(hero.buff(Health)).toBeNull()
  })

  it('earthroot wraps you in armour that soaks damage then falls off', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new EarthrootSeed(), cell).activate(hero)

    const armor = hero.buff(Armor)
    expect(armor).not.toBeNull()
    expect(armor!.levelValue).toBe(hero.HT)

    // A small hit is swallowed whole.
    expect(armor!.absorb(3)).toBe(0)
    expect(armor!.levelValue).toBe(hero.HT - 3)

    // One bigger than what is left passes the remainder through, and it goes.
    const left = armor!.levelValue
    expect(armor!.absorb(left + 7)).toBe(7)
    expect(hero.buff(Armor)).toBeNull()
  })

  it('rotberry roots you, gasses you, and leaves a seed behind', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new RotberrySeed(), cell).activate(hero)

    expect(Dungeon.level.blobs.get(ToxicGas)).toBeDefined()
    expect(hero.buff(Roots)).not.toBeNull()
    const heap = Dungeon.level.heaps.get(cell)
    expect(heap).not.toBeNull()
    expect(heap!.items.some((i) => i instanceof RotberrySeed)).toBe(true)
  })

  it('fadeleaf moves the hero somewhere else', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    const before = hero.pos
    Dungeon.level.plant(new FadeleafSeed(), cell).activate(hero)
    expect(hero.pos).not.toBe(before)
  })

  it('icecap freezes without throwing, even with no fire about', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    expect(() => Dungeon.level.plant(new IcecapSeed(), cell).activate(hero)).not.toThrow()
  })

  it('always withers itself, whatever it was', () => {
    const hero = newGame()
    for (const S of ALL_SEEDS) {
      const cell = freeCell(hero)
      Dungeon.level.plants.delete(cell)
      const plant = Dungeon.level.plant(new S(), cell)
      plant.activate(hero)
      expect(Dungeon.level.plants.get(cell)).toBeNull()
      Dungeon.level.heaps.delete(cell)
    }
  })
})

describe('a warden', () => {
  it('grows barkskin from touching any plant', () => {
    const hero = newGame()
    hero.subClass = 'WARDEN'
    const cell = freeCell(hero)

    Dungeon.level.plant(new FirebloomSeed(), cell).activate(hero)

    const barkskin = hero.buff(Barkskin)
    expect(barkskin).not.toBeNull()
    expect(barkskin!.level()).toBe(Math.floor(hero.HT / 3))
  })

  it('does not, as an ordinary hero', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new FirebloomSeed(), cell).activate(hero)
    expect(hero.buff(Barkskin)).toBeNull()
  })
})

describe('the plant buffs reach the hero’s own numbers', () => {
  it('barkskin adds to damage reduction', () => {
    const hero = newGame()
    const bare = hero.dr()

    const barkskin = hero.buff(Barkskin) ?? null
    expect(barkskin).toBeNull()

    hero.subClass = 'WARDEN'
    const cell = freeCell(hero)
    Dungeon.level.plant(new SungrassSeed(), cell).activate(hero)

    expect(hero.dr()).toBe(bare + hero.buff(Barkskin)!.level())
  })

  it('barkskin counts down and falls off', () => {
    const hero = newGame()
    hero.subClass = 'WARDEN'
    const cell = freeCell(hero)
    Dungeon.level.plant(new SungrassSeed(), cell).activate(hero)

    const barkskin = hero.buff(Barkskin)!
    const start = barkskin.level()
    barkskin.act()
    expect(barkskin.level()).toBe(start - 1)

    for (let i = 0; i < start + 2; i++) {
      if (hero.buff(Barkskin) === null) break
      barkskin.act()
    }
    expect(hero.buff(Barkskin)).toBeNull()
  })

  it('herbal armour actually soaks a blow the hero takes', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new EarthrootSeed(), cell).activate(hero)

    const armor = hero.buff(Armor)!
    const before = armor.levelValue

    // Going through defenseProc is the point: absorb() working on its own
    // proves nothing unless the hero's own damage path consults it.
    const rat = [...Dungeon.level.mobs][0]
    const through = hero.defenseProc(rat, 5)

    expect(through).toBe(0)
    expect(armor.levelValue).toBe(before - 5)
  })

  it('herbal armour survives a save with what is left of it', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Dungeon.level.plant(new EarthrootSeed(), cell).activate(hero)
    const armor = hero.buff(Armor)!
    armor.absorb(4)

    const bundle = new Bundle()
    armor.storeInBundle(bundle)

    const loaded = new Armor()
    loaded.restoreFromBundle(bundle)
    expect(loaded.levelValue).toBe(armor.levelValue)
  })
})

describe('a seed thrown', () => {
  it('grows where it lands', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    const seed = new FirebloomSeed()
    ;(seed as unknown as { onThrow(c: number): void }).onThrow(cell)
    expect(Dungeon.level.plants.get(cell)).toBeInstanceOf(Firebloom)
  })

  it('but lands as an item on an alchemy pot, instead of growing', () => {
    const hero = newGame()
    const cell = freeCell(hero)
    Level.set(cell, Terrain.ALCHEMY)

    const seed = new FirebloomSeed()
    ;(seed as unknown as { onThrow(c: number): void }).onThrow(cell)

    expect(Dungeon.level.plants.get(cell)).toBeNull()
  })
})
