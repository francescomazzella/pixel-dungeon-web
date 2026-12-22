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

import { idiv } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Wound } from '@/pixeldungeon/effects/Wound'

export class GrippingTrap {
  private constructor() {}

  /** Jaws that cut and hold: bleeding by depth, less what armour turns, and a limp. */
  public static trigger(pos: number, c: Char | null): void {
    if (c !== null) {
      const damage = Math.max(0, Dungeon.depth + 3 - Random.IntRange(0, idiv(c.dr(), 2)))
      Buff.affect(c, Bleeding)?.set(damage)
      Buff.prolong(c, Cripple, Cripple.DURATION)
      Wound.hitChar(c)
    } else {
      Wound.hit(pos)
    }
  }
}
