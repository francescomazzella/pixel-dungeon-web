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
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Heap } from '@/pixeldungeon/items/Heap'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Gold } from '@/pixeldungeon/items/Gold'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import { ScrollOfRecharging } from '@/pixeldungeon/items/scrolls/ScrollOfRecharging'
import { WandOfFirebolt } from '@/pixeldungeon/items/wands/WandOfFirebolt'
import { WandOfPoison } from '@/pixeldungeon/items/wands/WandOfPoison'
import { RingOfHerbalism } from '@/pixeldungeon/items/rings/RingOfHerbalism'
import { HighGrass } from '@/pixeldungeon/levels/features/HighGrass'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { DewVial } from './DewVial'
import { Dewdrop } from './Dewdrop'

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
  Actor.occupyCell(hero)

  return hero
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
  Scroll.initLabels()
})

describe('a scroll of recharging', () => {
  it('fills every wand in the pack and says how many it touched', () => {
    const hero = newGame()

    const a = new WandOfFirebolt()
    const b = new WandOfPoison()
    a.collect(hero.belongings.backpack)
    b.collect(hero.belongings.backpack)
    a.curCharges = 0
    b.curCharges = 1

    const count = hero.belongings.charge(true)

    expect(count).toBe(2)
    expect(a.curCharges).toBe(a.maxCharges)
    expect(b.curCharges).toBe(b.maxCharges)
  })

  it('counts nothing when every wand is already full', () => {
    const hero = newGame()
    const wand = new WandOfFirebolt()
    wand.collect(hero.belongings.backpack)
    expect(hero.belongings.charge(true)).toBe(0)
  })

  it('adds a single charge when not reading a scroll', () => {
    const hero = newGame()
    const wand = new WandOfFirebolt()
    wand.collect(hero.belongings.backpack)
    wand.curCharges = 0

    expect(hero.belongings.charge(false)).toBe(1)
    expect(wand.curCharges).toBe(1)
  })

  it('discharges the other way, and stops at empty', () => {
    const hero = newGame()
    const wand = new WandOfFirebolt()
    wand.collect(hero.belongings.backpack)
    wand.curCharges = 1

    expect(hero.belongings.discharge()).toBe(1)
    expect(wand.curCharges).toBe(0)
    expect(hero.belongings.discharge()).toBe(0)
  })

  it('is read without throwing, now that wands exist', () => {
    const hero = newGame()
    const wand = new WandOfFirebolt()
    wand.collect(hero.belongings.backpack)
    wand.curCharges = 0

    const scroll = new ScrollOfRecharging()
    scroll.collect(hero.belongings.backpack)
    expect(() => scroll.execute(hero, Scroll.AC_READ)).not.toThrow()
    expect(wand.curCharges).toBe(wand.maxCharges)
  })
})

describe('a dewdrop', () => {
  it('heals the hero when there is no vial', () => {
    const hero = newGame()
    hero.HP = hero.HT - 5

    const dew = new Dewdrop()
    dew.doPickUp(hero)

    expect(hero.HP).toBeGreaterThan(hero.HT - 5)
  })

  it('goes into the vial instead when the hero is unhurt', () => {
    const hero = newGame()
    hero.HP = hero.HT

    const vial = new DewVial()
    vial.collect(hero.belongings.backpack)
    expect(vial.status()).toBe('0/10')

    new Dewdrop().doPickUp(hero)
    expect(vial.status()).toBe('1/10')
  })

  it('heals rather than filling a vial that is already full', () => {
    const hero = newGame()
    hero.HP = hero.HT - 5

    const vial = new DewVial()
    vial.fill()
    vial.collect(hero.belongings.backpack)

    new Dewdrop().doPickUp(hero)
    expect(hero.HP).toBeGreaterThan(hero.HT - 5)
    expect(vial.status()).toBe('10/10')
  })

  it('sinks to the bottom of a heap, so the real loot comes up first', () => {
    const hero = newGame()
    const cell = hero.pos
    const heap = new Heap()
    heap.pos = cell

    const gold = new Gold(10)
    heap.drop(gold)
    heap.drop(new Dewdrop())

    // drop() puts ordinary items on top; dew goes under them.
    expect(heap.items[0]).toBe(gold)
    expect(heap.items[heap.items.length - 1]).toBeInstanceOf(Dewdrop)
  })

  it('boils off when the heap burns', () => {
    newGame()
    const heap = new Heap()
    heap.pos = 0
    heap.drop(new Gold(5))
    heap.drop(new Dewdrop())
    expect(heap.items.some((i) => i instanceof Dewdrop)).toBe(true)

    heap.burn()
    expect(heap.items.some((i) => i instanceof Dewdrop)).toBe(false)
  })
})

