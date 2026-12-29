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
import { Pushing } from '@/pixeldungeon/effects/Pushing'
import { Level } from '@/pixeldungeon/levels/Level'
import { late } from '@/pixeldungeon/late'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_BOUNCE = (): string => text('items.armor.glyphs.Bounce.TXT_BOUNCE')

/** Throws the attacker a cell further back, along the line he came in on. */
export class Bounce extends Glyph {
  public override proc(armor: Armor, attacker: Char, defender: Char, damage: number): number {
    const level = Math.max(0, armor.effectiveLevel())

    if (Level.adjacent(attacker.pos, defender.pos) && Random.Int(level + 5) >= 4) {
      for (const ofs of Level.NEIGHBOURS8) {
        if (attacker.pos - defender.pos !== ofs) {
          continue
        }

        const newPos = attacker.pos + ofs
        if ((Level.passable[newPos] || Level.avoid[newPos]) && Actor.findChar(newPos) === null) {
          Actor.addDelayed(new Pushing(attacker, attacker.pos, newPos), -1)
          attacker.pos = newPos

          // Upstream marks this FIXME: a mob presses through mobPress, a hero
          // through press, and the two are not interchangeable.
          if (attacker instanceof late.Mob) {
            Dungeon.level.mobPress(attacker)
          } else {
            Dungeon.level.press(newPos, attacker)
          }
        }
        break
      }
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_BOUNCE(), armorName)
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Bounce', Bounce)
