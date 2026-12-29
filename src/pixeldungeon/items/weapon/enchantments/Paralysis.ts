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
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Paralysis as ParalysisBuff } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Enchantment, type Weapon } from '../Weapon'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_STUNNING = (): string => text('items.weapon.enchantments.Paralysis.TXT_STUNNING')
const YELLOW = new Glowing(0xccaa44)

/** Stuns what it hits for a second or so. */
export class Paralysis extends Enchantment {
  public override proc(weapon: Weapon, _attacker: Char, defender: Char, _damage: number): boolean {
    const level = Math.max(0, weapon.effectiveLevel())

    if (Random.Int(level + 8) < 7) {
      return false
    }

    Buff.prolong(defender, ParalysisBuff, Random.FloatRange(1, 1.5 + level))

    return true
  }

  public override glowing(): Glowing {
    return YELLOW
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_STUNNING(), weaponName)
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Paralysis', Paralysis)
