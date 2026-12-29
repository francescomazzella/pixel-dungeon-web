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
import { Badges } from '@/pixeldungeon/Badges'
import type { Char } from '@/pixeldungeon/actors/Char'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { bindLate, late } from '@/pixeldungeon/late'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Enchantment, type Weapon } from '../Weapon'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_GRIM = (): string => text('items.weapon.enchantments.Death.TXT_GRIM')
const BLACK = new Glowing(0x000000)

/**
 * Kills outright, about one blow in twelve. The mobs that resist it are the
 * ones whose tables have been naming this class since the Prison.
 */
export class Death extends Enchantment {
  public override proc(weapon: Weapon, attacker: Char, defender: Char, _damage: number): boolean {
    const level = Math.max(0, weapon.effectiveLevel())

    if (Random.Int(level + 100) < 92) {
      return false
    }

    defender.damage(defender.HP, this)
    defender.sprite?.emitter()?.burst(ShadowParticle.UP, 5)

    // Hero comes through `late`: it is an Actor, and this is an Item's part.
    if (!defender.isAlive() && attacker instanceof late.Hero) {
      Badges.validateGrimWeapon()
    }

    return true
  }

  public override glowing(): Glowing {
    return BLACK
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_GRIM(), weaponName)
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Death', Death)

bindLate('Death', Death)
