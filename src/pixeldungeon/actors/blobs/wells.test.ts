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

// The magic wells and the alchemy pot.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Awareness } from '@/pixeldungeon/actors/buffs/Awareness'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Cook } from '@/pixeldungeon/actors/hero/HeroAction'
import { DewVial } from '@/pixeldungeon/items/DewVial'
import type { Item } from '@/pixeldungeon/items/Item'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { PotionOfMight } from '@/pixeldungeon/items/potions/PotionOfMight'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { RingOfAccuracy } from '@/pixeldungeon/items/rings/RingOfAccuracy'
import { Ring } from '@/pixeldungeon/items/rings/Ring'
import { ScrollOfEnchantment } from '@/pixeldungeon/items/scrolls/ScrollOfEnchantment'
import { ScrollOfIdentify } from '@/pixeldungeon/items/scrolls/ScrollOfIdentify'
import { ScrollOfUpgrade } from '@/pixeldungeon/items/scrolls/ScrollOfUpgrade'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import { WandOfAmok } from '@/pixeldungeon/items/wands/WandOfAmok'
import { Wand } from '@/pixeldungeon/items/wands/Wand'
import { Dagger } from '@/pixeldungeon/items/weapon/melee/Dagger'
import { Knuckles } from '@/pixeldungeon/items/weapon/melee/Knuckles'
import { Glaive } from '@/pixeldungeon/items/weapon/melee/Glaive'
import { WarHammer } from '@/pixeldungeon/items/weapon/melee/WarHammer'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Seed as FirebloomSeed } from '@/pixeldungeon/plants/Firebloom'
import { Seed as PlantSeed } from '@/pixeldungeon/plants/Plant'
import { Seed as SungrassSeed } from '@/pixeldungeon/plants/Sungrass'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Alchemy } from './Alchemy'
import { Blob } from './Blob'
import { WaterOfAwareness } from './WaterOfAwareness'
import { WaterOfHealth } from './WaterOfHealth'
import { WaterOfTransmutation } from './WaterOfTransmutation'
import { WellWater } from './WellWater'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.challenges = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  Journal.records.length = 0

  const hero = new Hero()
  Dungeon.hero = hero

  Dungeon.level = null as unknown as Level
  const level = new SewerLevel()
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  // Every hero carries hunger from the start (HeroClass.initHero).
  Buff.affect(hero, Hunger)
  return hero
}

/**
 * A floor cell away from the hero, with its eight neighbours, laid as bare
 * floor: grass or water there would add seeds and dew, or swallow what lands.
 */
function openCell(): number {
  const level = Dungeon.level
  const hero = Dungeon.hero as Hero
  for (let cell = Level.WIDTH + 1; cell < Level.LENGTH - Level.WIDTH - 1; cell++) {
    if (cell === hero.pos || Level.distance(cell, hero.pos) < 3) {
      continue
    }
    const around = [cell, ...Level.NEIGHBOURS8.map((d) => cell + d)]
    if (around.every((c) => Level.passable[c] && !Level.avoid[c] && level.heaps.get(c) === null)) {
      for (const c of around) {
        Level.set(c, Terrain.EMPTY)
      }
      return cell
    }
  }
  throw new Error('no open cell')
}

/** Digs a well of the given water into an open cell. */
function well<T extends WellWater>(type: new () => T): [number, T] {
  const cell = openCell()
  Level.set(cell, Terrain.WELL)
  return [cell, Blob.seed(cell, 1, type)]
}

function itemsAround(cell: number): Item[] {
  return Level.NEIGHBOURS8.flatMap((d) => Dungeon.level.heaps.get(cell + d)?.items ?? [])
}

