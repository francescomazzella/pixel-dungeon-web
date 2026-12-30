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
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { Buff } from './Buff'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * A bark coating that soaks up damage. The Warden gets it from touching a
 * plant; it counts down a level a turn and falls off at zero.
 */
export class Barkskin extends Buff {
  private levelValue = 0

  public override act(): boolean {
    if (this.target.isAlive()) {
      this.spend(Barkskin.TICK)
      if (--this.levelValue <= 0) {
        this.detach()
      }
    } else {
      this.detach()
    }

    return true
  }

  /**
   * Upstream overloads one name: `level()` reads, `level(int)` raises. TypeScript
   * cannot overload on arity with different return types cleanly here, so the
   * reader keeps the name and the writer becomes `setLevel`.
   */
  public level(): number {
    return this.levelValue
  }

  public setLevel(value: number): void {
    if (this.levelValue < value) {
      this.levelValue = value
    }
  }

  public override icon(): number {
    return BuffIndicator.BARKSKIN
  }

  public override toString(): string {
    return text('actors.buffs.Barkskin.toString')
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Barkskin', Barkskin)

// HighGrass reaches Barkskin through `late`; see late.ts.
bindLate('Barkskin', Barkskin)
