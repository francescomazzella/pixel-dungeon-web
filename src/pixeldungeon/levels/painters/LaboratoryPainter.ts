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
import { Alchemy } from '@/pixeldungeon/actors/blobs/Alchemy'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/** A locked room with the alchemy pot in a far corner, and two or three potions. */
export class LaboratoryPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY_SP)

    const entrance = room.entrance()

    let pot: Point | null = null
    if (entrance.x === room.left) {
      pot = new Point(room.right - 1, Random.Int(2) === 0 ? room.top + 1 : room.bottom - 1)
    } else if (entrance.x === room.right) {
      pot = new Point(room.left + 1, Random.Int(2) === 0 ? room.top + 1 : room.bottom - 1)
    } else if (entrance.y === room.top) {
      pot = new Point(Random.Int(2) === 0 ? room.left + 1 : room.right - 1, room.bottom - 1)
    } else if (entrance.y === room.bottom) {
      pot = new Point(Random.Int(2) === 0 ? room.left + 1 : room.right - 1, room.top + 1)
    }
    // Upstream would throw on a null pot here; an entrance always lies on one
    // of the four walls, so it never is.
    pot = pot as Point
    Painter.setPoint(level, pot, Terrain.ALCHEMY)

    const alchemy = new Alchemy()
    alchemy.seed(pot.x + Level.WIDTH * pot.y, 1)
    level.blobs.set(Alchemy, alchemy)

    const n = Random.IntRange(2, 3)
    for (let i = 0; i < n; i++) {
      let pos: number
      do {
        pos = room.random()
      } while (level.map[pos] !== Terrain.EMPTY_SP || level.heaps.get(pos) !== null)
      level.drop(LaboratoryPainter.prize(level), pos)
    }

    entrance.setType('LOCKED')
    level.addItemToSpawn(new IronKey())
  }

  /** Takes a potion off the floor's quota if there is one; anything else goes back. */
  private static prize(level: Level): Item {
    const prize = level.itemToSpanAsPrize()
    if (prize instanceof Potion) {
      return prize
    } else if (prize !== null) {
      level.addItemToSpawn(prize)
    }

    return Generator.random('POTION')
  }
}
