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

// Which items each picker lets the hero choose.

import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { Food } from '@/pixeldungeon/items/food/Food'
import { WandOfAmok } from '@/pixeldungeon/items/wands/WandOfAmok'
import { Dagger } from '@/pixeldungeon/items/weapon/melee/Dagger'
import { Boomerang } from '@/pixeldungeon/items/weapon/missiles/Boomerang'
import { Dart } from '@/pixeldungeon/items/weapon/missiles/Dart'
import { Seed as SungrassSeed } from '@/pixeldungeon/plants/Sungrass'
import { selectable, type WndBagMode } from './WndBag'

const items = () => ({
  seed: new SungrassSeed(),
  wand: new WandOfAmok(),
  dagger: new Dagger(),
  boomerang: new Boomerang(),
  dart: new Dart(),
  armor: new ClothArmor(),
  food: new Food(),
})

/** The names of the items a picker in this mode lets the hero tap. */
function allowed(mode: WndBagMode): string[] {
  return Object.entries(items())
    .filter(([, item]) => selectable(mode, item, Dungeon.hero as Hero))
    .map(([name]) => name)
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  Actor.clear()
  Dungeon.hero = new Hero()
})

describe('WndBag item buttons', () => {
  it('lets the alchemy pot take only seeds', () => {
    expect(allowed('SEED')).toEqual(['seed'])
  })

  it('lets the magic missile disenchant only wands', () => {
    expect(allowed('WAND')).toEqual(['wand'])
  })

  it('counts the boomerang as a weapon, and as enchantable', () => {
    expect(allowed('WEAPON')).toEqual(['dagger', 'boomerang'])
    expect(allowed('ENCHANTABLE')).toEqual(['dagger', 'boomerang', 'armor'])
  })

  it('offers everything in ALL mode', () => {
    expect(allowed('ALL')).toEqual(Object.keys(items()))
  })
})
