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

// The third stale-stub sweep: behaviour whose dependencies had landed.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Barkskin } from '@/pixeldungeon/actors/buffs/Barkskin'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Levitation } from '@/pixeldungeon/actors/buffs/Levitation'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Shadows } from '@/pixeldungeon/actors/buffs/Shadows'
import { Slow } from '@/pixeldungeon/actors/buffs/Slow'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Thief } from '@/pixeldungeon/actors/mobs/Thief'
import { Gold } from '@/pixeldungeon/items/Gold'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { PlateArmor } from '@/pixeldungeon/items/armor/PlateArmor'
import { FrozenCarpaccio } from '@/pixeldungeon/items/food/FrozenCarpaccio'
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { Food } from '@/pixeldungeon/items/food/Food'
import { ScrollOfIdentify } from '@/pixeldungeon/items/scrolls/ScrollOfIdentify'
import { Dagger } from '@/pixeldungeon/items/weapon/melee/Dagger'
import { Longsword } from '@/pixeldungeon/items/weapon/melee/Longsword'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import { Spear } from '@/pixeldungeon/items/weapon/melee/Spear'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Room } from '@/pixeldungeon/levels/Room'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { StandardPainter } from '@/pixeldungeon/levels/painters/StandardPainter'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.challenges = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  Dungeon.level = null as unknown as Level
  const level = new SewerLevel()
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  return hero
}

/** Eats a food with Random.Int forced to the given branch. */
function eatAs(food: Food, hero: Hero, branch: number): void {
  Buff.affect(hero, Hunger)
  food.collect(hero.belongings.backpack)
  const spy = vi.spyOn(Random, 'Int').mockReturnValue(branch)
  food.execute(hero, Food.AC_EAT)
  spy.mockRestore()
}

