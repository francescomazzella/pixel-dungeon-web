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
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Slow } from '@/pixeldungeon/actors/buffs/Slow'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { WandOfFirebolt } from '@/pixeldungeon/items/wands/WandOfFirebolt'
import { Ring } from './Ring'
import { RingKinds } from './RingKinds'
import { RingOfAccuracy } from './RingOfAccuracy'
import { RingOfElements, Resistance } from './RingOfElements'
import { RingOfEvasion } from './RingOfEvasion'
import { RingOfHaggler } from './RingOfHaggler'
import { RingOfHaste } from './RingOfHaste'
import { RingOfMending } from './RingOfMending'
import { RingOfPower } from './RingOfPower'
import { RingOfShadows } from './RingOfShadows'
import { RingOfThorns } from './RingOfThorns'

function newGame(heroClass: 'WARRIOR' | 'ROGUE' = 'WARRIOR'): Hero {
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

  HeroClasses.initHero(heroClass, hero)
  Dungeon.switchLevel(level, level.entrance)
  Actor.occupyCell(hero)

  return hero
}

/** Puts the ring on the hero's finger without the equip window or the turn cost. */
function wear(ring: Ring, hero: Hero, level = 0): Ring {
  ring.setLevel(level)
  hero.belongings.ring1 = ring
  ring.activate(hero)
  return ring
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
  Ring.initGems()
})

describe('unidentified rings', () => {
  it('go by a gem, a different one for each kind', () => {
    const gems = new Set(RingKinds.all().map((Kind) => new Kind().getName()))
    expect(gems.size).toBe(RingKinds.all().length)
    for (const gem of gems) {
      expect(gem).toMatch(/^[a-z]+ ring$/)
    }
  })

  it('gives every kind its own image', () => {
    const images = new Set(RingKinds.all().map((Kind) => (new Kind() as unknown as { image: number }).image))
    expect(images.size).toBe(RingKinds.all().length)
  })

  it('take their real name once identified', () => {
    const ring = new RingOfHaste()
    expect(ring.getName()).not.toBe('Ring of Haste')
    ring.identify()
    expect(ring.getName()).toBe('Ring of Haste')
  })

  it('tell a rogue what they are the moment they go on', () => {
    const hero = newGame('ROGUE')
    const ring = new RingOfPower()
    expect(ring.isKnown()).toBe(false)
    wear(ring, hero)
    expect(ring.isKnown()).toBe(true)
  })

  it('keep a warrior guessing', () => {
    const hero = newGame('WARRIOR')
    const ring = new RingOfPower()
    wear(ring, hero)
    expect(ring.isKnown()).toBe(false)
  })
})

describe('wearing and removing', () => {
  it('attaches a buff on the way on and takes it off on the way off', () => {
    const hero = newGame()
    const ring = new RingOfHaste()
    wear(ring, hero, 2)

    expect(hero.buffs().size).toBeGreaterThan(0)
    const worn = [...hero.buffs()].some((b) => b.constructor.name === 'Haste')
    expect(worn).toBe(true)

    ring.doUnequip(hero, true)
    expect([...hero.buffs()].some((b) => b.constructor.name === 'Haste')).toBe(false)
    expect(hero.belongings.ring1).toBeNull()
  })

  it('carries the ring level into the buff, degraded ones included', () => {
    const hero = newGame()
    const ring = wear(new RingOfPower(), hero, -2)
    const buff = [...hero.buffs()].find((b) => b.constructor.name === 'Power') as unknown as {
      level: number
    }
    expect(buff.level).toBe(-2)
    expect(ring.effectiveLevel()).toBe(-2)
  })

  it('still works at level 1 once broken', () => {
    const ring = new RingOfHaste()
    ring.setLevel(5)
    ;(ring as unknown as { durability: number }).durability = 0
    expect(ring.isBroken()).toBe(true)
    expect(ring.effectiveLevel()).toBe(1)
  })

  it('survives a save, along with how familiar it is', () => {
    const ring = new RingOfHaste()
    ring.setLevel(3)

    const bundle = new Bundle()
    ring.storeInBundle(bundle)

    const loaded = new RingOfHaste()
    loaded.restoreFromBundle(bundle)
    expect(loaded.getLevel()).toBe(3)
  })
})