describe('a dew vial', () => {
  it('reports how full it is, and glows only when full', () => {
    const vial = new DewVial()
    expect(vial.status()).toBe('0/10')
    expect(vial.glowing()).toBeNull()

    vial.fill()
    expect(vial.status()).toBe('10/10')
    expect(vial.glowing()).not.toBeNull()
    expect(vial.isFull()).toBe(true)
  })

  it('offers DRINK only when it holds something', () => {
    const hero = newGame()
    const vial = new DewVial()
    expect(vial.actions(hero)).not.toContain('DRINK')
    vial.fill()
    expect(vial.actions(hero)).toContain('DRINK')
  })

  it('empties itself into the hero when drunk', () => {
    const hero = newGame()
    hero.HP = 1
    const vial = new DewVial()
    vial.fill()
    vial.collect(hero.belongings.backpack)

    vial.execute(hero, 'DRINK')

    expect(hero.HP).toBeGreaterThan(1)
    expect(vial.status()).toBe('0/10')
  })

  it('keeps what it holds across a save', () => {
    const vial = new DewVial()
    vial.collectDew(Object.assign(new Dewdrop(), {}))

    const bundle = new Bundle()
    vial.storeInBundle(bundle)

    const loaded = new DewVial()
    loaded.restoreFromBundle(bundle)
    expect(loaded.status()).toBe(vial.status())
  })

  it('is unique, so only one is ever carried', () => {
    expect(new DewVial().unique).toBe(true)
  })
})

describe('trampling high grass', () => {
  it('flattens it to plain grass', () => {
    const hero = newGame()
    let cell = -1
    for (let i = 0; i < Level.LENGTH; i++) {
      if (Dungeon.level.map[i] === Terrain.HIGH_GRASS) {
        cell = i
        break
      }
    }
    if (cell === -1) {
      return
    }

    HighGrass.trample(Dungeon.level, cell, hero)
    expect(Dungeon.level.map[cell]).toBe(Terrain.GRASS)
  })

  it('shakes dew loose eventually, and a ring of herbalism helps', () => {
    const hero = newGame()

    const dewAfter = (): number => {
      let drops = 0
      for (let i = 0; i < 300; i++) {
        const cell = Dungeon.level.entrance
        Level.set(cell, Terrain.HIGH_GRASS)
        const before = Dungeon.level.heaps.get(cell)
        if (before !== null) {
          Dungeon.level.heaps.delete(cell)
        }
        HighGrass.trample(Dungeon.level, cell, hero)
        const heap = Dungeon.level.heaps.get(cell)
        if (heap !== null && heap.items.some((it) => it instanceof Dewdrop)) {
          drops++
        }
        Dungeon.level.heaps.delete(cell)
      }
      return drops
    }

    const bare = dewAfter()
    expect(bare).toBeGreaterThan(0)

    const ring = new RingOfHerbalism()
    ring.setLevel(6)
    hero.belongings.ring1 = ring
    ring.activate(hero)
    const withRing = dewAfter()

    // Bare it is Random.Int(6) <= 0, about one trample in six. At herbalism 6
    // it is Random.Int(6) <= Random.Int(7), well over half. Asserting a wide
    // margin rather than simply "more" keeps the comparison out of the noise:
    // without the ring bonus wired in, the two rates are equal and this fails.
    expect(withRing).toBeGreaterThan(bare * 2)
  })
})
