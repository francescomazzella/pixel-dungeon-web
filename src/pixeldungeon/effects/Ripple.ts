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
import { Image } from '@/watabou/noosa/Image'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Level } from '@/pixeldungeon/levels/Level'
import { bindLate } from '@/pixeldungeon/late'
import { Effects } from './Effects'

const TIME_TO_FADE = 0.5

/** The ring that spreads where something touches water, and fades as it grows. */
export class Ripple extends Image {
  private time = 0

  constructor() {
    super()
    this.copy(Effects.get('RIPPLE'))
  }

  public reset(p: number): void {
    this.revive()

    this.x = (p % Level.WIDTH) * DungeonTilemap.SIZE
    this.y = Math.floor(p / Level.WIDTH) * DungeonTilemap.SIZE

    this.origin.set(this.width / 2, this.height / 2)

    this.scale.set(0, 0)
    this.time = TIME_TO_FADE
  }

  public override update(): void {
    super.update()

    this.time -= Game.elapsed
    if (this.time <= 0) {
      this.kill()
    } else {
      const p = this.time / TIME_TO_FADE
      this.scale.set(1 - p, 1 - p)
      this.setAlpha(p)
    }
  }
}

bindLate('Ripple', Ripple)
