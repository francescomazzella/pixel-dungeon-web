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

/** Hero.stealth rises with this ring's level. Not the Foliage buff of the same name. */
export class RingOfShadows extends Ring {
  constructor() {
    super()
    this.useDef('items.rings.RingOfShadows')
  }

  protected override buff(): RingBuff | null {
    return new Shadows(this)
  }

  public override desc(): string {
    return this.isKnown()
      ? 'Enemies will be less likely to notice you if you wear this ring. Degraded rings ' +
          'of shadows will alert enemies who might otherwise not have noticed your presence.'
      : super.desc()
  }
}

/** Upstream `RingOfShadows.Shadows`. A marker: whoever cares looks for it. */
export class Shadows extends RingBuff {}

registerClass('com.watabou.pixeldungeon.items.rings.RingOfShadows', RingOfShadows)
// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.rings.RingOfShadows$Shadows', Shadows)
