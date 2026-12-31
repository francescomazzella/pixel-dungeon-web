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

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Random } from '@/watabou/utils/Random'
import '@/pixeldungeon/registry'
import { Badges } from '@/pixeldungeon/Badges'
import { Challenges } from '@/pixeldungeon/Challenges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Gold } from '@/pixeldungeon/items/Gold'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { Food } from '@/pixeldungeon/items/food/Food'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { ScrollOfIdentify } from '@/pixeldungeon/items/scrolls/ScrollOfIdentify'
import { ScrollOfUpgrade } from '@/pixeldungeon/items/scrolls/ScrollOfUpgrade'
import { WandOfBlink } from '@/pixeldungeon/items/wands/WandOfBlink'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Seed as FirebloomSeed } from '@/pixeldungeon/plants/Firebloom'
import { ScrollHolder } from './ScrollHolder'
import { SeedPouch } from './SeedPouch'
import { WandHolster } from './WandHolster'

function newGame(): Hero {
  Actor.clear()
  Badges.reset()
  Dungeon.challenges = 0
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

  hero.pos = level.entrance
  Actor.add(hero)
  return hero
}

describe('the pouches', () => {
  beforeEach(() => {
    newGame()
  })

  it('each take only their own kind', () => {
    expect(new SeedPouch().grab(new FirebloomSeed())).toBe(true)
    expect(new SeedPouch().grab(new ScrollOfIdentify())).toBe(false)
    expect(new ScrollHolder().grab(new ScrollOfIdentify())).toBe(true)
    expect(new ScrollHolder().grab(new WandOfBlink())).toBe(false)
    expect(new WandHolster().grab(new WandOfBlink())).toBe(true)
    expect(new WandHolster().grab(new FirebloomSeed())).toBe(false)
  })

  it('gathers its kind out of the backpack when picked up', () => {
    const hero = Dungeon.hero as Hero
    const pack = hero.belongings.backpack
    const scroll = new ScrollOfIdentify()
    scroll.collect(pack)
    const food = new Food()
    food.collect(pack)

    const holder = new ScrollHolder()
    holder.collect(pack)

    expect(holder.items).toContain(scroll)
    expect(pack.items).not.toContain(scroll)
    // What it does not take stays where it was.
    expect(pack.items).toContain(food)
  })

  it('keeps the wands in a holster charging', () => {
    const hero = Dungeon.hero as Hero
    const wand = new WandOfBlink()
    const charge = vi.spyOn(wand, 'charge')

    const holster = new WandHolster()
    holster.items.push(wand)
    holster.collect(hero.belongings.backpack)
    expect(charge).toHaveBeenCalledWith(hero)

    const stop = vi.spyOn(wand, 'stopCharging')
    holster.onDetach()
    expect(stop).toHaveBeenCalled()
  })

  it('earns the badge only once all three have been bought', () => {
    const display = vi.spyOn(Badges, 'displayBadge')
    const pack = (Dungeon.hero as Hero).belongings.backpack

    new SeedPouch().collect(pack)
    new ScrollHolder().collect(pack)
    expect(display).not.toHaveBeenCalledWith('ALL_BAGS_BOUGHT')

    new WandHolster().collect(pack)
    expect(display).toHaveBeenCalledWith('ALL_BAGS_BOUGHT')
    display.mockRestore()
  })
})

describe('dropping under a challenge', () => {
  beforeEach(() => {
    newGame()
  })

  /**
   * Drops on bare floor with nothing on it, and returns the one thing there.
   * Bare floor, because the drop presses the cell: high grass trampled that
   * way can shake a seed or a dewdrop into the same heap. Drawn from the
   * whole floor: \`randomRespawnCell\` picks only from standard rooms, which
   * on some floors hold no bare cell, and waiting on it would spin forever.
   */
  function dropped(item: { price(): number }) {
    const cells: number[] = []
    for (let c = 0; c < Level.LENGTH; c++) {
      if (Dungeon.level.map[c] === Terrain.EMPTY && Dungeon.level.heaps.get(c) === null) {
        cells.push(c)
      }
    }
    expect(cells.length).toBeGreaterThan(0)
    const cell = Random.element(cells)

    const heap = Dungeon.level.drop(item as never, cell)
    expect(heap.items.length).toBe(1)
    return heap.items[0]
  }

  it.each([
    ['no food', Challenges.NO_FOOD, () => new Food()],
    ['no armour', Challenges.NO_ARMOR, () => new ClothArmor()],
    ['no healing', Challenges.NO_HEALING, () => new PotionOfHealing()],
    ['no herbalism', Challenges.NO_HERBALISM, () => new SeedPouch()],
    ['no scrolls', Challenges.NO_SCROLLS, () => new ScrollOfIdentify()],
    ['no scrolls (holder)', Challenges.NO_SCROLLS, () => new ScrollHolder()],
  ])('%s turns what it forbids into its worth in gold', (_name, mask, make) => {
    Dungeon.challenges = mask
    const item = make()
    const worth = item.price()

    const got = dropped(item)
    expect(got).toBeInstanceOf(Gold)
    expect(got?.getQuantity()).toBe(worth)
  })

  it('leaves the same things alone with no challenge', () => {
    for (const make of [() => new Food(), () => new ClothArmor(), () => new ScrollOfIdentify()]) {
      const item = make()
      expect(dropped(item)).toBe(item)
    }
  })

  it('still lets scrolls of upgrade be found with no scrolls', () => {
    Dungeon.challenges = Challenges.NO_SCROLLS
    const scroll = new ScrollOfUpgrade()
    expect(dropped(scroll)).toBe(scroll)
  })
})

describe('the alchemy pot', () => {
  it('takes only seeds; anything else lands beside it', () => {
    newGame()
    const level = Dungeon.level
    const pot = level.randomRespawnCell()
    level.map[pot] = Terrain.ALCHEMY
    for (const n of Level.NEIGHBOURS8) {
      level.map[pot + n] = Terrain.EMPTY_SP
    }

    const seed = new FirebloomSeed()
    expect(level.drop(seed, pot).pos).toBe(pot)

    for (let i = 0; i < 20; i++) {
      const heap = level.drop(new Food(), pot)
      expect(heap.pos).not.toBe(pot)
      expect(Level.adjacent(heap.pos, pot)).toBe(true)
    }
  })
})
