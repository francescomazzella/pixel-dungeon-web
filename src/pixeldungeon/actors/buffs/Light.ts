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
import { bindLate } from '@/pixeldungeon/late'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

/** Carrying a light: sees four cells out, or the level's own range if that is further. */
export class Light extends FlavourBuff {
  public static readonly DURATION = 250
  public static readonly DISTANCE = 4

  public override attachTo(target: Char): boolean {
    if (!super.attachTo(target)) {
      return false
    }

    // Guarded: a buff can be attached before a level exists, in a save restore.
    if (Dungeon.level !== null) {
      target.viewDistance = Math.max(Dungeon.level.viewDistance, Light.DISTANCE)
      Dungeon.observe()
    }
    return true
  }

  public override detach(): void {
    this.target.viewDistance = Dungeon.level.viewDistance
    Dungeon.observe()
    super.detach()
  }

  public override icon(): number {
    return BuffIndicator.LIGHT
  }

  public override toString(): string {
    return text('actors.buffs.Light.toString')
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Light', Light)

bindLate('Light', Light)
