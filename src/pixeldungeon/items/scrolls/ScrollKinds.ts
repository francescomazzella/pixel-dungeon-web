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
import { bindLate } from '@/pixeldungeon/late'
import type { Scroll } from './Scroll'
import { ScrollOfChallenge } from './ScrollOfChallenge'
import { ScrollOfEnchantment } from './ScrollOfEnchantment'
import { ScrollOfIdentify } from './ScrollOfIdentify'
import { ScrollOfLullaby } from './ScrollOfLullaby'
import { ScrollOfMagicMapping } from './ScrollOfMagicMapping'
import { ScrollOfMirrorImage } from './ScrollOfMirrorImage'
import { ScrollOfPsionicBlast } from './ScrollOfPsionicBlast'
import { ScrollOfRecharging } from './ScrollOfRecharging'
import { ScrollOfRemoveCurse } from './ScrollOfRemoveCurse'
import { ScrollOfTeleportation } from './ScrollOfTeleportation'
import { ScrollOfTerror } from './ScrollOfTerror'
import { ScrollOfUpgrade } from './ScrollOfUpgrade'

/**
 * The scroll kinds, in upstream's order — which is what decides who gets which
 * rune, since the handler draws labels in this order.
 *
 * No upstream counterpart: upstream keeps this array inside Scroll itself; see
 * PotionKinds for why it lives here.
 */
export class ScrollKinds {
  private constructor() {}

  public static all(): NoArgType<Scroll>[] {
    return [
      ScrollOfIdentify,
      ScrollOfMagicMapping,
      ScrollOfRecharging,
      ScrollOfRemoveCurse,
      ScrollOfTeleportation,
      ScrollOfChallenge,
      ScrollOfTerror,
      ScrollOfLullaby,
      ScrollOfPsionicBlast,
      ScrollOfMirrorImage,
      ScrollOfUpgrade,
      ScrollOfEnchantment,
    ]
  }
}

// Scroll reads the kind list through `late`; see late.ts.
bindLate('ScrollKinds', ScrollKinds)
