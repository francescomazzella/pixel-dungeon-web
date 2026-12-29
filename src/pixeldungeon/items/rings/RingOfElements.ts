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
import type { NoArgType } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { bindLate, late } from '@/pixeldungeon/late'
import { Ring, RingBuff } from './Ring'

/**
 * Turns aside fire, poison and gas, and shortens every unpleasant buff.
 *
 * Char.resistances and the duration() of Burning, Poison, Paralysis, Frost,
 * Slow and Vertigo all go through this ring's buff.
 */
export class RingOfElements extends Ring {
  constructor() {
    super()
    this.useDef('items.rings.RingOfElements')
  }

  protected override buff(): RingBuff | null {
    return new Resistance(this)
  }

  public override desc(): string {
    return this.isKnown()
      ? 'This ring provides resistance to different elements, such as fire, ' +
          'electricity, gases etc. Also it decreases duration of negative effects.'
      : super.desc()
  }
}

const EMPTY = new Set<NoArgType>()

let fullSet: Set<NoArgType> | null = null

/** Built lazily, like Statue's: upstream's static block runs at class-load. */
function FULL(): Set<NoArgType> {
  if (fullSet === null) {
    // LightningTrap's Electricity is a singleton instance here; the damage
    // source is matched by its class, so its constructor is what goes in.
    // The trap and the three mobs come through `late`: the rings load first.
    fullSet = new Set<NoArgType>([
      Burning,
      ToxicGas,
      Poison,
      late.LightningTrap.LIGHTNING.constructor as NoArgType,
      late.Warlock,
      late.Eye,
      late.BurningFist,
    ])
  }
  return fullSet
}

/** Upstream `RingOfElements.Resistance`. */
export class Resistance extends RingBuff {
  /** All or nothing, rolled fresh each time: a better ring rolls `FULL` more often. */
  public resistances(): Set<NoArgType> {
    if (Random.Int(this.level + 3) >= 3) {
      return FULL()
    } else {
      return EMPTY
    }
  }

  public durationFactor(): number {
    return this.level < 0 ? 1 : (2 + 0.5 * this.level) / (2 + this.level)
  }
}

// The buffs it shortens reach it through `late`; see late.ts.
bindLate('Resistance', Resistance)

registerClass('com.watabou.pixeldungeon.items.rings.RingOfElements', RingOfElements)
// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.rings.RingOfElements$Resistance', Resistance)
