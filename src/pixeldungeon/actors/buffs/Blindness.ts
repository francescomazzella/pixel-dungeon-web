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
import { bindLate } from '@/pixeldungeon/late'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

/** Blinded: sees nothing past the neighbouring cells. */
export class Blindness extends FlavourBuff {
  public override detach(): void {
    super.detach()
    Dungeon.observe()
  }

  public override icon(): number {
    return BuffIndicator.BLINDNESS
  }

  public override toString(): string {
    return text('actors.buffs.Blindness.toString')
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Blindness', Blindness)

// Level's field of view reads this through `late`; see late.ts.
bindLate('Blindness', Blindness)
