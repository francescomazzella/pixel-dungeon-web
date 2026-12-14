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

import { optionalLate } from '@/pixeldungeon/late'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Buff } from './Buff'

/** A point of health back every ten turns, unless starving. */
export class Regeneration extends Buff {
  private static readonly REGENERATION_DELAY = 10

  protected override act(): boolean {
    if (this.target.isAlive()) {
      if (this.target.HP < this.target.HT && !(this.target as Hero).isStarving()) {
        this.target.HP += 1
      }

      // A ring of mending heals faster; a degraded one can halt it. Reached
      // through `late`, as the rings sit above the buffs in the import graph.
      let bonus = 0
      const Rejuvenation = optionalLate('Rejuvenation')
      if (Rejuvenation !== null) {
        for (const buff of this.target.buffsOf(Rejuvenation)) {
          bonus += buff.level
        }
      }

      this.spend(Regeneration.REGENERATION_DELAY / Math.pow(1.2, bonus))
    } else {
      this.diactivate()
    }

    return true
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Regeneration', Regeneration)
