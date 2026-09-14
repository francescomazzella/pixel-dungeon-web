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
import { Random } from '@/watabou/utils/Random'
import type { Level } from '../Level'
import type { Room } from '../Room'
import { Painter } from './Painter'

/** A corridor room: floor runs from each door to a spine through the centre. */
export class TunnelPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    const floor = level.tunnelTile()

    const c = room.center()

    if (room.width() > room.height() || (room.width() === room.height() && Random.Int(2) === 0)) {
      let from = room.right - 1
      let to = room.left + 1

      for (const door of room.doors()) {
        const step = door.y < c.y ? +1 : -1

        if (door.x === room.left) {
          from = room.left + 1
          for (let i = door.y; i !== c.y; i += step) {
            Painter.setXY(level, from, i, floor)
          }
        } else if (door.x === room.right) {
          to = room.right - 1
          for (let i = door.y; i !== c.y; i += step) {
            Painter.setXY(level, to, i, floor)
          }
        } else {
          if (door.x < from) {
            from = door.x
          }
          if (door.x > to) {
            to = door.x
          }

          for (let i = door.y + step; i !== c.y; i += step) {
            Painter.setXY(level, door.x, i, floor)
          }
        }
      }

      for (let i = from; i <= to; i++) {
        Painter.setXY(level, i, c.y, floor)
      }
    } else {
      let from = room.bottom - 1
      let to = room.top + 1

      for (const door of room.doors()) {
        const step = door.x < c.x ? +1 : -1

        if (door.y === room.top) {
          from = room.top + 1
          for (let i = door.x; i !== c.x; i += step) {
            Painter.setXY(level, i, from, floor)
          }
        } else if (door.y === room.bottom) {
          to = room.bottom - 1
          for (let i = door.x; i !== c.x; i += step) {
            Painter.setXY(level, i, to, floor)
          }
        } else {
          if (door.y < from) {
            from = door.y
          }
          if (door.y > to) {
            to = door.y
          }

          for (let i = door.x + step; i !== c.x; i += step) {
            Painter.setXY(level, i, door.y, floor)
          }
        }
      }

      for (let i = from; i <= to; i++) {
        Painter.setXY(level, c.x, i, floor)
      }
    }

    for (const door of room.doors()) {
      door.setType('TUNNEL')
    }
  }
}
