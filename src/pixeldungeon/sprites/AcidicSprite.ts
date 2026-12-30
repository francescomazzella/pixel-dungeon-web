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

import { ScorpioSprite } from './ScorpioSprite'
import { registerClass } from '@/java/registry'

/** The acidic scorpio: the scorpio sheet's second row, and green blood. */
export class AcidicSprite extends ScorpioSprite {
  constructor() {
    super()
    this.useLook('sprites.AcidicSprite')

    this.zapAnim = this.anim('attackAnim').clone()

    this.play(this.idleAnim)
  }

  public override blood(): number {
    return 0xff66ff22
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.AcidicSprite', AcidicSprite)
