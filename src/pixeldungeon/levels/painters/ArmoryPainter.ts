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
import { Bomb } from '@/pixeldungeon/items/Bomb'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import type { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/** A locked room with a statue in a far corner, and three or four weapons, suits and bombs. */
export class ArmoryPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY)

    const entrance = room.entrance()
    let statue: Point | null = null
    if (entrance.x === room.left) {
      statue = new Point(room.right - 1, Random.Int(2) === 0 ? room.top + 1 : room.bottom - 1)
    } else if (entrance.x === room.right) {
      statue = new Point(room.left + 1, Random.Int(2) === 0 ? room.top + 1 : room.bottom - 1)
    } else if (entrance.y === room.top) {
      statue = new Point(Random.Int(2) === 0 ? room.left + 1 : room.right - 1, room.bottom - 1)
    } else if (entrance.y === room.bottom) {
      statue = new Point(Random.Int(2) === 0 ? room.left + 1 : room.right - 1, room.top + 1)
    }
    if (statue !== null) {
      Painter.setPoint(level, statue, Terrain.STATUE)
    }

    const n = 3 + (Random.Int(4) === 0 ? 1 : 0)
    for (let i = 0; i < n; i++) {
      let pos: number
      do {
        pos = room.random()
      } while (level.map[pos] !== Terrain.EMPTY || level.heaps.get(pos) !== null)
      level.drop(ArmoryPainter.prize(), pos)
    }

    entrance.setType('LOCKED')
    level.addItemToSpawn(new IronKey())
  }

  /** Upstream's `prize( Level )`, which never reads the level. */
  private static prize(): Item {
    return Random.Int(6) === 0 ? new Bomb().random() : Generator.random(Random.oneOf('ARMOR', 'WEAPON'))
  }
}