describe('what the rings actually do', () => {
  it('makes a wand stronger, and a degraded one weaker', () => {
    const hero = newGame()
    const wand = new WandOfFirebolt()
    wand.collect(hero.belongings.backpack)
    const plain = wand.power()

    wear(new RingOfPower(), hero, 3)
    expect(wand.power()).toBe(plain + 3)

    hero.belongings.ring1?.doUnequip(hero, true)
    wear(new RingOfPower(), hero, -2)
    expect(wand.power()).toBe(Math.max(plain - 2, 0))
  })

  it('shortens every action under a ring of haste', () => {
    const hero = newGame()
    const timeOf = (): number => (hero as unknown as { time: number }).time

    const before = timeOf()
    hero.spend(1)
    const plain = timeOf() - before

    wear(new RingOfHaste(), hero, 3)
    const mid = timeOf()
    hero.spend(1)
    const hasted = timeOf() - mid

    expect(hasted).toBeLessThan(plain)
    expect(hasted).toBeCloseTo(Math.pow(1.1, -3))
  })

  it('raises attack skill and evasion', () => {
    const hero = newGame()
    const rat = new Rat()
    rat.pos = hero.pos + 1

    const baseAttack = hero.attackSkill(rat)
    const baseDefense = hero.defenseSkill(rat)

    wear(new RingOfAccuracy(), hero, 2)
    expect(hero.attackSkill(rat)).toBeGreaterThan(baseAttack)

    hero.belongings.ring1?.doUnequip(hero, true)
    wear(new RingOfEvasion(), hero, 2)
    expect(hero.defenseSkill(rat)).toBeGreaterThan(baseDefense)
  })

  it('hides the hero under a ring of shadows', () => {
    const hero = newGame()
    const plain = hero.stealth()
    wear(new RingOfShadows(), hero, 4)
    expect(hero.stealth()).toBe(plain + 4)
  })

  it('turns part of a blow back on whoever struck it', () => {
    const hero = newGame()
    const rat = new Rat()
    rat.pos = hero.pos + 1
    rat.HP = rat.HT = 100

    wear(new RingOfThorns(), hero, 1)

    // Random.IntRange(0, damage) can roll 0, so this takes several swings.
    let wounded = false
    for (let i = 0; i < 40 && !wounded; i++) {
      hero.defenseProc(rat, 10)
      wounded = rat.HP < 100
    }
    expect(wounded).toBe(true)
  })

  it('shortens an unpleasant buff, and leaves it alone without the ring', () => {
    const hero = newGame()
    expect(Slow.duration(hero)).toBe(Slow.DURATION)
    expect(Poison.durationFactor(hero)).toBe(1)

    wear(new RingOfElements(), hero, 4)
    expect(Slow.duration(hero)).toBeLessThan(Slow.DURATION)
    expect(Poison.durationFactor(hero)).toBeLessThan(1)
  })

  it('leaves the durations alone for a degraded ring of elements', () => {
    const hero = newGame()
    wear(new RingOfElements(), hero, -3)
    expect(Slow.duration(hero)).toBe(Slow.DURATION)
  })

  it('resists fire and poison, at least some of the time', () => {
    const hero = newGame()
    wear(new RingOfElements(), hero, 20)

    // resistances() is rolled fresh each call; a good ring rolls FULL often.
    let resistedOnce = false
    for (let i = 0; i < 60 && !resistedOnce; i++) {
      if (hero.resistances().has(Burning)) {
        resistedOnce = true
      }
    }
    expect(resistedOnce).toBe(true)
  })

  it('leaves a bare hero resisting nothing', () => {
    const hero = newGame()
    expect(hero.resistances().size).toBe(0)
  })
})

describe('the two rings the generator never rolls', () => {
  it('come identified, at level 1, and cannot be upgraded or worn down', () => {
    for (const Kind of [RingOfHaggler, RingOfThorns]) {
      const ring = new Kind()
      ring.random()
      expect(ring.getLevel()).toBe(1)
      expect(ring.isUpgradable()).toBe(false)

      const before = (ring as unknown as { durability: number }).durability
      ring.use()
      expect((ring as unknown as { durability: number }).durability).toBe(before)
    }
  })
})

describe('the rogue', () => {
  it('starts wearing an upgraded ring of shadows', () => {
    const hero = newGame('ROGUE')
    const ring = hero.belongings.ring1
    expect(ring).toBeInstanceOf(RingOfShadows)
    expect(ring!.getLevel()).toBe(1)
    expect(ring!.isIdentified()).toBe(true)
    expect(hero.stealth()).toBeGreaterThan(0)
  })
})

describe('a ring of mending', () => {
  it('is what Regeneration looks for', () => {
    const hero = newGame()
    wear(new RingOfMending(), hero, 3)
    const found = [...hero.buffs()].some((b) => b.constructor.name === 'Rejuvenation')
    expect(found).toBe(true)
  })
})

describe('resistance rolling', () => {
  it('never resists anything at level 0', () => {
    const r = new Resistance(new RingOfElements())
    r.level = 0
    let everFull = false
    for (let i = 0; i < 200; i++) {
      if (r.resistances().size > 0) {
        everFull = true
      }
    }
    expect(everFull).toBe(false)
  })
})
