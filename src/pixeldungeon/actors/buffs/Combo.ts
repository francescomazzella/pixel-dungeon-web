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

import { bindLate } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import { toInt } from '@/java/lang'
import { Badges } from '@/pixeldungeon/Badges'
import type { Char } from '@/pixeldungeon/actors/Char'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Buff } from './Buff'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_COMBO = (): string => text('actors.buffs.Combo.TXT_COMBO')

/**
 * The gladiator's combo: each hit in quick succession counts, and from the
 * third on adds a fifth of the damage per hit beyond two. A pause breaks it,
 * and the window to keep it going narrows as it grows.
 */
export class Combo extends Buff {
  public count = 0

  public override icon(): number {
    return BuffIndicator.COMBO
  }

  public override toString(): string {
    return text('actors.buffs.Combo.toString')
  }

  /** Returns the extra damage this hit earns. */
  public hit(_enemy: Char, damage: number): number {
    this.count++

    if (this.count >= 3) {
      Badges.validateMasteryCombo(this.count)

      GLog.p(TXT_COMBO(), this.count)
      this.postpone(1.41 - this.count / 10)
      // A float product truncated, as Java's (int) cast does.
      return toInt((damage * (this.count - 2)) / 5)
    }

    this.postpone(1.1)
    return 0
  }

  /** Its time ran out before the next hit: the combo is broken. */
  public override act(): boolean {
    this.detach()
    return true
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Combo', Combo)

// Hero reaches Combo through `late`; see late.ts.
bindLate('Combo', Combo)
