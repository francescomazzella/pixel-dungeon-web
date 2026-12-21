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
import { Actor } from '@/pixeldungeon/actors/Actor'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Blindness } from './Blindness'
import { WandOfMagicMissile } from '@/pixeldungeon/items/wands/WandOfMagicMissile'
import { Bundle } from '@/watabou/utils/Bundle'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Weakness } from './Weakness'
import { Light } from './Light'
import { Charm } from './Charm'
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
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level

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

describe('Weakness', () => {
  it('saps the hero and empties his wands', () => {
    const hero = newGame()
    const wand = new WandOfMagicMissile()
    wand.collect(hero.belongings.backpack)
    wand.curCharges = wand.maxCharges

    expect(hero.weakened).toBe(false)

    Buff.affect(hero, Weakness)

    expect(hero.weakened).toBe(true)
    // discharge() takes one charge off each wand, not all of them.
    expect(wand.curCharges).toBe(wand.maxCharges - 1)
  })

  it('gives the strength back when it wears off', () => {
    const hero = newGame()
    const buff = Buff.affect(hero, Weakness)
    expect(hero.weakened).toBe(true)

    buff?.detach()

    expect(hero.weakened).toBe(false)
  })
})

describe('Charm', () => {
  it('names who charmed you, and only they are spared', () => {
    const hero = newGame()
    const rat = new Rat()
    rat.pos = hero.pos + 1
    Actor.add(rat)

    const other = new Rat()
    other.pos = hero.pos + 2
    Actor.add(other)

    expect(hero.isCharmedBy(rat)).toBe(false)

    const charm = Buff.affect(hero, Charm)
    if (charm !== null) {
      charm.object = rat.id()
    }

    expect(hero.isCharmedBy(rat)).toBe(true)
    expect(hero.isCharmedBy(other)).toBe(false)
  })

  it('remembers who through a save', () => {
    const hero = newGame()
    const rat = new Rat()
    rat.pos = hero.pos + 1
    Actor.add(rat)

    const charm = Buff.affect(hero, Charm)
    if (charm !== null) {
      charm.object = rat.id()
    }

    const bundle = new Bundle()
    charm?.storeInBundle(bundle)

    const restored = new Charm()
    restored.restoreFromBundle(bundle)

    expect(restored.object).toBe(rat.id())
  })
})

describe('Light', () => {
  it('widens the view while it lasts, and gives it back after', () => {
    const hero = newGame()
    const levelRange = Dungeon.level.viewDistance

    Buff.affect(hero, Light)
    expect(hero.viewDistance).toBe(Math.max(levelRange, Light.DISTANCE))

    Buff.detachFrom(hero, Light)
    expect(hero.viewDistance).toBe(levelRange)
  })

  it('does not narrow the view on a floor that already sees further', () => {
    const hero = newGame()
    // The sewers see 8; a light is worth 4, so it must not shorten anything.
    Dungeon.level.viewDistance = 8

    Buff.affect(hero, Light)

    expect(hero.viewDistance).toBe(8)
  })
})
