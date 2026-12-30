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
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import type { Char } from '@/pixeldungeon/actors/Char'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Smitten with whoever charmed you: `object` is that character's id, and while
 * this holds you will not raise a hand against them.
 */
export class Charm extends FlavourBuff {
  public object = 0

  private static readonly OBJECT = 'object'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Charm.OBJECT, this.object)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.object = bundle.getInt(Charm.OBJECT)
  }

  public override icon(): number {
    return BuffIndicator.HEART
  }

  public override toString(): string {
    return text('actors.buffs.Charm.toString')
  }

  public static durationFactor(ch: Char): number {
    const Resistance = optionalLate('Resistance')
    const r = Resistance === null ? null : ch.buff(Resistance)
    return r !== null ? r.durationFactor() : 1
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Charm', Charm)
