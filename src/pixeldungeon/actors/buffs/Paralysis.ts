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
import { Frost } from './Frost'

/** Frozen in place: cannot act at all until it runs out. */
export class Paralysis extends FlavourBuff {
  private static readonly DURATION = 10

  public override attachTo(target: Char): boolean {
    if (super.attachTo(target)) {
      target.paralysed = true
      return true
    } else {
      return false
    }
  }

  public override detach(): void {
    const target = this.target
    super.detach()
    Paralysis.unfreeze(target)
  }

  public override icon(): number {
    return BuffIndicator.PARALYSIS
  }

  public override toString(): string {
    return 'Paralysed'
  }

  public static duration(ch: Char): number {
    // Upstream shortens this by RingOfElements.Resistance.
    skipped('Paralysis.duration (needs RingOfElements)')
    return Paralysis.DURATION
  }

  /** Paralysis and Frost share the flag, so it only lifts when both are gone. */
  public static unfreeze(ch: Char): void {
    if (ch.buff(Paralysis) === null && ch.buff(Frost) === null) {
      ch.paralysed = false
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Paralysis', Paralysis)
