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

import { registerClass } from '@/java/registry'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Enchantment, type Weapon } from '../Weapon'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_UNSTABLE = (): string => text('items.weapon.enchantments.Instability.TXT_UNSTABLE')

/** A different enchantment every blow, rolled fresh each time it lands. */
export class Instability extends Enchantment {
  public override proc(weapon: Weapon, attacker: Char, defender: Char, damage: number): boolean {
    return Enchantment.random().proc(weapon, attacker, defender, damage)
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_UNSTABLE(), weaponName)
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Instability', Instability)
