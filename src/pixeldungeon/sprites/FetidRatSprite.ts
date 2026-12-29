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

import type { Emitter } from '@/watabou/noosa/particles/Emitter'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { RatSprite } from './RatSprite'
import { registerClass } from '@/java/registry'

/** An ordinary rat, wreathed in the paralytic cloud it carries everywhere. */
export class FetidRatSprite extends RatSprite {
  private cloud: Emitter | null = null

  public override link(ch: Char): void {
    super.link(ch)
    if (this.cloud === null) {
      this.cloud = this.emitter()
      this.cloud?.pour(Speck.factory(Speck.PARALYSIS), 0.7)
    }
  }

  public override update(): void {
    super.update()
    if (this.cloud !== null) {
      this.cloud.visible = this.visible
    }
  }

  public override die(): void {
    super.die()
    if (this.cloud !== null) {
      this.cloud.on = false
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.FetidRatSprite', FetidRatSprite)
