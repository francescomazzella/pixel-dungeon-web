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
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { ClothArmor } from './armor/ClothArmor'
import { Dagger } from './weapon/melee/Dagger'
import { ShortSword } from './weapon/melee/ShortSword'
import { WarHammer } from './weapon/melee/WarHammer'

function newWarrior(): Hero {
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

describe('starting gear', () => {
  it('arms and armours a new warrior', () => {
    const hero = newWarrior()

    expect(hero.belongings.weapon).toBeInstanceOf(ShortSword)
    expect(hero.belongings.armor).toBeInstanceOf(ClothArmor)
    expect(hero.belongings.weapon?.isIdentified()).toBe(true)
    expect(hero.STR).toBe(Hero.STARTING_STR + 1)
  })

  it('fights with the weapon rather than bare fists', () => {
    const hero = newWarrior()
    const sword = hero.belongings.weapon as ShortSword

    for (let i = 0; i < 50; i++) {
      const damage = hero.damageRoll()
      expect(damage).toBeGreaterThanOrEqual(sword.min())
      // An excess-strength bonus can push the roll past the weapon's own max.
      expect(damage).toBeLessThanOrEqual(sword.max() + hero.STR - sword.STR)
    }

    // A bare fist rolls 1-1 at starting strength; the sword's ceiling is upstream's 12.
    expect(sword.max()).toBe(12)
  })

  it('takes the armour into account when hit', () => {
    const hero = newWarrior()
    const armor = hero.belongings.armor as ClothArmor

    expect(hero.dr()).toBe(armor.DR())
    expect(hero.tier()).toBe(armor.tier)

    hero.belongings.armor = null
    expect(hero.dr()).toBe(0)
  })
})

describe('equipping', () => {
  it('swaps the wielded weapon and keeps the old one', () => {
    const hero = newWarrior()
    const sword = hero.belongings.weapon as ShortSword
    const dagger = new Dagger()
    dagger.collect(hero.belongings.backpack)

    expect(dagger.doEquip(hero)).toBe(true)

    expect(hero.belongings.weapon).toBe(dagger)
    expect(hero.belongings.backpack.items).toContain(sword)
    expect(hero.belongings.backpack.items).not.toContain(dagger)
    expect(dagger.isEquipped(hero)).toBe(true)
  })

  it('refuses to unequip a cursed weapon', () => {
    const hero = newWarrior()
    const cursed = new Dagger()
    cursed.cursed = true
    cursed.collect(hero.belongings.backpack)
    cursed.doEquip(hero)

    expect(cursed.doUnequip(hero, true)).toBe(false)
    expect(hero.belongings.weapon).toBe(cursed)
  })

  it('makes a too-heavy weapon less accurate', () => {
    const hero = newWarrior()
    const hammer = new WarHammer()

    // The war hammer wants far more strength than a fresh warrior has.
    expect(hammer.STR).toBeGreaterThan(hero.STR)
    expect(hammer.acuracyFactor(hero)).toBeLessThan(1)
    expect(hammer.speedFactor(hero)).toBeGreaterThan(1)
  })
})
