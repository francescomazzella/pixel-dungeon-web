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
import { Point } from '@/watabou/utils/Point'
import type { Level } from '../Level'
import type { Room } from '../Room'
import { Painter } from './Painter'

/**
 * A ring corridor hugging the inside of the room's walls. Doors are unrolled
 * onto the perimeter as a single coordinate `p`; the corridor is drawn along the
 * perimeter, skipping the largest gap between consecutive doors.
 */
export class PassagePainter extends Painter {
  private static pasWidth = 0
  private static pasHeight = 0

  public static paint(level: Level, room: Room): void {
    PassagePainter.pasWidth = room.width() - 2
    PassagePainter.pasHeight = room.height() - 2

    const floor = level.tunnelTile()

    const joints: number[] = []
    for (const door of room.doors()) {
      joints.push(PassagePainter.xy2p(room, door))
    }
    // Collections.sort on Integers is numeric; JS's default sort is lexicographic.
    joints.sort((a, b) => a - b)

    const nJoints = joints.length
    const perimeter = PassagePainter.pasWidth * 2 + PassagePainter.pasHeight * 2

    let start = 0
    let maxD = joints[0] + perimeter - joints[nJoints - 1]
    for (let i = 1; i < nJoints; i++) {
      const d = joints[i] - joints[i - 1]
      if (d > maxD) {
        maxD = d
        start = i
      }
    }

    const end = (start + nJoints - 1) % nJoints

    let p = joints[start]
    do {
      Painter.setPoint(level, PassagePainter.p2xy(room, p), floor)
      p = (p + 1) % perimeter
    } while (p !== joints[end])

    Painter.setPoint(level, PassagePainter.p2xy(room, p), floor)

    for (const door of room.doors()) {
      door.setType('TUNNEL')
    }
  }

  private static xy2p(room: Room, xy: Point): number {
    const { pasWidth, pasHeight } = PassagePainter
    if (xy.y === room.top) {
      return xy.x - room.left - 1
    } else if (xy.x === room.right) {
      return xy.y - room.top - 1 + pasWidth
    } else if (xy.y === room.bottom) {
      return room.right - xy.x - 1 + pasWidth + pasHeight
    } /* if (xy.x == room.left) */ else {
      if (xy.y === room.top + 1) {
        return 0
      } else {
        return room.bottom - xy.y - 1 + pasWidth * 2 + pasHeight
      }
    }
  }

  private static p2xy(room: Room, p: number): Point {
    const { pasWidth, pasHeight } = PassagePainter
    if (p < pasWidth) {
      return new Point(room.left + 1 + p, room.top + 1)
    } else if (p < pasWidth + pasHeight) {
      return new Point(room.right - 1, room.top + 1 + (p - pasWidth))
    } else if (p < pasWidth * 2 + pasHeight) {
      return new Point(room.right - 1 - (p - (pasWidth + pasHeight)), room.bottom - 1)
    } else {
      return new Point(room.left + 1, room.bottom - 1 - (p - (pasWidth * 2 + pasHeight)))
    }
  }
}