beforeAll(() => {
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  newGame()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('food', () => {
  it('frozen carpaccio can harden the skin, by a quarter of the eater’s health', () => {
    const hero = Dungeon.hero as Hero
    hero.HT = 40
    eatAs(new FrozenCarpaccio(), hero, 1)
    expect(hero.buff(Barkskin)?.level()).toBe(10)
  })

  it('mystery meat can leave the eater stuffed, and slow', () => {
    const hero = Dungeon.hero as Hero
    eatAs(new MysteryMeat(), hero, 3)
    expect(hero.buff(Slow)).not.toBeNull()
  })
})

describe('fire', () => {
  it('burns the scroll a thief is carrying off', () => {
    const thief = new Thief()
    thief.pos = Dungeon.level.randomRespawnCell()
    thief.item = new ScrollOfIdentify()
    Actor.add(thief)

    const burning = Buff.affect(thief, Burning) as Burning
    ;(burning as unknown as { act(): boolean }).act()

    expect(thief.item).toBeNull()
  })

  it('leaves anything else a thief carries', () => {
    const thief = new Thief()
    thief.pos = Dungeon.level.randomRespawnCell()
    const loot = new ShortSword()
    thief.item = loot
    Actor.add(thief)

    const burning = Buff.affect(thief, Burning) as Burning
    ;(burning as unknown as { act(): boolean }).act()

    expect(thief.item).toBe(loot)
  })
})

describe('the graveyard', () => {
  it('fills its graves with gold, but for one holding something else', () => {
    // One grave in each graveyard holds a random item, which can itself roll
    // gold; so over thirty graveyards most have exactly one that is not gold,
    // and none has more than one.
    let withOne = 0
    for (let n = 0; n < 30; n++) {
      newGame()
      const level = Dungeon.level
      const room = [...(level as unknown as { rooms: Iterable<Room> }).rooms].find(
        (r) => Math.min(r.width(), r.height()) >= 4 && Math.max(r.width(), r.height()) >= 6,
      )
      if (room === undefined) {
        continue
      }
      for (const heap of level.heaps.values()) {
        if (room.insideCell(heap.pos)) {
          level.heaps.remove(heap.pos)
        }
      }

      // Painted as the game paints, while building: no current level, so the
      // static pit map -- still the last floor's -- is not consulted.
      Dungeon.level = null as unknown as Level
      ;(StandardPainter as unknown as { paintGraveyard(l: Level, r: Room): void }).paintGraveyard(level, room)
      Dungeon.level = level

      const tombs = level.heaps.values().filter((h) => h.type === 'TOMB' && room.insideCell(h.pos))
      expect(tombs.length).toBeGreaterThan(1)
      const notGold = tombs.filter((h) => !(h.peek() instanceof Gold)).length
      expect(notGold).toBeLessThanOrEqual(1)
      if (notGold === 1) {
        withOne++
      }
    }
    expect(withOne).toBeGreaterThan(10)
  })
})

describe('sprite states', () => {
  it('are put back from the buffs a character carries', () => {
    const hero = Dungeon.hero as Hero
    const added: string[] = []
    hero.sprite = { add: (s: string) => added.push(s) } as unknown as Hero['sprite']

    for (const B of [Burning, Levitation, Paralysis]) {
      const b = new B()
      ;(hero as unknown as { buffSet: Set<Buff> }).buffSet.add(b)
    }
    hero.updateSpriteState()

    expect(added.sort()).toEqual(['BURNING', 'LEVITATING', 'PARALYSED'])
    hero.sprite = null
  })
})

describe('shadowmelding', () => {
  it('makes the hero hungry half as fast again', () => {
    const hero = Dungeon.hero as Hero
    hero.heroClass = 'WARRIOR'
    const hunger = Buff.affect(hero, Hunger) as Hunger
    const spend = vi.spyOn(hunger as unknown as { spend(t: number): void }, 'spend')

    ;(hunger as unknown as { act(): boolean }).act()
    const plain = spend.mock.calls.at(-1)?.[0] as number

    Buff.affect(hero, Shadows)
    ;(hunger as unknown as { act(): boolean }).act()
    const melded = spend.mock.calls.at(-1)?.[0] as number

    expect(melded).toBeCloseTo(plain * 1.5)
  })

  it('narrows the hero’s sight to his own cell', () => {
    const hero = Dungeon.hero as Hero
    const seen = (): number => Dungeon.level.updateFieldOfView(hero).filter(Boolean).length

    expect(seen()).toBeGreaterThan(1)
    Buff.affect(hero, Shadows)
    expect(seen()).toBeLessThanOrEqual(9)
  })
})

describe('the info texts', () => {
  it('describe a weapon as upstream does', () => {
    const sword = new Longsword()
    sword.identify()
    const info = sword.info()
    expect(info).toContain('This longsword is a tier-4 melee weapon.')
    expect(info).toContain('Its average damage is')
    // Neither fast nor slow, accurate nor not: nothing said.
    expect(info).not.toContain('This is a rather')
  })

  it('say when a weapon is slow, or accurate', () => {
    expect(new Spear().info()).toContain('This is a rather slow weapon.')
    expect(new Dagger().info()).toContain('This is a rather accurate weapon.')
  })

  it('warn of a weapon too heavy, while unknown', () => {
    const hero = Dungeon.hero as Hero
    hero.STR = 10
    expect(new Longsword().info()).toContain('Probably this weapon is too heavy for you.')
  })

  it('describe armour as upstream does', () => {
    const armor = new ClothArmor()
    armor.identify()
    expect(armor.info()).toContain(`provides damage absorption up to ${armor.DR()} points per attack.`)
  })

  it('warn of armour too heavy, while unknown', () => {
    const hero = Dungeon.hero as Hero
    hero.STR = 10
    expect(new PlateArmor().info()).toContain('Probably this armor is too heavy for you.')
  })

  it('tell of a curse once it is known', () => {
    const armor = new ClothArmor()
    armor.cursed = true
    armor.cursedKnown = true
    expect(armor.info()).toContain('You can feel a malevolent magic lurking within the cloth armor.')
  })
})
