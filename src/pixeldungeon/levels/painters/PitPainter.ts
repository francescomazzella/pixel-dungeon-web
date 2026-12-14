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
import type { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * Where the adventurer who fell through the floor above landed: a dry well, his
 * bones, and everything he was carrying — the iron key to the room among it.
 *
 * `Level.pitRoomNeeded` asks for this room when the floor above grew a
 * WEAK_FLOOR room; see Level.create.
 */
export class PitPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY)

    const entrance = room.entrance()
    entrance.setType('LOCKED')

    let well: Point | null = null
    if (entrance.x === room.left) {
      well = new Point(room.right - 1, Random.Int(2) === 0 ? room.top + 1 : room.bottom - 1)
    } else if (entrance.x === room.right) {
      well = new Point(room.left + 1, Random.Int(2) === 0 ? room.top + 1 : room.bottom - 1)
    } else if (entrance.y === room.top) {
      well = new Point(Random.Int(2) === 0 ? room.left + 1 : room.right - 1, room.bottom - 1)
    } else if (entrance.y === room.bottom) {
      well = new Point(Random.Int(2) === 0 ? room.left + 1 : room.right - 1, room.top + 1)
    }
    if (well !== null) {
      Painter.setPoint(level, well, Terrain.EMPTY_WELL)
    }

    let remains = room.random()
    while (level.map[remains] === Terrain.EMPTY_WELL) {
      remains = room.random()
    }

    level.drop(new IronKey(), remains).type = 'SKELETON'

    if (Random.Int(5) === 0) {
      level.drop(Generator.random('RING'), remains)
    } else {
      level.drop(Generator.random(Random.oneOf('WEAPON', 'ARMOR')), remains)
    }

    const n = Random.IntRange(1, 2)
    for (let i = 0; i < n; i++) {
      level.drop(PitPainter.prize(level), remains)
    }
  }

  private static prize(level: Level): Item {
    const prize = level.itemToSpanAsPrize()
    if (prize !== null) {
      return prize
    }

    return Generator.random(Random.oneOf('POTION', 'SCROLL', 'FOOD', 'GOLD'))
  }
}
