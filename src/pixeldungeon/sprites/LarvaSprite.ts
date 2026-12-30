/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { Splash } from '@/pixeldungeon/effects/Splash'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class LarvaSprite extends MobSprite {
  constructor() {
    super()
    this.useLook('sprites.LarvaSprite')

    this.play(this.idleAnim)
  }

  public override blood(): number {
    return 0xbbcc66
  }

  public override die(): void {
    // Splashed before the animation, not after: upstream's order.
    Splash.at(this.center(), this.blood(), 10)
    super.die()
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.LarvaSprite', LarvaSprite)
