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
import { idiv } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Enchantment, type Weapon } from '../Weapon'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_VAMPIRIC = (): string => text('items.weapon.enchantments.Leech.TXT_VAMPIRIC')
const RED = new Glowing(0x660022)

/** Heals the attacker by a share of the blow, capped by the wound it has left. */
export class Leech extends Enchantment {
  public override proc(weapon: Weapon, attacker: Char, _defender: Char, damage: number): boolean {
    const level = Math.max(0, weapon.effectiveLevel())

    const maxValue = idiv(damage * (level + 2), level + 6)
    const effValue = Math.min(Random.IntRange(0, maxValue), attacker.HT - attacker.HP)

    if (effValue <= 0) {
      return false
    }

    attacker.HP += effValue
    attacker.sprite?.emitter()?.start(Speck.factory(Speck.HEALING), 0.4, 1)
    attacker.sprite?.showStatus(CharSprite.POSITIVE, String(effValue))

    return true
  }

  public override glowing(): Glowing {
    return RED
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_VAMPIRIC(), weaponName)
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Leech', Leech)

bindLate('Leech', Leech)
