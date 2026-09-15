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

import { Camera } from '@/watabou/noosa/Camera'
import { Image } from '@/watabou/noosa/Image'
import { PointF } from '@/watabou/utils/PointF'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Icons } from './Icons'

/** The needle around the avatar pointing at the exit once it has been seen. */
export class Compass extends Image {
  private static readonly RAD_2_G = 180 / 3.1415926
  private static readonly RADIUS = 12

  private cell: number
  private cellCenter: PointF

  private lastScroll = new PointF()

  constructor(cell: number) {
    super()
    this.copy(Icons.get('COMPASS'))
    this.origin.set(this.width / 2, Compass.RADIUS)

    this.cell = cell
    this.cellCenter = DungeonTilemap.tileCenterToWorld(cell)
    this.visible = false
  }

  public override update(): void {
    super.update()

    if (!this.visible) {
      this.visible = Dungeon.level.visited[this.cell] || Dungeon.level.mapped[this.cell]
    }

    if (this.visible) {
      const scroll = Camera.main.scroll
      if (scroll.x !== this.lastScroll.x || scroll.y !== this.lastScroll.y) {
        this.lastScroll.setPoint(scroll)
        const center = Camera.main.center().offsetPoint(scroll)
        this.angle = Math.atan2(this.cellCenter.x - center.x, center.y - this.cellCenter.y) * Compass.RAD_2_G
      }
    }
  }
}
