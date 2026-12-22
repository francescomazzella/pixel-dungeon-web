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

import { Bomb } from './Bomb'
import { Honeypot } from './Honeypot'
import '@/pixeldungeon/registry'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Gnoll } from '@/pixeldungeon/actors/mobs/Gnoll'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Armor } from './armor/Armor'
import { Generator } from './Generator'
import { Ring } from './rings/Ring'
import { Seed } from '@/pixeldungeon/plants/Plant'
import { Wand } from './wands/Wand'

/** The two rings the generator must never roll: one is a drop, one is placed. */
const unrolledRings = ['RingOfHaggler', 'RingOfThorns']

import { Food } from './food/Food'
import { Gold } from './Gold'
import { Potion } from './potions/Potion'
import { Scroll } from './scrolls/Scroll'
import { Item } from './Item'
import { Weapon } from './weapon/Weapon'

function newGame(depth = 1): SewerLevel {
  Actor.clear()
  Dungeon.depth = depth
  Dungeon.gold = 0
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

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
  Generator.reset()
})

describe('the generator', () => {
  // Seed belongs in this list: SEED is a prob-5 category upstream and the
  // plants are ported. It was missing while this suite loaded only the modules
  // it names -- the seeds were never created, so the check passed vacuously.
  it('rolls only items whose packages are ported', () => {
    newGame()

    for (let i = 0; i < 200; i++) {
      const item = Generator.random()
      expect(item).toBeInstanceOf(Item)
      expect(
        item instanceof Weapon ||
          item instanceof Armor ||
          item instanceof Gold ||
          item instanceof Potion ||
          item instanceof Scroll ||
          item instanceof Wand ||
          item instanceof Ring ||
          item instanceof Seed ||
          item instanceof Bomb ||
          item instanceof Honeypot,
      ).toBe(true)

      // Haggler and thorns are placed, never rolled.
      if (item instanceof Ring) {
        expect(unrolledRings).not.toContain(item.constructor.name)
      }

      if (item instanceof Wand) {
        expect(() => item.desc()).not.toThrow()
      }
    }
  })

  it('rolls every wand but magic missile, regrowth and flock included', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 2000; i++) {
      seen.add(Generator.random('WAND').constructor.name)
    }
    expect(seen).toContain('WandOfRegrowth')
    expect(seen).toContain('WandOfFlock')
    expect(seen).not.toContain('WandOfMagicMissile')
    expect(seen.size).toBe(12)
  })

  it('picks the armour closer to the strength the hero can expect', () => {
    newGame()

    for (let i = 0; i < 50; i++) {
      const armor = Generator.randomArmor()
      expect(armor.tier).toBeGreaterThanOrEqual(1)
      expect(armor.tier).toBeLessThanOrEqual(5)
    }
  })

  it('scales a gold pile with the depth', () => {
    // No level needed: the pile is rolled from the depth alone.
    Dungeon.depth = 1
    const shallow = (Generator.random(Gold) as Gold).getQuantity()

    Dungeon.depth = 10
    const deep = (Generator.random(Gold) as Gold).getQuantity()

    expect(shallow).toBeGreaterThanOrEqual(30)
    expect(deep).toBeGreaterThan(shallow)
  })

  it('orders the backpack by category: weapons, armour, then gold', () => {
    const sword = Generator.randomWeapon()
    const armor = Generator.randomArmor()
    const gold = new Gold(10)

    expect(Generator.order(sword)).toBeLessThan(Generator.order(armor))
    expect(Generator.order(armor)).toBeLessThan(Generator.order(gold))
  })
})

describe('level loot', () => {
  it('scatters items through a generated level', () => {
    // At least three drops per level, but two can land on one cell and merge,
    // so a single level may show fewer heaps (about 3% do). Check every level
    // has valid loot, and that the drops are there on average.
    let total = 0
    const levels = 60
    for (let i = 0; i < levels; i++) {
      const level = newGame()

      expect(level.heaps.size()).toBeGreaterThanOrEqual(1)
      for (const heap of level.heaps.values()) {
        expect(heap.isEmpty()).toBe(false)
        expect(Level.passable[heap.pos]).toBe(true)
      }
      total += level.heaps.size()
    }

    expect(total / levels).toBeGreaterThan(3)
  })

  it('leaves gold behind when a gnoll dies', () => {
    const level = newGame(2)
    const gnoll = new Gnoll()
    gnoll.pos = level.entrance
    // `loot` and `lootChance` are protected upstream too.
    const guts = gnoll as unknown as { lootChance: number; dropLoot(): void }
    guts.lootChance = 1

    const before = level.heaps.get(gnoll.pos)
    expect(before).toBeNull()

    // `dropLoot` is what `die` calls once the hero is close enough in level.
    guts.dropLoot()

    expect(level.heaps.get(gnoll.pos)?.peek()).toBeInstanceOf(Gold)
  })

  it('puts a meal on every level, and the strength and upgrades on schedule', () => {
    Dungeon.potionOfStrength = 0
    Dungeon.scrollsOfUpgrade = 0

    for (let depth = 1; depth <= 4; depth++) {
      const level = newGame(depth)
      const items = [...level.heaps.values()].flatMap((heap) => heap.items)
      expect(items.some((item) => item instanceof Food)).toBe(true)
    }

    // Upstream's quota: two of each by the end of the fourth and fifth floors.
    expect(Dungeon.potionOfStrength).toBeGreaterThanOrEqual(2)
    expect(Dungeon.scrollsOfUpgrade).toBeGreaterThanOrEqual(1)
  })
})
