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

/** HighGrass yields dew and seeds more often with this ring's level. */
export class RingOfHerbalism extends Ring {
  constructor() {
    super()
    this.useDef('items.rings.RingOfHerbalism')
  }

  protected override buff(): RingBuff | null {
    return new Herbalism(this)
  }

  public override desc(): string {
    return this.isKnown()
      ? 'This ring increases your chance to gather dew and seeds from trampled grass.'
      : super.desc()
  }
}

/** Upstream `RingOfHerbalism.Herbalism`. A marker: whoever cares looks for it. */
export class Herbalism extends RingBuff {}

// HighGrass reaches it through `late`; see late.ts.
bindLate('Herbalism', Herbalism)

registerClass('com.watabou.pixeldungeon.items.rings.RingOfHerbalism', RingOfHerbalism)
// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.rings.RingOfHerbalism$Herbalism', Herbalism)
