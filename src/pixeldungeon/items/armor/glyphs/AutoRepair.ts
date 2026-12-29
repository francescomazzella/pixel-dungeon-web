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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { late } from '@/pixeldungeon/late'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_AUTO_REPAIR = (): string => text('items.armor.glyphs.AutoRepair.TXT_AUTO_REPAIR')
const GRAY = new Glowing(0xcc8888)

/** Spends the hero's own gold to keep itself mended, a coin per tier a blow. */
export class AutoRepair extends Glyph {
  public override proc(armor: Armor, _attacker: Char, defender: Char, damage: number): number {
    if (defender instanceof late.Hero && Dungeon.gold >= armor.tier) {
      Dungeon.gold -= armor.tier
      armor.polish()
    }
    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_AUTO_REPAIR(), armorName)
  }

  public override glowing(): Glowing {
    return GRAY
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.AutoRepair', AutoRepair)
