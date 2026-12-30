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
import { toInt } from '@/java/lang'
import type { Bundle } from '@/watabou/utils/Bundle'
import { PointF } from '@/watabou/utils/PointF'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Splash } from '@/pixeldungeon/effects/Splash'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Buff } from './Buff'
import { text } from '@/pixeldungeon/content/Strings'

const LEVEL = 'level'

/**
 * A wound that bleeds a little less each turn: every tick it deals a random
 * amount between half its strength and all of it, and that becomes its new
 * strength. It stops once the roll comes up zero.
 */
export class Bleeding extends Buff {
  protected level = 0

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(LEVEL, this.level)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.level = bundle.getInt(LEVEL)
  }

  public set(level: number): void {
    this.level = level
  }

  public override icon(): number {
    return BuffIndicator.BLEEDING
  }

  public override toString(): string {
    return text('actors.buffs.Bleeding.toString')
  }

  public override act(): boolean {
    const target = this.target
    if (target === null || !target.isAlive()) {
      this.detach()
      return true
    }

    // Upstream's two-argument Random.Int excludes its upper bound (the port's
    // IntBetween), so a bleed of 1 always ends; level / 2 is integer division.
    if ((this.level = Random.IntBetween(toInt(this.level / 2), this.level)) > 0) {
      target.damage(this.level, this)

      const sprite = target.sprite
      if (sprite?.visible === true) {
        Splash.atCone(
          sprite.center(),
          -PointF.PI / 2,
          PointF.PI / 6,
          sprite.blood(),
          Math.min(toInt((10 * this.level) / target.HT), 10),
        )
      }

      if (target === Dungeon.hero && !target.isAlive()) {
        Dungeon.fail(Utils.format(ResultDescriptions.BLEEDING, Dungeon.depth))
        GLog.n(text('actors.buffs.Bleeding.act.log1'))
      }

      this.spend(Buff.TICK)
    } else {
      this.detach()
    }

    return true
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Bleeding', Bleeding)
