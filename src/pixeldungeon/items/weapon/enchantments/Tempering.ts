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
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Enchantment, type Weapon } from '../Weapon'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_TEMPERED = (): string => text('items.weapon.enchantments.Tempering.TXT_TEMPERED')
const GRAY = new Glowing(0xcc8888)

/** Never misses and never hurts: every blow polishes the blade a little. */
export class Tempering extends Enchantment {
  public override proc(weapon: Weapon, _attacker: Char, _defender: Char, _damage: number): boolean {
    weapon.polish()
    return true
  }

  public override glowing(): Glowing {
    return GRAY
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_TEMPERED(), weaponName)
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Tempering', Tempering)
