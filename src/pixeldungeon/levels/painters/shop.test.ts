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

import { beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { ImpShopkeeper } from '@/pixeldungeon/actors/mobs/npcs/ImpShopkeeper'
import { Imp } from '@/pixeldungeon/actors/mobs/npcs/Imp'
import { Shopkeeper } from '@/pixeldungeon/actors/mobs/npcs/Shopkeeper'
import { Ankh } from '@/pixeldungeon/items/Ankh'
import type { Heap } from '@/pixeldungeon/items/Heap'
import { Item } from '@/pixeldungeon/items/Item'
import { Torch } from '@/pixeldungeon/items/Torch'
import { Weightstone } from '@/pixeldungeon/items/Weightstone'
import { ScrollHolder } from '@/pixeldungeon/items/bags/ScrollHolder'
import { SeedPouch } from '@/pixeldungeon/items/bags/SeedPouch'
import { WandHolster } from '@/pixeldungeon/items/bags/WandHolster'
import { Food } from '@/pixeldungeon/items/food/Food'
import { Haggling, RingOfHaggler } from '@/pixeldungeon/items/rings/RingOfHaggler'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import { CavesLevel } from '@/pixeldungeon/levels/CavesLevel'
import { CityLevel } from '@/pixeldungeon/levels/CityLevel'
import { LastShopLevel } from '@/pixeldungeon/levels/LastShopLevel'
import { Level } from '@/pixeldungeon/levels/Level'
import { PrisonLevel } from '@/pixeldungeon/levels/PrisonLevel'
import type { Room } from '@/pixeldungeon/levels/Room'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { WndTradeItem } from '@/pixeldungeon/windows/WndTradeItem'

type LevelClass = new () => Level

function floor(depth: number, Cls: LevelClass): Level {
  Actor.clear()
  Dungeon.depth = depth
  Dungeon.gold = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  // Built as Dungeon.newLevel builds it, with no current level. Level.drop
  // skips the static pit map then -- which still describes the floor before,
  // and would drop wares down chasms that are not there.
  Dungeon.level = null as unknown as Level
  const level = new Cls()
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  return level
}

function shopRoom(level: Level): Room {
  const room = [...(level as unknown as { rooms: Iterable<Room> }).rooms].find((r) => r.type === 'SHOP')
  if (room === undefined) {
    throw new Error('no shop on this floor')
  }
  return room
}

function wares(level: Level): Heap[] {
  return level.heaps.values().filter((h) => h.type === 'FOR_SALE')
}

function keeper(level: Level): Shopkeeper | undefined {
  return [...level.mobs].find((m) => m instanceof Shopkeeper) as Shopkeeper | undefined
}

describe('the shops', () => {
  beforeEach(() => {
    Imp.Quest.reset()
    Imp.Quest.completed = false
  })

  it.each([
    [6, PrisonLevel, SeedPouch],
    [11, CavesLevel, ScrollHolder],
    [16, CityLevel, WandHolster],
  ] as const)(
    'on depth %i stock fifteen wares, its pouch and a weightstone among them',
    (depth, Cls, Pouch) => {
      const level = floor(depth, Cls)
      const room = shopRoom(level)

      const forSale = wares(level)
      expect(forSale.length).toBe(15)
      // Every ware is in the shop, one to a heap.
      for (const heap of forSale) {
        expect(room.insideCell(heap.pos)).toBe(true)
        expect(heap.items.length).toBe(1)
      }

      const stock = forSale.map((h) => h.peek())
      expect(stock.some((i) => i instanceof Pouch)).toBe(true)
      expect(stock.some((i) => i instanceof Weightstone)).toBe(true)
      expect(stock.some((i) => i instanceof Ankh)).toBe(true)

      // The keeper stands in the shop, on a cell of his own.
      const k = keeper(level)
      expect(k).toBeDefined()
      expect(k).not.toBeInstanceOf(ImpShopkeeper)
      expect(room.insideCell(k?.pos ?? -1)).toBe(true)
      expect(level.heaps.get(k?.pos ?? -1)).toBeNull()
    },
  )

  it('on the last floor, once the imp is paid, is his -- with torches, in a pool', () => {
    Imp.Quest.completed = true
    const level = floor(21, LastShopLevel)

    const forSale = wares(level)
    expect(forSale.length).toBe(14)
    expect(forSale.filter((h) => h.peek() instanceof Torch).length).toBe(2)

    const k = keeper(level)
    expect(k).toBeInstanceOf(ImpShopkeeper)

    // The floor round him is water.
    const around = Level.NEIGHBOURS8.map((n) => level.map[(k?.pos ?? 0) + n])
    expect(around.some((t) => t === Terrain.WATER)).toBe(true)
    expect(around).not.toContain(Terrain.EMPTY_SP)
  })

  it('is not there at all on the last floor if the imp was never paid', () => {
    const level = floor(21, LastShopLevel)
    expect(wares(level).length).toBe(0)
    expect(keeper(level)).toBeUndefined()
  })
})

describe('trading', () => {
  let level: Level
  let hero: Hero

  beforeEach(() => {
    Imp.Quest.completed = false
    level = floor(6, PrisonLevel)
    hero = Dungeon.hero as Hero
  })

  it('charges five times the worth, more the deeper, half with a ring of haggler', () => {
    const food = new Food()
    // Depth 6: depth / 5 + 1 is 2, in Java's integer division.
    expect(WndTradeItem.price(food)).toBe(food.price() * 5 * 2)

    Dungeon.depth = 16
    expect(WndTradeItem.price(food)).toBe(food.price() * 5 * 4)

    new Haggling(new RingOfHaggler()).attachTo(hero)
    expect(WndTradeItem.price(food)).toBe(Math.trunc((food.price() * 5 * 4) / 2))
  })

  it('buys a ware for its price, into the pack', () => {
    const heap = wares(level)[0] as Heap
    const ware = heap.peek() as Item
    const price = WndTradeItem.price(ware)
    Dungeon.gold = price + 7

    WndTradeItem.buy(heap)

    expect(Dungeon.gold).toBe(7)
    expect(hero.belongings.backpack.items).toContain(ware)
    expect(level.heaps.get(heap.pos)).toBeNull()
  })

  it('sells for the worth alone, and takes the item', () => {
    const sword = new ShortSword()
    sword.collect(hero.belongings.backpack)
    const worth = sword.price()

    WndTradeItem.sell(sword)

    expect(Dungeon.gold).toBe(worth)
    expect(hero.belongings.backpack.items).not.toContain(sword)
  })

  it('sells one of a stack, or the stack', () => {
    const food = new Food()
    food.setQuantity(3)
    food.collect(hero.belongings.backpack)
    const each = new Food().price()

    WndTradeItem.sellOne(food)
    expect(food.getQuantity()).toBe(2)
    expect(Dungeon.gold).toBe(each)

    WndTradeItem.sell(food)
    expect(hero.belongings.getItem(Food)).toBeNull()
    expect(Dungeon.gold).toBe(each * 3)
  })
})

describe('the shopkeeper', () => {
  it('flees at the first harm, and every ware goes with him', () => {
    Imp.Quest.completed = false
    const level = floor(6, PrisonLevel)
    const k = keeper(level) as Shopkeeper
    expect(wares(level).length).toBe(15)

    k.damage(1, null)

    expect(wares(level).length).toBe(0)
    expect(level.mobs.has(k)).toBe(false)
  })

  it('flees from a buff too', () => {
    Imp.Quest.completed = false
    const level = floor(6, PrisonLevel)
    const k = keeper(level) as Shopkeeper
    k.add(new Buff())
    expect(wares(level).length).toBe(0)
  })
})

describe('the weightstone', () => {
  it('balances a weapon for speed or accuracy, mends it, and is used up', () => {
    floor(6, PrisonLevel)
    const hero = Dungeon.hero as Hero
    // curUser is Item's static, which apply() reads.
    ;(Item as unknown as { curUser: Hero }).curUser = hero

    const stone = new Weightstone()
    stone.collect(hero.belongings.backpack)
    const sword = new ShortSword()
    // Durability is private on Item; worn down here by hand.
    const worn = sword as unknown as { durability: number }
    worn.durability = 1

    stone.apply(sword, true)

    expect(sword.imbue).toBe('SPEED')
    expect(worn.durability).toBe(sword.maxDurability())
    expect(hero.belongings.getItem(Weightstone)).toBeNull()

    const again = new Weightstone()
    again.collect(hero.belongings.backpack)
    again.apply(sword, false)
    expect(sword.imbue).toBe('ACCURACY')
  })
})
