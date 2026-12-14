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
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * A tomb at the back of a locked room, watched by two statues. The best of four
 * rolled suits of armour lies in it — and opening it lets wraiths out.
 */
export class CryptPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY)

    const c = room.center()
    let cx = c.x
    let cy = c.y

    const entrance = room.entrance()

    entrance.setType('LOCKED')
    level.addItemToSpawn(new IronKey())

    if (entrance.x === room.left) {
      Painter.setPoint(level, new Point(room.right - 1, room.top + 1), Terrain.STATUE)
      Painter.setPoint(level, new Point(room.right - 1, room.bottom - 1), Terrain.STATUE)
      cx = room.right - 2
    } else if (entrance.x === room.right) {
      Painter.setPoint(level, new Point(room.left + 1, room.top + 1), Terrain.STATUE)
      Painter.setPoint(level, new Point(room.left + 1, room.bottom - 1), Terrain.STATUE)
      cx = room.left + 2
    } else if (entrance.y === room.top) {
      Painter.setPoint(level, new Point(room.left + 1, room.bottom - 1), Terrain.STATUE)
      Painter.setPoint(level, new Point(room.right - 1, room.bottom - 1), Terrain.STATUE)
      cy = room.bottom - 2
    } else if (entrance.y === room.bottom) {
      Painter.setPoint(level, new Point(room.left + 1, room.top + 1), Terrain.STATUE)
      Painter.setPoint(level, new Point(room.right - 1, room.top + 1), Terrain.STATUE)
      cy = room.top + 2
    }

    level.drop(CryptPainter.prize(level), cx + cy * Level.WIDTH).type = 'TOMB'
  }

  private static prize(_level: Level): Item {
    let prize = Generator.random('ARMOR')

    for (let i = 0; i < 3; i++) {
      const another = Generator.random('ARMOR')
      if (another.getLevel() > prize.getLevel()) {
        prize = another
      }
    }

    return prize
  }
}
