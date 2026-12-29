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

import { registerClass, registerInnerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import { Ring, RingBuff } from './Ring'

/** Regeneration ticks faster with this ring's level, and a degraded one can stop it. */
export class RingOfMending extends Ring {
  constructor() {
    super()
    this.useDef('items.rings.RingOfMending')
  }

  protected override buff(): RingBuff | null {
    return new Rejuvenation(this)
  }

  public override desc(): string {
    return this.isKnown()
      ? "This ring increases the body's regenerative properties, allowing " +
          'one to recover lost health at an accelerated rate. Degraded rings will ' +
          "decrease or even halt one's natural regeneration."
      : super.desc()
  }
}

/** Upstream `RingOfMending.Rejuvenation`. A marker: whoever cares looks for it. */
export class Rejuvenation extends RingBuff {}

// The buff that reads this one sits below the rings; see late.ts.
bindLate('Rejuvenation', Rejuvenation)

registerClass('com.watabou.pixeldungeon.items.rings.RingOfMending', RingOfMending)
// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.rings.RingOfMending$Rejuvenation', Rejuvenation)
