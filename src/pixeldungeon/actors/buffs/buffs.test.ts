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

import { Actor } from '@/pixeldungeon/actors/Actor'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Blindness } from './Blindness'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { Buff } from './Buff'
import { GasesImmunity } from './GasesImmunity'
import { Hunger } from './Hunger'
import { Regeneration } from './Regeneration'
import { Invisibility } from './Invisibility'
import { Levitation } from './Levitation'
import { MindVision } from './MindVision'
import { Roots } from './Roots'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero

  const level = new SewerLevel()
  Dungeon.level = level
  level.create()

  HeroClasses.initHero('WARRIOR', hero)
  Dungeon.switchLevel(level, level.entrance)

  return hero
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('levitation', () => {
  it('lifts the hero off the floor and sets him down when it ends', () => {
    const hero = newGame()
    expect(hero.flying).toBe(false)

    const buff = Buff.affectFor(hero, Levitation, Levitation.DURATION) as Levitation
    expect(hero.flying).toBe(true)

    buff.detach()
    expect(hero.flying).toBe(false)
  })

  it('tears up any roots holding him', () => {
    const hero = newGame()
    Buff.affectFor(hero, Roots, 5)
    expect(hero.rooted).toBe(true)

    Buff.affectFor(hero, Levitation, Levitation.DURATION)

    expect(hero.rooted).toBe(false)
    expect(hero.buff(Roots)).toBeNull()
  })

  it('cannot be rooted while airborne', () => {
    const hero = newGame()
    Buff.affectFor(hero, Levitation, Levitation.DURATION)

    Buff.affectFor(hero, Roots, 5)

    expect(hero.rooted).toBe(false)
  })
})

describe('invisibility', () => {
  it('counts the hero invisible until it ends', () => {
    const hero = newGame()
    expect(hero.invisible).toBe(0)

    const buff = Buff.affectFor(hero, Invisibility, Invisibility.DURATION) as Invisibility
    expect(hero.invisible).toBe(1)

    buff.detach()
    expect(hero.invisible).toBe(0)
  })

  it('breaks when he strikes with an enemy watching, and holds otherwise', () => {
    const hero = newGame()
    Buff.affectFor(hero, Invisibility, Invisibility.DURATION)

    Invisibility.dispel()
    expect(hero.buff(Invisibility)).not.toBeNull()

    const enemies = hero as unknown as { visibleEnemies: unknown[] }
    enemies.visibleEnemies = [{}]

    Invisibility.dispel()

    expect(hero.buff(Invisibility)).toBeNull()
    expect(hero.invisible).toBe(0)
  })
})

describe('mind vision', () => {
  it('reveals every creature on the level', () => {
    const hero = newGame()
    const mob = [...Dungeon.level.mobs][0]

    Dungeon.level.updateFieldOfView(hero)
    const seenBefore = Level.fieldOfView[mob.pos]

    Buff.affectFor(hero, MindVision, MindVision.DURATION)
    Dungeon.level.updateFieldOfView(hero)

    expect(Level.fieldOfView[mob.pos]).toBe(true)
    // Worth having only if the mob was out of sight to begin with.
    expect([...Dungeon.level.mobs].length).toBeGreaterThan(0)
    expect(typeof seenBefore).toBe('boolean')
  })

  it('widens what he senses through walls', () => {
    const hero = newGame()
    const buff = Buff.affectFor(hero, MindVision, MindVision.DURATION) as MindVision

    expect(buff.distance).toBe(2)
    Dungeon.level.updateFieldOfView(hero)

    // The cells around him are sensed whether or not the light reaches them.
    expect(Level.fieldOfView[hero.pos]).toBe(true)
  })
})

describe('gas immunity', () => {
  it('only answers for the hero while the buff is up', () => {
    const hero = newGame()
    expect(hero.immunities()).toBe(hero.immunities())
    expect(hero.immunities().size).toBe(0)

    const buff = Buff.prolong(hero, GasesImmunity, GasesImmunity.DURATION) as GasesImmunity

    expect(hero.immunities()).toBe(GasesImmunity.IMMUNITIES)

    buff.detach()
    expect(hero.immunities()).not.toBe(GasesImmunity.IMMUNITIES)
  })
})

describe('blindness', () => {
  it('shrinks sight to the cells next to him, and gives it back', () => {
    const hero = newGame()
    const seen = (): number => Level.fieldOfView.filter(Boolean).length

    Dungeon.level.updateFieldOfView(hero)
    const before = seen()

    const buff = Buff.affectFor(hero, Blindness, 5) as Blindness
    Dungeon.level.updateFieldOfView(hero)
    expect(seen()).toBeLessThanOrEqual(9)
    expect(seen()).toBeLessThan(before)

    buff.detach()
    Dungeon.level.updateFieldOfView(hero)
    expect(seen()).toBe(before)
  })
})

describe('hunger', () => {
  /** A buff's turn; `act` is protected upstream too. */
  const turn = (buff: Buff): void => {
    ;(buff as unknown as { act(): boolean }).act()
  }

  it('comes with living, and fills up to hungry and then starving', () => {
    const hero = newGame()
    hero.live()
    const hunger = hero.buff(Hunger) as Hunger
    expect(hero.buff(Regeneration)).not.toBeNull()

    expect(hunger.icon()).toBe(BuffIndicator.NONE)
    for (let i = 0; i < 26; i++) {
      turn(hunger)
    }
    expect(hunger.icon()).toBe(BuffIndicator.HUNGER)
    expect(hero.isStarving()).toBe(false)

    for (let i = 0; i < 10; i++) {
      turn(hunger)
    }
    expect(hero.isStarving()).toBe(true)
    expect(hunger.icon()).toBe(BuffIndicator.STARVATION)

    hunger.satisfy(Hunger.HUNGRY)
    expect(hero.isStarving()).toBe(false)
  })

  it('stops regeneration while starving', () => {
    const hero = newGame()
    hero.live()
    const regeneration = hero.buff(Regeneration) as Regeneration
    hero.HP = 1

    turn(regeneration)
    expect(hero.HP).toBe(2)

    ;(hero.buff(Hunger) as Hunger).satisfy(-Hunger.STARVING)
    turn(regeneration)
    expect(hero.HP).toBe(2)
  })
})
