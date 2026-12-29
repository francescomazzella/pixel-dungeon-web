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

/** Hunger accumulates more slowly with this ring's level. */
export class RingOfSatiety extends Ring {
  constructor() {
    super()
    this.useDef('items.rings.RingOfSatiety')
  }

  protected override buff(): RingBuff | null {
    return new Satiety(this)
  }

  public override desc(): string {
    return this.isKnown()
      ? 'Wearing this ring you can go without food longer. Degraded rings of satiety will cause the opposite effect.'
      : super.desc()
  }
}

/** Upstream `RingOfSatiety.Satiety`. A marker: whoever cares looks for it. */
export class Satiety extends RingBuff {}

// The buff that reads this one sits below the rings; see late.ts.
bindLate('Satiety', Satiety)

registerClass('com.watabou.pixeldungeon.items.rings.RingOfSatiety', RingOfSatiety)
// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.rings.RingOfSatiety$Satiety', Satiety)
