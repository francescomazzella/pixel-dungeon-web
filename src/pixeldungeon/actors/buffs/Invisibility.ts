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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

/** Unseen by enemies, until you attack one in view. */
export class Invisibility extends FlavourBuff {
  public static readonly DURATION = 15

  public override attachTo(target: Char): boolean {
    if (super.attachTo(target)) {
      target.invisible++
      return true
    } else {
      return false
    }
  }

  public override detach(): void {
    this.target.invisible--
    super.detach()
  }

  public override icon(): number {
    return BuffIndicator.INVISIBLE
  }

  public override toString(): string {
    return text('actors.buffs.Invisibility.toString')
  }

  /** Attacking where an enemy can see you breaks it. */
  public static dispel(): void {
    const hero = Dungeon.hero as Hero | null
    if (hero === null) {
      return
    }
    const buff = hero.buff(Invisibility)
    if (buff !== null && hero.countVisibleEnemies() > 0) {
      buff.detach()
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Invisibility', Invisibility)