/** Throws an item into the well, as a landing throw does: drop, which presses the cell. */
function throwIn(item: Item, cell: number): Item[] {
  Dungeon.level.drop(item, cell)
  return Dungeon.level.heaps.get(cell)?.items ?? []
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  newGame()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('the well of health', () => {
  it('heals, uncurses what is worn and sates hunger in one sip, then runs dry', () => {
    const hero = Dungeon.hero as Hero
    const [cell, water] = well(WaterOfHealth)

    hero.HP = 1
    const armor = new ClothArmor()
    armor.cursed = true
    hero.belongings.armor = armor
    const hunger = Buff.affect(hero, Hunger) as Hunger
    hunger.satisfy(-300)
    expect((hunger as unknown as { level: number }).level).toBe(300)

    hero.pos = cell
    Dungeon.level.press(cell, hero)

    expect(hero.HP).toBe(hero.HT)
    expect(armor.cursed).toBe(false)
    expect((hunger as unknown as { level: number }).level).toBe(0)
    expect(water.volume).toBe(0)
    expect(Dungeon.level.map[cell]).toBe(Terrain.EMPTY_WELL)

    // Dry: a second sip does nothing.
    hero.HP = 1
    Dungeon.level.press(cell, hero)
    expect(hero.HP).toBe(1)
  })

  it('fills a dew vial thrown in, and spends itself', () => {
    const [cell, water] = well(WaterOfHealth)
    const vial = new DewVial()

    expect(throwIn(vial, cell)).toEqual([vial])
    expect(vial.isFull()).toBe(true)
    expect(water.volume).toBe(0)
    expect(Dungeon.level.map[cell]).toBe(Terrain.EMPTY_WELL)
  })

  it('throws back anything else, and stays full', () => {
    const [cell, water] = well(WaterOfHealth)
    const vial = new DewVial()
    vial.fill()
    const dagger = new Dagger()

    expect(throwIn(vial, cell)).toEqual([])
    expect(throwIn(dagger, cell)).toEqual([])
    expect(itemsAround(cell)).toEqual(expect.arrayContaining([vial, dagger]))
    expect(water.volume).toBe(1)
    expect(Dungeon.level.map[cell]).toBe(Terrain.WELL)
  })

  it('records itself in the journal while seen, and leaves it once used', () => {
    const hero = Dungeon.hero as Hero
    const [cell, water] = well(WaterOfHealth)
    Dungeon.visible[cell] = true
    ;(water as unknown as { act(): boolean }).act()
    expect(Journal.records.map((r) => r.feature)).toEqual(['WELL_OF_HEALTH'])

    hero.pos = cell
    Dungeon.level.press(cell, hero)
    expect(Journal.records).toEqual([])
  })
})

describe('the well of awareness', () => {
  it('identifies what is worn, reveals the floor and sharpens the senses', () => {
    const hero = Dungeon.hero as Hero
    const [cell, water] = well(WaterOfAwareness)

    const weapon = new ShortSword()
    hero.belongings.weapon = weapon
    const carried = new ScrollOfIdentify()
    carried.collect(hero.belongings.backpack)
    expect(weapon.isIdentified()).toBe(false)

    // Any inner wall will do for the hidden door: it need not be open ground.
    const secret = Dungeon.level.map.findIndex(
      (t, i) =>
        t === Terrain.WALL &&
        i % Level.WIDTH > 0 &&
        i % Level.WIDTH < Level.WIDTH - 1 &&
        i > Level.WIDTH &&
        i < Level.LENGTH - Level.WIDTH &&
        Level.distance(i, cell) > 2,
    )
    Level.set(secret, Terrain.SECRET_DOOR)

    hero.pos = cell
    Dungeon.level.press(cell, hero)

    expect(weapon.isIdentified()).toBe(true)
    expect(carried.cursedKnown).toBe(true)
    expect(Dungeon.level.map[secret]).toBe(Terrain.DOOR)
    expect(hero.buff(Awareness)).not.toBeNull()
    expect(water.volume).toBe(0)
    expect(Dungeon.level.map[cell]).toBe(Terrain.EMPTY_WELL)
  })

  it('identifies an item thrown in; an identified one comes back out', () => {
    const [cell, water] = well(WaterOfAwareness)

    const known = new Dagger()
    known.identify()
    expect(throwIn(known, cell)).toEqual([])
    expect(water.volume).toBe(1)

    const ring = new RingOfAccuracy()
    expect(ring.isIdentified()).toBe(false)
    expect(throwIn(ring, cell)).toEqual([ring])
    expect(ring.isIdentified()).toBe(true)
    expect(water.volume).toBe(0)
  })
})

describe('the well of transmutation', () => {
  it('does nothing for a sip', () => {
    const hero = Dungeon.hero as Hero
    const [cell, water] = well(WaterOfTransmutation)
    hero.pos = cell
    Dungeon.level.press(cell, hero)
    expect(water.volume).toBe(1)
    expect(Dungeon.level.map[cell]).toBe(Terrain.WELL)
  })

  it('swaps a melee weapon for its partner, keeping level, enchantment and curse', () => {
    const [cell, water] = well(WaterOfTransmutation)
    const knuckles = new Knuckles()
    knuckles.upgradeBy(2)
    knuckles.enchant()
    knuckles.cursed = true
    knuckles.levelKnown = true
    // Upgrading reveals the curse; hide it again so the copy is visible.
    knuckles.cursedKnown = false

    const [result] = throwIn(knuckles, cell)
    expect(result).toBeInstanceOf(Dagger)
    const dagger = result as Dagger
    expect(dagger.getLevel()).toBe(2)
    expect(dagger.isEnchanted()).toBe(true)
    expect(dagger.cursed).toBe(true)
    expect(dagger.levelKnown).toBe(true)
    expect(dagger.cursedKnown).toBe(false)
    expect(water.volume).toBe(0)
  })

  it('carries a negative level across, and pairs the glaive with the war hammer', () => {
    const [cell] = well(WaterOfTransmutation)
    const glaive = new Glaive()
    glaive.degradeBy(2)
    const [result] = throwIn(glaive, cell)
    expect(result).toBeInstanceOf(WarHammer)
    expect((result as WarHammer).getLevel()).toBe(-2)
    expect((result as WarHammer).isEnchanted()).toBe(false)
  })

  it('throws back a weapon with no partner', () => {
    const [cell, water] = well(WaterOfTransmutation)
    const sword = new ShortSword()
    expect(throwIn(sword, cell)).toEqual([])
    expect(itemsAround(cell)).toContain(sword)
    expect(water.volume).toBe(1)
  })

  it('swaps upgrade and enchantment, and turns other scrolls into a different one', () => {
    for (const [from, to] of [
      [ScrollOfUpgrade, ScrollOfEnchantment],
      [ScrollOfEnchantment, ScrollOfUpgrade],
    ] as const) {
      newGame()
      const [cell] = well(WaterOfTransmutation)
      const [result] = throwIn(new from(), cell)
      expect(result).toBeInstanceOf(to)
    }

    for (let i = 0; i < 20; i++) {
      newGame()
      const [cell] = well(WaterOfTransmutation)
      const [result] = throwIn(new ScrollOfIdentify(), cell)
      expect(result).toBeInstanceOf(Scroll)
      expect(result).not.toBeInstanceOf(ScrollOfIdentify)
    }
  })

  it('turns strength into might -- and, as upstream does, might into might', () => {
    // Might extends strength, and upstream asks about strength first.
    for (const from of [PotionOfStrength, PotionOfMight]) {
      newGame()
      const [cell] = well(WaterOfTransmutation)
      const [result] = throwIn(new from(), cell)
      expect(result).toBeInstanceOf(PotionOfMight)
    }
  })

  it('turns one of a stack, leaving the rest beside the new one', () => {
    const [cell] = well(WaterOfTransmutation)
    const seeds = new FirebloomSeed()
    seeds.setQuantity(3)

    const items = throwIn(seeds, cell)
    expect(items.length).toBe(2)
    expect(items).toContain(seeds)
    expect(seeds.getQuantity()).toBe(2)
    const other = items.find((item) => item !== seeds)
    expect(other).toBeInstanceOf(PlantSeed)
    expect(other).not.toBeInstanceOf(FirebloomSeed)
  })

  it('turns a ring or a wand into a different one of the same level', () => {
    for (let i = 0; i < 10; i++) {
      newGame()
      const [cell] = well(WaterOfTransmutation)
      const ring = new RingOfAccuracy()
      ring.setLevel(0)
      ring.upgradeBy(3)
      ring.cursedKnown = true
      const [result] = throwIn(ring, cell)
      expect(result).toBeInstanceOf(Ring)
      expect(result).not.toBeInstanceOf(RingOfAccuracy)
      expect((result as Ring).getLevel()).toBe(3)
      expect((result as Ring).cursedKnown).toBe(true)
    }

    for (let i = 0; i < 10; i++) {
      newGame()
      const [cell] = well(WaterOfTransmutation)
      const wand = new WandOfAmok()
      wand.setLevel(0)
      wand.upgradeBy(2)
      const [result] = throwIn(wand, cell)
      expect(result).toBeInstanceOf(Wand)
      expect(result).not.toBeInstanceOf(WandOfAmok)
      expect((result as Wand).getLevel()).toBe(2)
    }
  })

  it('finds its cell again after a save', () => {
    const [cell, water] = well(WaterOfTransmutation)
    const bundle = new Bundle()
    water.storeInBundle(bundle)

    const restored = new WaterOfTransmutation()
    restored.restoreFromBundle(Bundle.read(bundle.toString()) ?? bundle)
    Dungeon.level.blobs.set(WaterOfTransmutation, restored)

    const [result] = throwIn(new ScrollOfUpgrade(), cell)
    expect(result).toBeInstanceOf(ScrollOfEnchantment)
    expect(restored.volume).toBe(0)
  })
})

describe('the alchemy pot', () => {
  function pot(): [number, Alchemy] {
    const cell = openCell()
    Level.set(cell, Terrain.ALCHEMY)
    for (const d of Level.NEIGHBOURS8) {
      Level.set(cell + d, Terrain.EMPTY_SP)
    }
    return [cell, Blob.seed(cell, 1, Alchemy)]
  }

  it('brews a potion out of three seeds thrown in, and it lands beside the pot', () => {
    const [cell] = pot()
    for (let i = 0; i < 2; i++) {
      Dungeon.level.drop(new SungrassSeed(), cell)
    }
    // Two of a kind stack: one item of two, which is not yet enough to brew.
    expect(Dungeon.level.heaps.get(cell)?.items.map((it) => it.getQuantity())).toEqual([2])
    expect(itemsAround(cell)).toEqual([])

    Dungeon.level.drop(new FirebloomSeed(), cell)

    // The seeds are spent, and the potion, being no seed, is put beside the pot.
    expect(Dungeon.level.heaps.get(cell)).toBeNull()
    const around = itemsAround(cell)
    expect(around.length).toBe(1)
    expect(around[0]).toBeInstanceOf(Potion)
  })

  it('does not brew under a character standing in it', () => {
    const hero = Dungeon.hero as Hero
    const [cell] = pot()
    const seeds = new SungrassSeed()
    seeds.setQuantity(3)
    // Laid in without pressing the cell, as if dropped there before the pot boiled.
    Dungeon.level.drop(new SungrassSeed(), cell)
    ;(Dungeon.level.heaps.get(cell) as NonNullable<ReturnType<typeof Dungeon.level.heaps.get>>).items = [
      seeds,
    ]

    hero.pos = cell
    Dungeon.level.press(cell, hero)
    expect(Dungeon.level.heaps.get(cell)?.items).toEqual([seeds])

    // With nobody on it, the same press brews.
    Dungeon.level.press(cell, null)
    expect(Dungeon.level.heaps.get(cell)).toBeNull()
  })

  it('records itself in the journal while seen, and survives a save', () => {
    const [cell, alchemy] = pot()
    Dungeon.visible[cell] = true
    ;(alchemy as unknown as { act(): boolean }).act()
    expect(Journal.records.map((r) => r.feature)).toEqual(['ALCHEMY'])
    expect(alchemy.volume).toBe(1)

    const bundle = new Bundle()
    alchemy.storeInBundle(bundle)
    const restored = new Alchemy()
    restored.restoreFromBundle(bundle)
    ;(restored as unknown as { act(): boolean }).act()
    expect(restored.volume).toBe(1)
    expect(restored.cur[cell]).toBe(1)
  })

  it('a hero who taps the pot walks over and opens the seed pouch; the seed is thrown in', () => {
    const hero = Dungeon.hero as Hero
    const [cell] = pot()
    const select = vi.spyOn(GameScene, 'selectItem').mockImplementation(() => null as never)

    // Out of sight the hero walks; in sight he stops and opens the pouch.
    Dungeon.visible[cell] = true
    const act = vi.spyOn(hero as unknown as { act(): boolean }, 'act')
    expect(hero.handle(cell)).toBe(false)
    expect(act).toHaveBeenCalledTimes(1)
    expect(hero.curAction).toBeNull()
    expect(select).toHaveBeenCalledTimes(1)
    const [maybeListener, mode] = select.mock.calls[0]
    expect(maybeListener).not.toBeNull()
    const listener = maybeListener as NonNullable<typeof maybeListener>
    expect(mode).toBe('SEED')

    const seed = new SungrassSeed()
    seed.collect(hero.belongings.backpack)
    const cast = vi.spyOn(seed, 'cast').mockImplementation(() => {})
    listener.onSelect(seed)
    expect(cast).toHaveBeenCalledWith(hero, cell)

    // Cancelling the picker throws nothing.
    listener.onSelect(null)
    expect(cast).toHaveBeenCalledTimes(1)
  })
})
