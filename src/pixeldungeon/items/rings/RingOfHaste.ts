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
import { Ring, RingBuff } from './Ring'

/** Hero.spend shortens every action by this ring's level. */
export class RingOfHaste extends Ring {
  constructor() {
    super()
    this.useDef('items.rings.RingOfHaste')
  }

  protected override buff(): RingBuff | null {
    return new Haste(this)
  }

  public override desc(): string {
    return this.isKnown()
      ? "This ring accelerates the wearer's flow of time, allowing one to perform all actions a little faster."
      : super.desc()
  }
}

/** Upstream `RingOfHaste.Haste`. A marker: whoever cares looks for it. */
export class Haste extends RingBuff {}

registerClass('com.watabou.pixeldungeon.items.rings.RingOfHaste', RingOfHaste)
// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.rings.RingOfHaste$Haste', Haste)
