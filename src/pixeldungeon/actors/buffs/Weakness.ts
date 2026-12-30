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
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

/** Two points off the hero's strength, and his wands emptied into the bargain. */
export class Weakness extends FlavourBuff {
  private static readonly DURATION = 40

  public override icon(): number {
    return BuffIndicator.WEAKNESS
  }

  public override toString(): string {
    return text('actors.buffs.Weakness.toString')
  }

  public override attachTo(target: Char): boolean {
    if (!super.attachTo(target)) {
      return false
    }

    // Upstream casts unconditionally: only a hero is ever weakened.
    const hero = target as Hero
    hero.weakened = true
    hero.belongings.discharge()
    return true
  }

  public override detach(): void {
    super.detach()
    ;(this.target as Hero).weakened = false
  }

  public static duration(ch: Char): number {
    // A ring of elements shortens it; reached through `late`, as the other
    // buffs do.
    const Resistance = optionalLate('Resistance')
    const r = Resistance === null ? null : ch.buff(Resistance)
    return r !== null ? r.durationFactor() * Weakness.DURATION : Weakness.DURATION
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Weakness', Weakness)
