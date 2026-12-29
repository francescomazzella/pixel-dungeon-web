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

import { Game } from '@/watabou/noosa/Game'
import { ItemSprite } from './ItemSprite'
import { registerClass } from '@/java/registry'

/** An item dropped where it cannot lie -- into a chasm: it spins, shrinks and is gone. */
export class DiscardedItemSprite extends ItemSprite {
  constructor() {
    super()

    this.originToCenter()
    this.angularSpeed = 720
  }

  public override drop(_from?: number): void {
    this.scale.setBoth(1)
    this.am = 1
  }

  public override update(): void {
    super.update()

    this.scale.setBoth(this.scale.x * 0.9)
    if ((this.am -= Game.elapsed) <= 0) {
      this.removeSelf()
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.DiscardedItemSprite', DiscardedItemSprite)
