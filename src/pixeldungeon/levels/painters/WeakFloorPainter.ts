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

import { Point } from '@/watabou/utils/Point'
import { Random } from '@/watabou/utils/Random'
import type { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * A room whose floor is a chasm with a ragged tongue of solid ground reaching in
 * from the door. Walking off it drops the hero to the floor below — where the
 * level generator owes him a PIT room.
 */
export class WeakFloorPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.CHASM)

    const door = room.entrance()
    door.setType('REGULAR')

    if (door.x === room.left) {
      for (let i = room.top + 1; i < room.bottom; i++) {
        Painter.drawInside(
          level,
          room,
          new Point(room.left, i),
          Random.IntRange(1, room.width() - 2),
          Terrain.EMPTY_SP,
        )
      }
    } else if (door.x === room.right) {
      for (let i = room.top + 1; i < room.bottom; i++) {
        Painter.drawInside(
          level,
          room,
          new Point(room.right, i),
          Random.IntRange(1, room.width() - 2),
          Terrain.EMPTY_SP,
        )
      }
    } else if (door.y === room.top) {
      for (let i = room.left + 1; i < room.right; i++) {
        Painter.drawInside(
          level,
          room,
          new Point(i, room.top),
          Random.IntRange(1, room.height() - 2),
          Terrain.EMPTY_SP,
        )
      }
    } else if (door.y === room.bottom) {
      for (let i = room.left + 1; i < room.right; i++) {
        Painter.drawInside(
          level,
          room,
          new Point(i, room.bottom),
          Random.IntRange(1, room.height() - 2),
          Terrain.EMPTY_SP,
        )
      }
    }
  }
}
