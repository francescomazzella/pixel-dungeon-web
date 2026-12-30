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

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Dungeon } from '@/pixeldungeon/Dungeon'
// Loading the kind list is what lets Potion assign colours; the app does this
// from registry.ts and Generator.
import './PotionKinds'
import { Potion } from './Potion'
import { PotionOfExperience } from './PotionOfExperience'
import { PotionOfHealing } from './PotionOfHealing'
import { PotionOfStrength } from './PotionOfStrength'

/** `apply` is protected upstream too; drinking goes through it. */
function drink(potion: Potion, hero: Hero): void {
  ;(potion as unknown as { apply(hero: Hero): void }).apply(hero)
}

function newHero(): Hero {
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero('WARRIOR', hero)
  return hero
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

beforeEach(() => {
  Potion.initColors()
})

describe('unidentified potions', () => {
  it('wear a colour instead of their name', () => {
    const potion = new PotionOfHealing()

    expect(potion.isKnown()).toBe(false)
    expect(potion.getName()).toMatch(/^[a-z]+ potion$/)
    expect(potion.getName()).not.toContain('Healing')
    expect(potion.info()).toContain('Who knows what it will do')
  })

  it('give every kind a different colour and icon', () => {
    const kinds = [new PotionOfHealing(), new PotionOfExperience(), new PotionOfStrength()]

    const names = new Set(kinds.map((p) => p.getName()))
    const images = new Set(kinds.map((p) => p.getImage()))

    expect(names.size).toBe(kinds.length)
    expect(images.size).toBe(kinds.length)
  })

  it('show their name once identified, and stay identified for that kind', () => {
    const potion = new PotionOfHealing()
    potion.identify()

    expect(potion.isKnown()).toBe(true)
    expect(potion.getName()).toBe('Potion of Healing')
    expect(new PotionOfHealing().isKnown()).toBe(true)
    expect(new PotionOfExperience().isKnown()).toBe(false)
  })

  it('keep their colours across a save', () => {
    const before = new PotionOfHealing().getName()

    const bundle = new Bundle()
    Potion.save(bundle)
    Potion.restore(bundle)

    expect(new PotionOfHealing().getName()).toBe(before)
  })
})

describe('drinking from the pack', () => {
  it('leaves the pack, spends the turn and takes effect', () => {
    const hero = newHero()
    hero.HP = 5
    const potion = new PotionOfHealing()
    potion.collect(hero.belongings.backpack)
    expect(hero.belongings.backpack.items).toContain(potion)

    potion.execute(hero, Potion.AC_DRINK)

    expect(hero.belongings.backpack.items).not.toContain(potion)
    expect(hero.HP).toBe(hero.HT)
    expect(potion.isKnown()).toBe(true)
  })

  it('takes one from a stack and leaves the rest', () => {
    const hero = newHero()
    hero.HP = 5
    const first = new PotionOfHealing()
    first.collect(hero.belongings.backpack)
    new PotionOfHealing().collect(hero.belongings.backpack)
    expect(first.getQuantity()).toBe(2)

    first.execute(hero, Potion.AC_DRINK)

    expect(hero.belongings.backpack.items).toContain(first)
    expect(first.getQuantity()).toBe(1)
  })
})

describe('drinking', () => {
  it('heals to full', () => {
    const hero = newHero()
    hero.HP = 3

    drink(new PotionOfHealing(), hero)

    expect(hero.HP).toBe(hero.HT)
  })

  it('adds a point of strength', () => {
    const hero = newHero()
    const before = hero.STR

    drink(new PotionOfStrength(), hero)

    expect(hero.STR).toBe(before + 1)
  })

  it('fills the experience bar to the next level', () => {
    const hero = newHero()
    const level = hero.lvl

    drink(new PotionOfExperience(), hero)

    expect(hero.lvl).toBe(level + 1)
  })

  it('identifies the potion it just drank', () => {
    const hero = newHero()
    // Not strength: a warrior starts out knowing that one, as upstream.
    const potion = new PotionOfExperience()
    expect(potion.isKnown()).toBe(false)

    drink(potion, hero)

    expect(potion.isKnown()).toBe(true)
  })
})
