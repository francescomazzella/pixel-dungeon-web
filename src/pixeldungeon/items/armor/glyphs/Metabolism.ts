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
import { idiv } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_METABOLISM = (): string => text('items.armor.glyphs.Metabolism.TXT_METABOLISM')
const RED = new Glowing(0xcc0000)

/** Eats the wearer's own reserves to close his wounds -- never while starving. */
export class Metabolism extends Glyph {
  public override proc(armor: Armor, _attacker: Char, defender: Char, damage: number): number {
    const level = Math.max(0, armor.effectiveLevel())

    if (Random.Int(idiv(level, 2) + 5) >= 4) {
      const healing = Math.min(defender.HT - defender.HP, Random.IntBetween(1, idiv(defender.HT, 5)))

      if (healing > 0) {
        const hunger = defender.buff(Hunger)
        if (hunger !== null && !hunger.isStarving()) {
          hunger.satisfy(-Hunger.STARVING / 10)
          BuffIndicator.refreshHero()

          defender.HP += healing
          defender.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
          defender.sprite?.showStatus(CharSprite.POSITIVE, String(healing))
        }
      }
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_METABOLISM(), armorName)
  }

  public override glowing(): Glowing {
    return RED
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Metabolism', Metabolism)
