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
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/** A wall of bookshelves, two statues flanking the locked door, and scrolls. */
export class LibraryPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY)

    const entrance = room.entrance()
    let a: Point | null = null
    let b: Point | null = null

    if (entrance.x === room.left) {
      a = new Point(room.left + 1, entrance.y - 1)
      b = new Point(room.left + 1, entrance.y + 1)
      Painter.fill(level, room.right - 1, room.top + 1, 1, room.height() - 1, Terrain.BOOKSHELF)
    } else if (entrance.x === room.right) {
      a = new Point(room.right - 1, entrance.y - 1)
      b = new Point(room.right - 1, entrance.y + 1)
      Painter.fill(level, room.left + 1, room.top + 1, 1, room.height() - 1, Terrain.BOOKSHELF)
    } else if (entrance.y === room.top) {
      a = new Point(entrance.x + 1, room.top + 1)
      b = new Point(entrance.x - 1, room.top + 1)
      Painter.fill(level, room.left + 1, room.bottom - 1, room.width() - 1, 1, Terrain.BOOKSHELF)
    } else if (entrance.y === room.bottom) {
      a = new Point(entrance.x + 1, room.bottom - 1)
      b = new Point(entrance.x - 1, room.bottom - 1)
      Painter.fill(level, room.left + 1, room.top + 1, room.width() - 1, 1, Terrain.BOOKSHELF)
    }
    if (a !== null && level.map[a.x + a.y * Level.WIDTH] === Terrain.EMPTY) {
      Painter.setPoint(level, a, Terrain.STATUE)
    }
    if (b !== null && level.map[b.x + b.y * Level.WIDTH] === Terrain.EMPTY) {
      Painter.setPoint(level, b, Terrain.STATUE)
    }

    const n = Random.IntRange(2, 3)
    for (let i = 0; i < n; i++) {
      let pos: number
      do {
        pos = room.random()
      } while (level.map[pos] !== Terrain.EMPTY || level.heaps.get(pos) !== null)
      level.drop(LibraryPainter.prize(level), pos)
    }

    entrance.setType('LOCKED')
    level.addItemToSpawn(new IronKey())
  }

  /** Takes a scroll off the floor's quota if there is one; anything else goes back. */
  private static prize(level: Level): Item {
    const prize = level.itemToSpanAsPrize()
    if (prize instanceof Scroll) {
      return prize
    } else if (prize !== null) {
      level.addItemToSpawn(prize)
    }

    return Generator.random('SCROLL')
  }
}
