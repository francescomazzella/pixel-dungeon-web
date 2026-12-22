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

// Upstream reads strength through STR(), which is two less while weakened;
// the port had read the raw field everywhere, so weakness changed nothing.

import { describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { PlateArmor } from '@/pixeldungeon/items/armor/PlateArmor'
import { Longsword } from '@/pixeldungeon/items/weapon/melee/Longsword'
import { Hero } from './Hero'

function hero(str: number): Hero {
  const h = new Hero()
  Dungeon.hero = h
  h.STR = str
  return h
}

describe('strength', () => {
  it('counts two less while weakened, and comes back after', () => {
    const h = hero(14)
    expect(h.getSTR()).toBe(14)

    const weakness = Buff.affect(h, Weakness) as Weakness
    expect(h.getSTR()).toBe(12)

    weakness.detach()
    expect(h.getSTR()).toBe(14)
  })

  it('makes a weapon heavier to swing when weakened', () => {
    const h = hero(16)
    const sword = new Longsword() // needs 16
    const strong = sword.acuracyFactor(h)

    Buff.affect(h, Weakness)
    expect(sword.acuracyFactor(h)).toBeCloseTo(strong / Math.pow(1.5, 2))
  })

  it('slows a hero in armour too heavy for him, by 1.3 a point', () => {
    const h = hero(10)
    const plate = new PlateArmor()
    h.belongings.armor = plate
    const speed = () => (h as unknown as { speed(): number }).speed()

    // Two points short of what the armour asks: 1.3 to the minus two.
    h.STR = plate.STR - 2
    expect(speed()).toBeCloseTo(Math.pow(1.3, -2))

    // Weakened, two more short.
    Buff.affect(h, Weakness)
    expect(speed()).toBeCloseTo(Math.pow(1.3, -4))
  })

  it('keeps the raw strength in a save, weakened or not', () => {
    const h = hero(15)
    Buff.affect(h, Weakness)
    const bundle = new Bundle()
    h.storeInBundle(bundle)

    const again = new Hero()
    again.restoreFromBundle(bundle)
    expect(again.STR).toBe(15)
  })
})
