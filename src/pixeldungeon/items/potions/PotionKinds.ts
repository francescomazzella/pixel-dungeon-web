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
    // Upstream also lists ToxicGas, LiquidFlame, ParalyticGas, Levitation,
    // MindVision, Purity, Invisibility, Might and Frost, between Experience and
    // Strength; each needs buffs or blobs that are not ported.
    skipped('PotionKinds.all (nine potions still unported)')

    return [PotionOfHealing, PotionOfExperience, PotionOfStrength]
  }
}

// Potion reads the kind list through `late`; see late.ts.
bindLate('PotionKinds', PotionKinds)
