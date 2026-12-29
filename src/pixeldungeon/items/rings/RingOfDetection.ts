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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Ring, RingBuff } from './Ring'

/** Hero.search finds secrets without looking; a degraded one dulls the senses. */
export class RingOfDetection extends Ring {
  constructor() {
    super()
    this.useDef('items.rings.RingOfDetection')
  }

  public override doEquip(hero: Hero): boolean {
    if (super.doEquip(hero)) {
      Dungeon.hero?.search(false)
      return true
    } else {
      return false
    }
  }

  protected override buff(): RingBuff | null {
    return new Detection(this)
  }

  public override desc(): string {
    return this.isKnown()
      ? 'Wearing this ring will allow the wearer to notice hidden secrets - ' +
          'traps and secret doors - without taking time to search. Degraded rings of detection ' +
          'will dull your senses, making it harder to notice secrets even when actively searching for them.'
      : super.desc()
  }
}

/** Upstream `RingOfDetection.Detection`. A marker: whoever cares looks for it. */
export class Detection extends RingBuff {}

registerClass('com.watabou.pixeldungeon.items.rings.RingOfDetection', RingOfDetection)
// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.rings.RingOfDetection$Detection', Detection)
