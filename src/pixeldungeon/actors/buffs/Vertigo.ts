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
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Char } from '@/pixeldungeon/actors/Char'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

/** The floor will not hold still: every step goes somewhere adjacent, not where it was aimed. */
export class Vertigo extends FlavourBuff {
  public static readonly DURATION = 10

  public override icon(): number {
    return BuffIndicator.VERTIGO
  }

  public override toString(): string {
    return text('actors.buffs.Vertigo.toString')
  }

  public static duration(ch: Char): number {
    // A ring of elements shortens it. The rings sit above the buffs in the
    // import graph, so the class is reached through `late`; with no rings
    // loaded there is simply nothing to find.
    const Resistance = optionalLate('Resistance')
    const r = Resistance === null ? null : ch.buff(Resistance)
    return r !== null ? r.durationFactor() * Vertigo.DURATION : Vertigo.DURATION
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Vertigo', Vertigo)
