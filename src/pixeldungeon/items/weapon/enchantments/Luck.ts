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

const TXT_LUCKY = (): string => text('items.weapon.enchantments.Luck.TXT_LUCKY')
const GREEN = new Glowing(0x00ff00)

/**
 * Rolls the damage again, once per level plus one, and keeps the best -- each
 * re-roll docked by how late it came, so the first is worth the most.
 */
export class Luck extends Enchantment {
  public override proc(weapon: Weapon, attacker: Char, defender: Char, damage: number): boolean {
    const level = Math.max(0, weapon.effectiveLevel())

    let dmg = damage
    for (let i = 1; i <= level + 1; i++) {
      dmg = Math.max(dmg, attacker.damageRoll() - i)
    }

    if (dmg <= damage) {
      return false
    }

    defender.damage(dmg - damage, this)
    return true
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_LUCKY(), weaponName)
  }

  public override glowing(): Glowing {
    return GREEN
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Luck', Luck)
