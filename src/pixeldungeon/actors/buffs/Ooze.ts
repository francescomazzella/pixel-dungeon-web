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
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Level } from '@/pixeldungeon/levels/Level'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Buff } from './Buff'
import { text } from '@/pixeldungeon/content/Strings'

/** Goo's caustic slime: a point of damage a turn until washed off in water. */
export class Ooze extends Buff {
  private static get TXT_HERO_KILLED(): string {
    return text('actors.buffs.Ooze.TXT_HERO_KILLED')
  }

  public damage = 1

  public override icon(): number {
    return BuffIndicator.OOZE
  }

  public override toString(): string {
    return text('actors.buffs.Ooze.toString')
  }

  protected override act(): boolean {
    if (this.target.isAlive()) {
      this.target.damage(this.damage, this)
      if (!this.target.isAlive() && this.target === (Dungeon.hero as Char | null)) {
        Dungeon.fail(Utils.format(ResultDescriptions.OOZE, Dungeon.depth))
        GLog.n(Ooze.TXT_HERO_KILLED, this.toString())
      }
      this.spend(Actor.TICK)
    }
    if (Level.water[this.target.pos]) {
      this.detach()
    }
    return true
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Ooze', Ooze)
