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

import { idiv } from '@/java/lang'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/** The boss's room: the stairs down sit locked in its top wall. */
export class BossExitPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY)

    for (const door of room.doors()) {
      door.setType('REGULAR')
    }

    level.exit = room.top * Level.WIDTH + idiv(room.left + room.right, 2)
    Painter.set(level, level.exit, Terrain.LOCKED_EXIT)
  }
}
