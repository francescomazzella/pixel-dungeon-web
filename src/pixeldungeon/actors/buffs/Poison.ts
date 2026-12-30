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

import { Badges } from '@/pixeldungeon/Badges'
import { optionalLate } from '@/pixeldungeon/late'
import { toInt } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Doom } from '@/pixeldungeon/actors/hero/Hero'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Buff } from './Buff'
import { text } from '@/pixeldungeon/content/Strings'

/** Poisoned: damage every turn, worse the longer it has left to run. */
export class Poison extends Buff implements Doom {
  protected left = 0

  private static readonly LEFT = 'left'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Poison.LEFT, this.left)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.left = bundle.getFloat(Poison.LEFT)
  }

  public set(duration: number): void {
    this.left = duration
  }

  public override icon(): number {
    return BuffIndicator.POISON
  }

  public override toString(): string {
    return text('actors.buffs.Poison.toString')
  }

  protected override act(): boolean {
    if (this.target.isAlive()) {
      this.target.damage(toInt(this.left / 3) + 1, this)
      this.spend(Actor.TICK)

      if ((this.left -= Actor.TICK) <= 0) {
        this.detach()
      }
    } else {
      this.detach()
    }

    return true
  }

  public static durationFactor(ch: Char): number {
    // A ring of elements shortens it. The rings sit above the buffs in the
    // import graph, so the class is reached through `late`; with no rings
    // loaded there is simply nothing to find.
    const Resistance = optionalLate('Resistance')
    const r = Resistance === null ? null : ch.buff(Resistance)
    return r !== null ? r.durationFactor() : 1
  }

  public onDeath(): void {
    Badges.validateDeathFromPoison()

    Dungeon.fail(Utils.format(ResultDescriptions.POISON, Dungeon.depth))
    GLog.n(text('actors.buffs.Poison.onDeath.log1'))
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Poison', Poison)
