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
import { bindLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Enchantment, type Weapon } from '../Weapon'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_BLAZING = (): string => text('items.weapon.enchantments.Fire.TXT_BLAZING')
const ORANGE = new Glowing(0xff4400)

/** Sets what it cuts alight. 33% at +0, rising with the weapon's level. */
export class Fire extends Enchantment {
  public override proc(weapon: Weapon, _attacker: Char, defender: Char, _damage: number): boolean {
    const level = Math.max(0, weapon.effectiveLevel())

    if (Random.Int(level + 3) < 2) {
      return false
    }

    if (Random.Int(2) === 0) {
      Buff.affect(defender, Burning)?.reignite(defender)
    }
    defender.damage(Random.IntBetween(1, level + 2), this)
    defender.sprite?.emitter()?.burst(FlameParticle.FACTORY, level + 1)

    return true
  }

  public override glowing(): Glowing {
    return ORANGE
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_BLAZING(), weaponName)
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Fire', Fire)

bindLate('FireEnchantment', Fire)
