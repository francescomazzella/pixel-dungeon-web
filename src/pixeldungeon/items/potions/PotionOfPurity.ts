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

import { INT_MAX } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { GasesImmunity } from '@/pixeldungeon/actors/buffs/GasesImmunity'
import { Level } from '@/pixeldungeon/levels/Level'
import { BArray } from '@/pixeldungeon/utils/BArray'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Potion } from './Potion'

/** PARTIAL PORT — clearing the gases needs ToxicGas and ParalyticGas. */
export class PotionOfPurity extends Potion {
  private static readonly TXT_FRESHNESS = 'You feel uncommon freshness in the air.'
  private static readonly TXT_NO_SMELL = "You've stopped sensing any smells!"

  private static readonly DISTANCE = 2

  constructor() {
    super()
    this.name = 'Potion of Purification'
  }

  public override shatter(cell: number): void {
    PathFinder.buildDistanceMap(cell, BArray.not(Level.losBlocking, null), PotionOfPurity.DISTANCE)

    // Upstream clears ToxicGas and ParalyticGas within the blast here, and only
    // counts the potion as used if it found some.
    skipped('PotionOfPurity.shatter clearing gases (needs the gas blobs)')
    const procd = false

    const hero = Dungeon.hero as Hero
    const heroAffected = PathFinder.distance[hero.pos] < INT_MAX

    if (procd) {
      // (unreachable until the gases land)
    } else {
      super.shatter(cell)

      if (heroAffected) {
        GLog.i(PotionOfPurity.TXT_FRESHNESS)
        this.setKnown()
      }
    }
  }

  protected override apply(hero: Hero): void {
    GLog.w(PotionOfPurity.TXT_NO_SMELL)
    Buff.prolong(hero, GasesImmunity, GasesImmunity.DURATION)
    this.setKnown()
  }

  protected override isBeneficial(): boolean {
    return false
  }

  public override desc(): string {
    return (
      'This reagent will quickly neutralize all harmful gases in the area of effect. ' +
      'Drinking it will give you a temporary immunity to such gases.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 50 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfPurity', PotionOfPurity)
