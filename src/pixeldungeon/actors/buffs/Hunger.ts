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
import { late, optionalLate } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import type { Doom, Hero } from '@/pixeldungeon/actors/hero/Hero'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Buff } from './Buff'
import { text } from '@/pixeldungeon/content/Strings'

/** The hero's stomach: fills a step every ten turns, and hurts once it is full. */
export class Hunger extends Buff implements Doom {
  private static readonly STEP = 10

  public static readonly HUNGRY = 260
  public static readonly STARVING = 360

  private static get TXT_HUNGRY(): string {
    return text('actors.buffs.Hunger.TXT_HUNGRY')
  }

  private static get TXT_STARVING(): string {
    return text('actors.buffs.Hunger.TXT_STARVING')
  }

  private static get TXT_DEATH(): string {
    return text('actors.buffs.Hunger.TXT_DEATH')
  }

  private level = 0

  private static readonly LEVEL = 'level'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Hunger.LEVEL, this.level)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.level = bundle.getFloat(Hunger.LEVEL)
  }

  protected override act(): boolean {
    if (this.target.isAlive()) {
      const hero = this.target as Hero

      if (this.isStarving()) {
        if (Random.Float() < 0.3 && (this.target.HP > 1 || !this.target.paralysed)) {
          GLog.n(Hunger.TXT_STARVING)
          hero.damage(1, this)

          hero.interrupt()
        }
      } else {
        // A ring of satiety slows hunger; a degraded one hurries it. Reached
        // through `late`, as the rings sit above the buffs in the import graph.
        let bonus = 0
        const Satiety = optionalLate('Satiety')
        if (Satiety !== null) {
          for (const buff of this.target.buffsOf(Satiety)) {
            bonus += buff.level
          }
        }

        const newLevel = this.level + Hunger.STEP - bonus
        let statusUpdated = false
        if (newLevel >= Hunger.STARVING) {
          GLog.n(Hunger.TXT_STARVING)
          statusUpdated = true

          hero.interrupt()
        } else if (newLevel >= Hunger.HUNGRY && this.level < Hunger.HUNGRY) {
          GLog.w(Hunger.TXT_HUNGRY)
          statusUpdated = true
        }
        this.level = newLevel

        if (statusUpdated) {
          BuffIndicator.refreshHero()
        }
      }

      const step = late.HeroClasses.has(hero, 'slowHunger') ? Hunger.STEP * 1.2 : Hunger.STEP
      // Shadowmelded, he grows hungry half as fast again.
      const shadows = optionalLate('Shadows')
      this.spend(shadows === null || hero.buff(shadows) === null ? step : step * 1.5)
    } else {
      this.diactivate()
    }

    return true
  }

  public satisfy(energy: number): void {
    this.level -= energy
    if (this.level < 0) {
      this.level = 0
    } else if (this.level > Hunger.STARVING) {
      this.level = Hunger.STARVING
    }

    BuffIndicator.refreshHero()
  }

  public isStarving(): boolean {
    return this.level >= Hunger.STARVING
  }

  public override icon(): number {
    if (this.level < Hunger.HUNGRY) {
      return BuffIndicator.NONE
    } else if (this.level < Hunger.STARVING) {
      return BuffIndicator.HUNGER
    } else {
      return BuffIndicator.STARVATION
    }
  }

  public override toString(): string {
    if (this.level < Hunger.STARVING) {
      return text('actors.buffs.Hunger.toString')
    } else {
      return text('actors.buffs.Hunger.toString.2')
    }
  }

  public onDeath(): void {
    Badges.validateDeathFromHunger()

    Dungeon.fail(Utils.format(ResultDescriptions.HUNGER, Dungeon.depth))
    GLog.n(Hunger.TXT_DEATH)
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Hunger', Hunger)
