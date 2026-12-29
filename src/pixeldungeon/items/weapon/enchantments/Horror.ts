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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import { Vertigo } from '@/pixeldungeon/actors/buffs/Vertigo'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Enchantment, type Weapon } from '../Weapon'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_ELDRITCH = (): string => text('items.weapon.enchantments.Horror.TXT_ELDRITCH')
const GREY = new Glowing(0x222222)

/**
 * Frightens what it hits -- but a hero cannot be made to flee, so on him it
 * turns the floor instead.
 */
export class Horror extends Enchantment {
  public override proc(weapon: Weapon, attacker: Char, defender: Char, _damage: number): boolean {
    const level = Math.max(0, weapon.effectiveLevel())

    if (Random.Int(level + 5) < 4) {
      return false
    }

    if (defender === Dungeon.hero) {
      Buff.affectFor(defender, Vertigo, Vertigo.duration(defender))
    } else {
      const terror = Buff.affectFor(defender, Terror, Terror.DURATION)
      if (terror !== null) {
        terror.object = attacker.id()
      }
    }

    return true
  }

  public override glowing(): Glowing {
    return GREY
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_ELDRITCH(), weaponName)
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Horror', Horror)
