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
import { Gold } from '@/pixeldungeon/items/Gold'
import { Heap } from '@/pixeldungeon/items/Heap'
import { Frost } from '@/pixeldungeon/actors/buffs/Frost'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Mimic } from '@/pixeldungeon/actors/mobs/Mimic'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Item } from './Item'

/** A plain item, standing in for the real ones until the item packages land. */
class Pebble extends Item {
  constructor() {
    super()
    this.name = 'pebble'
    this.image = 1
  }
}

class Coin extends Item {
  constructor() {
    super()
    this.name = 'coin'
    this.image = 2
    this.stackable = true
  }
}

function newGame(): SewerLevel {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  Dungeon.hero = new Hero()

  const level = new SewerLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level
  Dungeon.switchLevel(level, level.entrance)

  return level
}

/**
 * A cell of bare floor with nothing on it. Bare, because a drop presses the
 * cell, and trampled high grass can shake a seed or dewdrop into the heap.
 */
function floorCell(level: SewerLevel): number {
  const cell = Level.passable.findIndex(
    (passable, i) =>
      passable && level.map[i] === Terrain.EMPTY && level.heaps.get(i) === null && i !== level.entrance,
  )
  expect(cell).toBeGreaterThan(-1)
  return cell
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
})

describe('dropping items', () => {
  it('puts an item on the floor as a heap', () => {
    const level = newGame()
    const cell = floorCell(level)
    const pebble = new Pebble()

    const heap = level.drop(pebble, cell)

    expect(heap.pos).toBe(cell)
    expect(level.heaps.get(cell)).toBe(heap)
    expect(heap.peek()).toBe(pebble)
    expect(heap.image()).toBe(pebble.getImage())
  })

  it('merges into the heap already on the cell, newest on top', () => {
    const level = newGame()
    const cell = floorCell(level)
    const first = new Pebble()
    const second = new Pebble()

    const heap = level.drop(first, cell)
    expect(level.drop(second, cell)).toBe(heap)

    expect(heap.size()).toBe(2)
    expect(heap.peek()).toBe(second)
  })

  it('stacks stackable items instead of piling them up', () => {
    const level = newGame()
    const cell = floorCell(level)

    const heap = level.drop(new Coin(), cell)
    level.drop(new Coin(), cell)
    level.drop(new Coin(), cell)

    expect(heap.size()).toBe(1)
    expect((heap.peek() as Item).getQuantity()).toBe(3)
  })

  it('hands items back one at a time and clears the heap when it empties', () => {
    const level = newGame()
    const cell = floorCell(level)
    const first = new Pebble()
    const second = new Pebble()
    const heap = level.drop(first, cell)
    level.drop(second, cell)

    expect(heap.pickUp()).toBe(second)
    expect(level.heaps.get(cell)).toBe(heap)

    expect(heap.pickUp()).toBe(first)
    expect(heap.isEmpty()).toBe(true)
    expect(level.heaps.get(cell)).toBeNull()
  })

  it('drops an item over a chasm into the next level instead of the floor', () => {
    const level = newGame()
    const cell = floorCell(level)
    level.map[cell] = Terrain.CHASM

    const heap = level.drop(new Pebble(), cell)

    expect(level.heaps.get(cell)).toBeNull()
    expect(heap.pos).toBe(cell)
  })
})

describe('picking items up', () => {
  it('takes the top item of the heap the hero is standing on', () => {
    const level = newGame()
    const hero = Dungeon.hero as Hero
    const sword = new Pebble()
    const dagger = new Pebble()
    level.drop(sword, hero.pos)
    level.drop(dagger, hero.pos)

    hero.handle(hero.pos)

    expect(hero.belongings.backpack.items).toContain(dagger)
    expect(level.heaps.get(hero.pos)?.size()).toBe(1)

    hero.handle(hero.pos)

    expect(hero.belongings.backpack.items).toContain(sword)
    expect(level.heaps.get(hero.pos)).toBeNull()
  })

  it('puts the item back when the pack is full', () => {
    const level = newGame()
    const hero = Dungeon.hero as Hero
    const backpack = hero.belongings.backpack
    for (let i = 0; i < backpack.size; i++) {
      new Pebble().collect(backpack)
    }

    const overflow = new Pebble()
    level.drop(overflow, hero.pos)
    hero.handle(hero.pos)

    expect(backpack.items).not.toContain(overflow)
    expect(level.heaps.get(hero.pos)?.peek()).toBe(overflow)
  })
})

describe('the backpack', () => {
  it('collects an item, and stacks a second of the same kind', () => {
    newGame()
    const hero = Dungeon.hero as Hero

    expect(new Pebble().collect(hero.belongings.backpack)).toBe(true)
    expect(hero.belongings.backpack.items).toHaveLength(1)

    new Coin().collect(hero.belongings.backpack)
    new Coin().collect(hero.belongings.backpack)

    expect(hero.belongings.backpack.items).toHaveLength(2)
    expect((hero.belongings.getItem(Coin) as Coin).getQuantity()).toBe(2)
  })

  it('refuses an item once it is full', () => {
    newGame()
    const backpack = (Dungeon.hero as Hero).belongings.backpack

    for (let i = 0; i < backpack.size; i++) {
      expect(new Pebble().collect(backpack)).toBe(true)
    }

    expect(new Pebble().collect(backpack)).toBe(false)
    expect(backpack.items).toHaveLength(backpack.size)
  })
})

describe('a mimic pretending to be a heap', () => {
  /** Lays a MIMIC heap on an open cell and returns it. */
  function mimicHeap(level: SewerLevel): Heap {
    const cell = floorCell(level)
    const heap = level.drop(new Gold(100), cell)
    heap.type = 'MIMIC'
    return heap
  }

  it('wakes alight when the heap burns', () => {
    const level = newGame()
    const heap = mimicHeap(level)
    const cell = heap.pos

    heap.burn()

    const mimic = [...level.mobs].find((m) => m instanceof Mimic)
    expect(mimic).toBeDefined()
    expect(mimic?.buff(Burning)).not.toBeNull()
    // The heap it was pretending to be is gone with it.
    expect(level.heaps.get(cell)).toBeNull()
  })

  it('wakes frozen when the heap freezes', () => {
    const level = newGame()
    const heap = mimicHeap(level)
    const cell = heap.pos

    heap.freeze()

    const mimic = [...level.mobs].find((m) => m instanceof Mimic)
    expect(mimic).toBeDefined()
    expect(mimic?.buff(Frost)).not.toBeNull()
    expect(level.heaps.get(cell)).toBeNull()
  })

  it('leaves an ordinary heap alone', () => {
    const level = newGame()
    const cell = floorCell(level)
    level.drop(new Gold(100), cell)

    level.heaps.get(cell)?.burn()

    expect([...level.mobs].some((m) => m instanceof Mimic)).toBe(false)
  })
})
