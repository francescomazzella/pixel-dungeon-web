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
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Level } from '@/pixeldungeon/levels/Level'
import { late } from '@/pixeldungeon/late'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_DISPLACEMENT = (): string => text('items.armor.glyphs.Displacement.TXT_DISPLACEMENT')
const BLUE = new Glowing(0x66aaff)

/** Throws the wearer somewhere else in sight -- never on a boss floor. */
export class Displacement extends Glyph {
  public override proc(armor: Armor, _attacker: Char, defender: Char, damage: number): number {
    if (Dungeon.bossLevel()) {
      return damage
    }

    const level = armor.effectiveLevel()
    // A cursed armour gets one try; each level buys five more.
    const nTries = (level < 0 ? 1 : level + 1) * 5

    for (let i = 0; i < nTries; i++) {
      const pos = Random.Int(Level.LENGTH)
      if (Dungeon.visible[pos] && Level.passable[pos] && Actor.findChar(pos) === null) {
        late.WandOfBlink.appear(defender, pos)
        Dungeon.level.press(pos, defender)
        Dungeon.observe()
        break
      }
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_DISPLACEMENT(), armorName)
  }

  public override glowing(): Glowing {
    return BLUE
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Displacement', Displacement)
