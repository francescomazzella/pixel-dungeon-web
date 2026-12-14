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
import type { Wand } from './Wand'
import { WandOfAmok } from './WandOfAmok'
import { WandOfAvalanche } from './WandOfAvalanche'
import { WandOfBlink } from './WandOfBlink'
import { WandOfDisintegration } from './WandOfDisintegration'
import { WandOfFirebolt } from './WandOfFirebolt'
import { WandOfFlock } from './WandOfFlock'
import { WandOfLightning } from './WandOfLightning'
import { WandOfPoison } from './WandOfPoison'
import { WandOfReach } from './WandOfReach'
import { WandOfRegrowth } from './WandOfRegrowth'
import { WandOfSlowness } from './WandOfSlowness'
import { WandOfTeleportation } from './WandOfTeleportation'

/**
 * The wand kinds, in upstream's order — which is what decides who gets which
 * wood, since the handler draws labels in this order.
 *
 * The wand of magic missile is deliberately absent, as it is upstream: it is
 * the mage's own wand, always known, and never wears a wood.
 *
 * No upstream counterpart: upstream keeps this array inside Wand itself; see
 * ScrollKinds for why it lives here.
 */
export class WandKinds {
  private constructor() {}

  public static all(): NoArgType<Wand>[] {
    return [
      WandOfTeleportation,
      WandOfSlowness,
      WandOfFirebolt,
      WandOfPoison,
      WandOfRegrowth,
      WandOfBlink,
      WandOfLightning,
      WandOfAmok,
      WandOfReach,
      WandOfFlock,
      WandOfDisintegration,
      WandOfAvalanche,
    ]
  }
}

// Wand reads the kind list through `late`; see late.ts.
bindLate('WandKinds', WandKinds)
