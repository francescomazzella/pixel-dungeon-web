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

import { registerClass } from '@/java/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { Buff } from './Buff'
import { FlavourBuff } from './FlavourBuff'
import { Roots } from './Roots'
import { text } from '@/pixeldungeon/content/Strings'

/** Floating: drifts over traps and chasms, and cannot be rooted. */
export class Levitation extends FlavourBuff {
  public static readonly DURATION = 20

  public override attachTo(target: Char): boolean {
    if (super.attachTo(target)) {
      target.flying = true
      Buff.detachFrom(target, Roots)
      return true
    } else {
      return false
    }
  }

  public override detach(): void {
    this.target.flying = false
    Dungeon.level.press(this.target.pos, this.target)
    super.detach()
  }

  public override icon(): number {
    return BuffIndicator.LEVITATION
  }

  public override toString(): string {
    return text('actors.buffs.Levitation.toString')
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Levitation', Levitation)
