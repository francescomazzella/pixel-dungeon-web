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

import { registerClass } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import type { Item } from '@/pixeldungeon/items/Item'
import { MissileWeapon } from './MissileWeapon'

/** The plainest missile: light, cheap, and found by the handful. */
export class Dart extends MissileWeapon {
  constructor(number = 1) {
    super()
    this.useDef('items.weapon.missiles.Dart')

    this.quantity = number
  }

  /** Upstream's two-argument Random.Int excludes its top: 5 to 14. */
  public override random(): Item {
    this.quantity = Random.IntBetween(5, 15)
    return this
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.missiles.Dart', Dart)
