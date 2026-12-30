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

import type { Type } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Vertigo } from './Vertigo'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { FlavourBuff } from './FlavourBuff'
import { Paralysis } from './Paralysis'
import { text } from '@/pixeldungeon/content/Strings'

/** Briefly immune to what gases do. */
export class GasesImmunity extends FlavourBuff {
  public static readonly DURATION = 5

  public override icon(): number {
    return BuffIndicator.IMMUNITY
  }

  public override toString(): string {
    return text('actors.buffs.GasesImmunity.toString')
  }

  private static immunities: Set<Type> | null = null

  /**
   * Upstream lists Paralysis, ToxicGas and Vertigo, and builds the set in a
   * static block. Built on first use instead: the classes in it sit on a cycle
   * back to this module, so reading them at module-evaluation time would be
   * the hazard PORTING.md describes.
   */
  public static get IMMUNITIES(): Set<Type> {
    if (GasesImmunity.immunities === null) {
      GasesImmunity.immunities = new Set<Type>([Paralysis, ToxicGas, Vertigo])
    }
    return GasesImmunity.immunities
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.GasesImmunity', GasesImmunity)
