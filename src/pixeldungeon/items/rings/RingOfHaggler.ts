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

import { Badges } from '@/pixeldungeon/Badges'
import { registerClass, registerInnerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import { skipped } from '@/java/notPorted'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { Ring, RingBuff } from './Ring'

/** A thief's badge: shopkeepers halve their prices. Dropped by the thief, never rolled. */
export class RingOfHaggler extends Ring {
  constructor() {
    super()
    this.useDef('items.rings.RingOfHaggler')
  }

  protected override buff(): RingBuff | null {
    return new Haggling(this)
  }

  /** Always level 1: it is never rolled by the generator, only placed. */
  public override random(): Item {
    this.setLevel(1)
    return this
  }

  public override doPickUp(hero: Hero): boolean {
    this.identify()
    Badges.validateRingOfHaggler()
    return super.doPickUp(hero)
  }

  public override isUpgradable(): boolean {
    return false
  }

  /** It cannot degrade, so wearing it costs nothing. */
  public override use(): void {}

  public override desc(): string {
    return this.isKnown()
      ? "In fact this ring doesn't provide any magic effect, but it demonstrates " +
          'to shopkeepers and vendors, that the owner of the ring is a member of ' +
          "The Thieves' Guild. Usually they are glad to give a discount in exchange " +
          "for temporary immunity guarantee. Upgrading this ring won't give any additional " +
          'bonuses.'
      : super.desc()
  }
}

/** Upstream `RingOfHaggler.Haggling`. A marker: whoever cares looks for it. */
export class Haggling extends RingBuff {}

registerClass('com.watabou.pixeldungeon.items.rings.RingOfHaggler', RingOfHaggler)
// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.rings.RingOfHaggler$Haggling', Haggling)

bindLate('RingOfHaggler', RingOfHaggler)
