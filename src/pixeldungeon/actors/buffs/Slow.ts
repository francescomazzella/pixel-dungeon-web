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

import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Char } from '@/pixeldungeon/actors/Char'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { FlavourBuff } from './FlavourBuff'

/** Everything takes twice as long; see Char.act, which doubles the time spent. */
export class Slow extends FlavourBuff {
  public static readonly DURATION = 10

  public override icon(): number {
    return BuffIndicator.SLOW
  }

  public override toString(): string {
    return 'Slowed'
  }

  public static duration(ch: Char): number {
    // Upstream shortens this by RingOfElements.Resistance.
    skipped('Slow.duration (needs RingOfElements)')
    return Slow.DURATION
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Slow', Slow)
