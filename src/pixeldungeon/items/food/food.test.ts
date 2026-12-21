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
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Heap } from '@/pixeldungeon/items/Heap'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { ChargrilledMeat } from './ChargrilledMeat'
import { Food } from './Food'
import { FrozenCarpaccio } from './FrozenCarpaccio'
import { MysteryMeat } from './MysteryMeat'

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
  hero.live()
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

describe('food', () => {
  it("is in every new hero's pack", () => {
    const hero = newGame()
    expect(hero.belongings.backpack.items.some((item) => item instanceof Food)).toBe(true)
  })

  it('empties the stomach by its energy, and a warrior heals a little', () => {
    const hero = newGame()
    const hunger = hero.buff(Hunger) as Hunger
    hunger.satisfy(-Hunger.STARVING)
    expect(hero.isStarving()).toBe(true)
    hero.HP = 1
    const eaten = Statistics.foodEaten

    const ration = hero.belongings.backpack.items.find((item) => item instanceof Food) as Food
    ration.execute(hero, Food.AC_EAT)

    expect(hero.isStarving()).toBe(false)
    expect(hero.HP).toBe(6)
    expect(Statistics.foodEaten).toBe(eaten + 1)
    expect(hero.belongings.backpack.items).not.toContain(ration)
  })
})

describe('mystery meat', () => {
  it('cooks in a fire', () => {
    newGame()
    const heap = new Heap()
    heap.drop(new MysteryMeat())

    heap.burn()

    expect(heap.peek()).toBeInstanceOf(ChargrilledMeat)
  })

  it('freezes in frost', () => {
    newGame()
    const heap = new Heap()
    heap.drop(new MysteryMeat())

    heap.freeze()

    expect(heap.peek()).toBeInstanceOf(FrozenCarpaccio)
  })

  it('keeps its quantity when cooked', () => {
    const meat = new MysteryMeat()
    meat.setQuantity(3)

    expect(ChargrilledMeat.cook(meat).getQuantity()).toBe(3)
    expect(FrozenCarpaccio.cook(meat).getQuantity()).toBe(3)
  })
})
