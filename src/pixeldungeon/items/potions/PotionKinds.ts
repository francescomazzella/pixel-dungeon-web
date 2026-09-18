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

import type { NoArgType } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { bindLate } from '@/pixeldungeon/late'
import type { Potion } from './Potion'
import { PotionOfExperience } from './PotionOfExperience'
import { PotionOfHealing } from './PotionOfHealing'
import { PotionOfInvisibility } from './PotionOfInvisibility'
import { PotionOfLevitation } from './PotionOfLevitation'
import { PotionOfMight } from './PotionOfMight'
import { PotionOfMindVision } from './PotionOfMindVision'
import { PotionOfPurity } from './PotionOfPurity'
import { PotionOfStrength } from './PotionOfStrength'

/**
 * The potion kinds, in upstream's order — which is what decides who gets which
 * colour, since the handler draws labels in this order.
 *
 * No upstream counterpart: upstream keeps this array inside Potion itself, but a
 * base class here must not import its subclasses (PORTING.md), so Potion reaches
 * it through `late`, as CharSprite reaches Level.
 */
export class PotionKinds {
  private constructor() {}

  public static all(): NoArgType<Potion>[] {
    // Upstream's order, minus the four that need blobs: ToxicGas and
    // LiquidFlame (after Experience), ParalyticGas (after Strength) and Frost
    // (last). The order matters: it is what assigns the colours.
    skipped('PotionKinds.all (four gas and flame potions still unported)')

    return [
      PotionOfHealing,
      PotionOfExperience,
      PotionOfStrength,
      PotionOfLevitation,
      PotionOfMindVision,
      PotionOfPurity,
      PotionOfInvisibility,
      PotionOfMight,
    ]
  }
}

// Potion reads the kind list through `late`; see late.ts.
bindLate('PotionKinds', PotionKinds)
