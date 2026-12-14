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
import type { Ring } from './Ring'
import { RingOfAccuracy } from './RingOfAccuracy'
import { RingOfDetection } from './RingOfDetection'
import { RingOfElements } from './RingOfElements'
import { RingOfEvasion } from './RingOfEvasion'
import { RingOfHaggler } from './RingOfHaggler'
import { RingOfHaste } from './RingOfHaste'
import { RingOfHerbalism } from './RingOfHerbalism'
import { RingOfMending } from './RingOfMending'
import { RingOfPower } from './RingOfPower'
import { RingOfSatiety } from './RingOfSatiety'
import { RingOfShadows } from './RingOfShadows'
import { RingOfThorns } from './RingOfThorns'

/**
 * The ring kinds, in upstream's order — which is what decides who gets which
 * gem, since the handler draws labels in this order.
 *
 * No upstream counterpart: upstream keeps this array inside Ring itself; see
 * ScrollKinds for why it lives here.
 */
export class RingKinds {
  private constructor() {}

  public static all(): NoArgType<Ring>[] {
    return [
      RingOfMending,
      RingOfDetection,
      RingOfShadows,
      RingOfPower,
      RingOfHerbalism,
      RingOfAccuracy,
      RingOfEvasion,
      RingOfSatiety,
      RingOfHaste,
      RingOfHaggler,
      RingOfElements,
      RingOfThorns,
    ]
  }
}

// Ring reads the kind list through `late`; see late.ts.
bindLate('RingKinds', RingKinds)
