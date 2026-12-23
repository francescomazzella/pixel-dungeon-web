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

import { Assets } from '@/pixeldungeon/Assets'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { ParalyticGas } from '@/pixeldungeon/actors/blobs/ParalyticGas'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { INT_MAX } from '@/java/lang'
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

/** Clears the gases round where it shatters, or grants the drinker immunity to them. */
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

    let procd = false

    // Every cell of gas the blast reaches is cleared.
    for (const blob of [Dungeon.level.blobs.get(ToxicGas), Dungeon.level.blobs.get(ParalyticGas)]) {
      if (blob === undefined || blob === null) {
        continue
      }

      for (let i = 0; i < Level.LENGTH; i++) {
        if (PathFinder.distance[i] < INT_MAX) {
          const value = blob.cur[i]
          if (value > 0) {
            blob.cur[i] = 0
            blob.volume -= value
            procd = true

            if (Dungeon.visible[i]) {
              CellEmitter.get(i)?.burst(Speck.factory(Speck.DISCOVER), 1)
            }
          }
        }
      }
    }

    const hero = Dungeon.hero as Hero
    const heroAffected = PathFinder.distance[hero.pos] < INT_MAX

    if (procd) {
      if (Dungeon.visible[cell]) {
        this.splash(cell)
        Sample.INSTANCE.play(Assets.SND_SHATTER)
      }

      this.setKnown()

      if (heroAffected) {
        GLog.p(PotionOfPurity.TXT_FRESHNESS)
      }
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
