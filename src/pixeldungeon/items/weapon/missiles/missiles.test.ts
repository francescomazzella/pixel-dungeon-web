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

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Char } from '@/pixeldungeon/actors/Char'
import { Fire } from '@/pixeldungeon/actors/blobs/Fire'
import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Ghost } from '@/pixeldungeon/actors/mobs/npcs/Ghost'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Item } from '@/pixeldungeon/items/Item'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { Boomerang } from './Boomerang'
import { CurareDart } from './CurareDart'
import { Dart } from './Dart'
import { IncendiaryDart } from './IncendiaryDart'
import { Javelin } from './Javelin'
import { MissileWeapon } from './MissileWeapon'
import { Shuriken } from './Shuriken'
import { Tamahawk } from './Tamahawk'

/**
 * A fresh floor, rerolled until the hero is not boxed in: the entrance can sit
 * in a corner with no clear line of throw, which the tests here all need.
 */
function newGame(): Hero {
  for (let i = 0; i < 50; i++) {
    const hero = buildGame()
    try {
      lineFromHero(hero, 3)
      return hero
    } catch {
      // boxed in: roll another floor
    }
  }
  throw new Error('no floor with a clear line from the entrance')
}

function buildGame(): Hero {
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

/** A straight, see-through, empty line of cells out from the hero. */
function lineFromHero(hero: Hero, length: number): number[] {
  for (const step of [1, -1, Level.WIDTH, -Level.WIDTH]) {
    const cells: number[] = []
    for (let i = 1; i <= length; i++) {
      const c = hero.pos + step * i
      // See-through as well as passable: a closed door can be walked through
      // but stops a throw, so a line through one would end short of it.
      if (
        !Level.passable[c] ||
        Level.losBlocking[c] ||
        Dungeon.level.heaps.get(c) !== null ||
        Actor.findChar(c) !== null
      ) {
        break
      }
      cells.push(c)
    }
    if (cells.length === length) {
      return cells
    }
  }
  throw new Error('no clear line from the hero')
}

/** Puts the hero somewhere with a clear line of `length` cells. */
function heroWithLine(length: number): { hero: Hero; line: number[] } {
  for (let n = 0; n < 50; n++) {
    const hero = newGame()
    try {
      return { hero, line: lineFromHero(hero, length) }
    } catch {
      // Try another floor.
    }
  }
  throw new Error('no floor with a clear line')
}

/** A sturdy, unarmoured rat standing on a cell. */
function ratAt(cell: number): Rat {
  const rat = new Rat()
  rat.pos = cell
  rat.HP = rat.HT = 1000
  // No armour: a dart does as little as 1, which a rat's armour can absorb
  // whole, and the tests read a hit by the damage it does.
  rat.dr = () => 0
  Dungeon.level.mobs.add(rat)
  Actor.add(rat)
  return rat
}

/** Throws one of `stack` from the hero's pack at a cell, landing at once. */
function throwAt(hero: Hero, stack: Item, cell: number): void {
  ;(Item as unknown as { curUser: Hero }).curUser = hero
  ;(Item as unknown as { curItem: Item }).curItem = stack
  stack.cast(hero, cell)
}

beforeAll(() => {
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('throwing', () => {
  it('sends one of the stack to where it lands, when it hits nobody', () => {
    const { hero, line } = heroWithLine(3)
    const darts = new Dart(8)
    darts.collect(hero.belongings.backpack)

    throwAt(hero, darts, line[2] as number)

    expect(darts.getQuantity()).toBe(7)
    expect(Dungeon.level.heaps.get(line[2] as number)?.peek()).toBeInstanceOf(Dart)
  })

  it('attacks whoever it lands on, and a hit spends the missile', () => {
    const { hero, line } = heroWithLine(3)
    const rat = ratAt(line[2] as number)
    vi.spyOn(Char, 'hit').mockReturnValue(true)

    const darts = new Dart(8)
    darts.collect(hero.belongings.backpack)
    throwAt(hero, darts, rat.pos)

    expect(rat.HP).toBeLessThan(1000)
    expect(darts.getQuantity()).toBe(7)
    // Spent on the hit: nothing lies under the rat.
    expect(Dungeon.level.heaps.get(rat.pos)).toBeNull()
  })

  it('drops where it was thrown when it misses', () => {
    const { hero, line } = heroWithLine(3)
    const rat = ratAt(line[2] as number)
    vi.spyOn(Char, 'hit').mockReturnValue(false)

    const darts = new Dart(8)
    darts.collect(hero.belongings.backpack)
    throwAt(hero, darts, rat.pos)

    expect(rat.HP).toBe(1000)
    expect(Dungeon.level.heaps.get(rat.pos)?.peek()).toBeInstanceOf(Dart)
  })

  it('stops at the first creature in the way', () => {
    const { hero, line } = heroWithLine(3)
    const near = ratAt(line[0] as number)
    vi.spyOn(Char, 'hit').mockReturnValue(true)

    const darts = new Dart(8)
    darts.collect(hero.belongings.backpack)
    throwAt(hero, darts, line[2] as number)

    expect(near.HP).toBeLessThan(1000)
  })

  it('strikes with the missile itself: a thrown javelin cripples', () => {
    const { hero, line } = heroWithLine(3)
    const rat = ratAt(line[2] as number)
    vi.spyOn(Char, 'hit').mockReturnValue(true)

    const javelins = new Javelin(3)
    javelins.collect(hero.belongings.backpack)
    throwAt(hero, javelins, rat.pos)

    expect(rat.buff(Cripple)).not.toBeNull()
  })

  it('lets go of a held weapon to throw it, so it is not in two places', () => {
    const { hero, line } = heroWithLine(3)
    const sword = new ShortSword()
    hero.belongings.weapon = sword

    throwAt(hero, sword, line[2] as number)

    expect(hero.belongings.weapon).toBeNull()
    expect(Dungeon.level.heaps.get(line[2] as number)?.peek()).toBe(sword)
  })

  it('will not throw a cursed weapon it cannot let go of', () => {
    const { hero, line } = heroWithLine(3)
    const sword = new ShortSword()
    sword.cursed = true
    hero.belongings.weapon = sword

    throwAt(hero, sword, line[2] as number)

    expect(hero.belongings.weapon).toBe(sword)
    expect(Dungeon.level.heaps.get(line[2] as number)).toBeNull()
  })

  it('is half as accurate at point-blank range', () => {
    const { hero, line } = heroWithLine(3)
    const near = ratAt(line[0] as number)
    const far = ratAt(line[2] as number)
    hero.rangedWeapon = new Dart()

    expect(hero.attackSkill(near)).toBe(Math.trunc(hero.attackSkill(far) / 2))
    hero.rangedWeapon = null
  })
})

describe('the missiles', () => {
  let hero: Hero
  let rat: Rat

  beforeEach(() => {
    const setup = heroWithLine(2)
    hero = setup.hero
    rat = ratAt(setup.line[1] as number)
    hero.rangedWeapon = null
  })

  it('a curare dart paralyses', () => {
    new CurareDart().proc(hero, rat, 1)
    expect(rat.buff(Paralysis)).not.toBeNull()
  })

  it('a javelin cripples', () => {
    new Javelin().proc(hero, rat, 1)
    expect(rat.buff(Cripple)).not.toBeNull()
  })

  it('a tomahawk leaves its target bleeding by as much as it struck', () => {
    new Tamahawk().proc(hero, rat, 12)
    const bleeding = rat.buff(Bleeding)
    expect(bleeding).not.toBeNull()
    expect((bleeding as unknown as { level: number }).level).toBe(12)
  })

  it('an incendiary dart sets its target alight', () => {
    new IncendiaryDart().proc(hero, rat, 1)
    expect(rat.buff(Burning)).not.toBeNull()
  })

  it('an incendiary dart landing on something that burns starts a fire, and is used up', () => {
    const cell = rat.pos
    // Gone entirely: removed, and its cell freed, as Char.destroy would.
    Dungeon.level.mobs.delete(rat)
    Actor.remove(rat)
    Actor.freeCell(cell)
    Level.flamable[cell] = true

    const darts = new IncendiaryDart(3)
    darts.collect(hero.belongings.backpack)
    throwAt(hero, darts, cell)

    expect((Dungeon.level.blobs.get(Fire)?.volume ?? 0) > 0).toBe(true)
    expect(Dungeon.level.heaps.get(cell)).toBeNull()
  })

  it('a shuriken flies twice as fast', () => {
    // Strong enough for both, so neither is slowed by its weight.
    hero.STR = 20
    expect(new Shuriken().speedFactor(hero)).toBe(new Dart().speedFactor(hero) / 2)
  })

  it('each rolls a stack in upstream’s range, its top excluded', () => {
    const ranges: [() => Item, number, number][] = [
      [() => new Dart(), 5, 14],
      [() => new CurareDart(), 2, 4],
      [() => new IncendiaryDart(), 3, 5],
      [() => new Shuriken(), 5, 14],
      [() => new Javelin(), 5, 14],
      [() => new Tamahawk(), 5, 11],
    ]
    for (const [make, lo, hi] of ranges) {
      const seen = new Set<number>()
      for (let n = 0; n < 400; n++) {
        seen.add(make().random().getQuantity())
      }
      expect(Math.min(...seen)).toBe(lo)
      expect(Math.max(...seen)).toBe(hi)
    }
  })
})

describe('the boomerang', () => {
  it('comes back to the pack after a miss', () => {
    const { hero, line } = heroWithLine(3)
    const boomerang = new Boomerang()
    boomerang.collect(hero.belongings.backpack)

    vi.spyOn(Char, 'hit').mockReturnValue(false)
    const rat = ratAt(line[2] as number)
    throwAt(hero, boomerang, rat.pos)

    expect(hero.belongings.backpack.items).toContain(boomerang)
    expect(Dungeon.level.heaps.get(rat.pos)).toBeNull()
  })

  it('comes back to the hand that threw it', () => {
    const { hero, line } = heroWithLine(3)
    const boomerang = new Boomerang()
    hero.belongings.weapon = boomerang

    vi.spyOn(Char, 'hit').mockReturnValue(true)
    const rat = ratAt(line[2] as number)
    throwAt(hero, boomerang, rat.pos)

    expect(rat.HP).toBeLessThan(1000)
    expect(hero.belongings.weapon).toBe(boomerang)
  })

  it('does not stack, and can be upgraded', () => {
    const boomerang = new Boomerang()
    expect(boomerang.stackable).toBe(false)
    expect(boomerang.isUpgradable()).toBe(true)
    const before = boomerang.max()
    boomerang.upgrade()
    expect(boomerang.max()).toBe(before + 2)
  })
})

describe('the classes and their missiles', () => {
  it('only a huntress or a rogue may hold one as a melee weapon', () => {
    const hero = newGame()
    const dart = new Dart()
    for (const cls of ['WARRIOR', 'MAGE', 'ROGUE', 'HUNTRESS'] as const) {
      hero.heroClass = cls
      const canEquip = dart.actions(hero).includes('EQUIP')
      expect(canEquip).toBe(cls === 'ROGUE' || cls === 'HUNTRESS')
    }
  })

  it('a warrior throws as if three points weaker, a huntress two points stronger', () => {
    const hero = newGame()
    hero.STR = 10
    const javelin = new Javelin() // needs 15

    hero.heroClass = 'MAGE'
    const plain = javelin.acuracyFactor(hero)
    hero.heroClass = 'WARRIOR'
    expect(javelin.acuracyFactor(hero)).toBeCloseTo(plain / Math.pow(1.5, 3))
    hero.heroClass = 'HUNTRESS'
    expect(javelin.acuracyFactor(hero)).toBeCloseTo(plain * Math.pow(1.5, 2))
    expect(javelin.speedFactor(hero)).toBeLessThan(((hero.heroClass = 'MAGE'), javelin.speedFactor(hero)))
  })

  it('strength adds damage in melee -- and for a huntress, only when she throws', () => {
    const hero = newGame()
    hero.STR = 30
    const sword = new ShortSword()
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.999)

    hero.heroClass = 'WARRIOR'
    const meleeWarrior = sword.damageRoll(hero)
    hero.heroClass = 'HUNTRESS'
    const meleeHuntress = sword.damageRoll(hero)
    expect(meleeWarrior).toBeGreaterThan(meleeHuntress)

    hero.rangedWeapon = new Dart()
    const thrownHuntress = new Dart().damageRoll(hero)
    hero.heroClass = 'WARRIOR'
    const thrownWarrior = new Dart().damageRoll(hero)
    expect(thrownHuntress).toBeGreaterThan(thrownWarrior)
    hero.rangedWeapon = null
    spy.mockRestore()
  })

  it.each([
    ['WARRIOR', Dart, 8],
    ['ROGUE', Dart, 8],
  ] as const)('a %s starts with eight darts in the quickslot', (cls, Cls, n) => {
    const hero = newGame()
    HeroClasses.initHero(cls, hero)
    expect(hero.belongings.getItem(Cls)?.getQuantity()).toBe(n)
    expect(QuickSlot.primaryValue).toBe(Dart)
  })

  it('a warrior starts out knowing the potion of strength', () => {
    const hero = newGame()
    HeroClasses.initHero('WARRIOR', hero)
    expect(new PotionOfStrength().isKnown()).toBe(true)
  })

  it('a huntress starts with her boomerang in the quickslot', () => {
    const hero = newGame()
    HeroClasses.initHero('HUNTRESS', hero)
    const boomerang = hero.belongings.getItem(Boomerang)
    expect(boomerang).not.toBeNull()
    expect(QuickSlot.primaryValue).toBe(boomerang)
  })
})

describe('the generator', () => {
  it('rolls the missiles it should, and never the kit-only ones', () => {
    newGame()
    const seen = new Set<string>()
    for (let n = 0; n < 3000; n++) {
      seen.add(Generator.random('WEAPON').constructor.name)
    }
    for (const name of ['Javelin', 'IncendiaryDart', 'CurareDart', 'Shuriken', 'Tamahawk']) {
      expect(seen.has(name)).toBe(true)
    }
    for (const name of ['Dart', 'Boomerang', 'ShortSword']) {
      expect(seen.has(name)).toBe(false)
    }
  })

  it('the ghost never offers a missile as his reward', () => {
    for (let n = 0; n < 40; n++) {
      Ghost.Quest.reset()
      newGame()
      Dungeon.depth = 4
      Ghost.Quest.spawn(Dungeon.level)
      expect(Ghost.Quest.weapon).not.toBeInstanceOf(MissileWeapon)
    }
  })
})

describe('bleeding', () => {
  it('weakens each turn and ends', () => {
    const hero = newGame()
    const rat = ratAt(lineFromHero(hero, 1)[0] as number)
    const bleed = Buff.affect(rat, Bleeding) as Bleeding
    bleed.set(20)

    let turns = 0
    while (rat.buff(Bleeding) !== null && turns < 100) {
      ;(bleed as unknown as { act(): boolean }).act()
      turns++
    }
    expect(rat.buff(Bleeding)).toBeNull()
    expect(rat.HP).toBeLessThan(1000)
  })

  it('a bleed of one always ends at once: the roll excludes its top', () => {
    const hero = newGame()
    const rat = ratAt(lineFromHero(hero, 1)[0] as number)
    for (let n = 0; n < 50; n++) {
      const bleed = Buff.affect(rat, Bleeding) as Bleeding
      bleed.set(1)
      ;(bleed as unknown as { act(): boolean }).act()
      expect(rat.buff(Bleeding)).toBeNull()
    }
    expect(rat.HP).toBe(1000)
  })
})
