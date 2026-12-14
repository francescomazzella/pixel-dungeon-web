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

import { Random } from '@/watabou/utils/Random'
import { Gold } from '@/pixeldungeon/items/Gold'
import type { HeapType } from '@/pixeldungeon/items/Heap'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import type { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/** Gold behind a locked door — in chests, one of which bites, or in loose piles. */
export class TreasuryPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY)

    Painter.setPoint(level, room.center(), Terrain.STATUE)

    const heapType: HeapType = Random.Int(2) === 0 ? 'CHEST' : 'HEAP'

    const n = Random.IntRange(2, 3)
    for (let i = 0; i < n; i++) {
      let pos: number
      do {
        pos = room.random()
      } while (level.map[pos] !== Terrain.EMPTY || level.heaps.get(pos) !== null)
      level.drop(new Gold().random(), pos).type = i === 0 && heapType === 'CHEST' ? 'MIMIC' : heapType
    }

    if (heapType === 'HEAP') {
      for (let i = 0; i < 6; i++) {
        let pos: number
        do {
          pos = room.random()
        } while (level.map[pos] !== Terrain.EMPTY)
        level.drop(new Gold(Random.IntRange(1, 3)), pos)
      }
    }

    room.entrance().setType('LOCKED')
    level.addItemToSpawn(new IronKey())
  }
}
